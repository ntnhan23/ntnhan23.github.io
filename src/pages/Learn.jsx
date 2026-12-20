import { useEffect, useMemo, useRef, useState } from 'react';
import { BlogTop, BlogFoot } from '../components/BlogChrome';
import { SUBJECTS, BLANKS } from '../learn/subjects';
import { playOiia } from '../lib/oiia';

const TITLE = ['Class', 'notes,'];

// Line art, drawn by hand in the same pen as the street on the home page.
const PLANT = (
  <span className="lr-plant" aria-hidden="true">
    <svg className="lr-leaves" viewBox="0 0 90 96" width="90" height="96">
      <path d="M45 96C44 70 38 52 22 40" />
      <path d="M45 96C46 66 52 44 70 30" />
      <path d="M45 96C45 62 44 34 46 8" />
      <path className="lf" d="M22 40C8 40 2 28 4 16C18 16 26 26 22 40Z" />
      <path className="lf" d="M70 30C86 28 90 14 86 4C72 6 64 16 70 30Z" />
      <path className="lf" d="M46 8C36 12 32 24 36 36C48 34 52 20 46 8Z" />
      <path className="lf" d="M33 62C20 66 12 60 10 50C22 46 32 52 33 62Z" />
      <path className="lf" d="M56 56C68 58 76 52 78 42C66 38 57 46 56 56Z" />
    </svg>
    <svg className="lr-pot" viewBox="0 0 90 56" width="90" height="56">
      <path className="fl" d="M20 4H70V14H20Z" />
      <path className="fl" d="M24 14H66L61 54H29Z" />
      <path d="M30 26C40 30 50 30 60 26" />
    </svg>
  </span>
);

const COVER_ART = (
  <svg viewBox="0 0 120 96" width="132" height="106" aria-hidden="true">
    <path d="M8 50C28 20 92 20 112 50C92 80 28 80 8 50Z" />
    <circle cx="60" cy="50" r="19" />
    <circle className="pup" cx="60" cy="50" r="8" />
    <path d="M22 28L16 18M40 19L37 8M60 16V4M80 19L83 8M98 28L104 18" />
    <path className="dot" d="M96 74h7v7h-7zM104 74h7v7h-7zM104 82h7v7h-7zM9 8h7v7H9zM17 8h7v7h-7z" />
  </svg>
);

const CUP = (
  <svg className="lr-cup" viewBox="0 0 56 104" width="56" height="104" aria-hidden="true">
    <path d="M18 58L12 10l5-8l5 8L24 58" />
    <path d="M12 10h10" />
    <path className="pc" d="M30 58V18l4-10l4 10V58Z" />
    <path d="M30 18h8" />
    <path d="M42 58L47 22h7L48 58" />
    <path d="M45.500 34h6M44.500 44h5" />
    <path className="fl" d="M6 58H50L46 102H10Z" />
    <path d="M9 72H47" />
  </svg>
);

// A pendant lamp over the shelf. It hangs still until the pointer brushes past, then
// swings and settles like a real one: a damped pendulum, stepped only while it moves.
function Lamp({ shelf }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    const host = shelf.current;
    if (!el || !host || matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let a = 0.16, v = 0, raf = 0, last = 0, px = null, pt = 0;
    const step = (t) => {
      const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
      last = t;
      v += (-26 * a - 1.5 * v) * dt;
      a = Math.max(-0.5, Math.min(0.5, a + v * dt));
      el.style.transform = `rotate(${(a * 57.3).toFixed(2)}deg)`;
      host.style.setProperty('--lean', (a * 40).toFixed(2) + 'deg');
      raf = Math.abs(a) + Math.abs(v) > 0.002 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
    const move = (e) => {
      const now = performance.now();
      if (px !== null && now - pt < 80) {
        const r = el.getBoundingClientRect();
        const near = Math.abs(e.clientX - (r.left + r.width / 2)) < 170 && e.clientY < r.bottom + 60;
        if (near) { v = Math.max(-2, Math.min(2, v + Math.max(-0.6, Math.min(0.6, (e.clientX - px) / (now - pt) * 0.5)))); kick(); }
      }
      px = e.clientX; pt = now;
    };
    host.addEventListener('pointermove', move);
    kick();
    return () => { host.removeEventListener('pointermove', move); cancelAnimationFrame(raf); };
  }, [shelf]);
  return (
    <span className="lr-lamp" ref={ref} aria-hidden="true">
      <i className="lr-glow" />
      <svg viewBox="0 0 96 190" width="96" height="190">
        <path d="M48 0V132" />
        <path className="fl" d="M40 132H56L60 142H36Z" />
        <path className="sh" d="M36 142H60C76 146 88 160 90 178H6C8 160 20 146 36 142Z" />
        <path className="bulb" d="M38 178a10 10 0 0 0 20 0Z" />
      </svg>
    </span>
  );
}

