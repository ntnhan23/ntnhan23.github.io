import { useRef, useState } from 'react';

// Shared logic for the draggable figures (Plane.jsx has the drawing pieces).
export const fmt = (v, d = 2) => {
  const r = Number(v.toFixed(d));
  return (r < 0 ? '−' : '') + Math.abs(r);
};

// Give xr, yr and unit: the picture is then exactly the plane plus `pad`, with no blank margin.
export function usePlane({ xr, yr, unit, pad = 26 }) {
  const ref = useRef(null);
  const w = (xr[1] - xr[0]) * unit + 2 * pad, h = (yr[1] - yr[0]) * unit + 2 * pad;
  const ox = pad - xr[0] * unit, oy = pad + yr[1] * unit;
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

