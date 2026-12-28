# VinceVision SMC

## Access the site

**Live site: <https://vincevision.github.io/tradingsmc.github.io/>**

GitHub Pages publishes the `main` branch of this repository at that address. It is plain static HTML —
no build step, no custom domain, nothing to install or authorise. Read the repository here on GitHub,
or open the link above and use it.

Straight to the pages people come for:

- **MASTERY** — the strategy step by step, with the JOURNAL and VIDEOS tabs:
  <https://vincevision.github.io/tradingsmc.github.io/mastery.html>
- **The study path** — every page in the order to study them, one step per sitting:
  <https://vincevision.github.io/tradingsmc.github.io/guide.html>
- **The case library** — one page per trade, grouped by pair:
  <https://vincevision.github.io/tradingsmc.github.io/#cases>
- **The live checklist** — tick it before placing an order:
  <https://vincevision.github.io/tradingsmc.github.io/checklist.html>
- **The results wall** — every journaled case at the moment it paid, losses kept on purpose included:
  <https://vincevision.github.io/tradingsmc.github.io/results.html>

SMC trade case studies: why each trade was taken, where the stop and target go, and a repeatable checklist.

- `index.html` — home page and case-study menu
- `guide.html` — "Start here": the study path through every page in order. The same order is in `STUDY_PATH` in `assets/js/site.js`, which adds the next/previous bar to each page. When a page is added, add it to both.
- `notes.html` — the routine as thirteen short notes (first item in the Strategy menu)
- `strategy.html` — the strategy step by step, from direction to journal, with inline SVG diagrams (top-level menu item)
- `sweep-model.html` — the sweep model step by step (second item in the Strategy menu)
- `key-points.html` — the whole method distilled on one page: sequence, origin-and-target rule, skips, timeframe pairs, the 50/75 doors, risk (top-level menu item)
- `assets/docs/trading-model-setup.pdf` — the owner’s “TRADING MODEL setup” Google Doc exported as PDF: trade checkup list, the backtesting origin rule, USDJPY examples (linked from the Strategy menu and strategy.html#routine)
- `checklist.html` + `assets/js/checklist.js` — live interactive checklist with an optional AI screenshot check per step (top-level menu item; progress is kept in the browser)
- `mastery.html` — the owner's strategy page: the five steps, the pinned notes, the two reference boards, and the **JOURNAL** tab (`mastery.html#journal`)
- `pdf/` — the trade journals, one PDF per trade, written and committed by the JOURNAL tab (see below)
- `assets/vendor/jspdf.umd.min.js` — jsPDF 4.2.1 (MIT), vendored, loaded only when a PDF is built
- `playbook.html` — the combined daily routine, order rules, risk rules and glossary
- `entry-models.html` — aggressive vs confirmation entry models
- `inducement.html` — inducement (liquidity trap) concept page
- `structure-entries.html` — market structure (strong/weak points) and four entry models concept page
- `scaling-reentry.html` — scaling into trades and re-entering after a stop (concept page, inline SVG)
- `failed-trade.html` — a losing long explained: lower-timeframe signal against the higher-timeframe trend (concept page)
- `internal-external.html` — internal and external structure, liquidity and sweeps concept page (diagrams are inline SVG)
- `supply-demand.html` — imbalance, supply and demand concept page (diagrams are inline SVG)
- `top-down.html` — top-down analysis (4H, 1H, 30m, 5m) concept page
- `full-sequence.html` — the five-part sequence (structure, sweep, MSS, IMB, OB) concept page
- `bos-quality.html` — good vs bad break of structure (protected and unprotected lows) concept page
- `liquidity.html` — types of liquidity (swings, equal highs/lows, trendlines, ranges, sessions) concept page
- `cases/` — one page per case study
- `assets/img/<slug>/` — screenshots for each case
- `assets/js/site.js` — header, menu and home-page list (driven by the `CASES` array)

## Preloader

Every page starts with a `<div class="preloader">` block straight after `<body>`. New pages copied from an existing one get it automatically. Its look is in `assets/css/style.css` and its timing in `assets/js/site.js`.

## Adding a video to a page

Open `assets/js/site.js`, find `VIDEOS` near the top and paste the video link between the quotes for that page. YouTube, Vimeo and Google Drive links work as copied, and Instagram reel and post links (`instagram.com/reel/…`) work too; a reel is embedded with Instagram's own embed script and plays inside the page where Instagram allows it, with a link under it that opens it on Instagram. Files dropped in the `videos/` folder can be referenced as `videos/name.mp4` and play in the page's own player. The video appears under the page heading. Then raise the `?v=` number on the pages so browsers load the new script.

## Adding a case study

1. Put the screenshots in `assets/img/<slug>/`.
2. Copy `cases/usdjpy-confirmation-entry.html` to `cases/<slug>.html` and edit the content.
3. Add an entry to `CASES` in `assets/js/site.js`. The nav menu (grouped by pair) and the home page update automatically.
4. Add the same card to the static list inside `#case-list` in `index.html` (fallback for when the script is cached or blocked).
5. Bump the `?v=` number on the `site.js` and `style.css` links in every page so browsers fetch the new files.

Plain static HTML, no build step. Preview locally with `python3 -m http.server`.

The root-level `<slug>.html` files are redirects to `cases/<slug>.html`, so the short address works too. Add one for each new case.

## Adding pictures (the PICTURES tab)

`mastery.html#pictures` is a wall of every file under `assets/img/` — one card each, with the picture's
real pixel size, its weight, the pages that embed it, and the caption those pages already carry.

There is no list to keep in sync. `tools/index_images.js` reads the folder and rewrites
`assets/js/pictures.js`, and the tab renders that file. Run it after adding or renaming images:

    node tools/index_images.js

The folder filter ends with **Nothing embeds it**, which lists pictures no page uses — usually a folder
added and never wired in. A picture that shows up there is either put into a page or removed.

Two conventions the generator leans on, both already how the site works:

- one folder per case or rule, named for it, with its files numbered in reading order (`01-…`);
- a `<figure>` writes its lesson in `<figcaption>` — that text becomes the card's caption. A picture
  with no caption on any page shows no caption here either; the wall does not invent one.

The wall is split into **subsections**, and the headings are not a list anyone maintains. They are the
site's own filing: `tools/index_images.js` reads the header navigation in `assets/js/site.js` (its
dropdown labels, plus Home, Mastery, the case registry, and the two leftovers — pictures no page embeds,
and site chrome such as favicons) and files every picture under the heading its page sits in. A picture
inside a case study is filed under **Case studies**; a picture inside `structure-entries.html` is filed
under **Concepts**, which is where the entry models live. Move a page in the nav and it moves in the wall.