// The shelf cat sleeps on two notebooks. A click wakes it for a moment: it lifts its head,
// opens its eyes, flicks an ear and its tail, says something, and goes back to sleep.
// One eye of the cat, from shut (o = 0, the sleepy arc) to wide open (o = 1). It is a
// single shape the whole way, two lids that part, so waking never swaps one drawing
// for another.
const eye = (cx, o) => {
  const w = 4 - 1.2 * o;
  return `M${cx - w} 78Q${cx} ${(81 - 9 * o).toFixed(2)} ${cx + w} 78Q${cx} ${(81 + 2.4 * o).toFixed(2)} ${cx - w} 78Z`;
};
const NECK = '74 94';
const EAR = '67 62';
const TAIL = '156 92';
const SAY = ['meow?', 'mrrp.', 'purr…', 'again?'];
const CX = 98; // the cat spins about this line
// Poke the cat this many times within PARTY ms and it spins to "u i a u i a".
const POKES = 5;
const PARTY = 2200;
// The dance: while the song sings the cat spins about one and a half turns a second,
// easing in and out so it ends facing you; in the pauses it sits and bobs.
const RATE = 1.6;
const spinAt = (t, sung) => {
  for (const [a, b] of sung) {
    if (t < a || t > b) continue;
    const n = Math.max(1, Math.round((b - a) * RATE));
    const x = (t - a) / (b - a);
    return { deg: 360 * n * (x - (0.5 * Math.sin(2 * Math.PI * x)) / (2 * Math.PI)), on: true };
  }
  return { deg: 0, on: false };
};

