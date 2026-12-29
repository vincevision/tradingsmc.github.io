# videos

Clips that play inside the site's own pages, from this folder, instead of streaming from a
platform. Reference them in `VIDEOS` in `assets/js/site.js` as `videos/<name>.mp4` and the page
builds its own player; a page that does not load `site.js` (the `mastery.html` tabs) carries its
own player markup and reads from the same folder.

H.264 + AAC MP4 is what every browser here will play. Keep a clip to a few minutes and a few
tens of MB — it is served from this repository, so it costs the same bytes as a screenshot wall.

| File | Where it plays |
|---|---|
| `mastery.mp4` | the pinned clip note at the foot of `mastery.html` — 65 s, 720×1280, H.264 + AAC, 3.3 MB, fast-start |
| `INTERNAL AND SWING STRUCTURE.mp4` | pinned inside Step 2 of `mastery.html`, under the trend-timeframe rule — 55 s, 720×1280, H.264 + AAC, 3.1 MB, fast-start |
| `top down.mp4` | the pinned ladder note on `mastery.html` — 65 s, 720×1280, H.264 + AAC, 3.4 MB, fast-start *(uploaded as `top down`; the extension was added so the server answers `video/mp4` instead of a download)* |
| `setup tf.mp4` | the setup-timeframe note on `mastery.html` — **currently identical bytes to `mastery.mp4`** (uploaded twice under two names); replace it with the setup footage and nothing else needs changing |
| `Video by flipping markets.mp4` | the VIDEOS tab on `mastery.html`, sixth card — 68 s, 720×1280, H.264 + AAC, 3.6 MB, fast-start. Pinned in the notes below the steps of `mastery.html` (`#clip-flipping`), its rule written in Step 4 and read against its own page, `cases/flipping-sweep-deck.html` *(uploaded as `Video by flipping markets [@download_it_bot 720p] (2).mp4`; the downloader tag, brackets and `(2)` were stripped. Topic: the owner supplied the account's twelve-slide sweep playbook, so the card states that playbook — and states that it came from the slides, not from a viewing of the file)* |
> **One file, one name.** A re-upload arrived as `Video by flipping markets [@download_it_bot 720p] (2).mp4`
> with the identical blob to the clip above, so it was dropped rather than listed twice. If a duplicate is
> kept on purpose — a slot waiting for different footage, like `setup tf.mp4` — the page that uses it says so.
| `trendforge.mp4` | the VIDEOS tab on `mastery.html`, last card — 33 s, 720×1280, H.264 + AAC, 1.0 MB, fast-start *(no topic on record: uploaded without a description, so the card states only the container's facts)* |
| `step by step.mp4` | the VIDEOS tab on `mastery.html`, last card — 62 s, 720×1280, H.264 + AAC, 4.1 MB, fast-start, sha `7063ee58…` *(no topic on record: the filename echoes the strategy card's title but the bytes are unrelated, so the card states container facts only and is not pinned beside a rule)* |
| `eurusd.mp4` | the VIDEOS tab on `mastery.html`, last card — 64 s, 720×1280, H.264 + AAC, 2.8 MB, fast-start, sha `d1871ddb8a` *(named after a market, not a lesson: four EUR/USD pages already exist in this repository and the filename does not say which one this is, so the card states container facts only and is not pinned beside a rule)* |
| `4hr setup.mp4` | the VIDEOS tab on `mastery.html` — 51 s, 720×1280, H.264 + AAC, 3.5 MB, fast-start *(uploaded as `4hr setup .mp4`, with a space before the extension; trimmed)* |
| `key steps Video by trendforge.fx.mp4` | the key points page |
| `ig_240330.mp4`, `ig_893675.mp4`, `ssss.mp4` | the checklist reel |
| `guide.mp4` | the VIDEOS tab on `mastery.html`, last card — 41 s, 720×1280, H.264 + AAC, 3.0 MB, fast-start, sha `fd1f47e5c0` *(no topic on record: the name says **what kind of file** it is rather than what it shows, and it is a genuinely new clip — no hash in this folder matches it, and it is not the key-points clip under a second name: that one carries 1,197 video frames and 338,808 bytes of audio against this one's 1,218 and 259,620. `guide.html` is the only page in the repository with the same word, and nobody has confirmed the clip belongs to it, so the card states container facts only and is not pinned beside a rule)* |
| `audio.mp3` | **nothing yet — and the name is wrong.** 68.7 s, 490,542 bytes, sha `06b1212e3d`: the bytes begin with an `ftyp isom` box and carry a single `mp4a` track (2ch, 44.1 kHz), so this is an **M4A wearing a `.mp3` extension**. A server answers `audio/mpeg` for that name and a browser will not decode those bytes as MP3 — the same trap the `top down` clip nearly fell into, in reverse. Rename it to `audio.m4a` before any page references it. It is not any clip's soundtrack either: its 1,479 AAC frames match no audio track in this folder, so it is a separate recording waiting for a home *(uploaded alongside `guide.mp4`)* |
| `reels/` | the reels wall, listed in `reels/reels.json` |
