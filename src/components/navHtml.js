import nav from '../partials/nav.html?raw';

// The navigation partial is generated from the mock; the Learn link is added here so a
// regenerated partial keeps it.
const blog = /<a href="\/blog" class="nl"[^>]*>Blog<\/a>/;
export default nav.replace(blog, (a) => a + a.replace('href="/blog"', 'href="/learn"').replace('>Blog<', '>Learn<'));