// The shelf cat. It sleeps until poked, then one loop moves every part from where it
// is: the head on a spring, the lids easing apart, the ear and the tail kicked like
// pendulums. The loop writes plain SVG attributes, so the drawing is repainted in
// place (a CSS animation would lift each part onto its own layer for the first frame,
// which showed as a hitch and a jump), and it stops once the cat is asleep again.
function Cat() {
  const ref = useRef(null);
  const poke = useRef(() => {});

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const q = (sel) => el.querySelector(sel);
    const head = q('.hd');
    const ear = q('.ear');
    const tail = q('.tl');
    const eyes = [[q('.e1'), 50], [q('.e2'), 66]];
    const glints = el.querySelectorAll('.gl');
    const meow = q('.lr-meow');
    const body = q('.ct');
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

    const lift = { x: 0, v: 0 };
    const flick = { x: 0, v: 0 };
    const wag = { x: 0, v: 0 };
    let open = 0;
    let until = 0;
    let blinkAt = 0;
    let kicks = [];
    let said = -1;
    let raf = 0;
    let last = 0;
    let timer = 0;
    let pokes = [];
    let party = null; // { at, len, sound }

    const draw = (now = 0) => {
      if (party && now >= party.at && now < party.at + party.len * 1000) {
        const t = (now - party.at) / 1000;
        const spin = spinAt(t, party.sung);
        const c = Math.cos((spin.deg * Math.PI) / 180);
        const hop = spin.on ? -7 * Math.abs(Math.sin(t * Math.PI * 2.6)) : -2 * Math.abs(Math.sin(t * Math.PI * 3));
        // a turn about the upright axis, seen from the front: the cat narrows to a
        // line and comes back mirrored, like a card on a spindle
        body.setAttribute('transform', `translate(${CX} ${hop.toFixed(2)}) scale(${(Math.sign(c) * Math.max(0.04, Math.abs(c))).toFixed(3)} 1) translate(${-CX} 0)`);
      } else body.removeAttribute('transform');
      head.setAttribute('transform', `translate(${(-2 * lift.x).toFixed(2)} ${(-5 * lift.x).toFixed(2)}) rotate(${(-4 * lift.x).toFixed(2)} ${NECK})`);
      ear.setAttribute('transform', `rotate(${flick.x.toFixed(2)} ${EAR})`);
      tail.setAttribute('transform', `rotate(${wag.x.toFixed(2)} ${TAIL})`);
      eyes.forEach(([node, cx]) => node.setAttribute('d', eye(cx, open)));
      glints.forEach((g) => g.setAttribute('opacity', Math.max(0, open * 2 - 1).toFixed(2)));
    };
    const spring = (s, to, k, c, dt) => {
      s.v += (k * (to - s.x) - c * s.v) * dt;
      s.x += s.v * dt;
    };
    const frame = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      const awake = now < until;
      el.classList.toggle('awake', awake);
      // A blink halfway through; otherwise the lids follow the cat's state, quick to
      // open and slow to droop.
      const blinking = awake && now > blinkAt && now < blinkAt + 130;
      const want = awake && !blinking ? 1 : 0;
      const rate = blinking ? 42 : want > open ? (awake && now > blinkAt ? 30 : 13) : 4.5;
      open += (want - open) * (1 - Math.exp(-dt * rate));
      spring(lift, awake ? 1 : 0, awake ? 170 : 46, awake ? 15 : 11, dt);
      spring(flick, 0, 420, 16, dt);
      spring(wag, 0, 60, 5.5, dt);
      kicks = kicks.filter((k) => {
        if (now < k.at) return true;
        k.on.v += k.by;
        return false;
      });
      draw(now);
      const dancing = party && now < party.at + party.len * 1000;
      if (party && !dancing) { party = null; el.classList.remove('oiia'); meow.textContent = SAY[said]; }
      const still = !dancing && !awake && open < 0.004 && Math.abs(lift.x) < 0.003 && Math.abs(lift.v) < 0.01
        && Math.abs(wag.x) < 0.05 && Math.abs(wag.v) < 0.2 && Math.abs(flick.x) < 0.05;
      if (still) {
        open = 0; lift.x = 0; lift.v = 0; flick.x = 0; flick.v = 0; wag.x = 0; wag.v = 0;
        draw();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    const dance = (now) => {
      pokes = [];
      party = { at: now, len: 3, sung: [] };
      el.classList.add('oiia');
      meow.textContent = 'u i a u i a';
      party.sound = playOiia((len, sung) => {
        if (!party || !Number.isFinite(len)) return;
        party.at = performance.now();
        party.len = Math.min(12, Math.max(1.5, len));
        party.sung = sung;
        until = party.at + party.len * 1000 + 600;
      });
      until = now + 3600;
      blinkAt = now + 1e9;
    };

    poke.current = () => {
      said = (said + 1) % SAY.length;
      const t = performance.now();
      pokes = pokes.filter((p) => t - p < PARTY).concat(t);
      if (!calm && !party && pokes.length >= POKES) {
        dance(t);
        if (!raf) { last = t; raf = requestAnimationFrame(frame); }
        return;
      }
      if (party) {
        // a poke while it dances stops the song
        if (t - party.at > 1500) { if (party.sound) party.sound.stop(); party.len = (t - party.at) / 1000; until = t + 1200; }
        return;
      }
      meow.textContent = SAY[said];
      if (calm) {
        open = 1; lift.x = 1;
        draw();
        el.classList.add('awake');
        clearTimeout(timer);
        timer = setTimeout(() => { open = 0; lift.x = 0; draw(); el.classList.remove('awake'); }, 3000);
        return;
      }
      const now = performance.now();
      const already = now < until;
      until = now + 3000;
      blinkAt = now + 1500;
      kicks.push({ at: now + (already ? 0 : 320), on: flick, by: -260 }, { at: now + (already ? 240 : 640), on: flick, by: -200 });
      wag.v -= 95;
      if (already) lift.v += 2.4;
      if (!raf) {
        last = now;
        raf = requestAnimationFrame(frame);
      }
    };
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      if (party && party.sound) party.sound.stop();
      poke.current = () => {};
    };
  }, []);

  return (
    <button type="button" className="lr-cat" ref={ref} onClick={() => poke.current()} aria-label="The shelf cat">
      <span className="lr-zz hand" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      <span className="lr-meow hand" aria-hidden="true">meow?</span>
      <svg viewBox="0 0 200 150" width="232" height="174" aria-hidden="true">
        {/* two notebooks lying flat */}
        <path className="fl b1" d="M8 118H192Q196 118 196 122V142Q196 146 192 146H8Q4 146 4 142V122Q4 118 8 118Z" />
        <path d="M30 118V146M38 118V146M168 126H184" />
        <path className="fl b2" d="M22 94H180Q184 94 184 98V114Q184 118 180 118H22Q18 118 18 114V98Q18 94 22 94Z" />
        <path d="M150 94V118M158 94V118M34 104H60" />
        {/* the cat, curled up on top */}
        <g className="ct">
        <path className="tl" d="M156 92C172 92 176 78 166 72C160 69 154 73 156 79" />
        <path className="fl bd" d="M52 94C44 70 66 50 100 50C136 50 158 66 156 94Z" />
        <path className="bd" d="M96 70C104 66 114 66 122 70M112 82C120 79 128 80 134 84" />
        <g className="hd">
          <path className="fl" d="M40 94C30 84 32 66 48 62L50 50L60 60C72 58 82 66 82 78C82 88 74 94 66 94Z" />
          <path className="fl ear" d="M60 60L72 51L74 64" />
          <path className="eye e1" d={eye(50, 0)} />
          <path className="eye e2" d={eye(66, 0)} />
          <circle className="gl" cx="51" cy="76.400" r=".9" opacity="0" />
          <circle className="gl" cx="67" cy="76.400" r=".9" opacity="0" />
          <path d="M56 84l2 2l2-2M40 82l-9-2M40 86l-9 2M76 82l9-2M76 86l9 2" />
        </g>
        </g>
      </svg>
    </button>
  );
}

