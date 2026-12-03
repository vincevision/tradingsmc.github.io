/* VinceVision SMC — access gate.
 * Loaded synchronously in <head> on every page. If this device has not
 * unlocked the site before, the whole document is hidden (html.gated) and
 * an overlay asks for the access code. The code itself never appears in
 * any page: only its SHA-256 digest is stored here, and the comparison
 * happens in the visitor's browser. A successful unlock is remembered in
 * localStorage so the code is entered once per device.
 */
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
