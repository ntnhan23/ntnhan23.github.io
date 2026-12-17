import { useEffect, useRef } from 'react';
import Raw from '../components/Raw';
import { getAllPosts } from '../utils/markdownParser';
import { formatDate } from '../utils/text';
import { loadJudgeStats, flipTheme } from '../lib/site';
import { startStreet, vendorHtml, orbHtml } from '../lib/street';
import Backdrop from '../components/Backdrop';
import { sketchRating, sketchHtml } from '../lib/cfsketch';
import { winterSky, roadHtml, plowHtml } from '../lib/winter';
import { summerLayer, summerTree, summerStreet, fireflies } from '../lib/summer';
import { autumnLayer, autumnTree, autumnStreet, autumnParade, autumnSky, autumnMoon } from '../lib/autumn';
import { springLayer, treeBloom, swallows, tetStreet, fireworks, springStreet, tetMore, tetSky } from '../lib/spring';
import nav from '../components/navHtml';
import { undot, Spaced } from '../lib/undot';
import hero from '../partials/hero.html?raw';
import intro from '../partials/intro.html?raw';
import milestones from '../partials/milestones.html?raw';
import work from '../partials/work.html?raw';
import stack from '../partials/stack.html?raw';
import footer from '../partials/footer.html?raw';
import lamps from '../partials/lamps.html?raw';

// The hero partial holds the street scene; the navigation is shared with the blog pages.
// nhan asked for the "Binary Tree constellation" to go: its lines, its stars and its label
// are cut from the generated drawing here, so the partial itself stays as the generator made it.
// Christmas belongs to the winter months only (html.t-winter, November to January):
// nhan 12-16 "dark là mặc định ko có mùa đông gì hết". Each piece gets the class xm.
const XMAS = [
  ['<g class="santa">', '<g class="santa xm">'],
  ['<g class="n" style="--d:2.7s"><g class="hov"><path d="M0 -122', '<g class="n xm" style="--d:2.7s"><g class="hov"><path d="M0 -122'], // tree and gifts
  ['<g class="n" style="--d:2.9s">', '<g class="n xm" style="--d:2.9s">'], // snowman
  ['<g class="n"><path d="M2.4 -18.4L8.6 -29L12.4 -18Z"', '<g class="n xm"><path d="M2.4 -18.4L8.6 -29L12.4 -18Z"'], // the cat's hat
  ['<g class="n"><text x="984" y="138"', '<g class="n xm"><text x="984" y="138"'], // "(yes, on Christmas Eve)"
];
const xmas = (html) => XMAS.reduce((h, [a, b]) => h.replace(a, () => b), html);
const noConstellation = (html) => html
  .replace(/<g style="--d:2\.3s">(?:<path[^>]*class="s cst"[^>]*\/>)+<\/g>/, '')
  .replace(/<circle[^>]*class="st cs"[^>]*\/>/g, '')
  .replace(/<g style="opacity:\.85"><text[^>]*>the Binary Tree constellation<\/text><\/g>/, '');

// Fewer words at the top of the page. The side paragraph is gone, the status line is three
// plain phrases with space between them (lib/undot.js), and the hint about the
// windows is no longer a line of text beside the buttons: it is a handwritten note in the
// street itself, with an arrow to a window (same pen as "me, still debugging").
const lessText = (html) => html
  .replace(/<p class="wd"[^>]*>I bridge the gap[^<]*<\/p>\n?/, '')
  .replace(/<span class="hand"[^>]*>psst: click a window[^<]*<\/span>\n?/, '')
  .replace('Now building · CPPro Online Judge', 'Now building CPPro Online Judge')
  // phones broke the last phrase as "Ho Chi / Minh City": keep each phrase on one line
  .replace('Backend developer · APCS @ HCMUS · Ho Chi Minh City', '<span class="nw">Backend developer</span> · <span class="nw">APCS @ HCMUS</span> · <span class="nw">Ho Chi Minh City</span>')
  // nhan 12-16: drop "from scratch" so the headline is two lines and the street sits higher
  .replace(' <span class="wd" style="--i:5">from</span> <span class="wd" style="--i:6">scratch.</span>', '<span class="wd" style="--i:5">.</span>')
  .replace('<text x="984" y="122" class="tx an late"',
    '<text x="640" y="160" class="tx an late" font-size="16">psst, click a window</text>'
    + '<path d="M708 168Q748 226 715 303M715 303l-0.8 -9.0M715 303l7.0 -5.6" class="s an2" pathLength="1" style="--d:3.3s"/>'
    + '<text x="984" y="122" class="tx an late"');

