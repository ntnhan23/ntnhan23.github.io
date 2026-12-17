// Summer (html.t-summer: May to July; see index.html). Phượng (flame tree) red over the street,
// dragonflies by day, fireflies by night, a sugarcane-juice cart on the sidewalk, red petals
// drifting. Everything is display:none outside summer (pages.css, block "summer"), and only
// transform and opacity are animated.
import { rng, flower, bougain } from './spring';

// Falling phượng petals (and, at night, fireflies) as plain boxes over the hero or the blog sky.
export function summerLayer(cls, seed, n, m) {
  const r = rng(seed);
  const o = [`<div class="${cls}" aria-hidden="true">`];
  for (let i = 0; i < n; i++) {
    const tier = i % 3;
    const sz = [6, 8, 10.5][tier] + r() * 2;
    const du = [24, 19, 14][tier] + r() * 8;
    o.push(`<i class="smp" style="left:${(r() * 100).toFixed(1)}%;--sz:${sz.toFixed(1)}px;--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--dx:${(-4 + r() * 12).toFixed(1)}vw;--rot:${Math.round(240 + r() * 400)}deg;opacity:${[0.8, 0.9, 1][tier]}"></i>`);
  }
  for (let i = 0; i < m; i++) {
    const du = 7 + r() * 7;
    o.push(`<i class="sff" style="left:${(r() * 100).toFixed(1)}%;top:${(18 + r() * 78).toFixed(1)}%;--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--bl:${(1.6 + r() * 2.4).toFixed(1)}s;--bd:-${(r() * 4).toFixed(1)}s;--fx:${Math.round(-40 + r() * 80)}px;--fy:${Math.round(-30 + r() * 50)}px"></i>`);
  }
  o.push('</div>');
  return o.join('');
}

// The round tree by the bicycle turns into a flame tree: red and orange flowers over its crowns
// (circles at about x 1198 to 1216, y 348 to 370 in the street's 1600 x 480 units).
export const summerTree = (() => {
  const r = rng(7707);
  const dots = [];
  const crowns = [[1198, 364, 13], [1216, 362, 14], [1207, 348, 14], [1205, 370, 10]];
  for (let i = 0; i < 46; i++) {
    const [cx, cy, cr] = crowns[i % crowns.length];
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (cr - 2);
    const k = r();
    dots.push(`<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(1.6 + k * 1.7).toFixed(1)}" class="${k > 0.72 ? 'smb2' : 'smb'}"/>`);
  }
  return `<g class="smg" aria-hidden="true">${dots.join('')}</g>`;
})();

// A dragonfly: a long body, two pairs of see-through wings that shimmer, a darting path.
const DF_WING = '<path d="M0.8 -4.6C4 -7.6 9.6 -8.2 12.2 -6.6C12.8 -6 12.2 -5.2 11 -4.9C7.6 -4.2 3.6 -3.8 0.8 -3.9Z" class="dfwg"/><path d="M1.6 -5.4C5 -6.6 8.6 -6.6 11.4 -5.8" class="dfv"/>'
  + '<path d="M0.8 -3.2C4 -3.6 9.2 -2.8 11.4 -1.2C12 -0.6 11.4 0.2 10.2 0.1C6.8 -0.3 3.4 -1.4 0.8 -2.5Z" class="dfwg"/><path d="M1.6 -3C5 -2.9 8.4 -2.2 10.8 -0.9" class="dfv"/>';
// wings beat about 9 times a second: seen from above a beat foreshortens the wings toward the body (SMIL keeps the local frame)
const DF_FLAP = (d) => `<animateTransform attributeName="transform" type="scale" values="1 1;0.28 1.06;1 1" dur="0.11s" begin="${d}s" repeatCount="indefinite"/>`;
const dragonfly = (x, y, cls, de, flip, k = 1.6) => `<g transform="translate(${x} ${y}) scale(${flip ? -k : k} ${k}) rotate(-90)"><g class="dfy ${cls}" style="--de:${de}s">`
  + `<g class="dfw"><g>${DF_FLAP(0)}${DF_WING}</g><g transform="scale(-1 1)"><g>${DF_FLAP(0.03)}${DF_WING}</g></g></g>`
  + '<path d="M-0.95 -2.2C-0.8 4 -0.55 10 -0.35 14.6Q0 15.4 0.35 14.6C0.55 10 0.8 4 0.95 -2.2Z" class="dfbd"/>'
  + '<path d="M-0.8 2.4H0.8M-0.7 5.6H0.7M-0.6 8.8H0.6M-0.5 11.8H0.5" class="dfsg"/>'
  + '<ellipse cx="0" cy="-3.8" rx="1.7" ry="2.3" class="dfbd"/>'
  + '<circle cx="-1.25" cy="-6.9" r="1.35" class="dfey"/><circle cx="1.25" cy="-6.9" r="1.35" class="dfey"/></g></g>';

