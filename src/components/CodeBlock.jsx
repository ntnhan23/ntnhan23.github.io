import { useMemo, useState } from 'react';
import { highlight } from '../utils/highlightCpp';

const LABELS = { cpp: 'C++', 'c++': 'C++', cc: 'C++', c: 'C', py: 'Python', python: 'Python', js: 'JavaScript', sh: 'Shell', bash: 'Shell' };

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // older browsers, or a page that is not allowed to use the clipboard API
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    ta.remove();
    return ok;
  }
}

export default function CodeBlock({ code, lang }) {
  const [state, setState] = useState('idle');
  const lines = useMemo(() => highlight(code, lang), [code, lang]);

  const copy = async () => {
    setState((await copyText(code)) ? 'done' : 'failed');
    setTimeout(() => setState('idle'), 1800);
  };

  return (
    <div className="cb">
      <div className="cbh">
        <span className="cbd" aria-hidden="true"><i /><i /><i /></span>
        <span className="cbl">{LABELS[(lang || '').toLowerCase()] || (lang || 'text').toUpperCase()}</span>
        <button className="cbc" type="button" onClick={copy} aria-label="Copy code">
          <svg aria-hidden="true" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <rect x="9" y="9" width="12" height="12" rx="2.5" />
            <path d="M5 15V5.5A2.5 2.5 0 0 1 7.5 3H15" />
          </svg>
          <span>{state === 'done' ? 'Đã copy ✓' : state === 'failed' ? 'Chưa copy được' : 'Copy'}</span>
        </button>
      </div>
      <div className="cbb">
        {lines.map((tokens, i) => (
          <div className="ln" key={i}>
            <span className="no">{i + 1}</span>
            <span>
              {tokens.length
                ? tokens.map((t, j) => (t.cls ? <span className={t.cls} key={j}>{t.text}</span> : t.text))
                : ' '}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
