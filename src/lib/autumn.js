// Autumn (html.t-autumn: August to October; see index.html), dressed for Trung thu (Mid-Autumn).
// Day: a hazy gold morning, trees turned yellow and orange, leaves drifting down, star lanterns
// (đèn ông sao) on wires over the alley, a mooncake stall, geese crossing the sky.
// Night: a big full moon with the banyan tree on it, the star lanterns lit, children walking
// the street with lanterns on sticks. Everything is display:none outside autumn (pages.css,
// block "autumn"), and only transform and opacity are animated.
import { rng } from './spring';

// Falling leaves as plain boxes over the hero or the blog sky (three colours, three depths).
export function autumnLayer(cls, seed, n) {
  const r = rng(seed);
  const o = [`<div class="${cls}" aria-hidden="true">`];
  for (let i = 0; i < n; i++) {
    const tier = i % 3;
    const sz = [8, 11, 14][tier] + r() * 3;
    const du = [26, 20, 15][tier] + r() * 8;
    o.push(`<i class="aul aul${1 + Math.floor(r() * 3)}" style="left:${(r() * 100).toFixed(1)}%;--sz:${sz.toFixed(1)}px;--du:${du.toFixed(1)}s;--de:-${(r() * du).toFixed(1)}s;--dx:${(-6 + r() * 14).toFixed(1)}vw;--rot:${Math.round(300 + r() * 500)}deg;--o:${[0.75, 0.88, 1][tier]}"></i>`);
  }
  o.push('</div>');
  return o.join('');
}

// The round tree by the bicycle turns gold (crowns at about x 1198 to 1216, y 348 to 370).
export const autumnTree = (() => {
  const r = rng(8808);
  const dots = [];
  const crowns = [[1198, 364, 13], [1216, 362, 14], [1207, 348, 14], [1205, 370, 10]];
  for (let i = 0; i < 52; i++) {
    const [cx, cy, cr] = crowns[i % crowns.length];
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * (cr - 2);
    const k = r();
    dots.push(`<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(1.7 + k * 1.8).toFixed(1)}" class="${k > 0.66 ? 'alf2' : k > 0.3 ? 'alf1' : 'alf3'}"/>`);
  }
  return `<g class="aug" aria-hidden="true">${dots.join('')}</g>`;
})();

// A tall autumn tree on the sidewalk: a trunk that forks into a round, layered crown of
// yellow, orange and rust leaves (street units, ground y 420).
const goldTree = (x, k, seed, de) => {
  const r = rng(seed);
  const crown = [[-38, -118, 32], [0, -138, 38], [38, -116, 32], [-16, -98, 28], [20, -96, 28], [0, -166, 26], [-30, -150, 22], [30, -150, 22]];
  const lobes = crown.map(([cx, cy, cr]) => `<circle cx="${cx}" cy="${cy}" r="${cr}" class="atc"/>`).join('');
  const lv = [];
  for (let i = 0; i < 340; i++) {
    const [cx, cy, cr] = crown[i % crown.length];
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * cr * 0.92;
    const q = r();
    lv.push(`<circle cx="${(cx + Math.cos(a) * d).toFixed(1)}" cy="${(cy + Math.sin(a) * d).toFixed(1)}" r="${(1.8 + r() * 2).toFixed(1)}" class="${q > 0.62 ? 'alf2' : q > 0.22 ? 'alf1' : 'alf3'}"/>`);
  }
  // fallen leaves heaped around the foot of the tree
  const pile = [];
  for (let i = 0; i < 70; i++) {
    const px = (r() - 0.5) * 2 * (18 + r() * 34), py = -1 - r() * r() * 7;
    const q = r();
    pile.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${(1.4 + r() * 1.4).toFixed(1)}" class="${q > 0.6 ? 'alf2' : q > 0.2 ? 'alf1' : 'alf3'}"/>`);
  }
  return `<g transform="translate(${x} 420) scale(${k})"><g class="alp">${pile.join('')}</g><g class="atw" style="--de:${de}s">`
    + '<path d="M0 0C-2 -30 -2 -60 0 -88M0 -88C-12 -100 -26 -110 -38 -118M0 -88C12 -100 26 -108 38 -116M0 -88C1 -110 0 -130 0 -150M-1 -60C-10 -70 -18 -80 -18 -96M1 -64C10 -72 18 -82 20 -96" class="atk"/>'
    + lobes + lv.join('') + '</g></g>';
};