const KIND = { notebook: '+ drag pages', article: 'article' };
const STATE = { writing: 'being written', planned: 'planned' };

function Lesson({ l }) {
  const inner = (
    <>
      <span className="lr-no">{l.no}</span>
      <span className="lr-lt">{l.title}</span>
      <span className={'lr-kind ' + l.kind}>{KIND[l.kind]}</span>
      <span className={'lr-state ' + l.state}>{l.slug ? 'read' : STATE[l.state]}</span>
    </>
  );
  // A lesson always opens on its reading page; the pages to drag are offered at its top.
  if (!l.slug && l.href) return <a className="lr-ls" href={l.href} data-full="">{inner}</a>;
  return l.slug
    ? <a className="lr-ls" href={`/learn/${l.slug}`}>{inner}</a>
    : <div className="lr-ls soon">{inner}</div>;
}

const HOW = [
  'one worked example, done by hand',
  'a figure you can drag, where it helps',
  'five questions to check yourself',
  'a memory card to keep',
];

// Something to keep the lower shelves from looking bare: one piece at the far end of each.
const DECOR = [
  <svg className="lr-dc" key="globe" viewBox="0 0 100 132" width="100" height="132" aria-hidden="true">
    <path d="M79.600 22.800A46 46 0 0 1 20.400 93.200" />
    <path d="M73.100 30.400L79.600 22.800M26.900 85.600L20.400 93.200M50 104V118" />
    <path className="fl" d="M28 129C30 118 70 118 72 129Z" />
    <circle className="fl" cx="50" cy="58" r="36" />
    <path className="lf" d="M30 40C38 33 49 36 50 44C51 52 42 54 38 62C34 67 26 61 24 52C23 46 26 43 30 40Z" />
    <path className="lf" d="M60 60C68 55 79 60 78 68C76 78 68 85 62 80C56 76 56 66 60 60Z" />
    <path className="lf" d="M58 28C63 26 69 30 68 35C64 38 58 36 56 32Z" />
  </svg>,
  <svg className="lr-dc" key="mug" viewBox="0 0 150 112" width="150" height="112" aria-hidden="true">
    <path className="b1" d="M6 84H144V110H6Z" />
    <path d="M24 84V110M118 97H134" />
    <path className="b2" d="M18 60H132V84H18Z" />
    <path d="M112 60V84M30 72H54" />
    <path className="fl" d="M56 26H94V54C94 62 56 62 56 54Z" />
    <path d="M94 32C107 32 107 50 94 50" />
    <path d="M67 17C62 11 71 9 66 2M82 17C77 11 86 9 81 2" />
  </svg>,
  <svg className="lr-dc" key="cactus" viewBox="0 0 80 118" width="80" height="118" aria-hidden="true">
    <path className="lf" d="M32 78V28C32 13 48 13 48 28V78Z" />
    <path className="lf" d="M32 64C19 64 15 57 15 43C15 36 24 36 24 43C24 51 26 53 32 53Z" />
    <path className="lf" d="M48 52C59 52 63 47 63 35C63 28 55 28 55 35C55 41 53 43 48 43Z" />
    <path d="M40 26V32M40 42V48M40 58V64" />
    <circle className="pc" cx="40" cy="12" r="4.500" />
    <path className="fl" d="M20 78H60V88H20Z" />
    <path className="fl" d="M24 88H56L52 116H28Z" />
  </svg>,
];

