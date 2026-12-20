import { useId, useState } from 'react';
import { Grid, Arrow, Handle, Frame } from './Plane';
import { usePlane, useDrag, fmt } from './drag';

// A perceptron in 2D: score = w·x + b, class +1 when the score is positive.
// Drag the head of w (the normal of the boundary), nudge b, or let the
// perceptron rule fix one mistake at a time: w ← w + η·t·x, b ← b + η·t.
const T = {
  vi: { title: 'Kéo w, chỉnh b, hoặc để perceptron tự sửa', hint: 'chấm tròn xanh là lớp +1, ô vuông đỏ là lớp −1', step: 'Sửa một lỗi (η = 0.5)', reset: 'Về đầu', wrong: 'điểm bị phân loại sai', done: 'Không còn điểm sai', upd: 'vừa sửa' },
  en: { title: 'Drag w, nudge b, or let the perceptron fix itself', hint: 'blue dots are class +1, red squares are class −1', step: 'Fix one mistake (η = 0.5)', reset: 'Start over', wrong: 'misclassified', done: 'No mistakes left', upd: 'last fix' },
};
const XR = [-2, 6], YR = [-1, 6];
const POS = [[4, 4], [5, 2], [3, 5], [2, 4]];
const NEG = [[1, 1], [3, 0], [0, 2], [1, 3]];
const DATA = [];
POS.forEach((p, i) => { DATA.push({ x: p, t: 1 }); DATA.push({ x: NEG[i], t: -1 }); });
const ETA = 0.5;
const START = { w: [1, -0.5], b: 0, last: null };

// The part of the plane rectangle where w·x + b ≥ 0 (Sutherland–Hodgman on one edge).
function halfPlane(w, b) {
  const box = [[XR[0], YR[0]], [XR[1], YR[0]], [XR[1], YR[1]], [XR[0], YR[1]]];
  const f = (p) => w[0] * p[0] + w[1] * p[1] + b;
  const out = [];
  box.forEach((p, i) => {
    const q = box[(i + 1) % 4];
    const fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if ((fp >= 0) !== (fq >= 0)) { const s = fp / (fp - fq); out.push([p[0] + s * (q[0] - p[0]), p[1] + s * (q[1] - p[1])]); }
  });
  return out;
}

export default function Perceptron({ lang = 'vi' }) {
  const t = T[lang] || T.vi;
  const clip = useId().replace(/:/g, '');
  const [s, setS] = useState(START);
  const pl = usePlane({ xr: XR, yr: YR, unit: 44 });
  const { handlers, clamp } = useDrag(pl, (id, x, y, d) => setS((o) => {
    const w = d ? [clamp(o.w[0] + d[0], [-2, 5]), clamp(o.w[1] + d[1], [-1, 5])] : [x, y];
    if (w[0] === 0 && w[1] === 0) return o;
    return { ...o, w, last: null };
  }), { step: 0.5, xr: [-2, 5], yr: [-1, 5] });
  const { w, b } = s;
  const score = (x) => w[0] * x[0] + w[1] * x[1] + b;
  const wrong = DATA.filter((d) => d.t * score(d.x) <= 0);
  const fix = () => setS((o) => {
    const sc = (x) => o.w[0] * x[0] + o.w[1] * x[1] + o.b;
    const m = DATA.find((d) => d.t * sc(d.x) <= 0);
    if (!m) return o;
    return { w: [o.w[0] + ETA * m.t * m.x[0], o.w[1] + ETA * m.t * m.x[1]], b: o.b + ETA * m.t, last: m };
  });
  const nudge = (db) => setS((o) => ({ ...o, b: Math.max(-6, Math.min(6, o.b + db)), last: null }));
  const poly = halfPlane(w, b).map((p) => pl.P(...p).join(' ')).join('L');
  // the boundary w·x + b = 0, long enough to cross the whole plane, clipped to it
  const n = Math.hypot(w[0], w[1]);
  const c = [(-b * w[0]) / (n * n), (-b * w[1]) / (n * n)];
  const dir = [-w[1] / n, w[0] / n];
  const e1 = pl.P(c[0] - 20 * dir[0], c[1] - 20 * dir[1]), e2 = pl.P(c[0] + 20 * dir[0], c[1] + 20 * dir[1]);
  const [x0, y0] = pl.P(XR[0], YR[1]), [x1, y1] = pl.P(XR[1], YR[0]);
  const L = s.last;
  const note = (
    <>
      <div>w = ({fmt(w[0])}, {fmt(w[1])}), b = {fmt(b)}</div>
      <div>{fmt(w[0])}·x₁ {w[1] < 0 ? '−' : '+'} {fmt(Math.abs(w[1]))}·x₂ {b < 0 ? '−' : '+'} {fmt(Math.abs(b))} = 0</div>
      <div>{wrong.length ? <>{wrong.length} {t.wrong}</> : <b>{t.done}</b>}</div>
      {L && <div className="nf-tag">{t.upd}: x = ({L.x[0]}, {L.x[1]}), t = {L.t > 0 ? '+1' : '−1'}</div>}
    </>
  );
  return (
    <Frame title={t.title} hint={t.hint} note={note} noteBelow
      controls={<>
        <button type="button" className="nf-btn" onClick={fix} disabled={!wrong.length}>{t.step}</button>
        <button type="button" className="nf-btn" onClick={() => nudge(-0.5)}>b − 0.5</button>
        <button type="button" className="nf-btn" onClick={() => nudge(0.5)}>b + 0.5</button>
        <button type="button" className="nf-btn" onClick={() => setS(START)}>{t.reset}</button>
      </>}>
      <svg ref={pl.ref} viewBox={`0 0 ${pl.w} ${pl.h}`} className="nf-svg fit" role="img" aria-label={`w = (${w[0]}, ${w[1]}), b = ${b}, ${wrong.length} ${t.wrong}`}>
        <defs><clipPath id={clip}><rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} /></clipPath></defs>
        <Grid pl={pl} xr={XR} yr={YR} />
        {poly && <path d={'M' + poly + 'Z'} className="nf-pos" />}
        <line x1={e1[0]} y1={e1[1]} x2={e2[0]} y2={e2[1]} className="nf-bd" clipPath={`url(#${clip})`} />
        {DATA.map(({ x, t: lab }) => {
          const [px, py] = pl.P(x[0], x[1]);
          const bad = lab * score(x) <= 0;
          return (
            <g key={x.join()}>
              {bad && <circle cx={px} cy={py} r="15" className="nf-bad" />}
              {lab > 0 ? <circle cx={px} cy={py} r="7" className="nf-c1 nf-pt" /> : <rect x={px - 7} y={py - 7} width="14" height="14" className="nf-c2 nf-pt" />}
              {L && L.x === x && <circle cx={px} cy={py} r="21" className="nf-last" />}
            </g>
          );
        })}
        <Arrow from={pl.P(0, 0)} to={pl.P(w[0], w[1])} cls="nf-c3" gap={10} />
        <text x={pl.P(w[0], w[1])[0] + 14} y={pl.P(w[0], w[1])[1] - 8} className="nf-lab nf-c3">w</text>
        <Handle at={pl.P(w[0], w[1])} label="w" cls="nf-c3" h={handlers('w')} />
      </svg>
    </Frame>
  );
}
