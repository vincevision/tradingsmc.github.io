/* VinceVision SMC — reels library renderer.
 * Reads videos/reels/reels.json and renders one card per entry.
 * An entry with "file" plays a hosted video (stays on this site).
 * An entry with "url" renders the platform's official embed player
 * (the visitor's browser loads it from the platform — used only when
 * the owner pastes a URL instead of hosting the file).
 * Adding a reel = drop the file in videos/reels/ and add one object
 * to the manifest (or paste a url). No page edits, no rebuild.
 */
(function () {
  var list = document.getElementById("reel-list");
  if (!list) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function card(d) {
    var media = "";
    if (d.file) {
      media =
        '<figure style="margin:0 0 14px">' +
        '<video controls preload="metadata" playsinline style="width:100%;display:block;border-radius:12px;background:#000;aspect-ratio:9/16;object-fit:contain" src="' + esc(d.file) + '"' +
        (d.poster ? ' poster="' + esc(d.poster) + '"' : "") +
        '></video></figure>';
    } else if (d.url) {
      if (d.url.indexOf("instagram.com") >= 0) {
        media =
          '<div class="reel-embed" style="margin:0 0 14px"><blockquote class="instagram-media" data-instgrm-permalink="' + esc(d.url) + '" data-instgrm-version="14" style="margin:0 auto;max-width:100%"></blockquote></div>';
      } else if (d.url.indexOf("tiktok.com") >= 0) {
        media =
          '<div class="reel-embed" style="margin:0 0 14px"><blockquote class="tiktok-embed" cite="' + esc(d.url) + '" style="max-width:100%;margin:0 auto"></blockquote></div>';
      } else {
        media = '<p class="small muted" style="margin:0 0 14px">Video lives at <a href="' + esc(d.url) + '" rel="noopener">' + esc(d.url) + "</a></p>";
      }
    }
    var links = "";
    if (d.concepts && d.concepts.length) {
      links =
        '<p class="small muted" style="margin:.4em 0 0">Teaches: ' +
        d.concepts.map(function (c) { return '<a href="' + esc(c[0]) + '">' + esc(c[1]) + "</a>"; }).join(" · ") +
        "</p>";
    }
    return (
      '<article class="card">' +
      media +
      '<p class="num">REEL' + (d.year ? " · " + esc(d.year) : "") + "</p>" +
      '<h3 style="margin:.2em 0 .5em">' + esc(d.title) + "</h3>" +
      (d.note ? "<p style=\"margin:0 0 .4em\">" + esc(d.note) + "</p>" : "") +
      (d.credit ? '<p class="small muted" style="margin:0 0 .4em">' + esc(d.credit) + "</p>" : "") +
      links +
      "</article>"
    );
  }

  fetch("videos/reels/reels.json")
    .then(function (r) { return r.ok ? r.json() : []; })
    .catch(function () { return []; })
    .then(function (data) {
      if (!Array.isArray(data) || !data.length) {
        list.innerHTML =
          '<p class="small muted">The manifest is empty. Drop reel files into <code>videos/reels/</code> and add one object per reel to <code>videos/reels/reels.json</code> — or paste a platform URL in an entry and the official player appears here. Nothing else to edit.</p>';
        return;
      }
      list.innerHTML = data.map(card).join("");
      var ig = data.some(function (d) { return d.url && d.url.indexOf("instagram.com") >= 0; });
      var tt = data.some(function (d) { return d.url && d.url.indexOf("tiktok.com") >= 0; });
      if (ig) {
        var s = document.createElement("script");
        s.src = "https://www.instagram.com/embed.js";
        s.onload = function () { if (window.instgrm && window.instgrm.Embeds) window.instgrm.Embeds.process(); };
        document.body.appendChild(s);
      }
      if (tt) {
        var t = document.createElement("script");
        t.src = "https://www.tiktok.com/embed.js";
        document.body.appendChild(t);
      }
    });
})();
