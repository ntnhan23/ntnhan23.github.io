import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router'
import App from './App.jsx'
import { getAllPosts, getPostBySlug } from './utils/markdownParser'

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
  return ['/', '/blog', ...posts.map(p => `/blog/${p.slug}`)];
}

// Title and description for the <head> of each pre-rendered page.
export function getMeta(url) {
  const post = url.startsWith('/blog/') ? getPostBySlug(url.slice('/blog/'.length)) : null
  if (post) return { title: `${post.metadata.title} | Nhan Nguyen`, description: post.metadata.summary || '' }
  if (url === '/blog') return { title: 'Blog | Nhan Nguyen', description: 'Competitive programming and backend engineering, written down.' }
  return null
}
