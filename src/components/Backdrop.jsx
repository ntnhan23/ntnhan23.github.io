import { useEffect, useRef } from 'react';

// Whole-page sky behind the blog pages. Day: clouds, a kite, birds and a paper plane.
// Night: moon, stars, snow, fireflies, sky lanterns and the odd shooting star.
// Fixed to the viewport, faded behind the text column (pages.css), two layers drift
// with the scroll for depth, and everything that moves stops for reduced motion.
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const W = 1600, H = 1000;
const f = (n) => n.toFixed(0);

function cloud(x, y, k) {
  const w = 120 * k, h = 20 * k;
  return `M${f(x)} ${f(y)}h${f(w)}q${f(-4 * k)} ${f(-h * 1.3)} ${f(-28 * k)} ${f(-h * 0.9)}q${f(-12 * k)} ${f(-h * 1.1)} ${f(-36 * k)} ${f(-h * 0.2)}q${f(-18 * k)} ${f(-h * 0.7)} ${f(-30 * k)} ${f(h * 0.4)}q${f(-12 * k)} ${f(-h * 0.1)} ${f(-14 * k)} ${f(h * 0.75)}z`;
}

function tiled(draw) {
  // draw the layer twice, one screen apart, so the scroll offset can wrap seamlessly
  return draw(0) + draw(H);
}

