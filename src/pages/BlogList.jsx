import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BlogTop, BlogFoot } from '../components/BlogChrome';
import { getAllPosts } from '../utils/markdownParser';
import { formatDate } from '../utils/text';
import Raw from '../components/Raw';
import lamps from '../partials/lamps.html?raw';

const TITLE = ['Notes', 'from', 'the'];

export default function BlogList() {
  const posts = getAllPosts();
  const tags = useMemo(() => [...new Set(posts.flatMap((p) => p.metadata.tags || []))], [posts]);
  const [tag, setTag] = useState(null);
  const shown = tag ? posts.filter((p) => (p.metadata.tags || []).includes(tag)) : posts;

  return (
    <>
      <BlogTop />
      <main className="wrap blog-main">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="mono" style={{ color: 'var(--mute)' }}>Blog</div>
          <h1 className="h" style={{ fontSize: 'clamp(44px, 7vw, 88px)' }}>
            {TITLE.map((w, i) => <span key={w}><span className="wd" style={{ '--i': i }}>{w}</span>{' '}</span>)}
            <em><span className="wd" style={{ '--i': 3 }}>contest</span> <span className="wd" style={{ '--i': 4 }}>floor</span></em>.
          </h1>
          <p style={{ margin: 0, fontSize: 19, color: 'var(--mute)', maxWidth: '56ch' }}>
            Competitive programming and backend engineering, written down.
          </p>
        </div>

        {tags.length > 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {[null, ...tags].map((t) => (
              <button key={t || 'all'} type="button" className={'btn tagb' + (t === tag ? ' on' : '')} aria-pressed={t === tag} onClick={() => setTag(t)}>
                {t || 'All'}
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', borderBottom: '1px solid var(--hair)' }}>
          {shown.map((post) => (
            <Link key={post.slug} to={`/blog/${post.slug}`} className="row up postrow">
              <div className="mono" style={{ flex: '0 0 110px', color: 'var(--mute)' }}>{formatDate(post.metadata.date)}</div>
              <div style={{ flex: '999 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h2 className="h" style={{ fontSize: 'clamp(26px, 3.2vw, 38px)' }}>{post.metadata.title}</h2>
                {post.metadata.summary && <p style={{ margin: 0, color: 'var(--mute)', maxWidth: '60ch' }}>{post.metadata.summary}</p>}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(post.metadata.tags || []).map((t) => <span className="chip" key={t}>{t}</span>)}
                </div>
              </div>
              <Raw className="lmps" aria-hidden="true" html={lamps} />
            </Link>
          ))}
        </div>
      </main>
      <BlogFoot />
    </>
  );
}
