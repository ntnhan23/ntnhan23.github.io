import { useState } from 'react';
import { Frame, Say } from './Plane';
import { useSteps } from './useSteps';

// VOI 2027, Bài 2 "Thao tác xâu": every operation copies an old string and paints one range,
// or asks for the k-th string in dictionary order. Five figures.
const S = (i) => 'S' + '₀₁₂₃₄₅₆₇₈₉'[i];
const paint = (s, l, r, c) => s.slice(0, l - 1) + c.repeat(r - l + 1) + s.slice(r);
const byText = (list) => list.map((_, i) => i).sort((a, b) => (list[a].s < list[b].s ? -1 : list[a].s > list[b].s ? 1 : a - b));

// ---------- the sample of the statement, one operation at a time, in the two lists the solution keeps:
// S in the order the strings were made (operation 1 copies from it), st sorted (operation 2 reads it)
const OPS = ['2 1', '1 0 3 4 b', '2 2', '1 0 1 5 a', '2 1', '2 3', '1 0 4 4 b', '2 2', '1 2 2 4 b', '2 4', '2 5', '1 1 3 3 a', '2 3', '1 0 5 5 z', '2 5', '2 7'];
const ROWS = 1 + OPS.filter((op) => op[0] === '1').length;
const listSteps = (() => {
  const list = [{ s: 'abaca' }], printed = [];
  const out = [{ op: 'bắt đầu', list: [...list], printed: [], text: 'Cả hai danh sách đều chỉ có S₀.' }];
  for (const op of OPS) {
    const [t, ...x] = op.split(' ');
    if (t === '1') {
      const [p, l, r] = x.map(Number);
      list.push({ s: paint(list[p].s, l, r, x[3]) });
      const id = list.length - 1;
      out.push({ op, list: [...list], printed: [...printed], from: p, now: id, l, r,
        text: `Lấy ${S(p)} ở bên trái, gán ${l === r ? `vị trí ${l}` : `các vị trí ${l} đến ${r}`} thành ${x[3]}, được ${S(id)}. Thêm ${S(id)} vào cả hai bên.` });
    } else {
      const hit = byText(list)[x[0] - 1];
      printed.push(hit);
      out.push({ op, list: [...list], printed: [...printed], hit, text: `Xâu đứng thứ ${x[0]} ở bên phải là ${S(hit)}, in ra ${hit}.` });
    }
  }
  return out;
})();

export function StrList() {
  const { s, controls } = useSteps(listSteps);
  const at = byText(s.list);
  const tone = (id) => (s.hit === id ? ' hit' : s.from === id ? ' from' : s.now === id ? ' now' : '');
  const word = (x, id) => (
    <span className="sx-word">
      {[...x.s].map((c, i) => <i key={i} className={s.now === id && i + 1 >= s.l && i + 1 <= s.r ? 'on' : ''}>{c}</i>)}
    </span>
  );
  return (
    <Frame title="Chạy ví dụ của đề" hint="mỗi xâu nằm ở cả hai danh sách" controls={controls}>
      <div className="sx-two" style={{ '--rows': ROWS }}>
        <div className="sx-col">
          <h6>theo thứ tự tạo ra</h6>
          <div className="sx-rows">
            {s.list.map((x, id) => <div key={id} className={'sx-r' + tone(id)} style={{ '--at': id }}><b>S<sub>{id}</sub></b>{word(x, id)}</div>)}
          </div>
        </div>
        <div className="sx-col">
          <h6>theo thứ tự từ điển</h6>
          <div className="sx-rows">
            {s.list.map((x, id) => <div key={id} className={'sx-r' + (s.from === id ? '' : tone(id))} style={{ '--at': at.indexOf(id) }}><small>{at.indexOf(id) + 1}</small>{word(x, id)}<b>S<sub>{id}</sub></b></div>)}
          </div>
        </div>
      </div>
      <div className="sx-out"><small>in ra</small>{s.printed.map((v, i) => <span key={i} className={s.hit !== undefined && i === s.printed.length - 1 ? 'hit' : ''}>{v}</span>)}</div>
      <Say tag={s.op}>{s.text}</Say>
    </Frame>
  );
}

