import { useRef, useState, useSyncExternalStore } from 'react';
import { Frame } from './Plane';
import { fmt } from './drag';

// Slide a 3×3 kernel over a 7×7 image (no padding, stride 1, so the output is 5×5).
// Drag the window, or click a pixel, to see the nine products that make one output value.
const T = {
  vi: { title: 'Trượt kernel trên ảnh', hint: 'kéo khung vàng trên ảnh, hoặc bấm một ô', input: 'ảnh 7×7', output: 'kết quả 5×5', sum: 'tổng', at: (r, c) => `tâm (${r + 1}, ${c + 1}) của ảnh → ô (${r}, ${c}) của kết quả` },
  en: { title: 'Slide a kernel over an image', hint: 'drag the gold window on the image, or click a pixel', input: '7×7 image', output: '5×5 result', sum: 'sum', at: (r, c) => `centre (${r + 1}, ${c + 1}) of the image → cell (${r}, ${c}) of the result` },
};
const IMG = [
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 9, 9, 9, 1, 1],
  [1, 1, 9, 9, 9, 1, 1],
  [1, 1, 9, 9, 9, 1, 1],
  [1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1],
];
const KERNELS = [
  { id: 'box', name: 'Box', k: [[1, 1, 1], [1, 1, 1], [1, 1, 1]], s: 9 },
  { id: 'gauss', name: 'Gaussian', k: [[1, 2, 1], [2, 4, 2], [1, 2, 1]], s: 16 },
  { id: 'sx', name: 'Edge x', k: [[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]], s: 1 },
  { id: 'sy', name: 'Edge y', k: [[-1, -2, -1], [0, 0, 0], [1, 2, 1]], s: 1 },
  { id: 'lap', name: 'Laplacian', k: [[0, 1, 0], [1, -4, 1], [0, 1, 0]], s: 1 },
  { id: 'sharp', name: 'Sharpen', k: [[0, -1, 0], [-1, 5, -1], [0, -1, 0]], s: 1 },
];
const C = 38;
// Wide: image left, result right. Narrow screens: result under the image, so cells stay readable.
const WIDE = { IX: 14, IY: 40, OX: 400, OY: 78, W: 640, H: 316 };
const TALL = { IX: 17, IY: 34, OX: 55, OY: 360, W: 300, H: 560 };
const Q = '(max-width: 640px)';
const subscribe = (cb) => { const m = matchMedia(Q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb); };
const useNarrow = () => useSyncExternalStore(subscribe, () => matchMedia(Q).matches, () => false);

function apply(k, s) {
  const out = [];
  for (let r = 0; r < 5; r++) {
    const row = [];
    for (let c = 0; c < 5; c++) {
      let v = 0;
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) v += k[i][j] * IMG[r + i][c + j];
      row.push(v / s);
    }
    out.push(row);
  }
  return out;
}
// grey for the image (1 dark, 9 light); results: light = large positive, dark = large negative
const grey = (v, lo, hi) => {
  const t = hi === lo ? 0.5 : (v - lo) / (hi - lo);
  const g = Math.round(30 + t * 215);
  return `rgb(${g},${g},${Math.min(255, g + 8)})`;
};

