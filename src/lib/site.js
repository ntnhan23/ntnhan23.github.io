import { isNotebook } from '../learn/notebooks';
// Small behaviours shared by every page: theme switch, clickable windows in the
// street scene, cursor glow, tilt on the medal cards, client-side links with
// page-to-page transitions, and blocks that rise into place while scrolling.

const KEY = 'theme';

const isDay = () => document.documentElement.classList.contains('t-day');

function setTheme(day) {
  const root = document.documentElement.classList;
  root.toggle('t-day', day);
  root.toggle('t-night', !day);
  try { localStorage.setItem(KEY, day ? 'day' : 'night'); } catch { /* private mode */ }
}

// The scale the page is drawn at (pages.css shrinks it to 90% on laptop screens). Pointer
// positions and getBoundingClientRect are in window pixels; a length written into a
// style is in page pixels, so divide by this on the way in.
let zoomed = 0;
export function pageZoom() {
  if (!zoomed) zoomed = parseFloat(getComputedStyle(document.body).zoom) || 1;
  return zoomed;
}
if (typeof window !== 'undefined') window.addEventListener('resize', () => { zoomed = 0; }, { passive: true });

// The new theme spreads out from the button as a growing circle.
export function flipTheme(button) {
  const swap = () => setTheme(!isDay());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) return swap();
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const at = `${((x / innerWidth) * 100).toFixed(2)}% ${((y / innerHeight) * 100).toFixed(2)}%`;
  const transition = document.startViewTransition(swap);
  transition.ready.then(() => document.documentElement.animate(
    // The centre goes in as a share of the window, which holds at any page scale.
    { clipPath: [`circle(0px at ${at})`, `circle(${(far * 1.12).toFixed(0)}px at ${at})`] },
    { duration: 900, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
}

// A click on a window (class w = dark, l = lit) switches its light. Reflections
// and lamp cones that belong to it carry the class g<number> matching its k<number>.
function toggleWindow(e, svg) {
  const isWindow = (n) => n && n.classList && (n.classList.contains('w') || n.classList.contains('l'));
  let t = e.target;
  if (!isWindow(t)) t = (document.elementsFromPoint(e.clientX, e.clientY) || []).find((n) => isWindow(n) && svg.contains(n));
  if (!t) return;
  let on = t.classList.contains('l');
  const flicker = t.getAnimations ? t.getAnimations().find((a) => a.animationName === 'fk') : null;
  if (flicker && flicker.effect) {
    const p = flicker.effect.getComputedTiming().progress;
    if (p != null) on = p >= 0.4 && p < 0.8;
  }
  ['fk1', 'fk2', 'fk3'].forEach((c) => t.classList.remove(c));
  on = !on;
  t.classList.toggle('l', on);
  t.classList.toggle('w', !on);
  const k = [...t.classList].find((c) => /^k[0-9]+$/.test(c));
  if (k) svg.querySelectorAll('.g' + k.slice(1)).forEach((n) => n.classList.toggle('off', !on));
}

function tilt(e, el) {
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width;
  const y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--ry', ((x - 0.5) * 14).toFixed(2) + 'deg');
  el.style.setProperty('--rx', ((0.5 - y) * 12).toFixed(2) + 'deg');
  el.style.setProperty('--sx', (x * 100).toFixed(1) + '%');
  el.style.setProperty('--sy', (y * 100).toFixed(1) + '%');
}

// Social icons: a single gold highlight glides from icon to icon instead of each one
// lighting up on its own, and the icons near the cursor swell a little, like a dock.
function moveHighlight(pill, icon) {
  const entering = pill.style.getPropertyValue('--ho') !== '1';
  pill.classList.add('live');
  if (entering) pill.classList.add('snap'); // first contact: appear in place, do not slide in from the corner
  pill.style.setProperty('--hx', icon.offsetLeft + 'px');
  pill.style.setProperty('--hy', icon.offsetTop + 'px');
  if (entering) { void pill.offsetWidth; pill.classList.remove('snap'); }
  pill.style.setProperty('--ho', '1');
}

function swell(pill, e) {
  const vertical = !!pill.closest('.rail');
  pill.querySelectorAll('.ri').forEach((icon) => {
    const r = icon.getBoundingClientRect();
    const d = vertical ? e.clientY - (r.top + r.height / 2) : e.clientX - (r.left + r.width / 2);
    icon.style.setProperty('--k', Math.max(0, 1 - Math.abs(d) / 96).toFixed(3));
  });
}

function restPill(pill) {
  pill.style.setProperty('--ho', '0');
  pill.querySelectorAll('.ri').forEach((icon) => icon.style.setProperty('--k', '0'));
}

// ── Page-to-page transitions ────────────────────────────────────────────────
// A click on an internal link freezes the current page, lets the router draw the next
// one, then the browser animates between the two pictures (View Transitions API).
// The navigation bar stays put, and a post title flies between the list and the post.
let routeDone = null; // set while a transition waits for the router to finish drawing
let titleMorph = false;
let trip = 0;

export const titleIsMorphing = () => titleMorph;

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const depthOf = (path) => path.split('/').filter(Boolean).length;
const samePath = (a, b) => a.replace(/\/+$/, '') === b.replace(/\/+$/, '');
const onScreen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

// Scroll places by history entry. The page keeps them itself (scrollRestoration manual), so that
// back and forward can animate: the browser would otherwise jump the old page before its picture is taken.
const SKEY = 'scrollAt';
const keyNow = () => (history.state && history.state.key) || 'default';
let curKey = 'default'; // set in initSite (not at import: the pages are also drawn on the server)
let lastPath = '/';
function remember() {
  try { const m = JSON.parse(sessionStorage.getItem(SKEY) || '{}'); m[curKey] = Math.round(scrollY); sessionStorage.setItem(SKEY, JSON.stringify(m)); } catch { /* private mode */ }
}
export function savedTop() {
  try { const v = JSON.parse(sessionStorage.getItem(SKEY) || '{}')[keyNow()]; return typeof v === 'number' ? v : null; } catch { return null; }
}

function travel(navigate, url, link) {
  const to = url.pathname + url.hash;
  remember();
  if (!document.startViewTransition || calm()) return navigate(to);
  move(() => navigate(to), url.pathname, location.pathname, link);
}

// Browser back / forward inside the site: hold the router's popstate, take the picture of the
// old page, then hand the same event to the router inside the transition.
let replaying = false;
function onPop(e) {
  if (replaying) return;
  const from = lastPath;
  remember(); // the entry being left (curKey still names it)
  if (!document.startViewTransition || calm() || routeDone || samePath(location.pathname, from)) return;
  e.stopImmediatePropagation();
  const state = e.state;
  move(() => { replaying = true; try { dispatchEvent(new PopStateEvent('popstate', { state })); } finally { replaying = false; } }, location.pathname, from, null);
}

// Registered when this file loads, before the router adds its own popstate listener: the browser
// calls window listeners in the order they were added, and the router re-renders at once.
if (typeof window !== 'undefined') addEventListener('popstate', onPop);

function move(go, toPath, from, link) {
  const root = document.documentElement.classList;
  const mine = ++trip;
  const named = [];
  const name = (el) => { if (el) { el.style.viewTransitionName = 'post-title'; named.push(el); } };
  const unname = () => { while (named.length) named.pop().style.viewTransitionName = ''; };

  // Which title travels: the one on the clicked card, or the post's own on the way back to the list.
  const card = link && link.closest('.postrow, .postcard');
  const backToList = /^\/blog\/[^/]+\/?$/.test(from) && samePath(toPath, '/blog');
  if (card) name(card.querySelector('h2, h3'));
  else if (backToList) { const h1 = document.querySelector('.art h1'); if (h1 && onScreen(h1)) name(h1); }
  titleMorph = named.length > 0;

  root.add('vt-nav');
  root.toggle('vt-back', depthOf(toPath) < depthOf(from));

  const transition = document.startViewTransition(() => new Promise((resolve) => {
    const arrived = () => {
      clearTimeout(timer);
      if (routeDone === arrived) routeDone = null;
      const morph = named.length > 0;
      unname();
      if (morph) {
        const slug = from.split('/').filter(Boolean).pop();
        const target = card
          ? document.querySelector('.art h1')
          : [...document.querySelectorAll('a.postrow')].find((a) => a.getAttribute('href').replace(/\/+$/, '').endsWith('/' + slug));
        const title = target && (card ? target : target.querySelector('h2'));
        if (title && onScreen(title)) name(title);
      }
      resolve();
    };
    const timer = setTimeout(arrived, 1500); // never leave the page frozen
    routeDone = arrived;
    go();
  }));

  transition.finished.catch(() => {}).then(() => {
    unname();
    if (mine !== trip) return; // a newer click took over
    titleMorph = false;
    root.remove('vt-nav', 'vt-back');
  });
}

// Called by the app once the router has drawn the new page (and placed the scroll).
export function pageChanged(newPage) {
  curKey = keyNow();
  lastPath = location.pathname;
  const inTransition = !!routeDone;
  if (routeDone) routeDone();
  if (newPage && !inTransition && !calm()) {
    // Browser back / forward, or a browser without view transitions: a plain fade-up.
    const pg = document.querySelector('.pg');
    if (pg) {
      pg.classList.remove('pg-enter');
      void pg.offsetWidth;
      pg.classList.add('pg-enter');
      setTimeout(() => pg.classList.remove('pg-enter'), 700);
    }
  }
  scanPage();
}

// ── While scrolling ─────────────────────────────────────────────────────────
// Blocks below the fold wait hidden and rise into place the first time they are
// scrolled to, a few at a time. Done with IntersectionObserver so it works in every browser.
const REVEAL = '.rv, .jr, .tb, .stl, .md .fig';
let watcher = null;
let scenes = null;
const shown = new Set(); // scenes on screen right now
let held = false;       // their animations are standing still while the page flies past
let bar = null;
let room = 0;      // how far the page can scroll; measured when the page changes size, not on every frame
let speed = 0;     // px per second, smoothed: a hard flick of the wheel shows blocks at once
let lastY = 0;
let lastT = 0;

function countUp(el) {
  const to = parseInt(el.textContent, 10);
  if (!Number.isFinite(to) || el.dataset.counting) return;
  el.dataset.counting = '1';
  el.dataset.to = String(to);
  const t0 = performance.now();
  const step = (now) => {
    const k = Math.min(1, (now - t0) / 1300);
    const goal = Number(el.dataset.to); // a live rating may arrive while counting
    el.textContent = String(Math.round(goal * (1 - Math.pow(1 - k, 4))));
    if (k < 1) return requestAnimationFrame(step);
    el.textContent = el.dataset.to;
    delete el.dataset.counting;
    return 0;
  };
  el.textContent = '0';
  requestAnimationFrame(step);
}

function reveal(el, order) {
  // Flying past: a block that rises a second late reads as lag, so it is simply there.
  if (el.getBoundingClientRect().bottom < 0) {
    el.classList.remove('rv-wait');
    if (el.classList.contains('jr')) el.querySelectorAll('.jv').forEach(countUp);
    return;
  }
  const fast = speed > 2200;
  el.style.setProperty('--rd', fast ? '0ms' : Math.min(order, 6) * 90 + 'ms');
  el.classList.remove('rv-wait');
  el.classList.add('rv-in');
  if (fast) el.classList.add('rv-fast');
  const done = (e) => {
    if (e.target !== el) return;
    el.classList.remove('rv-in', 'rv-fast');
    el.removeEventListener('animationend', done);
  };
  el.addEventListener('animationend', done);
  if (el.classList.contains('jr')) el.querySelectorAll('.jv').forEach(countUp);
}

function measure() {
  room = document.documentElement.scrollHeight - innerHeight;
  if (bar) bar.style.opacity = room > innerHeight * 0.6 ? '' : '0';
}

function scanPage() {
  measure();
  onScrollFrame();
  // The scenes are SVG, and SVG parts are animated on the main thread, every frame, seen
  // or not. One that is off screen stands still, so scrolling has the thread to itself.
  loops = null; // a new page has new scenes
  if (scenes) document.querySelectorAll(SCENES).forEach((el) => scenes.observe(el));
  if (!watcher) return;
  document.querySelectorAll(REVEAL).forEach((el) => {
    if (el.dataset.rv) return;
    el.dataset.rv = '1';
    if (el.getBoundingClientRect().top < innerHeight * 0.92) return; // already in view: leave it alone
    el.classList.add('rv-wait');
    watcher.observe(el);
  });
}

// Where the browser can tie an animation to the scroll position itself (scroll-driven
// animations), the progress bar and the sky's depth are CSS and never wait for script.
const scrollLinked = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('animation-timeline: scroll()');

function onScrollFrame() {
  if (bar && !scrollLinked) bar.style.transform = `scaleX(${room > 0 ? Math.min(1, window.scrollY / room).toFixed(4) : 0})`;
}

// A scene is a big SVG, and every moving part in it is redrawn on the main thread, seen or
// not. One that is off screen stands still, and so do the ones on screen while the page is
// being flung past, so the scroll has the thread to itself.
//
// The parts are stopped one by one through the animation objects. Stopping them with a class
// on the scene looks simpler, but it makes the browser restyle every element of a drawing
// with a thousand of them, and that restyle is itself a visible hitch each time a scene
// crosses the edge of the window.
const stilled = new WeakMap(); // scene -> the animations this module paused
let loops = null;               // scene -> its endlessly repeating animations
const SCENES = 'svg.sc, .hsn';
// One pass over every animation on the page sorts the endless ones by scene. Asking each
// scene for its own is slower than it looks: the browser walks the page's whole list (the
// street alone keeps a thousand finished draw-in animations) for every scene asked.
function learnLoops() {
  loops = new Map();
  if (!document.getAnimations) return;
  document.getAnimations().forEach((a) => {
    const t = a.effect && a.effect.target;
    if (!t || a.effect.getComputedTiming().iterations !== Infinity) return;
    const scene = t.closest(SCENES);
    if (!scene) return;
    if (!loops.has(scene)) loops.set(scene, []);
    loops.get(scene).push(a);
  });
}
function loopsOf(el) {
  if (!loops) learnLoops();
  return loops.get(el) || [];
}
function still(el, on) {
  if (on === stilled.has(el)) return;
  if (!on) {
    stilled.get(el).forEach((a) => { if (a.playState === 'paused') a.play(); });
    stilled.delete(el);
    return;
  }
  if (!el.getAnimations) return;
  const going = loopsOf(el).filter((a) => a.playState === 'running');
  going.forEach((a) => a.pause());
  stilled.set(el, going);
}
// The sky backdrop is fixed behind the page and its drawings are small (a butterfly, a branch,
// a lantern): they keep moving while the page scrolls. Standing still mid-scroll read as a
// bug (nhan 12-17: the butterfly stops flying while scrolling). Only the big scenes are held.
const inSky = new WeakMap();
const sky = (el) => { if (!inSky.has(el)) inSky.set(el, !!el.closest('.bsky')); return inSky.get(el); };
const rest = (el) => still(el, (held && !sky(el)) || !shown.has(el));

function hold(on) {
  if (held === on) return;
  held = on;
  shown.forEach(rest);
}

function initScroll() {
  let raf = 0;
  bar = document.createElement('div');
  bar.className = 'sbar';
  bar.setAttribute('aria-hidden', 'true');
  document.body.appendChild(bar);

  if ('IntersectionObserver' in window && !calm()) {
    document.documentElement.classList.add('js-rv');
    watcher = new IntersectionObserver((entries) => {
      entries.filter((e) => e.isIntersecting).forEach((e, i) => { watcher.unobserve(e.target); reveal(e.target, i); });
    }, { rootMargin: '0px 0px -9% 0px' });
  }

  if ('IntersectionObserver' in window) {
    scenes = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) shown.add(e.target); else shown.delete(e.target);
        rest(e.target);
      });
    }, { rootMargin: '160px 0px' });
  }
  let settle = 0;
  const onScroll = () => {
    const y = window.scrollY;
    const now = performance.now();
    if (lastT) speed = speed * 0.5 + (Math.abs(y - lastY) / Math.max(8, now - lastT)) * 500;
    lastY = y;
    lastT = now;
    clearTimeout(settle);
    settle = setTimeout(() => { speed = 0; lastT = 0; hold(false); }, 160);
    if (speed > 700) hold(true);
    // A frame of script is asked for only when script has something to move.
    if (!scrollLinked && !raf) raf = requestAnimationFrame(() => { raf = 0; onScrollFrame(); });
  };
  const onResize = () => { measure(); onScroll(); };
  const sized = 'ResizeObserver' in window ? new ResizeObserver(measure) : null;
  if (sized) sized.observe(document.body);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  scanPage();
  // The list of endless animations is rebuilt while nothing is happening: once the
  // draw-in is over, and when the theme swaps parts of the drawings in and out.
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
  const relearn = () => idle(() => { if (!held) learnLoops(); });
  const warm = setTimeout(relearn, 5200);
  const themed = new MutationObserver(() => { loops = null; setTimeout(relearn, 900); });
  themed.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onResize);
    if (raf) cancelAnimationFrame(raf);
    clearTimeout(settle);
    clearTimeout(warm);
    themed.disconnect();
    if (sized) sized.disconnect();
    if (watcher) watcher.disconnect();
    if (scenes) scenes.disconnect();
    held = false;
    document.querySelectorAll(SCENES).forEach((el) => still(el, false));
    shown.clear();
    watcher = null;
    scenes = null;
    document.documentElement.classList.remove('js-rv');
    document.querySelectorAll('.rv-wait, [data-rv]').forEach((el) => { el.classList.remove('rv-wait'); delete el.dataset.rv; });
    bar.remove();
    bar = null;
  };
}

