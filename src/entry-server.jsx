import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './App.jsx'
import { getAllPosts, getPostBySlug, getAllLessons, getLessonBySlug } from './utils/markdownParser'
import REDIRECTS from './learn/redirects.json'
import { SITE, langOf, pageTitle } from './lib/seo'

export function render(url) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url} basename={import.meta.env.BASE_URL || '/'}>
        <App />
      </StaticRouter>
    </StrictMode>
  )
  return { html }
}

export function getRoutes() {
  const posts = getAllPosts();
  return ['/', '/blog', '/learn', ...posts.map(p => `/blog/${p.slug}`), ...getAllLessons().map((l) => `/learn/${l.slug}`)];
}

// Old addresses of pages that moved: each gets a small page that sends the reader on.
export function getRedirects() {
  return REDIRECTS;
}

// ── What search engines and link previews read ──────────────────────────────
// prerender.js turns this into the <head> tags, the sitemap and the RSS feed.
const person = {
  '@type': 'Person',
  '@id': `${SITE.url}/#me`,
  name: SITE.name,
  alternateName: [SITE.brand, SITE.fullName, SITE.fullNamePlain, 'ntnhan23', 'fan_lamu'],
  url: `${SITE.url}/`,
  image: SITE.url + SITE.image,
  jobTitle: 'Backend developer',
  description: 'Backend developer and competitive programmer. Co-founder of CPPro Online Judge.',
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'University of Science, VNU-HCM (HCMUS)' },
  knowsAbout: ['Competitive programming', 'Algorithms', 'Backend development', 'Online judges', 'C++', 'Django'],
  sameAs: SITE.profiles,
}

export function getMeta(url) {
  const path = url === '/' ? '/' : `${url}/`
  const base = { url: SITE.url + path, image: SITE.url + SITE.image, type: 'website', lang: 'en' }
  const post = url.startsWith('/blog/') ? getPostBySlug(url.slice('/blog/'.length))
    : url.startsWith('/learn/') ? getLessonBySlug(url.slice('/learn/'.length)) : null
  const crumb = url.startsWith('/learn/') ? { name: 'Learn', item: `${SITE.url}/learn/` } : { name: 'Blog', item: `${SITE.url}/blog/` }

  if (post) {
    const { title, summary = '', date, tags = [] } = post.metadata
    const lang = langOf(post)
    return {
      ...base,
      type: 'article',
      lang,
      title: pageTitle(url),
      description: summary,
      published: date,
      tags,
      jsonLd: [{
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: title,
        description: summary,
        datePublished: date,
        inLanguage: lang,
        keywords: tags.join(', '),
        url: base.url,
        mainEntityOfPage: base.url,
        image: base.image,
        author: { '@type': 'Person', '@id': `${SITE.url}/#me`, name: SITE.name, url: `${SITE.url}/` },
      }, {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE.url}/` },
          { '@type': 'ListItem', position: 2, ...crumb },
          { '@type': 'ListItem', position: 3, name: title, item: base.url },
        ],
      }],
    }
  }

  if (url === '/learn') {
    return {
      ...base,
      title: pageTitle(url),
      description: 'Class notes, drawn out: one notebook per university subject, every chapter built on one worked example, some with a figure you can drag.',
    }
  }

  if (url === '/blog') {
    return {
      ...base,
      title: pageTitle(url),
      description: SITE.blogDescription,
      jsonLd: [{
        '@context': 'https://schema.org',
        '@type': 'Blog',
        name: `Blog | ${SITE.brand}`,
        description: SITE.blogDescription,
        url: base.url,
        author: { '@id': `${SITE.url}/#me` },
        blogPost: getAllPosts().map((p) => ({ '@type': 'BlogPosting', headline: p.metadata.title, datePublished: p.metadata.date, url: `${SITE.url}/blog/${p.slug}/` })),
      }],
    }
  }

  return {
    ...base,
    type: 'profile',
    title: pageTitle(url),
    description: SITE.description,
    jsonLd: [
      { '@context': 'https://schema.org', ...person },
      { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.brand, alternateName: [SITE.name, SITE.fullName], url: `${SITE.url}/`, author: { '@id': `${SITE.url}/#me` } },
    ],
  }
}

export const getSite = () => SITE

export function getFeed() {
  return getAllPosts().map((p) => ({ title: p.metadata.title, summary: p.metadata.summary || '', date: p.metadata.date, tags: p.metadata.tags || [], url: `${SITE.url}/blog/${p.slug}/` }))
}
