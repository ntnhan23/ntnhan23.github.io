// Spring (html.t-spring: March and April, and under Tết, which builds on it; see index.html).
// Day: blossoms on the street tree, swallows crossing the sky, pink petals drifting.
// Night: a light spring drizzle and a few petals. Everything here is display:none in the
// other seasons (pages.css, block "spring"), and only transform and opacity are animated.

const rng = (seed) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// Petals and drizzle as plain boxes, cheap to move. `n` petals and `m` rain streaks.
export function springLayer(cls, seed, n, m) {
  const r = rng(seed);
  const o = [`<div class="${cls}" aria-hidden="true">`];
  for (let i = 0; i < n; i++) {
    const tier = i % 3;
    const sz = [6, 8, 10.5][tier] + r() * 2;
    const du = [26, 20, 15][tier] + r() * 8;
    o.push(`<i class="spt" style="left:${(r() * 100).toFixed(1)}%;--sz:${sz.toFixed(1)}px;--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--dx:${(-4 + r() * 12).toFixed(1)}vw;--rot:${Math.round(240 + r() * 400)}deg;opacity:${[0.55, 0.75, 0.9][tier]}"></i>`);
  }
  for (let i = 0; i < m; i++) {
    const du = 1.1 + r() * 0.9;
    o.push(`<i class="srn" style="left:${(r() * 104 - 2).toFixed(1)}%;--du:${du.toFixed(2)}s;--de:-${(r() * 6).toFixed(2)}s;--h:${Math.round(10 + r() * 12)}px;opacity:${(0.25 + r() * 0.3).toFixed(2)}"></i>`);
  }
  o.push('</div>');
  return o.join('');
}

// Blossoms over the round tree by the bicycle in the street drawing (its crowns are circles at
// about x 1198 to 1216, y 348 to 370 in the street's 1600 x 480 units).
export const treeBloom = (() => {
  const r = rng(3301);
  const dots = [];
  const crowns = [[1198, 364, 13], [1216, 362, 14], [1207, 348, 14], [1205, 370, 10]];
  for (let i = 0; i < 34; i++) {
    const [cx, cy, cr] = crowns[i % crowns.length];
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (cr - 2.5);
    const k = r();
    dots.push(`<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(1.6 + k * 1.6).toFixed(1)}" class="${k > 0.7 ? 'spb2' : 'spb'}"/>`);
  }
  return `<g class="spg" aria-hidden="true">${dots.join('')}</g>`;
})();

