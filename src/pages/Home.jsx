import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import Raw from '../components/Raw';
import { getAllPosts } from '../utils/markdownParser';
import { formatDate } from '../utils/text';
import { loadJudgeStats } from '../lib/site';
import nav from '../partials/nav.html?raw';
import hero from '../partials/hero.html?raw';
import intro from '../partials/intro.html?raw';
import milestones from '../partials/milestones.html?raw';
import work from '../partials/work.html?raw';
import stack from '../partials/stack.html?raw';
import footer from '../partials/footer.html?raw';
import lamps from '../partials/lamps.html?raw';

// The hero partial holds the street scene; the navigation is shared with the blog pages.
const heroHtml = hero.replace('<!--nav-->', nav);

function LatestWriting() {
  const post = getAllPosts()[0];
  return (
    <section className="wrap sec-writing">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="mono" style={{ color: 'var(--mute)' }}>03 · Blog</div>
          <h2 className="h" style={{ fontSize: 'clamp(36px, 4.6vw, 56px)' }}>Latest <em>writing</em>.</h2>
        </div>
        <Link className="btn" to="/blog">All posts</Link>
      </div>
      {post && (
        <Link to={`/blog/${post.slug}`} className="card rv postcard">
          <div className="postcard-text">
            <div className="mono" style={{ color: 'var(--mute)' }}>
              {[formatDate(post.metadata.date), ...(post.metadata.tags || [])].join(' · ')}
            </div>
            <h3 className="h" style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}>{post.metadata.title}</h3>
            {post.metadata.summary && <p style={{ margin: 0, color: 'var(--mute)', maxWidth: '60ch' }}>{post.metadata.summary}</p>}
          </div>
          <Raw className="lmps" aria-hidden="true" html={lamps} />
        </Link>
      )}
    </section>
  );
}

export default function Home() {
  const main = useRef(null);
  useEffect(() => { loadJudgeStats(main.current); }, []);

  return (
    <>
      <Raw tag="section" html={heroHtml} />
      <main className="home-main" ref={main}>
        <Raw tag="section" className="wrap rv sec-intro" html={intro} />
        <Raw tag="section" id="milestones" className="wrap sec-milestones" html={milestones} />
        <Raw tag="section" id="work" className="wrap sec-work" html={work} />
        <Raw tag="section" className="wrap rv sec-stack" html={stack} />
        <LatestWriting />
      </main>
      <Raw tag="footer" id="contact" html={footer} />
    </>
  );
}
