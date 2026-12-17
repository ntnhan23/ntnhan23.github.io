// Snow over the hero street in the winter months (lighter by day), drawn on one canvas.
//
// Flakes come in depths: far ones are small, dim and slow, near ones are big, bright and
// sway more; a few of the nearest are real six-armed crystals that turn as they fall. The
// wind from the street script pushes all of them, the near ones most.
// Near flakes land on the road and build up into lumps (a height map along the road). The
// plow's blade scrapes the lumps it passes into a heap that it pushes along, throwing up a
// spray; behind it the road is clear until new snow settles.
//
// The canvas is redrawn only while the street's own frame loop runs (hero on screen, tab
// visible, motion allowed), so it costs nothing when it is out of sight.

const TAU = Math.PI * 2;
const BIN = 5; // px of road per height cell

function sprite(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  return c;
}

// a soft round flake
const dot = () => sprite(48, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)');
  r.addColorStop(0.35, 'rgba(244,247,255,.95)');
  r.addColorStop(0.6, 'rgba(230,238,255,.35)');
  r.addColorStop(1, 'rgba(230,238,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, s, s);
});

// a six-armed crystal with little branches
const crystal = () => sprite(64, (g, s) => {
  g.translate(s / 2, s / 2);
  g.strokeStyle = 'rgba(244,248,255,.95)';
  g.lineCap = 'round';
  g.shadowColor = 'rgba(200,220,255,.9)';
  g.shadowBlur = 4;
  for (let i = 0; i < 6; i++) {
    g.save();
    g.rotate((i * TAU) / 6);
    g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke();
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -11); g.lineTo(-7, -17); g.moveTo(0, -11); g.lineTo(7, -17);
    g.moveTo(0, -19); g.lineTo(-5, -24); g.moveTo(0, -19); g.lineTo(5, -24);
    g.stroke();
    g.restore();
  }
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(0, 0, 3.4, 0, TAU); g.fill();
});

