import { useRef } from "react";
import { SectionPage } from "../components/SectionPage";
import { Icon } from "../components/Icon";
import { useVideo, useWatched } from "../store/video";
import { useCatalog } from "../store/catalog";
import { clock, continueWatching, playablesOf } from "../rooted/videoLogic";
import "./Shows.css";

/** Pick up unfinished videos, and try the player with a file from this device. */
function WatchStrip() {
  const catalog = useCatalog();
  const watched = useWatched();
  const play = useVideo((s) => s.play);
  const playLocal = useVideo((s) => s.playLocalFile);
  const file = useRef<HTMLInputElement>(null);
  const cont = catalog ? continueWatching(catalog, watched) : [];
  return (
    <section className="shows-strip" aria-label="Your videos">
      {cont.length > 0 && (
        <>
          <h2>Continue watching</h2>
          <ul className="shows-strip__list">
            {cont.map(({ show, item, entry, index }) => (
              <li key={item.id}>
                <button onClick={() => play(playablesOf(show), index)}>
                  <strong>{item.title}</strong>
                  <span>{item.sub} · {clock(entry.d - entry.t)} left</span>
                  <i aria-hidden="true"><b style={{ width: `${Math.min(100, (entry.t / Math.max(1, entry.d)) * 100)}%` }} /></i>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="shows-strip__preview">
        <div>
          <strong>Preview your own video</strong>
          <span>See how a video looks in the player. It plays from this device only and is not uploaded.</span>
        </div>
        <input ref={file} type="file" accept="video/*" className="visually-hidden" aria-label="Choose a video file" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) playLocal(f); }} />
        <button className="btn btn--secondary" onClick={() => file.current?.click()}><Icon name="play" size={18} /> Choose a video</button>
      </div>
    </section>
  );
}

export default function Shows() {
  return (
    <>
      <SectionPage sectionId="shows" />
      <WatchStrip />
    </>
  );
}