So a picture is placed once but reachable from anywhere it belongs: chips above the wall count
*membership* rather than primary filing, picking a chip overrides the primary, and a card filed under two
headings says `also under …` instead of pretending it has one home. Inside a subsection, folders are named
from the case registry (`GBP/AUD · Trade Breakdown`) rather than by their slug. Nothing here is invented: a
folder the registry does not know is printed as its folder name.

`tools/test_journal_ui.js` compares the wall against the folder, so forgetting to re-index fails the
suite rather than quietly hiding a picture. It also checks every card's box against the file's true
ratio: a lightbox box sized by a ratio its image does not have crops the picture and says nothing.

## Site search

`search.html` searches the whole site, and the shared header carries the box on every page (`/` focuses it).

It reads the index the chatbot already answers from — `assets/chat/knowledge.json` — rather than keeping a
second one that can drift. That file is generated from the pages by:

    python3 tools/build_knowledge.py

One entry per `<section>`: page title, section heading, section text. Ranking is heading above page title
above body, terms are AND-ed, and a term that matches nowhere as a whole word is retried as a fragment. The
link carries the section's anchor, so a result lands on the part of the page that says it. It runs entirely
in the browser: a query never becomes a log line anywhere.

Two rules follow from that design, both guarded by the suite:

- **A section you can link to must be a section you can search.** `tools/build_knowledge.py` drops a chunk
  with almost no text, so a section whose words only exist after a script runs — the reels wall, the results
  wall — is invisible to search, to a crawler and to a screen reader alike. Give such a section a heading and
  a sentence of static prose, as `reels.html#wall` and `results.html#wall` now do.
- **A result must be readable in one line.** A heading falls back to the page's `h1`, then its first `h3`/`h4`,
  then a step slug spelled out (`#s3` becomes `Step 3`), then the section's first `<figcaption>`. A result
  titled `s1` tells the reader nothing, and the suite fails on one.

With JavaScript off the box only changes the address, and the page says so rather than showing an empty
column: it names the home page, the PICTURES tab, and the index file itself, which is plain JSON you can
open and search with the browser's find.

## Light and dark

Both themes ship. `<html data-theme="light|dark">` picks one, and `assets/css/style.css` holds both as
values of the same custom properties — so no rule ever asks which theme it is in, it asks for `--card`
or `--demand-bg` and gets the colour that suits the current one.

What to keep true when editing:

