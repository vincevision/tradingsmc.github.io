#!/usr/bin/env node
/*
 * tools/index_images.js — build assets/js/pictures.js from the files on disk.
 *
 * The repository's rule for a new case study is: a new folder under assets/img/,
 * named for the case. That folder layout is the picture library's table of
 * contents, so this script reads it instead of a hand-written list: 292 files
 * today, one folder per lesson, each with its real pixel size, byte weight and
 * the page that embeds it.
 *
 * Nothing here invents a caption. The description shown with a picture is the
 * <figcaption> already written on the page that uses it; a picture no page
 * embeds is reported as unlinked, which is the honest label, not a made-up one.
 *
 *   node tools/index_images.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const IMG = path.join(ROOT, "assets", "img");

/* --- real pixels, without an image library ---------------------------------
   PNG: IHDR at offset 16. JPEG: the first SOF marker. SVG: width/height or the
   viewBox. GIF/WEBP: their own headers. A wrong number here is a cropped
   lightbox, so it is read from the bytes, never typed. */
function dims(buf, name) {
  if (buf.length > 24 && buf.readUInt32BE(16) > 0 && buf.slice(12, 16).toString("ascii") === "IHDR") {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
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
  if (buf.slice(0, 6).toString("ascii").indexOf("GIF8") === 0) {
    return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8) };
  }
  if (name.endsWith(".svg")) {
    const t = buf.toString("utf8");
    const wh = t.match(/<svg[^>]*\swidth="(\d+(?:\.\d+)?)"[^>]*\sheight="(\d+(?:\.\d+)?)"/i);
    if (wh) return { w: Math.round(+wh[1]), h: Math.round(+wh[2]) };
    const vb = t.match(/viewBox="[\d.\-]+\s+[\d.\-]+\s+([\d.]+)\s+([\d.]+)"/i);
    if (vb) return { w: Math.round(+vb[1]), h: Math.round(+vb[2]) };
    return null;
  }
  return null;
}

/* --- which page embeds this file, and what its caption says ---------------- */
const pages = [];
(function walk(dir) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
    if (e.isDirectory()) { if (e.name !== ".git" && e.name !== "node_modules" && e.name !== "assets") walk(path.join(dir, e.name)); }
    else if (e.name.endsWith(".html")) pages.push(path.relative(ROOT, path.join(dir, e.name)));
  });
})(ROOT);

const pageHtml = new Map();
pages.forEach((p) => pageHtml.set(p, fs.readFileSync(path.join(ROOT, p), "utf8")));

function captionNear(html, idx) {
  // the caption sits after the img and inside the same <figure>; a long alt= can
  // push it far, so search to the figure's close rather than a fixed window
  const close = html.indexOf("</figure>", idx);
  const after = html.slice(idx, close > idx ? close : idx + 2000);
  const cap = after.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/);
  if (!cap) return "";
  return cap[1].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
}

function findEmbeds(rel) {
  const file = path.basename(rel);
  const hits = [];
  pageHtml.forEach((html, page) => {
    const dir = path.dirname(page) === "." ? "" : path.dirname(page) + "/";
    let at = html.indexOf("../" + rel);
    if (at < 0) at = html.indexOf(rel);
    if (at < 0 && html.indexOf(dir + rel) >= 0) at = html.indexOf(dir + rel);
    if (at >= 0) {
      // the img tag itself, so the caption can be read from where it sits
      const tag = html.indexOf('src="' + file, at);
      const start = tag >= 0 && tag - at < 200 ? tag : at;
      hits.push({ page, cap: captionNear(html, start) });
    }
  });
  return hits.sort((a, b) => (b.cap.length - a.cap.length) || a.page.localeCompare(b.page));
}

/* --- build ----------------------------------------------------------------- */
/* Everything under assets/img/ is listed, recursively and with no exceptions — the wall is the
   folder, so a file cannot hide from it by sitting in the wrong depth. A picture the site should
   not show would be a picture that should not be in the folder. */
const files = [];
(function scan(dir, group) {
  fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).forEach((e) => {
    const fp = path.join(dir, e.name);
    if (e.isDirectory()) scan(fp, group ? group + "/" + e.name : e.name);
    else if (/\.(png|jpe?g|svg|gif|webp)$/i.test(e.name)) files.push({ fp, folder: group || "(root)" });
  });
})(IMG, "");
const list = [];
files.forEach(({ fp, folder }) => {
  const f = path.basename(fp);
  {
    const rel = path.relative(ROOT, fp).split(path.sep).join("/");
    const buf = fs.readFileSync(path.join(ROOT, rel));
    const d = dims(buf, f);
    const embeds = findEmbeds(rel);
    // 01-h4-15m-1m.png -> "h4 15m 1m"; the file's own name, not a story about it
    const label = f.replace(/\.[a-z0-9]+$/i, "").replace(/^\d+[-_]/, "").replace(/[-_]+/g, " ").trim();
    list.push({
      folder, file: f, src: rel, label,
      w: d ? d.w : 0, h: d ? d.h : 0,
      bytes: buf.length,
      ext: (f.match(/\.([a-z0-9]+)$/i) || [, ""])[1].toLowerCase(),
      pages: embeds.map((e) => e.page),
      cap: embeds.length ? embeds[0].cap : ""
    });
  }
});

const folders = [...new Set(list.map((p) => p.folder))].sort();
const kb = Math.round(list.reduce((n, p) => n + p.bytes, 0) / 1024);
const body = "/* GENERATED by tools/index_images.js — do not hand-edit, re-run the indexer.\n" +
  " * " + folders.length + " folders, " + list.length + " pictures, " + kb + " KB under assets/img/.\n" +
  " * Each entry: where it lives, what it really measures, and which page embeds it.\n" +
  " */\nwindow.PICTURES = " + JSON.stringify(list) + ";\n" +
  "window.PICTURES_META = " + JSON.stringify({ folders: folders.length, pictures: list.length, kb: kb }) + ";\n";
fs.writeFileSync(path.join(ROOT, "assets", "js", "pictures.js"), body);

const unlinked = list.filter((p) => !p.pages.length).map((p) => p.src);
const nodims = list.filter((p) => !p.w).map((p) => p.src);
console.log("pictures.js: " + folders.length + " groups, " + list.length + " pictures, " + kb + " KB");
console.log("no page embeds them: " + (unlinked.length ? unlinked.length + " -> " + unlinked.slice(0, 6).join(", ") : "none"));
console.log("size unreadable: " + (nodims.length ? nodims.length + " -> " + nodims.slice(0, 6).join(", ") : "none"));