// How far each layer of the hero street slides against the pointer, in px.
const DEPTH = [['.herosec .sky', -30], ['.herosec .f', -12], ['.herosec .m', -6]];

export function initSite(navigate) {
  let raf = 0;
  const stopScroll = initScroll();

  const onClick = (e) => {
    if (e.defaultPrevented || !(e.target instanceof Element)) return;
    const toggle = e.target.closest('[data-theme-toggle]');
    if (toggle) return flipTheme(toggle);
    const scene = e.target.closest('[data-lamp]');
    if (scene) return toggleWindow(e, scene);

    // Links inside the partials are plain <a>; keep them inside the single-page app.
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const href = a.getAttribute('href');
    if (!href.startsWith('/') || href.startsWith('//') || a.hasAttribute('data-full') || isNotebook(href)) return;
    e.preventDefault();
    const url = new URL(href, location.href);
    if (url.pathname === location.pathname && url.hash === location.hash) {
      const el = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (el) el.scrollIntoView(); else window.scrollTo({ top: 0 });
      return;
    }
    if (samePath(url.pathname, location.pathname)) navigate(url.pathname + url.hash);
    else travel(navigate, url, a);
  };

  const onMove = (e) => {
    if (!(e.target instanceof Element)) return;
    const card = e.target.closest('[data-tilt]');
    if (card) tilt(e, card);
    const pill = e.target.closest('.rp');
    if (pill) swell(pill, e);
    if (raf) return;
    const x = e.clientX;
    const y = e.clientY;
    raf = requestAnimationFrame(() => {
      raf = 0;
      // The glow under the pointer is one box slid by the compositor, and the street's
      // depth is set on its three layers alone. Putting either on the page element, as
      // custom properties, made the browser restyle every element at each mouse move.
      const glow = document.querySelector('.pglow');
      if (glow) glow.style.transform = `translate3d(${(x / pageZoom()).toFixed(1)}px,${(y / pageZoom()).toFixed(1)}px,0)`;
      if (window.scrollY > 1200) return;
      const mx = (x / innerWidth) * 2 - 1;
      DEPTH.forEach(([sel, far]) => document.querySelectorAll(sel).forEach((el) => { el.style.transform = `translateX(${(mx * far).toFixed(1)}px)`; }));
    });
  };

  const onEnter = (e) => {
    const icon = e.target instanceof Element && e.target.closest('.rp .ri');
    if (icon) moveHighlight(icon.closest('.rp'), icon);
  };
  const onLeave = (e) => {
    const pill = e.target instanceof Element && e.target.closest('.rp');
    if (pill && !(e.relatedTarget instanceof Node && pill.contains(e.relatedTarget))) restPill(pill);
  };

  history.scrollRestoration = 'manual';
  curKey = keyNow();
  lastPath = location.pathname;
  // Coming back to the site from another page (a lesson notebook) with back or forward.
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (nav && nav.type === 'back_forward') { const top = savedTop(); if (top) requestAnimationFrame(() => window.scrollTo({ top, behavior: 'instant' })); }
  const onHide = () => remember();
  addEventListener('pagehide', onHide);
  document.addEventListener('click', onClick);
  document.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('mouseover', onEnter);
  document.addEventListener('focusin', onEnter);
  document.addEventListener('mouseout', onLeave);
  document.addEventListener('focusout', onLeave);
  return () => {
    removeEventListener('pagehide', onHide);
    document.removeEventListener('click', onClick);
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseover', onEnter);
    document.removeEventListener('focusin', onEnter);
    document.removeEventListener('mouseout', onLeave);
    document.removeEventListener('focusout', onLeave);
    if (raf) cancelAnimationFrame(raf);
    stopScroll();
  };
}