// A five-pointed star lantern (đèn ông sao) on a short cord from (0, 0): paper star, bamboo
// ribs, a lit heart at night, two tassels.
const STAR = (() => {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 4.3 : 10.5;
    p.push(`${(Math.cos(a) * rr).toFixed(2)} ${(Math.sin(a) * rr).toFixed(2)}`);
  }
  const ribs = [];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    ribs.push(`M0 0L${(Math.cos(a) * 10.5).toFixed(2)} ${(Math.sin(a) * 10.5).toFixed(2)}`);
  }
  return { path: `M${p.join('L')}Z`, ribs: ribs.join('') };
})();
export const starLantern = (x, y, k, cls, de, cord = 6) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="asl" style="--de:${de}s"><path d="M0 0V${cord}" class="tlc"/>`
  + `<g transform="translate(0 ${cord + 10.5})"><circle r="3.6" class="ash"/><path d="${STAR.path}" class="${cls}"/><path d="${STAR.ribs}" class="asr"/>`
  + '<path d="M6.2 8.5L7 15M-6.2 8.5L-7 15" class="ast"/></g></g></g>';

// a wire of star lanterns sagging between two points (quadratic, sag d)
const starWire = (ax, ay, bx, by, sag, n, k, seed) => {
  const cx = (ax + bx) / 2, cy = (ay + by) / 2 + sag * 2;
  const o = [`<path d="M${ax} ${ay}Q${cx} ${cy} ${bx} ${by}" class="tgw"/>`];
  for (let i = 1; i < n; i++) {
    const t = i / n, x = (1 - t) * (1 - t) * ax + 2 * (1 - t) * t * cx + t * t * bx, y = (1 - t) * (1 - t) * ay + 2 * (1 - t) * t * cy + t * t * by;
    o.push(starLantern(+x.toFixed(1), +y.toFixed(1), k, ['asa', 'asb', 'asc'][(i + seed) % 3], -((i * 0.41 + seed) % 2.6).toFixed(2), 4));
  }
  return o.join('');
};

// Mooncake stall: a table under a red awning, stacked gift boxes, a tray of mooncakes, a sign.
const mooncake = (x, y, rr) => `<circle cx="${x}" cy="${y}" r="${rr}" class="amc"/><circle cx="${x}" cy="${y}" r="${(rr * 0.55).toFixed(1)}" class="amp"/>`;
const stall = (x) => `<g transform="translate(${x} 420) scale(1.4)"><g class="ams">`
  + '<path d="M-30 -58V-12M30 -58V-12" class="s"/>'
  + '<path d="M-36 -58H36L32 -48H-32Z" class="aaw"/><path d="M-32 -48q4 5 8 0q4 5 8 0q4 5 8 0q4 5 8 0q4 5 8 0q4 5 8 0q4 5 8 0q4 5 8 0" class="aawf"/>'
  + '<rect x="-30" y="-68" width="60" height="11" rx="2" class="smsg"/><text x="0" y="-60" text-anchor="middle" class="tx amtx">BÁNH TRUNG THU</text>'
  + '<path d="M-28 -16H28V-12H-28Z" class="b"/><path d="M-24 -12V0M24 -12V0" class="s"/>'
  + '<rect x="-24" y="-30" width="14" height="14" rx="1" class="abx"/><rect x="-22" y="-40" width="11" height="10" rx="1" class="abx2"/><path d="M-17 -30V-16M-24 -23H-10" class="abr"/>'
  + '<path d="M-6 -17H22" class="s"/>' + mooncake(0, -21, 4) + mooncake(9.5, -21, 4) + mooncake(4.7, -27.5, 3.6) + mooncake(17, -20.5, 3.4)
  + '</g></g>';

// A child walking with a star lantern on a stick (feet at y 0, walking right).
const LEGS = ['M-1.6 -10L-4 0M1.6 -10L4 0', 'M-1.6 -10L-0.6 0M1.6 -10L0.6 0'];
const kid = (shirt, lan, de, k) => `<g transform="scale(${k})"><g class="akb" style="--de:${de}s">`
  + `<path d="${LEGS[0]}" class="aklg"><animate attributeName="d" values="${LEGS[0]};${LEGS[1]};${LEGS[0]}" dur=".7s" begin="${de}s" repeatCount="indefinite"/></path>`
  + `<path d="M-5 -10L-3.4 -22H3.4L5 -10Z" class="${shirt}"/><circle cx="0" cy="-26" r="4.4" class="b"/><path d="M-4.4 -26.6C-4 -31 4 -31.4 4.4 -27C2 -28.6 -1.6 -28.6 -4.4 -26.6Z" class="akh"/>`
  + '<path d="M2.4 -20L7.6 -23.5" class="s"/><path d="M7.6 -23.5L13 -40" class="akst"/>'
  + starLantern(13, -40, 0.62, lan, de, 5) + '</g></g>';
// a little procession that crosses the whole street, one walk every --du seconds
const parade = (y, du, de, kids) => `<g transform="translate(-120 ${y})"><g class="apr" style="--du:${du}s;--de:${de}s">`
  + kids.map(([dx, shirt, lan, d, k]) => `<g transform="translate(${dx} 0)">${kid(shirt, lan, d, k)}</g>`).join('') + '</g></g>';

// Geese in a V crossing the day sky; wings beat (SMIL keeps it on the path).
const goose = (x, y, de) => `<path d="M${x - 7} ${y}Q${x - 3} ${y - 4} ${x} ${y}Q${x + 3} ${y - 4} ${x + 7} ${y}" class="agz"><animate attributeName="d" values="M${x - 7} ${y}Q${x - 3} ${y - 4} ${x} ${y}Q${x + 3} ${y - 4} ${x + 7} ${y};M${x - 7} ${y + 3}Q${x - 3} ${y + 1} ${x} ${y}Q${x + 3} ${y + 1} ${x + 7} ${y + 3};M${x - 7} ${y}Q${x - 3} ${y - 4} ${x} ${y}Q${x + 3} ${y - 4} ${x + 7} ${y}" dur="1.1s" begin="${de}s" repeatCount="indefinite"/></path>`;
const geese = `<g class="agv"><g class="agvm">${[[0, 0], [-16, -9], [-32, -18], [-48, -27], [-16, 9], [-32, 18], [-48, 27]].map(([x, y], i) => goose(x, y, -(i * 0.13).toFixed(2))).join('')}</g></g>`;

// behind the houses (inserted after the horizon, like Tết's sky lanterns): geese by day
export const autumnSky = `<g class="aux" aria-hidden="true"><g transform="translate(-80 150)">${geese}</g></g>`;

// the full moon of Trung thu: a bigger, warmer moon with the banyan tree and Cuội under it
// (drawn over the hero moon at 1392 78, inside the night sky group)
export const autumnMoon = '<g class="aum" aria-hidden="true"><circle cx="1392" cy="78" r="96" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="92" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="88" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="84" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="80" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="76" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="72" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="68" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="64" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="60" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="56" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="52" class="amh" style="opacity:.028"/><circle cx="1392" cy="78" r="48" class="amn"/>'
  + '<g transform="translate(1392 80) scale(1.3)" class="amb"><path d="M4 22C4 14 3 8 5 2M5 2C0 -2 -8 -4 -14 -2M5 2C9 -3 14 -5 20 -4M5 6C1 4 -4 5 -8 8M4 -1C4 -6 2 -10 -1 -14"/>'
  + '<ellipse cx="-12" cy="-6" rx="10" ry="6"/><ellipse cx="17" cy="-8" rx="10" ry="6"/><ellipse cx="2" cy="-14" rx="12" ry="7"/><ellipse cx="-6" cy="6" rx="7" ry="4"/>'
  + '<circle cx="-10" cy="17" r="2.2"/><path d="M-12 26C-12 21 -8 19 -8 19L-7 26Z"/></g></g>';

export const autumnStreet = '<g class="aux" aria-hidden="true">'
  + goldTree(268, 1, 91, 0) + goldTree(1345, 0.92, 92, -2)
  // star lanterns over the alley, the same wires Tết uses for its lanterns
  + starWire(70, 226, 330, 232, 14, 6, 0.85, 0) + starWire(1010, 214, 1300, 220, 16, 7, 0.85, 1) + starWire(1300, 220, 1590, 206, 12, 6, 0.85, 2)
  + [[700, 284, 1.1, 'asa', 0], [736, 324, 0.9, 'asb', -0.8], [1420, 316, 1, 'asc', -1.5], [1556, 239, 1.05, 'asb', -0.4], [640, 306, 0.95, 'asa', -2]].map(([x, y, k, c, d]) => starLantern(x, y, k, c, d)).join('')
  + stall(960)
  + '</g>';

// at night only: children walking the street with lanterns (rước đèn)
export const autumnParade = '<g class="aup" aria-hidden="true">'
  + parade(436, 70, 0, [[0, 'aks1', 'asa', 0, 1.25], [22, 'aks2', 'asb', -0.35, 1.1], [46, 'aks3', 'asc', -0.2, 1.3]])
  + parade(440, 70, -38, [[0, 'aks2', 'asc', -0.5, 1.2], [26, 'aks1', 'asa', -0.1, 1.15]])
  + '</g>';

// ── autumn in the blog / Learn sky (Backdrop.jsx): a gold branch in each margin, star lanterns
// hanging from the top, a full moon at night (replaces the crescent).
const goldBranch = (seed) => {
  const r = rng(seed);
  const wood = 'M0 150C60 140 110 120 160 96C200 78 240 70 290 58M104 124C120 100 128 82 150 60M176 90C190 104 212 112 236 112M220 74C230 56 246 46 262 40M60 140C70 160 88 172 108 176';
  const tips = [[290, 58], [150, 60], [236, 112], [262, 40], [108, 176], [128, 84], [200, 78], [250, 66], [80, 136], [172, 98], [226, 58], [40, 146], [190, 120]];
  const lv = [];
  tips.forEach(([x, y]) => {
    for (let j = 0; j < 4; j++) {
      const a = r() * Math.PI * 2, d = 4 + r() * 9;
      const lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d * 0.8;
      const q = r();
      lv.push(`<path d="M${lx.toFixed(1)} ${ly.toFixed(1)}c3 -6 10 -7 13 -6c-1 4 -6 9 -13 6z" transform="rotate(${Math.round(r() * 360)} ${lx.toFixed(1)} ${ly.toFixed(1)})" class="${q > 0.6 ? 'abl2' : q > 0.2 ? 'abl1' : 'abl3'}"/>`);
    }
  });
  return `<svg class="sc" viewBox="0 0 300 200" width="100%" height="100%" overflow="visible"><g class="bsw"><path d="${wood}" class="bwd"/>${lv.join('')}</g></svg>`;
};
const starBox = (len, cls, de) => `<svg class="sc" viewBox="-24 0 48 ${len + 50}" width="100%" height="100%" overflow="visible"><path d="M0 0V${len}" class="tlc"/>`
  + starLantern(0, len, 1.8, cls, de, 2) + '</svg>';
const MOON_FULL = '<svg viewBox="-60 -60 120 120" width="100%" height="100%"><circle r="40" class="amn"/>'
  + '<g transform="scale(1.1)" class="amb"><path d="M4 22C4 14 3 8 5 2M5 2C0 -2 -8 -4 -14 -2M5 2C9 -3 14 -5 20 -4M5 6C1 4 -4 5 -8 8M4 -1C4 -6 2 -10 -1 -14"/><ellipse cx="-12" cy="-6" rx="10" ry="6"/><ellipse cx="17" cy="-8" rx="10" ry="6"/><ellipse cx="2" cy="-14" rx="12" ry="7"/><ellipse cx="-6" cy="6" rx="7" ry="4"/><circle cx="-10" cy="17" r="2.2"/><path d="M-12 26C-12 21 -8 19 -8 19L-7 26Z"/></g></svg>';

export const bsAutumn = '<div class="bsa" aria-hidden="true">'
  + `<div class="bsa-br bsa-b1">${goldBranch(63)}</div><div class="bsa-br bsa-b2">${goldBranch(79)}</div>`
  + `<div class="bsa-moon"><div class="bs-halo"></div>${MOON_FULL}</div>`
  + [[150, 'asa', -1.1, '.9'], [320, 'asb', -0.4, '.2'], [124, 'asb', -1.8, 'R.1'], [230, 'asa', -0.7, 'R.84']]
    .map(([len, c, d, f]) => `<div class="bsa-ln" style="left:${f[0] === 'R' ? `calc(100% - var(--m) * ${f.slice(1)} - 23px)` : `calc(var(--m) * ${f} - 23px)`};height:${len + 50}px">${starBox(len, c, d)}</div>`).join('')
  + '</div>';
