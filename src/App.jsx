import { useEffect, useRef } from 'react';
import { Routes, Route, useLocation, useNavigate } from 'react-router-dom';
import Home from './pages/Home';
import BlogList from './pages/BlogList';
import BlogPost from './pages/BlogPost';
import { initSite } from './lib/site';

function useSite() {
  const navigate = useNavigate();
  const { pathname, hash } = useLocation();
  const first = useRef(true);

  useEffect(() => initSite(navigate), [navigate]);

  // After a route change: jump to the #section if there is one, else to the top.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const el = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (el) el.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);
}

export default function App() {
  useSite();
  return (
    <div className="pg" id="top">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/blog" element={<BlogList />} />
        <Route path="/blog/:slug" element={<BlogPost />} />
      </Routes>
    </div>
  );
}
