/* VinceVision SMC — access gate.
 * Loaded synchronously in <head> on every page. If this device has not
 * unlocked the site before, the whole document is hidden (html.gated) and
 * an overlay asks for the access code. The code itself never appears in
 * any page: only its SHA-256 digest is stored here, and the comparison
 * happens in the visitor's browser. A successful unlock is remembered in
 * localStorage so the code is entered once per device.
 */
/* VinceVision SMC — theme bootstrap, run before the gate and before any stylesheet.
 *
 * The visitor's chosen theme (or, with no choice yet, the device's own preference) is put on
 * <html data-theme> while the document is still being parsed. That timing is the whole point:
 * a dark-mode visitor who loaded the theme from a script at the end of <body> would watch every
 * page flash paper-white first. gate.js is the one file on all 94 pages, in <head>, ahead of the
 * CSS link — so this runs in time, and no page had to be edited to make it so.
 *
 * localStorage can throw (private browsing, blocked storage). An unreadable store costs the
 * visitor their saved choice and nothing else: the page falls back to the device preference.
 */
(function () {
  var KEY = "vvsmc-theme";
  var root = document.documentElement;
  function stored() {
    try {
      var v = localStorage.getItem(KEY);
      return v === "light" || v === "dark" ? v : null;
    } catch (e) { return null; }
  }
  function device() {
    try {
      return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    } catch (e) { return "light"; }
  }
  root.setAttribute("data-theme", stored() || device());
  window.VVTheme = {
    get: function () { return root.getAttribute("data-theme"); },
    chosen: function () { return !!stored(); },
    set: function (v) {
      root.setAttribute("data-theme", v);
      try { localStorage.setItem(KEY, v); } catch (e) { }
      return v;
    },
    toggle: function () { return this.set(this.get() === "dark" ? "light" : "dark"); }
  };
})();

(function () {
  var FLAG = "vvsmc-open";
  var HASH = "ffa38c5b8fd5563563623d09fb4f4284545c9528859e08bf922f96102602328e";

  function unlocked() {
    try { return localStorage.getItem(FLAG) === "1"; } catch (e) { return false; }
  }
  if (unlocked()) return;

  document.documentElement.classList.add("gated");

  function hex(buf) {
    return Array.prototype.map
      .call(new Uint8Array(buf), function (b) { return ("0" + b.toString(16)).slice(-2); })
      .join("");
  }

  document.addEventListener("DOMContentLoaded", function () {
    var gate = document.createElement("div");
    gate.id = "gate";
    gate.innerHTML =
      '<div class="gate-card" role="dialog" aria-modal="true" aria-labelledby="gate-t">' +
      '<p class="gate-eyebrow">Private site</p>' +
      '<h2 id="gate-t">VinceVision SMC</h2>' +
      '<p>This material is for members only. Enter the access code to open the site on this device.</p>' +
      '<form id="gate-form">' +
      '<label for="gate-code">Access code</label>' +
      '<input id="gate-code" type="password" autocomplete="off" spellcheck="false" required>' +
      '<button class="btn" type="submit">Unlock</button>' +
      '<p id="gate-err" class="gate-err" hidden>That code does not match. Try again.</p>' +
      "</form></div>";
    document.body.appendChild(gate);

    var form = gate.querySelector("#gate-form");
    var input = gate.querySelector("#gate-code");
    var err = gate.querySelector("#gate-err");
    input.focus();

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      function fail() { err.hidden = false; input.value = ""; input.focus(); }
      if (!window.crypto || !window.crypto.subtle) { fail(); return; }
      window.crypto.subtle
        .digest("SHA-256", new TextEncoder().encode(input.value))
        .then(function (buf) {
          if (hex(buf) === HASH) {
            try { localStorage.setItem(FLAG, "1"); } catch (e) {}
            document.documentElement.classList.remove("gated");
            gate.remove();
          } else {
            fail();
          }
        })
        .catch(fail);
    });
  });
})();
