import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const toAbsolute = (p) => path.resolve(__dirname, p)

// Wait for both builds to finish before running this
const template = fs.readFileSync(toAbsolute('dist/index.html'), 'utf-8')
const { render, getRoutes, getMeta, getFeed, getSite, getRedirects } = await import(new URL('./dist/server/entry-server.js', import.meta.url))
const SITE = getSite()

const routesToPrerender = getRoutes()

const domain = SITE.url;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

// Everything a search engine or a link preview reads from the <head> of one page.
function headTags(meta) {
  const og = (name, value) => `<meta property="${name}" content="${esc(value)}" />`
  const tags = [
    `<title>${esc(meta.title)}</title>`,
    `<meta name="description" content="${esc(meta.description)}" />`,
    `<meta name="author" content="${esc(SITE.name)}" />`,
    `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    `<link rel="canonical" href="${esc(meta.url)}" />`,
    `<link rel="alternate" type="application/rss+xml" title="${esc(SITE.brand)} | Blog" href="${domain}/rss.xml" />`,
    og('og:site_name', SITE.brand),
    og('og:type', meta.type),
    og('og:title', meta.title),
    og('og:description', meta.description),
    og('og:url', meta.url),
    og('og:image', meta.image),
    og('og:image:width', '1200'),
    og('og:image:height', '630'),
    og('og:locale', meta.lang === 'vi' ? 'vi_VN' : 'en_US'),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(meta.title)}" />`,
    `<meta name="twitter:description" content="${esc(meta.description)}" />`,
    `<meta name="twitter:image" content="${esc(meta.image)}" />`,
  ]
  if (meta.published) tags.push(og('article:published_time', meta.published), og('article:author', SITE.name))
  for (const tag of meta.tags || []) tags.push(og('article:tag', tag))
  for (const data of meta.jsonLd || []) tags.push(`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`)
  return tags.map((t) => '    ' + t).join('\n')
}

console.log(`Starting prerender for ${routesToPrerender.length} routes...`)

for (const url of routesToPrerender) {
  const { html } = render(url)

  const seoBlock = /[ \t]*<!-- seo:start[\s\S]*?<!-- seo:end -->/
  if (!seoBlock.test(template)) throw new Error('index.html lost its seo:start / seo:end block')
  const finalHtml = template
    .replace(`<!--app-html-->`, () => html)
    .replace(seoBlock, () => headTags(getMeta(url)))

  let filePath;
  if (url === '/') {
    filePath = 'dist/index.html'; // Overwrite the main index.html
  } else {
    filePath = `dist${url}/index.html`;
  }
  
  const absoluteFilePath = toAbsolute(filePath);
  const dirPath = path.dirname(absoluteFilePath)
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
  fs.writeFileSync(absoluteFilePath, finalHtml)
  console.log('Pre-rendered:', filePath)
}

// Pages that moved: a tiny page at the old address that forwards to the new one
for (const [from, to] of Object.entries(getRedirects())) {
  const file = toAbsolute(`dist${from}/index.html`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="${domain}${to}/"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0; url=${to}/"><script>location.replace(${JSON.stringify(to + '/')} + location.hash)</script></head><body><a href="${to}/">${to}</a></body></html>`)
  console.log('Redirect:', from, '->', to)
}

// Generate sitemap.xml
const date = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routesToPrerender.map(url => `  <url>
    <loc>${domain}${url === '/' ? '/' : url + '/'}</loc>
    <lastmod>${date}</lastmod>
  </url>`).join('\n')}
</urlset>`;

fs.writeFileSync(toAbsolute('dist/sitemap.xml'), sitemap, 'utf-8');
console.log('Sitemap generated: dist/sitemap.xml');

// RSS feed of the blog, for feed readers and as one more way for crawlers to find new posts
const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(SITE.brand)} | Blog</title>
  <link>${domain}/blog/</link>
  <description>${esc(SITE.blogDescription)}</description>
  <atom:link href="${domain}/rss.xml" rel="self" type="application/rss+xml" />
${getFeed().map((post) => `  <item>
    <title>${esc(post.title)}</title>
    <link>${post.url}</link>
    <guid>${post.url}</guid>
    <pubDate>${new Date(post.date).toUTCString()}</pubDate>
    <description>${esc(post.summary)}</description>
${post.tags.map((tag) => `    <category>${esc(tag)}</category>`).join('\n')}
  </item>`).join('\n')}
</channel>
</rss>`;
fs.writeFileSync(toAbsolute('dist/rss.xml'), rss, 'utf-8');
console.log('Feed generated: dist/rss.xml');

// Remove dist/server because we don't need it on Github Pages
fs.rmSync(toAbsolute('dist/server'), { recursive: true, force: true })
console.log('✅ Pre-rendering complete!')
