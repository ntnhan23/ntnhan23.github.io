// A small chart of the Codeforces rating, contest by contest, under the intro text.
// The numbers come live from the Codeforces API (the last good answer is kept in
// localStorage); with no numbers at all the sketch stays hidden rather than make some up.

const HANDLE = 'fan_lamu';
const KEY = 'cf-rating-v1';
// drawn at the figure's real width, so the labels keep their size on a phone
let W = 640;
let H = 250;
const PAD = { l: 4, r: 4, t: 14, b: 28 };
// Codeforces rank bands: lower bound, name, class for the colour
const BANDS = [
  [0, 'newbie', 'b0'], [1200, 'pupil', 'b1'], [1400, 'specialist', 'b2'], [1600, 'expert', 'b3'],
  [1900, 'candidate master', 'b4'], [2100, 'master', 'b5'], [2300, 'intl. master', 'b6'], [2400, 'grandmaster', 'b7'],
];

const n1 = (v) => Math.round(v * 10) / 10;
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const when = (r) => { const d = new Date(r.ratingUpdateTimeSeconds * 1000); return `${MONTH[d.getMonth()]} ${d.getFullYear()}`; };

const bandOf = (v) => { let k = 0; BANDS.forEach(([from], i) => { if (v >= from) k = i; }); return k; };

function draw(fig, rows) {
  W = Math.round(Math.max(320, Math.min(640, fig.clientWidth || fig.parentNode.clientWidth || 640)));
  H = W < 480 ? 250 : 310;
  fig.querySelector('svg').setAttribute('viewBox', `0 0 ${W} ${H}`);
  const ratings = rows.map((r) => r.newRating);
  const top = Math.max(...ratings);
  const low = Math.min(...ratings);
  const x0 = PAD.l, x1 = W - PAD.r, y0 = PAD.t, y1 = H - PAD.b;
  // room above the best point for its ring, room below the first one
  const lo = Math.max(0, Math.floor((low - 80) / 100) * 100);
  // the next rank above the best one stays in view as the goal; nothing past it
  const nb = bandOf(top) + 1;
  const goal = nb < BANDS.length ? BANDS[nb][0] : null;
  const hi = Math.ceil(Math.max(top + 90, goal === null ? 0 : goal + 45) / 50) * 50;
  const Y = (v) => y0 + (1 - (v - lo) / (hi - lo)) * (y1 - y0);
  // evenly spaced by contest, so a long break does not squash the climb into a corner
  const X = (i) => x0 + 26 + (i / Math.max(1, rows.length - 1)) * (x1 - x0 - 60);
  const pts = rows.map((r, i) => [X(i), Y(r.newRating)]);
  const o = [];
  // only the rank lines: one thin dashed rule where a rank starts, named just above it on the left
  BANDS.forEach(([from, name, cls], i) => {
    if (from <= lo || from >= hi || (goal !== null && from > goal)) return;
    const y = n1(Y(from));
    o.push(`<path class="cft ${cls}" d="M${x0} ${y}H${x1}"/>`);
    const next = i + 1 < BANDS.length && BANDS[i + 1][0] <= (goal ?? hi) ? Math.min(BANDS[i + 1][0], hi) : hi;
    if (Y(from) - Y(next) > 15) o.push(`<text class="cfn ${cls}" x="${x0 + 2}" y="${n1(Y(from) - 5)}">${name}</text>`);
  });
  // the climb: straight strokes, each one in the colour of the rank it lands in
  const segs = [];
  for (let i = 0; i + 1 < pts.length; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    segs.push(`<path class="cfl ${BANDS[bandOf(rows[i + 1].newRating)][2]}" pathLength="1" style="--i:${(i / (pts.length - 1)).toFixed(3)}" d="M${n1(ax)} ${n1(ay)}L${n1(bx)} ${n1(by)}"/>`);
  }
  o.push(segs.join(''));
  pts.forEach(([x, y], i) => {
    const r = rows[i];
    const dv = r.newRating - r.oldRating;
    o.push(`<circle class="cfd ${BANDS[bandOf(r.newRating)][2]}" cx="${n1(x)}" cy="${n1(y)}" r="4.5" style="--i:${(i / Math.max(1, pts.length - 1)).toFixed(3)}"><title>${when(r)}: ${r.newRating} (${dv >= 0 ? '+' : ''}${dv})</title></circle>`);
  });
  // the best one gets a ring and its number, on whichever side has room
  const best = ratings.indexOf(top);
  const [bx, by] = pts[best];
  const cls = BANDS[bandOf(top)][2];
  o.push(`<circle class="cfm ${cls}" cx="${n1(bx)}" cy="${n1(by)}" r="10"/>`);
  // above the ring, so no stroke runs through it
  const anchor = bx > W * 0.7 ? 'end' : bx < W * 0.3 ? 'start' : 'middle';
  const tx = anchor === 'end' ? bx + 12 : anchor === 'start' ? bx - 12 : bx;
  o.push(`<text class="cfh" x="${n1(tx)}" y="${n1(by - 17)}" text-anchor="${anchor}">best <tspan class="cfn cfhv ${cls}">${top}</tspan></text>`);
  // when it started and when it ends, under the first and the last contest
  o.push(`<path class="cfx" d="M${x0} ${y1 + 0.5}H${x1}"/>`);
  o.push(`<text class="cfy" x="${n1(pts[0][0])}" y="${H - 6}" text-anchor="middle">${when(rows[0])}</text>`);
  o.push(`<text class="cfy" x="${n1(pts[pts.length - 1][0])}" y="${H - 6}" text-anchor="middle">${when(rows[rows.length - 1])}</text>`);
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
