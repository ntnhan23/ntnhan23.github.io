// Tells search engines that speak IndexNow (Bing, Yandex, Naver, Seznam...) which pages are
// new or changed, so a new post is picked up within hours instead of waiting for a crawl.
// Google does not take part in IndexNow: it finds new posts through sitemap.xml and links.
//
// Run by .github/workflows/deploy.yml after every deploy:
//   - a post under src/posts was added or edited in the push  -> that post, the blog list and the home page
//   - the key file is new, or the workflow was started by hand -> every page
//   - anything else (design or code changes)                   -> nothing is sent
// The key is public by design: public/<key>.txt proves the site owner sent the request.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'

const SITE = 'https://ntnhan23.github.io'
const ENDPOINT = 'https://api.indexnow.org/indexnow'
const { BEFORE = '', AFTER = 'HEAD', ALL = '', DRY_RUN = '' } = process.env

const keyFile = fs.readdirSync('public').find((f) => /^[a-f0-9]{32}\.txt$/.test(f) && fs.readFileSync(`public/${f}`, 'utf8').trim() === f.slice(0, -4))
if (!keyFile) { console.error('No IndexNow key file in public/'); process.exit(1) }
const key = keyFile.slice(0, -4)

const postUrl = (file) => `${SITE}/blog/${file.split('/').pop().replace(/\.md$/, '')}/`
const allPosts = () => fs.readdirSync('src/posts').filter((f) => f.endsWith('.md')).map(postUrl)

// Files added or modified by this push; null when the history cannot tell (first push, force push).
function changedFiles() {
  if (!/^[0-9a-f]{40}$/.test(BEFORE) || /^0+$/.test(BEFORE)) return null
  try {
    return execFileSync('git', ['diff', '--name-only', '--diff-filter=AM', BEFORE, AFTER], { encoding: 'utf8' }).split('\n').filter(Boolean)
  } catch { return null }
}

const changed = changedFiles()
let urls = []
if (ALL || changed === null || changed.includes(`public/${keyFile}`)) {
  urls = [`${SITE}/`, `${SITE}/blog/`, ...allPosts()]
} else {
  const posts = changed.filter((f) => /^src\/posts\/[^/]+\.md$/.test(f)).map(postUrl)
  if (posts.length) urls = [`${SITE}/`, `${SITE}/blog/`, ...posts]
}

if (!urls.length) { console.log('No post was added or edited in this push: nothing to send.'); process.exit(0) }

const body = { host: new URL(SITE).host, key, keyLocation: `${SITE}/${keyFile}`, urlList: urls }
console.log(`Sending ${urls.length} URL(s) to IndexNow:\n` + urls.map((u) => '  ' + u).join('\n'))
if (DRY_RUN) { console.log(JSON.stringify(body, null, 2)); process.exit(0) }

const res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(body) })
const text = (await res.text()).slice(0, 300)
console.log(`IndexNow answered ${res.status} ${res.statusText} ${text}`)
// 200 = received, 202 = received, key check pending. Anything else is a real refusal.
process.exit(res.status === 200 || res.status === 202 ? 0 : 1)
