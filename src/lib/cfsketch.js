// A hand-drawn sketch of the Codeforces rating, contest by contest, under the intro text.
// The numbers come live from the Codeforces API (the last good answer is kept in
// localStorage); with no numbers at all the sketch stays hidden rather than make some up.

const HANDLE = 'fan_lamu';
const KEY = 'cf-rating-v1';
const W = 560;
const H = 230;
const PAD = { l: 8, r: 118, t: 18, b: 26 };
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
  const t0 = rows[0].ratingUpdateTimeSeconds;
  const t1 = rows[rows.length - 1].ratingUpdateTimeSeconds;
  const ratings = rows.map((r) => r.newRating);
  const top = Math.max(...ratings);
  const lo = Math.max(0, Math.floor((Math.min(...ratings, rows[0].oldRating || 1500) - 120) / 100) * 100);
  const hi = Math.ceil((top + 140) / 100) * 100;
  const X = (t) => PAD.l + ((t - t0) / Math.max(1, t1 - t0)) * (W - PAD.l - PAD.r);
  const Y = (v) => PAD.t + (1 - (v - lo) / (hi - lo)) * (H - PAD.t - PAD.b);
  const o = [];
  // rank bands as soft washes with a wobbly top edge and their names on the right
  BANDS.forEach(([from, name, cls], i) => {
    const to = i + 1 < BANDS.length ? BANDS[i + 1][0] : 9999;
    if (to <= lo || from >= hi) return;
    const yTop = Y(Math.min(to, hi));
    const yBot = Y(Math.max(from, lo));
    o.push(`<path class="cfb ${cls}" d="M${PAD.l} ${n1(yBot)}V${n1(yTop)}${Array.from({ length: 8 }, (_, k) => `L${n1(PAD.l + ((k + 1) * (W - PAD.l - PAD.r + 6)) / 8)} ${n1(yTop + wob(2.4))}`).join('')}V${n1(yBot)}Z"/>`);
    if (yBot - yTop > 15) o.push(`<text class="cfn ${cls}" x="${W - PAD.r + 14}" y="${n1((yTop + yBot) / 2 + 5)}">${name}</text>`);
  });
  const pts = rows.map((r) => [X(r.ratingUpdateTimeSeconds), Y(r.newRating)]);
  o.push(`<path class="cfl" pathLength="1" d="${handPath(pts)}"/>`);
  pts.forEach(([x, y], i) => o.push(`<circle class="cfd" cx="${n1(x)}" cy="${n1(y)}" r="2.6" style="--i:${(i / pts.length).toFixed(3)}"/>`));
  // the best one gets a ring and a note
  const best = ratings.indexOf(top);
  const [bx, by] = pts[best];
  o.push(`<circle class="cfm" cx="${n1(bx)}" cy="${n1(by)}" r="7"/>`);
  const nx = Math.min(bx + 18, W - PAD.r - 66);
  o.push(`<path class="cfa" d="M${n1(nx - 4)} ${n1(by - 24)}Q${n1(bx + 6)} ${n1(by - 22)} ${n1(bx + 6)} ${n1(by - 8)}"/>`);
  o.push(`<text class="cfh" x="${n1(nx)}" y="${n1(by - 24)}">best ${top}</text>`);
  // years along the bottom
  const y0 = new Date(t0 * 1000).getFullYear();
  const y1 = new Date(t1 * 1000).getFullYear();
  for (let y = y0; y <= y1; y++) {
    const t = Date.UTC(y, 0, 1) / 1000;
    if (t < t0 - 86400 * 60 || t > t1) continue;
    const x = X(Math.max(t, t0));
    o.push(`<text class="cfy" x="${n1(x)}" y="${H - 6}">${y}</text>`);
  }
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
