import { useState } from 'react';
import { Frame } from './Plane';

// VOI 2027, Bài 1 "Công việc": jobs done in order, each day takes a run of consecutive jobs,
// a job done on day d earns w·d. Three figures share the same row of cards.
const num = (v) => (v < 0 ? '−' + -v : String(v));
const TINT = ['blue', 'yellow', 'green', 'pink', 'orange', 'teal'];
const tint = (d) => 'c-' + TINT[(d - 1) % TINT.length];
const W = [5, 1, -2, 3, 1, -2];
const SUF = W.map((_, i) => W.slice(i).reduce((a, b) => a + b, 0));
const BEST = [1, 3]; // new days open before job 2 and job 4 (0-based index of the job)

// days of each job, given the set of jobs that open a new day (job 0 always does)
const daysOf = (n, cuts) => {
  let d = 1;
  return Array.from({ length: n }, (_, i) => (i && cuts.includes(i) ? ++d : d));
};
const sum = (g) => g.map((v, n) => (n ? (v < 0 ? ' − ' : ' + ') + Math.abs(v) : num(v))).join('');
const toggle = (cuts, i) => (cuts.includes(i) ? cuts.filter((c) => c !== i) : [...cuts, i].sort((a, b) => a - b));

const sizes = (day) => Array.from({ length: day[day.length - 1] }, (_, k) => day.filter((d) => d === k + 1).length);

// A bracket under each day's cards with that day's own arithmetic. The columns shrink exactly like
// the cards above them, so every bracket stays under its day.
function Days({ day, children, bad }) {
  return (
    <div className="jx-days">
      {sizes(day).map((n, k) => (
        <div key={k} className={'jx-day ' + (bad === k + 1 ? 'c-red' : tint(k + 1))} style={{ '--n': n }}>{children(k, n)}</div>
      ))}
    </div>
  );
}

// a − b + c = total, each term in the colour of its day
function Total({ terms, value, best, children }) {
  return (
    <div className="jx-total" aria-live="polite">
      <span className="jx-eq">
        {terms.length > 1 && <>{terms.map((v, k) => <span key={k}>{k > 0 && (v < 0 ? ' − ' : ' + ')}<b className={tint(k + 1)}>{k ? Math.abs(v) : num(v)}</b></span>)} = </>}
        <strong key={value} className={best ? 'best' : ''}>{num(value)}</strong>
      </span>
      {children && <span className="jx-tip">{children}</span>}
    </div>
  );
}

function Cut({ on, i, onClick }) {
  return (
    <button type="button" className={'jx-cut' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}
      aria-label={on ? `Gộp việc ${i + 1} vào ngày trước` : `Mở ngày mới ở việc ${i + 1}`}><i /></button>
  );
}

// Click between two jobs to start a new day there.
export function JobSplit() {
  const [cuts, setCuts] = useState([]);
  const day = daysOf(W.length, cuts);
  const total = W.reduce((a, w, i) => a + w * day[i], 0);
  const groups = sizes(day).map((_, k) => W.filter((_w, i) => day[i] === k + 1));
  const part = groups.map((g, k) => g.reduce((x, y) => x + y, 0) * (k + 1));
  return (
    <Frame title="Tự chia ngày thử xem" hint="bấm vào khe giữa hai việc để mở hoặc bỏ một ngày mới"
      controls={<>
        <button type="button" className="nf-btn" onClick={() => setCuts([])}>Gộp về 1 ngày</button>
        <button type="button" className="nf-btn" onClick={() => setCuts([1, 2, 3, 4, 5])}>Mỗi ngày 1 việc</button>
        <button type="button" className="nf-btn" onClick={() => setCuts(BEST)}>Xem đáp án</button>
      </>}>
      <div className="jx-row">
        {W.map((w, i) => (
          <div className="jx-slot" key={i}>
            {i > 0 && <Cut on={cuts.includes(i)} i={i} onClick={() => setCuts((c) => toggle(c, i))} />}
            <div className={'jx-card ' + tint(day[i])}>
              <small>việc {i + 1}</small><b>{num(w)}</b>
            </div>
          </div>
        ))}
      </div>
      <Days day={day}>{(k) => (
        <>
          <span>{groups[k].length > 1 ? `(${sum(groups[k])})` : num(groups[k][0])} × {k + 1}</span>
          <small>ngày {k + 1}</small>
        </>
      )}</Days>
      <Total terms={part} value={total} best={total === 9}>{total === 9 ? 'lớn nhất rồi đó!' : 'vẫn còn cách tốt hơn'}</Total>
    </Frame>
  );
}

