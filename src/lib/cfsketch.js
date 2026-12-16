// A hand-drawn sketch of the Codeforces rating, contest by contest, under the intro text.
// The numbers come live from the Codeforces API (the last good answer is kept in
// localStorage); with no numbers at all the sketch stays hidden rather than make some up.

const HANDLE = 'fan_lamu';
const KEY = 'cf-rating-v1';
const W = 640;
const H = 250;
const PAD = { l: 6, r: 6, t: 34, b: 24 };
// Codeforces rank bands: lower bound, name, class for the colour
const BANDS = [
  [0, 'newbie', 'b0'], [1200, 'pupil', 'b1'], [1400, 'specialist', 'b2'], [1600, 'expert', 'b3'],
  [1900, 'candidate master', 'b4'], [2100, 'master', 'b5'], [2300, 'intl. master', 'b6'], [2400, 'grandmaster', 'b7'],
];

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const wob = (a) => (rnd() - 0.5) * a;
const n1 = (v) => Math.round(v * 10) / 10;

// a line that looks drawn by hand: small wobbles between the points
function handPath(pts) {
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    d += `Q${n1((x0 + x1) / 2 + wob(3))} ${n1((y0 + y1) / 2 + wob(3))} ${n1(x1)} ${n1(y1)}`;
  }
  return d;
}

function draw(fig, rows) {
  seed = 7;
  const ratings = rows.map((r) => r.newRating);
  const top = Math.max(...ratings);
  const lo = Math.max(0, Math.floor((Math.min(...ratings) - 80) / 100) * 100);
  const hi = Math.ceil((top + 120) / 100) * 100;
  // evenly spaced by contest, so a long break does not squash the climb into a corner
  const X = (i) => PAD.l + 8 + (i / Math.max(1, rows.length - 1)) * (W - PAD.l - PAD.r - 16);
  const Y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const o = [];
  const labels = [];
  // rank bands as soft washes with a wobbly top edge, named at their right end
  BANDS.forEach(([from, name, cls], i) => {
    const to = i + 1 < BANDS.length ? BANDS[i + 1][0] : 9999;
    if (to <= lo || from >= hi) return;
    const yTop = Y(Math.min(to, hi));
    const yBot = Y(Math.max(from, lo));
    o.push(`<path class="cfb ${cls}" d="M${PAD.l} ${n1(yBot)}V${n1(yTop)}${Array.from({ length: 10 }, (_, k) => `L${n1(PAD.l + ((k + 1) * (W - PAD.l - PAD.r)) / 10)} ${n1(yTop + (k < 9 ? wob(2.2) : 0))}`).join('')}V${n1(yBot)}Z"/>`);
    if (yBot - yTop > 15) labels.push([name, cls, yTop, yBot]);
  });
  const pts = rows.map((r, i) => [X(i), Y(r.newRating)]);
  // each band is named at its left end, or its right end, wherever the line is not
  const near = (x0, x1, yTop, yBot) => pts.some(([x, y]) => x >= x0 && x <= x1 && y >= yTop - 10 && y <= yBot + 10);
  labels.forEach(([name, cls, yTop, yBot]) => {
    const y = n1((yTop + yBot) / 2 + 5);
    if (!near(0, W * 0.3, yTop, yBot)) o.push(`<text class="cfn ${cls}" x="${PAD.l + 10}" y="${y}">${name}</text>`);
    else if (!near(W * 0.7, W, yTop, yBot)) o.push(`<text class="cfn ${cls} end" x="${W - PAD.r - 10}" y="${y}">${name}</text>`);
  });
  o.push(`<path class="cfl" pathLength="1" d="${handPath(pts)}"/>`);
  pts.forEach(([x, y], i) => o.push(`<circle class="cfd" cx="${n1(x)}" cy="${n1(y)}" r="3" style="--i:${(i / pts.length).toFixed(3)}"/>`));
  // the best one gets a ring and a note, on whichever side has room
  const best = ratings.indexOf(top);
  const [bx, by] = pts[best];
  const left = bx > W * 0.55;
  const tx = left ? bx - 30 : bx + 30;
  const ty = Math.max(16, by - 18);
  o.push(`<circle class="cfm" cx="${n1(bx)}" cy="${n1(by)}" r="8"/>`);
  o.push(`<path class="cfa" d="M${n1(left ? tx + 4 : tx - 4)} ${n1(ty - 5)}Q${n1(left ? bx - 8 : bx + 8)} ${n1(ty - 6)} ${n1(left ? bx - 6 : bx + 6)} ${n1(by - 8)}"/>`);
  o.push(`<text class="cfh" x="${n1(tx)}" y="${n1(ty)}" text-anchor="${left ? 'end' : 'start'}">best ${top}</text>`);
  // when it started and when it ends, under the first and the last contest
  const year = (r) => new Date(r.ratingUpdateTimeSeconds * 1000).getFullYear();
  o.push(`<text class="cfy" x="${n1(pts[0][0])}" y="${H - 6}">${year(rows[0])}</text>`);
  if (year(rows[rows.length - 1]) !== year(rows[0])) o.push(`<text class="cfy" x="${n1(pts[pts.length - 1][0])}" y="${H - 6}" text-anchor="end">${year(rows[rows.length - 1])}</text>`);
  o.push(`<text class="cfy" x="${n1(W / 2)}" y="${H - 6}" text-anchor="middle">${rows.length} contests</text>`);
  fig.querySelector('svg').innerHTML = o.join('');
  fig.hidden = false;
  // drawn in when it comes into view
  const go = () => fig.classList.add('on');
  if (!('IntersectionObserver' in window)) { go(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { go(); io.disconnect(); } }, { threshold: 0.35 });
  io.observe(fig);
}

export function sketchRating(root) {
  const fig = root && root.querySelector('[data-cf-sketch]');
  if (!fig) return;
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { cached = null; }
  if (cached && cached.rows && cached.rows.length > 1) draw(fig, cached.rows);
  fetch(`https://codeforces.com/api/user.rating?handle=${HANDLE}`)
    .then((r) => r.json())
    .then((j) => {
      if (j.status !== 'OK' || !j.result || j.result.length < 2) return;
      const rows = j.result.map(({ ratingUpdateTimeSeconds, oldRating, newRating }) => ({ ratingUpdateTimeSeconds, oldRating, newRating }));
      if (cached && cached.rows && cached.rows.length === rows.length) return;
      try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), rows })); } catch { /* full or blocked */ }
      draw(fig, rows);
    })
    .catch(() => {});
}

// The empty figure that goes under the intro text; filled in on the client.
export const sketchHtml = `<figure class="cfsk" data-cf-sketch hidden><svg viewBox="0 0 ${W} ${H}" aria-hidden="true"></svg>`
  + `<figcaption class="hand">my Codeforces rating, contest by contest</figcaption></figure>`;
