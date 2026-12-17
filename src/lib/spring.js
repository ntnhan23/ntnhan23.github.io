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
