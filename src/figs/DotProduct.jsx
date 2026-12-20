import { useState } from 'react';
import { Grid, Arrow, Handle, Frame } from './Plane';
import { usePlane, useDrag, fmt } from './drag';

const T = {
  vi: { title: 'Kéo đầu mũi tên a và b', hint: 'kéo hoặc dùng phím mũi tên', same: 'cùng phía', ortho: 'vuông góc (orthogonal)', opp: 'ngược phía', reset: 'Về (3, 1) và (1, 2)', perp: 'Thử vuông góc' },
  en: { title: 'Drag the heads of a and b', hint: 'drag, or use the arrow keys', same: 'same side', ortho: 'orthogonal', opp: 'opposite sides', reset: 'Back to (3, 1) and (1, 2)', perp: 'Try orthogonal' },
};
const XR = [-4, 5], YR = [-3, 4];

export default function DotProduct({ lang = 'vi' }) {
  const t = T[lang] || T.vi;
  const [v, setV] = useState({ a: [3, 1], b: [1, 2] });
  const pl = usePlane({ xr: XR, yr: YR, unit: 46 });
  const { handlers, clamp } = useDrag(pl, (id, x, y, d) => setV((s) => {
    const p = d ? [clamp(s[id][0] + d[0], XR), clamp(s[id][1] + d[1], YR)] : [x, y];
    if (p[0] === 0 && p[1] === 0) return s;
    return { ...s, [id]: p };
  }), { step: 1, xr: XR, yr: YR });
  const [a1, a2] = v.a, [b1, b2] = v.b;
  const dot = a1 * b1 + a2 * b2;
  const na = Math.hypot(a1, a2), nb = Math.hypot(b1, b2);
  const cos = dot / (na * nb);
  const th = (Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI;
  const kind = dot > 0 ? t.same : dot === 0 ? t.ortho : t.opp;
  // angle arc
  const A1 = Math.atan2(a2, a1), A2 = Math.atan2(b2, b1);
  let dA = A2 - A1; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI;
  const r = 34, O = pl.P(0, 0);
  const p1 = [O[0] + r * Math.cos(A1), O[1] - r * Math.sin(A1)], p2 = [O[0] + r * Math.cos(A1 + dA), O[1] - r * Math.sin(A1 + dA)];
  const mid = A1 + dA / 2;
  // a label beside the head; near the right edge it goes on the left so it is never cut off
  const tag = ([x, y], txt, cls) => { const left = x > pl.w - 90; return <text x={x + (left ? -16 : 16)} y={y + (y < 40 ? 26 : -12)} className={'nf-lab ' + cls} textAnchor={left ? 'end' : 'start'}>{txt}</text>; };
  const note = (
    <>
      <div>a · b = {fmt(a1)}·{fmt(b1)} + {fmt(a2)}·{fmt(b2)} = <b>{fmt(dot)}</b></div>
      <div>‖a‖ = {fmt(na, 3)}, ‖b‖ = {fmt(nb, 3)}</div>
      <div>cos θ = {fmt(cos, 3)}, θ ≈ {fmt(th, 1)}°</div>
      <div className="nf-tag">{kind}</div>
    </>
  );
  return (
    <Frame title={t.title} hint={t.hint} note={note}
      controls={<>
        <button type="button" className="nf-btn" onClick={() => setV({ a: [3, 1], b: [1, 2] })}>{t.reset}</button>
        <button type="button" className="nf-btn" onClick={() => setV({ a: [2, 1], b: [-1, 2] })}>{t.perp}</button>
      </>}>
      <svg ref={pl.ref} viewBox={`0 0 ${pl.w} ${pl.h}`} className="nf-svg" role="img" aria-label={`a = (${a1}, ${a2}), b = (${b1}, ${b2}), a · b = ${dot}`}>
        <Grid pl={pl} xr={XR} yr={YR} />
        <path d={`M${p1[0]} ${p1[1]}A${r} ${r} 0 0 ${dA > 0 ? 0 : 1} ${p2[0]} ${p2[1]}`} className="nf-arc" />
        <text x={O[0] + (r + 18) * Math.cos(mid)} y={O[1] - (r + 18) * Math.sin(mid) + 5} className="nf-lab nf-c3">{fmt(th, 0)}°</text>
        <Arrow from={O} to={pl.P(a1, a2)} cls="nf-c1" gap={10} />
        <Arrow from={O} to={pl.P(b1, b2)} cls="nf-c2" gap={10} />
        {tag(pl.P(a1, a2), `a (${a1}, ${a2})`, 'nf-c1')}
        {tag(pl.P(b1, b2), `b (${b1}, ${b2})`, 'nf-c2')}
        <Handle at={pl.P(a1, a2)} label="a" cls="nf-c1" h={handlers('a')} />
        <Handle at={pl.P(b1, b2)} label="b" cls="nf-c2" h={handlers('b')} />
      </svg>
    </Frame>
  );
}
