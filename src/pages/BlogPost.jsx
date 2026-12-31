import { Fragment, createElement, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { BlogTop, BlogFoot } from '../components/BlogChrome';
import { Spaced } from '../lib/undot';
import CodeBlock from '../components/CodeBlock';
import remarkNotebook, { tagColor } from '../utils/remarkNotebook';
import Raw from '../components/Raw';
import { getPostBySlug, getLessonBySlug } from '../utils/markdownParser';
import { placeOf } from '../learn/sequence';
import REDIRECTS from '../learn/redirects.json';
import { formatDate, outline } from '../utils/text';
import { titleIsMorphing } from '../lib/site';
import { langOf } from '../lib/seo';
import { FIGS } from '../figs';

// Hand-drawn figures: an image whose path is figures/<name>.svg is drawn inline from
// src/posts/figures, so its colours follow the night / day theme. The alt text is the caption.
const figures = import.meta.glob('../posts/figures/*.svg', { query: '?raw', import: 'default', eager: true });
const figureOf = (node) => {
  const img = node.children.length === 1 && node.children[0].tagName === 'img' ? node.children[0] : null;
  const m = img && /^figures\/([\w-]+)\.svg$/.exec(img.properties.src || '');
  const svg = m && figures[`../posts/figures/${m[1]}.svg`];
  if (svg) return { svg, caption: img.properties.alt || '' };
  // figures/<name>.fig: a figure the reader can drag (src/figs)
  const f = img && /^figures\/([\w-]+)\.fig$/.exec(img.properties.src || '');
  return f && FIGS[f[1]] ? { Live: FIGS[f[1]], caption: img.properties.alt || '' } : null;
};

// "**ĐPT**: O(...)" / "**Complexity**: ..." lines get their own highlighted look.
const COMPLEXITY = /^(ĐPT|Độ phức tạp|Complexity)/i;

const textOf = (node) => (node.type === 'text' ? node.value : (node.children || []).map(textOf).join(''));

// A post written in both languages names its twin with `translation:` in the front matter.
// The switch is a two-segment pill; the thumb slides to the language picked before the page swaps.
const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const calmMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// VI | EN pill on a post that has a translation. Switching is not a page change:
// the thumb slides, the text fades out, the twin post replaces it at the same
// reading position and fades back in (no page transition, no jump to the top).
function LangSwitch({ lang, here, other, base }) {
  const [on, setOn] = useState(lang);
  const navigate = useNavigate();
  const go = (e, code) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (code === lang) return;
    setOn(code);
    const art = document.querySelector('.art');
    const max = document.documentElement.scrollHeight - innerHeight;
    const state = { langSwitch: true, at: max > 0 ? scrollY / max : 0 };
    if (calmMotion()) return navigate(`${base}/${other}`, { state });
    art && art.classList.add('lsw-out');
    document.documentElement.classList.add('lsw-out-nav');
    setTimeout(() => navigate(`${base}/${other}`, { state }), 260);
  };
  const seg = (code) => {
    const mine = code === lang;
    return (
      <a href={`${base}/${mine ? here : other}`} lang={code} hrefLang={code} aria-current={mine ? 'page' : undefined}
        className={on === code ? 'on' : undefined} onClick={(e) => go(e, code)}>
        {code.toUpperCase()}
      </a>
    );
  };
  return (
    <nav className="lsw" data-on={on} aria-label={lang === 'vi' ? 'Ngôn ngữ' : 'Language'}>
      {seg('vi')}{seg('en')}
    </nav>
  );
}

// The end of a lesson: the lessons before and after it, and the way back to the shelf.
function LessonNav({ place, lang }) {
  const vi = lang === 'vi';
  const card = (l, dir) => l && (
    <a className={'lnav-c ' + dir} href={`/learn/${l.slug}`}>
      <span className="mono">{dir === 'prev' ? (vi ? '← Bài trước' : '← Previous') : (vi ? 'Bài tiếp →' : 'Next →')}</span>
      <span className="lnav-t"><b>{l.no}</b> {l.title}</span>
    </a>
  );
  return (
    <nav className="lnav" aria-label={vi ? 'Chuyển bài' : 'Lessons'}>
      <div className="lnav-row">
        {card(place.prev, 'prev') || <span />}
        {card(place.next, 'next') || <span className="lnav-c next none"><span className="mono">{vi ? 'Bài tiếp' : 'Next'}</span><span className="lnav-t">{vi ? 'đang viết' : 'being written'}</span></span>}
      </div>
      <a className="lnav-back hand" href="/learn">{vi ? `về kệ Learn, cuốn ${place.subject.title}` : `back to the Learn shelf, ${place.subject.title}`}</a>
    </nav>
  );
}

