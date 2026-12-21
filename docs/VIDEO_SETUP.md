# Adding real video to Shows

The player is built. A show or episode becomes playable the moment it has a video address. Until then it shows "Coming soon".

## Try it now, with no hosting
Open **Shows**, scroll to **Preview your own video**, and choose a video file from your device. It plays in the real player from your device only. Nothing is uploaded.

## What the player does
- Plays MP4 or WebM in every modern browser. HLS (`.m3u8`) plays in Safari and on iPhone; other browsers need MP4 for now.
- Remembers where each profile stopped and resumes there. Shows a progress bar on each episode and a **Continue watching** row on Shows.
- **Play** on a show starts the episode in progress, or the first one not finished.
- When an episode ends, a "Next" card counts down 8 seconds, with **Play now** and **Cancel**.
- **Skip intro** when you give the intro's end time.
- Captions (WebVTT files), playback speed, picture in picture, AirPlay on Apple devices, full screen.
- Stops the audio player when a video starts, so only one thing plays.

## Make an episode playable
Each episode in `frontend/src/data/catalog.json` (and the backend seed in `backend/app/seed/`) can carry a `media` block:

```json
{
  "id": "sound-foundations-s1e1",
  "number": 1,
  "name": "What Is a Frequency?",
  "description": "…",
  "durationMin": 30,
  "media": {
    "video": "https://your-host.example/sound-foundations/s1e1.mp4",
    "poster": "https://your-host.example/sound-foundations/s1e1.jpg",
    "introEnd": 12,
    "captions": [{ "src": "https://your-host.example/sound-foundations/s1e1.en.vtt", "label": "English", "lang": "en" }]
  }
}
```

A title with no episodes (a film or a talk) can carry the same `media` block at the top level. Remove `"comingSoon": true` from the show when its first episode is ready.

## Hosting (your decision)
Use a managed video host rather than building one. List prices seen in December 2026, to verify before buying:
- **Bunny Stream:** storage from $0.01/GB, delivery from $0.005/GB, encoding free.
- **Mux:** storage $0.003 per minute per month, delivery $0.001 per minute after 100,000 free minutes a month.
- **Cloudflare Stream:** $5 per 1,000 minutes stored, $1 per 1,000 minutes delivered.

The host must send CORS headers (`Access-Control-Allow-Origin`) so captions load, and should give you an MP4 address (or HLS plus an MP4 fallback).

## Not built yet
- Uploading from inside the app, with review before publishing (needs the backend deployed and a host chosen).
- Offline downloads and Chromecast.
- HLS in Chrome and Firefox (needs a small extra library).
- Creator pages, follows and new-episode notifications.
- Per-title play counts for creators.

## Rules for uploaded content (before opening to creators)
- Invite-only creators and a human check before anything is published.
- No "treats" or "cures" claims; every video carries the "not medical advice" line.
- Creators confirm they own the footage and the music.
- Apple requires reporting, blocking and filtering for user-uploaded content, and in-app purchase for paid digital content.
