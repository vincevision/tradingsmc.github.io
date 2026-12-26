# Trade journals

One PDF per trade, written in the browser by the **JOURNAL** tab on
[`mastery.html`](https://vincevision.github.io/tradingsmc.github.io/mastery.html#journal)
and committed here by the page itself.

Each file is the whole trade: the ticket and the AI review on page one, then one page per
beat of the strategy — the draw on the high timeframe, the sweep with the trend, the
retrace into the zone, the confirmation shift, the ticket, the result — with the snapshot
that proved it at each step.

## Names

`<date>-<market>-<direction>-<timeframes>.pdf`

    2026-12-26-eur-usd-short-1h-15m.pdf
    2026-12-30-xau-usd-long-daily-15m.pdf

Rebuilding a trade with the same name updates that file in place rather than duplicating
it — the page reads the file's `sha` from the GitHub API first.

## How a file gets here

1. Journal the trade in the tab: six snapshots, the numbers, the lesson.
2. Press **Build the PDF**, then **Publish to GitHub**.
3. The page `PUT`s the file to `pdf/…` on the branch set in its Settings, using a
   fine-grained personal access token that lives only in the browser it was pasted into.

Without a token the page hands you the PDF and the exact filename; drop it in here through
GitHub's upload screen and the tab's published list picks it up on the next refresh.

## Reading them

The folder is published with the site, so a journal is also reachable at
`https://vincevision.github.io/tradingsmc.github.io/pdf/<name>.pdf`, and the JOURNAL tab
lists the folder directly from the repository.

Nothing in here is advice, a signal, or a promise about results. It is a record of trades
that were taken, and of the ones that were skipped.