// Opening a day at job p lays one more "+w" on every job from p to the end: that layer is suf[p].
export function JobLayers() {
  const [cuts, setCuts] = useState(BEST);
  const opens = [0, ...cuts];
  const day = daysOf(W.length, cuts);
  const total = opens.reduce((a, p) => a + SUF[p], 0);
  return (
    <Frame title="Mỗi ngày mới là một lớp cộng thêm" hint="bấm vào khe giữa hai việc để mở hoặc bỏ một ngày mới">
      <div className="jx-lay">
        <div className="jx-lrow head">
          <span className="jx-ln">w</span>
          {W.map((w, i) => (
            <div className="jx-slot" key={i}>
              {i > 0 && <Cut on={cuts.includes(i)} i={i} onClick={() => setCuts((c) => toggle(c, i))} />}
              <div className={'jx-card ' + tint(day[i])}><b>{num(w)}</b></div>
            </div>
          ))}
          <span className="jx-ls dim">suf</span>
        </div>
        {opens.map((p, k) => (
          <div className="jx-lrow" key={p}>
            <span className="jx-ln">ngày {k + 1}</span>
            {W.map((w, i) => (
              <div className="jx-slot" key={i}>
                <div className={i >= p ? 'jx-plus ' + tint(k + 1) : 'jx-none'} style={{ animationDelay: `${(i - p) * 105}ms` }}>{i >= p ? (w < 0 ? num(w) : '+' + w) : ''}</div>
              </div>
            ))}
            <span className="jx-ls">{num(SUF[p])}</span>
          </div>
        ))}
        <div className="jx-lrow foot">
          <span className="jx-ln">số lần</span>
          {day.map((d, i) => <div className="jx-slot" key={i}><div className="jx-cnt">{d}</div></div>)}
          <span className="jx-ls" />
        </div>
      </div>
      <Total terms={opens.map((p) => SUF[p])} value={total} best={total === 9} />
    </Frame>
  );
}

// Subtask 1: every w > 0, so put each job as late as it can go.
const N = 7;
export function JobGreedy() {
  const [L, setL] = useState(2);
  const [cap, setCap] = useState(true);
  const last = Math.floor(N / L);
  const day = Array.from({ length: N }, (_, i) => { const d = Math.floor(i / L) + 1; return cap ? Math.min(d, last) : d; });
  const D = day[N - 1];
  const size = sizes(day);
  const bad = size[D - 1] < L;
  return (
    <Frame title={`N = ${N}, mỗi ngày ít nhất L = ${L} việc`} hint="đổi L, rồi thử không dồn việc dư"
      controls={<>
        {[1, 2, 3, 4].map((v) => <button key={v} type="button" className={'nf-btn' + (v === L ? ' on' : '')} aria-pressed={v === L} onClick={() => setL(v)}>L = {v}</button>)}
        <button type="button" className={'nf-btn' + (cap ? '' : ' on')} aria-pressed={!cap} onClick={() => setCap(!cap)}>Không dồn việc dư</button>
      </>}>
      <div className="jx-row">
        {day.map((d, i) => (
          <div className={'jx-slot' + (i && d !== day[i - 1] ? ' gap' : '')} key={i}>
            <div className={'jx-card ' + (bad && d === D ? 'c-red bad' : tint(d)) + (cap && i >= last * L ? ' extra' : '')}>
              <small>việc</small><b>{i + 1}</b>
            </div>
          </div>
        ))}
      </div>
      <Days day={day} bad={bad ? D : 0}>{(k, n) => (
        <>
          <span>{cap && k === D - 1 && n > L ? `${L} + ${n - L}` : n} việc</span>
          <small>ngày {k + 1}</small>
        </>
      )}</Days>
      <div className="jx-total" aria-live="polite">
        <span className={'jx-tip' + (bad ? ' no' : '')}>{bad ? `ngày ${D} chỉ có ${size[D - 1]} việc, chưa đủ L = ${L} nên không hợp lệ` : N % L ? `dư ${N % L} việc thì dồn vào ngày ${last}` : 'chia hết, không dư việc nào'}</span>
      </div>
    </Frame>
  );
}
