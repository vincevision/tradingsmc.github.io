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

> **Waiting to be committed: `EURUSD CASE STUDY.mp4`, from Google Drive.** The owner's Drive folder
> **CASE STUDY TRADES** holds exactly one file, `EURUSD CASE STUDY.mp4`, and it is meant for the VIDEOS
> tab of `mastery.html`. It is not in this folder yet, so it has no card on the wall — and it must not get
> one before the bytes arrive: the suite refuses a card whose file is absent
> (`every card points at a file that is in the repository`) and refuses a card whose specs were not read
> off that file (`the specs each card states are the file's real ones`, which parses the `mvhd` and `stsd`
> boxes). This note records what Drive's metadata API reported on 31 December 2026 — **not** a reading of the
> container: **56,551,335 bytes · 1920×1080 · 305,445 ms (5 min 05 s) · md5
> `b4a1397893c055512d3d861f725a998b` · modified 2026-12-31T18:48:17Z.** Drive gives no codec and no
> `moov`-placement information, so **H.264 + AAC** and **fast-start** are deliberately unstated here: whoever
> lands the file reads them from the file, with `ffmpeg -i` or by parsing the boxes.
>
> - **It is not `eurusd.mp4` under a second name.** That clip is md5 `9327b2644f70874df01a45df0b013b8f`, 64 s,
>   720×1280; this one is 5 min 05 s, 1920×1080, and no md5 in this folder matches it. Different footage, so it
>   is not the duplicate case above. It does collide on *name*: this file is already documented as "named after
>   a market, not a lesson", and a second EUR/USD file whose name says only what pair it is on will make that
>   worse. If the owner ever says what the five minutes demonstrate, the card should carry that and be pinned
>   beside the rule it teaches; until then it is a fifth `no topic on record` card and, by the wall's own
>   ordering rule, it goes **after** every described one — last.
> - **Its size is outside the rule at the top of this file** ("keep a clip to a few minutes and a few tens of
>   MB"): 53.9 MiB is thirteen times the largest clip here (`step by step.mp4`, 4.1 MB) and would more than
>   double this repository's git history permanently, for a page whose other ten cards cost 1–4 MB each. Ship
>   it as exported, or re-encode first — x264 CRF ~28 + AAC with `-movflags +faststart` at 1080p lands near
>   10–18 MB for five minutes, 1280×720 nearer 6–10 MB, and the wall's box is already `aspect-ratio: 16/9`
>   with `object-fit: contain`, so a landscape clip fits that frame better than the six vertical ones do.
>   Whichever ships, the card states the shipped file's own numbers.
> - **Landing it is one commit, eight changes:** the bytes at `videos/EURUSD CASE STUDY.mp4` (this folder keeps
>   upload names, spaces and all); the new `<article class="vid">` card with specs read from the file; the VIDEOS
>   intro sentence `ten of them` and the `Six belong to a step / four are clips with no description` split; the
>   `mastery.html` list in `VIDEOS` in `assets/js/site.js`, because the wall and that registry are checked against
>   each other in both directions; the `the wall lists ten clips` count in `tools/test_journal_ui.js`; a row in
>   the table above; the cache-buster in every page plus `site.js` and `reels.js`; and `python3
>   tools/build_knowledge.py`, which indexes the page's prose.