// Sugarcane-juice cart: a small cart under a striped umbrella, a pile of canes, a sign.
const cart = (x) => `<g transform="translate(${x} 420) scale(1.4)"><g class="smc">`
  + '<path d="M0 -62V-20" class="s"/><path d="M-30 -60Q0 -78 30 -60Z" class="umb"/><path d="M-30 -60Q-20 -64 -10 -60Q0 -64 10 -60Q20 -64 30 -60" class="umbr"/>'
  + '<path d="M-24 -30H24V-10H-24Z" class="b"/><path d="M-22 -36L18 -30M-20 -38L20 -31M-18 -40L22 -33" class="cane"/>'
  + '<rect x="-17" y="-26" width="34" height="11" rx="2" class="smsg"/><text x="0" y="-17.6" text-anchor="middle" class="tx smtx">NƯỚC MÍA</text>'
  + '<circle cx="-15" cy="-5" r="5" class="b"/><circle cx="15" cy="-5" r="5" class="b"/><path d="M24 -22L34 -30" class="s"/>'
  + '<path d="M-30 -14h-8v-8h8" class="cup"/></g></g>';


// A big flame tree on the sidewalk (street units, ground y 420): a short trunk that forks into
// a wide, flat crown, the shape phượng trees have, with red and orange flowers on top.
const flameTree = (x, k, seed, de) => {
  const r = rng(seed);
  const crown = [[-62, -102, 40, 13], [0, -110, 52, 16], [62, -104, 40, 13], [-30, -96, 36, 10], [32, -95, 36, 10]];
  const lobes = crown.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="ftc"/>`).join('')
    + crown.map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy - ry * 0.3}" rx="${rx * 0.7}" ry="${ry * 0.45}" class="ftc2"/>`).join('');
  const fl = [];
  for (let i = 0; i < 400; i++) {
    const [cx, cy, rx, ry] = crown[i % crown.length];
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const yy = cy + Math.sin(a) * d * ry * 0.95 - 3;
    fl.push(`<circle cx="${(cx + Math.cos(a) * d * rx * 0.92).toFixed(1)}" cy="${yy.toFixed(1)}" r="${(1.8 + r() * 1.9).toFixed(1)}" class="${r() > 0.7 ? 'ftf2' : 'ftf'}"/>`);
  }
  return `<g transform="translate(${x} 420) scale(${k})"><g class="ftw" style="--de:${de}s">`
    + '<path d="M0 0C-1 -30 -2 -50 0 -72M0 -72C-18 -80 -40 -88 -62 -96M0 -72C18 -82 40 -90 62 -98M0 -72C1 -86 0 -98 -2 -106M-28 -84C-36 -90 -40 -94 -40 -100M28 -85C36 -90 40 -94 42 -100" class="ftk"/>'
    + lobes + fl.join('') + '</g></g>';
};

export const summerStreet = '<g class="smx" aria-hidden="true">'
  + flameTree(268, 1.05, 81, 0) + flameTree(1345, 0.95, 82, -2)
  // flame-tree sprays spilling over balcony rails (the same spots as spring's bougainvillea)
  + [[662, 279, 72, 51], [668, 319, 66, 52], [1515, 233, 84, 53], [1517, 273, 82, 54], [1385, 311, 46, 55], [610, 300, 44, 56]].map(([x, y, w, s]) => bougain(x, y, w, s)).join('')
  + dragonfly(590, 340, 'df0', 0) + dragonfly(1140, 318, 'df1', -2.4, true) + dragonfly(1330, 372, 'df2', -4.8) + dragonfly(820, 300, 'df1', -1.2, true)
  + cart(960)
  + '</g>';

