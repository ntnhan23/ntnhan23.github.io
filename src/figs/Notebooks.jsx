import { PAGES } from '../learn/notebooks';

// "Try these first": the notebook pages of a lesson as cards, one click to open each.
const T = {
  vi: { head: 'Thử tay trước khi đọc', lead: (n) => `Bài này có ${n} trang kéo thả ngắn. Mỗi trang vài bước, kéo một chút là thấy ý chính. Xem trước rồi đọc tiếp sẽ dễ hơn nhiều.`, steps: (n) => `${n} bước`, open: 'Mở trang', skip: 'Hoặc đọc thẳng bài bên dưới, chỗ nào cần sẽ có hình kéo thả ngay trong bài.' },
  en: { head: 'Try it before you read', lead: (n) => `This lesson has ${n} short pages to drag. Each takes a few steps and shows the main idea by hand. A quick look first makes the reading much easier.`, steps: (n) => `${n} steps`, open: 'Open', skip: 'Or read straight on: where it helps, the lesson has a figure to drag right in the text.' },
};

export default function Notebooks({ lang = 'vi', lesson }) {
  const t = T[lang] || T.vi;
  const list = PAGES[lesson] || [];
  if (!list.length) return null;
  return (
    <section className="nbk" aria-labelledby="nbk-h">
      <h2 className="nbk-h" id="nbk-h">{t.head}</h2>
      <p className="nbk-lead">{t.lead(list.length)}</p>
      <ol className="nbk-list">
        {list.map((p, i) => (
          <li key={p.id} className={'c' + (i % 5)}>
            <a href={`/learn/${p.id}/`} className="nbk-card">
              <span className="nbk-no">{i + 1}</span>
              <span className="nbk-tx">
                <span className="nbk-t">{p.title[lang] || p.title.en}</span>
                <span className="nbk-w">{p.what[lang] || p.what.en}</span>
              </span>
              <span className="nbk-go"><span className="nbk-st">{t.steps(p.steps)}</span><span className="nbk-op">{t.open} →</span></span>
            </a>
          </li>
        ))}
      </ol>
      <p className="nbk-skip">{t.skip}</p>
    </section>
  );
}
