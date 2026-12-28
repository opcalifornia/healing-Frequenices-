import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "../components/Icon";
import { Sheet } from "./ui";
import { WHATS_NEW, WHATS_NEW_KEY, WHATS_NEW_VERSION, hasUnseenNews } from "./whatsNew";
import "./MoreTools.css";

/** Home: a small card that points to what's been added lately. It goes away once opened or dismissed. */
export function WhatsNewCard() {
  const navigate = useNavigate();
  const [seen, setSeen] = useState(() => { try { return localStorage.getItem(WHATS_NEW_KEY); } catch { return WHATS_NEW_VERSION; } });
  const [open, setOpen] = useState(false);
  const markSeen = () => { try { localStorage.setItem(WHATS_NEW_KEY, WHATS_NEW_VERSION); } catch { /* private mode */ } setSeen(WHATS_NEW_VERSION); };
  if (!hasUnseenNews(seen) && !open) return null;
  return (
    <>
      {hasUnseenNews(seen) && (
        <div className="wn r-card">
          <button className="wn__main" onClick={() => setOpen(true)}>
            <span className="wn__badge"><Icon name="sparkle" size={16} /> New</span>
            <strong>{WHATS_NEW.length} things added lately</strong>
            <span>{WHATS_NEW.slice(0, 3).map((n) => n.title).join(", ")} and more.</span>
          </button>
          <button className="wn__close" aria-label="Dismiss what's new" onClick={markSeen}><Icon name="close" size={18} /></button>
        </div>
      )}
      <Sheet open={open} onClose={() => { setOpen(false); markSeen(); }} label="What's new">
        <div className="wn__sheet">
          <span className="rooted__eyebrow">What's new</span>
          <h2>Added lately</h2>
          <ul>
            {WHATS_NEW.map((n) => (
              <li key={n.title}>
                <button onClick={() => { setOpen(false); markSeen(); navigate(n.to); const a = n.to.split("#")[1]; if (a) setTimeout(() => document.getElementById(a)?.scrollIntoView({ behavior: "smooth", block: "start" }), 900); }}>
                  <small>{n.area}</small>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="gj__fine">You can find everything any time with Search, or in All tools.</p>
        </div>
      </Sheet>
    </>
  );
}