- **The theme is applied before first paint.** `assets/js/gate.js` loads in `<head>` ahead of the
  stylesheet on every page, and its first block writes `data-theme` from `localStorage` (`vvsmc-theme`)
  or, with no choice saved yet, from the device's `prefers-color-scheme`. A visitor who chose dark never
  sees the page flash paper-white on the way. Blocked storage costs them their saved choice, nothing more.
- **The switch** is injected into the shared header by `assets/js/site.js`: a `.theme-toggle` button
  carrying `aria-pressed`, labelled with the theme it would move you to.
- **No colour literals outside `:root`.** Every hex in the stylesheet resolves through a token, and an
  alpha of a token colour is written `rgb(var(--shadow-rgb) / .15)`. Writing a literal colour is the one
  easy way to break theming, so `tools/test_journal_ui.js` fails the build when one appears.
  (`:root` also holds `--chat-k`, which is a string, not a colour — never sweep it with the palette.)
- **The diagrams theme themselves without being edited.** Case pages draw inline SVG with presentation
  attributes (`fill="#1f1d1b"`), and a CSS rule outranks an attribute, so the mapping block at the end of
  `style.css` re-points every colour the pages paint at a token. Each mapping resolves in light mode to
  exactly the hex it replaces — the current drawings are unchanged — and follows the theme in dark. Paint
  a diagram with a colour that is not in the mapping and the test says so; add its line.
- **The dark palette is measured, not eyeballed.** The suite computes WCAG contrast for the site's real
  foreground/background pairings in both themes and fails any pairing readable in light but not in dark.
- **Dark values live twice, deliberately**: once as `html[data-theme="dark"]` for the remembered choice,
  once inside `prefers-color-scheme` for scripting that never ran. The test asserts the two stay identical.
- **`mastery.html` keeps its own palette.** It is a dark app with its own inline tokens and does not load
  `style.css`, so the global theme never reaches it. A journal PDF prints light for the same reason:
  `assets/js/journal-pdf.js` writes raw RGB, because paper wants ink whichever theme asked for it.

## Trade journal (the JOURNAL tab)

`mastery.html` carries a third tab, **JOURNAL** (`mastery.html#journal`), that turns a trade into a
PDF and puts that PDF in this repository. Files: `assets/js/journal.js` (the tab) and
`assets/js/journal-pdf.js` (the page layout, a UMD module so Node can test it).

- **Six beats, in the order of the strategy** — the draw on the high timeframe, the sweep with the
  trend, the retrace into the zone, the confirmation shift, the ticket, the result. Each one asks for
  a snapshot (click, drag, or screenshot and press Ctrl+V), a met / unclear / not-met chip, and a
  line in the trader's own words. The ticket fields work out the ratio and flag it against the 1:2
  floor.
- **Storage** — IndexedDB (`smc-journal`), on the device only. Snapshots are re-encoded to JPEG at
  capture (max 1600 px, q 0.82): a TradingView PNG costs about 3 MB inside a PDF, the same board as
  JPEG costs a fraction of that. Settings carries a JSON export for backing the whole journal up.
- **The PDF** — built in the browser by the vendored jsPDF, which is loaded only when a PDF is
  actually built. Page one is the ticket, the beats and the review; then one page per snapshot.
  Name: `<date>-<market>-<direction>-<timeframes>.pdf`.
- **The review** — the same Groq account the site assistant uses and the same split key: the tab
  reads the four parts from the files they already live in (only the first bytes of
  `knowledge.json`, from a stream it cancels) instead of carrying a key of its own. A proxy works
  too — set `window.SMC_JOURNAL = { endpoint: "<proxy URL>" }` — or a key of your own in
  `localStorage["smc-j-key"]`. Snapshots go to the model to be read and nowhere else.
- **Publishing to GitHub** — paste a fine-grained personal access token (one repository,
  Contents: read & write, with an expiry) into the tab's Settings. It stays in that browser's
  `localStorage` and is sent only to `api.github.com`; the tab then `PUT`s the PDF to
  `pdf/<name>.pdf` and reads the folder back for its published list. **A token in a browser is a
  real trade-off** — anyone with that device, or a cross-site script on that origin, can use it.
  Without a token nothing breaks: the tab hands over the file and the upload screen.
- **`pdf/`** — where the journals land. `pdf/README.md` covers the naming and the flow.

Tests, Node only and not part of the site:

```
node tools/test_journal.js /tmp/shot.jpg /tmp/journal.pdf   # the PDF itself
npm install --no-save jsdom fake-indexeddb
NODE_PATH=./node_modules node tools/test_journal_ui.js      # the tab end to end, 50 checks
```