// ---------- comparing two strings by walking down both trees at once
const A = 'abacabad', B = 'abacacad';
const cmpSteps = (() => {
  const out = [{ lo: 0, n: 8, h: 'gốc', text: 'Đứng ở gốc của hai cây, đang xét cả 8 ký tự.' }];
  let lo = 0, n = 8, h = 'gốc';
  while (n > 1) {
    const m = n / 2, x = A.substr(lo, m), y = B.substr(lo, m), same = x === y;
    out.push({ lo, n, h, left: same ? 'same' : 'diff', text: same
      ? `Hai con trái đều là ${x} nên cùng hash, chỗ khác nhau nằm bên phải.`
      : `Hai con trái ${x} và ${y} khác hash, đi xuống bên trái để tìm tiếp.` });
    if (same) lo += m;
    n = m; h = n === 1 ? 'lá' : `dài ${n}`;
  }
  out.push({ lo, n, h, end: true, text: `Tới lá rồi: ${A[lo]} < ${B[lo]} nên xâu ở trên nhỏ hơn.` });
  return out;
})();

export function StrCompare() {
  const { s, controls } = useSteps(cmpSteps);
  return (
    <Frame title="So sánh hai xâu bằng hash" hint="mỗi bước bỏ được một nửa" controls={controls}>
      <div className="sx-cmp">
        <i className="sx-win" style={{ left: `${s.lo * 12.5}%`, width: `${s.n * 12.5}%` }} />
        {[A, B].map((x, r) => (
          <div className="sx-line" key={r}>
            {[...x].map((c, i) => {
              const inside = i >= s.lo && i < s.lo + s.n, left = inside && i < s.lo + s.n / 2;
              const tone = s.end && inside ? (r ? 'c-red' : 'c-green') : s.left && left ? (s.left === 'same' ? 'c-green' : 'c-red') : '';
              return <span key={i} className={(inside ? '' : 'out ') + tone}>{c}</span>;
            })}
          </div>
        ))}
      </div>
      <Say tag={s.h}>{s.text}</Say>
    </Frame>
  );
}

// ---------- the tree of the new string: which nodes are new, which are shared
const S0 = 'abacabad', H = 3, C = 'x';
const BOX = [38, 54, 86, 134], GAP = 64;
const cx = (h, p) => (p + 0.5) * 70 * 2 ** h;
const cy = (h) => 24 + (H - h) * GAP;

function Tree({ l, r, range }) {
  const t = paint(S0, l, r, C);
  const nodes = [];
  // kind: new = on the path of this operation, old = untouched, full = the ready-made "all x" node
  const walk = (h, p, old) => {
    const lo = p * 2 ** h + 1, hi = lo + 2 ** h - 1;
    const kind = old || hi < l || lo > r ? 'old' : range && lo >= l && hi <= r ? 'full' : 'new';
    nodes.push({ h, p, kind, s: t.slice(lo - 1, hi) });
    if (h && kind !== 'full') { walk(h - 1, 2 * p, kind === 'old'); walk(h - 1, 2 * p + 1, kind === 'old'); }
  };
  walk(H, 0, false);
  const count = (kind) => nodes.filter((v) => v.kind === kind).length;
  return (
    <>
      <svg viewBox="0 0 560 244" className="sx-tree" role="img" aria-label={`Cây của xâu ${t}: tạo mới ${count('new')} nút`}>
        {nodes.filter((v) => v.h < H).map((v) => (
          <path key={`e${v.h}-${v.p}`} className={'sx-e ' + v.kind} d={`M${cx(v.h + 1, v.p >> 1)} ${cy(v.h + 1) + 17}L${cx(v.h, v.p)} ${cy(v.h) - 17}`} />
        ))}
        {nodes.map((v) => (
          <g key={`${v.h}-${v.p}-${v.kind}`} className={'sx-n ' + v.kind} transform={`translate(${cx(v.h, v.p)} ${cy(v.h)})`}>
            <rect x={-BOX[v.h] / 2} y="-17" width={BOX[v.h]} height="34" rx="9" />
            <text y="7">{v.s}</text>
          </g>
        ))}
      </svg>
      <div className="jx-total" aria-live="polite">
        <span className="jx-tip">
          tạo mới <b className="c-blue">{count('new')} nút</b>
          {range ? <>, trỏ tới <b className="c-yellow">{count('full')} nút toàn {C}</b> có sẵn</> : <>, phần còn lại dùng chung với S<sub>0</sub></>}
        </span>
      </div>
    </>
  );
}

function Letters({ l, r, onPick, label }) {
  return (
    <div className="sx-pick">
      {[...paint(S0, l, r, C)].map((c, i) => {
        const on = i + 1 >= l && i + 1 <= r;
        return <button key={i} type="button" className={on ? 'on' : ''} aria-pressed={on} aria-label={`${label} ${i + 1}`} onClick={() => onPick(i + 1)}><b>{c}</b><small>{i + 1}</small></button>;
      })}
    </div>
  );
}

