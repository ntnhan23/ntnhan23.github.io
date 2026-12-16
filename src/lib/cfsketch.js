// A small chart of the Codeforces rating, contest by contest, under the intro text.
// The numbers come live from the Codeforces API (the last good answer is kept in
// localStorage); with no numbers at all the sketch stays hidden rather than make some up.

const HANDLE = 'fan_lamu';
const KEY = 'cf-rating-v1';
// drawn at the figure's real width, so the labels keep their size on a phone
let W = 640;
let H = 250;
const PAD = { l: 6, r: 6, t: 34, b: 24 };
// Codeforces rank bands: lower bound, name, class for the colour
const BANDS = [
  [0, 'newbie', 'b0'], [1200, 'pupil', 'b1'], [1400, 'specialist', 'b2'], [1600, 'expert', 'b3'],
  [1900, 'candidate master', 'b4'], [2100, 'master', 'b5'], [2300, 'intl. master', 'b6'], [2400, 'grandmaster', 'b7'],
];

const n1 = (v) => Math.round(v * 10) / 10;
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (r) => { const d = new Date(r.ratingUpdateTimeSeconds * 1000); return `${MONTH[d.getMonth()]} ${d.getFullYear()}`; };

// A smooth line through the points (Catmull-Rom turned into cubic Béziers), with the
// handles clamped in height so the curve never overshoots a point.
function smooth(pts) {
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    const lo = Math.min(p1[1], p2[1]), hi = Math.max(p1[1], p2[1]);
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, Math.min(hi, Math.max(lo, p1[1] + (p2[1] - p0[1]) / 6))];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, Math.min(hi, Math.max(lo, p2[1] - (p3[1] - p1[1]) / 6))];
    d += `C${n1(c1[0])} ${n1(c1[1])} ${n1(c2[0])} ${n1(c2[1])} ${n1(p2[0])} ${n1(p2[1])}`;
  }
  return d;
}

const bandOf = (v) => { let k = 0; BANDS.forEach(([from], i) => { if (v >= from) k = i; }); return k; };

function draw(fig, rows) {
  W = Math.round(Math.max(320, Math.min(640, fig.clientWidth || fig.parentNode.clientWidth || 640)));
  H = W < 480 ? 220 : 250;
  fig.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ratings = rows.map((r) => r.newRating);
  const top = Math.max(...ratings);
  const x0 = PAD.l, x1 = W - PAD.r, y0 = PAD.t, y1 = H - PAD.b;
  let lo = Math.max(0, Math.floor((Math.min(...ratings) - 120) / 100) * 100);
  let hi = Math.ceil((top + 110) / 100) * 100;
  const Y = (v) => y0 + (1 - (v - lo) / (hi - lo)) * (y1 - y0);
  // no thin slivers of a band at the top or the bottom edge: cut the range at that line
  BANDS.forEach(([from]) => { if (from > top && from < hi && Y(from) - y0 < 16) hi = from; });
  BANDS.forEach(([from]) => { if (from < Math.min(...ratings) && from > lo && y1 - Y(from) < 16) lo = from; });
  // evenly spaced by contest, so a long break does not squash the climb into a corner
  const X = (i) => x0 + 18 + (i / Math.max(1, rows.length - 1)) * (x1 - x0 - 36);
  const o = [`<defs><clipPath id="cf-clip"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="12"/></clipPath>`
    + '<linearGradient id="cf-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="cfg0"/><stop offset="1" class="cfg1"/></linearGradient></defs>'];
  const pts = rows.map((r, i) => [X(i), Y(r.newRating)]);
  // rank bands: flat washes with a thin line where one rank meets the next
  const bands = [];
  const lines = [];
  const labels = [];
  BANDS.forEach(([from, name, cls], i) => {
    const to = i + 1 < BANDS.length ? BANDS[i + 1][0] : 9999;
    if (to <= lo || from >= hi) return;
    const yTop = Y(Math.min(to, hi));
    const yBot = Y(Math.max(from, lo));
    bands.push(`<rect class="cfb ${cls}" x="${x0}" y="${n1(yTop)}" width="${x1 - x0}" height="${n1(yBot - yTop)}"/>`);
    if (from > lo) lines.push(`<path class="cft ${cls}" d="M${x0} ${n1(yBot)}H${x1}"/>`);
    if (yBot - yTop > 15) labels.push([name, cls, yTop, yBot]);
  });
  o.push(`<g clip-path="url(#cf-clip)">${bands.join('')}${lines.join('')}`
    + `<path class="cfar" d="${smooth(pts)}L${n1(pts[pts.length - 1][0])} ${y1}L${n1(pts[0][0])} ${y1}Z"/></g>`);
  o.push(`<rect class="cff" x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" rx="12"/>`);
  // each band is named at its right end or its left end, whichever is further from the line
  labels.forEach(([name, cls, yTop, yBot]) => {
    const y = n1((yTop + yBot) / 2 + 4.5);
    const w = name.length * 7.2;
    const gap = (a, b) => Math.min(...pts.filter(([, py]) => py >= yTop - 10 && py <= yBot + 10).map(([px]) => (px < a ? a - px : px > b ? px - b : 0)), 999);
    const right = gap(x1 - 12 - w, x1 - 12);
    const left = gap(x0 + 12, x0 + 12 + w);
    if (Math.max(right, left) < 14) return;
    if (right >= Math.min(left, 60)) o.push(`<text class="cfn ${cls} end" x="${x1 - 12}" y="${y}">${name}</text>`);
    else o.push(`<text class="cfn ${cls}" x="${x0 + 12}" y="${y}">${name}</text>`);
  });
  o.push(`<path class="cfl" pathLength="1" d="${smooth(pts)}"/>`);
  pts.forEach(([x, y], i) => {
    const r = rows[i];
    const dv = r.newRating - r.oldRating;
    o.push(`<circle class="cfd ${BANDS[bandOf(r.newRating)][2]}" cx="${n1(x)}" cy="${n1(y)}" r="4" style="--i:${(i / pts.length).toFixed(3)}"><title>${when(r)}: ${r.newRating} (${dv >= 0 ? '+' : ''}${dv})</title></circle>`);
  });
  // the best one gets a ring and a note, on whichever side has room
  const best = ratings.indexOf(top);
  const [bx, by] = pts[best];
  const left = bx > W * 0.55;
  const tx = left ? bx - 28 : bx + 28;
  const ty = Math.max(14, by - 16);
  o.push(`<circle class="cfm" cx="${n1(bx)}" cy="${n1(by)}" r="9"/>`);
  o.push(`<path class="cfa" d="M${n1(left ? tx + 4 : tx - 4)} ${n1(ty - 5)}Q${n1(left ? bx - 8 : bx + 8)} ${n1(ty - 6)} ${n1(left ? bx - 7 : bx + 7)} ${n1(by - 9)}"/>`);
  o.push(`<text class="cfh" x="${n1(tx)}" y="${n1(ty)}" text-anchor="${left ? 'end' : 'start'}">best ${top}</text>`);
  // when it started and when it ends, under the first and the last contest
  o.push(`<text class="cfy" x="${n1(x0 + 4)}" y="${H - 6}">${when(rows[0])}</text>`);
  o.push(`<text class="cfy" x="${n1(x1 - 4)}" y="${H - 6}" text-anchor="end">${when(rows[rows.length - 1])}</text>`);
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
