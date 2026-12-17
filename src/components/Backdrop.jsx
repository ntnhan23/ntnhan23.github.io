import { springLayer, bsSeason } from '../lib/spring';
import { summerLayer, bsSummer } from '../lib/summer';
import { autumnLayer, bsAutumn } from '../lib/autumn';
import { memo, useEffect, useRef } from 'react';
import { pageZoom } from '../lib/site';
import { winterBand } from '../lib/winter';

// The sky behind every blog page. Day: a sun, clouds that cross the whole window, a kite
// and a flock of birds. Night: stars, a crescent moon, snow, sky lanterns, shooting stars.
//
// Rules that keep it smooth and out of the reader's way:
// - every moving part is an HTML box animated with transform/opacity only, so the browser
//   moves ready-made layers instead of repainting (no SVG masks, no filters);
// - a veil in the page colour sits over the reading column, so things pass behind the
//   text like behind a sheet of paper; on narrow screens the veil covers almost everything;
// - sizes are in vw/vh/% so the scene fits any window;
// - reduced motion: everything is drawn but stands still.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// Places are given as a share of the side margin (--m, set in pages.css): 0 = window edge,
// 1 = edge of the text column. That keeps every object whole at any window width.
const L = (f, w) => `left:calc(var(--m) * ${f} - ${w / 2}px)`;
const R = (f, w) => `left:calc(100% - var(--m) * ${f} - ${w / 2}px)`;

const CLOUDS = [
  ['0 0 200 80', 'M24 66H176C192 66 196 48 182 44C186 28 166 20 152 28C146 10 116 6 104 22C92 10 64 12 58 30C42 24 26 34 30 48C14 50 10 66 24 66Z', 'M72 42c6-8 18-9 25-3M122 36c8-6 19-4 23 4'],
  ['0 0 200 80', 'M30 64H168C184 64 186 46 172 44C174 30 154 24 144 34C136 14 104 12 96 30C84 20 62 26 62 42C46 38 34 48 38 58C28 58 22 64 30 64Z', 'M108 40c7-7 17-6 22 1'],
  ['0 0 200 80', 'M20 62H180C192 62 194 50 184 46C186 34 170 30 162 36C158 24 138 22 130 32C122 16 92 14 84 32C74 26 58 30 58 42C46 38 32 44 34 54C22 52 12 62 20 62Z', 'M92 44c7-8 20-8 26-1M140 44c5-4 12-4 16 1'],
];
const cloudSvg = (v) => `<svg viewBox="${CLOUDS[v][0]}" width="100%" height="100%" preserveAspectRatio="xMidYMid meet"><path d="${CLOUDS[v][1]}" class="bs-cf"/><path d="${CLOUDS[v][2]}" class="bs-ch"/></svg>`;