// Swallows: forked tails and swept wings, crossing the sky in a loose line.
const swallow = (x, y, k, d) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="swf" style="--de:-${d}s">`
  + '<path d="M-15 -4Q-7 -1 -1.5 1.2Q0 2 1.5 1.2Q7 -1 15 -4Q8 1.6 3 3.6L1.2 5.6L4.4 13L0.6 7.6L0 6.4L-0.6 7.6L-4.4 13L-1.2 5.6L-3 3.6Q-8 1.6 -15 -4Z" class="swb"/>'
  + '</g></g>';
export const swallows = `<g class="swl" aria-hidden="true"><g class="swm">${[
  [0, 0, 1, 0], [34, 14, 0.85, 0.2], [62, -8, 0.9, 0.35], [96, 20, 0.75, 0.1], [128, 4, 0.7, 0.45],
].map(([x, y, k, d]) => swallow(x, y, k, d)).join('')}</g></g>`;

// Tết, on top of spring: yellow mai trees in pots by the shop doors (street units, ground at
// y 420), and fireworks over the city at night.
const mai = (x, k) => {
  const r = rng(Math.round(x * 7));
  const branches = 'M0 -20C-2 -34 -10 -42 -18 -50M0 -20C2 -36 8 -46 16 -56M-1 -30C3 -42 0 -54 -2 -64M-10 -42C-16 -44 -22 -42 -26 -38M9 -45C15 -46 20 -44 24 -40';
  const tips = [[-18, -50], [16, -56], [-2, -64], [-26, -38], [24, -40], [-10, -44], [8, -48], [-4, -56], [12, -38], [-16, -34]];
  const flowers = [];
  tips.forEach(([tx, ty]) => {
    for (let j = 0; j < 3; j++) {
      flowers.push(`<circle cx="${(tx + (r() - 0.5) * 9).toFixed(1)}" cy="${(ty + (r() - 0.5) * 8).toFixed(1)}" r="${(1.7 + r() * 1.3).toFixed(1)}" class="mai"/>`);
    }
  });
  return `<g transform="translate(${x} 420) scale(${k})"><path d="M-9 -20H9L6 0H-6Z" class="mpot"/><path d="M-10 -20H10" class="s"/>`
    + `<path d="${branches}" class="mbr"/>${flowers.join('')}</g>`;
};
export const tetStreet = `<g class="tet" aria-hidden="true">${[[168, 1], [472, 0.9], [905, 1], [1338, 0.95]].map(([x, k]) => mai(x, k)).join('')}</g>`;

const burst = (x, y, cls, de, n = 14, len = 30) => {
  const rays = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    rays.push(`M${(Math.cos(a) * len * 0.35).toFixed(1)} ${(Math.sin(a) * len * 0.35).toFixed(1)}L${(Math.cos(a) * len).toFixed(1)} ${(Math.sin(a) * len).toFixed(1)}`);
  }
  return `<g transform="translate(${x} ${y})"><g class="fw ${cls}" style="--de:${de}s"><path d="${rays.join('')}"/></g></g>`;
};
export const fireworks = `<g class="tfw" aria-hidden="true">${[
  burst(470, 80, 'fw0', 0), burst(1010, 46, 'fw1', -1.3, 16, 36), burst(1460, 120, 'fw2', -2.5), burst(760, 130, 'fw1', -3.4, 12, 24),
].join('')}</g>`;

// ── more spring life in the street (street units, ground y 420) ─────────────────────────
// Bougainvillea (hoa giấy) spilling over balcony rails: a band of flowers along the rail and
// a few strands hanging below it.
const bougain = (x, y, w, seed) => {
  const r = rng(seed);
  const dots = [];
  for (let i = 0; i < w / 2.6; i++) {
    const dx = r() * w, dy = (r() - 0.6) * 7;
    dots.push(`<circle cx="${(x + dx).toFixed(1)}" cy="${(y + dy).toFixed(1)}" r="${(1.8 + r() * 1.6).toFixed(1)}" class="${r() > 0.75 ? 'bg2' : 'bg1'}"/>`);
  }
  const strands = [];
  for (let s = 0; s < Math.max(2, Math.round(w / 22)); s++) {
    const sx = x + 4 + r() * (w - 8), len = 10 + r() * 18;
    strands.push(`<path d="M${sx.toFixed(1)} ${y}q${(r() * 4 - 2).toFixed(1)} ${(len / 2).toFixed(1)} ${(r() * 2 - 1).toFixed(1)} ${len.toFixed(1)}" class="bgs"/>`);
    for (let k = 0; k < 4; k++) dots.push(`<circle cx="${(sx + (r() - 0.5) * 4).toFixed(1)}" cy="${(y + 3 + (k / 3) * len).toFixed(1)}" r="${(1.5 + r()).toFixed(1)}" class="bg1"/>`);
  }
  return `<g class="bgv" style="--de:-${(r() * 3).toFixed(1)}s">${strands.join('')}${dots.join('')}</g>`;
};

// A butterfly that wanders a loop: two wings that flap, on a path made of keyframes.
const butterfly = (x, y, cls, de) => `<g transform="translate(${x} ${y})"><g class="bf ${cls}" style="--de:${de}s"><g class="bfw">`
  + '<path d="M0 0C-3 -7 -10 -8 -9 -2C-8 2 -3 2 0 0Z" class="bfa"/><path d="M0 0C-3 2 -7 6 -4 7C-1 7 0 3 0 0Z" class="bfa"/>'
  + '<path d="M0 0C3 -7 10 -8 9 -2C8 2 3 2 0 0Z" class="bfa"/><path d="M0 0C3 2 7 6 4 7C1 7 0 3 0 0Z" class="bfa"/>'
  + '</g><path d="M0 -3V4M0 -3l-2 -3M0 -3l2 -3" class="bfb"/></g></g>';

// Kites over the roofs, each tied by a long string to a rooftop.
const kite = (x, y, to, cls, de) => `<g class="kt ${cls}" style="--de:${de}s"><path d="M${x} ${y + 16}Q${(x + to[0]) / 2 - 30} ${(y + to[1]) / 2} ${to[0]} ${to[1]}" class="kts"/>`
  + `<g transform="translate(${x} ${y})"><g class="ktb"><path d="M0 -14L11 0L0 17L-11 0Z" class="ktf"/><path d="M0 -14V17M-11 0H11" class="ktl"/>`
  + '<path d="M0 17q-5 8 1 15q6 7 0 15" class="kttail"/><path d="M-2 25l-4 -2v4zM2 25l4 -2v4zM-1 38l-4 -2v4zM2 38l4 -2v4z" class="ktbow"/></g></g></g>';

export const springStreet = `<g class="spx" aria-hidden="true">`
  + [[662, 279, 72, 11], [668, 319, 66, 12], [1515, 233, 84, 13], [1517, 273, 82, 14], [1385, 311, 46, 15], [610, 300, 44, 16]].map(([x, y, w, s]) => bougain(x, y, w, s)).join('')
  + butterfly(590, 360, 'bf0', 0) + butterfly(1140, 330, 'bf1', -3) + butterfly(1330, 380, 'bf2', -6)
  + kite(470, 64, [455, 236], 'kt0', 0) + kite(1235, 46, [1270, 228], 'kt1', -2.2)
  + '</g>';

// ── more Tết: a banner across the street, lanterns under the balconies, firecrackers,
// kumquat pots, and a lion dance that comes down the road now and then ──────────────────
const lantern = (x, y, k, de) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="tl" style="--de:${de}s"><path d="M0 0V6" class="tlc"/>`
  + '<path d="M-3 6H3L4 8H-4Z" class="tlg"/><ellipse cx="0" cy="17" rx="10" ry="10" class="tlb"/><path d="M-6 9Q-9 17 -6 25M0 7V27M6 9Q9 17 6 25" class="tlr"/>'
  + '<path d="M-4 26H4L3 28H-3Z" class="tlg"/><path d="M0 28V36M-1.5 28.5V35M1.5 28.5V35" class="tlt"/></g></g>';