// Codeforces rating and LeetCode solved count are read live; the other judges
// have no public cross-origin API, so their numbers live in src/partials/intro.html.
const CF_RANKS = [
  [3000, 'Legendary GM'], [2600, 'Intl. Grandmaster'], [2400, 'Grandmaster'], [2300, 'Intl. Master'],
  [2100, 'Master'], [1900, 'Candidate Master'], [1600, 'Expert'], [1400, 'Specialist'], [1200, 'Pupil'], [0, 'Newbie'],
];

export function loadJudgeStats(root = document) {
  const put = (name, text) => {
    const el = root.querySelector(`[data-live="${name}"]`);
    if (!el) return;
    if (el.dataset.counting) el.dataset.to = text; // the count-up is running: let it land on the live number
    else el.textContent = text;
  };

  fetch('https://codeforces.com/api/user.info?handles=fan_lamu')
    .then((res) => res.json())
    .then((data) => {
      const rating = data.status === 'OK' && data.result && data.result[0] && data.result[0].rating;
      if (!rating) return;
      put('cf', String(rating));
      put('cf-rank', CF_RANKS.find(([min]) => rating >= min)[1]);
    })
    .catch(() => {});

  fetch('https://leetcode-stats-api.herokuapp.com/Proteam23')
    .then((res) => res.json())
    .then((data) => {
      if (data.status !== 'success' || data.totalSolved == null) throw new Error('no data');
      put('lc', String(data.totalSolved));
    })
    .catch(() => { put('lc', '↗'); put('lc-label', 'view profile'); });
}