const SUN_RAYS = `<svg viewBox="-60 -60 120 120" width="100%" height="100%">${Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6, r1 = 33, r2 = i % 2 ? 43 : 49;
  return `<path d="M${(Math.cos(a) * r1).toFixed(1)} ${(Math.sin(a) * r1).toFixed(1)}L${(Math.cos(a) * r2).toFixed(1)} ${(Math.sin(a) * r2).toFixed(1)}" class="bs-ln"/>`;
}).join('')}</svg>`;
const SUN_DISC = '<svg viewBox="-60 -60 120 120" width="100%" height="100%"><circle r="24" class="bs-sd"/><path d="M-12 -8a16 16 0 0 1 14 -10" class="bs-ch"/></svg>';
const KITE_STRING = '<svg class="bs-kstr" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M0 0C8 38 44 76 100 100" class="bs-ln" style="stroke-width:1;opacity:.55;vector-effect:non-scaling-stroke"/></svg>';
const KITE_BODY = '<svg viewBox="0 0 104 116" width="104" height="116"><path d="M52 4L92 50L52 112L12 50Z" class="bs-k1"/><path d="M52 4L92 50L52 112Z" class="bs-k2"/><path d="M52 4V112M12 50H92" class="bs-ln" style="stroke-width:1.2"/></svg>';
const KITE_TAIL = '<svg viewBox="0 0 60 130" width="60" height="130"><path d="M30 0q-16 18 2 36q18 18 0 38q-16 18 2 40" class="bs-ln"/><path d="M26 34l-10-6v12zM34 34l10-6v12zM26 72l-10-6v12zM34 72l10-6v12zM28 110l-10-6v12zM36 110l10-6v12z" class="bs-kb"/></svg>';
const BIRD = '<svg viewBox="0 0 34 14" width="100%" height="100%"><path d="M2 11q7-10 15-1q8-9 15 1" class="bs-ln" style="stroke-width:1.7"/></svg>';
const MOON = '<svg viewBox="0 0 120 120" width="100%" height="100%"><path d="M90 78A34 34 0 1 1 55 28A30 30 0 1 0 90 78Z" class="bs-mo"/><circle cx="44" cy="62" r="2.6" class="bs-mc"/><circle cx="54" cy="80" r="1.8" class="bs-mc"/><circle cx="40" cy="78" r="1.2" class="bs-mc"/></svg>';
const lantern = () => '<svg viewBox="0 0 60 88" width="100%" height="100%"><path d="M10 30C10 6 50 6 50 30L43 66H17Z" class="bs-lb"/><path d="M12.6 44H47.4L43 66H17Z" class="bs-lb2"/><path d="M15.4 58H44.6L43 66H17Z" class="bs-lb3"/><path d="M10 30C10 6 50 6 50 30L43 66H17Z" class="bs-lbo"/><path d="M22 14C20 30 20 48 22 66M38 14C40 30 40 48 38 66M30 10V66" class="bs-lr"/><path d="M17 66H43L41 72H19Z" class="bs-lf"/><path d="M30 70q-5 7 0 12q5-5 0-12Z" class="bs-fl"/></svg>';

const two = (make) => `<div class="bs-t">${make()}</div><div class="bs-t bs-t2">${make()}</div>`;

