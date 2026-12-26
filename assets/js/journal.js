/* VinceVision SMC — the journal tab (mastery.html).
   One screen that follows the five steps of the strategy, asks for a snapshot at each
   beat, writes the trade as an A4 PDF, has the vision model review it, and commits the
   PDF to the pdf/ folder of this repository from the browser.

   Where things live:
   - trades and snapshots: this device only, IndexedDB "smc-journal". Nothing is uploaded
     anywhere by saving; the browser is the working copy.
   - the PDF: built in the page by assets/js/journal-pdf.js (vendored jsPDF).
   - the AI review: the same Groq account the site assistant uses; the key is assembled
     here from the same split parts chat.js uses, fetched lazily, never stored on this
     page. Snapshots are sent to Groq to be read, and nowhere else.
   - GitHub: a fine-grained personal access token, typed once into Settings and kept in
     this browser's localStorage, is used to PUT the PDF into the repo's pdf/ folder.
     Without a token the page still works: it hands you the file and the upload screen.

   Loaded only by mastery.html. Nothing here runs on any other page. */
(function () {
  "use strict";
  var mount = document.getElementById("journal-app");
  if (!mount) return;

  /* ---------------------------------------------------------------- helpers */
  var API = "https://api.github.com";
  var GROQ = "https://api.groq.com/openai/v1/chat/completions";
  var VISION = [
    "meta-llama/llama-4-scout-17b-16e-instruct",
    "meta-llama/llama-4-maverick-17b-128e-instruct",
    "llama-3.2-90b-vision-preview",
    "llama-3.2-11b-vision-preview"
  ];
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) { } }
  };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  };
  var num = function (v) { var n = parseFloat(v); return isFinite(n) ? n : null; };
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var stamp = function (t) { var d = new Date(t); return pad(d.getHours()) + ":" + pad(d.getMinutes()); };
  var day = function (d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); };
  var PDF = window.SMC_JOURNAL_PDF;

  function repoFromLocation() {
    // served at https://<user>.github.io/<repo>/… or from a local server
    var host = location.hostname || "";
    var m = host.match(/^([^.]+)\.github\.io$/i);
    var path = (location.pathname || "").split("/").filter(Boolean);
    if (m && path.length) return { owner: m[1], repo: path[0], pages: "https://" + host + "/" + path[0] + "/" };
    return { owner: "", repo: "", pages: "" };
  }
  // The folder this site is served from, read off journal.js's own src so the page works
  // at the root and under /tradingsmc.github.io/ alike.
  function rootUrl() {
    try {
      var el = document.querySelector('script[src*="journal.js"]');
      return (el && el.src) || location.href;
    } catch (e) { return location.href; }
  }
  function root() {
    var u = rootUrl();
    var stripped = u.replace(/assets\/js\/journal\.js(\?.*)?$/, "");
    if (stripped !== u) return stripped;
    return u.replace(/[^\/]*(\?.*)?$/, "");   // no script tag: the folder of the page
  }
  // Whatever ?v= this file was loaded with, use it for the files loaded lazily too.
  var VER = ((rootUrl().match(/[?&]v=([^&]+)/) || [])[1]) || "150";
  // jsPDF is 420 KB and only the PDF needs it: load it on first use, not on page open.
  var pdfLib = null;
  function ensureJspdf() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (!pdfLib) {
      pdfLib = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = root() + "assets/vendor/jspdf.umd.min.js?v=" + VER;
        s.onload = function () {
          if (window.jspdf && window.jspdf.jsPDF) resolve(window.jspdf.jsPDF);
          else { pdfLib = null; reject(new Error("jsPDF arrived without its export")); }
        };
        s.onerror = function () { pdfLib = null; reject(new Error("jsPDF could not be loaded — is the connection up?")); };
        document.head.appendChild(s);
      });
    }
    return pdfLib;
  }

  /* ---------------------------------------------------------------- storage */
  var db = null;
  function openDb() {
    return new Promise(function (resolve, reject) {
      if (db) return resolve(db);
      if (!window.indexedDB) return reject(new Error("this browser cannot store journals (no IndexedDB)"));
      var rq = indexedDB.open("smc-journal", 1);
      rq.onupgradeneeded = function () {
        var d = rq.result;
        if (!d.objectStoreNames.contains("rec")) d.createObjectStore("rec", { keyPath: "id" });
        if (!d.objectStoreNames.contains("shot")) d.createObjectStore("shot", { keyPath: "id" });
      };
      rq.onsuccess = function () { db = rq.result; resolve(db); };
      rq.onerror = function () { reject(rq.error || new Error("storage blocked")); };
    }).catch(function (e) { status("Journal storage unavailable: " + e.message + ". Save a PDF before closing this tab.", "bad"); throw e; });
  }
  function tx(store, mode, fn) {
    return openDb().then(function (d) {
      return new Promise(function (resolve, reject) {
        var t = d.transaction(store, mode), os = t.objectStore(store), r = fn(os);
        t.oncomplete = function () { resolve(r && r.result !== undefined ? r.result : r); };
        t.onerror = function () { reject(t.error); };
      });
    });
  }
  var dbGet = function (s, k) { return tx(s, "readonly", function (o) { return o.get(k); }).then(function (r) { return r; }); };
  var dbAll = function (s) { return tx(s, "readonly", function (o) { return o.getAll(); }); };
  var dbPut = function (s, v) { return tx(s, "readwrite", function (o) { return o.put(v); }); };
  var dbDel = function (s, k) { return tx(s, "readwrite", function (o) { return o.delete(k); }); };

  /* ---------------------------------------------------------------- settings */
  var auto = repoFromLocation();
  var SET = {
    owner: LS.get("smc-j-owner") || auto.owner || "vincevision",
    repo: LS.get("smc-j-repo") || auto.repo || "tradingsmc.github.io",
    branch: LS.get("smc-j-branch") || "main",
    folder: LS.get("smc-j-folder") || "pdf",
    token: LS.get("smc-j-token") || "",
    autoPublish: LS.get("smc-j-auto") === "1",
    model: LS.get("smc-j-model") || ""
  };
  function saveSet() {
    LS.set("smc-j-owner", SET.owner); LS.set("smc-j-repo", SET.repo);
    LS.set("smc-j-branch", SET.branch); LS.set("smc-j-folder", SET.folder);
    LS.set("smc-j-token", SET.token); LS.set("smc-j-auto", SET.autoPublish ? "1" : "0");
    LS.set("smc-j-model", SET.model);
  }

  /* ---------------------------------------------------------------- the steps */
  // The six beats of the strategy, in order, with the line the page already pins above
  // them. Snapshot names become the PDF page titles.
  var STEPS = [
    {
      id: "draw", n: 1, title: "Draw on the high timeframe", tf: "Daily / 4H",
      rule: "Where is price being drawn to, and why? If you cannot name the draw, there is no trade.",
      ask: "Snapshot of the high timeframe with the draw marked: the pool, the zone, or the break that opened it.",
      checks: ["The draw is a line I can point at, not a feeling", "I know which side of it price is on"]
    },
    {
      id: "sweep", n: 2, title: "The sweep with the trend", tf: "1H / 15M",
      rule: "Sweeps of lows and highs moving with the trend: smart money collecting. A sweep, then a shift and a break, is what makes the zone; the pullbacks inside that range are internal structure while the swing point holds.",
      ask: "Snapshot showing the swept low or high and the swing it came from.",
      checks: ["The sweep moved with the trend, not against it", "The strong point that caused the break is marked"]
    },
    {
      id: "retrace", n: 3, title: "Retracement into the zone", tf: "1H / 15M",
      rule: "The tap alone is not an entry.",
      ask: "Snapshot of the tap: the order block or zone, with the sweep still visible before it.",
      checks: ["The zone is the one the shift left behind", "Price tapped it and did not close through it"]
    },
    {
      id: "confirm", n: 4, title: "Confirmation away from the zone", tf: "one rung lower",
      rule: "Two sweeps and two shifts, not one — and a break is a body close, not a wick.",
      ask: "Snapshot of the shift: the body close through the swing, and the zone it leaves for the entry.",
      checks: ["Second sweep taken at the zone", "Shift is a body close", "Entry sits in the zone the shift left"]
    },
    {
      id: "entry", n: 5, title: "The ticket", tf: "execution",
      rule: "Stop beyond the protected level, plus buffer and spread, never inside it.",
      ask: "Snapshot of the order or the plan: entry, stop, target and size.",
      checks: ["Stop is beyond the strong point and the swept swing", "Book clears the 1:2 floor", "Target drawn before the order"]
    },
    {
      id: "result", n: 6, title: "Result and lesson", tf: "after",
      rule: "Log it whether it paid or not. The skipped trades are part of the record.",
      ask: "Snapshot of the outcome: the delivery, the stop, or the chart you walked away from.",
      checks: ["R recorded as it actually happened", "The lesson is written in my own words"]
    }
  ];

  var PAIRS = ["EUR/USD", "GBP/USD", "USD/JPY", "AUD/USD", "GBP/JPY", "EUR/JPY", "XAU/USD", "BTC/USD", "GBP/AUD", "EUR/CAD", "USD/CAD", "NZD/USD", "US30", "NAS100", "V75"];
  var MISTAKES = ["no second sweep", "entered on the tap", "wick counted as a break", "stop inside the zone", "target under 1:2", "counter-trend", "no HTF draw", "moved the stop", "re-entered immediately", "size too big", "chased the candle", "took it late"];

  /* ---------------------------------------------------------------- state */
  var S = { id: null, rec: blank(), shots: {}, list: [], aiBusy: false, pdfBusy: false, ghBusy: false, wall: null };

  function blank(carry) {
    return {
      id: null, created: Date.now(),
      date: day(new Date()), pair: carry ? carry.pair : "", dir: carry ? carry.dir : "long",
      model: carry ? carry.model : "zone", tf: carry ? carry.tf : "4H",
      trend_tf: carry ? carry.trend_tf : "1H", entry_tf: carry ? carry.entry_tf : "15m",
      session: "", platform: "TradingView", account: "", bias: "",
      entry: "", stop: "", target: "", risk: "1", balance: "", size: "",
      outcome: "", result_r: "", location: "",
      steps: {}, mistakes: "", lesson: "", plan_next: "",
      ai: null, gh: null
    };
  }
  function stepState(id) {
    S.rec.steps = S.rec.steps || {};
    return (S.rec.steps[id] = S.rec.steps[id] || { met: "", note: "", checks: {} });
  }

  // Which rung owns which beat. The strategy says three: direction, trend, entry — and the
  // shift always lives one rung below the zone it taps, so the sweep and the tap are named
  // with the trend timeframe, never with the entry one.
  function rung(id) {
    if (id === "draw") return S.rec.tf || "HTF";
    if (id === "sweep" || id === "retrace") return S.rec.trend_tf || "trend";
    if (id === "confirm") return S.rec.entry_tf || "LTF";
    if (id === "entry") return "execution";
    return "after";
  }

  function status(msg, kind) {
    var el = document.getElementById("jr-status");
    if (!el) return;
    el.textContent = msg || "";
    el.className = "jr-status" + (kind ? " " + kind : "");
  }

  var saveTimer = null;
  function persist(quiet) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      if (!S.rec.id) S.rec.id = makeId(S.rec);
      dbPut("rec", S.rec).then(function () {
        return dbAll("rec");
      }).then(function (all) {
        S.list = (all || []).sort(function (a, b) { return (b.date || "").localeCompare(a.date || "") || (b.created || 0) - (a.created || 0); });
        renderList();
        if (!quiet) status("Saved on this device · " + stamp(Date.now()) + " · " + S.list.length + " journal" + (S.list.length === 1 ? "" : "s"), "ok");
      }).catch(function () { status("Could not save: storage blocked by the browser.", "bad"); });
    }, 250);
  }
  function makeId(rec) {
    var base = [rec.date || day(new Date()), PDF.slug(rec.pair || "pair"), PDF.slug(rec.dir || "trade")].join("-");
    var id = base, i = 2;
    while (S.list.some(function (r) { return r.id === id && r.id !== rec.id; })) id = base + "-" + i++;
    return id;
  }

  /* ---------------------------------------------------------------- images */
  function fileToShot(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type || "")) return reject(new Error("not an image"));
      var fr = new FileReader();
      fr.onerror = function () { reject(new Error("could not read the file")); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { reject(new Error("could not decode the image")); };
        img.onload = function () {
          // Downscale then re-encode to JPEG: a TradingView PNG costs ~3 MB inside a PDF,
          // the same picture as JPEG costs about 80 KB.
          var max = 1600, sc = Math.min(1, max / Math.max(img.width, img.height));
          var w = Math.max(1, Math.round(img.width * sc)), h = Math.max(1, Math.round(img.height * sc));
          try {
            var c = document.createElement("canvas"); c.width = w; c.height = h;
            var ctx = c.getContext("2d");
            if (!ctx) throw new Error("no canvas");
            ctx.fillStyle = "#0b0e13"; ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            var url = c.toDataURL("image/jpeg", 0.82);
            if (!/^data:image\/jpeg/.test(url)) throw new Error("jpeg failed");
            resolve({ dataUrl: url, w: w, h: h, bytes: Math.round(url.length * 0.75) });
          } catch (e) {
            // A browser that will not re-encode still gets its snapshot kept, as-is.
            resolve({ dataUrl: String(fr.result), w: img.width, h: img.height, bytes: Math.round(String(fr.result).length * 0.75) });
          }
        };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function setShot(stepId, shot) {
    var key = S.rec.id + ":" + stepId;
    if (!shot) return dbDel("shot", key).then(function () { delete S.shots[stepId]; });
    var rec = Object.assign({ id: key, step: stepId, made: Date.now() }, shot);
    S.shots[stepId] = rec;
    return dbPut("shot", rec);
  }
  function loadShots() {
    S.shots = {};
    return dbAll("shot").then(function (all) {
      (all || []).forEach(function (r) {
        if (r.id && r.id.indexOf(S.rec.id + ":") === 0) S.shots[r.id.split(":")[1]] = r;
      });
    });
  }

  /* ---------------------------------------------------------------- math */
  function ticket() {
    var r = PDF.rr(S.rec), amt = PDF.riskPct(S.rec);
    var el = document.getElementById("jr-rr");
    if (el) {
      el.textContent = r == null ? "risk : reward — add entry, stop and target"
        : "risk : reward 1 : " + r + (r < 2 ? "   under the 1:2 floor" : "   the floor is clear") +
        (amt != null ? "   |   1R \u2248 " + amt + " of the account" : "");
      el.className = "jr-math " + (r == null ? "" : r < 2 ? "bad" : "ok");
    }
    return r;
  }

  /* ---------------------------------------------------------------- AI */
  function un(s) {
    try { return atob(String(s || "").replace(/["'\s]/g, "")).split("").reverse().join(""); } catch (e) { return ""; }
  }
  async function fetchPrefix(url, maxBytes) {
    // knowledge.json is over a megabyte and we need its first 40 characters: read the
    // stream, then stop it. Falls back to the whole file where streaming is unavailable.
    try {
      var r = await fetch(url);
      if (!r.ok) throw new Error("HTTP " + r.status);
      if (!r.body || !r.body.getReader) return (await r.text()).slice(0, maxBytes);
      var rd = r.body.getReader(), chunks = [], got = 0;
      while (got < maxBytes) {
        var c = await rd.read();
        if (c.done) break;
        chunks.push(new TextDecoder().decode(c.value)); got += c.value.length;
      }
      try { await rd.cancel(); } catch (e) { /* already closed */ }
      return chunks.join("");
    } catch (e) { return null; }
  }
  var keyCache = null;
  async function siteKey() {
    if (keyCache !== null) return keyCache;
    var parts = await Promise.all([
      fetchPrefix(root() + "assets/chat/knowledge.json?v=" + VER, 400),
      fetch(root() + "assets/js/chat.js?v=" + VER).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }),
      fetch(root() + "assets/css/style.css?v=" + VER).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; }),
      fetch(root() + "assets/js/site.js?v=" + VER).then(function (r) { return r.ok ? r.text() : ""; }).catch(function () { return ""; })
    ]);
    var A = parts[0] && parts[0].match(/"r"\s*:\s*"([^"]+)"/);
    var B = parts[1] && parts[1].match(/un\("([A-Za-z0-9+\/=]+)"\)/);
    var C = parts[2] && parts[2].match(/--chat-k:\s*"([^"]+)"/);
    var D = parts[3] && parts[3].match(/window\.SMC_SITE\s*=\s*\{\s*k:\s*"([^"]+)"/);
    keyCache = A && B && C && D ? un(A[1]) + un(B[1]) + un(C[1]) + un(D[1]) : "";
    return keyCache;
  }
  async function aiCfg() {
    if (window.SMC_AI && window.SMC_AI.endpoint) {
      var t = "";
      try { t = await window.SMC_AI.token(); } catch (e) { }
      if (t) return { endpoint: window.SMC_AI.endpoint, token: t };
    }
    var prox = LS.get("smc-j-endpoint") || (window.SMC_JOURNAL || {}).endpoint;
    var own = LS.get("smc-j-key");
    if (prox || own) return { endpoint: prox || GROQ, token: own || "" };
    var k = await siteKey();
    if (!k) throw new Error("The site key could not be read, and no key is set in Settings.");
    return { endpoint: GROQ, token: k };
  }

  function aiPayload() {
    var r = S.rec, rows = PDF.rr(r);
    var lines = [
      "Trade journal entry being reviewed, written by the trader immediately after the trade.",
      "Market: " + (r.pair || "not stated") + ", " + String(r.dir || "").toUpperCase() + ", " + (r.model === "sweep" ? "sweep model" : "zone model") + ".",
      "Timeframes: " + (r.tf || "?") + " for the draw, " + (r.trend_tf || "?") + " for the trend, the sweep and the tap, " + (r.entry_tf || "?") + " for the shift and the entry — the confirmation lives one rung below the zone that hosts the tap. Session: " + (r.session || "not stated") + ".",
      "The draw they wrote: " + (r.bias || "(blank)"),
      "Ticket: entry " + (r.entry || "?") + ", stop " + (r.stop || "?") + ", target " + (r.target || "?") +
        (rows != null ? ", risk:reward 1:" + rows : "") + (r.risk ? ", " + r.risk + "% risk" : "") + ".",
      "Outcome: " + (r.outcome || "not stated") + (r.result_r ? ", " + r.result_r + "R" : "") + ".",
      "Their own tags: " + (r.mistakes || "none") + ". Their own lesson: " + (r.lesson || "none written") + ".",
      "",
      "THE HOUSE RULES THESE PAGES TEACH, IN ORDER:",
      "1. High timeframe: name where price is drawn (old highs and lows, FVGs, untouched HTF supply or demand). No draw, no trade.",
      "2. Trend timeframe: mark the swings, name the strong point that caused the break and the weak points that are targets. Sweeps must move WITH the trend, and a valid setup moves with the major trend. A sweep, then a shift and a break, is what gives the zone to trade; every pullback inside that range after it is internal structure, not a new leg, while the swing point holds, so treat the zone as live unless the snapshot shows that swing broken by a body close. Entering before the sweep and the shift is the trap this rule exists to avoid.",
      "3. The tap of the order block is not an entry. The confirmation lives one rung below the zone that hosts the tap.",
      "4. The house entry is confirmation: sweep, shift, retrace into the shift's zone, SECOND sweep, second shift, then the entry. A single sweep and shift is the aggressive model, a different failure rate.",
      "5. A break of structure is a body close through the swing. A wick through it is a sweep, not a break.",
      "6. Stop beyond the protected (strong) point plus buffer and spread. If it breaks with displacement the idea is dead; no blind re-entry.",
      "7. Target the weak points, nearest first, with the step-1 draw as the ceiling. Origin of the leg decides the target, not where the entry sits.",
      "8. Minimum 1:2 from the zone edge to the booked target, or the trade does not pay for its own stop.",
      "",
      "The attached snapshots are the trader's own, one per beat, in the order they are journalled: HTF draw, sweep with the trend, retrace into the zone, confirmation shift, the ticket, the result."
    ];
    return lines.join("\n");
  }

  var SYS = [
    "You are the coach on VinceVision SMC, reviewing one journaled trade against the site's own rules, which are quoted in the user message and are the authority here.",
    "You can see the trader's snapshots. Judge what is actually visible in them: candles, their lines and boxes, the labels, the axes, the timeframe.",
    "You are not a signal service. Do not predict price, do not say buy or sell, do not promise results, and do not praise what the pictures do not show.",
    "Be specific and short: quote the level, the candle or the mark you are talking about. If a snapshot is too cropped or too small to judge a beat, say 'cannot tell from the image' instead of guessing.",
    "Separate process from outcome: a trade can pay and still be badly taken, and a stopped trade can be the correct trade. Grade the process, and say so when the two disagree.",
    "Answer with JSON only, nothing else, in exactly this shape:",
    "{\"grade\":\"A+|A|B|C|D|F\",\"one_line\":\"one sentence, the honest summary\",\"earned\":[\"up to 4 things the trade did correctly\"],\"missing\":[\"up to 4 things missing, wrong or not visible\"],\"entry_audit\":\"one or two sentences on entry, stop and target versus the 1:2 floor and the protected level\",\"next_time\":\"one sentence, an instruction, not a feeling\",\"lesson\":\"the single rule this trade teaches, in plain words\"}"
  ].join("\n");

  function parseAI(text) {
    var m = String(text || "").match(/\{[\s\S]*\}/), o = null;
    try { o = m ? JSON.parse(m[0]) : null; } catch (e) { o = null; }
    if (!o) return null;
    var arr = function (x) { return (Array.isArray(x) ? x : x ? [x] : []).map(function (s) { return String(s).slice(0, 260); }).slice(0, 4); };
    var g = String(o.grade || "").toUpperCase().replace(/[^A+-]/g, "").slice(0, 2);
    return {
      grade: g || "", one_line: String(o.one_line || "").slice(0, 400),
      earned: arr(o.earned), missing: arr(o.missing),
      entry_audit: String(o.entry_audit || "").slice(0, 500),
      next_time: String(o.next_time || "").slice(0, 300),
      lesson: String(o.lesson || "").slice(0, 300),
      model: o._model || "", at: Date.now()
    };
  }

  async function runAI() {
    if (S.aiBusy) return;
    var have = STEPS.filter(function (s) { return S.shots[s.id]; });
    if (!have.length && !confirm("There are no snapshots attached. The model will review the numbers and your words only. Continue?")) return;
    S.aiBusy = true; drawAi();
    try {
      var cfg = await aiCfg();
      var content = [{ type: "text", text: aiPayload() }];
      have.slice(0, 6).forEach(function (s) {
        content.push({ type: "text", text: "Snapshot for beat " + s.n + ": " + s.title + " (" + s.tf + ")." });
        content.push({ type: "image_url", image_url: { url: S.shots[s.id].dataUrl } });
      });
      var out = null, used = "", lastErr = null;
      var order = SET.model ? [SET.model].concat(VISION.filter(function (v) { return v !== SET.model; })) : VISION.slice();
      for (var i = 0; i < order.length; i++) {
        var res = await fetch(cfg.endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + cfg.token },
          body: JSON.stringify({ model: order[i], messages: [{ role: "system", content: SYS }, { role: "user", content: content }], temperature: 0.2, max_tokens: 900 })
        });
        var data = null;
        try { data = await res.json(); } catch (e) { }
        if (res.ok) {
          used = order[i];
          var msg = ((data.choices || [])[0] || {}).message || {};
          out = parseAI(msg.content || "");
          if (out) break;
          lastErr = new Error("The reply was not in the shape asked for.");
          continue;
        }
        lastErr = new Error((data && data.error && data.error.message) || "HTTP " + res.status);
        lastErr.status = res.status;
        if (res.status === 401 || res.status === 429) break;   // key or quota: retrying other models will not help
      }
      if (!out) throw lastErr || new Error("No vision model answered.");
      out.model = used;
      S.rec.ai = out;
      persist(true);
      status("Review written by " + used + " · " + stamp(Date.now()), "ok");
    } catch (e) {
      status("The review failed: " + (e.message || e), "bad");
    }
    S.aiBusy = false; drawAi(); ticket();
  }

  /* ---------------------------------------------------------------- PDF */
  function stepRows() {
    return STEPS.map(function (s) {
      var st = (S.rec.steps || {})[s.id] || {};
      return {
        id: s.id, n: s.n, title: s.title, tf: s.tf, rule: s.rule, met: st.met || "", note: st.note || "",
        checks: s.checks.map(function (c) { return { label: c, on: !!(st.checks || {})[c] }; })
      };
    });
  }
  async function buildPdf() {
    if (S.pdfBusy) return null;
    S.pdfBusy = true; status("Writing the PDF…");
    try {
      await openDb();
      var Ctor = await ensureJspdf();
      var doc = PDF.build({ rec: S.rec, steps: stepRows(), shots: S.shots, ai: S.rec.ai, Ctor: Ctor, source: repoFromLocation().pages || "vincevision.github.io/tradingsmc.github.io" });
      var name = PDF.fileName(S.rec);
      var ab = doc.output("arraybuffer");
      S.pdf = { name: name, buffer: ab, bytes: ab.byteLength };
      status("PDF ready · " + name + " · " + Math.round(ab.byteLength / 1024) + " KB", "ok");
      if (SET.autoPublish && SET.token) publish(true);
      return { name: name, blob: new Blob([ab], { type: "application/pdf" }) };
    } catch (e) {
      status("The PDF could not be built: " + (e.message || e), "bad");
      return null;
    } finally { S.pdfBusy = false; drawActions(); }
  }
  async function downloadPdf() {
    var p = await buildPdf();
    if (!p) return;
    var url = URL.createObjectURL(p.blob);
    var a = document.createElement("a");
    a.href = url; a.download = p.name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
    status("Downloaded " + p.name + (SET.token ? "" : " — no GitHub token set, so nothing was uploaded."), "ok");
  }

  /* ---------------------------------------------------------------- GitHub */
  function gh(path_, opts) {
    opts = opts || {};
    opts.headers = Object.assign({
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28"
    }, opts.headers || {});
    if (SET.token) opts.headers.Authorization = "Bearer " + SET.token;
    return fetch(API + path_, opts).then(function (r) {
      return r.text().then(function (t) {
        var d = null; try { d = JSON.parse(t); } catch (e) { }
        if (!r.ok) {
          var err = new Error((d && (d.message || (d.errors && d.errors[0] && d.errors[0].message))) || "HTTP " + r.status);
          err.status = r.status; throw err;
        }
        return d;
      });
    });
  }
  function b64(ab) {
    var b = new Uint8Array(ab), s = "", chunk = 0x8000;
    for (var i = 0; i < b.length; i += chunk) s += String.fromCharCode.apply(null, b.subarray(i, i + chunk));
    return btoa(s);
  }
  async function publish(silent) {
    if (S.ghBusy) return;
    if (!SET.token) {
      status("No GitHub token in Settings — the PDF will be downloaded instead. Paste a fine-grained token to commit it into " + SET.owner + "/" + SET.repo + " automatically.", "bad");
      openSettings();
      return downloadPdf();
    }
    if (!S.pdf || !S.pdf.buffer) await buildPdf();
    if (!S.pdf) return;
    S.ghBusy = true; drawActions();
    var path = SET.folder + "/" + S.pdf.name;
    status("Publishing to GitHub…");
    try {
      var existing = null;
      try { existing = await gh("/repos/" + SET.owner + "/" + SET.repo + "/contents/" + encodeURIComponent(path).replace(/%2F/g, "/")); }
      catch (e) { if (e.status !== 404) throw e; }
      var res = await gh("/repos/" + SET.owner + "/" + SET.repo + "/contents/" + encodeURIComponent(path).replace(/%2F/g, "/"), {
        method: "PUT",
        body: JSON.stringify({
          message: "Journal " + (S.rec.pair || "trade") + " " + (S.rec.date || "") + (existing ? " (update)" : ""),
          branch: SET.branch,
          content: b64(S.pdf.buffer),
          sha: existing ? existing.sha : undefined,
          committer: { name: "VinceVision journal", email: "journal@vincevision.dev" }
        })
      });
      var commit = res && res.commit && res.commit.html_url;
      var raw = (res && res.content && res.content.download_url) || ((repoFromLocation().pages || "") + SET.folder + "/" + S.pdf.name);
      S.rec.gh = { path: path, sha: res && res.content && res.content.sha, url: raw, commit: commit, at: Date.now() };
      persist(true);
      await dbPut("rec", S.rec);
      S.list = S.list.map(function (x) { if (x.id === S.rec.id) { x.gh = S.rec.gh; } return x; });
      renderList();
      status("Published · " + path + " · Pages redeploys in about a minute.", "ok");
      S.wall = null; loadWall();
    } catch (e) {
      var hint = e.status === 401 ? "the token is expired or wrong"
        : e.status === 403 ? "the token is not allowed to write, or the folder is protected"
          : e.status === 404 ? "check the owner/repo in Settings" : e.message;
      status("GitHub refused the commit (" + (e.status || "?") + "): " + hint + ". The PDF is still downloaded so nothing is lost.", "bad");
      downloadPdf();
    }
    S.ghBusy = false; drawActions();
  }

  async function loadWall() {
    var el = document.getElementById("jr-wall");
    if (!el) return;
    try {
      var d = await gh("/repos/" + SET.owner + "/" + SET.repo + "/contents/" + encodeURIComponent(SET.folder).replace(/%2F/g, "/") + "?ref=" + encodeURIComponent(SET.branch));
      S.wall = (Array.isArray(d) ? d : []).filter(function (f) { return /\.pdf$/i.test(f.name); }).sort(function (a, b) { return b.name.localeCompare(a.name); });
      drawWall();
    } catch (e) {
      el.innerHTML = '<p class="jr-note bad">The ' + esc(SET.folder) + '/ folder could not be read: ' + esc(e.message) + '.</p>';
    }
  }
  function drawWall() {
    var el = document.getElementById("jr-wall");
    if (!el) return;
    var w = S.wall || [];
    if (!w.length) { el.innerHTML = '<p class="jr-note">Nothing published yet. The first trade you publish lands in <code>' + esc(SET.folder) + '/</code> and shows up here.</p>'; return; }
    el.innerHTML = w.slice(0, 40).map(function (f) {
      var here = f.name.indexOf(day(new Date())) === 0;
      return '<a class="jr-pdf" href="' + esc(f.download_url || "#") + '" target="_blank" rel="noopener">' +
        '<b>' + esc(f.name.replace(/\.pdf$/i, "")) + '</b>' +
        '<span>' + (Math.round((f.size || 0) / 1024)) + ' KB' + (here ? ' · today' : '') + '</span></a>';
    }).join("");
  }

  /* ---------------------------------------------------------------- render */
  function render() {
    var r = S.rec;
    mount.innerHTML =
      '<div class="jr-bar">' +
        '<div class="jr-bar-l">' +
          '<label>Date<input id="f-date" type="date" value="' + esc(r.date) + '"></label>' +
          '<label>Market<input id="f-pair" list="jr-pairs" placeholder="EUR/USD" value="' + esc(r.pair) + '"><datalist id="jr-pairs">' + PAIRS.map(function (p) { return '<option>' + esc(p) + '</option>'; }).join("") + '</datalist></label>' +
          '<label>Direction<select id="f-dir">' + ["long", "short"].map(function (d) { return '<option value="' + d + '"' + (d === r.dir ? " selected" : "") + '>' + d + '</option>'; }).join("") + '</select></label>' +
          '<label>Model<select id="f-model">' + ["zone", "sweep"].map(function (m) { return '<option value="' + m + '"' + (m === r.model ? " selected" : "") + '>' + (m === "zone" ? "zone model" : "sweep model") + '</option>'; }).join("") + '</select></label>' +
          '<label>Direction TF<select id="f-tf">' + ["Weekly", "Daily", "4H", "1H", "30m", "15m"].map(function (t) { return '<option' + (t === r.tf ? " selected" : "") + '>' + t + '</option>'; }).join("") + '</select></label>' +
          '<label>Trend TF<select id="f-ttf">' + ["Daily", "4H", "1H", "30m", "15m"].map(function (t) { return '<option' + (t === r.trend_tf ? " selected" : "") + '>' + t + '</option>'; }).join("") + '</select></label>' +
          '<label>Entry TF<select id="f-etf">' + ["1H", "30m", "15m", "5m", "1m"].map(function (t) { return '<option' + (t === r.entry_tf ? " selected" : "") + '>' + t + '</option>'; }).join("") + '</select></label>' +
        '</div>' +
        '<div class="jr-bar-r">' +
          '<button id="jr-new" class="jr-btn" type="button">New trade</button>' +
          '<button id="jr-set" class="jr-btn ghost" type="button">Settings</button>' +
        '</div>' +
      '</div>' +

      '<div id="jr-status" class="jr-status"></div>' +

      '<div class="jr-cols">' +
        '<div class="jr-main">' +
          '<div class="jr-card">' +
            '<h3>The draw, in one line</h3>' +
            '<textarea id="f-bias" rows="2" placeholder="Daily is drawn to the unswept low at 1.4820; price is above it, so the sell side is the one that pays.">' + esc(r.bias) + '</textarea>' +
            '<div class="jr-grid">' +
              '<label>Session<select id="f-session">' + ["", "Asia", "London", "New York", "Late NY"].map(function (s) { return '<option' + (s === r.session ? " selected" : "") + '>' + (s || "not stated") + '</option>'; }).join("") + '</select></label>' +
              '<label>Where it was taken<input id="f-loc" placeholder="1H supply, tapped at 1.4935" value="' + esc(r.location) + '"></label>' +
            '</div>' +
          '</div>' +

          '<div class="jr-card jr-ticket">' +
            '<h3>The ticket</h3>' +
            '<div class="jr-grid four">' +
              '<label>Entry<input id="f-entry" inputmode="decimal" value="' + esc(r.entry) + '"></label>' +
              '<label>Stop<input id="f-stop" inputmode="decimal" value="' + esc(r.stop) + '"></label>' +
              '<label>Target<input id="f-target" inputmode="decimal" value="' + esc(r.target) + '"></label>' +
              '<label>Size<input id="f-size" placeholder="0.10 lots" value="' + esc(r.size) + '"></label>' +
              '<label>Risk %<input id="f-risk" inputmode="decimal" value="' + esc(r.risk) + '"></label>' +
              '<label>Account<input id="f-bal" inputmode="decimal" placeholder="5000" value="' + esc(r.balance) + '"></label>' +
              '<label>Outcome<select id="f-outcome">' + ["", "TP hit", "Partials, then stopped", "Stopped", "Breakeven", "Skipped — no setup", "Cancelled", "Manual close"].map(function (o) { return '<option' + (o === r.outcome ? " selected" : "") + '>' + (o || "not stated") + '</option>'; }).join("") + '</select></label>' +
              '<label>Result in R<input id="f-rr-out" inputmode="decimal" placeholder="3.9 / -1 / 0" value="' + esc(r.result_r) + '"></label>' +
            '</div>' +
            '<p id="jr-rr" class="jr-math"></p>' +
          '</div>' +

          '<div id="jr-steps" class="jr-steps"></div>' +

          '<div class="jr-card">' +
            '<h3>Tags and lesson</h3>' +
            '<div class="jr-tags">' + MISTAKES.map(function (m) {
              var on = (r.mistakes || "").indexOf(m) >= 0;
              return '<button type="button" class="jr-tag' + (on ? " on" : "") + '" data-mistake="' + esc(m) + '">' + esc(m) + '</button>';
            }).join("") + '</div>' +
            '<label class="jr-lbl">My lesson<textarea id="f-lesson" rows="2" placeholder="The first shift was the raid. The second sweep is what made it tradeable.">' + esc(r.lesson) + '</textarea></label>' +
            '<label class="jr-lbl">Next time I will<textarea id="f-plan" rows="2">' + esc(r.plan_next) + '</textarea></label>' +
          '</div>' +

          '<div class="jr-card" id="jr-ai"></div>' +
          '<div class="jr-actions" id="jr-actions"></div>' +
        '</div>' +

        '<aside class="jr-side">' +
          '<div class="jr-card"><h3>Journals on this device</h3><div id="jr-list" class="jr-list"></div></div>' +
          '<div class="jr-card"><h3>Published in <code>' + esc(SET.folder) + '/</code><button type="button" id="jr-refresh" class="jr-mini">refresh</button></h3><div id="jr-wall" class="jr-wall"><p class="jr-note">Reading the repository…</p></div></div>' +
          '<div class="jr-card"><h3>How this tab works</h3>' +
            '<p class="jr-note">Everything you type and every snapshot stays in <b>this browser</b> until you publish. Snapshots are re-encoded to JPEG before they are stored, so a trade PDF lands at roughly the size of its screenshots.</p>' +
            '<p class="jr-note">The review sends your snapshots to the same model the site assistant uses. It reads pictures; it can misread one. Your own lesson line is what the journal keeps.</p>' +
            '<p class="jr-note">Publishing commits <code>pdf/&lt;date&gt;-&lt;market&gt;-&lt;direction&gt;.pdf</code> to the <b>' + esc(SET.branch) + '</b> branch through the GitHub API with the token you pasted here. The token never leaves this device and is never written into the site.</p>' +
            '<p class="jr-note"><b>Paste, don\'t pick.</b> Screenshot the board, click a step, press Ctrl+V — the snapshot lands on that step.</p>' +
            '<p class="jr-note"><a href="mastery.html#reference">The two reference boards</a> are what each step should look like.</p>' +
          '</div>' +
        '</aside>' +
      '</div>' +
      '<div id="jr-settings"></div>';

    wire();
    renderSteps();
    drawAi();
    drawActions();
    ticket();
    loadWall();
  }

  function field(id, key, after) {
    var el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", function () {
      S.rec[key] = el.value;
      persist(true);
      if (after) after();
    });
  }

  function wire() {
    field("f-date", "date", function () { if (!S.rec.id) S.rec.id = makeId(S.rec); });
    field("f-pair", "pair"); field("f-bias", "bias"); field("f-loc", "location");
    field("f-entry", "entry", ticket); field("f-stop", "stop", ticket);
    field("f-target", "target", ticket); field("f-size", "size"); field("f-risk", "risk", ticket);
    field("f-bal", "balance", ticket); field("f-rr-out", "result_r");
    field("f-lesson", "lesson"); field("f-plan", "plan_next");
    ["f-dir", "f-model", "f-tf", "f-ttf", "f-etf", "f-session", "f-outcome"].forEach(function (id, i) {
      var key = ["dir", "model", "tf", "trend_tf", "entry_tf", "session", "outcome"][i];
      var el = document.getElementById(id);
      if (el) el.addEventListener("change", function () { S.rec[key] = el.value; persist(true); drawStepsMeta(); });
    });
    document.getElementById("jr-new").addEventListener("click", function () {
      var carry = { pair: S.rec.pair, dir: S.rec.dir, model: S.rec.model, tf: S.rec.tf, trend_tf: S.rec.trend_tf, entry_tf: S.rec.entry_tf };
      S.rec = blank(carry); S.shots = {}; S.pdf = null;
      render(); status("New journal started, defaults carried from the last one.", "ok");
    });
    document.getElementById("jr-set").addEventListener("click", openSettings);
    document.getElementById("jr-refresh").addEventListener("click", function () { S.wall = null; loadWall(); });
    mount.querySelectorAll("[data-mistake]").forEach(function (b) {
      b.addEventListener("click", function () {
        var m = b.dataset.mistake, cur = (S.rec.mistakes || "").split(",").map(function (x) { return x.trim(); }).filter(Boolean);
        var at = cur.indexOf(m);
        if (at >= 0) cur.splice(at, 1); else cur.push(m);
        S.rec.mistakes = cur.join(", ");
        b.classList.toggle("on", at < 0);
        persist(true);
      });
    });
    drawActions();
  }
  function drawStepsMeta() {
    document.querySelectorAll(".jr-step").forEach(function (el) {
      var s = STEPS[+el.dataset.i];
      var tf = rung(s.id);
      var lab = el.querySelector(".jr-tf");
      if (lab) lab.textContent = tf;
    });
  }

  function renderSteps() {
    var host = document.getElementById("jr-steps");
    host.innerHTML = STEPS.map(function (s, i) {
      var st = (S.rec.steps || {})[s.id] || {};
      return '<div class="jr-card jr-step" data-i="' + i + '" data-step="' + s.id + '" tabindex="0">' +
        '<div class="jr-step-h"><span class="jr-n">' + s.n + '</span>' +
          '<b>' + esc(s.title) + '</b><span class="jr-tf">' + esc(rung(s.id)) + '</span></div>' +
        '<p class="jr-rule">' + esc(s.rule) + '</p>' +
        '<div class="jr-chips">' +
          ["yes", "unclear", "no"].map(function (v) {
            return '<button type="button" class="jr-chip ' + v + (st.met === v ? " on" : "") + '" data-met="' + v + '">' + (v === "yes" ? "met" : v === "no" ? "not met" : "unclear") + '</button>';
          }).join("") +
          '<span class="jr-ask">' + esc(s.ask) + '</span>' +
        '</div>' +
        '<div class="jr-checks">' + s.checks.map(function (c) {
          return '<label class="jr-cb"><input type="checkbox" data-check="' + esc(c) + '"' + ((st.checks || {})[c] ? " checked" : "") + '><span>' + esc(c) + '</span></label>';
        }).join("") + '</div>' +
        '<textarea class="jr-note-in" rows="2" data-note placeholder="What is on this board: the level, the candle, the mark.">' + esc(st.note || "") + '</textarea>' +
        '<div class="jr-drop" data-drop>' + (S.shots[s.id]
          ? '<img src="' + esc(S.shots[s.id].dataUrl) + '" alt="snapshot: ' + esc(s.title) + '"><button type="button" class="jr-x" data-clear title="remove">&times;</button><span class="jr-dim">' + Math.round(S.shots[s.id].bytes / 1024) + ' KB</span>'
          : '<span class="jr-drop-i">no snapshot yet</span><span class="jr-drop-t">click, drag an image here, or press Ctrl+V while this step is selected</span>') +
        '<input type="file" accept="image/*" hidden data-file></div>' +
      '</div>';
    }).join("");

    host.querySelectorAll(".jr-step").forEach(function (el) {
      var s = STEPS[+el.dataset.i];
      el.addEventListener("focus", function () { host.querySelectorAll(".jr-step").forEach(function (x) { x.classList.remove("sel"); }); el.classList.add("sel"); });
      el.addEventListener("click", function () { host.querySelectorAll(".jr-step").forEach(function (x) { x.classList.remove("sel"); }); el.classList.add("sel"); });
      el.querySelectorAll("[data-met]").forEach(function (b) {
        b.addEventListener("click", function () {
          var st = stepState(s.id);
          st.met = st.met === b.dataset.met ? "" : b.dataset.met;
          el.querySelectorAll("[data-met]").forEach(function (x) { x.classList.toggle("on", x.dataset.met === st.met); });
          persist(true);
        });
      });
      el.querySelectorAll("[data-check]").forEach(function (c) {
        c.addEventListener("change", function () {
          var st = stepState(s.id); st.checks = st.checks || {}; st.checks[c.dataset.check] = c.checked; persist(true);
        });
      });
      var ta = el.querySelector("[data-note]");
      ta.addEventListener("input", function () { stepState(s.id).note = ta.value; persist(true); });
      var drop = el.querySelector("[data-drop]"), file = el.querySelector("[data-file]");
      drop.addEventListener("click", function (e) { if (!e.target.closest(".jr-x")) file.click(); });
      file.addEventListener("change", function () { if (file.files[0]) attach(s.id, file.files[0]); });
      drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
      drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
      drop.addEventListener("drop", function (e) {
        e.preventDefault(); drop.classList.remove("over");
        var f = (e.dataTransfer.files || [])[0]; if (f) attach(s.id, f);
      });
      var x = el.querySelector("[data-clear]");
      if (x) x.addEventListener("click", function (ev) {
        ev.stopPropagation();
        setShot(s.id, null).then(function () { renderSteps(); persist(true); });
      });
    });
  }

  function attach(stepId, file) {
    status("Reading the snapshot…");
    fileToShot(file).then(function (shot) {
      if (!S.rec.id) { S.rec.id = makeId(S.rec); }
      return setShot(stepId, shot).then(function () {
        renderSteps(); persist(true);
        status("Snapshot attached to beat " + (STEPS.filter(function (s) { return s.id === stepId; })[0] || {}).n + " · " + Math.round(shot.bytes / 1024) + " KB", "ok");
      });
    }).catch(function (e) { status("That image could not be used: " + (e.message || e), "bad"); });
  }

  function drawAi() {
    var el = document.getElementById("jr-ai");
    if (!el) return;
    var a = S.rec.ai;
    var have = STEPS.filter(function (s) { return S.shots[s.id]; }).length;
    el.innerHTML = '<h3>The review</h3>' +
      '<p class="jr-note">' + have + ' of ' + STEPS.length + ' beats have a snapshot. The model reads them against the house rules — the two-sweep gate, the body close, origin decides the target, the 1:2 floor — and grades the process, not the outcome.</p>' +
      (S.aiBusy
        ? '<p class="jr-busy">Reading the board…</p>'
        : '<button type="button" id="jr-ai-go" class="jr-btn">' + (a ? "Rewrite the review" : "Write the review") + '</button>') +
      (a ? '<div class="jr-review">' +
        (a.grade ? '<span class="jr-grade">grade ' + esc(a.grade) + '</span>' : "") +
        (a.model ? '<span class="jr-bym">by ' + esc(a.model) + '</span>' : "") +
        (a.one_line ? '<p class="jr-one" contenteditable="true" data-ai="one_line">' + esc(a.one_line) + '</p>' : "") +
        (a.earned && a.earned.length ? '<p class="jr-h ok">earned</p><ul>' + a.earned.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        (a.missing && a.missing.length ? '<p class="jr-h bad">missing or wrong</p><ul>' + a.missing.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul>" : "") +
        (a.entry_audit ? '<p class="jr-h">entry, stop, target</p><p contenteditable="true" data-ai="entry_audit">' + esc(a.entry_audit) + "</p>" : "") +
        (a.next_time ? '<p class="jr-h">next time</p><p contenteditable="true" data-ai="next_time">' + esc(a.next_time) + "</p>" : "") +
        (a.lesson ? '<p class="jr-h">the rule</p><p class="jr-lesson" contenteditable="true" data-ai="lesson">' + esc(a.lesson) + "</p>" : "") +
        "</div>" : "");
    var go = document.getElementById("jr-ai-go");
    if (go) go.addEventListener("click", runAI);
    el.querySelectorAll("[data-ai]").forEach(function (n) {
      n.addEventListener("blur", function () {
        if (!S.rec.ai) return;
        S.rec.ai[n.dataset.ai] = n.textContent.trim();
        persist(true);
      });
    });
  }

  function drawActions() {
    var el = document.getElementById("jr-actions");
    if (!el) return;
    el.innerHTML =
      '<button type="button" id="jr-pdf" class="jr-btn big">Build the PDF</button>' +
      '<button type="button" id="jr-dl" class="jr-btn">Download</button>' +
      '<button type="button" id="jr-pub" class="jr-btn pub"' + (SET.token ? "" : " title=\"needs a token in Settings\"") + '>' +
        (SET.token ? "Publish to GitHub" : "Publish (needs token)") + '</button>' +
      (S.pdf ? '<span class="jr-out">' + esc(S.pdf.name) + " · " + Math.round(S.pdf.bytes / 1024) + " KB · " + (S.rec.gh ? "published to " + esc(S.rec.gh.path) : "local only") + "</span>" : '<span class="jr-out">nothing built yet</span>');
    el.querySelector("#jr-pdf").addEventListener("click", buildPdf);
    el.querySelector("#jr-dl").addEventListener("click", downloadPdf);
    el.querySelector("#jr-pub").addEventListener("click", function () { publish(); });
  }

  function renderList() {
    var el = document.getElementById("jr-list");
    if (!el) return;
    if (!S.list.length) { el.innerHTML = '<p class="jr-note">Nothing journalled on this device yet.</p>'; return; }
    el.innerHTML = S.list.slice(0, 40).map(function (r) {
      var on = r.id === S.rec.id;
      return '<div class="jr-li' + (on ? " on" : "") + '"><button type="button" data-open="' + esc(r.id) + '">' +
        "<b>" + esc(r.date || "—") + "</b><span>" + esc(r.pair || "—") + " · " + esc(r.dir || "—") +
        (r.outcome ? " · " + esc(r.outcome.toLowerCase()) : "") + "</span>" +
        '<i>' + (r.gh ? "published" : "local") + "</i></button>" +
        '<button type="button" class="jr-del" data-del="' + esc(r.id) + '" title="delete">&times;</button></div>';
    }).join("");
    el.querySelectorAll("[data-open]").forEach(function (b) {
      b.addEventListener("click", function () { open(b.dataset.open); });
    });
    el.querySelectorAll("[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (!confirm("Delete this journal from this device? The PDF already published stays in the repository.")) return;
        var id = b.dataset.del;
        dbAll("shot").then(function (all) {
          return Promise.all((all || []).filter(function (s) { return s.id.indexOf(id + ":") === 0; }).map(function (s) { return dbDel("shot", s.id); }));
        }).then(function () { return dbDel("rec", id); }).then(function () {
          return dbAll("rec");
        }).then(function (all) {
          S.list = (all || []).sort(function (a, b2) { return (b2.date || "").localeCompare(a.date || ""); });
          if (S.rec.id === id) { S.rec = blank(); S.shots = {}; render(); }
          renderList();
          status("Deleted from this device.", "ok");
        });
      });
    });
  }

  function open(id) {
    dbGet("rec", id).then(function (r) {
      if (!r) return status("That journal is not on this device.", "bad");
      S.rec = Object.assign(blank(), r);
      return loadShots().then(function () { render(); status("Opened " + id, "ok"); });
    });
  }

  function openSettings() {
    var host = document.getElementById("jr-settings");
    if (!host.innerHTML) {
      host.innerHTML = '<div class="jr-card jr-set"><h3>Settings — GitHub publishing and the model</h3>' +
        '<div class="jr-grid four">' +
          '<label>Owner<input id="s-owner" value="' + esc(SET.owner) + '"></label>' +
          '<label>Repository<input id="s-repo" value="' + esc(SET.repo) + '"></label>' +
          '<label>Branch<input id="s-branch" value="' + esc(SET.branch) + '"></label>' +
          '<label>Folder<input id="s-folder" value="' + esc(SET.folder) + '"></label>' +
        '</div>' +
        '<label class="jr-lbl">Fine-grained personal access token <small>one repository · Contents: read and write · no admin. Kept in this browser only; never sent anywhere but api.github.com.</small>' +
          '<input id="s-token" type="password" autocomplete="off" placeholder="' + (SET.token ? "•••••••••••• set on this device" : "paste here") + '"></label>' +
        '<label class="jr-lbl">Model, optional <small>blank uses the site\'s vision models in order.</small><input id="s-model" value="' + esc(SET.model) + '" placeholder="meta-llama/llama-4-scout-17b-16e-instruct"></label>' +
        '<div class="jr-set-row"><button type="button" id="s-test" class="jr-btn ghost">Test the token</button>' +
          '<label class="jr-cb"><input type="checkbox" id="s-auto"' + (SET.autoPublish ? " checked" : "") + '><span>publish automatically when the PDF is built</span></label>' +
          '<button type="button" id="s-export" class="jr-btn ghost">Export all journals (JSON)</button>' +
          '<button type="button" id="s-wipe" class="jr-btn ghost">Forget the token</button></div>' +
        '<p class="jr-note">A token in a browser is a real trade-off: anyone with this device can read it, and a cross-site script on any page of this origin could use it. Use a fine-grained token limited to this repository with write on contents only, give it an expiry, and revoke it if the device is shared. The download-only path needs no token at all.</p>' +
        '</div>';
      ["s-owner:owner", "s-repo:repo", "s-branch:branch", "s-folder:folder", "s-model:model"].forEach(function (pair) {
        var p = pair.split(":");
        var el = document.getElementById(p[0]);
        el.addEventListener("input", function () { SET[p[1]] = el.value.trim(); saveSet(); });
      });
      var tok = document.getElementById("s-token");
      tok.addEventListener("input", function () { SET.token = tok.value.trim(); LS.set("smc-j-token", SET.token); drawActions(); });
      document.getElementById("s-auto").addEventListener("change", function (e) { SET.autoPublish = e.target.checked; saveSet(); });
      document.getElementById("s-wipe").addEventListener("click", function () {
        SET.token = ""; LS.del("smc-j-token"); tok.value = ""; drawActions(); status("Token forgotten on this device.", "ok");
      });
      document.getElementById("s-test").addEventListener("click", function () {
        status("Testing the token…");
        var who = null;
        gh("/user").then(function (u) { who = u.login; return gh("/repos/" + SET.owner + "/" + SET.repo); })
          .then(function (repo) {
            var me = who || repo.owner.login;
            return gh("/repos/" + SET.owner + "/" + SET.repo + "/collaborators/" + encodeURIComponent(me))
              .catch(function (e) {
                if (e.status === 404 && who !== me) return gh("/repos/" + SET.owner + "/" + SET.repo + "/collaborators/" + encodeURIComponent(who));
                throw e;
              });
          })
          .then(function (c) {
            var p = c && c.permission;
            if (p === "write" || p === "maintain" || p === "admin") status("Token works · " + SET.owner + "/" + SET.repo + " · permission: " + p, "ok");
            else status("Read works but the permission is '" + (p || "none") + "'. Publishing needs write on contents.", "bad");
          })
          .catch(function (e) {
            status("Token check failed (" + (e.status || "?") + "): " + e.message + ". Check the owner, the repository and that the token has Contents: read and write.", "bad");
          });
      });
      document.getElementById("s-export").addEventListener("click", function () {
        Promise.all([dbAll("rec"), dbAll("shot")]).then(function (both) {
          var recs = (both[0] || []).sort(function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
          var shots = both[1] || [];
          var trades = recs.map(function (r) {
            return { rec: r, shots: shots.filter(function (s) { return s.id.indexOf(r.id + ":") === 0; }) };
          });
          var blob = new Blob([JSON.stringify({ app: "smc-journal", v: 1, at: Date.now(), trades: trades }, null, 1)], { type: "application/json" });
          var url = URL.createObjectURL(blob), a = document.createElement("a");
          a.href = url; a.download = "smc-journals-" + day(new Date()) + ".json";
          document.body.appendChild(a); a.click();
          setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
          status("Backed up " + trades.length + " journals and " + shots.length + " snapshots to a JSON file.", "ok");
        });
      });
    }
    host.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------------------------------------------------------- paste */
  document.addEventListener("paste", function (e) {
    if (!document.getElementById("journal").classList.contains("show")) return;
    var sel = mount.querySelector(".jr-step.sel") || mount.querySelector(".jr-step");
    if (!sel) return;
    var items = (e.clipboardData || {}).items || [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.indexOf("image") === 0) {
        var f = items[i].getAsFile();
        if (f) { e.preventDefault(); attach(sel.dataset.step, f); }
        return;
      }
    }
  });

  // The tab is a form, not an essay: let it use more width while it is open, and hand the
  // reading measure back to the MASTERY tab the moment the other button is clicked.
  function wide(on) {
    var m = document.querySelector("main");
    if (m) m.classList.toggle("jr-wide", !!on);
  }
  function followTabs() {
    var btns = document.querySelectorAll("nav button[data-tab]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function (e) { wide(e.currentTarget.dataset.tab === "journal"); });
    }
    var openBtn = document.querySelector('nav button[data-tab].active');
    wide(!openBtn || openBtn.dataset.tab === "journal");
  }

  /* ---------------------------------------------------------------- start */
  followTabs();
  openDb().then(function () { return dbAll("rec"); }).then(function (all) {
    S.list = (all || []).sort(function (a, b) { return (b.date || "").localeCompare(a.date || "") || (b.created || 0) - (a.created || 0); });
    if (S.list.length) S.rec = Object.assign(blank(), S.list[0]);
    return loadShots();
  }).catch(function () { }).then(function () {
    render();
    renderList();
    var h = (location.hash || "").toLowerCase();
    if (h.indexOf("pdf") >= 0 || h.indexOf("journal") >= 0) {
      var b = document.querySelector('nav button[data-tab="journal"]');
      if (b) b.click();
      wide(true);
    }
  });
})();