function build() {
  const r = rng(20261216);
  const o = [];
  o.push('<defs><radialGradient id="bff"><stop offset="0" stop-color="#F6F2A0"/><stop offset=".35" stop-color="#D9E86A" stop-opacity=".55"/><stop offset="1" stop-color="#D9E86A" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="blt"><stop offset="0" stop-color="#FFD27A" stop-opacity=".55"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></radialGradient></defs>');

  // ---------- day ----------
  o.push('<g class="d">');
  const far = [[60, 180], [300, 470], [1330, 260], [1500, 640], [180, 820]].map(([x, y]) => [x, y, 0.5 + r() * 0.3]);
  const near = [[110, 90], [230, 360], [70, 610], [1300, 120], [1460, 430], [1350, 800]].map(([x, y]) => [x, y, 0.8 + r() * 0.5]);
  o.push('<g class="bpl" data-rate="0.03">' + tiled((dy) => far.map(([x, y, k]) =>
    `<g class="bc" style="--du:${f(90 + r() * 60)}s;--de:-${f(r() * 80)}s;--bx:${f(20 + r() * 30)}px"><path d="${cloud(x, y + dy, k)}" class="cf far"/></g>`).join('')) + '</g>');
  o.push('<g class="bpl" data-rate="0.08">' + tiled((dy) => near.map(([x, y, k]) =>
    `<g class="bc" style="--du:${f(70 + r() * 50)}s;--de:-${f(r() * 60)}s;--bx:${f(30 + r() * 50)}px"><path d="${cloud(x, y + dy, k)}" class="cf"/></g>`).join('')) + '</g>');
  // kite on the right margin, string running off the bottom corner
  o.push('<g class="kite"><path d="M1478 268 Q1530 520 1640 1010" class="s kstr"/>'
    + '<g class="ksw"><path d="M1478 200 L1508 236 L1478 290 L1448 236 Z" class="kb"/><path d="M1478 200 V290 M1448 236 H1508" class="s" style="stroke-width:1"/>'
    + '<path d="M1478 290 q-10 18 4 34 q14 16 0 34 q-12 16 2 30" class="s ktail"/><path d="M1474 318 l-7 -4 v8 z M1486 318 l7 -4 v8 z M1474 352 l-7 -4 v8 z M1486 352 l7 -4 v8 z" class="kbow"/></g></g>');
  // birds crossing the top now and then
  o.push('<g class="birds">' + [[0, 0], [26, 12], [52, -4], [18, -18], [44, 20]].map(([x, y], i) =>
    `<path d="M${40 + x} ${150 + y}q7 -7 14 0q7 -7 14 0" class="s bird" style="--de:-${(i * 0.17).toFixed(2)}s"/>`).join('') + '</g>');
  // paper plane gliding across the lower half
  o.push('<g class="plane"><path d="M0 0 L34 10 L0 20 L8 10 Z M8 10 L34 10" class="s pp"/></g>');
  o.push('</g>');

  // ---------- night ----------
  o.push('<g class="n">');
    o.push('<g class="bpl" data-rate="0.025">' + tiled((dy) => {
    let s = '';
    for (let i = 0; i < 60; i++) {
      const x = r() * W, y = r() * H + dy, rad = [0.8, 1, 1.3, 1.6][Math.floor(r() * 4)];
      s += `<circle cx="${f(x)}" cy="${f(y)}" r="${rad}" class="st" style="animation-delay:-${(r() * 5).toFixed(1)}s"/>`;
    }
    return s;
  }) + '</g>');
  for (let i = 0; i < 40; i++) {
    const x = r() * W, rad = (0.9 + r() * 1.4).toFixed(1);
    o.push(`<circle cx="${f(x)}" cy="0" r="${rad}" class="sn" style="--du:${(16 + r() * 14).toFixed(1)}s;--de:-${(r() * 30).toFixed(1)}s;--dx:${f(-50 + r() * 70)}px;--fall:${H + 40}px"/>`);
  }
  // moon drawn over the star layer so no star sits on it
  o.push('<g class="moon"><circle cx="1460" cy="166" r="58" fill="url(#blt)" opacity=".8"/><path d="M1496.6 173.9 A30 30 0 1 1 1465.5 130.3 A27 27 0 1 0 1496.6 173.9 Z" class="mo2"/></g>');
  // fireflies in the lower margins
  o.push('<g class="bpl" data-rate="0.06">' + tiled((dy) => {
    let s = '';
    for (let i = 0; i < 9; i++) {
      const left = i % 2 === 0;
      const x = left ? 40 + r() * 260 : 1300 + r() * 260, y = 520 + r() * 440 + dy;
      s += `<g class="ffw" style="--du:${f(9 + r() * 8)}s;--de:-${f(r() * 10)}s;--fx:${f(-30 + r() * 60)}px;--fy:${f(-30 + r() * 40)}px"><circle cx="${f(x)}" cy="${f(y)}" r="9" fill="url(#bff)" class="ff" style="--bl:${(2.2 + r() * 2).toFixed(1)}s;--bd:-${(r() * 3).toFixed(1)}s"/></g>`;
    }
    return s;
  }) + '</g>');
  // sky lanterns rising slowly up the margins
  [[200, 0], [1400, -22], [90, -41]].forEach(([x, d]) => {
    o.push(`<g class="lan" style="--de:${d}s"><g class="lsw"><circle cx="${x}" cy="1040" r="26" fill="url(#blt)"/><path d="M${x - 9} 1030 h18 l4 22 h-26 z" class="lb"/><path d="M${x - 6} 1052 h12" class="s" style="stroke-width:1"/></g></g>`);
  });
  [[1470, 300, 0], [330, 190, -9], [1520, 560, -17]].forEach(([x, y, d], i) => {
    o.push(`<linearGradient id="bss${i}" gradientUnits="userSpaceOnUse" x1="${x}" y1="${y}" x2="${x + 120}" y2="${y - 70}"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".25" stop-color="#FFD27A" stop-opacity=".7"/><stop offset="1" stop-color="#FFD27A" stop-opacity="0"/></linearGradient>`);
    o.push(`<g class="ss" style="--de:${d}s"><line x1="${x}" y1="${y}" x2="${x + 120}" y2="${y - 70}" stroke="url(#bss${i})"/><circle cx="${x}" cy="${y}" r="1.8" class="sh"/></g>`);
  });
  o.push('</g>');
  return o.join('');
}

const svg = `<svg class="sc bsky-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">${build()}</svg>`;

export default function Backdrop() {
  const ref = useRef(null);
  useEffect(() => {
    const layers = [...ref.current.querySelectorAll(".bpl")].map((g) => [g, +g.dataset.rate]);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const y = window.scrollY;
      for (const [g, rate] of layers) g.setAttribute('transform', `translate(0 ${-((y * rate) % H).toFixed(1)})`);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  return <div ref={ref} className="bsky" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}