function build() {
  const r = rng(20261216);
  const o = [];

  // ---------------- day ----------------
  o.push('<div class="bs-day">');
  const cloudRow = (far, tops) => () => tops.map((top, i) => {
    const k = far ? 0.5 + r() * 0.25 : 0.85 + r() * 0.5;
    const w = (9.5 * k).toFixed(2); // vw, with a floor in CSS
    const p = ((i + 0.15 + r() * 0.7) / tops.length).toFixed(3); // where on its path it starts
    const du = far ? 150 + r() * 60 : 95 + r() * 40;
    return `<div class="bs-c${far ? ' bs-far' : ''}" style="top:${top + Math.round(r() * 5)}vh;width:max(${Math.round(110 * k)}px,${w}vw);--p:${p};--du:${du.toFixed(0)}s">${cloudSvg(Math.floor(r() * 3))}</div>`;
  }).join('');
  const farMake = (() => { const html = cloudRow(true, [9, 33, 57, 80])(); return () => html; })();
  const nearMake = (() => { const html = cloudRow(false, [3, 22, 45, 69, 88])(); return () => html; })();
  o.push(`<div class="bs-sun"><div class="bs-halo"></div><div class="bs-rays">${SUN_RAYS}</div><div class="bs-disc">${SUN_DISC}</div></div>`);
  o.push(`<div class="bs-l" data-rate="0.025">${two(farMake)}</div>`);
  o.push(`<div class="bs-l" data-rate="0.05">${two(nearMake)}</div>`);
  o.push(`<div class="bs-kite"><div class="bs-kswing">${KITE_STRING}<div class="bs-ktail">${KITE_TAIL}</div><div class="bs-kbody">${KITE_BODY}</div></div></div>`);
  o.push(`<div class="bs-flock">${[[0, 0, 1], [34, 16, 0.85], [70, -4, 0.9], [22, -22, 0.7], [58, 30, 0.75], [104, 12, 0.65]].map(([x, y, k], i) => `<i style="left:${x}px;top:${y}px;width:${Math.round(30 * k)}px;height:${Math.round(13 * k)}px;--de:-${(i * 0.13).toFixed(2)}s">${BIRD}</i>`).join('')}</div>`);
  o.push('</div>');

  // ---------------- night ----------------
  o.push('<div class="bs-night">');
  o.push(winterBand); // shown only on winter nights (html.t-winter)
  const starsHtml = (() => {
    let s = '';
    for (let i = 0; i < 84; i++) {
      const sz = [1, 1.5, 1.5, 2, 2.5][Math.floor(r() * 5)];
      const tw = r() < 0.22 ? ` class="bs-tw" style="--de:-${(r() * 5).toFixed(1)}s;--du:${(2.6 + r() * 2.6).toFixed(1)}s;` : ' style="';
      s += `<i${tw}left:${(r() * 100).toFixed(2)}%;top:${(r() * 100).toFixed(1)}%;width:${sz}px;height:${sz}px;opacity:${(0.35 + r() * 0.55).toFixed(2)}"></i>`;
    }
    return s;
  })();
  o.push(`<div class="bs-l bs-stars" data-rate="0.015">${two(() => starsHtml)}</div>`);
  o.push(`<div class="bs-moon"><div class="bs-halo"></div>${MOON}</div>`);
  // snow: separate small flakes (cheap to move), three sizes for depth
  for (let i = 0; i < 36; i++) {
    const tier = i % 3, sz = [3, 4.5, 6.5][tier] + r() * 1.5, du = [30, 22, 15][tier] + r() * 8;
    o.push(`<i class="bs-fk" style="left:${(r() * 100).toFixed(1)}%;width:${sz.toFixed(1)}px;height:${sz.toFixed(1)}px;opacity:${[0.5, 0.7, 0.85][tier]};--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--dx:${(-6 + r() * 10).toFixed(1)}vw"></i>`);
  }
  [[L(0.62, 54), 0, 58], [R(0.6, 54), -21, 66], [L(0.24, 54), -39, 74], [R(0.26, 54), -52, 62]].forEach(([left, de, du], i) => {
    o.push(`<div class="bs-lan bs-lan${i}" style="${left};--de:${de}s;--du:${du}s"><div class="bs-lsway"><div class="bs-lglow"></div>${lantern(i)}</div></div>`);
  });
  [[R(0.35, 0), 12, 0], [L(0.75, 0), 9, -6.5], [R(0.2, 0), 40, -12]].forEach(([left, top, de]) => {
    o.push(`<i class="bs-shoot" style="${left};top:${top}vh;--de:${de}s"></i>`);
  });
  o.push('</div>');

  // winter days: the same falling snow, drawn with a cool outline so it shows on cream
  o.push('<div class="bs-wday">' + Array.from({ length: 40 }, (_, i) => {
    const tier = i % 3, sz = [6, 8, 10.5][tier] + r() * 1.5, du = [30, 22, 15][tier] + r() * 8;
    return `<i class="bs-fk" style="left:${(r() * 100).toFixed(1)}%;width:${sz.toFixed(1)}px;height:${sz.toFixed(1)}px;opacity:${[0.6, 0.8, 0.95][tier]};--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--dx:${(-6 + r() * 10).toFixed(1)}vw"></i>`;
  }).join('') + '</div>');
  o.push(springLayer('bspr', 5502, 20, 44)); // spring petals and night drizzle
  o.push(summerLayer('bsum', 5503, 18, 26)); // summer: flame-tree petals, fireflies at night
  o.push(bsSummer);
  o.push(autumnLayer('bsau', 5504, 24)); // autumn: falling leaves
  o.push(bsAutumn);
  o.push(bsSeason); // spring / Tết branches, butterflies, lanterns, fireworks
  o.push('<div class="bs-veil"></div>');
  return o.join('');
}

// One object for good: a new one at each render would make React write the sky again,
// which starts every cloud, kite and snowflake over (see Raw.jsx).
const SKY = { __html: build() };

