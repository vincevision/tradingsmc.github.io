# Reels library — how to add one

The reels wall (reels.html at the site root) renders itself from
`reels.json` in this folder. Adding a reel never touches any page.

## Hosted reel (preferred — stays on this site)

1. Drop the video file into this folder, e.g. `sweep-teaser.mp4`.
2. Add one object to `reels.json`:

```json
{
  "id": "sweep-teaser",
  "title": "Sweep teaser — the X before the shift",
  "file": "videos/reels/sweep-teaser.mp4",
  "note": "One line on what the reel shows.",
  "credit": "TrendForge.FX · hosted with permission",
  "concepts": [
    ["sweep-model.html#three-steps", "Sweep model · the three steps"]
  ]
}
```

Fields: `id` unique slug · `title` card heading · `file` path from the
site root (URL-encode spaces as %20) · `note` one or two sentences ·
`credit` who made it · `concepts` pairs of [href, label] linking the reel
to the pages that teach its idea · optional `poster` image path ·
optional `year`.

## Embed reel (no file hosted)

Same object but with `"url": "https://www.instagram.com/reel/XXXX/"`
instead of `file`. The page loads the platform's official player for it —
note that visitors' browsers then fetch from the platform.

Supported `url` shapes: Instagram reels/posts, TikTok videos, YouTube
(`youtu.be/ID`, `youtube.com/watch?v=ID`, `/embed/ID`, `/shorts/ID`) and
Google Drive (`drive.google.com/file/d/ID/view`, `open?id=ID`) — all
rendered in a 16:9 player. Any other URL renders as a plain link.

A Drive entry only plays for visitors if that file is shared
**anyone with the link · viewer**; otherwise Drive shows them a sign-in
wall. Sharing is set in Drive (or with the Drive tools), never in this
repo, and turning it off again breaks the embed without touching the site.

Commit the file(s) and the edited `reels.json`; the wall updates itself.
