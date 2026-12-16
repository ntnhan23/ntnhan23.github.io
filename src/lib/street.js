// Life on the hero street: a vendor who really walks, wind from the pointer, and a sun and
// moon that can be pulled down behind the roofs to change day into night.
//
// The ideas come from github.com/JDhruv14/line-art-animation (a foot that is planted stays
// planted, loads swing as pendulums, the pointer is the wind, the sky can be dragged); the
// drawing and the code are this site's own. Everything that moves here is a small box of
// its own laid over the street, so the big street drawing is never redrawn for it.

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const glide = (s) => s * s * s * (10 - 15 * s + 6 * s * s); // starts and ends at rest
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const f1 = (n) => n.toFixed(1);

// ── the walk ───────────────────────────────────────────────────────────────────────────
// Units are the street drawing's own; the ground is y = 0 and up is negative.
const LEG = { period: 0.96, duty: 0.63, stride: 12, lift: 2, peel: 16, thigh: 12.5, shin: 12.5, ankle: 1.5, toe: 2.8 };
const REACH = (LEG.thigh + LEG.shin) * 0.984; // a planted leg stays a little bent
const HIP = -(LEG.ankle + REACH);
const SPEED = LEG.stride / (LEG.duty * LEG.period); // the planted foot slides back at exactly the pace of the walk

