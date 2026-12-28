/* VinceVision SMC — site search.
 *
 * There is no server to ask, so the index is the site's own text: the same
 * assets/chat/knowledge.json the chat answers from, one entry per <section> of every
 * real page (page title, section heading, section text, and the anchor when the page
 * has one). Reusing it is deliberate — one corpus, two readers, and no second index
 * to forget to rebuild.
 *
 * The search runs here, in the visitor's browser. Nothing is sent anywhere: no query
 * leaves the page, so what someone looks up cannot become a log line on a service this
 * site does not need. That is also why the form works with scripting off — a plain GET
 * to search.html?q=... lands on the same page, which then says it needs the index.
 *
 * Ranking is field-weighted and explained on the page: heading over page title over
 * body, whole words before fragments. No relevance is invented — a section is returned
 * because the words are in it.
 */
(function () {
  /* data-root is a prefix with no trailing slash — "" on a page at the site root, "../" on a
     page in cases/. Appending "/" here turns it site-absolute, which is a 404 on GitHub Pages
     under a project path, so the site's own convention is followed exactly. */
  var root = document.documentElement.getAttribute("data-root") || "";
  /* This file's own ?v= is the index's cache version too: the corpus changes exactly when the
     pages change, and the pages change exactly when the version is bumped. One number, no drift. */
  var src = (document.currentScript && document.currentScript.src) || "";
  var ver = (src.match(/[?&]v=([^&]+)/) || [])[1] || "";
  var CORPUS = root + "assets/chat/knowledge.json" + (ver ? "?v=" + ver : "");
  var input = document.getElementById("sq");
  var stat = document.getElementById("sstat");
  var res = document.getElementById("sres");
  var form = document.getElementById("sf");
  var corpus = document.getElementById("scorpus");
  if (!input || !res) return;

  var V = null; // the corpus: [{u, p, h, t}] with lowercase mirrors
  var LIMIT = 80;

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  function escRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
  function count(hay, needle) {
    if (!needle) return 0;
    var n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; }
    return n;
  }
  var WORD = /[a-z0-9]/;
  /* Whole words only: "sweep" must not score for "sweepstakes", and "reent" must not look
     like a hit on "re-entering" while the real term is missing. Neighbours are tested by
     hand rather than with \b, because a term can start or end on a digit or a slash
     ("0.71", "GBP/JPY") and \b treats those differently from a letter. */
  function countWord(hay, needle) {
    if (!needle) return 0;
    var n = 0, i = 0;
    while ((i = hay.indexOf(needle, i)) >= 0) {
      var before = i === 0 ? "" : hay.charAt(i - 1);
      var after = i + needle.length >= hay.length ? "" : hay.charAt(i + needle.length);
      if (!WORD.test(before) && !WORD.test(after)) n++;
      i += needle.length;
    }
    return n;
  }

  /* Highlight without trusting the text: escape each piece, wrap the matched piece. */
  function mark(text, terms) {
    if (!terms.length) return esc(text);
    var sorted = terms.slice().sort(function (a, b) { return b.length - a.length; });
    var re = new RegExp("(" + sorted.map(escRe).join("|") + ")", "gi");
    var out = "", last = 0, m;
    while ((m = re.exec(text))) {
      if (!m[0]) { re.lastIndex++; continue; }
      out += esc(text.slice(last, m.index)) + "<mark>" + esc(m[0]) + "</mark>";
      last = m.index + m[0].length;
    }
    return out + esc(text.slice(last));
  }

  /* A window around the first hit, snapped to word ends so a snippet never cuts a word. */
  function snippet(t, term) {
    var at = term ? t.toLowerCase().indexOf(term.toLowerCase()) : -1;
    if (at < 0) return t.slice(0, 220) + (t.length > 220 ? " …" : "");
    var a = Math.max(0, at - 90), b = Math.min(t.length, at + term.length + 130);
    if (a > 0) { var sp = t.indexOf(" ", a); if (sp > 0 && sp < at) a = sp + 1; }
    if (b < t.length) { var ep = t.lastIndexOf(" ", b); if (ep > at) b = ep; }
    return (a > 0 ? "… " : "") + t.slice(a, b).trim() + (b < t.length ? " …" : "");
  }

  function termsOf(q) {
    return q.toLowerCase().split(/[^a-z0-9$%&'\/._-]+/).filter(function (w) { return w.length > 1; });
  }

  function scoreDoc(doc, terms, phrase) {
    var s = 0, any = false;
    for (var i = 0; i < terms.length; i++) {
      var w = terms[i];
      var inH = countWord(doc.hl, w), inP = countWord(doc.pl, w), inT = countWord(doc.tl, w);
      if (!inH && !inP && !inT) return 0;           // AND: every term must appear somewhere
      any = true;
      s += 9 * Math.min(inH, 4) + 5 * Math.min(inP, 3) + 2 * Math.min(inT, 6);
    }
    if (!any) return 0;
    if (terms.length > 1) {                          // the phrase itself is a stronger signal
      if (doc.hl.indexOf(phrase) >= 0) s += 24;
      else if (doc.tl.indexOf(phrase) >= 0) s += 14;
    }
    if (doc.hl === phrase) s += 30;
    return s;
  }

  function run(q) {
    if (!V) { stat.textContent = "Loading the index…"; return; }
    var phrase = q.trim().toLowerCase();
    var terms = termsOf(phrase);
    if (!terms.length) { paintIdle(); return; }

    var hits = [];
    for (var i = 0; i < V.length; i++) {
      var sc = scoreDoc(V[i], terms, phrase);
      if (sc > 0) hits.push({ d: V[i], s: sc });
    }
    var fellBack = false;
    if (!hits.length) {                              // whole words found nothing: try fragments
      fellBack = true;
      for (var j = 0; j < V.length; j++) {
        var d = V[j], n = 0;
        for (var k = 0; k < terms.length; k++) {
          if (d.tl.indexOf(terms[k]) >= 0 || d.hl.indexOf(terms[k]) >= 0) n++;
        }
        if (n === terms.length) hits.push({ d: d, s: 1 });
      }
    }
    hits.sort(function (a, b) { return b.s - a.s || a.d.u.localeCompare(b.d.u); });

    var shown = hits.slice(0, LIMIT);
    var pages = [], byPage = {};
    shown.forEach(function (h) {
      var u = h.d.u.split("#")[0];
      if (!byPage[u]) { byPage[u] = { title: h.d.p, u: u, items: [] }; pages.push(byPage[u]); }
      byPage[u].items.push(h);
    });

    if (!hits.length) {
      stat.textContent = "Nothing on the site says “" + q.trim() + "”.";
      res.innerHTML = '<p class="search-none">No section contains those words together. Try one word, or a term the ' +
        'pages actually use — <button class="search-try" type="button">sweep</button> ' +
        '<button class="search-try" type="button">inducement</button> ' +
        '<button class="search-try" type="button">order block</button> ' +
        '<button class="search-try" type="button">GBP/JPY</button></p>';
      return;
    }

    stat.innerHTML = "<b>" + hits.length + "</b> section" + (hits.length === 1 ? "" : "s") + " in " +
      pages.length + " page" + (pages.length === 1 ? "" : "s") + " match “" + esc(q.trim()) + "”" +
      (hits.length > shown.length ? " — showing the top " + shown.length : "") +
      (fellBack ? " · matched as fragments, not whole words" : "");

    res.innerHTML = pages.map(function (g) {
      return '<div class="sgrp">' +
        '<h2 class="sgrp-t"><a href="' + esc(g.u) + '">' + esc(g.title) + "</a>" +
        "<span>" + g.items.length + (g.items.length === 1 ? " section" : " sections") + "</span></h2>" +
        g.items.map(function (h) {
          var d = h.d;
          return '<div class="sres">' +
            '<a class="sres-h" href="' + esc(d.u) + '">' + mark(d.h, terms) + "</a>" +
            '<p class="sres-x">' + mark(snippet(d.t, terms[0]), terms) + "</p>" +
            "</div>";
        }).join("") + "</div>";
    }).join("");
  }

  function paintIdle() {
    if (!V) return;
    var pgs = {};
    V.forEach(function (d) { pgs[d.u.split("#")[0]] = 1; });
    res.innerHTML = '<p class="search-none">Words in a section heading count most, then the page title, then the body. ' +
      "Deep links land on the section, not the top of the page.</p>";
    stat.textContent = Object.keys(pgs).length + " pages, " + V.length + " sections ready to search.";
  }

  function sync(q) {
    try {
      var u = location.pathname + (q ? "?q=" + encodeURIComponent(q) : "");
      history.replaceState(null, "", u);
    } catch (e) { /* a browser that refuses history updates still searches fine */ }
  }

  function boot() {
    var q = new URLSearchParams(location.search).get("q") || "";
    input.value = q;
    if (q) run(q); else paintIdle();
    if (q) input.focus();
    var t = null;
    input.addEventListener("input", function () {
      clearTimeout(t);
      var v = input.value;
      t = setTimeout(function () { sync(v); run(v); }, 130);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      clearTimeout(t);
      sync(input.value);
      run(input.value);
    });
    res.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest(".search-try") : null;
      if (!b) return;
      input.value = b.textContent;
      sync(input.value);
      run(input.value);
      input.focus();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); }
    });
  }

  /* Count the corpus once, keep lowercase mirrors, and never re-lowercase 1.1 MB per keystroke. */
  fetch(CORPUS, { cache: "force-cache" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(function (j) {
      var E = (j && j.entries) || [];
      V = E.map(function (e) {
        var h = String(e.h || ""), p = String(e.p || ""), t = String(e.t || "");
        return { u: e.u, p: p, h: h, t: t, hl: h.toLowerCase(), pl: p.toLowerCase(), tl: t.toLowerCase() };
      });
      var pgs = {};
      V.forEach(function (d) { pgs[d.u.split("#")[0]] = 1; });
      if (corpus) corpus.textContent = " The index holds " + V.length + " sections across " + Object.keys(pgs).length + " pages.";
      boot();
    })
    .catch(function (err) {
      stat.textContent = "The index could not be loaded (" + (err && err.message ? err.message : "network") + ").";
      res.innerHTML = '<p class="search-none">The search reads <code>assets/chat/knowledge.json</code> from this site. ' +
        "If that file is unreachable — offline, or a cached copy that predates it — rebuild it with " +
        "<code>python3 tools/build_knowledge.py</code> and push. Every page is still reachable by hand from the menu above.</p>";
    });
})();