const kumquat = (x, seed) => {
  const r = rng(seed);
  const fruit = [];
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 13;
    fruit.push(`<circle cx="${(Math.cos(a) * d).toFixed(1)}" cy="${(-40 + Math.sin(a) * d * 0.9).toFixed(1)}" r="1.9" class="kq"/>`);
  }
  return `<g transform="translate(${x} 420)"><path d="M-8 -16H8L6 0H-6Z" class="mpot"/><path d="M0 -16V-28" class="mbr"/><circle cx="0" cy="-40" r="15" class="kql"/>${fruit.join('')}</g>`;
};
const crackers = (x, y, n) => {
  const o = [`<path d="M${x} ${y}V${y + n * 6 + 2}" class="fcs"/>`];
  for (let i = 0; i < n; i++) {
    const yy = y + 3 + i * 6;
    o.push(`<rect x="${x - 5}" y="${yy}" width="4" height="2.4" rx="1" class="fc"/><rect x="${x + 1}" y="${yy + 2.6}" width="4" height="2.4" rx="1" class="fc"/>`);
  }
  return `<g class="fcx">${o.join('')}</g>`;
};
const banner = '<g class="tbn"><path d="M300 206Q430 214 560 206" class="tbw"/><path d="M318 208L542 208L536 230L324 230Z" class="tbr"/>'
  + '<text x="430" y="224" text-anchor="middle" class="tbt">CHÚC MỪNG NĂM MỚI</text>'
  + '<path d="M324 230l6 7l6 -7M530 230l6 7l6 -7" class="tbr"/></g>';
