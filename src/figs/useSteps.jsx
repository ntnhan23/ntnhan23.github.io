import { useEffect, useState } from 'react';

// Step-by-step figures: back / next / autoplay / restart over a precomputed list of steps.
// Each step has a `text`, the sentence shown under the picture.
// Autoplay leaves time to see the move, then to read its sentence.
const dwell = (text) => 1400 + 45 * text.length;

export function useSteps(steps) {
  const [k, setK] = useState(0);
  const [play, setPlay] = useState(false);
  const end = steps.length - 1;
  useEffect(() => {
    if (!play) return undefined;
    const t = setTimeout(() => { setK(Math.min(end, k + 1)); if (k + 1 >= end) setPlay(false); }, dwell(steps[k].text));
    return () => clearTimeout(t);
  }, [play, k, end, steps]);
  const go = (v) => { setPlay(false); setK(Math.max(0, Math.min(end, v))); };
  const controls = (
    <>
      <button type="button" className="nf-btn" onClick={() => go(k - 1)} disabled={!k}>← Lùi</button>
      <button type="button" className="nf-btn" onClick={() => go(k + 1)} disabled={k === end}>Tiếp →</button>
      <button type="button" className={'nf-btn' + (play ? ' on' : '')} onClick={() => { if (!play && k === end) setK(0); setPlay(!play); }}>{play ? '❚❚ Dừng' : '▶ Tự chạy'}</button>
      <button type="button" className="nf-btn" onClick={() => go(0)} disabled={!k}>Về đầu</button>
      <span className="jx-pos">{k} / {end}</span>
    </>
  );
  return { k, s: steps[k], controls };
}
