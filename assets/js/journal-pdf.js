/* VinceVision SMC — the journal PDF.
   Turns one journal record into an A4 document: a summary page with the ticket and the
   AI review, then one page per step with its snapshot, then the result page.

   It is a UMD module on purpose: the page loads it as a browser global and the test
   script (tools/test_journal.js) requires it in Node to build a real PDF and read it
   back with pypdf. Nothing here touches the network or storage.

   Images must arrive as JPEG data URLs. jsPDF passes JPEG through as DCTDecode (a 60 KB
   snapshot stays a 60 KB PDF); a PNG is expanded to raw RGB, which costs ~3 MB. The
   capture step in journal.js converts every snapshot to JPEG before it is stored. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.SMC_JOURNAL_PDF = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // Standard PDF fonts are WinAnsi: anything outside it is mapped to a plain character
  // rather than dropped, so an em dash or a rupee sign never becomes a hole in the page.
  var MAP = {
    "—": "-", "–": "-", "―": "-", "‑": "-", "​": "", " ": " ", "\t": " ",
    "‘": "'", "’": "'", "‚": ",", "“": '"', "”": '"', "«": '"', "»": '"',
    "…": "...", "→": "->", "←": "<-", "⇒": "=>", "↔": "<->", "↓": "v", "↑": "^",
    "✓": "v", "✔": "v", "✗": "x", "✘": "x", "•": "-", "◦": "-", "·": "-",
    "≈": "~", "≤": "<=", "≥": ">=", "≠": "!=", "±": "+/-", "×": "x", "÷": "/",
    "°": "deg", "€": "EUR", "£": "GBP", "₹": "INR", "$": "$", "₩": "KRW",
    "′": "'", "″": '"', "™": "(TM)", "®": "(R)", "©": "(C)"
  };

  function clean(s) {
    s = String(s == null ? "" : s);
    s = s.replace(/[^\x09\x0A\x0D\x20-\xFF]/g, function (c) {
      if (MAP[c] !== undefined) return MAP[c];
      var n = c.charCodeAt(0);
      if (n >= 0x2000 && n <= 0x206F) return "-";
      if (n >= 0x2190 && n <= 0x21FF) return "->";
      if (n >= 0x2500 && n <= 0x27BF) return "*";
      if (n >= 0xD800 && n <= 0xDFFF) return "";
      return "?";
    });
    return s.replace(/\r/g, "").replace(/[ \t]+\n/g, "\n").replace(/\n{4,}/g, "\n\n\n");
  }

  function slug(s) {
    return clean(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "trade";
  }

  function today(d) {
    var x = d || new Date();
    return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
  }

  // 2026-12-26-eurusd-long-1h-15m.pdf
  function fileName(rec) {
    var parts = [rec.date || today(), slug(rec.pair || "pair"), slug(rec.dir || "trade")];
    if (rec.trend_tf) parts.push(slug(rec.trend_tf));
    if (rec.entry_tf) parts.push(slug(rec.entry_tf));
    if (rec.tag) parts.push(slug(rec.tag));
    return parts.filter(Boolean).join("-") + ".pdf";
  }

  function rr(rec) {
    var e = parseFloat(rec.entry), s = parseFloat(rec.stop), t = parseFloat(rec.target);
    if (!isFinite(e) || !isFinite(s) || !isFinite(t) || e === s) return null;
    var v = Math.abs(t - e) / Math.abs(e - s);
    return isFinite(v) ? Math.round(v * 100) / 100 : null;
  }

  function riskPct(rec) {
    var b = parseFloat(rec.balance), r = parseFloat(rec.risk);
    return isFinite(b) && isFinite(r) && b > 0 ? Math.round(b * r) / 100 : null;
  }

  var INK = [31, 29, 27], INK3 = [111, 105, 97], LINE = [207, 197, 184];
  var DEMAND = [111, 117, 88], SUPPLY = [169, 131, 122], TARGET = [79, 113, 134];

  function build(opts) {
    var rec = opts.rec || {}, shots = opts.shots || {}, ai = opts.ai || rec.ai || null;
    var steps = opts.steps || [];
    var Ctor = opts.Ctor || (typeof window !== "undefined" && window.jspdf && window.jspdf.jsPDF);
    if (!Ctor) throw new Error("jspdf not loaded");

    var doc = new Ctor({ unit: "pt", format: "a4", compress: true });
    var PW = doc.internal.pageSize.getWidth(), PH = doc.internal.pageSize.getHeight();
    var M = 44, W = PW - M * 2;
    var y = M;

    function ensure(h) { if (y + h > PH - M - 18) { doc.addPage(); y = M; } }
    function text(s, o) {
      o = o || {};
      doc.setFont(o.font || "helvetica", o.style || "normal");
      doc.setFontSize(o.size || 10);
      doc.setTextColor.apply(doc, o.color || INK);
      var lead = o.lead || (o.size || 10) * 1.32;
      var lines = doc.splitTextToSize(clean(s), o.width || W);
      for (var i = 0; i < lines.length; i++) {
        ensure(lead);
        doc.text(lines[i], o.x || M, y + lead * 0.82);
        y += lead;
      }
      return y;
    }
    function gap(h) { y += h || 8; }
    function rule(color) {
      ensure(6);
      doc.setDrawColor.apply(doc, color || LINE);
      doc.setLineWidth(0.6);
      doc.line(M, y, PW - M, y);
      y += 8;
    }
    function chip(label, ok) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8.5);
      var w = doc.getTextWidth(clean(label)) + 14;
      ensure(18);
      doc.setFillColor.apply(doc, ok === true ? [223, 225, 208] : ok === false ? [234, 217, 212] : [222, 218, 213]);
      doc.roundedRect(M, y, w, 15, 4, 4, "F");
      doc.setTextColor.apply(doc, ok === true ? DEMAND : ok === false ? SUPPLY : INK3);
      doc.text(clean(label), M + 7, y + 10.5);
      y += 19;
    }
    function kv(rows) {
      doc.setFontSize(9.5);
      rows.forEach(function (r) {
        if (r[1] === "" || r[1] == null) return;
        ensure(16);
        doc.setFont("helvetica", "bold"); doc.setTextColor.apply(doc, INK3);
        doc.text(clean(r[0]).toUpperCase(), M, y + 9);
        doc.setFont("helvetica", "normal"); doc.setTextColor.apply(doc, INK);
        var lines = doc.splitTextToSize(clean(r[1]), W - 118);
        doc.text(lines, M + 118, y + 9);
        y += Math.max(14, lines.length * 12.6);
      });
    }

    // ---------- page 1: the ticket and the review ----------
    doc.setFillColor(31, 29, 27);
    doc.rect(0, 0, PW, 84, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(246, 242, 236);
    doc.text("VinceVision SMC - Trade Journal", M, 40);
    doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(195, 185, 173);
    var head = [rec.pair || "pair not stated", (rec.dir || "").toUpperCase(), rec.model === "sweep" ? "sweep model" : "zone model"];
    if (rec.tf) head.push("draw " + rec.tf);
    if (rec.trend_tf) head.push("trend " + rec.trend_tf);
    if (rec.entry_tf) head.push("entry " + rec.entry_tf);
    doc.text(clean(head.filter(Boolean).join("  |  ")), M, 58);
    doc.text(clean([rec.date || today(), rec.session, rec.platform, rec.account].filter(Boolean).join("  |  ")), M, 72);
    y = 108;

    text(rec.title || (rec.pair || "Trade") + " - " + (rec.dir || "trade") + (rec.tf ? " off the " + rec.tf : ""),
      { size: 14, style: "bold" });
    if (rec.bias) { gap(4); text(rec.bias, { size: 10, color: INK3 }); }
    gap(8); rule();

    var r = rr(rec);
    kv([
      ["Market", rec.pair],
      ["Direction", rec.dir],
      ["Model", rec.model === "sweep" ? "Sweep model" : rec.model === "zone" ? "Zone model" : rec.model],
      ["Timeframes", [rec.tf, rec.trend_tf, rec.entry_tf].filter(Boolean).join(" -> ")],
      ["Entry", rec.entry], ["Stop loss", rec.stop], ["Take profit", rec.target],
      ["Risk : reward", r == null ? "" : "1 : " + r + (r < 2 ? "   (under the 1:2 floor - flagged)" : "")],
      ["Risk", [rec.risk && rec.risk + "%", riskPct(rec) != null && riskPct(rec) + " account currency", rec.size && "size " + rec.size].filter(Boolean).join("  |  ")],
      ["Outcome", rec.outcome],
      ["Result", rec.result_r != null && rec.result_r !== "" ? rec.result_r + "R" : ""],
      ["Location", rec.location],
      ["Session", rec.session]
    ]);
    gap(6); rule();

    // ---------- the beats, as they were journalled ----------
    text("THE BEATS", { size: 10, style: "bold", color: INK3 });
    gap(2);
    if (!steps.length) text("No steps recorded.", { size: 10, color: INK3 });
    steps.forEach(function (s) {
      var state = s.met === "yes" ? true : s.met === "no" ? false : null;
      chip((s.n ? s.n + ". " : "") + s.title + (state === true ? "   met" : state === false ? "   not met" : "   unclear"), state);
      if (s.note) text(s.note, { size: 9.5, color: INK3, x: M + 10, width: W - 10 });
      if (s.checks && s.checks.length) {
        s.checks.forEach(function (c) {
          text((c.on ? "v " : "x ") + c.label, { size: 9, color: c.on ? INK : INK3, x: M + 10, width: W - 10, lead: 12 });
        });
      }
      gap(3);
    });
    gap(4); rule();

    // ---------- the AI review ----------
    if (ai && (ai.one_line || (ai.earned && ai.earned.length) || (ai.missing && ai.missing.length) || ai.lesson)) {
      text("AI REVIEW - " + (ai.model || "vision model") + (ai.grade ? "  |  GRADE: " + ai.grade.toUpperCase() : ""),
        { size: 10, style: "bold", color: INK3 });
      gap(2);
      if (ai.one_line) text(ai.one_line, { size: 11, style: "bold" });
      if (ai.earned && ai.earned.length) {
        gap(4); text("What the trade earned", { size: 9.5, style: "bold", color: DEMAND });
        ai.earned.forEach(function (x) { text("- " + x, { size: 9.5, x: M + 8, width: W - 8, lead: 13 }); });
      }
      if (ai.missing && ai.missing.length) {
        gap(4); text("What was missing or wrong", { size: 9.5, style: "bold", color: SUPPLY });
        ai.missing.forEach(function (x) { text("- " + x, { size: 9.5, x: M + 8, width: W - 8, lead: 13 }); });
      }
      if (ai.entry_audit) { gap(4); text("Entry, stop and target", { size: 9.5, style: "bold", color: TARGET }); text(ai.entry_audit, { size: 9.5, x: M + 8, width: W - 8 }); }
      if (ai.next_time) { gap(4); text("Next time", { size: 9.5, style: "bold", color: INK3 }); text(ai.next_time, { size: 9.5, x: M + 8, width: W - 8 }); }
      if (ai.lesson) { gap(4); text("The one rule to remember", { size: 9.5, style: "bold" }); text(ai.lesson, { size: 10, style: "bold", x: M + 8, width: W - 8 }); }
      gap(4);
      text("The review is a model reading the pictures and the numbers. It can misread a chart. The trader's own lesson below is what the journal keeps.",
        { size: 8.5, color: INK3 });
      gap(4); rule();
    }

    // ---------- the trader's own words ----------
    if (rec.mistakes) { text("MISTAKE TAGS", { size: 10, style: "bold", color: INK3 }); text(rec.mistakes, { size: 10 }); gap(4); }
    if (rec.lesson) { text("MY LESSON", { size: 10, style: "bold", color: INK3 }); text(rec.lesson, { size: 10.5, style: "bold" }); gap(6); }
    if (rec.plan_next) { text("NEXT TIME I WILL", { size: 10, style: "bold", color: INK3 }); text(rec.plan_next, { size: 10 }); gap(6); }

    // ---------- one page per snapshot ----------
    steps.forEach(function (s) {
      var shot = shots[s.id];
      if (!shot || !shot.dataUrl) return;
      doc.addPage();
      y = M;
      text("STEP " + (s.n || "") + " - " + s.title + (s.tf ? "   (" + s.tf + ")" : ""), { size: 13, style: "bold" });
      if (s.rule) text(s.rule, { size: 9.5, color: INK3 });
      gap(6);
      if (s.note) { text(s.note, { size: 10 }); gap(6); }

      var fmt = /^data:image\/png/i.test(shot.dataUrl) ? "PNG" : "JPEG";
      var iw = shot.w || 1600, ih = shot.h || 900;
      var top = y, maxH = PH - M - top - 40;
      var w = W, h = W * ih / iw;
      if (h > maxH) { h = maxH; w = h * iw / ih; }
      try {
        doc.addImage(shot.dataUrl, fmt, M + (W - w) / 2, top, w, h);
        y = top + h + 12;
      } catch (e) {
        text("[ the snapshot could not be embedded: " + (e && e.message ? e.message : e) + " ]", { size: 9.5, color: SUPPLY });
      }
      doc.setDrawColor.apply(doc, LINE); doc.setLineWidth(0.6);
      doc.rect(M + (W - w) / 2 - 3, top - 3, w + 6, h + 6);
      text("Page " + doc.internal.getNumberOfPages() + " - " + s.title.toLowerCase(), { size: 8.5, color: INK3 });
    });

    // ---------- footers ----------
    var pages = doc.internal.getNumberOfPages(), src = opts.source || "vincevision.github.io/tradingsmc.github.io";
    for (var i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFont("helvetica", "normal"); doc.setFontSize(7.8); doc.setTextColor.apply(doc, INK3);
      doc.text(clean((rec.pair || "trade") + " - " + (rec.date || today()) + " - journalled on VinceVision SMC"), M, PH - 24);
      doc.text(i + " / " + pages, PW - M - 34, PH - 24);
      doc.text(clean(src), PW - M, PH - 12, { align: "right" });
    }

    return doc;
  }

  return { build: build, fileName: fileName, slug: slug, today: today, rr: rr, riskPct: riskPct, clean: clean };
});