export default function Conv({ lang = 'vi' }) {
  const t = T[lang] || T.vi;
  const [kid, setKid] = useState('sx');
  const [at, setAt] = useState([1, 1]); // top-left of the window, 0..4
  const [drag, setDrag] = useState(false);
  const ref = useRef(null);
  const narrow = useNarrow();
  const { IX, IY, OX, OY, W, H } = narrow ? TALL : WIDE;
  const K = KERNELS.find((x) => x.id === kid);
  const out = apply(K.k, K.s);
  const flat = out.flat();
  const lo = Math.min(...flat), hi = Math.max(...flat);
  const pick = (e) => {
    const r = ref.current.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W, y = ((e.clientY - r.top) / r.height) * H;
    let col, row;
    if (x >= OX && x < OX + 5 * C && y >= OY && y < OY + 5 * C) { col = Math.floor((x - OX) / C); row = Math.floor((y - OY) / C); }
    else { col = Math.floor((x - IX) / C) - 1; row = Math.floor((y - IY) / C) - 1; }
    setAt([Math.max(0, Math.min(4, row)), Math.max(0, Math.min(4, col))]);
  };
  const [r0, c0] = at;
  const terms = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) terms.push([K.k[i][j], IMG[r0 + i][c0 + j]]);
  const raw = terms.reduce((a, [k, v]) => a + k * v, 0);
  const shown = terms.filter(([k]) => k !== 0);
  const note = (
    <>
      <div>{shown.map(([k, v], n) => <span key={n}>{n ? (k < 0 ? ' − ' : ' + ') : (k < 0 ? '−' : '')}{Math.abs(k) === 1 ? '' : Math.abs(k) + '·'}{v}</span>)}</div>
      <div>{t.sum} = {fmt(raw)}{K.s > 1 && <>, {fmt(raw)} / {K.s} = <b>{fmt(raw / K.s)}</b></>}{K.s === 1 && <> → <b>{fmt(raw)}</b></>}</div>
      <div className="nf-tag">{t.at(r0, c0)}</div>
    </>
  );
  const onKey = (e) => {
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (!d) return;
    e.preventDefault();
    setAt(([r, c]) => [Math.max(0, Math.min(4, r + d[0])), Math.max(0, Math.min(4, c + d[1]))]);
  };
  return (
    <Frame title={t.title} hint={t.hint} note={note} noteBelow
      controls={KERNELS.map((x) => (
        <button key={x.id} type="button" className={'nf-btn' + (x.id === kid ? ' on' : '')} aria-pressed={x.id === kid} onClick={() => setKid(x.id)}>{x.name}</button>
      ))}>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} className="nf-svg" role="img" tabIndex={0} onKeyDown={onKey}
        aria-label={`${K.name}, window at row ${r0 + 1}, column ${c0 + 1}, result ${fmt(raw / K.s)}`}
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); setDrag(true); pick(e); }}
        onPointerMove={(e) => drag && pick(e)} onPointerUp={() => setDrag(false)} onPointerCancel={() => setDrag(false)}>
        <text x={IX + 3.5 * C} y={IY - 14} className="nf-t">{t.input}</text>
        <text x={OX + 2.5 * C} y={OY - 14} className="nf-t">{t.output}</text>
        {IMG.map((row, r) => row.map((v, c) => (
          <g key={`i${r}${c}`}>
            <rect x={IX + c * C} y={IY + r * C} width={C} height={C} fill={grey(v, 1, 9)} className="nf-px" />
            <text x={IX + c * C + C / 2 + 4} y={IY + r * C + C / 2 + 10} className={'nf-pv' + (v > 5 ? ' dk' : '')}>{v}</text>
          </g>
        )))}
        {K.k.map((row, i) => row.map((k, j) => (
          <g key={`k${i}${j}`}>
            <rect x={IX + (c0 + j) * C + 2} y={IY + (r0 + i) * C + 2} width={String(k).length * 6.5 + 6} height={13} rx={3} className="nf-kb" />
            <text x={IX + (c0 + j) * C + 5} y={IY + (r0 + i) * C + 12} className="nf-kv">{k}</text>
          </g>
        )))}
        <rect x={IX + c0 * C} y={IY + r0 * C} width={3 * C} height={3 * C} className="nf-win" />
        {narrow ? (
          <path d={`M${W / 2} ${IY + 7 * C + 12}v${OY - IY - 7 * C - 50}m-7 -8l7 8l7 -8`} className="nf-ax" fill="none" />
        ) : (
          <path d={`M${IX + 7 * C + 22} ${IY + 3.5 * C}H${OX - 26}m-8 -7l8 7l-8 7`} className="nf-ax" fill="none" />
        )}
        {out.map((row, r) => row.map((v, c) => (
          <g key={`o${r}${c}`}>
            <rect x={OX + c * C} y={OY + r * C} width={C} height={C} fill={grey(v, lo, hi)} className="nf-px" />
            <text x={OX + c * C + C / 2} y={OY + r * C + C / 2 + 5} className={'nf-pv sm' + ((v - lo) / (hi - lo || 1) > 0.55 ? ' dk' : '')}>{fmt(v, 1)}</text>
          </g>
        )))}
        <rect x={OX + c0 * C} y={OY + r0 * C} width={C} height={C} className="nf-win" />
      </svg>
    </Frame>
  );
}