// The title down a spine. Its size follows its length; a long one goes on two lines.
function SpineTitle({ text }) {
  const two = text.length > 18;
  return (
    <span className={'lr-st' + (two ? ' two' : '')} style={{ '--n': two ? Math.ceil(text.length / 2) + 3 : text.length }}>
      <span>{text}</span>
    </span>
  );
}

const ALL = [...SUBJECTS, ...BLANKS];
const byId = (id) => ALL.find((x) => x.id === id) || SUBJECTS[0];

// How many notebooks fit on one shelf depends on the window, so the shelf is measured and
// the notebooks are dealt onto as many shelves as they need. Every shelf keeps room for one
// notebook to be pulled out and turned; the top shelf also holds the plant, the cup and the cat.
function useTiers(rule) {
  const [w, setW] = useState(1064);
  useEffect(() => {
    // The ruler is a line across the inside of the shelf. On a short window the shelf is
    // drawn smaller (CSS zoom), and the ruler then reads in the shelf's own units, the same
    // ones the notebooks are sized in.
    const el = rule.current;
    if (!el) return undefined;
    const read = () => setW(el.offsetWidth);
    read();
    if (!('ResizeObserver' in window)) return undefined;
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rule]);
  return useMemo(() => {
    const phone = w < 566, mid = w < 966; // the same steps as the media queries in pages.css
    const inner = w - (phone ? 6 : mid ? 18 : 46) * 2;
    const turned = phone ? 12 : 214;
    const top = (mid ? 0 : 199) + (phone ? 157 : 239);
    const width = (b) => (b.blank ? b.w + 7 + (b.lean ? 38 : 0) : (phone ? 78 : 92) + 7);
    // a few px over is fine: the row has side padding to spill into
    const room = (t) => inner - turned - (t === 0 ? top : mid ? 0 : 176) + 20;
    const tiers = [[]];
    let used = 0;
    for (const b of SUBJECTS) {
      if (used + width(b) > room(tiers.length - 1) && tiers[tiers.length - 1].length) { tiers.push([]); used = 0; }
      tiers[tiers.length - 1].push(b);
      used += width(b);
    }
    // "soon" spines only fill what is left of the last shelf; they never open a shelf of their own
    for (const b of BLANKS) {
      if (used + width(b) > room(tiers.length - 1)) break;
      tiers[tiers.length - 1].push(b);
      used += width(b);
    }
    return { tiers, decor: !mid };
  }, [w]);
}

// The two pages of the open notebook. They are separate pieces because, while a page is
// being turned, the sheet in the air carries the old right page on its front and the new
// left page on its back.
function LeftPage({ s }) {
  if (s.blank) {
    return (
      <div className="lr-pg">
        <div className="mono" style={{ color: 'var(--mute)' }}>Subject {s.no}</div>
        <h2 className="h" style={{ fontSize: 'clamp(32px, 3.6vw, 46px)' }}>Not written yet</h2>
        <p className="lr-blurb">This notebook is still empty. Pages land here chapter by chapter, as each subject gets written.</p>
        <p className="lr-next hand">
          <svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true"><path d="M2 8C14 2 30 6 38 22M38 22l-9-3M38 22l2-10" /></svg>
          for now, the first notebook on the shelf is the one to read
        </p>
      </div>
    );
  }
  const lessons = s.parts.flatMap((p) => p.lessons || []);
  const first = s.parts.find((p) => p.lessons);
  return (
    <div className="lr-pg">
      <div className="mono" style={{ color: 'var(--mute)' }}>Subject {s.no}</div>
      <h2 className="h" style={{ fontSize: 'clamp(32px, 3.6vw, 46px)' }}>{s.title}</h2>
      <p className="lr-blurb">{s.blurb}</p>
      <dl className="lr-facts">
        <div><dt>{s.parts.length}</dt><dd>parts</dd></div>
      </dl>
      <div className="lr-how">
        <div className="mono" style={{ color: 'var(--mute)' }}>Every chapter has</div>
        <ul className="hand">
          {HOW.map((t) => (
            <li key={t}><svg viewBox="0 0 22 20" width="22" height="20" aria-hidden="true"><path d="M3 11l5 5L19 3" /></svg>{t}</li>
          ))}
        </ul>
      </div>
      {first.lessons[0].slug && (
        <a className="lr-start" href={`/learn/${first.lessons[0].slug}`}>
          <span className="mono">Start reading</span>
          <span className="lr-start-t"><b>{first.lessons[0].no}</b> {first.lessons[0].title} →</span>
        </a>
      )}
      <p className="lr-next to-r hand">
        or pick any part from the list on the right
        <svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true"><path d="M2 22C14 26 28 22 38 8M38 8l-9 2M38 8l-1 10" /></svg>
      </p>
    </div>
  );
}

