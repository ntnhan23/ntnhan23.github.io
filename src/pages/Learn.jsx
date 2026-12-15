import { useEffect, useRef, useState } from 'react';
import { BlogTop, BlogFoot } from '../components/BlogChrome';
import { SUBJECTS, BLANKS } from '../learn/subjects';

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

function Cat() {
  const [awake, setAwake] = useState(false);
  const poke = () => {
    if (awake) return;
    setAwake(true);
    setTimeout(() => setAwake(false), 2600);
  };
  return (
    <button type="button" className={'lr-cat' + (awake ? ' up' : '')} onClick={poke} aria-label="The shelf cat">
      <span className="lr-zz hand" aria-hidden="true"><i>z</i><i>z</i><i>z</i></span>
      <span className="lr-meow hand" aria-hidden="true">meow?</span>
      <svg viewBox="0 0 200 150" width="232" height="174" aria-hidden="true">
        {/* two notebooks lying flat */}
        <path className="fl b1" d="M8 118H192Q196 118 196 122V142Q196 146 192 146H8Q4 146 4 142V122Q4 118 8 118Z" />
        <path d="M30 118V146M38 118V146M168 126H184" />
        <path className="fl b2" d="M22 94H180Q184 94 184 98V114Q184 118 180 118H22Q18 118 18 114V98Q18 94 22 94Z" />
        <path d="M150 94V118M158 94V118M34 104H60" />
        {/* the cat, curled up on top */}
        <path className="fl" d="M52 94C44 70 66 50 100 50C136 50 158 66 156 94Z" />
        <path d="M156 92C172 92 176 78 166 72C160 69 154 73 156 79" />
        <g className="hd">
          <path className="fl" d="M40 94C30 84 32 66 48 62L50 50L60 60C72 58 82 66 82 78C82 88 74 94 66 94Z" />
          <path className="fl" d="M60 60L72 51L74 64" />
          <path className="shut" d="M46 78q4 3 8 0M62 78q4 3 8 0" />
          <path className="open" d="M50 76v4M66 76v4" />
          <path d="M56 84l2 2l2-2M40 82l-9-2M40 86l-9 2M76 82l9-2M76 86l9 2" />
        </g>
        <path d="M96 70C104 66 114 66 122 70M112 82C120 79 128 80 134 84" />
      </svg>
    </button>
  );
}

const KIND = { notebook: 'drag the figure', article: 'reading' };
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
  return l.slug
    ? <a className="lr-ls" href={`/blog/${l.slug}`}>{inner}</a>
    : <div className="lr-ls soon">{inner}</div>;
}

const HOW = [
  'one worked example, done by hand',
  'a figure you can drag, where it helps',
  'five questions to check yourself',
  'a memory card to keep',
];

