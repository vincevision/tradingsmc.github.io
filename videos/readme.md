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
| `key steps Video by trendforge.fx.mp4` | the key points page — 40 s, 1080×1920, **VP9** video + AAC audio, 1.5 MB, fast-start, md5 `bfa2a26afe…`. **The one clip on the site that is not H.264**: its video sample entry is `vp09`, not `avc1`, and it is VP9 wrapped in an **MP4** (`ftyp isom`) rather than the WebM container Apple's VP9 support was written around. Chrome, Edge and Firefox play it. Apple added VP9 in Safari 14.1 on the Mac and only in iOS 17.4 (March 2024) on iPhone and iPad, so any device older than that shows a black frame, and the MP4 wrapper leaves current Safari the least certain viewer of anything in this folder. Every other file here is `avc1` + `mp4a` with `moov` before `mdat` — the suite now reads both facts out of the boxes instead of trusting this prose. To close the gap: `ffmpeg -i "videos/key steps Video by trendforge.fx.mp4" -c:v libx264 -crf 23 -preset slow -pix_fmt yuv420p -c:a copy -movflags +faststart out.mp4`, and keep `-pix_fmt yuv420p`: omitting it can emit a 4:4:4 profile that no hardware decoder implements while the file still plays on a desktop, which is the worst kind of pass |
| `ig_240330.mp4`, `ig_893675.mp4`, `ssss.mp4` | the checklist reel |
| `guide.mp4` | the VIDEOS tab on `mastery.html`, last card — 41 s, 720×1280, H.264 + AAC, 3.0 MB, fast-start, sha `fd1f47e5c0` *(no topic on record: the name says **what kind of file** it is rather than what it shows, and it is a genuinely new clip — no hash in this folder matches it, and it is not the key-points clip under a second name: that one carries 1,197 video frames and 338,808 bytes of audio against this one's 1,218 and 259,620. `guide.html` is the only page in the repository with the same word, and nobody has confirmed the clip belongs to it, so the card states container facts only and is not pinned beside a rule)* |
| `audio.mp3` | **nothing yet — and the name is wrong.** 68.7 s, 490,542 bytes, sha `06b1212e3d`: the bytes begin with an `ftyp isom` box and carry a single `mp4a` track (2ch, 44.1 kHz), so this is an **M4A wearing a `.mp3` extension**. A server answers `audio/mpeg` for that name and a browser will not decode those bytes as MP3 — the same trap the `top down` clip nearly fell into, in reverse. Rename it to `audio.m4a` before any page references it. It is not any clip's soundtrack either: its 1,479 AAC frames match no audio track in this folder, so it is a separate recording waiting for a home *(uploaded alongside `guide.mp4`)* |
| `reels/` | the reels wall, listed in `reels/reels.json` |

> **`EURUSD CASE STUDY.mp4` lives on Google Drive, not in this folder — and the wall embeds it.**
> The VIDEOS tab of `mastery.html` carries it as its eleventh card and its only non-file card: a Drive `/preview`
> iframe, not a `data-clip`. The bytes are deliberately absent here, because at 53.9 MB it is thirteen times the
> largest clip committed in this folder and a git repository cannot undo that history again. What Drive's metadata
> API reported on 2026-12-31, verbatim:
>
> - File id `1OC2QT4Tcb2h65SraVBPxdw3247XD0iBb`, in the folder `CASE STUDY TRADES` (`1tDfOpHP4FnpQxnHYNisKwxz9g3IRrM8A`).
> - 56,551,335 bytes (53.9 MiB), md5 `b4a1397893c055512d3d861f725a998b`, `video/mp4`, created 2026-12-31T18:51:32Z,
>   modified 2026-12-31T19:18:36Z, owner Kleiber / vincentomondi449@gmail.com.
> - `durationMillis` 305445 → **5:05**; reported `resolution` **1920×1080**.
> - **`H.264`, `AAC` and `fast-start` appear nowhere about this file — not in the table above and not on the card.**
>   Drive reports a MIME type, never a sample entry or a `moov` position, and no row here may imply a byte this
>   folder has never held. Reading those three off the file is step 1 of the list below.
> - **Sharing was changed on 2026-12-25** from private (`shared: false`) to **`anyone with the link`, role `reader`,
>   file-discovery off** — the minimum that lets a visitor's iframe render with no Google sign-in. That is a real
>   change in who can read the file: close the link in Drive and the card's frame goes blank for everyone but the
>   owner, which is exactly why the card states its sharing mode and links out to Drive beside the frame.
> - Not a copy of anything committed here: `eurusd.mp4` shares only the currency pair — 64 s against 305 s, 2.8 MB
>   against 53.9 MB, and a different md5.
>
> **To make it an ordinary card instead of an embed** — the file's own rule is "a few minutes and a few tens of MB":
>
> 1. Download it and read the container: `ffprobe -v error -show_entries format=duration -show_entries
>    stream=codec_name,width,height -of default=nw=1 IN.mp4`, and confirm `moov` precedes `mdat`.
> 2. Re-encode to fit the folder rather than to be maximally faithful — a screen recording of candles survives
>    `ffmpeg -i IN.mp4 -c:v libx264 -crf 28 -vf scale=1280:720 -c:a aac -movflags +faststart OUT.mp4`, roughly
>    10–18 MB; the raw 1080p file at ~54 MB does not belong in a repository of text.
> 3. Give the file a clean name — this folder keeps upload names with spaces, but no brackets, no `@`, no ` (2)`,
>    and no space before the extension (that is what `4hr setup .mp4` and `Video by flipping markets [@download_it_bot
>    720p] (2).mp4` were, and the suite now refuses both), then keep ten places in step: the bytes in this folder; a row
>    in the table above; the card (drop the `<iframe>`, add `data-clip`, `data-clip-preload="none"`,
>    `data-clip-title`, the `.clip-len` paragraph, and only once they are true the `H.264 + AAC · fast-start`
>    claims); the counts in the VIDEOS intro (`eleven of them`, `Ten of the eleven are files`, `The eleventh is the
>    exception`); `"mastery.html"` in `VIDEOS` in `assets/js/site.js`, because the wall and that registry are checked
>    against each other in both directions; `tools/test_journal_ui.js` (`eleven clips, ten files and one embed`, the
>    intro's number list, the `Drive` id constant, and this folder's count of uncommitted names); the cache-buster in
>    every page plus `site.js` and `reels.js`; `python3 tools/build_knowledge.py`; and the suite itself,
>    `node tools/test_journal_ui.js`.
>
> Until every one of those is done the card stays an embed, and `tools/test_journal_ui.js` is what keeps it honest
> about being one: it refuses an embed whose URL is not a Drive `/preview`, whose `.vid-m` does not name the host,
> whose `.vid-m` asserts a codec nobody read, or which carries no direct link out for a visitor whose frame is blank.
> There is no `videos/EURUSD CASE STUDY.mp4`, so that row in the table above still does not exist either.