function RightPage({ s }) {
  if (s.blank) {
    return (
      <div className="lr-pg lr-empty">
        <span className="lr-soon hand">soon.</span>
        <svg viewBox="0 0 150 44" width="150" height="44" aria-hidden="true">
          <path d="M6 34L104 10l10 14L16 40Z" className="pc" />
          <path d="M104 10l22-5l-12 19M6 34l-4 8l14-2M96 12l10 14" />
        </svg>
        <i /><i /><i />
      </div>
    );
  }
  const first = s.parts.find((p) => p.lessons);
  const rest = s.parts.filter((p) => !p.lessons);
  return (
    <div className="lr-pg">
      <div className="lr-part"><span className="mono">Part {first.no}</span><h3 className="h">{first.title}</h3></div>
      <div className="lr-list">{first.lessons.map((l) => <Lesson key={l.no} l={l} />)}</div>
      <div className="lr-part" style={{ marginTop: 14 }}><span className="mono">Then</span><h3 className="h">The main parts</h3></div>
      <ol className="lr-parts">
        {rest.map((p) => <li key={p.no}><span className="lr-no">{p.no}</span>{p.slug ? <a className="lr-pl" href={`/learn/${p.slug}`}>{p.title}<span className="lr-rd">read</span></a> : p.title}</li>)}
      </ol>
    </div>
  );
}

