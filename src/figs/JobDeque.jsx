import { useEffect, useState } from 'react';
import { Frame } from './Plane';

// VOI 2027, Bài 1, last subtask: dp[i] = max f(j) for i − R ≤ j ≤ i − L with f(j) = dp[j] + suf[j + 1],
// kept in a monotonic deque. The whole run is computed once and shown one move at a time.
const w = [0, 3, 1, 1, -4, 5, 2, -4, -1], L = 2, R = 4;
const n = w.length - 1;
const num = (v) => (v === undefined ? '' : v === null ? '−∞' : v < 0 ? '−' + -v : String(v));

function run() {
  const suf = Array(n + 2).fill(0);
  for (let i = n; i >= 1; i--) suf[i] = suf[i + 1] + w[i];
  const dp = [0], q = [], out = [];
  const f = (j) => (dp[j] === null ? null : dp[j] + suf[j + 1]);
  // out: { i, dp, q, gone (just left the deque), side, now (just came in), text }
  const push = (i, text, more = {}) => out.push({ i, dp: [...dp], q: [...q], f: dp.map((_, j) => (j < n ? f(j) : undefined)), text, ...more });
  push(0, 'Bắt đầu: chưa làm việc nào nên dp[0] = 0, deque đang rỗng.');
  for (let i = 1; i <= n; i++) {
    const j = i - L;
    if (j < 0) push(i, `Chưa đủ L = ${L} việc nên đoạn chưa có j nào.`);
    else if (dp[j] === null) push(i, `j = ${j} vào đoạn, nhưng dp[${j}] = −∞ nên không đẩy vào deque.`);
    else {
      while (q.length && f(q[q.length - 1]) <= f(j)) {
        const b = q.pop();
        push(i, `j = ${j} vào đoạn, f(${b}) = ${num(f(b))} ≤ f(${j}) = ${num(f(j))} nên bỏ ${b} ở cuối.`, { gone: b, side: 'back' });
      }
      q.push(j);
      push(i, `Đẩy j = ${j} vào cuối deque, f(${j}) = ${num(f(j))}.`, { now: j });
    }
    while (q.length && q[0] < i - R) {
      const b = q.shift();
      push(i, `j = ${b} < i − R = ${i - R}, đã ra khỏi đoạn nên bỏ ở đầu.`, { gone: b, side: 'front' });
    }
    dp.push(q.length ? f(q[0]) : null);
    push(i, q.length ? `Đầu deque là j = ${q[0]}, vậy dp[${i}] = f(${q[0]}) = ${num(dp[i])}.` : `Deque rỗng nên dp[${i}] = −∞.`, { set: i });
  }
  push(n, `Làm xong cả ${n} việc rồi, đáp án là dp[${n}] = ${num(dp[n])}.`, { ans: true });
  return out;
}

const steps = run();
const end = steps.length - 1;
// time to see the move, then to read its sentence
const dwell = (text) => 1400 + 45 * text.length;

export default function JobDeque() {
  const [k, setK] = useState(0);
  const [play, setPlay] = useState(false);
  useEffect(() => {
    if (!play) return undefined;
    const t = setTimeout(() => { setK(Math.min(end, k + 1)); if (k + 1 >= end) setPlay(false); }, dwell(steps[k].text));
    return () => clearTimeout(t);
  }, [play, k]);
  const go = (v) => { setPlay(false); setK(Math.max(0, Math.min(end, v))); };
  const s = steps[k];
  const lo = Math.max(0, s.i - R), hi = s.i - L;
  // chips drawn in the deque row: the ones inside plus the one that is leaving
  const chips = s.gone === undefined ? s.q : s.side === 'back' ? [...s.q, s.gone] : [s.gone, ...s.q];
  const cols = { gridTemplateColumns: `repeat(${n + 1}, 1fr)` };
  return (
    <Frame title="Deque chạy từng bước" hint={`w = ${w.slice(1).map(num).join(', ')} với L = ${L}, R = ${R}`}
      controls={<>
        <button type="button" className="nf-btn" onClick={() => go(k - 1)} disabled={!k}>← Lùi</button>
        <button type="button" className="nf-btn" onClick={() => go(k + 1)} disabled={k === end}>Tiếp →</button>
        <button type="button" className={'nf-btn' + (play ? ' on' : '')} onClick={() => { if (!play && k === end) setK(0); setPlay(!play); }}>{play ? '❚❚ Dừng' : '▶ Tự chạy'}</button>
        <button type="button" className="nf-btn" onClick={() => go(0)} disabled={!k}>Về đầu</button>
        <span className="jx-pos">{k} / {end}</span>
      </>}>
      <div className="jx-dq">
        <span className="jx-ln">j</span>
        <div className="jx-line idx" style={cols}>{Array.from({ length: n + 1 }, (_, j) => <span key={j} className={j === s.i ? 'cur' : ''}>{j}</span>)}</div>
        <span className="jx-ln">f(j)</span>
        <div className="jx-line win" style={cols}>
          {hi >= 0 && <i className="jx-win" style={{ left: `${(lo * 100) / (n + 1)}%`, width: `${((hi - lo + 1) * 100) / (n + 1)}%` }} />}
          {Array.from({ length: n + 1 }, (_, j) => (
            <span key={j} className={'jx-f' + (s.f[j] === undefined ? ' no' : s.f[j] === null ? ' inf' : s.q[0] === j ? ' top' : s.q.includes(j) ? ' in' : s.gone === j ? ' gone' : '')}>{num(s.f[j])}</span>
          ))}
        </div>
        <span className="jx-ln">dp</span>
        <div className="jx-line" style={cols}>{Array.from({ length: n + 1 }, (_, j) => <span key={j} className={'jx-d' + (s.ans && j === n ? ' ans' : s.set === j ? ' set' : '')}>{num(s.dp[j])}</span>)}</div>
        <span className="jx-ln">deque</span>
        <div className="jx-q">
          <small>đầu</small>
          <div className="jx-chips">
            {chips.map((j) => (
              <span key={j} className={'jx-chip' + (j === s.gone ? ' gone ' + s.side : j === s.q[0] ? ' top' : '') + (s.now === j ? ' now' : '')}><b>{num(s.f[j])}</b><small>j = {j}</small></span>
            ))}
            {!chips.length && <em>rỗng</em>}
          </div>
          <small>cuối</small>
        </div>
      </div>
      <div className="jx-say" aria-live="polite"><b>i = {s.i}</b><p>{s.text}</p></div>
    </Frame>
  );
}
