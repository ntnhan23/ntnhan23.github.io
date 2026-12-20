import { useState } from 'react';
import { Grid, Arrow, Handle, Frame } from './Plane';
import { usePlane, useDrag, fmt } from './drag';

const T = {
  vi: { title: 'Kéo hai cột của M', hint: 'chấm xanh là M·(1, 0), chấm đỏ là M·(0, 1)', none: 'không có eigenvector thực: M xoay mọi hướng', reset: 'M = [[2, 1], [1, 2]]', edge: 'Một λ lớn (edge)', flat: 'Hai λ nhỏ (flat)', rot: 'Phép xoay', corner: 'corner', edgeW: 'edge', flatW: 'flat', nosym: 'Harris cần M đối xứng' },
  en: { title: 'Drag the two columns of M', hint: 'blue dot is M·(1, 0), red dot is M·(0, 1)', none: 'no real eigenvector: M turns every direction', reset: 'M = [[2, 1], [1, 2]]', edge: 'One large λ (edge)', flat: 'Two small λ (flat)', rot: 'Rotation', corner: 'corner', edgeW: 'edge', flatW: 'flat', nosym: 'Harris needs a symmetric M' },
};
const XR = [-3, 4], YR = [-3, 4];

export default function Eigen({ lang = 'vi' }) {
  const t = T[lang] || T.vi;
  const [m, setM] = useState({ c1: [2, 1], c2: [1, 2] });
  const pl = usePlane({ xr: XR, yr: YR, unit: 46 });
  const { handlers, clamp } = useDrag(pl, (id, x, y, d) => setM((s) => ({
    ...s, [id]: d ? [clamp(s[id][0] + d[0], XR), clamp(s[id][1] + d[1], YR)] : [x, y],
  })), { step: 0.5, xr: XR, yr: YR });
  const [a, c] = m.c1, [b, d] = m.c2;
  const tr = a + d, det = a * d - b * c, disc = tr * tr - 4 * det;
  const real = disc >= -1e-9;
  const l1 = real ? (tr + Math.sqrt(Math.max(0, disc))) / 2 : null;
  const l2 = real ? (tr - Math.sqrt(Math.max(0, disc))) / 2 : null;
  const R = det - 0.04 * tr * tr;
  const eig = (l) => {
    // (M - lI) v = 0
    if (Math.abs(b) > 1e-9) return [b, l - a];
    if (Math.abs(c) > 1e-9) return [l - d, c];
    return Math.abs(l - a) < 1e-9 ? [1, 0] : [0, 1];
  };
  const O = pl.P(0, 0);
  const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => pl.P(a * x + b * y, c * x + d * y));
  const line = (v, cls) => {
    const n = Math.hypot(v[0], v[1]);
    if (!n) return null;
    const u = [v[0] / n, v[1] / n], L = 9;
    return <line x1={pl.P(-u[0] * L, -u[1] * L)[0]} y1={pl.P(-u[0] * L, -u[1] * L)[1]} x2={pl.P(u[0] * L, u[1] * L)[0]} y2={pl.P(u[0] * L, u[1] * L)[1]} className={'nf-eig ' + cls} />;
  };
  const sym = b === c;
  const kind = Math.abs(tr) < 1.5 ? t.flatW : R < 0 ? t.edgeW : t.corner;
  const note = (
    <>
      <div>M = [[{fmt(a)}, {fmt(b)}], [{fmt(c)}, {fmt(d)}]]</div>
      <div>trace = {fmt(tr)}, det = {fmt(det)}</div>
      <div>{real ? <>λ₁ = {fmt(l1)}, λ₂ = {fmt(l2)}</> : t.none}</div>
      <div>R = det − 0.04·trace² = {fmt(R)} {sym ? <span className="nf-tag">{kind}</span> : <span className="nf-tag">{t.nosym}</span>}</div>
    </>
  );
  const set = (c1, c2) => () => setM({ c1, c2 });
  return (
    <Frame title={t.title} hint={t.hint} note={note} noteBelow
      controls={<>
        <button type="button" className="nf-btn" onClick={set([2, 1], [1, 2])}>{t.reset}</button>
        <button type="button" className="nf-btn" onClick={set([4, 0], [0, 0])}>{t.edge}</button>
        <button type="button" className="nf-btn" onClick={set([0.5, 0], [0, 0.5])}>{t.flat}</button>
        <button type="button" className="nf-btn" onClick={set([0, 1], [-1, 0])}>{t.rot}</button>
      </>}>
      <svg ref={pl.ref} viewBox={`0 0 ${pl.w} ${pl.h}`} className="nf-svg fit" role="img" aria-label={`M = [[${a}, ${b}], [${c}, ${d}]]`}>
        <Grid pl={pl} xr={XR} yr={YR} />
        <path d={'M' + [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => pl.P(x, y).join(' ')).join('L') + 'Z'} className="nf-sq0" />
        {real && line(eig(l1), 'nf-c3')}
        {real && Math.abs(l1 - l2) > 1e-9 && line(eig(l2), 'nf-c4')}
        <path d={'M' + sq.map((p) => p.join(' ')).join('L') + 'Z'} className="nf-sq" />
        <Arrow from={O} to={pl.P(a, c)} cls="nf-c1" gap={10} />
        <Arrow from={O} to={pl.P(b, d)} cls="nf-c2" gap={10} />
        <Handle at={pl.P(a, c)} label="M·(1, 0)" cls="nf-c1" h={handlers('c1')} />
        <Handle at={pl.P(b, d)} label="M·(0, 1)" cls="nf-c2" h={handlers('c2')} />
      </svg>
    </Frame>
  );
}