// Fireflies in the street at night: glowing dots that drift and blink (street units).
export const fireflies = (() => {
  const r = rng(9191);
  const o = [];
  for (let i = 0; i < 26; i++) {
    const x = 40 + r() * 1520, y = 300 + r() * 150;
    o.push(`<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)})"><circle r="${(1.3 + r() * 1).toFixed(1)}" class="ffy" style="--du:${(6 + r() * 6).toFixed(1)}s;--de:-${(r() * 10).toFixed(1)}s;--bl:${(1.5 + r() * 2.5).toFixed(1)}s;--fx:${Math.round(-24 + r() * 48)}px;--fy:${Math.round(-18 + r() * 30)}px"/></g>`);
  }
  return `<g class="smf" aria-hidden="true">${o.join('')}</g>`;
})();

// ── summer in the blog / Learn sky (Backdrop.jsx): a flame-tree branch in each margin,
// dragonflies by day, fireflies by night (summerLayer).
const phuongBranch = (seed) => {
  const r = rng(seed);
  const wood = 'M0 150C60 140 110 120 160 96C200 78 240 70 290 58M104 124C120 100 128 82 150 60M176 90C190 104 212 112 236 112M220 74C230 56 246 46 262 40M60 140C70 160 88 172 108 176';
  // feathery leaves: rows of small leaflets along a few stalks
  const stalks = [[40, 144, 0.5], [130, 108, 0.9], [196, 82, -0.3], [250, 66, 0.6], [86, 158, 1.4], [206, 110, 1.1], [150, 68, -1.2]];
  const leaves = [];
  stalks.forEach(([x, y, a]) => {
    const dx = Math.cos(a), dy = Math.sin(a);
    leaves.push(`<path d="M${x} ${y}l${(dx * 34).toFixed(1)} ${(dy * 34).toFixed(1)}" class="pls"/>`);
    for (let k = 1; k <= 7; k++) {
      const px = x + dx * k * 4.6, py = y + dy * k * 4.6;
      for (const s of [-1, 1]) {
        const ex = px - dy * s * 5.4 + dx * 1.5, ey = py + dx * s * 5.4 + dy * 1.5;
        leaves.push(`<path d="M${px.toFixed(1)} ${py.toFixed(1)}L${ex.toFixed(1)} ${ey.toFixed(1)}" class="plf"/>`);
      }
    }
  });
  const tips = [[290, 58], [150, 60], [236, 112], [262, 40], [108, 176], [128, 84], [200, 78], [250, 66], [80, 136], [172, 98], [226, 58]];
  const f = [];
  tips.forEach(([x, y]) => {
    for (let j = 0; j < 3; j++) f.push(flower(x + (r() - 0.5) * 16, y + (r() - 0.5) * 12, 3.4 + r() * 2, j === 0 ? 'ppt2' : 'ppt'));
  });
  return `<svg class="sc" viewBox="0 0 300 200" width="100%" height="100%" overflow="visible"><g class="bsw"><path d="${wood}" class="bwd"/>${leaves.join('')}${f.join('')}</g></svg>`;
};
const dfBox = (cls, de) => '<svg class="sc" viewBox="-16 -16 32 32" width="100%" height="100%" overflow="visible">' + dragonfly(0, 0, cls, de, false, 1.2) + '</svg>';

export const bsSummer = '<div class="bsm" aria-hidden="true">'
  + `<div class="bsm-br bsm-b1">${phuongBranch(61)}</div><div class="bsm-br bsm-b2">${phuongBranch(73)}</div>`
  + [['df0', 0, 'left:calc(var(--m) * .5);bottom:calc(5vh + var(--m) * .62)'], ['df1', -2.5, 'left:calc(100% - var(--m) * .62);top:calc(28vh + var(--m) * .5)']]
    .map(([c, d, pos]) => `<div class="bsm-df" style="${pos}">${dfBox(c, d)}</div>`).join('')
  + '</div>';