export default function Learn() {
  const shelf = useRef(null);
  const [open, setOpen] = useState(SUBJECTS[0].id);
  const s = SUBJECTS.find((x) => x.id === open) || SUBJECTS[0];
  const lessons = s.parts.flatMap((p) => p.lessons || []);
  const first = s.parts.find((p) => p.lessons);
  const rest = s.parts.filter((p) => !p.lessons);

  return (
    <>
      <BlogTop />
      <main className="wrap blog-main lr">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="mono" style={{ color: 'var(--mute)' }}>Learn</div>
          <h1 className="h" style={{ fontSize: 'clamp(44px, 7vw, 88px)' }}>
            {TITLE.map((w, i) => <span key={w}><span className="wd" style={{ '--i': i }}>{w}</span>{' '}</span>)}
            <em><span className="wd" style={{ '--i': 2 }}>drawn</span> <span className="wd" style={{ '--i': 3 }}>out</span></em>.
          </h1>
          <p style={{ margin: 0, fontSize: 19, color: 'var(--mute)', maxWidth: '58ch' }}>
            One notebook per university subject. Every chapter is an article built on one worked example; in some of them the figure is yours to drag.
          </p>
        </div>

        <section className="lr-shelf" aria-label="Subjects" ref={shelf}>
          <Lamp shelf={shelf} />
          <p className="lr-hint hand" aria-hidden="true">
            pick a notebook
            <svg viewBox="0 0 60 44" width="60" height="44"><path d="M4 6C24 2 44 12 50 36M50 36l-9-6M50 36l5-10" /></svg>
          </p>
          <div className="lr-row">
            {PLANT}
            {SUBJECTS.map((b) => (
              <button
                key={b.id}
                type="button"
                className={'lr-bk' + (b.id === open ? ' on' : '')}
                style={{ '--hue': b.hue }}
                aria-pressed={b.id === open}
                onClick={() => setOpen(b.id)}
              >
                <span className="lr-bk-in">
                  <span className="lr-spine">
                    <i className="lr-band" />
                    <span className="lr-st">{b.title}</span>
                    <span className="lr-code hand">{b.code}</span>
                    <i className="lr-band" />
                  </span>
                  <span className="lr-cover" aria-hidden="true">
                    <span className="mono">nahn&apos;s notes · {b.no}</span>
                    {COVER_ART}
                    <span className="lr-ct">{b.title}</span>
                  </span>
                </span>
              </button>
            ))}
            {BLANKS.map((g, i) => (
              <span key={i} className={'lr-blank' + (g.lean ? ' lean' : '')} style={{ '--w': g.w + 'px', '--h': g.h + 'px' }} title="A subject still waiting for its notes">
                <span className="hand">soon</span>
              </span>
            ))}
            {CUP}
            <Cat />
          </div>
          <div className="lr-plank" aria-hidden="true">
            <svg viewBox="0 0 34 36" width="34" height="36"><path d="M3 2V34M3 2H31M3 28L27 2" /></svg>
            <svg viewBox="0 0 34 36" width="34" height="36"><path d="M31 2V34M31 2H3M31 28L7 2" /></svg>
          </div>
        </section>

        <section className="lr-nb" aria-label={s.title}>
          <div className="lr-pg">
            <div className="mono" style={{ color: 'var(--mute)' }}>Subject {s.no}</div>
            <h2 className="h" style={{ fontSize: 'clamp(32px, 3.6vw, 46px)' }}>{s.title}</h2>
            <p className="lr-blurb">{s.blurb}</p>
            <dl className="lr-facts">
              <div><dt>{s.parts.length}</dt><dd>parts</dd></div>
              <div><dt>{lessons.filter((l) => l.kind === 'notebook').length}</dt><dd>chapters with a figure to drag, so far</dd></div>
            </dl>
            <div className="lr-how">
              <div className="mono" style={{ color: 'var(--mute)' }}>Every chapter has</div>
              <ul className="hand">
                {HOW.map((t) => (
                  <li key={t}><svg viewBox="0 0 22 20" width="22" height="20" aria-hidden="true"><path d="M3 11l5 5L19 3" /></svg>{t}</li>
                ))}
              </ul>
            </div>
            <p className="lr-next hand">
              <svg viewBox="0 0 44 30" width="44" height="30" aria-hidden="true"><path d="M2 8C14 2 30 6 38 22M38 22l-9-3M38 22l2-10" /></svg>
              first up: {first.lessons[0].no} {first.lessons[0].title}
            </p>
          </div>
          <div className="lr-ring" aria-hidden="true" />
          <div className="lr-pg">
            <div className="lr-part"><span className="mono">Part {first.no}</span><h3 className="h">{first.title}</h3></div>
            <div className="lr-list">{first.lessons.map((l) => <Lesson key={l.no} l={l} />)}</div>
            <div className="lr-part" style={{ marginTop: 14 }}><span className="mono">Then</span><h3 className="h">From the lectures</h3></div>
            <ol className="lr-parts">
              {rest.map((p) => <li key={p.no}><span className="lr-no">{p.no}</span>{p.title}</li>)}
            </ol>
          </div>
        </section>
      </main>
      <BlogFoot />
    </>
  );
}
