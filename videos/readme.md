# videos

Clips that play inside the site's own pages, from this folder, instead of streaming from a
platform. Reference them in `VIDEOS` in `assets/js/site.js` as `videos/<name>.mp4` and the page
builds its own player; a page that does not load `site.js` (the `mastery.html` tabs) carries its
own player markup and reads from the same folder.

H.264 + AAC MP4 is what every browser here will play. Keep a clip to a few minutes and a few
tens of MB — it is served from this repository, so it costs the same bytes as a screenshot wall.

| File | Where it plays |
|---|---|
| `mastery.mp4` | the JOURNAL-era pinned note at the foot of `mastery.html` — **not uploaded yet**, the page says so until it lands |
| `key steps Video by trendforge.fx.mp4` | the key points page |
| `ig_240330.mp4`, `ig_893675.mp4`, `ssss.mp4` | the checklist reel |
| `reels/` | the reels wall, listed in `reels/reels.json` |
