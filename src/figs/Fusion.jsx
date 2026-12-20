import { useRef, useState } from 'react';
import { Handle, Frame } from './Plane';
import { fmt } from './drag';

// Kalman update in 1D: a Gaussian prediction times a Gaussian measurement gives a
// narrower Gaussian. Drag a peak sideways to move the mean, up or down to change
// the variance (a taller peak is a smaller variance).
const T = {
  vi: { title: 'Ghép prediction với measurement', hint: 'kéo đỉnh sang ngang đổi mean, lên xuống đổi variance', pri: 'prediction', mea: 'measurement', post: 'posterior', reset: 'Về ví dụ trong bài', noisy: 'Đo rất nhiễu', sharp: 'Đo rất chuẩn', trust: { m: 'tin measurement nhiều hơn', p: 'tin prediction nhiều hơn', e: 'tin hai bên như nhau' } },
  en: { title: 'Combine a prediction with a measurement', hint: 'drag a peak sideways for the mean, up or down for the variance', pri: 'prediction', mea: 'measurement', post: 'posterior', reset: 'Back to the worked example', noisy: 'Very noisy measurement', sharp: 'Very precise measurement', trust: { m: 'trusts the measurement more', p: 'trusts the prediction more', e: 'trusts both equally' } },
};
const VARS = [0.25, 0.5, 1, 2, 3, 4, 6, 9];
const W = 640, H = 360, OX = 30, OY = 310, UNIT = 29, XMAX = 20, KPX = 110;
const X = (x) => OX + x * UNIT;
const peakY = (v) => OY - KPX / Math.sqrt(v);
const nearestVar = (v) => VARS.reduce((b, c) => (Math.abs(Math.log(c / v)) < Math.abs(Math.log(b / v)) ? c : b));

function curve(mu, v) {
  const pts = [];
  for (let i = 0; i <= 200; i++) {
    const x = (i / 200) * XMAX;
    pts.push(`${X(x).toFixed(1)} ${(OY - (KPX / Math.sqrt(v)) * Math.exp(-((x - mu) ** 2) / (2 * v))).toFixed(1)}`);
  }
  return 'M' + pts.join('L');
}

export default function Fusion({ lang = 'vi' }) {
  const t = T[lang] || T.vi;
  const start = { p: [10, 4], m: [12, 1] };
  const [s, setS] = useState(start);
  const [active, setActive] = useState(null);
  const ref = useRef(null);
  const move = (id, mu, v) => setS((o) => ({ ...o, [id]: [Math.max(1, Math.min(19, mu)), v] }));
  const handlers = (id) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); setActive(id); },
    onPointerMove: (e) => {
      if (active !== id) return;
      const r = ref.current.getBoundingClientRect();
      const sx = ((e.clientX - r.left) / r.width) * W, sy = ((e.clientY - r.top) / r.height) * H;
      const mu = Math.round(((sx - OX) / UNIT) * 2) / 2;
      const hpx = Math.max(20, OY - sy);
      move(id, mu, nearestVar((KPX / hpx) ** 2));
    },
    onPointerUp: () => setActive(null),
    onPointerCancel: () => setActive(null),
    onKeyDown: (e) => {
      const [mu, v] = s[id];
      const i = VARS.indexOf(v);
      const k = {
        ArrowLeft: [mu - 0.5, v], ArrowRight: [mu + 0.5, v],
        ArrowUp: [mu, VARS[Math.max(0, i - 1)]], ArrowDown: [mu, VARS[Math.min(VARS.length - 1, i + 1)]],
      }[e.key];
      if (!k) return;
      e.preventDefault();
      move(id, k[0], k[1]);
    },
  });
  const [m1, v1] = s.p, [z, r] = s.m;
  const K = v1 / (v1 + r);
  const mu = m1 + K * (z - m1);
  const v = (1 - K) * v1;
  const trust = K > 0.5 ? t.trust.m : K < 0.5 ? t.trust.p : t.trust.e;
  const note = (
    <>
      <div><span className="nf-k1">μ⁻ = {fmt(m1)}, P⁻ = {fmt(v1)}</span></div>
      <div><span className="nf-k2">z = {fmt(z)}, R = {fmt(r)}</span></div>
      <div>K = {fmt(v1)} / ({fmt(v1)} + {fmt(r)}) = <b>{fmt(K, 3)}</b></div>
      <div>μ = {fmt(m1)} + {fmt(K, 3)}·({fmt(z)} − {fmt(m1)}) = <b>{fmt(mu, 3)}</b></div>
      <div>P = (1 − {fmt(K, 3)})·{fmt(v1)} = <b>{fmt(v, 3)}</b></div>
      <div className="nf-tag">K {fmt(K, 2)}: {trust}</div>
    </>
  );
  const ticks = [];
  for (let k = 0; k <= XMAX; k += 2) ticks.push(<g key={k}><line x1={X(k)} x2={X(k)} y1={OY} y2={OY + 6} className="nf-ax" /><text x={X(k)} y={OY + 24} className="nf-t">{k}</text></g>);
  // Labels sit above their peaks; one that would overlap a label already placed moves up.
  const labels = [];
  for (const l of [
    { x: X(mu), y: peakY(v) - 14, cls: 'nf-c4', txt: t.post },
    { x: X(z), y: peakY(r) - 18, cls: 'nf-c2', txt: t.mea },
    { x: X(m1), y: peakY(v1) - 18, cls: 'nf-c1', txt: t.pri },
  ]) {
    const w = l.txt.length * 9;
    while (labels.some((o) => Math.abs(o.x - l.x) < (w + o.txt.length * 9) / 2 + 6 && Math.abs(o.y - l.y) < 22)) l.y -= 22;
    labels.push(l);
  }
  const lab = (x, y, cls, txt) => <text key={txt} x={x} y={y} className={'nf-lab ' + cls} textAnchor="middle">{txt}</text>;
  return (
    <Frame title={t.title} hint={t.hint} note={note} noteBelow
      controls={<>
        <button type="button" className="nf-btn" onClick={() => setS(start)}>{t.reset}</button>
        <button type="button" className="nf-btn" onClick={() => setS({ p: [10, 4], m: [12, 9] })}>{t.noisy}</button>
        <button type="button" className="nf-btn" onClick={() => setS({ p: [10, 4], m: [12, 0.25] })}>{t.sharp}</button>
      </>}>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="nf-svg" role="img" aria-label={`prediction mean ${m1} variance ${v1}, measurement ${z} variance ${r}, posterior mean ${fmt(mu, 3)} variance ${fmt(v, 3)}`}>
        <line x1={X(0)} x2={X(XMAX)} y1={OY} y2={OY} className="nf-ax" />
        {ticks}
        <path d={curve(mu, v) + `L${X(XMAX)} ${OY}L${X(0)} ${OY}Z`} className="nf-fill4" />
        <path d={curve(m1, v1)} className="nf-cv nf-c1" />
        <path d={curve(z, r)} className="nf-cv nf-c2" />
        <path d={curve(mu, v)} className="nf-cv nf-cv4 nf-c4" />
        <line x1={X(mu)} x2={X(mu)} y1={OY} y2={peakY(v)} className="nf-c4 nf-dash" />
        {labels.map((l) => lab(l.x, l.y, l.cls, l.txt))}
        <Handle at={[X(m1), peakY(v1)]} label={t.pri} cls="nf-c1" h={handlers('p')} />
        <Handle at={[X(z), peakY(r)]} label={t.mea} cls="nf-c2" h={handlers('m')} />
      </svg>
    </Frame>
  );
}
