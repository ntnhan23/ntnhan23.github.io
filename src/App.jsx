import { useEffect, useLayoutEffect, useRef } from 'react';
import { Routes, Route, useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import Home from './pages/Home';
import BlogList from './pages/BlogList';
import BlogPost from './pages/BlogPost';
import Learn from './pages/Learn';
import { initSite, pageChanged, savedTop } from './lib/site';
import { pageTitle } from './lib/seo';

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function useSite() {
  const navigate = useNavigate();
  const { pathname, hash, state } = useLocation();
  const kind = useNavigationType();
  const last = useRef(null);

  useEffect(() => initSite(navigate), [navigate]);
  useEffect(() => { document.title = pageTitle(pathname); }, [pathname]);

  // After a route change, before the browser paints: place the scroll, then let the
  // page transition (if one is waiting) take its picture of the new page.
  useBrowserLayoutEffect(() => {
    const prev = last.current;
    const here = pathname + hash;
    if (prev && prev.here === here) return;
    last.current = { pathname, here };
    if (!prev) return; // first paint: the browser already placed the page
    const samePage = prev.pathname === pathname;
    // A post switching to its translation keeps its place (BlogPost restores it).
    const keep = !!(state && state.langSwitch);
    if (keep) return pageChanged(false);
    if (kind === 'POP') { // back / forward: return to where the reader was on that entry
      const top = savedTop();
      window.scrollTo({ top: top == null ? 0 : top, behavior: 'instant' });
    } else {
      const behavior = samePage ? 'smooth' : 'instant';
      const el = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
      if (el) el.scrollIntoView({ behavior });
      else window.scrollTo({ top: 0, behavior });
    }
    pageChanged(!samePage);
  }, [pathname, hash, kind, state]);
}

export default function App() {
  useSite();
  return (
    <div className="pg" id="top">
      <div className="pglow" aria-hidden="true" />
      {/* the glow around each bulb of the string lights, one per colour (pages.css) */}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          {[['lbg0', '#FFD27A'], ['lbg1', '#F0705A'], ['lbg2', '#6FD3C0']].map(([id, c]) => (
            <radialGradient id={id} key={id}>
              <stop offset="0" stopColor={c} stopOpacity="1" />
              <stop offset=".3" stopColor={c} stopOpacity=".55" />
              <stop offset="1" stopColor={c} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
      </svg>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blog" element={<BlogList />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
        <Route path="/learn" element={<Learn />} />
        <Route path="/learn/:subject/:lesson" element={<BlogPost learn />} />
      </Routes>
    </div>
  );
}