// Under the intro text: a sketch of the Codeforces rating (lib/cfsketch.js), so the column
// is not left empty next to the judges list.
const introHtml = undot(intro)
  .replace('<p class="h" style="flex: 999 1 420px; min-width: 0;', () => '<div class="intro-l"><p class="h" style="')
  // nhan 12-16: fewer words here
  .replace(/>From national olympiads to system internals\. I like problems where the <em>/, () => '>Where the <em>')
  .replace('both matter.</p>', () => 'both matter.</p>' + sketchHtml + '</div>');
const milestonesHtml = undot(milestones);
const workHtml = undot(work);
const stackHtml = undot(stack);
const footerHtml = undot(footer);

// The vendor and the handle on the sun and moon are laid over the street; lib/street.js runs them.
// Winter nights add their own sky behind the street, right after its horizon glow, and a
// snowy lane with the plow over it (lib/winter.js; hidden in every other theme).
const withWinter = (html) => html.replace('class="hzr"/>', () => 'class="hzr"/>' + winterSky);
// Spring adds blossoms to the street tree, swallows in the sky, and petals or drizzle over
// the hero (lib/spring.js; hidden outside spring and Tết).
const withSpring = (html) => html
  .replace('<circle cx="1205.0" cy="370.0" r="10" class="b" pathLength="1"/>', (m) => m + treeBloom + summerTree + autumnTree)
  .replace('class="hzr"/>', () => 'class="hzr"/>' + swallows + fireworks + tetSky + autumnSky)
  .replace('<circle cx="1205.0" cy="370.0" r="10" class="b" pathLength="1"/>', (m) => m + tetStreet + springStreet + tetMore + summerStreet + fireflies + autumnStreet + autumnParade)
  // autumn: the full moon of Trung thu over the hero moon (after its craters)
  .replace('<path d="M1380 66a5 5 0 1 0 .1 0M1402 86a7 7 0 1 0 .1 0M1398 62a2.5 2.5 0 1 0 .1 0" class="s" style="opacity:.45"/>', (m) => m + autumnMoon);
const heroHtml = withSpring(withWinter(xmas(undot(lessText(noConstellation(hero)))))).replace('<!--nav-->', nav) + roadHtml + vendorHtml + plowHtml + orbHtml + springLayer('hspr', 4401, 16, 34) + summerLayer('hsum', 4402, 14, 22) + autumnLayer('haut', 4403, 18);

function LatestWriting() {
  const post = getAllPosts()[0];
  return (
    <section className="wrap sec-writing">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16 }}>
        <div className="rv" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="mono" style={{ color: 'var(--mute)' }}><Spaced parts={['03', 'Blog']} /></div>
          <h2 className="h" style={{ fontSize: 'clamp(36px, 4.6vw, 56px)' }}>Latest <em>writing</em>.</h2>
        </div>
        <a className="btn" href="/blog">All posts</a>
      </div>
      {post && (
        <a href={`/blog/${post.slug}`} className="card rv postcard">
          <div className="postcard-text">
            <div className="mono" style={{ color: 'var(--mute)' }}>
              <Spaced parts={[formatDate(post.metadata.date), ...(post.metadata.tags || [])]} />
            </div>
            <h3 className="h" style={{ fontSize: 'clamp(24px, 3vw, 34px)' }}>{post.metadata.title}</h3>
            {post.metadata.summary && <p style={{ margin: 0, color: 'var(--mute)', maxWidth: '60ch' }}>{post.metadata.summary}</p>}
          </div>
          <Raw className="lmps" aria-hidden="true" html={lamps} />
        </a>
      )}
    </section>
  );
}

export default function Home() {
  const main = useRef(null);
  useEffect(() => { loadJudgeStats(main.current); sketchRating(main.current); }, []);
  // the blog sky's branches wait until the hero has mostly scrolled away (pages.css, review fixes)
  useEffect(() => {
    const hero = document.querySelector('.herosec');
    if (!hero || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([e]) => document.documentElement.classList.toggle('past-hero', e.intersectionRatio < 0.35), { threshold: [0, 0.35, 0.6, 1] });
    io.observe(hero);
    return () => { io.disconnect(); document.documentElement.classList.remove('past-hero'); };
  }, []);
  useEffect(() => {
    const street = document.querySelector('.herosec');
    return street ? startStreet(street, flipTheme) : undefined;
  }, []);

  return (
    <>
      <Backdrop />
      <Raw tag="section" className="herosec" html={heroHtml} />
      <main className="home-main" ref={main}>
        <Raw tag="section" className="wrap rv sec-intro" html={introHtml} />
        <Raw tag="section" id="milestones" className="wrap sec-milestones" html={milestonesHtml} />
        <Raw tag="section" id="work" className="wrap sec-work" html={workHtml} />
        <Raw tag="section" className="wrap rv sec-stack" html={stackHtml} />
        <LatestWriting />
      </main>
      <Raw tag="footer" id="contact" html={footerHtml} />
    </>
  );
}
