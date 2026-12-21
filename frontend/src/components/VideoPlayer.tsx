import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { useVideo, useWatched } from "../store/video";
import { usePlayer } from "../store/player";
import { resumeAt } from "../rooted/videoLogic";
import "./VideoPlayer.css";

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];
const NEXT_SECS = 8;
type AirPlayVideo = HTMLVideoElement & { webkitShowPlaybackTargetPicker?: () => void };

/**
 * Full-screen video player for shows and episodes. Uses the browser's own controls (captions, full screen, scrubbing),
 * and adds resume, skip intro, playback speed, picture in picture, AirPlay and a cancellable "next episode" countdown.
 */
export function VideoPlayer() {
  const { open, list, index } = useVideo();
  const close = useVideo((s) => s.close);
  const next = useVideo((s) => s.next);
  const save = useVideo((s) => s.save);
  const watched = useWatched();
  const item = open ? list[index] : undefined;
  const video = useRef<AirPlayVideo>(null);
  const lastSave = useRef(0);
  const [now, setNow] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [count, setCount] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [canAirPlay, setCanAirPlay] = useState(false);
  const hasNext = index + 1 < list.length;

  // Only one thing plays at a time: stop the audio player when a video opens.
  useEffect(() => { if (open) usePlayer.getState().stop(); }, [open]);

  useEffect(() => { setCount(null); setError(false); setNow(0); }, [item?.id]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.documentElement.style.overflow = ""; };
  }, [open, close]);

  // Next-episode countdown.
  useEffect(() => {
    if (count === null) return;
    if (count <= 0) { next(); return; }
    const t = window.setTimeout(() => setCount((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [count, next]);

  useEffect(() => {
    if (!item || !("mediaSession" in navigator) || typeof MediaMetadata === "undefined") return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: item.title, artist: item.sub, album: "Rooted" });
  }, [item]);

  if (!item) return null;
  const remember = !item.local;
  const persist = (force = false) => {
    const v = video.current;
    if (!v || !remember || !v.duration) return;
    if (!force && Math.abs(v.currentTime - lastSave.current) < 5) return;
    lastSave.current = v.currentTime;
    save(item.id, v.currentTime, v.duration);
  };
  const shut = () => { persist(true); close(); };
  const intro = item.media.introEnd ?? 0;

  return createPortal(
    <div className="vp" role="dialog" aria-modal="true" aria-label={`Video: ${item.title}`}>
      <header className="vp__top">
        <button className="icon-btn" onClick={shut} aria-label="Close video"><Icon name="close" /></button>
        <div className="vp__title"><strong>{item.title}</strong><span>{item.sub}</span></div>
        <div className="vp__tools">
          <label className="vp__speed">Speed
            <select value={speed} onChange={(e) => { const s = Number(e.target.value); setSpeed(s); if (video.current) video.current.playbackRate = s; }}>
              {SPEEDS.map((s) => <option key={s} value={s}>{s}x</option>)}
            </select>
          </label>
          {document.pictureInPictureEnabled && <button className="vp__btn" onClick={() => void video.current?.requestPictureInPicture().catch(() => undefined)}>Picture in picture</button>}
          {canAirPlay && <button className="vp__btn" onClick={() => video.current?.webkitShowPlaybackTargetPicker?.()}>AirPlay</button>}
        </div>
      </header>
      <div className="vp__stage">
        <video
          key={item.id}
          ref={video}
          className="vp__video"
          src={item.media.video}
          poster={item.media.poster}
          controls
          autoPlay
          playsInline
          crossOrigin={item.local ? undefined : "anonymous"}
          onLoadedMetadata={(e) => {
            const v = e.currentTarget as AirPlayVideo;
            v.playbackRate = speed;
            const at = remember ? resumeAt(watched[item.id]) : 0;
            if (at > 0 && at < v.duration) v.currentTime = at;
            setCanAirPlay(typeof v.webkitShowPlaybackTargetPicker === "function");
          }}
          onTimeUpdate={(e) => { setNow(e.currentTarget.currentTime); persist(); }}
          onPause={() => persist(true)}
          onEnded={() => { persist(true); if (hasNext) setCount(NEXT_SECS); }}
          onPlay={() => setCount(null)}
          onError={() => setError(true)}
        >
          {(item.media.captions ?? []).map((c, i) => <track key={c.src} kind="captions" src={c.src} srcLang={c.lang} label={c.label} default={i === 0} />)}
        </video>
        {intro > 0 && now > 1 && now < intro && (
          <button className="vp__skip" onClick={() => { if (video.current) video.current.currentTime = intro; }}>Skip intro</button>
        )}
        {count !== null && hasNext && (
          <div className="vp__next" role="status">
            <span>Next: <strong>{list[index + 1].title}</strong> in {count}</span>
            <div><button className="btn btn--primary btn--small" onClick={next}>Play now</button><button className="btn btn--secondary btn--small" onClick={() => setCount(null)}>Cancel</button></div>
          </div>
        )}
        {error && (
          <div className="vp__error" role="alert">
            <p>This video couldn't be played. Check your connection and try again. Some browsers can't play every video format.</p>
            <button className="btn btn--secondary" onClick={shut}>Close</button>
          </div>
        )}
      </div>
      {list.length > 1 && <p className="vp__pos">{index + 1} of {list.length}{hasNext ? ` · Up next: ${list[index + 1].title}` : ""}</p>}
    </div>,
    document.body,
  );
}
