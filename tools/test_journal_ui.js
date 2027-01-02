/* Node-only integration test for the journal tab. Not loaded by the site.

   It mounts mastery.html's journal markup in jsdom, loads the real assets/js/journal-pdf.js
   and assets/js/journal.js, fakes IndexedDB and fetch (the fetch fake serves the real
   repository files, so the site-key assembly is exercised too), then drives the page the
   way a trader does: fill the ticket, build the PDF, publish it to GitHub.

     npm install --no-save jsdom fake-indexeddb          # once, anywhere
     NODE_PATH=/path/to/node_modules node tools/test_journal_ui.js

   Exit code 0 means every check passed. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const fakeIDB = require("fake-indexeddb");

const ROOT = path.resolve(__dirname, "..");
const PDF = require(path.join(ROOT, "assets/js/journal-pdf.js"));
const { jsPDF } = require(path.join(ROOT, "assets/vendor/jspdf.umd.min.js"));

const SITE = "https://vincevision.github.io/tradingsmc.github.io/";

/* Real pixel size, read out of the file's own bytes: PNG IHDR, JPEG SOF, GIF screen
   descriptor, SVG width/height or viewBox. No image library, nothing typed. Every ratio the site
   declares is checked against this, because a lightbox box sized by a ratio its file does not
   have crops the picture and says nothing while doing it. Null for a format it cannot read, so a
   caller skips that box rather than guessing at it. */
/* WCAG relative luminance and contrast ratio, from hex. Used to hold a promise rather
   than a feeling: dark mode must not be harder to read than the light page it replaces. */
