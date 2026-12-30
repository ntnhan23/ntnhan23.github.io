// Shared pieces for the figures a reader can drag inside a post (notebook look:
// squared paper, a sticky-note readout, round handles). Values snap to the grid
// so every number on screen can be redone by hand.
export function Grid({ pl, xr, yr }) {
  const lines = [];
  for (let k = xr[0]; k <= xr[1]; k++) {
    const [x] = pl.P(k, 0);
    lines.push(<line key={'x' + k} x1={x} x2={x} y1={pl.P(0, yr[0])[1]} y2={pl.P(0, yr[1])[1]} className="nf-g" />);
    if (k) lines.push(<text key={'tx' + k} x={x} y={pl.oy + 18} className="nf-t">{k}</text>);
  }
  for (let k = yr[0]; k <= yr[1]; k++) {
    const [, y] = pl.P(0, k);
    lines.push(<line key={'y' + k} y1={y} y2={y} x1={pl.P(xr[0], 0)[0]} x2={pl.P(xr[1], 0)[0]} className="nf-g" />);
    if (k) lines.push(<text key={'ty' + k} x={pl.ox - 9} y={y + 5} className="nf-t" textAnchor="end">{k}</text>);
  }
  return (
    <g>
      {lines}
      <line x1={pl.P(xr[0], 0)[0]} x2={pl.P(xr[1], 0)[0]} y1={pl.oy} y2={pl.oy} className="nf-ax" />
      <line y1={pl.P(0, yr[0])[1]} y2={pl.P(0, yr[1])[1]} x1={pl.ox} x2={pl.ox} className="nf-ax" />
    </g>
  );
}

// gap: stop this many pixels before `to`, so a handle drawn there does not cover the head.
export function Arrow({ from, to, cls, width = 3, gap = 0 }) {
  const [x1, y1] = from;
  const a = Math.atan2(to[1] - y1, to[0] - x1);
  const L = Math.hypot(to[0] - x1, to[1] - y1) - gap;
  if (L < 6) return null;
  const x2 = x1 + L * Math.cos(a), y2 = y1 + L * Math.sin(a);
  const hd = Math.min(13, L * 0.4);
  const h1 = [x2 - hd * Math.cos(a - 0.42), y2 - hd * Math.sin(a - 0.42)];
  const h2 = [x2 - hd * Math.cos(a + 0.42), y2 - hd * Math.sin(a + 0.42)];
  return (
    <g className={cls}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={width} />
      <path d={`M${h1[0]} ${h1[1]}L${x2} ${y2}L${h2[0]} ${h2[1]}`} strokeWidth={width} fill="none" />
    </g>
  );
}

export function Handle({ at, label, cls, h }) {
  return (
    <g className={'nf-h ' + cls} {...h} tabIndex={0} role="slider" aria-label={label}>
      <circle cx={at[0]} cy={at[1]} r="18" className="nf-hit" />
      <circle cx={at[0]} cy={at[1]} r="8" className="nf-dot" />
    </g>
  );
}

export function Frame({ title, hint, note, children, controls, noteBelow = false }) {
  return (
    <div className="nf">
      <div className="nf-top">
        <span className="nf-title">{title}</span>
        {hint && <span className="nf-hint">{hint}</span>}
      </div>
      <div className="nf-paper">
        {note && !noteBelow && <div className="nf-note" aria-live="polite">{note}</div>}
        {children}
        {note && noteBelow && <div className="nf-note below" aria-live="polite">{note}</div>}
      </div>
      {controls && <div className="nf-ctl">{controls}</div>}
    </div>
  );
}

// A point label that stays inside the picture: it moves to the left of the point near the right edge
// and below it near the top.
export function Lab({ pl, at, cls, children }) {
  const [x, y] = pl.P(at[0], at[1]);
  const left = x > pl.w - 95, low = y < 30;
  return <text x={left ? x - 14 : x + 14} y={low ? y + 26 : y - 10} textAnchor={left ? 'end' : 'start'} className={'nf-lab ' + cls}>{children}</text>;
}

// The sentence under a step-by-step figure (useSteps.jsx).
export function Say({ tag, children }) {
  return <div className="jx-say" aria-live="polite"><b>{tag}</b><p>{children}</p></div>;
}
