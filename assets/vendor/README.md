# Vendored libraries

Plain static site, no build step — so anything a page needs is committed here rather than
pulled from a CDN at runtime.

## jspdf.umd.min.js

- **jsPDF 4.2.1** (MIT), built 2026-03-17, from the `jspdf` package on npm
  (`package/dist/jspdf.umd.min.js`, unmodified).
- Used only by the JOURNAL tab on `mastery.html`, through `assets/js/journal-pdf.js`, to
  write the trade PDFs in the browser.
- Loaded **lazily** by `assets/js/journal.js` the first time a PDF is built — it is 420 KB,
  and reading the strategy should not pay for it.
- Export shape: `window.jspdf.jsPDF`.

Replacing it:

    npm pack jspdf
    tar xzf jspdf-<version>.tgz package/dist/jspdf.umd.min.js
    cp package/dist/jspdf.umd.min.js assets/vendor/
    node tools/test_journal.js /tmp/shot.jpg /tmp/journal-test.pdf      # still writes a valid PDF
    NODE_PATH=<where jsdom lives> node tools/test_journal_ui.js         # the tab still works