// The lion: a big head with eyes that blink, a horn and a beard; a body cloth that ripples
// over four legs; it bobs as it walks. The walk itself is one CSS animation across the road.
const lion = '<g class="lion"><g class="lnw">'
  // the body cloth: gold with red scallops, two dancers' legs in red trousers under it
  + '<path d="M-62 -4C-56 -26 -24 -30 -4 -24L0 -2C-20 4 -46 6 -62 -4Z" class="lnc"/>'
  + '<path d="M-58 -10q5 -5 10 0q5 -5 10 0q5 -5 10 0q5 -5 10 0q5 -5 10 0" class="lnf"/><path d="M-54 -3q5 -4 10 0q5 -4 10 0q5 -4 10 0q5 -4 10 0" class="lnf"/>'
  + '<path d="M-60 -16q-10 -4 -12 -14q5 5 10 5q-2 -5 0 -9q3 7 8 10" class="lntail"/>'
  + '<g class="lnl1"><path d="M-50 -2L-52 9M-45 -2L-46 9" class="lntr"/><path d="M-55 9h5M-49 9h5" class="lnleg"/></g>'
  + '<g class="lnl2"><path d="M-36 0L-37 9M-31 0L-31 9" class="lntr"/><path d="M-40 9h5M-34 9h5" class="lnleg"/></g>'
  + '<g class="lnl1"><path d="M-18 -2L-19 9M-13 -2L-13 9" class="lntr"/><path d="M-22 9h5M-16 9h5" class="lnleg"/></g>'
  + '<g class="lnl2"><path d="M-4 0L-4 9M1 0L2 9" class="lntr"/><path d="M-8 9h5M-1 9h5" class="lnleg"/></g>'
  // the head: white fur around a red face, gold brow, big eyes, a horn, an open mouth
  + '<g class="lnh"><circle cx="8" cy="-26" r="21" class="lnfur"/>'
  + '<path d="M-10 -32C-4 -46 20 -48 28 -34C34 -22 28 -8 14 -6C0 -4 -12 -14 -12 -24Z" class="lnhd"/>'
  + '<path d="M-8 -36C0 -46 18 -48 26 -38" class="lnfr"/><path d="M7 -46l3 -9l4 8" class="lnhn"/>'
  + '<circle cx="5" cy="-29" r="5.2" class="lne"/><circle cx="18" cy="-28" r="4.8" class="lne"/><circle cx="6.4" cy="-28.4" r="2.2" class="lnp"/><circle cx="19" cy="-27.4" r="2" class="lnp"/>'
  + '<path d="M0 -35q5 -3 10 0M14 -34q4 -3 9 0" class="lnbr"/>'
  + '<path d="M2 -17Q12 -11 24 -18Q22 -8 12 -7Q4 -8 2 -17Z" class="lnmo"/><path d="M8 -12q4 2 8 0" class="lntg"/>'
  + '<circle cx="-8" cy="-36" r="3" class="lnpom"/><circle cx="28" cy="-40" r="3" class="lnpom"/><circle cx="-11" cy="-22" r="2.4" class="lnpom"/></g>'
  + '</g></g>';
export const tetMore = `<g class="tetx" aria-hidden="true">${banner}`
  + [[700, 284, 0.9, 0], [736, 324, 0.75, -0.8], [1420, 316, 0.85, -1.5], [1556, 239, 0.9, -0.4], [1585, 279, 0.75, -1.1], [640, 306, 0.8, -2]].map(([x, y, k, d]) => lantern(x, y, k, d)).join('')
  + crackers(612, 312, 9) + crackers(1504, 250, 10)
  + kumquat(246, 21) + kumquat(1004, 22) + kumquat(1462, 23)
  + `<g class="lnr" transform="translate(0 452) scale(1.25)">${lion}</g>`
  + '</g>';