export default function Learn() {
  const shelf = useRef(null);
  const nb = useRef(null);
  const rule = useRef(null);
  const { tiers, decor } = useTiers(rule);
  const [open, setOpen] = useState(SUBJECTS[0].id); // the notebook picked on the shelf
  const [shown, setShown] = useState(SUBJECTS[0].id); // what the open notebook shows once settled
  const [turn, setTurn] = useState(null); // { from, to, key } while a page is in the air
  const shownRef = useRef(shown);
  shownRef.current = shown;

  const wait = useRef(0);
  const pick = (id, e) => {
    if (id === open) return;
    setOpen(id);
    clearTimeout(wait.current);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const now = (to) => {
      if (still || matchMedia('(max-width: 860px)').matches) { setShown(to); setTurn(null); return; }
      setTurn((t) => {
        const from = t ? t.to : shownRef.current;
        if (t) setShown(t.to);
        return { from, to, key: Date.now() };
      });
    };
    // Picked while the notebook is far down the window: slide down just enough to see its
    // first lines, never so far that the shelf the pick came from is cut at the top, and
    // turn the page once the page has come to rest, so the turn is seen in place.
    const row = (e && e.currentTarget && e.currentTarget.closest('.lr-tier')) || shelf.current;
    const top = nb.current.getBoundingClientRect().top;
    const want = top - innerHeight * 0.42;
    const room = row.getBoundingClientRect().top - 24;
    const by = Math.min(want, room);
    if (top > innerHeight - 220 && by > 8) {
      // rects and scrollY are both in page pixels, whatever the page scale
      scrollTo({ top: scrollY + by, behavior: still ? 'auto' : 'smooth' });
      if (!still) {
        let done = false;
        const go = () => { if (done) return; done = true; removeEventListener('scrollend', go); now(id); };
        addEventListener('scrollend', go, { once: true });
        wait.current = setTimeout(go, 700);
        return;
      }
    }
    now(id);
  };
  const landed = (e) => {
    if (e.target !== e.currentTarget || !turn) return;
    setShown(turn.to);
    setTurn(null);
  };
  const left = byId(turn ? turn.from : shown);
  const right = byId(turn ? turn.to : shown);
  const label = byId(open);

  return (
    <>
      <BlogTop />
      <main className="wrap blog-main lr">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="mono" style={{ color: 'var(--mute)' }}>Learn</div>
          <h1 className="h pgh">
            {TITLE.map((w, i) => <span key={w}><span className="wd" style={{ '--i': i }}>{w}</span>{' '}</span>)}
            <em><span className="wd" style={{ '--i': 2 }}>drawn</span> <span className="wd" style={{ '--i': 3 }}>out</span></em>.
          </h1>
          <p style={{ margin: 0, fontSize: 19, color: 'var(--mute)', maxWidth: '58ch' }}>
            One notebook per university subject. Every chapter is an article built on one worked example; in some of them the figure is yours to drag.
          </p>
        </div>

        <section className="lr-shelf" aria-label="Subjects" ref={shelf}>
          <i className="lr-rule" ref={rule} aria-hidden="true" />
          <Lamp shelf={shelf} />
          <p className="lr-hint hand" aria-hidden="true">
            pick a notebook
            <svg viewBox="0 0 60 44" width="60" height="44"><path d="M4 6C24 2 44 12 50 36M50 36l-9-6M50 36l5-10" /></svg>
          </p>
          {tiers.map((tier, t) => (
            <div className="lr-tier" key={t}>
              <div className="lr-row">
                {t === 0 && PLANT}
                {tier.map((b, i) => (b.blank ? (
                  <button
                    key={b.id}
                    type="button"
                    className={'lr-blank' + (b.lean && i > 0 ? ' lean' : '') + (b.id === open ? ' on' : '')}
                    style={{ '--w': b.w + 'px', '--h': b.h + 'px' }}
                    aria-pressed={b.id === open}
                    aria-label={`Subject ${b.no}, not written yet`}
                    onClick={(e) => pick(b.id, e)}
                  >
                    <span className="hand">soon</span>
                  </button>
                ) : (
                  <button
                    key={b.id}
                    type="button"
                    className={'lr-bk' + (b.id === open ? ' on' : '')}
                    style={{ '--hue': b.hue }}
                    aria-pressed={b.id === open}
                    onClick={(e) => pick(b.id, e)}
                  >
                    <span className="lr-bk-in">
                      <span className="lr-spine">
                        <i className="lr-band" />
                        <SpineTitle text={b.spine || b.title} />
                        <span className="lr-code hand">{b.code}</span>
                        <i className="lr-band" />
                      </span>
                      <span className="lr-cover" aria-hidden="true">
                        <span className="mono">nahn&apos;s notes <i className="gap" aria-hidden="true" />{b.no}</span>
                        {b.art || COVER_ART}
                        <span className="lr-ct">{b.title}</span>
                      </span>
                    </span>
                  </button>
                )))}
                {t === 0 && CUP}
                {t === 0 && <Cat />}
                {t > 0 && decor && DECOR[(t - 1) % DECOR.length]}
              </div>
              <div className="lr-plank" aria-hidden="true">
                <svg viewBox="0 0 34 36" width="34" height="36"><path d="M3 2V34M3 2H31M3 28L27 2" /></svg>
                <svg viewBox="0 0 34 36" width="34" height="36"><path d="M31 2V34M31 2H3M31 28L7 2" /></svg>
              </div>
            </div>
          ))}
        </section>

        <section className={'lr-nb' + (turn ? ' turning' : '')} aria-label={label.blank ? `Subject ${label.no}` : label.title} ref={nb}>
          {/* Every subject's pages lie under the open ones, unseen: the notebook is as tall
              as its longest subject and does not change size when a page is turned. */}
          <div className="lr-size l" aria-hidden="true" inert="">{SUBJECTS.map((x) => <LeftPage key={x.id} s={x} />)}</div>
          <div className="lr-size r" aria-hidden="true" inert="">{SUBJECTS.map((x) => <RightPage key={x.id} s={x} />)}</div>
          <LeftPage s={left} />
          <div className="lr-ring" aria-hidden="true" />
          <RightPage s={right} />
          {turn && (
            <>
              <i className="lr-cast r" key={turn.key + 'r'} aria-hidden="true" />
              <i className="lr-cast l" key={turn.key + 'l'} aria-hidden="true" />
              <div className="lr-sheet" key={turn.key} onAnimationEnd={landed} aria-hidden="true">
                <div className="lr-leaf">
                  <div className="lr-face"><RightPage s={byId(turn.from)} /></div>
                  <div className="lr-face back"><LeftPage s={byId(turn.to)} /></div>
                </div>
              </div>
            </>
          )}
        </section>
      </main>
      <BlogFoot />
    </>
  );
}
