import { useRef, useState } from 'react';

// Shared logic for the draggable figures (Plane.jsx has the drawing pieces).
export const fmt = (v, d = 2) => {
  const r = Number(v.toFixed(d));
  return (r < 0 ? '−' : '') + Math.abs(r);
};

// Give xr / yr (the grid ranges) and the plane is sized to them: the grid fills the picture,
// with `pad` px of plain paper around it (room for labels on the right).
export function usePlane({ w, h, unit, ox, oy, xr, yr, pad = {} }) {
  if (xr && yr) {
    const p = { l: 18, r: 60, t: 18, b: 18, ...pad };
    w = (xr[1] - xr[0]) * unit + p.l + p.r; h = (yr[1] - yr[0]) * unit + p.t + p.b;
    ox = p.l - xr[0] * unit; oy = p.t + yr[1] * unit;
  }
  const ref = useRef(null);
  const P = (x, y) => [ox + x * unit, oy - y * unit];
  const toWorld = (e) => {
    const r = ref.current.getBoundingClientRect();
    const sx = ((e.clientX - r.left) / r.width) * w;
    const sy = ((e.clientY - r.top) / r.height) * h;
    return [(sx - ox) / unit, (oy - sy) / unit];
  };
  return { ref, P, toWorld, w, h, unit, ox, oy };
}

// A round handle the reader drags; onMove gets world coordinates already snapped.
export function useDrag(pl, onMove, { step = 1, xr, yr }) {
  const [active, setActive] = useState(null);
  const clamp = (v, r) => Math.max(r[0], Math.min(r[1], v));
  const snap = (v) => Math.round(v / step) * step;
  const handlers = (id) => ({
    onPointerDown: (e) => { e.currentTarget.setPointerCapture(e.pointerId); setActive(id); },
    onPointerMove: (e) => {
      if (active !== id) return;
      const [x, y] = pl.toWorld(e);
      onMove(id, clamp(snap(x), xr), clamp(snap(y), yr));
    },
    onPointerUp: () => setActive(null),
    onPointerCancel: () => setActive(null),
    onKeyDown: (e) => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
      if (!d) return;
      e.preventDefault();
      onMove(id, null, null, [d[0] * step, d[1] * step]);
    },
  });
  return { active, handlers, clamp };
}