function Backdrop() {
  const ref = useRef(null);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    // Browsers with scroll-driven animations move the layers in CSS (pages.css), in step
    // with the scroll itself. This script is only the fallback for the others.
    if (CSS.supports && CSS.supports('animation-timeline: scroll()')) return undefined;
    const layers = [...ref.current.querySelectorAll('.bs-l')].map((el) => [el, +el.dataset.rate]);
    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = window.scrollY, h = window.innerHeight;
      for (const [el, rate] of layers) el.style.transform = `translate3d(0,${(-((y * rate) % h)).toFixed(1)}px,0)`;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      cancelAnimationFrame(raf);
    };
  }, []);
  // The sky answers the pointer, only out in the side margins so a reader is never pulled
  // away: brushing past the kite or a lantern pushes it and it springs back, birds scatter
  // when you get close, and a click on the night sky sends a shooting star from that spot.
  useEffect(() => {
    const root = ref.current;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !matchMedia('(hover: hover)').matches) return undefined;
    const kite = root.querySelector('.bs-kite');
    const body = root.querySelector('.bs-kbody');
    const flock = root.querySelector('.bs-flock');
    const night = root.querySelector('.bs-night');
    const springs = [
      { el: kite, hit: body, k: 16, c: 2.4, reach: 230, gain: 55, kite: true },
      ...[...root.querySelectorAll('.bs-lan')].map((el) => ({ el, hit: el, k: 9, c: 1.7, reach: 130, gain: 38 })),
    ].map((sp) => ({ ...sp, x: 0, v: 0 }));
    let raf = 0, last = 0, px = null, pt = 0, calmUntil = 0;

    const step = (t) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      let alive = false;
      for (const sp of springs) {
        sp.v += (-sp.k * sp.x - sp.c * sp.v) * dt;
        sp.x += sp.v * dt;
        if (Math.abs(sp.x) + Math.abs(sp.v) < 0.08) { sp.x = 0; sp.v = 0; } else alive = true;
        sp.el.style.translate = sp.x ? `${sp.x.toFixed(1)}px ${(-Math.abs(sp.x) * (sp.kite ? 0.28 : 0.1)).toFixed(1)}px` : '';
        if (sp.kite) body.style.rotate = sp.x ? `${(sp.x * 0.16).toFixed(2)}deg` : '';
      }
      raf = alive ? requestAnimationFrame(step) : 0;
    };
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const inMargin = (x) => { const m = (innerWidth - 1080 * pageZoom()) / 2; return innerWidth >= 1260 && (x < m || x > innerWidth - m); };
    const shown = (el) => el.offsetParent !== null || getComputedStyle(el).display !== 'none';

    const scatter = (x, y) => {
      const now = performance.now();
      if (now < calmUntil) return;
      calmUntil = now + 5200;
      flock.classList.add('bs-scat');
      [...flock.children].forEach((b, i) => {
        const r = b.getBoundingClientRect();
        const dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y;
        const d = Math.hypot(dx, dy) || 1;
        const far = 90 + ((i * 37) % 70);
        b.style.translate = `${((dx / d) * far).toFixed(0)}px ${((dy / d) * far - 30 - i * 6).toFixed(0)}px`;
      });
      setTimeout(() => { flock.classList.remove('bs-scat'); [...flock.children].forEach((b) => { b.style.translate = ''; }); }, 1500);
    };

    const move = (e) => {
      const now = performance.now();
      const x = e.clientX, y = e.clientY;
      if (px !== null && now - pt < 90 && inMargin(x)) {
        const vx = Math.max(-2.5, Math.min(2.5, (x - px) / Math.max(4, now - pt)));
        for (const sp of springs) {
          if (!shown(sp.el)) continue;
          const r = sp.hit.getBoundingClientRect();
          const d = Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2));
          if (d < sp.reach) { sp.v += vx * sp.gain * (1 - d / sp.reach); wake(); }
        }
        if (shown(flock)) {
          const r = flock.getBoundingClientRect();
          if (Math.hypot(x - (r.left + r.width / 2), y - (r.top + r.height / 2)) < 120) scatter(x, y);
        }
      }
      px = x; pt = now;
    };
    const click = (e) => {
      if (!inMargin(e.clientX) || (e.target.closest && e.target.closest('a,button,input,textarea,select,summary,[role="button"]'))) return;
      if (shown(flock)) {
        const r = flock.getBoundingClientRect();
        if (Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < 260) scatter(e.clientX, e.clientY);
      }
      if (shown(night) && night.querySelectorAll('.bs-shot').length < 4) {
        const star = document.createElement('i');
        star.className = 'bs-shot';
        const back = e.clientX > innerWidth / 2; // streak towards the outer edge of the window
        star.style.cssText = `left:${(e.clientX / pageZoom()).toFixed(1)}px;top:${(e.clientY / pageZoom()).toFixed(1)}px;--dir:${back ? -1 : 1}`;
        star.addEventListener('animationend', () => star.remove());
        night.appendChild(star);
      }
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('click', click);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('click', click);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} className="bsky" aria-hidden="true" dangerouslySetInnerHTML={SKY} />;
}

export default memo(Backdrop);