function turn(x, y, deg) {
  const r = (deg * Math.PI) / 180;
  return [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
}

// One foot at phase u of its cycle: on the ground for the first `duty` of it, in the air after.
function footAt(u, go, side) {
  u -= Math.floor(u);
  let ax;
  let ay = -LEG.ankle;
  let pitch;
  let planted = true;
  if (u < LEG.duty) {
    ax = LEG.stride / 2 - LEG.stride * (u / LEG.duty);
    pitch = LEG.peel * smooth(LEG.duty - 0.14, LEG.duty, u); // the heel peels off before the step
  } else {
    const s = (u - LEG.duty) / (1 - LEG.duty);
    ax = -LEG.stride / 2 + LEG.stride * glide(s);
    ay -= LEG.lift * Math.pow(Math.sin(Math.PI * s), 1.2);
    pitch = LEG.peel * Math.pow(1 - smooth(0, 0.55, s), 1.4);
    planted = false;
  }
  if (go < 1) { // slowing to a stop: the feet come together
    ax = side * 1.4 + (ax - side * 1.4) * go;
    ay = -LEG.ankle + (ay + LEG.ankle) * go;
    pitch *= go;
    planted = planted || go < 0.5;
  }
  // the foot turns about its toe
  let toe;
  if (u < LEG.duty) {
    toe = [ax + LEG.toe, 0];
    const [dx, dy] = turn(-LEG.toe, -LEG.ankle, pitch);
    ax = toe[0] + dx;
    ay = toe[1] + dy;
  } else {
    const [dx, dy] = turn(-LEG.toe, -LEG.ankle, pitch);
    toe = [ax - dx, ay - dy];
  }
  const [hx, hy] = turn(-LEG.toe - 1.3, 0, pitch);
  return { ax, ay, toe, heel: [toe[0] + hx, toe[1] + hy], planted };
}

function kneeOf(hy, f) {
  const dx = f.ax;
  const dy = f.ay - hy;
  const d = Math.min(Math.hypot(dx, dy), LEG.thigh + LEG.shin - 0.01);
  const bend = Math.acos(clamp((LEG.thigh * LEG.thigh + d * d - LEG.shin * LEG.shin) / (2 * LEG.thigh * d), -1, 1));
  const aim = Math.atan2(dy, dx);
  const a = [Math.cos(aim + bend) * LEG.thigh, hy + Math.sin(aim + bend) * LEG.thigh];
  const b = [Math.cos(aim - bend) * LEG.thigh, hy + Math.sin(aim - bend) * LEG.thigh];
  return a[0] > b[0] ? a : b; // knees bend forward
}

function pose(phase, go) {
  const feet = [footAt(phase, go, 1), footAt(phase + 0.5, go, -1)];
  let hy = HIP;
  // the hip sits where every planted leg can still reach it: lowest with both feet down
  feet.forEach((f) => { if (f.planted) hy = Math.max(hy, f.ay - Math.sqrt(Math.max(1, REACH * REACH - f.ax * f.ax))); });
  return { hy, feet, knees: feet.map((f) => kneeOf(hy, f)) };
}

// A weight on a cord. `push` is whatever is driving it this frame.
function pendulum(k, c) {
  const p = { a: 0, v: 0, step(push, dt) { p.v += (-k * p.a + push - c * p.v) * dt; p.a += p.v * dt; p.a = clamp(p.a, -1, 1); } };
  return p;
}
function spring(k, c, x = 0) {
  const s = { x, v: 0, step(to, dt) { s.v += (k * (to - s.x) - c * s.v) * dt; s.x += s.v * dt; } };
  return s;
}

const SIZE = 1.22; // she is drawn a little larger than the street's scale, to read against the houses

const SAY = ['bánh mì, still warm!', 'two for the road?', 'careful, wet paint.', 'good luck debugging!'];

export const vendorHtml = `<div class="vend" aria-hidden="true"><svg viewBox="-46 -82 92 86" width="92" height="86">
<path class="v-l v-far" data-p="leg1"/><path class="v-l v-far" data-p="foot1"/>
<g data-p="bk1"><path class="v-l" d="M0 0L-6 19M0 0L6 19"/><path class="v-f" d="M-8.500 19H8.500L6.500 27.500H-6.500Z"/><path class="v-l" d="M-5.500 19q5.500-8 11 0M0 13v-2.200"/></g>
<path class="v-l v-far" data-p="arm1"/>
<path class="v-f" data-p="body"/>
<path class="v-l" data-p="leg0"/><path class="v-l" data-p="foot0"/>
<circle class="v-f" data-p="head" r="4.600"/>
<g data-p="hat"><path class="v-f v-hat" d="M-11.500 0L0 -9.500L11.500 0Z"/><path class="v-l" d="M-4 0q4 3 8 0" style="opacity:.6"/></g>
<path class="v-l v-pole" data-p="pole"/>
<g data-p="bk0"><path class="v-l" d="M0 0L-6 19M0 0L6 19"/><path class="v-f" d="M-8.500 19H8.500L6.500 27.500H-6.500Z"/><path class="v-f v-loaf" d="M-6 19q1.500-7.500 4 0M-2 19q2-9 4.500 0M2.500 19q1.500-7 3.500 0"/><circle class="v-lan" cx="0" cy="32" r="2.600"/></g>
<path class="v-l" data-p="arm0"/>
</svg><span class="vend-say hand"></span></div>`;

export const orbHtml = '<div class="orb" role="button" tabindex="0" aria-label="Pull the sun or the moon down behind the roofs to switch between day and night"><span class="orb-tip hand" aria-hidden="true">pull me down ↓</span></div>';

export function startStreet(hero, flipTheme) {
  const svg = hero.querySelector('svg[data-lamp]');
  const vend = hero.querySelector('.vend');
  const orb = hero.querySelector('.orb');
  if (!svg || !vend || !svg.getScreenCTM) return () => {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const part = {};
  vend.querySelectorAll('[data-p]').forEach((el) => { part[el.dataset.p] = el; });
  const say = vend.querySelector('.vend-say');
  const plow = hero.querySelector('.plow');
  const road = hero.querySelector('.wroad');
  const ahead = road && road.querySelector('.wr-new');
  const after = road && road.querySelector('.wr-old');
  const wheels = plow ? [...plow.querySelectorAll('.pw-wh')] : [];
  const honk = plow && plow.querySelector('.pw-say');
  const look = document.documentElement.classList;
  const wintry = () => look.contains('t-winter') && look.contains('t-night');
  const snow = hero.querySelector('.hsn');

  // Where the street's own units land on the page: k px per unit, origin at (ox, oy).
  let k = 1;
  let ox = 0;
  let oy = 0;
  let wide = 1600;
  let zoom = 1;
  const GROUND = 420;
  const ORB = [1392, 78, 30];
  const LANE = [459, 480]; // the near lane of the road, which the plow clears
  const WHEELS = 474; // where the plow's wheels meet it
  const map = () => {
    const m = svg.getScreenCTM();
    const r = hero.getBoundingClientRect();
    if (!m || !hero.offsetWidth) return;
    // The page may be drawn scaled (90% on laptop screens). What is measured here is in
    // window pixels and what is written to a style is in page pixels, so everything is
    // brought to page pixels by the ratio of the two widths of the same box.
    zoom = r.width / hero.offsetWidth || 1;
    k = m.a / zoom;
    ox = (m.e - r.left) / zoom;
    oy = (m.f - r.top) / zoom;
    wide = r.width / zoom;
    if (road) {
      road.style.top = f1(oy + LANE[0] * k) + 'px';
      road.style.height = f1((LANE[1] - LANE[0]) * k) + 'px';
      road.style.width = f1(wide) + 'px';
    }
    if (orb) {
      const size = (ORB[2] * 2 + 30) * k;
      orb.style.width = orb.style.height = f1(size) + 'px';
      orb.style.left = f1(ox + ORB[0] * k - size / 2) + 'px';
      orb.style.top = f1(oy + ORB[1] * k - size / 2) + 'px';
    }
  };

  // ── wind: a sweep of the pointer is a gust that dies down by itself ──────────────────
  let gust = 0;
  let wind = 0;
  let px = null;
  let pt = 0;
  const onPointer = (e) => {
    const now = performance.now();
    if (px !== null) gust = clamp(gust + ((e.clientX - px) / Math.max(8, now - pt)) * 0.7, -2.4, 2.4);
    px = e.clientX;
    pt = now;
    // the sky slides a little against the pointer (lib/site.js); the handle goes with it
    if (orb) orb.style.translate = `${f1(((e.clientX / innerWidth) * 2 - 1) * -30)}px 0`;
  };

  // ── the vendor ───────────────────────────────────────────────────────────────────────
  let x = 380;
  let phase = 0;
  let go = 1;
  let goTo = 1;
  let wave = 0; // seconds left of the greeting
  let said = 0;
  const load = [pendulum(26, 1.5), pendulum(26, 1.5)];
  const sag = [spring(120, 9), spring(120, 9)];
  const tip = spring(90, 9);
  let lastSnow = 0;

  const draw = (dt, t) => {
    const p = pose(phase, go);
    const bob = p.hy - HIP;
    const lean = wind * 1.2;
    const sh = [1.6 + lean * 0.4, p.hy - 18.5]; // shoulder
    for (let i = 0; i < 2; i++) {
      const f = p.feet[i];
      const kn = p.knees[i];
      part['leg' + i].setAttribute('d', `M0 ${f1(p.hy)}L${f1(kn[0])} ${f1(kn[1])}L${f1(f.ax)} ${f1(f.ay)}`);
      part['foot' + i].setAttribute('d', `M${f1(f.heel[0])} ${f1(f.heel[1])}L${f1(f.toe[0])} ${f1(f.toe[1])}`);
    }
    // the tunic hangs to mid thigh and opens with the stride
    const hem = p.hy + 6.5;
    const front = 4.2 + Math.max(p.knees[0][0], p.knees[1][0]) * 0.32;
    const back = -4.2 + Math.min(p.knees[0][0], p.knees[1][0]) * 0.32;
    part.body.setAttribute('d', `M${f1(sh[0] - 3.6)} ${f1(sh[1])}Q${f1(sh[0])} ${f1(sh[1] - 2.2)} ${f1(sh[0] + 3.6)} ${f1(sh[1])}L${f1(front)} ${f1(hem)}Q0 ${f1(hem + 1.6)} ${f1(back)} ${f1(hem)}Z`);
    part.head.setAttribute('cx', f1(sh[0] + 1));
    part.head.setAttribute('cy', f1(sh[1] - 6.6));
    part.hat.setAttribute('transform', `translate(${f1(sh[0] + 1)} ${f1(sh[1] - 8.8)}) rotate(${f1(tip.x + lean * 2)} -11 0)`);
    // the pole rides on the shoulder; its ends dip a beat late, and the loads swing under them
    const ends = [[sh[0] + 25, 0], [sh[0] - 25, 0]];
    for (let i = 0; i < 2; i++) {
      sag[i].step(bob * 2.4, dt);
      ends[i][1] = sh[1] - 1.2 + sag[i].x + 1.4;
      load[i].step(wind * 7 + Math.sin(phase * Math.PI * 4 + i * 1.3) * 2.2 * go, dt);
      part['bk' + i].setAttribute('transform', `translate(${f1(ends[i][0])} ${f1(ends[i][1])}) rotate(${f1(load[i].a * 42)})`);
    }
    part.pole.setAttribute('d', `M${f1(ends[1][0])} ${f1(ends[1][1])}Q${f1(sh[0])} ${f1(sh[1] - 4.2)} ${f1(ends[0][0])} ${f1(ends[0][1])}`);
    // one hand steadies the pole; the other swings, or waves when she has stopped for you
    part.arm0.setAttribute('d', `M${f1(sh[0])} ${f1(sh[1] + 1.5)}L${f1(sh[0] + 5.5)} ${f1(sh[1] + 5)}L${f1(sh[0] + 9)} ${f1(sh[1] - 1.6)}`);
    const sw = Math.sin(phase * Math.PI * 2) * 5 * go;
    const up = smooth(0, 0.35, wave) * smooth(0, 0.3, 2.6 - wave);
    const hand = [sh[0] - 1 - sw + up * (-5 + Math.sin(t * 11) * 2.4), sh[1] + 14 - up * 24];
    part.arm1.setAttribute('d', `M${f1(sh[0])} ${f1(sh[1] + 1.5)}L${f1((sh[0] + hand[0]) / 2 - 2.5 - up * 2)} ${f1((sh[1] + hand[1]) / 2 + 2 - up * 1)}L${f1(hand[0])} ${f1(hand[1])}`);
    const z = k * SIZE;
    vend.style.transform = `translate3d(${f1(ox + x * k - 46 * z)}px,${f1(oy + GROUND * k - 82 * z)}px,0) scale(${z.toFixed(3)})`;
  };

  // ── the snowplow (winter nights only) ────────────────────────────────────────────────
  // It drives the near lane left to right, scraping the snow ahead of its blade into a
  // pile, and the lane it leaves behind slowly whitens again; once off the street it waits
  // a few seconds and comes round again.
  const PLOW = { speed: 64, size: 1, wait: 5 };
  let plowX = null; // the plow's x, in street units; null until first placed
  let rest = 0; // seconds left of the wait between two runs
  let beep = 0;
  const drawPlow = () => {
    if (!plow) return;
    const z = k * PLOW.size;
    const from = (-90 - ox) / k;
    const to = (wide + 90 - ox) / k;
    const span = to - from;
    const done = rest > 0 ? 1 : clamp((plowX - from) / span, 0, 1);
    plow.style.transform = `translate3d(${f1(ox + plowX * k - 64 * z)}px,${f1(oy + WHEELS * k - 50 * z)}px,0) scale(${z.toFixed(3)})`;
    const turn = ((plowX / 6.4) * 57.3) % 360;
    wheels.forEach((w) => w.setAttribute('transform', `translate(${w.dataset.w === '0' ? -34 : 16} -6) rotate(${turn.toFixed(1)})`));
    if (ahead) ahead.style.transform = `translate3d(${f1(ox + (plowX + 50) * k)}px,0,0)`;
    if (after) after.style.opacity = (rest > 0 ? 0.35 + 0.65 * (1 - rest / PLOW.wait) : 0.35 * done).toFixed(3);
  };
  const stepPlow = (dt) => {
    if (!plow || !wintry()) return;
    const from = (-90 - ox) / k;
    const to = (wide + 90 - ox) / k;
    if (plowX === null) plowX = from + (to - from) * 0.18;
    if (rest > 0) {
      rest -= dt;
      if (rest <= 0) { rest = 0; plowX = from; }
    } else {
      plowX += PLOW.speed * dt;
      if (plowX > to) { plowX = to; rest = PLOW.wait; }
    }
    if (beep > 0) { beep -= dt; if (beep <= 0) plow.classList.remove('beep'); }
    drawPlow();
  };
  const toot = () => {
    if (!plow) return;
    beep = 1.8;
    plow.classList.add('beep');
  };

  let raf = 0;
  let last = 0;
  let seen = false;
  const frame = (now) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const t = now / 1000;
    const breeze = 0.18 * Math.sin(t * 0.21) + 0.1 * Math.sin(t * 0.67);
    gust += (breeze - gust) * (1 - Math.exp(-dt / 1.3));
    wind += (gust - wind) * (1 - Math.exp(-dt / 0.3));
    if (wave > 0) { wave -= dt; if (wave <= 0) { goTo = 1; say.classList.remove('on'); } }
    tip.step(wave > 1.5 ? -24 : 0, dt);
    go += (goTo - go) * (1 - Math.exp(-dt * 5));
    phase += (dt / LEG.period) * go;
    x += SPEED * SIZE * dt * go;
    const from = (-60 - ox) / k;
    const to = (wide + 60 - ox) / k;
    if (x > to) x = from;
    draw(dt, t);
    stepPlow(dt);
    if (snow && Math.abs(wind - lastSnow) > 0.02) { lastSnow = wind; snow.style.transform = `translate3d(${f1(wind * 22)}px,0,0)`; }
  };
  const run = (on) => {
    if (on && !raf && !calm) { last = performance.now(); raf = requestAnimationFrame(frame); }
    if (!on && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  const awake = () => run(seen && !document.hidden);

  const greet = () => {
    if (wave > 0) return;
    goTo = 0;
    wave = 2.6;
    say.textContent = SAY[said++ % SAY.length];
    say.classList.add('on');
  };

  // ── sun and moon: pull one down behind the roofs and the other comes up ──────────────
  let hold = null;
  const orbParts = () => {
    const day = document.documentElement.classList.contains('t-day');
    const lead = svg.querySelector(day ? '.sky > .d > circle' : '.sky > .n > .mo');
    return lead ? [lead, lead.nextElementSibling] : [];
  };
  const slide = (els, dx, dy, back) => els.forEach((el) => {
    el.style.transition = back ? 'transform .55s cubic-bezier(.3,1.5,.5,1)' : 'none';
    el.style.transform = dx || dy ? `translate(${f1(dx / k)}px,${f1(dy / k)}px)` : '';
  });
  const onDown = (e) => {
    if (e.button) return;
    hold = { x: e.clientX, y: e.clientY, els: orbParts(), dx: 0, dy: 0 };
    orb.setPointerCapture(e.pointerId);
    orb.classList.add('held');
  };
  const onDrag = (e) => {
    if (!hold) return;
    hold.dx = (e.clientX - hold.x) / zoom;
    hold.dy = (e.clientY - hold.y) / zoom;
    slide(hold.els, hold.dx, hold.dy, false);
    orb.style.transform = `translate3d(${hold.dx}px,${hold.dy}px,0)`;
    orb.classList.toggle('far', hold.dy > 80);
  };
  const onUp = () => {
    if (!hold) return;
    const h = hold;
    hold = null;
    orb.classList.remove('held', 'far');
    if (h.dy > 80) {
      flipTheme(orb);
      // the theme's own change sinks one and raises the other; let go of both
      orb.style.transform = '';
      setTimeout(() => { slide(h.els, 0, 0, false); h.els.forEach((el) => { el.style.transition = ''; }); }, 950);
    } else {
      slide(h.els, 0, 0, true);
      orb.style.transform = '';
      setTimeout(() => h.els.forEach((el) => { el.style.transition = ''; }), 600);
    }
  };
  const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipTheme(orb); } };

  map();
  draw(0.016, 0);
  if (plow) {
    // parked where it stands out, when motion is turned down or before the first frame
    plowX = 1180;
    drawPlow();
    plow.classList.add('on');
  }
  vend.classList.add('on');
  const remap = () => { map(); if (plowX !== null) drawPlow(); };
  const sized = 'ResizeObserver' in window ? new ResizeObserver(remap) : null;
  // the street sits under the headline, so it moves whenever the text above it reflows
  if (sized) { sized.observe(svg); sized.observe(hero); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(remap);
  addEventListener('resize', remap, { passive: true });
  const watch = 'IntersectionObserver' in window ? new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; awake(); }, { rootMargin: '80px 0px' }) : null;
  if (watch) watch.observe(svg); else { seen = true; awake(); }
  document.addEventListener('visibilitychange', awake);
  hero.addEventListener('pointermove', onPointer, { passive: true });
  vend.addEventListener('click', greet);
  if (plow) plow.addEventListener('click', toot);
  if (orb) {
    orb.addEventListener('pointerdown', onDown);
    orb.addEventListener('pointermove', onDrag);
    orb.addEventListener('pointerup', onUp);
    orb.addEventListener('pointercancel', onUp);
    orb.addEventListener('keydown', onKey);
  }

  return () => {
    run(false);
    if (sized) sized.disconnect();
    if (watch) watch.disconnect();
    removeEventListener('resize', remap);
    document.removeEventListener('visibilitychange', awake);
    hero.removeEventListener('pointermove', onPointer);
    vend.removeEventListener('click', greet);
    if (plow) plow.removeEventListener('click', toot);
    if (orb) {
      orb.removeEventListener('pointerdown', onDown);
      orb.removeEventListener('pointermove', onDrag);
      orb.removeEventListener('pointerup', onUp);
      orb.removeEventListener('pointercancel', onUp);
      orb.removeEventListener('keydown', onKey);
    }
  };
}