// ── spring and Tết in the blog / Learn sky (Backdrop.jsx). Plain HTML boxes placed in the
// side margins (share of --m, like the rest of the backdrop); each holds a small SVG with
// class "sc" so the street's butterfly, lantern and firework rules apply unchanged.
const flower = (x, y, r, cls) => {
  let s = '';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    s += `<circle cx="${(x + Math.cos(a) * r).toFixed(1)}" cy="${(y + Math.sin(a) * r).toFixed(1)}" r="${(r * 0.78).toFixed(1)}"/>`;
  }
  return `<g class="${cls}">${s}</g><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 0.42).toFixed(1)}" class="bfc"/>`;
};
const branchSvg = (seed) => {
  const r = rng(seed);
  const wood = 'M0 150C60 140 110 120 160 96C200 78 240 70 290 58M104 124C120 100 128 82 150 60M176 90C190 104 212 112 236 112M220 74C230 56 246 46 262 40M60 140C70 160 88 172 108 176M140 106C150 120 170 130 190 132';
  const tips = [[290, 58], [150, 60], [236, 112], [262, 40], [108, 176], [190, 132], [128, 84], [200, 78], [250, 66], [80, 136], [172, 98], [226, 58], [160, 70], [96, 160]];
  const f = [];
  tips.forEach(([x, y], i) => {
    f.push(flower(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8, 4.2 + r() * 2.2, 'bpt'));
    if (i % 2 === 0) f.push(`<circle cx="${(x + (r() - 0.5) * 22).toFixed(1)}" cy="${(y + (r() - 0.5) * 16).toFixed(1)}" r="${(2.4 + r() * 1.2).toFixed(1)}" class="bbd"/>`);
  });
  return `<svg class="sc" viewBox="0 0 300 200" width="100%" height="100%" overflow="visible"><g class="bsw"><path d="${wood}" class="bwd"/>${f.join('')}</g></svg>`;
};
const bfBox = (cls, de) => '<svg class="sc" viewBox="-12 -12 24 24" width="100%" height="100%" overflow="visible">'
  + butterfly(0, 0, cls, de).replace('translate(0 0)', 'translate(0 0) scale(.9)') + '</svg>';
const lanBox = (len, de) => `<svg class="sc" viewBox="-20 0 40 ${len + 40}" width="100%" height="100%" overflow="visible"><path d="M0 0V${len}" class="tlc"/>`
  + lantern(0, len, 1.25, de) + '</svg>';
const fwBox = (cls, de, n, len) => `<svg class="sc" viewBox="-50 -50 100 100" width="100%" height="100%" overflow="visible">${burst(0, 0, cls, de, n, len)}</svg>`;

export const bsSeason = '<div class="bsx" aria-hidden="true">'
  + `<div class="bsx-br bsx-b1">${branchSvg(31)}</div><div class="bsx-br bsx-b2">${branchSvg(47)}</div>`
  + [['bf0', 0, 'left:calc(var(--m) * .3);top:52vh'], ['bf2', -5, 'left:calc(var(--m) * .62);top:70vh'], ['bf1', -2.5, 'left:calc(100% - var(--m) * .5);top:62vh'], ['bf0', -8, 'left:calc(100% - var(--m) * .78);top:40vh']]
    .map(([c, d, pos]) => `<div class="bsx-bf" style="${pos}">${bfBox(c, d)}</div>`).join('')
  + [[70, 0, '.12'], [140, -1.1, '.8']].map(([len, d, f]) => `<div class="bsx-ln" style="left:calc(var(--m) * ${f} - 17px);height:${len + 40}px">${lanBox(len, d)}</div>`).join('')
  + [['fw0', 0, 14, 34, 'left:calc(var(--m) * .4 - 60px);top:18vh'], ['fw2', -1.6, 12, 28, 'left:calc(var(--m) * .7 - 60px);top:34vh'], ['fw1', -2.6, 16, 38, 'left:calc(100% - var(--m) * .45 - 60px);top:44vh'], ['fw0', -0.9, 12, 26, 'left:calc(100% - var(--m) * .7 - 60px);top:62vh']]
    .map(([c, d, n, l, pos]) => `<div class="bsx-fw" style="${pos}">${fwBox(c, d, n, l)}</div>`).join('')
  + '</div>';
