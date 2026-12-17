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