const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (fg, bg) => {
  const a = lum(fg), b = lum(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
};
const imgDims = (buf) => {
  if (buf.length > 24 && buf.slice(1, 4).toString("latin1") === "PNG") {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf.slice(0, 4).toString("latin1") === "GIF8") {
    return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    for (let i = 2; i + 9 < buf.length;) {
      if (buf[i] !== 0xff) { i++; continue; }
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
        return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return null;
  }
  if (/<svg/i.test(buf.slice(0, 400).toString("utf8"))) {
    const t = buf.toString("utf8");
    const wh = t.match(/<svg[^>]*\swidth="([\d.]+)"[^>]*\sheight="([\d.]+)"/i);
    if (wh) return { w: Math.round(+wh[1]), h: Math.round(+wh[2]) };
    const vb = t.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/i);
    if (vb) return { w: Math.round(+vb[1]), h: Math.round(+vb[2]) };
  }
  return null;
};
const reads = { github: [], lazy: [], groq: [], wall: 0 };
// a 48x28 JPEG of invented candles, so the snapshot path is exercised without a fixture file
const JPEG = "data:image/jpeg;base64," + "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAAcADADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwDwTTNC1HU4GmsbfzYlbYTvVecA45I9RWbXpfw0/wCQFP8A9fLf+gpWl4e0nTpfhPLeS6faPdi0umE7QqXyDJg7sZyMDH0p0qjnOUX0Hn7o5Rg8LibOTquz20floeRVta34W1nRLVLnVLPyIXcRhvNRssQTjCknoDVu98LfZfDa6r9s3Zijk8rysfeI4zntn0r1L4oIsmn6Kkiq6NqsKsrDIIIfIIq41Iyi5R6HnZo8Vl+PwmDnFL23fXTSzVn67nhFFek694btdS17RdNtFhsftPn7pIoR/CoYZAxnp6965bxt4c/4RjVYrL7V9q8yETb/AC9mMswxjJ/u/rRSqe0gpo7sx9ngMe8unO9RJPZ7NfcdD8PdQs7XRZkuru3hc3DMFkkVSRtXnBNY1j421Gy8MtocUFobRopIi7I2/Dlied2M/MccVy9FKFJQlKXc2zGtDMcPRw9eCapbevc9B1fULOTwDHbpd27XAt4F8oSKWyCmRjOeMGqd745v/EF1plvqUdlDbw3sU5eNWXGDjkliMYJriqKVOioRcU9y8wxMMwxNHFVYLmpJKPyd/wAT0TxT4iTT9W0fUdKmtLqa2875d+9RuULztOehPftXJ+KPEF14k1CO8vo4I5UiEQEKkDAJPcnn5jWPRVUqfs4KCMcxnDH414+cEptJfJK1j//Z";

const HTML = `<!doctype html><html><head><meta charset="utf-8"></head><body>
<nav><button data-tab="mastery" class="mastery">MASTERY</button><button data-tab="journal" class="jr-jnav">JOURNAL</button></nav>
<main>
<section id="mastery" class="tab"></section>
<section id="journal" class="tab show"><div id="journal-app" class="jr"></div></section>
</main>
<script>
  const btns=document.querySelectorAll('nav button[data-tab]');const tabs=document.querySelectorAll('.tab');
  function show(id){tabs.forEach(t=>t.classList.toggle('show',t.id===id));btns.forEach(b=>b.classList.toggle('active',b.dataset.tab===id));history.replaceState(null,'','#'+id);}
  btns.forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
</script>
</body></html>`;

const dom = new JSDOM(HTML, { url: SITE + "mastery.html", runScripts: "dangerously", pretendToBeVisual: true });
const win = dom.window;
win.indexedDB = fakeIDB.indexedDB || new fakeIDB.IDBFactory();
win.SMC_JOURNAL_PDF = PDF;
win.jspdf = { jsPDF: jsPDF };
win.URL.createObjectURL = () => "blob:fake";
win.URL.revokeObjectURL = () => { };
win.localStorage.setItem("smc-j-token", "ghp_test_token_for_the_harness");

win.fetch = function (url, opts) {
  opts = opts || {};
  const u = String(url);
  const json = (obj, code) => Promise.resolve({
    ok: !code || code < 400, status: code || 200,
    json: () => Promise.resolve(obj), text: () => Promise.resolve(JSON.stringify(obj))
  });
  const file = (rel) => {
    const p = path.join(ROOT, rel);
    return Promise.resolve({ ok: fs.existsSync(p), status: fs.existsSync(p) ? 200 : 404, text: () => Promise.resolve(fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "") });
  };
  if (u.includes("assets/chat/knowledge.json")) { reads.lazy.push(u); return file("assets/chat/knowledge.json"); }
  if (u.includes("assets/js/chat.js")) { reads.lazy.push(u); return file("assets/js/chat.js"); }
  if (u.includes("assets/js/site.js")) { reads.lazy.push(u); return file("assets/js/site.js"); }
  if (u.includes("assets/css/style.css")) { reads.lazy.push(u); return file("assets/css/style.css"); }
  if (u.includes("api.groq.com")) {
    reads.groq.push(JSON.parse(opts.body));
    return json({ choices: [{ message: { content: JSON.stringify({
      grade: "A", one_line: "Every beat is present and in order; the only fault is the stop being nudged.",
      earned: ["HTF draw named before the direction", "Second sweep taken inside the zone", "Shift is a body close"],
      missing: ["Stop moved once while in drawdown"],
      entry_audit: "Entry at the zone edge, 1:3.7 to the pool, above the 1:2 floor.",
      next_time: "Put the partial at the first pool and leave the stop alone.",
      lesson: "A shift after one sweep is a gamble; after the second it is a ticket."
    }) } }] });
  }
  if (u.includes("api.github.com/user")) return json({ login: "vincevision" });
  if (/\/contents\/pdf\//.test(u) && opts.method === "PUT") {
    reads.github.push({ method: "PUT", url: u, body: JSON.parse(opts.body) });
    return json({ content: { sha: "abc123", download_url: SITE + "pdf/x.pdf" }, commit: { html_url: SITE.replace(/\/$/, "") + "/commit/deadbeef" } });
  }
  if (/\/contents\/pdf($|\?)/.test(u)) {
    reads.wall++;
    return json([
      { name: "2026-12-26-eur-usd-short-1h-15m.pdf", size: 71400, download_url: SITE + "pdf/a.pdf" },
      { name: "README.md", size: 900, download_url: SITE + "pdf/README.md" }
    ]);
  }
  if (/\/contents\/pdf\//.test(u)) return Promise.resolve({ ok: false, status: 404, text: () => Promise.resolve(JSON.stringify({ message: "Not Found" })) });
  if (/\/collaborators\//.test(u)) return json({ permission: "write" });
  if (/\/repos\//.test(u)) return json({ full_name: "vincevision/tradingsmc.github.io", owner: { login: "vincevision" } });
  return Promise.resolve({ ok: false, status: 404, text: () => Promise.resolve("{}") });
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let checks = 0;
const fail = [];
function check(name, cond, extra) {
  checks++;
  console.log((cond ? "  ok   " : "  FAIL ") + name + (extra ? "  [" + extra + "]" : ""));
  if (!cond) fail.push(name);
}
function set(id, value) {
  const el = win.document.getElementById(id);
  if (!el) { check("field #" + id + " exists", false); return; }
  el.value = value;
  el.dispatchEvent(new win.Event("input", { bubbles: true }));
  el.dispatchEvent(new win.Event("change", { bubbles: true }));
}
function clickId(id) {
  const el = win.document.getElementById(id);
  if (!el) { check("button #" + id + " exists", false); return false; }
  el.dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  return true;
}

const watchdog = setTimeout(() => { console.log("\nFAIL  the harness hung waiting on storage"); process.exit(3); }, 45000);
watchdog.unref && 0;

(async function main() {
  const code = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");
  win.eval(code("assets/js/journal-pdf.js"));
  win.eval("(function(){window.SMC_JOURNAL_PDF = this.SMC_JOURNAL_PDF || window.SMC_JOURNAL_PDF;})()");
  win.eval(code("assets/js/journal.js"));
  await sleep(700);

  const d = win.document;
  console.log("\nmount");
  check("the app replaced its placeholder", !!d.querySelector(".jr-bar"), d.getElementById("journal-app").className);
  check("six beats are rendered", d.querySelectorAll(".jr-step").length === 6, d.querySelectorAll(".jr-step").length + " cards");
  check("every beat asks for a snapshot", d.querySelectorAll("[data-drop]").length === 6);
  check("met / unclear / not met chips per beat", d.querySelectorAll("[data-met]").length === 18);
  check("confirmation beat carries the two-sweep gate", /second sweep/i.test(d.querySelector('[data-step="confirm"]').textContent));
  const tfLabel = (id) => d.querySelector('[data-step="' + id + '"] .jr-tf').textContent.trim();
  check("the draw is named on the direction rung", tfLabel("draw") === "4H", tfLabel("draw"));
  check("the sweep and the tap belong to the trend rung, not the entry rung",
    tfLabel("sweep") === "1H" && tfLabel("retrace") === "1H", tfLabel("sweep") + " / " + tfLabel("retrace"));
  check("the shift is one rung below the zone it taps", tfLabel("confirm") === "15m", tfLabel("confirm"));

  console.log("\nwall");
  await sleep(250);
  const wall = d.getElementById("jr-wall");
  check("published folder read from the repository", reads.wall >= 1, "calls: " + reads.wall);
  check("only the PDFs are listed", /eur-usd-short/.test(wall.textContent) && !/README\.md/.test(wall.textContent), wall.textContent.trim().slice(0, 60));

  console.log("\nticket");
  set("f-pair", "EUR/USD"); set("f-dir", "short"); set("f-model", "sweep"); set("f-ttf", "1H"); set("f-etf", "15m");
  set("f-entry", "1.4935"); set("f-stop", "1.4966"); set("f-target", "1.4820");
  set("f-risk", "1"); set("f-bal", "5000");
  set("f-outcome", "TP hit"); set("f-rr-out", "3.9");
  set("f-bias", "Daily drawn to the unswept low at 1.4820.");
  set("f-lesson", "The first shift was the raid; the second sweep made it tradeable.");
  await sleep(50);
  const math = d.getElementById("jr-rr").textContent;
  check("risk : reward computed", /1 : 3\.71/.test(math), math.trim().slice(0, 60));
  check("the 1:2 floor is reported as clear", /floor is clear/.test(math));
  set("f-target", "1.4900");
  await sleep(50);
  check("an under-1:2 target is flagged", /under the 1:2 floor/.test(d.getElementById("jr-rr").textContent), d.getElementById("jr-rr").textContent.trim().slice(0, 60));
  set("f-target", "1.4820");

  console.log("\nbeats");
  const step = d.querySelector('[data-step="confirm"]');
  step.querySelector('[data-met="yes"]').dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  const cb = step.querySelector("[data-check]");
  cb.checked = true; cb.dispatchEvent(new win.Event("change", { bubbles: true }));
  step.querySelector("[data-note]").value = "Second sweep of the internal high, shift closed below 1.4928.";
  step.querySelector("[data-note]").dispatchEvent(new win.Event("input", { bubbles: true }));
  d.querySelector('[data-step="draw"]').querySelector('[data-met="no"]').dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  d.querySelector('[data-mistake="no second sweep"]').dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  await sleep(60);
  check("a beat can be marked met", step.querySelector('[data-met="yes"]').className.includes("on"));
  check("and another marked not met", d.querySelector('[data-step="draw"] [data-met="no"]').className.includes("on"));
  check("mistake tags toggle", d.querySelector('[data-mistake="no second sweep"]').className.includes("on"));
  check("the sweep card states what the trend timeframe produces",
    /sweep, then a shift and a break, is what makes the zone/i.test(d.querySelector('[data-step="sweep"] .jr-rule').textContent),
    d.querySelector('[data-step="sweep"] .jr-rule').textContent.slice(-58));
  check("and says the pullbacks inside it are internal structure",
    /internal structure while the swing point holds/i.test(d.querySelector('[data-step="sweep"] .jr-rule').textContent));

  console.log("\npdf");
  clickId("jr-pdf");
  await sleep(900);
  const out = d.querySelector(".jr-out").textContent;
  const m = out.match(/([\w.\-]+\.pdf) · (\d+) KB/);
  check("a PDF was built", !!m, out.trim());
  // the prefix is today's date, so this guard used to be a countdown: it hardcoded 2026 and died on
  // 1 January 2027 for no reason but the calendar. What is actually being claimed is that the name
  // leads with a real date, then the market, then the direction — so validate the date as a date.
  const pdfStamp = m ? m[1].match(/^(\d{4})-(\d\d)-(\d\d)/) : null;
  const realDay = !!pdfStamp && (function () {
    const y = +pdfStamp[1], mo = +pdfStamp[2], da = +pdfStamp[3];
    const d = new Date(Date.UTC(y, mo - 1, da));
    return mo >= 1 && mo <= 12 && d.getUTCFullYear() === y && d.getUTCMonth() === mo - 1 && d.getUTCDate() === da;
  })();
  check("named by date, market and direction", !!m && /^\d{4}-\d\d-\d\d-eur-usd-short(-.*)?\.pdf$/.test(m[1]) && realDay,
    (m ? m[1] : "none") + (realDay ? " · a real calendar date" : " · not a real date"));
  check("size is screenshot-sized, not megabytes", m && +m[2] < 400, m && m[2] + " KB");
  check("status reports it", /PDF ready/.test(d.getElementById("jr-status").textContent), d.getElementById("jr-status").textContent.trim());

  console.log("\ngithub");
  clickId("jr-pub");
  await sleep(900);
  const put = reads.github[0];
  check("PUT sent to the contents API", !!put, reads.github.length + " calls");
  check("into pdf/<file>.pdf", put && /\/contents\/pdf\/\d{4}-\d\d-\d\d-.*eur-usd-short.*\.pdf$/.test(put.url), put && put.url.replace("https://api.github.com", ""));
  check("the branch is main", put && put.body.branch === "main", put && put.body.branch);
  check("base64 payload present", put && typeof put.body.content === "string" && put.body.content.length > 100, put && Math.round(put.body.content.length / 1024) + " KB b64");
  check("commit message names the trade", put && /^Journal EUR\/USD 20/.test(put.body.message), put && put.body.message);
  check("status says published", /Published · pdf\//.test(d.getElementById("jr-status").textContent), d.getElementById("jr-status").textContent.trim());
  check("token stayed out of the file list", !fs.readFileSync(path.join(ROOT, "assets/js/journal.js"), "utf8").includes("ghp_"), "no literal token in journal.js");

  console.log("\nstorage");
  await sleep(400);
  const dbs = await new Promise((res) => fakeIDB.indexedDB.open("smc-journal").onsuccess = (e) => res(e.target.result));
  const recs = await new Promise((res) => {
    const t = dbs.transaction("rec", "readonly").objectStore("rec").getAll();
    t.onsuccess = () => res(t.result);
  });
  check("the journal is saved on the device", recs.length === 1, recs.length + " record(s)");
  check("with its ticket", recs[0] && recs[0].entry === "1.4935" && recs[0].outcome === "TP hit");
  check("with the three rungs", recs[0] && recs[0].trend_tf === "1H" && recs[0].entry_tf === "15m",
    recs[0] && [recs[0].tf, recs[0].trend_tf, recs[0].entry_tf].join(" -> "));
  check("with the beats and their notes", recs[0] && recs[0].steps.confirm.met === "yes" && recs[0] && recs[0].steps.draw.met === "no");
  check("and the publish receipt", recs[0] && recs[0].gh && /pdf\//.test(recs[0].gh.path), recs[0] && recs[0].gh && recs[0].gh.path);
  check("list shows it as published", /published/.test(d.getElementById("jr-list").textContent), d.getElementById("jr-list").textContent.replace(/\s+/g, " ").trim().slice(0, 70));

  console.log("\nsnapshots");
  const recId = recs[0].id;
  await new Promise((res, rej) => {
    const txn = dbs.transaction("shot", "readwrite");
    txn.objectStore("shot").put({ id: recId + ":confirm", dataUrl: JPEG, w: 48, h: 28, bytes: 850, step: "confirm", made: Date.now() });
    txn.oncomplete = res; txn.onabort = () => rej(txn.error || new Error("aborted"));
  });
  d.querySelector("#jr-list [data-open]").dispatchEvent(new win.MouseEvent("click", { bubbles: true }));
  await sleep(400);
  check("a stored snapshot comes back with the trade", !!d.querySelector('[data-step="confirm"] .jr-drop img'));
  check("the dropzone shows its weight", /KB/.test(d.querySelector('[data-step="confirm"] .jr-dim').textContent), d.querySelector('[data-step="confirm"] .jr-dim').textContent);
  check("beats with a picture are counted for the review", /1 of 6 beats have a snapshot/.test(d.getElementById("jr-ai").textContent), (d.getElementById("jr-ai").textContent.match(/\d+ of \d+/) || [])[0]);

  console.log("\npdf with the picture");
  clickId("jr-pdf");
  await sleep(1200);
  const out2 = d.querySelector(".jr-out").textContent;
  const kbSize = +((out2.match(/· (\d+) KB/) || [0, 0])[1]);
  check("the PDF carries the snapshot", kbSize > 1, out2.trim());
  check("and stays small", kbSize < 400, kbSize + " KB");

  console.log("\nthe review");
  win.confirm = () => true;
  clickId("jr-ai-go");
  await sleep(900);
  const body = reads.groq[0];
  check("the model was called", !!body, reads.groq.length + " call(s)");
  check("with a vision model", /vision|scout|maverick|llava|gemma/i.test(body ? body.model : ""), body && body.model);
  check("carrying the house rules", body && /THE HOUSE RULES/.test(JSON.stringify(body.messages)) && /1:2 floor/.test(JSON.stringify(body.messages)));
  check("and the ticket, not just the pictures", body && /risk:reward 1:3.71/.test(JSON.stringify(body.messages)));
  check("and the three rungs with the one-below rule spelled out", body && /one rung below the zone that hosts the tap/.test(JSON.stringify(body.messages)));
  check("and the trend zone rule the model has to apply",
    body && /internal structure, not a new leg/.test(JSON.stringify(body.messages))
      && /Entering before the sweep and the shift is the trap/.test(JSON.stringify(body.messages)));
  const imgCount = body ? (JSON.stringify(body.messages).match(/"image_url":\{/g) || []).length : 0;
  check("exactly one image per attached beat", imgCount === 1, imgCount + " images");
  const review = d.querySelector(".jr-review");
  check("the review renders on the page", !!review && /grade A/i.test(review.textContent), review && review.textContent.replace(/\s+/g, " ").slice(0, 40));
  check("earned and missing are separated", review && review.querySelectorAll("ul").length === 2);
  check("the lesson line made it through", review && /after the second it is a ticket/.test(review.textContent));
  await sleep(400);
  const rec2 = await new Promise((res) => {
    const t = dbs.transaction("rec", "readonly").objectStore("rec").get(recId);
    t.onsuccess = () => res(t.result);
  });
  check("the review is stored with the trade", rec2 && rec2.ai && rec2.ai.grade === "A" && rec2.ai.earned.length === 3);

  console.log("\nlazy loading");
  const masterySrc = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");
  check("mastery.html never loads jsPDF itself", !/<script[^>]+jspdf/i.test(masterySrc), "no script tag for the 420 KB library");
  check("journal.js is what pulls it in, on first build", /assets\/vendor\/jspdf\.umd\.min\.js/.test(fs.readFileSync(path.join(ROOT, "assets/js/journal.js"), "utf8")));
  check("no script tag was injected once the library was already there",
    !Array.from(d.querySelectorAll("script[src]")).some((s) => /jspdf/.test(s.src)), d.querySelectorAll("script[src]").length + " script tags");
  check("the site files are read from the site's own folder",
    reads.lazy.length >= 3 && reads.lazy.every((u) => u.startsWith(SITE + "assets/")), reads.lazy.map((u) => u.replace(SITE, "")).join(" , "));
  check("every one of them carries the page's own cache-bust",
    reads.lazy.every((u) => /[?&]v=\d+/.test(u)), reads.lazy.map((u) => u.split("/").pop()).join(" , "));

  console.log("\nthe real page");
  // Second pass: load mastery.html as it is committed, with its own tab script, and drive it.
  const masteryHtml = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");
  const stubInto = (w) => {
    w.indexedDB = fakeIDB.indexedDB || new fakeIDB.IDBFactory();
    w.SMC_JOURNAL_PDF = PDF;
    w.jspdf = { jsPDF: jsPDF };
    w.URL.createObjectURL = () => "blob:fake"; w.URL.revokeObjectURL = () => { };
    w.fetch = win.fetch;
  };
  // beforeParse: the page's own inline scripts run while the document is parsed, so the
  // stubs have to be in place before that, not after.
  const real = new JSDOM(masteryHtml,
    { url: SITE + "mastery.html#journal", runScripts: "dangerously", pretendToBeVisual: true, beforeParse: stubInto });
  const rw = real.window;
  rw.eval(code("assets/js/journal.js"));
  await sleep(800);
  const rd = rw.document;
  check("the JOURNAL button is in the page's own nav", !!rd.querySelector('nav button[data-tab="journal"]'));
  check("the journal tab is the one shown", rd.getElementById("journal").classList.contains("show") && !rd.getElementById("mastery").classList.contains("show"));
  check("the app mounted inside the real section", !!rd.querySelector("#journal .jr-bar") && rd.querySelectorAll("#journal .jr-step").length === 6);
  check("the strategy tab is untouched, reference boards and all", /Reference setups · the two boards/.test(rd.getElementById("mastery").textContent)
    && /Pinned reference 1/.test(rd.getElementById("mastery").textContent));
  // Site plumbing, added with the sixth tab: a hash may now name an anchor inside a tab. Search
  // results and the case study's own cross-links do exactly that, so loading mastery.html#pc-9 has
  // to land on the reader's frame — not on MASTERY with the anchor hidden inside a closed tab —
  // while a hash that names nothing at all must keep the behaviour it always had.
  const deep = new JSDOM(masteryHtml,
    { url: SITE + "mastery.html#pc-9", runScripts: "dangerously", pretendToBeVisual: true, beforeParse: stubInto });
  await sleep(150);
  const dd = deep.window.document;
  check("a deep link to one frame opens the tab that holds it",
    dd.getElementById("profitability").classList.contains("show")
    && !dd.getElementById("mastery").classList.contains("show")
    && !dd.getElementById("journal").classList.contains("show")
    && dd.querySelector('nav button[data-tab="profitability"]').classList.contains("active"),
    dd.getElementById("profitability").classList.contains("show") ? "#pc-9 opened PROFITABILITY" : "it stayed on another tab");
  const lost = new JSDOM(masteryHtml,
    { url: SITE + "mastery.html#no-such-anchor-on-this-page", runScripts: "dangerously", pretendToBeVisual: true, beforeParse: stubInto });
  await sleep(150);
  check("and a hash naming nothing still falls back to MASTERY, as it always did",
    lost.window.document.getElementById("mastery").classList.contains("show"));

  // the trend-timeframe rule, pinned where the trend timeframe is named
  const tzone = (masteryHtml.match(/<span class="add-t">The trend timeframe is where the zone is made<\/span>([\s\S]*?)<\/div>/) || [])[1] || "";
  check("the trend timeframe section is on the page", !!tzone);
  check("it says a sweep, a shift and a break give the zone",
    /A sweep, then a shift, then a break/.test(tzone) && /the zone we will be trading/.test(tzone));
  check("it says the pullbacks are internal structure while the swing holds",
    /any pullback into that range is just/.test(tzone) && /internal structure/.test(tzone)
      && /as long as price does not break the swing point/.test(tzone));
  check("it says a valid setup moves with the major trend", /moves with the major trend/.test(tzone));
  check("it says to wait for the sweep and the shift so you are not trapped",
    /Always wait for the liquidity sweep and the shift/.test(tzone) && /keeps you out of the trap/.test(tzone));
  check("and it is inside step 2, not floating at the end of the page",
    masteryHtml.indexOf("The trend timeframe is where the zone is made") > masteryHtml.indexOf("Drop down and mark the trend")
      && masteryHtml.indexOf("The trend timeframe is where the zone is made") < masteryHtml.indexOf('class="num">3<'));
  check("the ladder note carries the short version of it",
    /What the trend rung is for/.test(masteryHtml) && /The trend rung says the zone is live/.test(masteryHtml));
  check("the tab widens for the form and hands the measure back", rd.querySelector("main").className.includes("jr-wide"));
  rd.querySelector('nav button[data-tab="mastery"]').dispatchEvent(new rw.MouseEvent("click", { bubbles: true }));
  await sleep(120);
  check("and narrows again on MASTERY", !rd.querySelector("main").className.includes("jr-wide"));

  // ---- the PICTURES tab -------------------------------------------------------------
  // A third pass, entered straight at #pictures, with the generated index in place before
  // the page's own scripts run — the way a browser would fetch assets/js/pictures.js.
  const picPass = new JSDOM(masteryHtml, {
    url: SITE + "mastery.html#pictures", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse: (w) => { w.eval(code("assets/js/pictures.js")); stubInto(w); }
  });
  await sleep(150);
  const pd = picPass.window.document, pw = picPass.window;
  const picSection = (masteryHtml.match(/<section id="pictures"[\s\S]*?<\/section>/) || [""])[0];
  check("the fifth tab is offered in the page's own nav",
    !!rd.querySelector('nav button[data-tab="pictures"]') && !!rd.getElementById("pictures"),
    "PICTURES button + section");
  check("the tab's prose states no count a folder could outgrow",
    !/\b\d+\s+(pictures|folders|files|images)\b/i.test(picSection),
    "counts come from the files at render time");
  const diskImgs = [];
  (function imgWalk(dir) {
    fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
      const fp = path.join(dir, e.name);
      if (e.isDirectory()) imgWalk(fp);
      else if (/\.(png|jpe?g|gif|webp|svg)$/i.test(e.name)) diskImgs.push(fp);
    });
  })(path.join(ROOT, "assets/img"));
  const cards0 = pd.querySelectorAll("#pics .pic");
  check("the wall draws one card for every picture on disk",
    pw.PICTURES.length === diskImgs.length && cards0.length === diskImgs.length,
    cards0.length + " cards · " + pw.PICTURES.length + " entries · " + diskImgs.length + " files");
  // the index must not only be complete, it must be truthful about each file
  const wrongIdx = [];
  (pw.PICTURES || []).forEach((p) => {
    const fp = path.join(ROOT, p.src);
    if (!fs.existsSync(fp)) { wrongIdx.push(p.src + " is not on disk"); return; }
    const d = imgDims(fs.readFileSync(fp));
    if (d && (d.w !== p.w || d.h !== p.h)) wrongIdx.push(p.file + " indexed " + p.w + "x" + p.h + ", file is " + d.w + "x" + d.h);
    if (!p.pages.length) return;
    const host = fs.readFileSync(path.join(ROOT, p.pages[0]), "utf8");
    if (host.indexOf(p.file) < 0) wrongIdx.push(p.file + " claims " + p.pages[0] + " embeds it, and it does not");
  });
  check("every index entry tells the truth about its file", wrongIdx.length === 0,
    wrongIdx.length ? wrongIdx.slice(0, 2).join(" | ") : pw.PICTURES.length + " entries re-measured against the bytes");
  check("a card's box admits the picture's real shape",
    [...cards0].every((c) => {
      const b = c.querySelector(".pic-btn"), st = b.getAttribute("style") || "";
      const e = pw.PICTURES[+b.getAttribute("data-i")];
      return !e.w || st.indexOf("aspect-ratio:" + e.w + "/" + e.h) >= 0;
    }),
    cards0.length + " boxes, none cropping its own file");
  check("no card guesses a lesson: its caption is the page's own",
    (pw.PICTURES || []).filter((p) => p.cap).length >= pw.PICTURES.length * 0.9 &&
    [...cards0].filter((c) => c.querySelector(".pic-c")).length === (pw.PICTURES || []).filter((p) => p.cap).length,
    (pw.PICTURES || []).filter((p) => p.cap).length + " of " + pw.PICTURES.length + " reuse a figcaption");
  check("the folder filter lists each folder and the orphan bucket",
    pd.querySelectorAll("#pic-f option").length === new Set(pw.PICTURES.map((p) => p.folder)).size + 2,
    pd.querySelectorAll("#pic-f option").length + " options");
  check("the loose bucket finds pictures no page embeds",
    !!pd.querySelector('#pic-f option[value="__loose__"]') && /Nothing embeds it/.test(pd.getElementById("pic-f").textContent),
    pd.querySelector('#pic-f option[value="__loose__"]').textContent.trim());
  const firstBtn = pd.querySelector("#pics .pic-btn");
  const firstIdx = +firstBtn.getAttribute("data-i");
  firstBtn.dispatchEvent(pw.MouseEvent && new pw.MouseEvent("click", { bubbles: true }));
  check("pressing a card opens the viewer with the file's facts",
    pd.getElementById("picbox").classList.contains("on") &&
    new RegExp(String(pw.PICTURES[firstIdx].w)).test(pd.querySelector("#picbox figcaption").textContent) &&
    pd.querySelector("#picbox figcaption b").textContent.includes(pw.PICTURES[firstIdx].file),
    pd.querySelector("#picbox figcaption b") && pd.querySelector("#picbox figcaption b").textContent);
  pd.dispatchEvent(new pw.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
  check("escape closes it", !pd.getElementById("picbox").classList.contains("on"));
  // lazy: a reader who never opens the tab never pays for the wall
  const picLazy = new JSDOM(masteryHtml, {
    url: SITE + "mastery.html#mastery", runScripts: "dangerously", pretendToBeVisual: true,
    beforeParse: (w) => { w.eval(code("assets/js/pictures.js")); stubInto(w); }
  });
  await sleep(150);
  check("the wall is not built until the tab is opened",
    picLazy.window.document.querySelectorAll("#pics .pic").length === 0, "0 cards on a cold load");
  picLazy.window.document.querySelector('nav button[data-tab="pictures"]')
    .dispatchEvent(picLazy.window.document.createEvent ? new picLazy.window.MouseEvent("click", { bubbles: true }) : null);
  await sleep(120);
  check("opening it builds the wall", picLazy.window.document.querySelectorAll("#pics .pic").length === diskImgs.length,
    picLazy.window.document.querySelectorAll("#pics .pic").length + " cards after the click");
  const lq = picLazy.window.document.getElementById("pic-q");
  lq.value = "sweep"; lq.dispatchEvent(new picLazy.window.Event("input"));
  const seen = picLazy.window.document.querySelectorAll("#pics .pic").length;
  check("the search narrows the wall and says how much it kept",
    seen > 0 && seen < diskImgs.length && /of \d+/.test(picLazy.window.document.getElementById("pic-n").textContent),
    seen + " of " + diskImgs.length + " match \"sweep\"");
  check("no key or token written into the shipped files",
    !fs.readFileSync(path.join(ROOT, "assets/js/journal-pdf.js"), "utf8").includes("gsk_")
    && !fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8").includes("ghp_"));
  const rv = rd.querySelector("#clip-mastery-slot video");
  check("the player is on the page at once, no probe first", !!rv);
  rv.dispatchEvent(new rw.Event("error"));
  await sleep(200);
  check("a failed video with no file behind it reads as unreachable, not as absent",
    /could not reach the clip at that address/.test(rd.getElementById("clip-mastery-slot").textContent)
      && /If the file is not in the repository/.test(rd.getElementById("clip-mastery-slot").textContent),
    rd.getElementById("clip-mastery-slot").textContent.trim().slice(0, 52));
  check("and it still hands the reader the address to try by hand",
    !!rd.querySelector('#clip-mastery-slot a[href^="videos/mastery.mp4"]'));

  console.log("\nthe clip, once it is uploaded");
  // Same page, but now HEAD answers for videos/mastery.mp4, as it will after the upload.
  const clipUp = new JSDOM(masteryHtml,
    { url: SITE + "mastery.html", runScripts: "dangerously", pretendToBeVisual: true,
      beforeParse: (w) => { stubInto(w); w.HTMLMediaElement.prototype.canPlayType = () => "maybe";
        w.fetch = (u, o) => (/\.mp4$/.test(String(u))
        ? Promise.resolve({ ok: true, status: 200, headers: { get: (h) => (String(h).toLowerCase() === "content-length" ? "18400000" : null) } })
        : win.fetch(u, o)); } });
  const up = clipUp.window;
  await sleep(500);
  const mp4 = path.join(ROOT, "videos/mastery.mp4");
  check("the clip is really in the repository", fs.existsSync(mp4), fs.existsSync(mp4) ? (Math.round(fs.statSync(mp4).size / 1024) + " KB") : "absent");
  check("and it is an MP4, not a renamed something else", fs.existsSync(mp4) && fs.readFileSync(mp4).slice(4, 8).toString("latin1") === "ftyp");
  check("videos/readme.md stopped calling it missing", !/not uploaded yet/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8")));
  const v = up.window.document.querySelector("#clip-mastery-slot video");
  check("the frame becomes a player", !!v);
  check("the frame adapts to the video's own shape", !!v && /(^| )auto( |$)/.test(up.window.document.getElementById("clip-mastery-slot").className),
    up.window.document.getElementById("clip-mastery-slot").className);
  check("pointed at videos/mastery.mp4", !!v && /videos\/mastery\.mp4$/.test(v.getAttribute("src")), v && v.getAttribute("src"));
  check("preloading metadata only", !!v && v.getAttribute("preload") === "metadata", v && v.getAttribute("preload"));
  check("and the player has its controls", !!v && v.controls === true);

  // the file exists but a browser refuses it: the note must blame the codec, not the upload

  // the second clip: swing structure and internal structure, pinned inside Step 2
  const SWING = "videos/INTERNAL AND SWING STRUCTURE.mp4";
  const sw = up.window.document.querySelector("#clip-swing-slot video");
  check("both clips get a player from one loader",
    !!up.window.document.querySelector("#clip-mastery-slot video") && !!sw,
    up.window.document.querySelectorAll("[data-clip] video").length + " players");
  check("the swing clip is pointed at the file as uploaded, spaces and all",
    !!sw && sw.getAttribute("src") === SWING, sw && sw.getAttribute("src"));
  check("the swing file is really in the repository too",
    fs.existsSync(path.join(ROOT, SWING)) ? Math.round(fs.statSync(path.join(ROOT, SWING)).size / 1024) + " KB" : "",
    fs.existsSync(path.join(ROOT, SWING)) ? (Math.round(fs.statSync(path.join(ROOT, SWING)).size / 1024) + " KB") : "absent");
  check("and it is an MP4 the browsers here will play",
    fs.readFileSync(path.join(ROOT, SWING)).slice(4, 8).toString("latin1") === "ftyp"
      && /avc1|mp4a/.test(fs.readFileSync(path.join(ROOT, SWING)).slice(0, 4096).toString("latin1")));
  check("it is pinned under the trend-timeframe rule, inside Step 2",
    masteryHtml.indexOf("clip-swing-slot") > masteryHtml.indexOf("The trend timeframe is where the zone is made")
      && masteryHtml.indexOf("clip-swing-slot") < masteryHtml.indexOf('class="num">3<'));
  check("the note ties it to the swing point, not to a price",
    /which move is the swing, and which one is only internal structure/.test(masteryHtml)
      && /A body close through it has, and the zone is retired with it/.test(masteryHtml));
  check("and it points at the two tests instead of inventing a third",
    /keeps the zone <i>live<\/i> while the swing holds/.test(masteryHtml)
      && /entry timeframe decides whether the <i>trigger<\/i> is ready/.test(masteryHtml));
  check("each slot has a caption to write the real length into",
    !!up.window.document.querySelector("#clip-swing-slot + .clip-len")
      && !!up.window.document.querySelector("#clip-mastery-slot + .clip-len"));
  // the third clip: the top-down walkthrough, pinned inside the ladder note
  const TOPDOWN = "videos/top down.mp4";
  const td = up.window.document.querySelector("#clip-topdown-slot video");
  check("the first two clips share the one loader",
    !!up.window.document.querySelector("#clip-mastery-slot video") && !!up.window.document.querySelector("#clip-swing-slot video"));
  check("the top-down clip points at the file with the extension it needed",
    !!td && td.getAttribute("src") === TOPDOWN, td && td.getAttribute("src"));
  check("and no clip in videos/ is left without an extension",
    fs.readdirSync(path.join(ROOT, "videos")).filter((f) => !f.includes(".") && f !== "reels").length === 0,
    fs.readdirSync(path.join(ROOT, "videos")).filter((f) => !f.includes(".") && f !== "reels").join(", ") || "all named");
  check("the extensionless upload is gone from the working tree",
    !fs.existsSync(path.join(ROOT, "videos/top down")));
  check("the top-down file is a real MP4",
    fs.readFileSync(path.join(ROOT, TOPDOWN)).slice(4, 8).toString("latin1") === "ftyp"
      && /isom|avc1|mp41/.test(fs.readFileSync(path.join(ROOT, TOPDOWN)).slice(0, 32).toString("latin1")));
  check("it is pinned inside the ladder note, next to the rungs it walks",
    masteryHtml.indexOf("clip-topdown-slot") > masteryHtml.indexOf("Pinned ladder \u00b7 the three timeframes")
      && masteryHtml.indexOf("clip-topdown-slot") < masteryHtml.indexOf("Pinned rule \u00b7 the mirror"));
  // the fourth clip: the setup timeframe
  const SETUP = "videos/setup tf.mp4";
  const sdp = up.window.document.querySelector("#clip-setup-slot video");
  check("the four pinned clips all run off the one loader",
    ["#clip-mastery-slot", "#clip-swing-slot", "#clip-topdown-slot", "#clip-setup-slot"]
      .every((sel) => !!up.window.document.querySelector(sel + " video")),
    up.window.document.querySelectorAll("[data-clip] video").length + " players on the page");
  check("the setup slot is aimed at the file the owner named", !!sdp && sdp.getAttribute("src") === SETUP,
    sdp && sdp.getAttribute("src"));
  check("the setup file is a real MP4",
    fs.readFileSync(path.join(ROOT, SETUP)).slice(4, 8).toString("latin1") === "ftyp");
  const suFrom = masteryHtml.indexOf('id="clip-setup-slot"');
  const suStart = masteryHtml.lastIndexOf('Site addition, at the owner\u0027s instruction: the setup-timeframe clip', suFrom);
  const su = masteryHtml.slice(suStart > -1 ? suStart : suFrom, masteryHtml.indexOf('<div class="fixes">', suFrom));
  check("it is pinned inside the note that defines the setup timeframe",
    masteryHtml.indexOf("Pinned rule \u00b7 direction, setup, confirmation") < suFrom
      && suFrom < masteryHtml.indexOf("Which rung is the setup timeframe"));
  check("and the copy says what it is about, not what it shows",
    /the setup rung itself/.test(su) && /tapped and defended/.test(su));
  // the honesty rule: the page may only call the file a duplicate while it actually is one
  const identical = fs.readFileSync(path.join(ROOT, SETUP)).equals(fs.readFileSync(path.join(ROOT, "videos/mastery.mp4")));
  const saysSo = /same footage as/.test(su);
  check("the note about the file matches the file itself", identical === saysSo,
    identical ? "identical bytes, and the note says so" : "different bytes, and the warning is gone");
  check("videos/readme.md records the duplicate too",
    /`setup tf\.mp4`/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8"))
      && /identical bytes to `mastery\.mp4`/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8")));
  check("site.js lists all four clips for mastery.html",
    /"mastery\.html": \[[^\]]*videos\/mastery\.mp4[^\]]*INTERNAL AND SWING STRUCTURE\.mp4[^\]]*videos\/top down\.mp4[^\]]*videos\/setup tf\.mp4[^\]]*\]/s
      .test(fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8")));
  check("site.js lists all three clips for mastery.html",
    /"mastery\.html": \[[^\]]*videos\/mastery\.mp4[^\]]*INTERNAL AND SWING STRUCTURE\.mp4[^\]]*videos\/top down\.mp4[^\]]*\]/s
      .test(fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8")));
  check("videos/readme.md tells the next reader why the extension matters",
    /top down\.mp4/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8"))
      && /answers `video\/mp4` instead of a download/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8")));
  check("site.js knows about both clips",
    new RegExp('"mastery.html": \\[\\"videos/mastery.mp4", "' + SWING.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"')
      .test(fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8").replace(/\s+/g, " ")));
  check("videos/readme.md lists the new clip with its real specs",
    /INTERNAL AND SWING STRUCTURE\.mp4/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8"))
      && /55 s, 720×1280/.test(fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8")));
  sw.dispatchEvent(new up.window.Event("error"));
  await sleep(200);
  check("a slot whose file answers 200 blames the file, not the upload",
    /reachable but this browser would not play it/.test(up.window.document.getElementById("clip-swing-slot").textContent)
      && !/could not reach the clip/.test(up.window.document.getElementById("clip-swing-slot").textContent),
    up.window.document.getElementById("clip-swing-slot").textContent.trim().slice(0, 48));
  check("and the frame keeps a plain link to the file, for a reader with no JavaScript",
    !!up.window.document.querySelector('#clip-swing-slot + .clip-len + p a[href="videos/INTERNAL AND SWING STRUCTURE.mp4"]'));
  // a browser with no MP4 decoder at all must not be told the repository is short a file
  const noCodec = new JSDOM(masteryHtml,
    { url: SITE + "mastery.html", runScripts: "dangerously", pretendToBeVisual: true,
      beforeParse: (w) => { stubInto(w); w.HTMLMediaElement.prototype.canPlayType = () => "";
        w.fetch = (u, o) => (/\.mp4$/.test(String(u))
          ? Promise.resolve({ ok: true, status: 200, headers: { get: () => null } }) : win.fetch(u, o)); } });
  const nc = noCodec.window;
  await sleep(400);
  const ncv = nc.document.querySelector("#clip-swing-slot video");
  ncv.dispatchEvent(new nc.Event("error"));
  await sleep(200);
  check("a browser that cannot decode MP4 is told that, not that the clip is missing",
    /does not decode MP4 at all/.test(nc.document.getElementById("clip-swing-slot").textContent)
      && !/could not reach the clip|not in the repository/.test(nc.document.getElementById("clip-swing-slot").textContent),
    nc.document.getElementById("clip-swing-slot").textContent.trim().slice(0, 42));
  const slot2 = clipUp.window.document.getElementById("clip-mastery-slot");
  check("the mastery slot holds a player before any diagnosis", !!v);
  v.dispatchEvent(new up.window.Event("error"));
  await sleep(200);
  check("a file that will not decode is reported as a codec problem, not a missing upload",
    /reachable but this browser would not play it/.test(slot2.textContent),
    slot2.textContent.trim().slice(0, 50));

  console.log("\nthe VIDEOS tab");
  // A card that states specs is a claim about a file. Verify the claim against the container.
  const probe = (fp) => {
    const buf = fs.readFileSync(fp), n = buf.length;
    const boxes = (start, end) => {
      let i = start; const out = [];
      while (i + 8 <= end) {
        let size = buf.readUInt32BE(i); const typ = buf.toString("latin1", i + 4, i + 8);
        let hdr = 8;
        if (size === 1) { size = Number(buf.readBigUInt64BE(i + 8)); hdr = 16; }
        else if (size === 0) { size = end - i; }
        if (size < 8) break;
        out.push([i, typ, hdr]);
        if (["moov", "trak", "mdia", "minf", "stbl"].includes(typ)) out.push(...boxes(i + hdr, i + size));
        i += size;
      }
      return out;
    };
    const all = boxes(0, n);
    let dur = 0, w = 0, h = 0;
    for (const [i, typ, hdr] of all) {
      if (typ === "mvhd") {
        const ver = buf[i + hdr];
        const [ts, d] = ver === 1 ? [buf.readUInt32BE(i + hdr + 20), Number(buf.readBigUInt64BE(i + hdr + 28))]
          : [buf.readUInt32BE(i + hdr + 12), buf.readUInt32BE(i + hdr + 16)];
        dur = d / ts;
      }
      if (typ === "stsd" && !w) {
        let off = i + hdr + 8;
        const fmt = buf.toString("latin1", off + 4, off + 8);
        if (["avc1", "hev1", "hvc1", "mp4v"].includes(fmt)) { w = buf.readUInt16BE(off + 32); h = buf.readUInt16BE(off + 34); }
      }
    }
    return { s: Math.round(dur), w, h, ftyp: buf.toString("latin1", 4, 8) === "ftyp" };
  };
  rd.querySelector('nav button[data-tab="videos"]').dispatchEvent(new rw.MouseEvent("click", { bubbles: true }));
  await sleep(150);
  check("the VIDEOS tab is a real tab", rd.getElementById("videos").classList.contains("show")
    && !rd.getElementById("mastery").classList.contains("show") && !rd.getElementById("journal").classList.contains("show"));
  check("and it hands the measure back to a narrow page", !rd.querySelector("main").className.includes("jr-wide"));
  const cards = [...rd.querySelectorAll("#videos .vid")];
  /* A card is either a file in this repository — a .clip div carrying data-clip, which the player
     script fills with a <video> on press — or a copy that lives on someone else's host, which is an
     iframe. They are different promises, so the byte-level checks below run on file cards only and
     the embed has its own guards. Nothing is allowed to fall between the two groups. */
  const fileCards = cards.filter((c) => c.querySelector("[data-clip]"));
  const embCards = cards.filter((c) => c.querySelector(".clip iframe"));
  check("the wall lists eleven clips, ten files and one embed",
    cards.length === 11 && fileCards.length === 10 && embCards.length === 1
      && fileCards.length + embCards.length === cards.length,
    cards.length + " cards · " + fileCards.length + " files · " + embCards.length + " embed");
  const paths = fileCards.map((c) => c.querySelector("[data-clip]").getAttribute("data-clip"));
  // the file id videos/readme.md records for the clip that is not in this repository; the embed
  // guards and the registry check both read it from here, so it is stated exactly once
  const DRIVE = "1OC2QT4Tcb2h65SraVBPxdw3247XD0iBb";

  // A clip uploaded into videos/ that nothing references is invisible: it costs this repository
  // its bytes and no visitor ever sees it. Measured against the folder, so the next unlisted
  // upload fails the suite instead of waiting for someone to notice it on the wall.
  {
    const refFiles = ["assets/js/site.js", "assets/js/checklist.js", "assets/js/reels.js"]
      .filter((f) => fs.existsSync(path.join(ROOT, f))).map((f) => path.join(ROOT, f));
    fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).forEach((f) => refFiles.push(path.join(ROOT, f)));
    fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html"))
      .forEach((f) => refFiles.push(path.join(ROOT, "cases", f)));
    // %20 is how a space in a filename reaches a page, and it is still the same file
    const hay = refFiles.map((f) => fs.readFileSync(f, "utf8").replace(/%20/g, " ")).join("\n");
    const clips = fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4")).map((f) => "videos/" + f);
    check("every clip in videos/ is referenced by a page or the registry",
      clips.every((v) => hay.indexOf(v) >= 0),
      clips.filter((v) => hay.indexOf(v) < 0).join(", ") || clips.length + " clips on disk, all listed");
  }
  check("every card points at a file that is in the repository",
    paths.every((p) => fs.existsSync(path.join(ROOT, p))), paths.filter((p) => !fs.existsSync(path.join(ROOT, p))).join(", ") || "all present");
  check("every wall player waits for a press before it fetches anything",
    fileCards.every((c) => c.querySelector("[data-clip]").getAttribute("data-clip-preload") === "none"));
  const claims = fileCards.map((c) => c.querySelector(".vid-m").textContent);
  const wrong = paths.map((p, i) => {
    const m = probe(path.join(ROOT, p));
    const said = claims[i].replace(/\s+/g, " ").replace(/\u00d7/g, "x");
    const okDur = said.includes(m.s + " s");
    const okDims = m.w && m.h ? said.includes(m.w + "x" + m.h) : false;
    return [p + " → container says " + m.s + "s " + m.w + "x" + m.h + " ftyp:" + m.ftyp, said.slice(0, 46), okDur && okDims];
  }).filter(([, , ok]) => !ok);
  check("the specs each card states are the file's real ones", wrong.length === 0,
    wrong.length ? wrong[0][0] + " vs " + wrong[0][1].slice(0, 40) : paths.length + " of " + paths.length + " match");

  /* The duration and the frame size above come out of mvhd and stsd. Two further claims decide whether
     a clip plays at all — "H.264 + AAC" and "fast-start" — and until now nothing had ever opened a file
     to agree with them, on the wall or in videos/readme.md. fast-start means the moov box precedes mdat,
     so the browser learns the geometry before it streams picture; H.264 means the video track's sample
     entry is avc1, because Safari will not decode a VP9 track at all. Both are read from the bytes here,
     with no ffmpeg on the machine, which is what the suite has to run on. */
  const container = (file) => {
    const buf = fs.readFileSync(file);
    const top = [];
    const fmts = [];
    // depth 0 gives the box order that decides fast-start; the sample entries live four levels down
    // inside moov > trak > mdia > minf > stbl > stsd, so the descent is by name, not by depth.
    const scan = (off, end, isTop) => {
      let i = off;
      while (i + 8 <= end) {
        let size = buf.readUInt32BE(i);
        const typ = buf.toString("latin1", i + 4, i + 8);
        let hdr = 8;
        if (size === 1) { size = Number(buf.readBigUInt64BE(i + 8)); hdr = 16; }
        else if (size === 0) size = end - i;
        if (size < 8 || i + size > end || !/^[\w-]+$/.test(typ)) break;
        if (isTop) top.push(typ);
        if (typ === "stsd") {
          let k = i + hdr + 8;
          while (k + 8 <= i + size) {
            const esz = buf.readUInt32BE(k);
            if (esz < 8 || k + esz > i + size) break;
            fmts.push(buf.toString("latin1", k + 4, k + 8));
            k += esz;
          }
        }
        if (["moov", "trak", "mdia", "minf", "stbl", "mvex"].includes(typ)) scan(i + hdr, i + size, false);
        i += size;
      }
    };
    scan(0, buf.length, true);
    const V = ["avc1", "hev1", "hvc1", "mp4v", "vp09", "av01"];
    return {
      fast: top.includes("moov") && top.includes("mdat") ? top.indexOf("moov") < top.indexOf("mdat") : null,
      video: fmts.find((f) => V.includes(f)) || "", audio: fmts.find((f) => ["mp4a", "ac-3", "alac", "opus", "twos", "sowt"].includes(f)) || "",
    };
  };
  const claimFaults = [];
  let claimCount = 0;
  const checkClaims = (label, rel, said) => {
    const abs = path.join(ROOT, rel.replace(/%20/g, " "));
    if (!fs.existsSync(abs)) return; // "every card points at a file that is in the repository" owns that
    const c = container(abs);
    if (/H\.264 \+ AAC/.test(said)) {
      claimCount++;
      if (c.video !== "avc1" || c.audio !== "mp4a") {
        claimFaults.push(label + " claims H.264 + AAC, the file is " + (c.video || "no video") + " / " + (c.audio || "no audio"));
      }
    }
    if (/fast-start/.test(said)) {
      claimCount++;
      if (c.fast !== true) claimFaults.push(label + " claims fast-start, moov is " + (c.fast === false ? "after mdat" : "not beside mdat"));
    }
  };
  fileCards.forEach((card, n) => checkClaims("wall card " + (n + 1) + " (" + paths[n] + ")", paths[n],
    card.querySelector(".vid-m").textContent));
  // the ledger makes the same two claims about clips that never reach the wall
  const ledger = fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8");
  ledger.split("\n").forEach((line, n) => {
    const m = line.match(/^\|\s*`([^`]+\.mp4)`\s*\|(.*)$/);
    if (m) checkClaims("readme row " + (n + 1) + " (" + m[1] + ")", "videos/" + m[1], m[2]);
  });
  check("the codec and fast-start claims about every clip are the file's real ones", claimFaults.length === 0 && claimCount > 16,
    claimCount + " claims read off " + fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4")).length
      + " files · " + (claimFaults.length ? claimFaults.join(" · ") : "avc1 + mp4a, moov before mdat, every time"));

  // One clip is VP9. It will not play in Safari, so it is allowed on the site only while the ledger says so.
  const embedded = new Set();
  const pageFiles = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html"))
    .concat(fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html")).map((f) => "cases/" + f));
  pageFiles.forEach((f) => {
    const html = fs.readFileSync(path.join(ROOT, f), "utf8").replace(/<!--[\s\S]*?-->/g, "");
    for (const m of html.matchAll(/(?:data-clip|src)="(videos\/[^"]+\.mp4)"/g)) embedded.add(m[1]);
  });
  const silent = [...embedded].filter((rel) => {
    const abs = path.join(ROOT, rel.replace(/%20/g, " "));
    return fs.existsSync(abs) && container(abs).video !== "avc1";
  }).filter((rel) => {
    const name = rel.replace(/%20/g, " ").replace("videos/", "");
    const row = ledger.split("\n").find((l) => l.indexOf("`" + name + "`") >= 0) || "";
    return !/VP9|vp09/i.test(row);
  });
  check("a clip that is not H.264 is named as an exception in videos/readme.md", silent.length === 0,
    embedded.size + " clips embedded across " + pageFiles.length + " pages · " + (silent.length
      ? silent.join(", ") + " plays in no Safari" : "every non-avc1 clip is called out"));
  const siteJs = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
  const listed = (siteJs.match(/"mastery\.html": \[([\s\S]*?)\]/) || ["", ""])[1];
  const listedPaths = (listed.match(/videos\/[^"]+\.mp4/g) || []);
  check("site.js VIDEOS and the wall agree, both directions",
    paths.every((p) => listed.includes(p)) && listedPaths.length === paths.length,
    paths.length + " cards / " + listedPaths.length + " listed");
  check("and site.js lists the embedded clip too",
    listed.indexOf("drive.google.com/file/d/" + DRIVE + "/view") >= 0
      && listed.indexOf("drive.google.com/file/d/" + DRIVE + "/preview") < 0,
    "the registry holds the link a person opens, not the frame this page embeds");
  /* The wall's one card that is not a file. No test on this site had ever opened an <iframe>, and the
     repository's own history says that is a hole worth closing: a wall of youtube-nocookie embeds sat
     returning 404 to every visitor until they were deleted. An embed cannot be checked by bytes, only by
     contract — the URL must be a form a browser can actually render, the card must name its host and the
     sharing mode it depends on, it must claim no codec nobody read, and it must offer a way out when the
     frame stays blank. The same three hygiene rules are then applied to every iframe on the site. */
  {
    const ebad = [];
    embCards.forEach((c) => {
      const name = c.querySelector(".vid-t").textContent.trim();
      const f = c.querySelector(".clip iframe");
      const src = f.getAttribute("src") || "";
      const m = src.match(/^https:\/\/drive\.google\.com\/file\/d\/([\w-]+)\/preview$/);
      if (!m) ebad.push(name + ": src is not a Drive /preview url → " + src.slice(0, 70));
      else if (m[1] !== DRIVE) ebad.push(name + ": embeds file id " + m[1] + ", not the one videos/readme.md records");
      if (f.getAttribute("loading") !== "lazy") ebad.push(name + ": the frame loads eagerly, unlike every other embed here");
      if (!f.getAttribute("title")) ebad.push(name + ": the frame has no title");
      if (c.querySelector("[data-clip]")) ebad.push(name + ": carries both an iframe and a data-clip, so two players fight over it");
      const specs = c.querySelector(".vid-m").textContent;
      if (!/drive/i.test(specs)) ebad.push(name + ": .vid-m never names the host the footage lives on");
      if (/not in `videos\/`|not in videos\//.test(specs) === false) ebad.push(name + ": .vid-m does not say the file is absent from this repository");
      if (/H\.264|fast-start/.test(specs)) ebad.push(name + ": .vid-m asserts a container fact nobody read off the file");
      const out = [...c.querySelectorAll("a[href]")].map((a) => a.getAttribute("href"));
      if (!out.some((h) => /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/view/.test(h))) {
        ebad.push(name + ": no direct Drive link for a visitor whose frame stays blank");
      }
      if (!/anyone with the link/.test(c.textContent)) ebad.push(name + ": states no sharing mode, so a blank frame reads as a dead clip");
      if (!/not archived here|never brought into this repository|not in this repository/i.test(
        rd.querySelector("#videos .sub").textContent + c.textContent)) ebad.push(name + ": the wall never admits the footage is not archived here");
    });
    check("the embedded card names its host, its sharing mode and a way out", ebad.length === 0,
      ebad[0] || embCards.length + " embed checked against " + DRIVE.slice(0, 8) + "…");
  }
  {
    const pages = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).map((f) => ["", f])
      .concat(fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html")).map((f) => ["cases/", f]));
    const badI = [];
    let iCount = 0;
    pages.forEach(([dir, f]) => {
      const html = fs.readFileSync(path.join(ROOT, dir, f), "utf8");
      (html.match(/<iframe[^>]*>/g) || []).forEach((tag) => {
        iCount++;
        const src = (tag.match(/src="([^"]*)"/) || [, ""])[1];
        const player = /^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/preview$/
          || /^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/[\w-]+(\?rel=0)?$/
          || /^https:\/\/player\.vimeo\.com\/video\/\d+$/
          || /^https:\/\/www\.instagram\.com\/(reel|reels|p|tv)\/[\w-]+\/embed\/?$/;
        if (!/^https:\/\/drive\.google\.com\/file\/d\/[\w-]+\/preview$/.test(src)
          && !/^https:\/\/www\.youtube(-nocookie)?\.com\/embed\/[\w-]+(\?rel=0)?$/.test(src)
          && !/^https:\/\/player\.vimeo\.com\/video\/\d+$/.test(src)
          && !/^https:\/\/www\.instagram\.com\/(reel|reels|p|tv)\/[\w-]+\/embed\/?$/.test(src)) {
          badI.push(dir + f + " → unrecognised player url " + src.slice(0, 58));
        }
        if (!/loading="lazy"/.test(tag)) badI.push(dir + f + " → embed loads eagerly: " + src.slice(0, 42));
        if (!/title="/.test(tag)) badI.push(dir + f + " → embed has no title: " + src.slice(0, 42));
      });
    });
    check("every iframe on the site is a recognisable player, lazy and titled",
      badI.length === 0 && iCount >= 6,
      badI.length ? badI[0] : iCount + " iframes across " + pages.length + " pages");
  }
  check("no clip name carries a stray space before its extension",
    !/[ ]\.(mp4|MP4)$/.test(fs.readdirSync(path.join(ROOT, "videos")).join("\n")));
  check("the trailing-space upload is gone", !fs.existsSync(path.join(ROOT, "videos/4hr setup .mp4")));
  // every card's honesty, generally: a file that repeats another's bytes must say so, and one that
  // does not repeat must not. Recomputed from the files, so it survives any upload or replacement.
  const crypto = require("crypto");
  const dig = (p) => crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, p))).digest("hex");
  const first = {};
  paths.forEach((p) => { const k = dig(p); if (!(k in first)) first[k] = p; });
  const lies = fileCards.map((c, i) => ({
    file: paths[i],
    isCopy: first[dig(paths[i])] !== paths[i],
    saysSo: /same footage as/.test(c.textContent)
  })).filter((x) => x.isCopy !== x.saysSo);
  check("every card matches its file's real standing — copy or original", lies.length === 0,
    lies.length ? lies.map((x) => x.file).join(", ") : paths.length + " cards, none lying");
  // nothing may hide in videos/ as a silent second copy of a clip already there
  const crypto2 = require("crypto");
  const folderHash = {};
  fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4")).forEach((f) => {
    const rel = "videos/" + f;
    const k = crypto2.createHash("sha256").update(fs.readFileSync(path.join(ROOT, rel))).digest("hex");
    (folderHash[k] = folderHash[k] || []).push(rel);
  });
  const undeclared = [];
  Object.values(folderHash).filter((g) => g.length > 1).forEach((g) => {
    // in wall order, the first of a group is the canonical one; every other member has to declare it
    const onWall = g.map((f) => ({ f, i: paths.indexOf(f) })).filter((o) => o.i >= 0).sort((a, b) => a.i - b.i);
    g.filter((f) => !onWall.some((o) => o.f === f)).forEach((f) => undeclared.push(f + " (not on the wall)"));
    onWall.slice(1).forEach((o) => { if (!/same footage as/.test(fileCards[o.i].textContent)) undeclared.push(o.f); });
  });
  check("no clip hides in videos/ as an undeclared second copy", undeclared.length === 0,
    undeclared.map((g) => g.join(" = ")).join(" · ") || "every duplicate is declared on its card");
  const dupNote = fs.readFileSync(path.join(ROOT, "videos/readme.md"), "utf8");
  check("and videos/readme.md tells uploaders the rule", /One file, one name/.test(dupNote)
    && /identical blob/.test(dupNote));
  // the folder's ledger must not fall behind the folder: a clip that appears in the tree and in
  // no row of videos/readme.md is a clip whose provenance nobody will remember next month
  const unled = fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4"))
    .filter((f) => dupNote.indexOf(f) < 0);
  // and its converse: the ledger may not name a file this folder does not hold. `EURUSD CASE STUDY.mp4`
  // is recorded here as a Drive embed, so the name must be flagged as absent or a reader goes looking
  // for bytes that were never committed.
  const ghost = (dupNote.match(/`([A-Za-z0-9][A-Za-z0-9 ._\-]*\.mp4)`/g) || [])
    .map((s) => s.replace(/`/g, ""))
    .filter((f) => f !== "IN.mp4" && !fs.existsSync(path.join(ROOT, "videos", f)))
    .filter((f) => !/not in this folder|not committed|no `videos\/|does not exist yet|not on disk|uploaded as|renamed|trimmed|deleted|gone/i
      .test(dupNote.slice(Math.max(0, dupNote.indexOf("`" + f + "`") - 600), dupNote.indexOf("`" + f + "`") + 600)));
  check("the ledger names no file this folder does not hold", ghost.length === 0,
    ghost.join(", ") || "every mp4 the readme names is on disk or marked as elsewhere");
  check("videos/readme.md has a row for every clip in the folder", unled.length === 0,
    unled.join(", ") || fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4")).length + " clips, all recorded");
  check("and it flags the upload whose extension does not match its bytes",
    /audio\.mp3/.test(dupNote) && /ftyp isom|MP4 wearing a|single `mp4a`/i.test(dupNote),
    /audio\.mp3/.test(dupNote) ? "recorded" : "audio.mp3 missing from the ledger");

  const tfCard = cards.find((c) => /TrendForge/.test(c.querySelector('.vid-t').textContent));
  const flCard = cards.find((c) => /Flipping/.test(c.querySelector('.vid-t').textContent));
  check("the clip the deck describes is no longer parked in the tail",
    !!tfCard && !!flCard && cards.indexOf(flCard) < cards.indexOf(tfCard)
      && !/no topic on record/i.test(flCard.textContent),
    'flipping #' + (cards.indexOf(flCard) + 1) + ' of ' + cards.length + ", trendforge #" + (cards.indexOf(tfCard) + 1));
  check("and its card says where the topic came from",
    /from those slides/.test(flCard.textContent) && /cases\/flipping-sweep-deck\.html/.test(flCard.innerHTML),
    flCard.textContent.replace(/\s+/g, " ").slice(0, 46));
  const tdc = tfCard.textContent;
  check("the TrendForge card states the file's facts and claims no lesson",
    /no description in the repository/.test(tdc) && /nothing about what is/.test(tdc)
      && !/the entry|the sweep is|it shows how/.test(tdc), tdc.replace(/\s+/g, " ").slice(0, 52));
  check("an unclassified clip is not pinned beside a rule", !!masteryHtml.match(/TrendForge[^]*?no topic/)
    && !/id="clip-trendforge"/.test(masteryHtml));
  const descIdx = cards.map((c, i) => (/no topic on record/i.test(c.textContent) ? -1 : i)).filter((i) => i >= 0);
  const undIdx = cards.map((c, i) => (/no topic on record/i.test(c.textContent) ? i : -1)).filter((i) => i >= 0);
  check("every undescribed clip sits after every described one",
    undIdx.length && Math.max(...descIdx) < Math.min(...undIdx),
    "described " + descIdx.map((i) => i + 1).join(",") + " | undescribed " + undIdx.map((i) => i + 1).join(","));
  check("a classified clip is pinned, and to the file its card names",
    /id="clip-flipping-slot"[^>]*data-clip="videos\/Video by flipping markets\.mp4"/.test(
      masteryHtml.replace(/\s+/g, " ")) && /id="clip-flipping"/.test(masteryHtml));
  check("the pinned note admits its source is the slides, not the footage",
    /from <b>the slides the owner supplied<\/b>/.test(masteryHtml)
      && !/the clip shows these slides/i.test(masteryHtml));
  // the 0.71 is the first Fibonacci level this repository names: it may never appear unanchored
  const fibSaid = (masteryHtml.match(/0\.71/g) || []).length;
  check("the 0.71 is always taught with its anchors",
    fibSaid > 0 && /1 on the protected point, 0 on the extreme/.test(masteryHtml)
      && /if the 0\.71 does not land in a block, there is no setup/i.test(masteryHtml),
    fibSaid + " mentions, anchored once, refusal stated");
  // the tab's own numbers must describe the wall that is actually rendered
  const sub = rd.querySelector("#videos .sub").textContent.replace(/\s+/g, " ");
  const unclassified = cards.filter((c) => /no topic on record/i.test(c.textContent)).length;
  // eleven, six, five, ten, eleven — the totals the prose states, in the order it states them, each
  // recomputed from the rendered wall. Adding or deleting any card fails this without further edits.
  const nums = sub.match(/\b(eleven|twelve|ten|nine|eight|seven|six|five|four|three|two|one)\b/gi) || [];
  const word = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12 };
  check("the intro counts the wall correctly",
    nums.length === 5 && word[nums[0].toLowerCase()] === cards.length
      && word[nums[1].toLowerCase()] === cards.length - unclassified
      && word[nums[2].toLowerCase()] === unclassified
      && word[nums[3].toLowerCase()] === fileCards.length && /are files/.test(sub)
      && word[nums[4].toLowerCase()] === cards.length && /the exception/.test(sub),
    nums.join(", ") + " vs " + cards.length + " cards / " + fileCards.length + " files / "
      + (cards.length - unclassified) + " described / " + unclassified + " undescribed");
  // the "how a clip gets here" rules below the wall say every clip is a file in videos/. They are the
  // house rule, and the eleventh card breaks it — so the block has to admit the exception in words, or a
  // contributor reads the rules, sees the wall disagree, and trusts neither.
  {
    const howto = (rd.getElementById("videos").textContent.match(/Six things, then it plays[\s\S]{0,2600}/) || [""])[0];
    check("the upload rules admit the route the wall itself uses",
      embCards.length === 0 || (/exception|breaks the fourth/i.test(howto) && /Google Drive/.test(howto)
        && /not archived here|cannot be closed|can be closed/i.test(howto)),
      embCards.length + " embed card(s) and " + (/breaks the fourth/i.test(howto) ? "the rules name the exception" : "the rules still promise a file"));
  }
  check("the intro cannot promise a file while one card is an embed",
    embCards.length === 0 || !/nothing streams from a platform|every one is a file/i.test(sub));
  check("the undescribed cards claim no lesson",
    cards.filter((c) => /no topic on record/i.test(c.textContent))
      .every((c) => /no description in the repository|nothing about what is on screen|no lesson is guessed/i.test(c.textContent)));
  // a clip name has to survive a URL, a shell and a share: letters, digits, spaces, dots, hyphens, underscores
  const odd = fs.readdirSync(path.join(ROOT, "videos")).filter((f) => f.endsWith(".mp4"))
    .filter((f) => !/^[A-Za-z0-9][A-Za-z0-9 ._\-]*\.mp4$/.test(f) || /  | \./.test(f));
  check("no clip name carries downloader junk", odd.length === 0, odd.join(" · ") || "all clean");
  check("and the bot-tagged upload is gone from the tree",
    !fs.readdirSync(path.join(ROOT, "videos")).some((f) => /\[|\]|\(2\)|@/.test(f)));
  check("and the wall says why guessing is worse than waiting",
    /a card that guesses a lesson teaches the wrong one/i.test(masteryHtml)
      && /no topic, no guess, not pinned beside a rule/.test(masteryHtml));

  // a heading that counts its own list must keep counting it
  const howBlk = masteryHtml.slice(masteryHtml.indexOf("HOW A CLIP GETS HERE"));
  const howN = ({ One: 1, Two: 2, Three: 3, Four: 4, Five: 5, Six: 6, Seven: 7, Eight: 8 }[
    (howBlk.match(/<h2>(\w+) things, then it plays<\/h2>/) || [])[1]] || -1);
  const howLi = howBlk.slice(0, howBlk.indexOf("</ul>")).match(/<li>/g) || [];
  check("the upload checklist heading counts its own list", howN === howLi.length, howN + " vs " + howLi.length + " bullets");

  // ---- the Flipping Markets deck: files, geometry, links, and the counts that advertise it ----
  const deckPage = "cases/flipping-sweep-deck.html";
  const deckHtml = fs.readFileSync(path.join(ROOT, deckPage), "utf8");
  const deckDir = "assets/img/flipping-sweep-deck";
  const deckFiles = fs.readdirSync(path.join(ROOT, deckDir)).filter((f) => /\.png$/.test(f)).sort();
  const used = (deckHtml.match(/flipping-sweep-deck\/[0-9a-z\-]+\.png/g) || []).map((u) => u.split("/").pop());
  check("the deck carries twelve slides, each used once", deckFiles.length === 12 && used.length === 12
    && new Set(used).size === 12 && deckFiles.every((f) => used.includes(f)),
    deckFiles.length + " files / " + used.length + " references");
  const dims = deckFiles.map((f) => imgDims(fs.readFileSync(path.join(ROOT, deckDir + "/" + f))));
  const shape = dims[0];
  const offShape = deckFiles.filter((f, i) => dims[i].w !== shape.w || dims[i].h !== shape.h);
  check("the twelve deck slides share one pixel size", offShape.length === 0,
    shape.w + "x" + shape.h + (offShape.length ? " · off: " + offShape.join(", ") : " · uniform"));
  // the lightbox box is sized by an inline aspect-ratio; a wrong number silently crops or gaps the shot
  // readFileSync on a path a page invented used to throw here and end the whole run; a crash
  // reports nothing, so an unreadable file yields null and is named by the check added below
  const realDims = (rel) => {
    try { return imgDims(fs.readFileSync(path.join(ROOT, rel.replace(/^\.\./, ".").replace(/[?#].*$/, "")))); }
    catch (e) { return null; }
  };
  const misBoxes = [];
  const boxPairs = [...deckHtml.matchAll(/class="shot"[^>]*?aspect-ratio:(\d+)\/(\d+)[\s\S]{0,600}?<img src="([^"]+)"/g)];
  boxPairs.forEach((m) => {
    const d = realDims(path.join("cases", m[3]));
    if (d && d.h) {
      const err = Math.abs(+m[1] / +m[2] - d.w / d.h) / (d.w / d.h);
      if (err > 0.02) misBoxes.push(m[3].split("/").pop() + " declares " + m[1] + "/" + m[2] + ", file is " + d.w + "/" + d.h);
    }
  });
  check("each shot box declares its image's real shape", misBoxes.length === 0,
    boxPairs.length + " boxes on the deck page" + (misBoxes.length ? " · wrong: " + misBoxes.join(" | ") : " · all true"));
  // the same rule across every page: a declared ratio that is not the file's ratio crops the shot
  const allBoxes = [];
  const shotPat = /<button class="shot"[^>]*?aspect-ratio:(\d+)\/(\d+)[^>]*>[\s\S]{0,500}?<img src="([^"]+)"/g;
  const walkPages = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== ".git" && e.name !== "node_modules") walkPages(fp); }
    else if (e.name.endsWith(".html")) {
      const html = fs.readFileSync(fp, "utf8");
      let bm;
      while ((bm = shotPat.exec(html))) {
        const rel = bm[3].replace(/[?#].*$/, "");
        if (!/\.(png|jpe?g)$/i.test(rel) || rel.startsWith("http")) continue;
        let d = null;
        try { d = imgDims(fs.readFileSync(path.resolve(path.dirname(fp), rel))); } catch (e) { d = null; }
        if (!d || !d.h) continue;
        allBoxes.push({ box: rel.split("/").pop(), page: path.relative(ROOT, fp) });
        if (Math.abs(+bm[1] / +bm[2] - d.w / d.h) / (d.w / d.h) > 0.02) {
          misBoxes.push(rel.split("/").pop() + " in " + path.relative(ROOT, fp) + " declares " + bm[1] + "/" + bm[2] + ", file is " + d.w + "/" + d.h);
        }
      }
    }
  });
  walkPages(ROOT);
  /* The TrendForge inducement-and-liquidity carousel on liquidity.html: six frames of a seven-frame
     swipe, reproduced on a concept page. Three things here are assertions that nothing else checks —
     that the six frames claimed are the six files that exist, that the missing seventh stays named
     rather than quietly absorbed, and that a page reproducing axis-free drawings does not slip a
     number into them. All three are recomputed from the page and the folder. */
  {
    const liqHtml = fs.readFileSync(path.join(ROOT, "liquidity.html"), "utf8");
    const dsec = (liqHtml.match(/<section id="idm-deck">[\s\S]*?<\/section>/) || [""])[0];
    const frames = [...dsec.matchAll(/<img src="assets\/img\/liquidity\/(idm-deck-[^"]+\.png)"/g)].map((m) => m[1]);
    const absent = frames.filter((f) => !fs.existsSync(path.join(ROOT, "assets/img/liquidity", f)));
    const shapes = new Set(frames.map((f) => {
      const d = imgDims(fs.readFileSync(path.join(ROOT, "assets/img/liquidity", f)));
      return d.w + "x" + d.h;
    }));
    // count what actually renders: a frame only exists if it is a <figure> with a player button,
    // an image and a caption — an <img> loose in the section, or a figure whose tag was mangled,
    // is a frame the reader never sees while the prose still swears there are six
    const figs = [...dsec.matchAll(/<figure>([\s\S]*?)<\/figure>/g)].map((m) => m[1]);
    const malformed = figs.filter((f) => !/class="shot"/.test(f) || !/<figcaption>/.test(f));
    const caps = [...dsec.matchAll(/<figcaption>([\s\S]*?)<\/figcaption>/g)].map((m) => m[1]);
    const quoted = caps.filter((c) => /&ldquo;[^”]{8,}/.test(c));
    const naked = (dsec.replace(/<[^>]+>/g, " ").match(/\b\d+\.\d{3,}\b|\bpips?\b|\b\d{1,2}:\d\d\b/g) || []);
    check("the carousel section is the six frames it says it is",
      dsec.length > 0 && frames.length === 6 && absent.length === 0 && caps.length === 6 && shapes.size === 1
        && figs.length === frames.length && malformed.length === 0,
      figs.length + " figures / " + frames.length + " images / " + caps.length + " captions · "
        + [...shapes].join(",") + (absent.length ? " · missing: " + absent.join(",") : " · all six on disk")
        + (malformed.length ? " · " + malformed.length + " figure(s) without a player or a caption" : ""));
    check("the missing frame stays declared and every caption quotes its own slide",
      caps.length > 0 && /seven/.test(dsec) && /not sent/.test(dsec) && quoted.length === caps.length,
      quoted.length + " of " + caps.length + " captions quote the slide · "
        + (/not sent/.test(dsec) ? "the seventh frame is named as missing" : "the gap is NOT declared"));
    check("a drawing with no axis gets no number",
      naked.length === 0, naked.length ? "stated: " + naked.slice(0, 3).join(", ") : "no prices, no pips, no clock times in the deck");
  }
  check("no page anywhere declares a shape its image does not have", misBoxes.length === 0,
    allBoxes.length + " shot boxes site-wide · " + (misBoxes.length ? "wrong: " + misBoxes.slice(0, 3).join(" | ") : "all match their files"));
  const hrefs = [...deckHtml.matchAll(/(?:src|href)="\.\.\/((?:assets|cases|mastery|checklist|results|guide|index)[^"]*)"/g)].map((m) => m[1]);
  const dead = hrefs.map((h) => h.replace(/[#?].*$/, "")).filter((h) => !fs.existsSync(path.join(ROOT, h)));
  check("nothing on the deck page points at a missing file", dead.length === 0, hrefs.length + " local links" + (dead.length ? " · dead: " + dead.join(", ") : ""));
  const caps = [...deckHtml.matchAll(/<figcaption>Slide (\d+) ·/g)].map((m) => +m[1]);
  check("the captions number the slides in the order the files are named",
    caps.length === 12 && caps.every((n, i) => n === i + 1), caps.join(",").slice(0, 40));

  // mastery's STEPS subsection is a copy of a folder: six cards, six files, six caption numbers and
  // one spelled count in the prose. Any of the four drifting alone is invisible to a reader, so they
  // are checked against each other. (The slides themselves print a seven-dot carousel row, measured
  // off the pixels: slide 7 of the post was never supplied, and the page says so rather than guessing.)
  {
    const mh = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");
    const sec = (mh.match(/<section class="step" id="steps">[\s\S]*?\n    <\/section>/) || [""])[0];
    const dir = path.join(ROOT, "assets", "img", "flipping-liquidity-sweep-steps");
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith(".png")).sort() : [];
    const used = [...sec.matchAll(/flipping-liquidity-sweep-steps\/([^"]+\.png)/g)].map((m) => m[1]);
    const labels = [...sec.matchAll(/<b>Slide (\d+) \u00b7/g)].map((m) => +m[1]);
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
    const said = words[(((sec.match(/(\w+) slides from a <b>Flipping Markets<\/b> carousel/) || [])[1]) || "").toLowerCase()];
    const stepsFaults = [];
    if (!sec) stepsFaults.push("no #steps section on mastery.html");
    if (!files.length) stepsFaults.push("the steps folder holds no .png");
    if (used.join(",") !== files.join(","))
      stepsFaults.push("cards are not the folder in order: " + (used.join(",") || "none") + " vs " + files.join(","));
    if (labels.join(",") !== files.map((_, i) => i + 1).join(","))
      stepsFaults.push("captions out of order: " + labels.join(","));
    if (said !== files.length) stepsFaults.push("the prose counts " + said + ", the folder holds " + files.length);
    check("the steps subsection is the slides folder, counted and in order", stepsFaults.length === 0,
      files.length + " slides \u00b7 " + (stepsFaults.length ? stepsFaults.join(" \u00b7 ")
        : "cards, caption numbers and the claimed count agree"));
  }
  // PROFITABILITY CASE STUDIES is the same kind of claim as STEPS, only larger: eleven frames,
  // eleven numbered captions, one spelled count, a folder behind them — and about forty prices,
  // every one of which has to be a price the chart itself printed. A case study that quietly
  // invents a level is worse than one that quotes none, so the two lists below record what was
  // read off the eleven PNGs when they were filed: PRINTED values are a price chip on the scale, a
  // legend OHLC or a tooltip on the frame named in the prose; AXIS values are labels of that
  // frame's own price scale; MEASURED values were never printed, so the page has to hedge each one
  // ("about", "near", "roughly", "measured", ≈) wherever it appears.
  {
    const mh = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");
    const sec = (mh.match(/\n  <section id="profitability" class="tab">[\s\S]*?\n  <\/section>/) || [""])[0];
    const nav = (mh.match(/<nav>[\s\S]*?<\/nav>/) || [""])[0];
    const dir = path.join(ROOT, "assets", "img", "profitability-euraud-supply-replay");
    const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)).sort() : [];
    const shots = [...sec.matchAll(/<img src="(assets\/img\/profitability-euraud-supply-replay\/[^"]+)" alt="([^"]*)"/g)]
      .map((m) => ({ src: m[1].split("/").pop(), alt: m[2] }));
    const wraps = [...sec.matchAll(/<a href="assets\/img\/profitability-euraud-supply-replay\/([^"]+)"><img src="assets\/img\/profitability-euraud-supply-replay\/([^"]+)"/g)];
    const labels = [...sec.matchAll(/<b>Frame (\d+) (?:&middot;|\u00b7)/g)].map((m) => +m[1]);
    const saidWords = { eleven: 11, ten: 10, twelve: 12, nine: 9 };
    const said = saidWords[(((sec.match(/eleven frames[\s\S]{0,40}?(\w+) frames/) || sec.match(/(\w+) frames that are each stamped/) || [])[1]) || "").toLowerCase()];
    const btn = (nav.match(/<button data-tab="profitability"[^>]*>([^<]*)<\/button>/) || [])[1];
    const pcFaults = [];
    if (!sec) pcFaults.push("no #profitability section on mastery.html");
    if (!btn) pcFaults.push("no nav button opens it");
    else if (btn.trim() !== "PROFITABILITY CASE STUDIES") pcFaults.push("the button reads " + btn.trim());
    if (!/case study|case studies/i.test(sec.slice(0, 4000))) pcFaults.push("the tab never says what it is");
    if (!files.length) pcFaults.push("the frames folder holds no image");
    if (shots.map((s) => s.src).join(",") !== files.join(","))
      pcFaults.push("frames are not the folder in order: " + (shots.map((s) => s.src).join(",") || "none") + " vs " + files.join(","));
    if (labels.join(",") !== files.map((_, i) => i + 1).join(","))
      pcFaults.push("Frame captions out of order: " + labels.join(","));
    if (said !== files.length) pcFaults.push("the prose counts " + said + ", the folder holds " + files.length);
    if (wraps.length !== shots.length || wraps.some((m) => m[1] !== m[2]))
      pcFaults.push("a frame is not linked to its own file for the full-size tap");
    if (shots.some((s) => s.alt.length < 260)) pcFaults.push("a frame's alt text is too thin to be a description");
    if (!sec.includes("assets/img/profitability-euraud-supply-replay/</code>"))
      pcFaults.push("the tab never names the folder it is drawn from");
    // the levels table is the one place the tab reduces the session to a list, and a list with a
    // number in its heading is the oldest way a page goes stale.
    const pip = (a, b) => Math.round((parseFloat(a) - parseFloat(b)) * 1e4 * 10) / 10;
    const lv = (sec.match(/<section class="step" id="pc-levels">[\s\S]*?\n    <\/section>/) || [""])[0];
    const lvRows = (lv.match(/<tr><td>/g) || []).length;
    const lvWords = { two:2, three:3, four:4, five:5, six:6, seven:7, eight:8, nine:9, ten:10, eleven:11, twelve:12 };
    const lvSaid = lvWords[(((lv.match(/<h2>(\w+) levels, in the order/) || [])[1]) || "").toLowerCase()];
    const lvFaults = [];
    if (!lv) lvFaults.push("no #pc-levels table section");
    else if (lvSaid !== lvRows) lvFaults.push("its heading counts " + lvSaid + ", the table holds " + lvRows);
    else if ((lv.match(/<i>measured<\/i>/g) || []).length < 2) lvFaults.push("a measured level is not marked as measured");
    // A pip figure is the easiest number on the page to get wrong, because it is calculated
    // rather than read off the chart. Every distance the tab states has to be the difference of
    // two levels the tab itself quotes, measured in the text around it; if a figure stops
    // corresponding to any pair on the board, the prose has drifted from the pixels.
    const ZONE_EDGE = "1.63537";
    const LEVEL = /1\.6\d{4}|1\.6\d{3}(?![\d])/g;
    const txt = sec.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ");
    // The table column declares its own anchor in its header, so a row may be measured against
    // it from further away than a sentence can reach; prose has to name both numbers beside it.
    const tblHtml = (sec.match(/<table>[\s\S]*?<\/table>/) || [""])[0];
    const tblTxt = tblHtml.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/g, " ").replace(/\s+/g, " ").trim();
    const tFrom = txt.indexOf(tblTxt.slice(0, 160));
    const tTo = tFrom < 0 ? -1 : txt.indexOf(tblTxt.slice(-160), tFrom) + 160;
    const dists = [];
    for (const m of txt.matchAll(/(\d{1,3}(?:\.\d)?)\s+(?:pips?\b|points\b|above\b|below\b)/g)) {
      const said = parseFloat(m[1]);
      if (said > 200) continue; // 31 December, 1920x1080 and 7x are not distances
      const inTable0 = tFrom > -1 && tTo > tFrom && m.index > tFrom && m.index < tTo;
      const inTable = inTable0;
      if (inTable) continue; // rows get the exact row-wise test below
      const near = [...new Set(txt.slice(Math.max(0, m.index - (inTable ? 300 : 1500)), m.index + 300).match(LEVEL) || [])];
      // A table row is measured against the column header's declared anchor and nothing else,
      // so 64.4 is only true of a printed level that is 64.4 pips from 1.63537.
      const ok = inTable
        ? near.some((b) => Math.abs(Math.abs(pip(ZONE_EDGE, b)) - said) < 0.06)
        : near.some((a) => near.some((b) => Math.abs(Math.abs(pip(a, b)) - said) < 0.06));
      dists.push([m[0], said, ok]);
    }
    const pipBad = dists.filter((d) => !d[2]);
    // Every row of the levels table states its own level and its own distance, so the row can be
    // closed on the spot: the distance must be that level minus the zone edge the column names,
    // and the word must be the side that subtraction lands on.
    const rowBad = [];
    const rowN = [];
    for (const row of sec.matchAll(/<tr><td>([\s\S]*?)<\/td><td>[\s\S]*?<\/td><td>[\s\S]*?<\/td><td>([\s\S]*?)<\/td><\/tr>/g)) {
      const lvl = (row[1].match(/1\.6\d{3,4}/) || [])[0];
      const dist = row[2].match(/([\d.]+)(?:<\/b>)?\s*(?:pips?\s*)?(above|below)/);
      if (!lvl || !dist) continue;
      const said = parseFloat(dist[1]), dir = dist[2];
      const above = parseFloat(lvl) > parseFloat(ZONE_EDGE);
      const d = Math.round(Math.abs(pip(ZONE_EDGE, lvl)) * 10) / 10;
      rowN.push(lvl + "=" + said + dir);
      if (Math.abs(d - said) > 0.06 || above !== (dir === "above")) {
        rowBad.push(lvl + " is " + d + " pips " + (above ? "above" : "below") + ", the row says " + said + " " + dir);
      }
    }

    check("every pip distance the tab states is the difference of two levels it quotes", dists.length >= 8 && pipBad.length === 0,
      dists.length + " prose distances \u00b7 " + (pipBad.length
        ? "unmatched: " + pipBad.map((d) => d[0]).join(" ; ")
        : "each one ties to a pair of levels named around it"));
    check("each row of the levels table is its own subtraction from the column anchor", rowN.length === 10 && rowBad.length === 0,
      rowN.length + " distance rows \u00b7 " + (rowBad.length ? rowBad.join(" ; ") : "all measured from 1.63537 and on the side they claim"));

    check("the levels table counts its own rows and marks what it measured", lvFaults.length === 0,
      lvRows + " levels \u00b7 " + (lvFaults.length ? lvFaults.join(" \u00b7 ") : "heading, rows and the measured flags agree"));

    check("the profitability tab is the frames folder, counted and in order", pcFaults.length === 0,
      files.length + " frames · " + (pcFaults.length ? pcFaults.join(" · ")
        : "button, cards, caption numbers, links and the claimed count agree"));

    const PRINTED = ["1.62540", "1.62829", "1.62850", "1.62856", "1.62882", "1.62893", "1.62908", "1.62976",
      "1.63002", "1.63004", "1.63060", "1.63186", "1.63211", "1.63273", "1.63311", "1.63393", "1.63461",
      "1.63469", "1.63472", "1.63475", "1.63490", "1.63492", "1.63532", "1.63537", "1.63560", "1.63575"];
    const AXIS = ["1.62200", "1.62400", "1.62600", "1.62900", "1.63050", "1.63300", "1.63400", "1.63410", "1.63650",
      "1.63500", "1.63600", "1.63610", "1.63680", "1.63800", "1.64000", "1.64200", "1.64300", "1.64400", "1.64600"];
    const MEASURED = ["1.6286", "1.6290", "1.6300", "1.6317", "1.6330", "1.6331", "1.6344", "1.6347",
      "1.6353", "1.6354", "1.6355", "1.6378", "1.6381", "1.63030", "1.63170", "1.63310", "1.63470"];
    const seen = [...new Set((sec.match(/\b1\.6\d{3,4}\b/g) || []))];
    const unlisted = seen.filter((v) => PRINTED.indexOf(v) < 0 && AXIS.indexOf(v) < 0 && MEASURED.indexOf(v) < 0);
    const bare = MEASURED.filter((v) => [...sec.matchAll(new RegExp("(?<![\\d.])" + v.replace(/\./g, "\\.") + "(?![\\d])", "g"))]
      .some((m) => !/about|roughly|near|measured|&asymp;/i.test(sec.slice(Math.max(0, m.index - 70), m.index + 40))));
    const pcfaults2 = [];
    if (unlisted.length) pcfaults2.push("quoted but never printed on a frame: " + unlisted.join(", "));
    if (bare.length) pcfaults2.push("measured level stated as if printed: " + bare.join(", "));
    check("no price on the profitability tab is a number the frames never printed", pcfaults2.length === 0,
      seen.length + " levels quoted · " + PRINTED.length + " printed, " + AXIS.length + " axis, "
      + MEASURED.length + " measured · " + (pcfaults2.length ? pcfaults2.join(" · ") : "every one accounted for"));
  }

  // the site's own claim about how big the library is
  const idx = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const caseFiles = fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html"));
  const stated = +(idx.match(/<a href="#cases">(\d+) case studies<\/a>/) || [])[1];
  check("the library states its real size", stated === caseFiles.length, stated + " claimed / " + caseFiles.length + " files");
  const region = idx.slice(idx.indexOf('id="case-list"'), idx.indexOf("</section>", idx.indexOf('id="case-list"')));
  const misgrouped = region.split('<div class="pair-heading">').slice(1)
    .map((b) => { const t = b.match(/<h3>([^<]+)<\/h3><span>(\d+)/); const n = (b.match(/class="card case-card"/g) || []).length;
      return t && +t[2] !== n ? t[1] + " " + t[2] + "≠" + n : null; }).filter(Boolean);
  check("each case group counts its own cards", misgrouped.length === 0, misgrouped.join(" · ") || "14 groups honest");
  const misNums = [...idx.matchAll(/<div class="num">([A-Z ]+) MODEL · (\d+) CASES<\/div>([\s\S]*?)<\/ul>/g)]
    .map((m) => (+m[2] === (m[3].match(/<li>/g) || []).length ? null : m[1].trim() + " " + m[2])).filter(Boolean);
  check("the model cards count their own case lists", misNums.length === 0, misNums.join(" · ") || "both honest");
  const guide = fs.readFileSync(path.join(ROOT, "guide.html"), "utf8");
  const pn = [...guide.matchAll(/class="path-n">(\d+)</g)].map((m) => m[1]);
  check("the guide's path numbers are still unique", new Set(pn).size === pn.length, pn.length + " steps");
  // prose that counts a list has to keep counting it, whichever page it sits on
  const guideSteps = +((guide.match(/<li[^>]*data-step=/g) || []).length);
  const guideSaid = +((guide.match(/<li[^>]*>(\d+) steps<\/li>/) || [])[1] || -1);
  check("the guide hero counts its own steps", guideSaid === guideSteps, guideSaid + " claimed / " + guideSteps + " listed");
  // one fact lives in six places across four files: sweep them all, do not spot-check three
  const notesSrc = fs.readFileSync(path.join(ROOT, "notes.html"), "utf8");
  const noteCount = (notesSrc.match(/class="step-no"/g) || []).length;
  const numWord = { eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15 };
  const noteClaims = [];
  ["README.md", "notes.html", "guide.html", "index.html", "assets/js/site.js"].forEach((rel) => {
    const txt = fs.readFileSync(path.join(ROOT, rel), "utf8");
    for (const m of txt.matchAll(/\b(\w+) short notes\b/gi)) noteClaims.push([rel, m[1]]);
    for (const m of txt.matchAll(/\bthe (\w+) notes from memory\b/gi)) noteClaims.push([rel, m[1]]);
    for (const m of txt.matchAll(/>(\d+) notes<\/li>/g)) noteClaims.push([rel, m[1]]);
  });
  const asN = (w) => (/^\d+$/.test(String(w)) ? +w : numWord[String(w).toLowerCase()]);
  const staleNotes = noteClaims.filter(([, w]) => asN(w) !== noteCount);
  check("every claim about the note count matches the page", staleNotes.length === 0,
    noteClaims.length + " claims across " + new Set(noteClaims.map((c) => c[0])).size + " files, all " + noteCount +
      (staleNotes.length ? " · stale: " + staleNotes.map((c) => c[0] + ":" + c[1]).join(", ") : ""));
  const siteSrc = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
  // the chat bot reads knowledge.json through SMC_CHAT.v; a number that lags ships a stale index
  const siteForV = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
  const chatV = (siteForV.match(/SMC_CHAT \|\| \{ v: "(\d+)" \}/) || [])[1];
  const assetV = (idx.match(/assets\/js\/site\.js\?v=(\d+)/) || [])[1];
  check("the chat cache number matches the one the pages ship", chatV === assetV,
    "SMC_CHAT.v " + chatV + " vs site.js?v=" + assetV);
  const kbIdx = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/chat/knowledge.json"), "utf8"));
  const kbBlob = kbIdx.entries.map((e) => (e.h || "") + " " + (e.t || "")).join("\n");
  check("the chat index was rebuilt after the deck landed",
    /The 2\.5R, measured/.test(kbBlob) && /0\.71 sits right inside the order block|inside the order block/.test(kbBlob),
    kbIdx.entries.length + " entries indexed");

  check("the deck is registered where the site lists cases",
    siteSrc.indexOf(deckPage) > -1 && siteSrc.includes("assets/img/flipping-sweep-deck/")
      && /flipping-sweep-deck\.html",\s*\n\s*"title": "The Sweep, Both Ways"/.test(siteSrc),
    "in CASES and in the reading questions");

  // a page filed in cases/ that the registry does not know about is invisible to the cards,
  // the bot's reading questions and the search corpus all at once
  const regd = new Set([...siteSrc.matchAll(/href:\s*"(cases\/[^"]+)"/g)].map((m) => m[1]));
  const asked = new Set([...siteSrc.matchAll(/"href":\s*"(cases\/[^"]+)"/g)].map((m) => m[1]));
  const filed = caseFiles.map((f) => "cases/" + f);
  const unregd = filed.filter((h) => !regd.has(h));
  const unasked = filed.filter((h) => !asked.has(h));
  check("every case page is registered and asked about", unregd.length === 0 && unasked.length === 0,
    filed.length + " pages \u00b7 " + (unregd.length ? "missing from CASES: " + unregd.join(", ")
      : unasked.length ? "no reading question: " + unasked.join(", ") : "all in CASES, all in the questions"));

  // the sentence above the two model cards counts them, and it sat at thirty-nine while the
  // cards listed twenty-eight: a prose number that no list was ever checked against
  const tensW = { twenty: 20, thirty: 30, forty: 40, fifty: 50 };
  const unitW = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9 };
  const wordNum = (w) => {
    const t = String(w).toLowerCase().split("-");
    if (/^\d+$/.test(t[0])) return +t[0];
    if (t.length === 1) return unitW[t[0]] !== undefined ? unitW[t[0]] : (tensW[t[0]] !== undefined ? tensW[t[0]] : NaN);
    const base = tensW[t[0]];
    return base === undefined ? NaN : base + (unitW[t[t.length - 1]] || 0);
  };
  const modelsLead = (idx.match(/<p class="lead">The site teaches two ways[\s\S]*?<\/p>/) || [""])[0];
  const leadSaid = wordNum(((modelsLead.match(/(\d+|[A-Za-z][A-Za-z-]*) of them are listed below/) || [])[1]) || "");
  const cardLi = [...idx.matchAll(/<div class="num">[A-Z ]+ MODEL \u00b7 (\d+) CASES<\/div>([\s\S]*?)<\/ul>/g)]
    .reduce((n, m) => n + (m[2].match(/<li>/g) || []).length, 0);
  check("the models lead counts the cases the cards list", leadSaid === cardLi,
    leadSaid + " claimed / " + cardLi + " listed in both cards");

  // the reels wall builds itself from a JSON manifest, so nothing in the HTML can catch a
  // dangling file, an unplayable URL shape or a concept link whose anchor was renamed
  const reelsMan = JSON.parse(fs.readFileSync(path.join(ROOT, "videos/reels/reels.json"), "utf8"));
  const reelFaults = [];
  const reelIds = new Set();
  const shapeOk = (u) => /(?:instagram\.com|tiktok\.com|youtu\.be|youtube\.com|drive\.google\.com)\//.test(String(u));
  reelsMan.forEach((d) => {
    const who = d.id || "<no id>";
    if (!d.id) reelFaults.push("an entry has no id");
    else if (reelIds.has(d.id)) reelFaults.push(who + " \u00b7 id used twice");
    reelIds.add(d.id);
    if (!d.title) reelFaults.push(who + " \u00b7 no title");
    if (!!d.file === !!d.url) reelFaults.push(who + " \u00b7 needs exactly one of file/url");
    if (d.file && !fs.existsSync(path.join(ROOT, decodeURIComponent(d.file))))
      reelFaults.push(who + " \u00b7 hosted file is not in the repository: " + d.file);
    if (d.url && !shapeOk(d.url)) reelFaults.push(who + " \u00b7 url shape reels.js cannot play: " + d.url);
    (d.concepts || []).forEach((c) => {
      const page = String(c[0]).split("#")[0];
      const anchor = String(c[0]).split("#")[1] || "";
      if (!c[1]) reelFaults.push(who + " \u00b7 concept link with no label: " + c[0]);
      if (!fs.existsSync(path.join(ROOT, page))) { reelFaults.push(who + " \u00b7 concept page missing: " + c[0]); return; }
      if (anchor && !new RegExp('id="' + anchor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '"')
        .test(fs.readFileSync(path.join(ROOT, page), "utf8")))
        reelFaults.push(who + " \u00b7 concept anchor missing: " + c[0]);
    });
  });
  check("the reels manifest names files, urls and concepts that exist", reelFaults.length === 0,
    reelsMan.length + " entries \u00b7 " + (reelFaults.length ? "broken: " + reelFaults.join(", ") : "all resolve"));

  // a manifest edit is invisible to every returning visitor unless the fetch that reads it carries
  // the cache number the pages ship, and the script holding that fetch is versioned too
  const reelsJs = fs.readFileSync(path.join(ROOT, "assets/js/reels.js"), "utf8");
  const reelsPage = fs.readFileSync(path.join(ROOT, "reels.html"), "utf8");
  const reelsJsonV = (reelsJs.match(/reels\.json\?v=(\d+)/) || [])[1];
  const reelsTagV = (reelsPage.match(/assets\/js\/reels\.js\?v=(\d+)/) || [])[1];
  check("the reels wall is versioned with the site", reelsJsonV === assetV && reelsTagV === assetV,
    "reels.js?v=" + reelsTagV + " \u00b7 reels.json?v=" + reelsJsonV + " \u00b7 site v=" + assetV);

  console.log("\nkey assembly");
  const un = (s) => Buffer.from(String(s).replace(/["'\s]/g, ""), "base64").toString("binary").split("").reverse().join("");
  const kb = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/chat/knowledge.json"), "utf8"));
  const chat = fs.readFileSync(path.join(ROOT, "assets/js/chat.js"), "utf8");
  const site = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
  const css = fs.readFileSync(path.join(ROOT, "assets/css/style.css"), "utf8");
  const A = (JSON.stringify(kb.meta).match(/"r":"([^"]+)"/) || [])[1];
  const B = (chat.match(/un\("([A-Za-z0-9+/=]+)"\)/) || [])[1];
  const C = (css.match(/--chat-k:\s*"([^"]+)"/) || [])[1];
  const D = (site.match(/window\.SMC_SITE\s*=\s*\{\s*k:\s*"([^"]+)"/) || [])[1];
  const key = un(A) + un(B) + un(C) + un(D);
  check("the four split parts still assemble", key.length > 40 && /^gsk_/.test(key), key.replace(/.(?=.{6})/g, "·"));
  check("journal.js ships no key of its own", !fs.readFileSync(path.join(ROOT, "assets/js/journal.js"), "utf8").includes("gsk_"));

  console.log("\nthe theme, and what it may not break");
  {
    const cssSrc = fs.readFileSync(path.join(ROOT, "assets/css/style.css"), "utf8");
    const rootBlock = (cssSrc.match(/:root\s*\{([\s\S]*?)\}/) || [, ""])[1];
    const darkBlock = (cssSrc.match(/html\[data-theme="dark"\]\s*\{([\s\S]*?)\}/) || [, ""])[1];
    const mediaBlock = (cssSrc.match(/@media \(prefers-color-scheme: dark\)\s*\{\s*html:not\(\[data-theme="light"\]\):not\(\[data-theme="dark"\]\)\s*\{([\s\S]*?)\}/) || [, ""])[1];
    const decls = (b) => {
      const m = {};
      [...b.matchAll(/--([a-z0-9-]+)\s*:\s*([^;]+);/g)].forEach((d) => { m["--" + d[1]] = d[2].trim().toLowerCase(); });
      return m;
    };
    const L = decls(rootBlock), D = decls(darkBlock), M = decls(mediaBlock);
    check("the stylesheet defines a token set in each theme", Object.keys(L).length > 30 && Object.keys(D).length > 30,
      Object.keys(L).length + " light / " + Object.keys(D).length + " dark tokens");
    check("dark is declared twice, and identically",
      JSON.stringify(Object.keys(D).sort()) === JSON.stringify(Object.keys(M).sort()) &&
      Object.keys(D).every((k) => D[k] === M[k]),
      Object.keys(D).length + " values in both, " + Object.keys(D).filter((k) => D[k] !== M[k]).length + " disagreements");
    const notInDark = Object.keys(L).filter((k) => !(k in D));
    check("the only tokens dark leaves alone carry no colour",
      notInDark.every((k) => !/^#/.test(L[k])),
      notInDark.length ? notInDark.join(", ") + " are sizes and a key, not paints" : "dark restates every token");
    const colourTokens = Object.keys(L).filter((k) => /^#[0-9a-f]{3,8}$/i.test(L[k]));
    check("dark answers every colour token light sets",
      colourTokens.filter((k) => !(k in D)).length === 0,
      colourTokens.length + " colour tokens · unanswered in dark: " +
      (colourTokens.filter((k) => !(k in D)).join(", ") || "none") +
      " (radius, max and the chat key carry no colour and need no dark value)");
    check("a themed token is a colour in both themes",
      colourTokens.every((k) => /^#[0-9a-f]{6}$/i.test(D[k])),
      colourTokens.length + " swatched tokens checked in both themes");
    // 1. no rule paints a colour the tokens do not name
    const body = cssSrc.replace(/:root\s*\{[\s\S]*?\}/, "").replace(/html\[data-theme="dark"\]\s*\{[\s\S]*?\}/, "")
      .replace(/@media \(prefers-color-scheme: dark\)\s*\{\s*html[^{]*\{[\s\S]*?\}/, "");
    const declText = body.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\[[a-z-]+="[^"]*"[^\]]*\]/g, "");
    const stray = [...declText.matchAll(/#[0-9a-fA-F]{3,8}\b|rgba?\(\s*\d/g)].map((m) => m[0]);
    check("no rule paints a colour the tokens do not name", stray.length === 0,
      stray.length ? stray.length + " literals left: " + [...new Set(stray)].slice(0, 4).join(", ") : "every colour comes from :root");
    // 2. var() typos
    const defined = new Set(Object.keys(L).concat(Object.keys(D)));
    const pageSet = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).concat(
      fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html")).map((f) => "cases/" + f));
    const cssVars = [...cssSrc.matchAll(/var\(--([a-z0-9-]+)/g)].map((m) => "--" + m[1]);
    // a custom property may be declared anywhere in the cascade — .pl-chart sets --h, --b,
    // --n, --w per candle — so "defined" means set somewhere, not necessarily in :root
    const alsoSet = new Set([...cssSrc.matchAll(/(^|[{;\s])--([a-z0-9-]+)\s*:/g)].map((m) => "--" + m[2]));
    const pageVars = [];
    pageSet.forEach((f) => {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      if (!/assets\/css\/style\.css/.test(t)) return;   // mastery.html is its own dark app
      [...t.matchAll(/var\(--([a-z0-9-]+)/g)].forEach((m) => pageVars.push("--" + m[1]));
    });
    const undef = [...new Set(cssVars.concat(pageVars))].filter((v) => !defined.has(v) && !alsoSet.has(v));
    check("every var() the site asks for is defined", undef.length === 0,
      cssVars.length + " in css + " + pageVars.length + " in pages · undefined: " + (undef.join(", ") || "none"));
    // 3. the SVG attribute mapping: complete, and invisible in light mode
    // read the selectors as pairs: a stroke rule does not cover a fill, so a palette mapped
    // one way and painted the other would theme half a diagram and leave the rest light
    const mapRules = [];
    const mappedPairs = new Set();
    [...cssSrc.matchAll(/([^{}]+)\{\s*(fill|stroke|stop-color):\s*var\((--[a-z0-9-]+)\);\s*\}/g)].forEach((m) => {
      [...m[1].matchAll(/\[(fill|stroke|stop-color)="(#[0-9a-fA-F]{3,6})" i\]/g)].forEach((a) => {
        mapRules.push({ attr: a[1], hex: a[2].toLowerCase(), tok: a[3] });
        mappedPairs.add(a[1] + "=" + a[2].toLowerCase());
      });
    });
    const repaint = mapRules.filter((r) => /^#/.test(L[r.tok]) && L[r.tok] !== r.hex);
    check("the mapping leaves the light site exactly as it was", repaint.length === 0,
      mapRules.length + " rules · " + repaint.length + " that would change a light-mode colour");
    const usedAttrs = new Set();
    pageSet.forEach((f) => {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      [...t.matchAll(/\b(fill|stroke|stop-color)="(#[0-9a-fA-F]{3,8})"/g)].forEach((m) => {
        let h = m[2].toLowerCase();
        if (h.length === 4) h = "#" + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
        usedAttrs.add(m[1] + "=" + h);
      });
    });
    const unmapped = [...usedAttrs].filter((pair) => !mappedPairs.has(pair));
    check("every colour an inline diagram paints is mapped", unmapped.length === 0,
      usedAttrs.size + " attribute-colours painted by the pages · unmapped: " +
      (unmapped.length ? unmapped.slice(0, 4).map((u) => u.replace("=", " ")).join(", ") : "none"));
    // 4. legibility, measured
    const pairs = [["--ink", "--paper"], ["--ink", "--card"], ["--ink", "--paper-2"], ["--ink", "--plate"],
      ["--ink", "--field-bg"], ["--ink-2", "--paper"], ["--ink-2", "--card"], ["--ink-3", "--paper"],
      ["--on-accent", "--demand"], ["--on-accent", "--supply"], ["--on-accent", "--target"],
      ["--pill-fg", "--pill-1"], ["--note-fg", "--note-bg"], ["--alert", "--card"],
      ["--supply", "--supply-bg"], ["--demand", "--demand-bg"], ["--target", "--target-bg"], ["--risk", "--risk-bg"]];
    const worse = [];
    pairs.forEach(([a, b]) => {
      const l = contrast(L[a], L[b]), d = contrast(D[a], D[b]);
      if (l >= 4.5 && d < 4.5) worse.push(a + "/" + b + " drops below AA: " + d.toFixed(2));
      else if (d < l * 0.6) worse.push(a + "/" + b + " light " + l.toFixed(2) + " -> dark " + d.toFixed(2));
    });
    check("dark mode is no harder to read than light", worse.length === 0,
      pairs.length + " pairings measured · " + (worse.length ? worse.join(" | ") : "none worse in dark"));
    check("body copy clears 7:1 in dark", contrast(D["--ink"], D["--paper"]) > 7 && contrast(D["--ink"], D["--card"]) > 7,
      contrast(D["--ink"], D["--paper"]).toFixed(2) + ":1 on paper, " + contrast(D["--ink"], D["--card"]).toFixed(2) + ":1 on cards");
    // 5. timing: the theme must be on <html> before the stylesheet is applied
    const gateSrc = fs.readFileSync(path.join(ROOT, "assets/js/gate.js"), "utf8");
    const late = pageSet.filter((f) => {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      if (!/assets\/css\/style\.css/.test(t)) return false;
      const g = t.indexOf("assets/js/gate.js"), c = t.indexOf("assets/css/style.css");
      return g < 0 || g > c;
    });
    check("the theme is set before the stylesheet on every themed page", late.length === 0,
      pageSet.filter((f) => /assets\/css\/style\.css/.test(fs.readFileSync(path.join(ROOT, f), "utf8"))).length + " pages · late on: " + (late.join(", ") || "none"));
    check("gate.js sets data-theme before it gates the visitor",
      gateSrc.indexOf("data-theme") < gateSrc.indexOf('var FLAG = "vvsmc-open"') && gateSrc.indexOf("setAttribute(\"data-theme\"") > 0,
      "bootstrap is the first thing in the file");
    // 6. behaviour: remembered choice, device default, and a store that throws
    const themeDom = (store, prefersDark) => {
      const j = new JSDOM('<!doctype html><html><head></head><body></body></html>',
        { url: SITE + "index.html", runScripts: "outside-only" });
      if (store !== undefined) {
        try { j.window.localStorage.setItem("vvsmc-theme", store); } catch (e) { }
      }
      j.window.matchMedia = () => ({ matches: !!prefersDark });
      j.window.eval(gateSrc);
      return j.window;
    };
    const tSaved = themeDom("dark", false);
    check("a stored choice wins over the device", tSaved.document.documentElement.getAttribute("data-theme") === "dark",
      'saved "dark" on a light device -> ' + tSaved.document.documentElement.getAttribute("data-theme"));
    const tDevice = themeDom(undefined, true);
    check("with no choice, the device decides", tDevice.document.documentElement.getAttribute("data-theme") === "dark",
      "no stored value, prefers-color-scheme: dark");
    const tTog = themeDom("dark", false);
    const after = tTog.VVTheme.toggle();
    check("the toggle flips the theme and remembers it",
      after === "light" && tTog.document.documentElement.getAttribute("data-theme") === "light" &&
      tTog.localStorage.getItem("vvsmc-theme") === "light", after + ", stored " + tTog.localStorage.getItem("vvsmc-theme"));
    const blocked = new JSDOM('<!doctype html><html><body></body></html>', { url: SITE + "index.html", runScripts: "outside-only" });
    Object.defineProperty(blocked.window, "localStorage", { get() { throw new Error("blocked"); } });
    blocked.window.matchMedia = () => ({ matches: false });
    let boom = null;
    try { blocked.window.eval(gateSrc); } catch (e) { boom = e.message; }
    check("a browser that refuses storage still gets a theme",
      !boom && blocked.window.document.documentElement.getAttribute("data-theme") === "light", boom || "degraded to the device default");
    // 7. the two things dark mode must not reach
    const siteSrc = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
    check("the header carries a switch with a pressed state",
      /class="theme-toggle"/.test(siteSrc) && /aria-pressed/.test(siteSrc) && /VVTheme/.test(siteSrc),
      "button + aria-pressed + wiring");
    const masterySrc = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");
    check("mastery keeps its own dark palette, untouched by the global theme",
      !/assets\/css\/style\.css/.test(masterySrc) && /--bg:\s*#07090d/.test(masterySrc),
      "no style.css link, its own :root intact");
    const pdfSrc = fs.readFileSync(path.join(ROOT, "assets/js/journal-pdf.js"), "utf8");
    check("a journal PDF still prints light, whoever asked for dark",
      !/data-theme|VVTheme|prefers-color-scheme/.test(pdfSrc) && /setFillColor\(31, 29, 27\)/.test(pdfSrc),
      "raw RGB in the PDF writer, no theme reads");
    check("the colour sweep left the split key alone", /--chat-k: "MnJuVkZFYVpMYVlGM2I="/.test(cssSrc), "--chat-k unchanged in :root");
  }

/* Inserted into tools/test_journal_ui.js by tools/ — the subsections and search guards.
   Kept in its own file so the checks read as one subject rather than scattered lines. */
  console.log("\nthe picture wall's subsections, and the site search");
  {
    const idxSrc = fs.readFileSync(path.join(ROOT, "assets/js/pictures.js"), "utf8");
    const pwin = {};
    new Function("window", idxSrc)(pwin);
    const PICTURES = pwin.PICTURES || [], PIC_META = pwin.PICTURES_META || { groups: [] };
    const pageSet = fs.readdirSync(ROOT).filter((f) => f.endsWith(".html")).concat(
      fs.readdirSync(path.join(ROOT, "cases")).filter((f) => f.endsWith(".html")).map((f) => "cases/" + f));
    const site = fs.readFileSync(path.join(ROOT, "assets/js/site.js"), "utf8");
    const mastery = fs.readFileSync(path.join(ROOT, "mastery.html"), "utf8");

    // --- the headings the wall uses must be the ones the header itself publishes ---
    const headTpl = site.slice(site.indexOf("header.innerHTML = `"));
    const navTpl = headTpl.slice(0, headTpl.indexOf("</nav>"));
    const navLabels = [...navTpl.matchAll(/<summary>([^<]+)<\/summary>/g)].map((m) => m[1].trim());
    const topPages = [...navTpl.slice(0, navTpl.indexOf("<details>")).matchAll(/href="\$\{root\}([^"#]+)"/g)].map((m) => m[1]);
    const caseHrefs = [...(site.match(/const CASES = \[([\s\S]*?)\n\];/) || [, ""])[1].matchAll(/href:\s*"([^"]+)"/g)].map((m) => m[1]);
    const expectedGroups = ["Home", "Mastery"].concat(navLabels).concat(["Nothing embeds it", "Site chrome", "Covers & thumbnails", "Unfiled pages"]);

    check("the wall's headings come from the header, not a typed list",
      PIC_META.groups.every((g) => expectedGroups.indexOf(g) >= 0),
      PIC_META.groups.join(", ") + " — header publishes: " + navLabels.join(", "));
    check("the dropdown labels in the header are the wall's section order",
      navLabels.filter((l) => PIC_META.groups.indexOf(l) >= 0).join("|") ===
      PIC_META.groups.filter((g) => navLabels.indexOf(g) >= 0).join("|"),
      "nav order kept");
    check("every picture is filed under at least one heading",
      PICTURES.every((p) => Array.isArray(p.groups) && p.groups.length >= 1 && p.group === p.groups[0]),
      PICTURES.length + " pictures placed");
    check("a case study's pictures are filed under Case studies",
      PICTURES.filter((p) => p.pages.some((g) => g.startsWith("cases/")) && p.roles.includes("figure"))
        .every((p) => p.groups.indexOf("Case studies") >= 0),
      PICTURES.filter((p) => p.groups.indexOf("Case studies") >= 0).length + " case pictures");
    check("the site's own case registry names them, folder slugs only as a fallback",
      PICTURES.filter((p) => p.case && p.case.pair && p.case.title).length > 100,
      PICTURES.filter((p) => p.case && p.case.title).length + " pictures carry a registry pair · title");
    check("a registry card is not claimed as a page embed",
      PICTURES.every((p) => p.pages.every((g) =>
        fs.readFileSync(path.join(ROOT, g), "utf8").indexOf(p.file) >= 0)) &&
      PICTURES.filter((p) => p.caseHref).every((p) => caseHrefs.indexOf(p.caseHref) >= 0),
      PICTURES.filter((p) => p.caseHref).length + " covers linked to their case, honestly");
  // a page reaches an image only through a literal path, so "the file is there" is checkable
  // here; two sweeps above read those paths, and both now survive a missing one instead of
  // aborting the run before any verdict is printed
  {
    const missingImg = [];
    const imgPat = /<img[^>]*src="([^"]+\.(?:png|jpe?g|svg|gif|webp))"/gi;
    (function walkImgs(dir) {
      fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
        const fp = path.join(dir, e.name);
        if (e.isDirectory()) { if (e.name !== ".git" && e.name !== "node_modules") walkImgs(fp); return; }
        if (!e.name.endsWith(".html")) return;
        const html = fs.readFileSync(fp, "utf8");
        let mm;
        while ((mm = imgPat.exec(html))) {
          const rel = mm[1].replace(/[?#].*$/, "");
          if (/^(https?:|data:)/i.test(rel)) continue;
          if (!fs.existsSync(path.resolve(path.dirname(fp), decodeURIComponent(rel)))) {
            missingImg.push(path.relative(ROOT, fp) + " -> " + mm[1]);
          }
        }
      });
    })(ROOT);
    check("every image a page references is in the repository", missingImg.length === 0,
      missingImg.slice(0, 3).join(" \u00b7 ") || "all referenced image files present");
  }

    // The wall lists them, so an unembedded picture is at least visible — but "visible in the
    // loose bucket" is not "accounted for". Each one has to be named here with a reason, so the
    // next file that lands in assets/img/ and reaches no page fails the suite by name instead of
    // quietly joining the tail.
    const declaredLoose = ["assets/img/strategy/thumb.svg"];   // a strategy thumbnail no page ever wired in
    const loose = PICTURES.filter((x) => !x.pages.length).map((x) => x.src).sort();
    check("every picture that no page embeds is declared, with a reason",
      loose.length === declaredLoose.length && loose.every((v, i) => v === declaredLoose[i]),
      "loose: " + (loose.filter((v) => declaredLoose.indexOf(v) < 0).join(", ") || "none undeclared") +
      " | declared " + declaredLoose.length);
    check("chrome is filed apart from lessons",
      PICTURES.filter((p) => p.group === "Site chrome").every((p) => p.roles.indexOf("chrome") >= 0) &&
      PICTURES.filter((p) => p.group === "Nothing embeds it").every((p) => !p.pages.length),
      PICTURES.filter((p) => p.group === "Site chrome").length + " chrome, " +
      PICTURES.filter((p) => p.group === "Nothing embeds it").length + " unembedded");
    check("the renderer hardcodes no section note for a heading that does not exist",
      (() => {
        const notes = [...mastery.matchAll(/'([^']+)': 'referenced|'([^']+)': 'no page|'([^']+)': 'grouped/g)]
          .map((m) => m[1] || m[2] || m[3]);
        return notes.every((n) => PIC_META.groups.indexOf(n) >= 0 || n === "Site chrome");
      })(), "GNOTE keys checked against the derived headings");

    // --- the wall, rendered: subsections, chips, and the dual-filing promise ---
    const wallDom = new JSDOM(masteryHtml, {
      url: SITE + "mastery.html#pictures", runScripts: "dangerously", pretendToBeVisual: true,
      beforeParse: (w) => { w.eval(code("assets/js/pictures.js")); stubInto(w); }
    });
    await sleep(200);
    const wd = wallDom.window.document;
    const secs = [...wd.querySelectorAll("#pics .pic-sec")];
    check("the wall renders one subsection per heading", secs.length >= 5,
      secs.map((x) => x.querySelector("h2").textContent.trim()).join(" → "));
    check("every rendered heading is a heading the index declared",
      secs.every((x) => PIC_META.groups.indexOf(x.querySelector("h2").textContent.trim()) >= 0), "no invented headings");
    const folds = [...wd.querySelectorAll("#pics .pic-fold em")].map((e) => e.textContent);
    check("inside a subsection the folders are named by their case",
      folds.filter((f) => f.includes("·")).length > 40, folds.filter((f) => f.includes("·")).length + " of " + folds.length + " headings use pair · title");
    const chips = [...wd.querySelectorAll(".pic-chip")];
    check("a chip exists for every heading, counting membership not primary filing",
      chips.length - 1 === PIC_META.groups.filter((g) => PICTURES.some((p) => p.groups.indexOf(g) >= 0)).length &&
      chips.slice(1).every((c) => +c.querySelector("b").textContent ===
        PICTURES.filter((p) => p.groups.indexOf(c.getAttribute("data-g")) >= 0).length),
      chips.map((c) => c.getAttribute("data-g") + ":" + c.querySelector("b").textContent).filter(Boolean).join(" "));
    const dual = PICTURES.findIndex((p) => p.groups.length > 1);
    const chipCase = chips.find((c) => c.getAttribute("data-g") !== "" && PICTURES[dual].groups.indexOf(c.getAttribute("data-g")) >= 0 && c.getAttribute("data-g") !== PICTURES[dual].group);
    chipCase.dispatchEvent(new wallDom.window.MouseEvent("click", { bubbles: true }));
    check("choosing a heading shows a picture filed there even when its primary is elsewhere",
      !!wd.querySelector("#pics .pic-sec h2") && wd.querySelector("#pics .pic-sec h2").textContent.trim() === chipCase.getAttribute("data-g") &&
      [...wd.querySelectorAll("#pics .pic .pic-t")].length === +chipCase.querySelector("b").textContent,
      PICTURES[dual].file + ": primary " + PICTURES[dual].group + ", viewed under " + chipCase.getAttribute("data-g"));
    check("and the card says where else it is filed",
      /also under/.test(wd.querySelector("#pics .pic .pic-x").innerHTML), wd.querySelector("#pics .pic .pic-also").textContent);

    // --- escaping: a caption is page text and page text contains quotes ---
    const hostileDom = new JSDOM(masteryHtml, {
      url: SITE + "mastery.html#pictures", runScripts: "dangerously", pretendToBeVisual: true,
      beforeParse: (w) => {
        w.eval(code("assets/js/pictures.js"));
        w.PICTURES = [{ folder: "x", file: "a.png", src: "assets/img/x/a.png", label: "a", w: 10, h: 10,
          bytes: 1000, ext: "png", pages: ["index.html"], roles: ["figure"], groups: ["Case studies"],
          group: "Case studies", case: { pair: 'A"B', title: "<img src=q onerror=x>", own: true },
          cap: '" onmouseover="alert(1)" data-x="' }];
        w.PICTURES_META = { folders: 1, pictures: 1, kb: 1, groups: ["Case studies"] };
        stubInto(w);
      }
    });
    await sleep(150);
    const hd = hostileDom.window.document;
    const himg = hd.querySelector("#pics .pic img");
    check("a caption cannot escape its attribute and install a handler",
      !!himg && !himg.hasAttribute("onmouseover") && himg.getAttribute("src") === "assets/img/x/a.png" &&
      /alert\(1\)/.test(himg.getAttribute("alt")), hd.querySelector("#pics .pic-btn[onmouseover]") === null ? "no injected handler anywhere in the wall" : "leaked");
    const hfold = hd.querySelector("#pics .pic-fold");
    check("a case title from the registry cannot inject markup either",
      hfold && hfold.querySelector("img") === null && /onerror/.test(hfold.textContent), "registry text rendered as text");

    // --- site search: the corpus it reads must be the site, entire and current ---
    const kb = JSON.parse(fs.readFileSync(path.join(ROOT, "assets/chat/knowledge.json"), "utf8"));
    const realPages = pageSet.filter((f) => {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      return t.includes("<main");
    });
    const corpusPages = new Set(kb.entries.map((e) => e.u.split("#")[0]));
    const missing = realPages.filter((f) => !corpusPages.has(f));
    check("every real page is in the search corpus", missing.length === 0,
      corpusPages.size + " pages indexed · missing: " + (missing.join(", ") || "none"));
    const ghost = [...corpusPages].filter((f) => !fs.existsSync(path.join(ROOT, f)));
    check("and the corpus names no page that is not there", ghost.length === 0,
      ghost.join(", ") || "all resolve to a file");
    const badAnchor = kb.entries.filter((e) => {
      if (e.u.indexOf("#") < 0) return false;
      const f = e.u.split("#")[0], a = e.u.split("#")[1];
      return fs.readFileSync(path.join(ROOT, f), "utf8").indexOf('id="' + a + '"') < 0;
    }).map((e) => e.u);
    check("every search result link lands on an anchor that exists", badAnchor.length === 0,
      kb.entries.filter((e) => e.u.indexOf("#") >= 0).length + " anchors checked · broken: " + (badAnchor.slice(0, 3).join(", ") || "none"));
    /* The real invariant: a section you can link to is a section you can search. The builder
       also emits one un-anchored chunk per page for the text before the first <section>, so
       entry counts never equal section counts and must not be compared that way. */
    const indexed = {};
    kb.entries.forEach((e) => {
      const f = e.u.split("#")[0];
      (indexed[f] = indexed[f] || new Set()).add(e.u.indexOf("#") >= 0 ? e.u.split("#")[1] : "");
    });
    const unindexed = [];
    realPages.forEach((f) => {
      const t = fs.readFileSync(path.join(ROOT, f), "utf8");
      const have = indexed[f] || new Set();
      [...t.matchAll(/<section[^>]*id="([^"]+)"/g)]
        .map((mm) => mm[1]).filter((i) => !have.has(i))
        .forEach((i) => unindexed.push(f + "#" + i));
    });
    check("every anchored section on every page is in the search corpus", unindexed.length === 0,
      kb.entries.length + " entries over " + realPages.length + " pages · not searchable: " + (unindexed.join(", ") || "none"));
    const slugHeads = kb.entries.filter((e) => e.u.indexOf("#") >= 0 && e.h === e.u.split("#")[1]);
    check("no indexed section is displayed as a bare anchor slug", slugHeads.length === 0,
      slugHeads.map((e) => e.u).join(", ") || kb.entries.length + " entries all titled with page words");
    check("a search result title stays short enough to read in a row",
      kb.entries.every((e) => e.h.length <= 90), "longest " + Math.max(...kb.entries.map((e) => e.h.length)) + " chars");

    const searchPage = fs.readFileSync(path.join(ROOT, "search.html"), "utf8");
    const searchJs = fs.readFileSync(path.join(ROOT, "assets/js/search.js"), "utf8");
    check("the search page is a themed page like any other",
      /id="site-header"/.test(searchPage) && /assets\/css\/style\.css/.test(searchPage) &&
      searchPage.indexOf("assets/js/gate.js") < searchPage.indexOf("assets/css/style.css"),
      "header + shared CSS + theme before paint");
    check("the search form still posts to its own page, so it is a real form",
      /action="search\.html"/.test(searchPage) && /method="get"/.test(searchPage) && /name="q"/.test(searchPage) &&
      /class="nav-search" action="\$\{root\}search\.html" method="get"/.test(site),
      "GET form in the page and in the header");
    // results are built in the browser, so the page must say so and hand over a way out —
    // an empty #sres with no explanation reads as a broken site, not as a scripting limit
    check("with scripting off the page admits it cannot search and offers a way out",
      (() => {
        const ns = searchPage.match(/<noscript>([\s\S]*?)<\/noscript>/);
        if (!ns) return false;
        const body = ns[1];
        return /needs JavaScript/i.test(body) && (body.match(/href="/g) || []).length >= 3 &&
          /knowledge\.json/.test(body) && /<div id="sres"><\/div>/.test(searchPage) &&
          /<p class="search-stat small muted" id="sstat"[^>]*><\/p>/.test(searchPage);
      })(), searchPage.includes("<noscript>") ? "3 exits named" : "no noscript block");
    check("search reads the one corpus the chat already answers from",
      /assets\/chat\/knowledge\.json/.test(searchJs) && !fs.existsSync(path.join(ROOT, "assets", "search")),
      "no second index to forget to rebuild");
    check("search is reachable from the shared header and from the strategy page",
      /class="nav-search"/.test(site) && /href="search\.html">SEARCH/.test(mastery), "both doors");
    check("the search page states what it does not search",
      /Alt text is not searched/.test(searchPage), "no silent blind spot promised away");

    const sdom = new JSDOM(searchPage.replace(/<script src="assets\/js\/gate[^"]*"><\/script>/, "")
      .replace(/<script src="assets\/js\/site[^"]*"><\/script>/, ""),
      { url: SITE + "search.html", runScripts: "outside-only", pretendToBeVisual: true });
    // the path the index is fetched from is the whole difference between working on
    // https://…/tradingsmc.github.io/ and 404ing there, so it is asserted, not assumed
    const asked = [];
    sdom.window.fetch = (u) => { asked.push(String(u)); return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(kb) }); };
    sdom.window.eval('Object.defineProperty(document, "currentScript", { value: { src: ' + JSON.stringify(SITE + "assets/js/search.js?v=1") + ' }, configurable: true });');
    sdom.window.eval(searchJs);
    check("search fetches its index relative to the page, so a project path still resolves",
      asked.length === 1 && /^(\.\.\/)?assets\/chat\/knowledge\.json(\?v=\d+)?$/.test(asked[0]) && asked[0][0] !== "/",
      asked[0] || "nothing fetched");
    await sleep(150);
    const sd = sdom.window.document;
    sd.getElementById("sq").value = "inducement";
    sd.getElementById("sq").dispatchEvent(new sdom.window.Event("input"));
    await sleep(250);
    const sres = sd.querySelectorAll("#sres .sres");
    check("a query returns grouped results with highlighted text",
      sres.length > 10 && sd.querySelectorAll("#sres .sgrp").length > 3 && sd.querySelectorAll("#sres mark").length > 0,
      sres.length + " sections in " + sd.querySelectorAll("#sres .sgrp").length + " pages");
    check("results deep-link into the page, not just to it",
      [...sres].filter((r) => /#/.test(r.querySelector("a.sres-h").getAttribute("href"))).length / sres.length > 0.8,
      [...sres].filter((r) => /#/.test(r.querySelector("a.sres-h").getAttribute("href"))).length + " of " + sres.length + " carry an anchor");
    sd.getElementById("sq").value = "qqzzx nothing";
    sd.getElementById("sq").dispatchEvent(new sdom.window.Event("input"));
    await sleep(250);
    // a <title> is RCDATA, so a literal "<" can survive into the index as text; the group
    // heading is the one place search.js prints corpus data through a helper that also
    // un-escapes entities, so that path is proven rather than assumed
    const tdom = new JSDOM(searchPage.replace(/<script src="assets\/js\/gate[^"]*"><\/script>/, "")
      .replace(/<script src="assets\/js\/site[^"]*"><\/script>/, ""),
      { url: SITE + "search.html", runScripts: "outside-only", pretendToBeVisual: true });
    tdom.window.fetch = () => Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ entries: [
      { u: "evil.html", p: "Risk <img src=q onerror=window.__pwned=1> / Term", h: "A section about term",
        t: "term appears here, with enough words to be a real section of a page." }] }) });
    tdom.window.eval('Object.defineProperty(document, "currentScript", { value: { src: ' + JSON.stringify(SITE + "assets/js/search.js?v=1") + ' }, configurable: true });');
    tdom.window.eval(searchJs);
    await sleep(120);
    tdom.window.document.getElementById("sq").value = "term";
    tdom.window.document.getElementById("sq").dispatchEvent(new tdom.window.Event("input"));
    await sleep(260);
    check("a page title cannot inject markup into a result heading",
      tdom.window.document.querySelectorAll("#sres img").length === 0 &&
      tdom.window.document.querySelectorAll("#sres script").length === 0 &&
      !tdom.window.__pwned && /onerror/.test(tdom.window.document.querySelector("#sres .sgrp-t a").textContent),
      tdom.window.document.querySelector("#sres .sgrp-t a").innerHTML.slice(0, 54));
    await sleep(60);
    check("a query with no match says so and offers real terms",
      /Nothing on the site says/.test(sd.getElementById("sstat").textContent) &&
      sd.querySelectorAll("#sres .search-try").length === 4, sd.getElementById("sstat").textContent);
    sd.getElementById("sq").value = "sweep";
    sd.getElementById("sq").dispatchEvent(new sdom.window.Event("input"));
    await sleep(250);
    check("searching a site term finds it again", sd.querySelectorAll("#sres .sres").length > 20,
      sd.querySelectorAll("#sres .sres").length + " sections for “sweep”");
  }

  clearTimeout(watchdog);
  console.log(fail.length ? "\n" + fail.length + " FAILED: " + fail.join(", ") : "\nall checks passed (" + checks + ")");
  process.exit(fail.length ? 1 : 0);
})().catch((e) => { console.error("\nharness error:", e && e.stack || e); process.exit(2); });