export function makeSnowfall(host) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hsnow';
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);
  const g = canvas.getContext('2d');
  const DOT = dot();
  const STAR = crystal();

  let W = 0;
  let H = 0;
  let dpr = 1;
  let ground = 0; // the back edge of the road: far flakes melt into the street here
  let base = 0; // the near edge of the road, where the lumps sit
  let maxH = 12; // tallest lump, px
  let unit = 1; // px per street unit
  let flakes = [];
  let h = new Float32Array(0); // lump height per cell
  let heap = 0; // snow carried in front of the blade, px²
  let spray = [];
  let blade = null; // { x, v } blade front in px and its speed, or null when no plow
  // the lying snow changes slowly: it is drawn on its own layer, at most ~20 times a second
  const layer = document.createElement('canvas');
  const lg = layer.getContext('2d');
  let dirty = true;
  let slump = 0;
  let since = 1;
  let fillLumps = null;
  let fillHeap = null;
  // while the page is flung the flakes keep moving but are not drawn
  let lastY = window.scrollY;
  let lastT = performance.now();
  let flung = 0;
  const onScroll = () => {
    const now = performance.now();
    const v = Math.abs(window.scrollY - lastY) / Math.max(1, now - lastT) * 1000;
    lastY = window.scrollY; lastT = now;
    if (v > 700) flung = now + 160;
  };
  addEventListener('scroll', onScroll, { passive: true });
  let t = 0;
  let seed = 20261216;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  const spawn = (f, top) => {
    const z = 0.22 + rnd() * 0.78; // depth: 0 far, 1 near
    f.z = z;
    f.x = rnd() * (W + 120) - 60;
    f.y = top ? rnd() * H : -10 - rnd() * 40;
    f.r = 0.7 + 2.9 * z * z;
    f.vy = 12 + 46 * z;
    f.sw = 6 + 26 * z; // sway, px/s
    f.fr = 0.5 + rnd() * 1.1;
    f.ph = rnd() * TAU;
    f.a = 0.3 + 0.65 * z;
    f.star = z > 0.82 && rnd() < 0.3;
    f.rot = rnd() * TAU;
    f.spin = (rnd() - 0.5) * 1.6;
    f.near = z > 0.5; // near ones land on the road and pile up
    return f;
  };

  // A clump where a flake lands: a soft bump a few cells wide.
  const settle = (x, r, much = 0.5) => {
    const c = Math.round(x / BIN);
    const span = Math.max(2, Math.round((r * 3.2) / BIN));
    const top = (1.4 + r * 1.3) * (0.7 + rnd() * 0.6);
    for (let i = -span; i <= span; i++) {
      const j = c + i;
      if (j < 0 || j >= h.length) continue;
      const w = Math.cos(((i / (span + 1)) * Math.PI) / 2);
      h[j] = Math.min(maxH, h[j] + top * w * w * much);
    }
    dirty = true;
  };

  const resize = (w, hh, lane) => {
    W = Math.max(1, Math.round(w));
    H = Math.max(1, Math.round(hh));
    ground = lane.ground;
    base = lane.base;
    unit = lane.unit;
    maxH = Math.max(6, 15 * unit);
    dpr = Math.min(window.devicePixelRatio || 1, 1.25); // soft flakes need no more, and it keeps the layer light
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    layer.width = canvas.width;
    layer.height = canvas.height;
    fillLumps = null;
    fillHeap = null;
    dirty = true;
    const n = Math.round(Math.min(190, Math.max(60, (W * H) / 9500)));
    while (flakes.length < n) flakes.push(spawn({}, true));
    flakes.length = n;
    // the road starts out with snow already lying in lumps
    const old = h;
    h = new Float32Array(Math.ceil(W / BIN) + 2);
    if (old.length) {
      for (let i = 0; i < h.length; i++) h[i] = old[Math.min(old.length - 1, Math.floor((i * old.length) / h.length))];
    } else {
      for (let k = 0; k < h.length / 2; k++) settle(rnd() * W, 1.4 + rnd() * 3, 0.9);
    }
  };

  const plow = (x, v) => { blade = x === null ? null : { x, v }; };

  const step = (dt, wind) => {
    t += dt;
    const push = wind * 90;
    for (const f of flakes) {
      f.y += f.vy * dt;
      f.x += (push * f.z + Math.sin(t * f.fr + f.ph) * f.sw) * dt;
      f.rot += f.spin * dt;
      if (f.x < -80) f.x += W + 160;
      else if (f.x > W + 80) f.x -= W + 160;
      if (f.near) {
        const j = Math.round(f.x / BIN);
        const lie = base - (j >= 0 && j < h.length ? h[j] : 0) - f.r * 0.4;
        if (f.y >= lie) {
          if (f.x > 0 && f.x < W && !(blade && Math.abs(f.x - blade.x) < 18)) settle(f.x, f.r);
          spawn(f, false);
        }
      } else if (f.y > ground + (base - ground) * f.z * 1.6) {
        spawn(f, false);
      }
    }
    // lumps slump a little into each other, never flat
    slump += dt;
    if (slump > 0.3) {
      for (let i = 1; i < h.length - 1; i++) h[i] += (h[i - 1] + h[i + 1] - 2 * h[i]) * Math.min(0.5, slump * 0.6);
      slump = 0;
      dirty = true;
    }
    // the blade scrapes every cell it passes into the heap in front of it
    if (blade) {
      const end = Math.min(h.length - 1, Math.floor(blade.x / BIN));
      for (let j = Math.max(0, end - 14); j <= end; j++) {
        if (h[j] > 0.05) { heap += h[j] * BIN; h[j] = 0; dirty = true; }
      }
      const moving = blade.v > 1 && blade.x > -40 && blade.x < W + 40;
      // the heap spills over the top as spray, and is never taller than the blade
      const spill = moving ? Math.min(heap, (heap * 0.35 + 6) * dt) : 0;
      heap = Math.max(0, Math.min(heap - spill, 900 * unit));
      if (moving) {
        const n = Math.min(6, Math.round(spill / 3 + rnd() * 1.6));
        for (let i = 0; i < n; i++) {
          spray.push({
            x: blade.x + 4 + rnd() * 10, y: base - 8 * unit - rnd() * 14 * unit,
            vx: blade.v * (0.6 + rnd() * 1.2) + 10, vy: -(40 + rnd() * 110) * unit,
            r: 0.8 + rnd() * 2.2, life: 0, end: 0.5 + rnd() * 0.7,
          });
        }
      }
      if (blade.x > W + 60 || blade.x < -60) heap = 0;
    } else heap = 0;
    for (const p of spray) {
      p.life += dt;
      p.vy += 300 * unit * dt;
      p.vx *= 1 - dt * 1.5;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y > base) { p.y = base; p.life = p.end; settle(p.x, p.r * 0.6); }
    }
    spray = spray.filter((p) => p.life < p.end);
    if (spray.length > 240) spray.splice(0, spray.length - 240);
  };

  const lumps = (g) => {
    // the snow lying on the road: one filled shape along the height map, lit from above
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, base - maxH * 2 - 4, W, maxH * 2 + 10);
    g.beginPath();
    g.moveTo(-2, base + 2);
    let px = 0;
    let py = base - h[0];
    g.lineTo(px, py);
    for (let i = 1; i < h.length; i++) {
      const x = i * BIN;
      const y = base - h[i];
      g.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
      px = x; py = y;
    }
    g.lineTo(W + 2, py);
    g.lineTo(W + 2, base + 2);
    g.closePath();
    if (!fillLumps) {
      fillLumps = g.createLinearGradient(0, base - maxH, 0, base + 2);
      fillLumps.addColorStop(0, '#FFFFFF');
      fillLumps.addColorStop(0.55, '#EEF2FE');
      fillLumps.addColorStop(1, '#CDD7F2');
    }
    g.fillStyle = fillLumps;
    g.fill();
    g.strokeStyle = 'rgba(190,204,240,.7)';
    g.lineWidth = 1;
    g.stroke();
  };

  const pile = () => {
    if (!blade || heap < 4) return;
    // the heap rides in front of the blade
    const tall = Math.min(maxH * 1.9, Math.sqrt(heap) * 0.85);
    const wide = tall * 2.4 + 6;
    const x0 = blade.x - 2;
    g.beginPath();
    g.moveTo(x0, base + 1);
    g.bezierCurveTo(x0, base - tall * 1.1, x0 + wide * 0.45, base - tall * 1.05, x0 + wide * 0.62, base - tall * 0.62);
    g.bezierCurveTo(x0 + wide * 0.78, base - tall * 0.42, x0 + wide, base - tall * 0.2, x0 + wide + 4, base + 1);
    g.closePath();
    if (!fillHeap) {
      fillHeap = g.createLinearGradient(0, base - maxH * 1.9, 0, base);
      fillHeap.addColorStop(0, '#FAFCFF');
      fillHeap.addColorStop(1, '#C9D4F0');
    }
    g.fillStyle = fillHeap;
    g.fill();
    g.strokeStyle = 'rgba(170,186,228,.6)';
    g.stroke();
  };

  const draw = (dt = 0.016) => {
    since += dt;
    if (performance.now() < flung) return;
    if (dirty && since > 0.05) { lumps(lg); dirty = false; since = 0; }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    // far and middle flakes first, then the road snow, then the near flakes over it
    // by day it is a light snow: every other flake only
    const step = document.documentElement.classList.contains('t-day') ? 2 : 1;
    for (let i = 0; i < flakes.length; i += step) if (!flakes[i].near) flake(flakes[i]);
    g.globalAlpha = 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(layer, 0, 0);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    pile();
    for (const p of spray) {
      g.globalAlpha = Math.max(0, 1 - p.life / p.end) * 0.95;
      const s = p.r * 4;
      g.drawImage(DOT, p.x - s / 2, p.y - s / 2, s, s);
    }
    for (let i = 0; i < flakes.length; i += step) if (flakes[i].near) flake(flakes[i]);
    g.globalAlpha = 1;
  };

  function flake(f) {
    let a = f.a;
    if (!f.near) {
      // far flakes fade as they reach the street
      const end = ground + (base - ground) * f.z * 1.6;
      if (f.y > end - 30) a *= Math.max(0, (end - f.y) / 30);
    }
    if (f.y < 0) a *= Math.max(0, 1 + f.y / 30);
    if (a <= 0.01) return;
    g.globalAlpha = a;
    if (f.star) {
      const s = f.r * 6.2;
      g.save();
      g.translate(f.x, f.y);
      g.rotate(f.rot);
      g.drawImage(STAR, -s / 2, -s / 2, s, s);
      g.restore();
    } else {
      const s = f.r * 4.2;
      g.drawImage(DOT, f.x - s / 2, f.y - s / 2, s, s);
    }
  }

  const show = (on) => { canvas.style.display = on ? '' : 'none'; };
  const remove = () => { removeEventListener('scroll', onScroll); canvas.remove(); };
  return { resize, step, draw, plow, show, remove };
}