export function StrPoint() {
  const [p, setP] = useState(6);
  return (
    <Frame title={`Đổi 1 ký tự của S₀ thành ${C}`} hint="bấm vào ký tự muốn đổi">
      <Letters l={p} r={p} onPick={setP} label="Đổi ký tự thứ" />
      <Tree l={p} r={p} />
    </Frame>
  );
}

export function StrRange() {
  const [seg, setSeg] = useState([2, 7]);
  const [from, setFrom] = useState(0); // first end already picked, 0 when none
  const pick = (i) => {
    if (from) { setSeg([Math.min(from, i), Math.max(from, i)]); setFrom(0); } else { setSeg([i, i]); setFrom(i); }
  };
  return (
    <Frame title={`Gán đoạn [${seg[0]}, ${seg[1]}] thành ${C}`} hint={from ? 'giờ bấm vào đầu còn lại của đoạn' : 'bấm vào hai ký tự để chọn đoạn khác'}>
      <Letters l={seg[0]} r={seg[1]} onPick={pick} label="Chọn vị trí" />
      <Tree l={seg[0]} r={seg[1]} range />
    </Frame>
  );
}

// ---------- ranks level by level, from the letters up to the whole strings
const WORDS = ['abab', 'aaab', 'abaa', 'baab', 'abaa'];
const rankSteps = (() => {
  const out = [];
  let rk = WORDS.map((w) => [...w].map((c) => c.charCodeAt(0) - 97));
  const table = (text) => [...text].sort((a, b) => a[0] - b[0]);
  out.push({ h: 0, tag: 'lá', cells: rk.map((r) => r.map(String)), rank: table([[0, 'a'], [1, 'b']]), text: 'Ở lá thì mỗi nút là một ký tự, a hạng 0, b hạng 1.' });
  for (let h = 1; h <= 2; h++) {
    const n = 2 ** h, pair = rk.map((r) => Array.from({ length: r.length / 2 }, (_, i) => [r[2 * i], r[2 * i + 1]]));
    out.push({ h, tag: `dài ${n}`, cells: pair.map((r) => r.map((x) => `(${x.join(', ')})`)), text: `Đoạn dài ${n}: ghép hạng của con trái và con phải thành một cặp.` });
    const key = (x) => x[0] * 100 + x[1];
    const all = [...new Set(pair.flat().map(key))].sort((a, b) => a - b);
    rk = pair.map((r) => r.map((x) => all.indexOf(key(x))));
    const name = all.map((_, i) => { for (let w = 0; w < WORDS.length; w++) { const j = rk[w].indexOf(i); if (j >= 0) return [i, WORDS[w].substr(j * n, n)]; } return null; });
    out.push({ h, tag: `dài ${n}`, cells: rk.map((r) => r.map(String)), ranked: true, rank: name, text: 'Sort các cặp rồi đánh hạng từ 0, cặp giống nhau thì cùng hạng.' });
  }
  const last = out[out.length - 1];
  const at = byText(WORDS.map((s) => ({ s })));
  out.push({ ...last, at, tag: 'gốc', text: 'Hạng ở gốc là hạng của cả xâu. S₂ và S₄ cùng hạng nên S₂ đứng trước.' });
  return out;
})();

export function StrRank() {
  const { s, controls } = useSteps(rankSteps);
  return (
    <Frame title="Xếp hạng từ lá lên gốc" hint="5 xâu dài 4, số to là hạng của đoạn chữ ghi dưới nó" controls={controls}>
      <div className="sx-list" style={{ '--rows': WORDS.length }}>
        {WORDS.map((w, id) => (
          <div key={id} className="sx-row" style={{ '--at': s.at ? s.at.indexOf(id) : id }}>
            <b>S<sub>{id}</sub></b>
            <div className="sx-cells">
              {s.cells[id].map((v, j) => {
                const n = 2 ** s.h;
                return <span key={`${s.h}-${j}`} className={s.h && !s.ranked ? 'c-yellow' : 'c-blue'}><b key={v}>{v}</b><small>{w.substr(j * n, n)}</small></span>;
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="sx-rank">
        <small>bảng hạng</small>
        {s.rank ? s.rank.map(([i, t]) => <span key={t}><b>{t}</b> hạng {i}</span>) : <em>chưa sort</em>}
      </div>
      <Say tag={s.tag}>{s.text}</Say>
    </Frame>
  );
}
