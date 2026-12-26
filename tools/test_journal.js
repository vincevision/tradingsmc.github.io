/* Node-only smoke test for the journal PDF. Not loaded by the site.

   Usage:  node tools/test_journal.js [snapshot.jpg] [out.pdf]

   It requires the vendored jsPDF and assets/js/journal-pdf.js exactly as the page does,
   builds a full 6-step journal with two snapshots, and writes the PDF so it can be read
   back (pypdf) to check pages, text and image filters. */
const fs = require("fs");
const path = require("path");
const root = path.resolve(__dirname, "..");
const { jsPDF } = require(path.join(root, "assets/vendor/jspdf.umd.min.js"));
const PDF = require(path.join(root, "assets/js/journal-pdf.js"));

const jpg = process.argv[2] || "/tmp/shot.jpg";
const out = process.argv[3] || "/tmp/journal-test.pdf";
const dataUrl = fs.existsSync(jpg)
  ? "data:image/jpeg;base64," + fs.readFileSync(jpg).toString("base64")
  : null;
const dims = { w: 1600, h: 900 };

const STEPS = [
  { id: "draw", n: 1, title: "Draw on the high timeframe", tf: "Daily / 4H", rule: "If you cannot name the draw, there is no trade.", met: "yes", note: "Old low swept last week, price under the daily equilibrium - drawn to 1.4820." },
  { id: "sweep", n: 2, title: "The sweep with the trend", tf: "1H", rule: "Sweeps moving with the trend are collection.", met: "yes", note: "Rally swept the Asian high into the 1H supply." },
  { id: "retrace", n: 3, title: "Retracement into the zone", tf: "1H", rule: "The tap alone is not an entry.", met: "unclear", note: "Slow retrace, tapped the upper edge of the 1H supply." },
  { id: "confirm", n: 4, title: "Confirmation away from the zone", tf: "15m", rule: "Two sweeps and two shifts, body closes.", met: "yes", note: "Second sweep of the internal high, shift closed below 1.4928.", checks: [{ label: "Second sweep taken at the zone", on: true }, { label: "Shift is a body close, not a wick", on: true }] },
  { id: "entry", n: 5, title: "The ticket", tf: "15m", rule: "Stop beyond the protected level.", met: "yes", note: "Sell limit 1.4935, stop 1.4966 above the strong high, target 1.4820." },
  { id: "result", n: 6, title: "Result and lesson", tf: "15m", rule: "Log it whether it paid or not.", met: "yes", note: "Booked at 1.4822, about 3.9R." }
];

const rec = {
  title: "EUR/USD - short off the 1H supply",
  date: "2026-12-26", pair: "EUR/USD", dir: "short", model: "sweep", tf: "4H", trend_tf: "1H", entry_tf: "15m",
  session: "London", platform: "TradingView", account: "Forex.com paper",
  bias: "Daily drew down to the unswept old low; 1H supply above was the tap.",
  entry: "1.4935", stop: "1.4966", target: "1.4820", risk: "1", balance: "5000", size: "0.10 lots",
  outcome: "TP hit", result_r: "3.9", mistakes: "Moved the stop once, then left it alone.",
  lesson: "The second sweep is what made the shift tradeable - the first shift was the raid.",
  plan_next: "Wait for the second sweep inside the zone before the limit goes on."
};

const ai = {
  model: "llama-4-scout", grade: "A",
  one_line: "Every beat is present and in order; the only fault is the stop being moved.",
  earned: ["HTF draw named before the direction", "Sweep of the Asian high with the trend", "Shift on the entry rung is a body close", "Stop beyond the strong high"],
  missing: ["Stop moved once while in drawdown", "Partial not taken at the first pool"],
  entry_audit: "Entry at the zone edge, 1:3.6 to the pool - above the 1:2 floor.",
  next_time: "Set the partial at the first pool and do not touch the stop.",
  lesson: "A shift after one sweep is a gamble; after the second it is a ticket."
};

const shots = {};
if (dataUrl) { shots.draw = Object.assign({ dataUrl }, dims); shots.confirm = Object.assign({ dataUrl }, dims); }

const doc = PDF.build({ rec, steps: STEPS, shots, ai, Ctor: jsPDF });
const buf = Buffer.from(doc.output("arraybuffer"));
fs.writeFileSync(out, buf);

console.log("file name      :", PDF.fileName(rec));
console.log("rr             :", PDF.rr(rec), "| risk amount:", PDF.riskPct(rec));
console.log("pages          :", doc.internal.getNumberOfPages());
console.log("bytes          :", buf.length);
console.log("clean em-dash  :", JSON.stringify(PDF.clean("a — b · c ≈ d → e ✓")));
console.log("written to     :", out);
