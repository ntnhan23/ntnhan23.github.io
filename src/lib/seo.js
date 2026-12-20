// Names, descriptions and titles that search engines and link previews read.
// Used by entry-server.jsx (the <head> of every pre-rendered page) and by the app (tab title).
import { getPostBySlug, getLessonBySlug } from '../utils/markdownParser'

export const SITE = {
  url: 'https://ntnhan23.github.io',
  brand: 'nahn', // the name shown in tab titles and link previews
  name: 'Nhan Nguyen',
  fullName: 'Nguyễn Thành Nhân',
  fullNamePlain: 'Nguyen Thanh Nhan',
  title: 'nahn | Nhan Nguyen',
  description: 'nahn is Nhan Nguyen (Nguyễn Thành Nhân, ntnhan23): backend developer and competitive programmer at HCMUS, co-founder of CPPro Online Judge, VOI and ICPC medalist.',
  blogDescription: 'Notes on competitive programming and backend engineering by nahn (Nhan Nguyen): contest editorials (VOI, ICPC), algorithms and system internals.',
  image: '/og.png',
  profiles: [
    'https://github.com/ntnhan23',
    'https://www.linkedin.com/in/nahn23/',
    'https://codeforces.com/profile/fan_lamu',
    'https://oj.vnoi.info/user/nahn',
    'https://atcoder.jp/users/fan_lamu',
    'https://leetcode.com/u/Proteam23/',
    'https://www.facebook.com/thanh.nhan.269619/',
    'https://x.com/nahn2305',
  ],
}

// A post is taken as Vietnamese when its title or summary uses Vietnamese letters;
// `lang: "en"` or `lang: "vi"` in the front matter overrides the guess.
export const langOf = (post) => post.metadata.lang
  || (/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i.test(`${post.metadata.title} ${post.metadata.summary || ''}`) ? 'vi' : 'en')

// The <title> of a page, from its path ('/', '/blog', '/blog/<slug>').
export function pageTitle(pathname) {
  const path = pathname.replace(/\/+$/, '')
  const m = /^\/blog\/([^/]+)$/.exec(path)
  const post = m && getPostBySlug(decodeURIComponent(m[1]))
  if (post) return `${post.metadata.title} | ${SITE.brand}`
  const l = /^\/learn\/([^/]+\/[^/]+)$/.exec(path)
  const lesson = l && getLessonBySlug(decodeURIComponent(l[1]))
  if (lesson) return `${lesson.metadata.title} | Learn | ${SITE.brand}`
  if (path === '/blog') return `Blog | ${SITE.brand}`
  if (path === '/learn') return `Learn | ${SITE.brand}`
  return SITE.title
}
