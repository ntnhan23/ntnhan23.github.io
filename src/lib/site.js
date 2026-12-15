// Small behaviours shared by every page: theme switch, clickable windows in the
// street scene, cursor glow, tilt on the medal cards and client-side links.

const KEY = 'theme';

const isDay = () => document.documentElement.classList.contains('t-day');

function setTheme(day) {
  const root = document.documentElement.classList;
  root.toggle('t-day', day);
  root.toggle('t-night', !day);
  try { localStorage.setItem(KEY, day ? 'day' : 'night'); } catch { /* private mode */ }
}

// The new theme spreads out from the button as a growing circle.
function flipTheme(button) {
  const swap = () => setTheme(!isDay());
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) return swap();
  const r = button.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(swap);
  transition.ready.then(() => document.documentElement.animate(
    { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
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

export function initSite(navigate) {
  let raf = 0;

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
    if (!href.startsWith('/') || href.startsWith('//')) return;
    e.preventDefault();
    const url = new URL(href, location.href);
    if (url.pathname === location.pathname && url.hash === location.hash) {
      const el = url.hash && document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (el) el.scrollIntoView(); else window.scrollTo({ top: 0 });
      return;
    }
    navigate(url.pathname + url.hash);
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
      const pg = document.querySelector('.pg');
      if (!pg) return;
      const r = pg.getBoundingClientRect();
      pg.style.setProperty('--px', (x - r.left) + 'px');
      pg.style.setProperty('--py', (y - r.top) + 'px');
      pg.style.setProperty('--mx', ((x / innerWidth) * 2 - 1).toFixed(3));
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

  document.addEventListener('click', onClick);
  document.addEventListener('mousemove', onMove, { passive: true });
  document.addEventListener('mouseover', onEnter);
  document.addEventListener('focusin', onEnter);
  document.addEventListener('mouseout', onLeave);
  document.addEventListener('focusout', onLeave);
  return () => {
    document.removeEventListener('click', onClick);
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseover', onEnter);
    document.removeEventListener('focusin', onEnter);
    document.removeEventListener('mouseout', onLeave);
    document.removeEventListener('focusout', onLeave);
    if (raf) cancelAnimationFrame(raf);
  };
}

// Codeforces rating and LeetCode solved count are read live; the other judges
// have no public cross-origin API, so their numbers live in src/partials/intro.html.
const CF_RANKS = [
  [3000, 'Legendary GM'], [2600, 'Intl. Grandmaster'], [2400, 'Grandmaster'], [2300, 'Intl. Master'],
  [2100, 'Master'], [1900, 'Candidate Master'], [1600, 'Expert'], [1400, 'Specialist'], [1200, 'Pupil'], [0, 'Newbie'],
];

export function loadJudgeStats(root = document) {
  const put = (name, text) => { const el = root.querySelector(`[data-live="${name}"]`); if (el) el.textContent = text; };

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