export default function BlogPost({ learn = false }) {
  const params = useParams();
  const slug = learn ? `${params.subject}/${params.lesson}` : params.slug;
  const post = learn ? getLessonBySlug(slug) : getPostBySlug(slug);
  const base = learn ? '/learn' : '/blog';
  const place = learn && post ? placeOf(slug) : null;
  const headings = useMemo(() => (post ? outline(post.content) : []), [post]);
  const [active, setActive] = useState('');
  // When the title flies in from the list, it must not also play its own entrance.
  const [flownIn] = useState(titleIsMorphing);

  const { state } = useLocation();
  useBrowserLayoutEffect(() => {
    if (!state || !state.langSwitch) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    window.scrollTo({ top: Math.round(state.at * max), behavior: 'instant' });
    const art = document.querySelector('.art');
    if (!art) return;
    if (calmMotion()) { art.classList.remove('lsw-out'); document.documentElement.classList.remove('lsw-out-nav'); return; }
    // The twin is drawn still faded out; two frames later the fade is lifted, so the
    // text eases back in. (A CSS animation here would restart the title's entrance.)
    const root = document.documentElement.classList;
    let f2 = 0;
    const f1 = requestAnimationFrame(() => { f2 = requestAnimationFrame(() => { art.classList.remove('lsw-out'); root.remove('lsw-out-nav'); }); });
    return () => { cancelAnimationFrame(f1); cancelAnimationFrame(f2); art.classList.remove('lsw-out'); root.remove('lsw-out-nav'); };
  }, [slug, state]);

  // The table of contents lists the two shallowest heading levels of the post.
  const top = headings.length ? Math.min(...headings.map((h) => h.level)) : 1;
  const toc = headings.filter((h) => h.level <= top + 1);
  // Solution posts go one level deeper: the "Subtask ..." and "Cách khác" headings, each under the entry it belongs to.
  // `part` is the shallowest heading above, so that only the problem being read shows its subtasks.
  const nav = [];
  if (!learn) {
    let part = '', under = '';
    for (const h of headings) {
      if (h.level <= top) part = h.id;
      if (h.level <= top + 1) { under = h.id; nav.push({ ...h, part }); } else if (h.level === top + 2 && /^(Subtask|Cách khác)\b/i.test(h.text)) nav.push({ ...h, part, under, short: h.text.split(':')[0] });
    }
  }
  const spied = learn ? toc : nav;
  const here = nav.find((h) => h.id === active) || nav[0] || {};
  const subtasksOf = (match) => nav.filter((h) => h.under && match(h));

  // Highlight the section being read.
  useEffect(() => {
    if (!spied.length) return undefined;
    // Checked a few times a second, not on every frame: while the page is flying past,
    // nothing should ask the browser to stop and measure.
    let timer = 0;
    const update = () => {
      timer = 0;
      let current = '';
      for (const h of spied) {
        const el = document.getElementById(h.id);
        if (el && el.getBoundingClientRect().top <= 140) current = h.id;
      }
      setActive(current);
    };
    const onScroll = () => { if (!timer) timer = setTimeout(update, 110); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(timer); };
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  // The post body is drawn once per post: scrolling only moves the highlight in the
  // table of contents and must not rebuild every formula, figure and code block.
  const body = useMemo(() => {
    if (!post) return null;
    const idByLine = Object.fromEntries(headings.map((h) => [h.line, h.id]));
    const heading = (tag) => function Heading({ node, children }) {
      return createElement(tag, { id: idByLine[node.position && node.position.start.line] }, children);
    };
    return (
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath, [remarkNotebook, { lang: langOf(post) }]]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ node, ...props }) => (props.href && props.href.startsWith('/') && !props.href.startsWith('//')) // eslint-disable-line no-unused-vars
            ? <a {...props} />
            : <a {...props} target="_blank" rel="noopener noreferrer" />,
          h1: heading('h2'), // the page title is the only h1
          h2: heading('h3'),
          h3: heading('h4'),
          h4: heading('h5'),
          p({ node, children }) {
            const fig = figureOf(node);
            if (!fig) {
              const lead = node.children[0];
              const cx = lead && lead.tagName === 'strong' && COMPLEXITY.test(textOf(lead));
              return <p className={cx ? 'cx' : undefined}>{children}</p>;
            }
            return (
              <figure className={fig.Live ? 'fig live' : 'fig'}>
                {fig.Live ? <fig.Live lang={langOf(post)} /> : <Raw html={fig.svg} />}
                {fig.caption && <figcaption>{fig.caption}</figcaption>}
              </figure>
            );
          },
          pre({ node }) {
            const code = node.children.find((c) => c.tagName === 'code') || node;
            const cls = (code.properties && code.properties.className) || [];
            const lang = (cls.find((c) => String(c).startsWith('language-')) || '').slice(9);
            return <CodeBlock code={textOf(code).replace(/\n$/, '')} lang={lang} />;
          },
          code: ({ node, ...props }) => <code className="cd" {...props} />, // eslint-disable-line no-unused-vars
          table: ({ node, ...props }) => <div className="tblw"><table {...props} /></div>, // eslint-disable-line no-unused-vars
        }}
      >
        {post.content}
      </ReactMarkdown>
    );
  }, [post, headings]);

  if (!post && !learn && REDIRECTS[`/blog/${slug}`]) return <Navigate to={REDIRECTS[`/blog/${slug}`]} replace />;
  if (!post) {
    return (
      <>
        <BlogTop />
        <main className="wrap blog-main">
          <h1 className="h" style={{ fontSize: 'clamp(36px, 5vw, 60px)' }}>This post is <em>not here</em>.</h1>
          <p style={{ margin: 0, color: 'var(--mute)' }}>It may have been renamed or removed.</p>
          <div><a className="btn" href="/blog">Back to the blog</a></div>
        </main>
        <BlogFoot />
      </>
    );
  }

  const { title, date, author, tags = [], translation } = post.metadata;
  const lang = langOf(post);
  const twin = translation && (learn ? getLessonBySlug(translation) : getPostBySlug(translation));

  return (
    <>
      <BlogTop />
      <main className="wrap post-main">
        <nav aria-label="Table of contents" className="tocnav">
          {learn
            ? <a href="/learn" className="mono" style={{ padding: '14px 0', textDecoration: 'none' }}>← Learn</a>
            : <a href="/blog" className="mono" style={{ padding: '14px 0', textDecoration: 'none' }}>← Blog</a>}
          {toc.length > 0 && <div className="mono" style={{ color: 'var(--mute)', padding: '18px 0 8px' }}>{learn ? (lang === 'vi' ? 'Trong bài' : 'In this lesson') : 'In this post'}</div>}
          {toc.map((h) => {
            const subtasks = subtasksOf((v) => v.under === h.id), open = subtasks.length > 0 && subtasks[0].part === here.part;
            return (
              <Fragment key={h.id}>
                <a href={`#${h.id}`} className={'toc' + (h.level > top ? ' sub' : '') + (h.id === active ? ' on' : here.under === h.id ? ' in' : '')}>{h.text}</a>
                {subtasks.length > 0 && (
                  <div className={'tocst' + (open ? ' open' : '')} inert={!open}>
                    <div>{subtasks.map((v) => <a key={v.id} href={`#${v.id}`} className={'toc sub2' + (v.id === active ? ' on' : '')}>{v.short}</a>)}</div>
                  </div>
                )}
              </Fragment>
            );
          })}
        </nav>

        <article className="art f0" lang={lang}>
          <header className="arthead">
            <div className="artmeta">
              <div className="mono" style={{ color: 'var(--mute)' }}>
                {place
                  ? <Spaced parts={[place.subject.title, (lang === 'vi' ? (place.no.includes('.') ? 'Bài ' : 'Phần ') : (place.no.includes('.') ? 'Lesson ' : 'Part ')) + place.no]} />
                  : <Spaced parts={[formatDate(date), author]} />}
              </div>
              {twin && <LangSwitch key={post.slug} lang={lang} here={post.slug} other={twin.slug} base={base} />}
            </div>
            <h1 className={flownIn ? 'h' : 'h up'} style={{ fontSize: 'clamp(30px, 3.8vw, 44px)' }}>{title}</h1>
            {tags.length > 0 && <div className="arttags">{tags.map((t) => <span className={`chip c-${tagColor(t)}`} key={t}>{t}</span>)}</div>}
          </header>
          {toc.length > 0 && (
            <details className="tocm">
              <summary className="mono">In this post</summary>
              <div className="tocml">
                {toc.filter((h) => h.level <= top).map((h) => {
                  const subtasks = subtasksOf((v) => v.part === h.id);
                  return (
                    <Fragment key={h.id}>
                      <a href={`#${h.id}`} className="toc">{h.text}</a>
                      {subtasks.length > 0 && <div className="tocms">{subtasks.map((v) => <a key={v.id} href={`#${v.id}`}>{v.short}</a>)}</div>}
                    </Fragment>
                  );
                })}
              </div>
            </details>
          )}
          <div className="md">
            {body}
          </div>
          {place && <LessonNav place={place} lang={lang} />}
        </article>
      </main>
      <BlogFoot />
    </>
  );
}
