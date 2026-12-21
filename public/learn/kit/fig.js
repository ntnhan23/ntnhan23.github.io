/* Shared engine of every course figure. A figure calls Fig.create({...}) once; see figures/_template/index.html.
   It supplies: layout, steps, VI/EN, theme, animation, drag + keyboard handles, TRY tasks, Auto-play, Free play, window.__fig. */
(() => {
const UI = {
  vi: {lesson:'Bài', steps:'Các bước', step:'Bước', key:'Ý chính', tryit:'Thử', back:'Trước', next:'Tiếp', again:'Học lại', free:'Tự do', play:'Tự chạy', reset:'Đặt lại', theme:'Đổi sáng tối', lang:'Switch to English', freeTitle:'Tự mò', stage:'Hình tương tác', replay:'Xem lại bước', menu:'Mục lục', soon:'sắp có', progress:'Đã học'},
  en: {lesson:'Lesson', steps:'Steps', step:'Step', key:'Key idea', tryit:'Try', back:'Back', next:'Next', again:'Start over', free:'Free play', play:'Auto-play', reset:'Reset', theme:'Switch theme', lang:'Chuyển sang tiếng Việt', freeTitle:'Explore', stage:'Interactive figure', replay:'Replay step', menu:'Contents', soon:'soon', progress:'Finished'}
};
const HERE = document.currentScript && document.currentScript.src ? document.currentScript.src.replace(/[^/]*$/, "") : "";   // folder of this file, to find scene.css and scene.js
const NS = 'http://www.w3.org/2000/svg';
const mem = {get(k){ try { return localStorage.getItem(k) } catch { return null } }, set(k,v){ try { localStorage.setItem(k,v) } catch {} }};
const svg = (tag, at={}, parent) => { const e = document.createElementNS(NS, tag); for (const k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (parent) parent.append(e); return e };
const col = c => c ? `var(--${c})` : 'none';               // colours are always names from fig.css
const round = (v, d=2) => Number(v.toFixed(d)) + 0;
const num = (v, d=2) => String(round(v, d)).replace('-', '−');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function create(cfg) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let lang = mem.get('cvfig-lang') === 'en' ? 'en' : 'vi';
  let theme = mem.get('theme');
  /* page.html#embed&step=2&lang=vi shows one step only, for a blog post: it follows the post's theme and sets its own height */
  const Q = new URLSearchParams(location.hash.slice(1)), embed = Q.has('embed'); let host = null;
  if (embed) { document.documentElement.classList.add('embed'); try { if (parent !== window) host = parent.document.documentElement } catch { /* another site */ } }
  const hostTheme = () => host.classList.contains('t-day') ? 'day' : 'night';
  if (Q.get('lang')) lang = Q.get('lang') === 'en' ? 'en' : 'vi';
  if (host) theme = hostTheme();
  if (theme !== 'day' && theme !== 'night') theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day';
  let step = 0, free = false, timer = 0, raf = 0, done = false, W = 0, H = 0, k = 1, ox = 0, oy = 0, goal = null, shown = new Set();
  const s = {...cfg.state}, alpha = {}, seen = new Set(), handles = {};
  const view = {x:0, y:0, w:8, h:8, grid:true, ...cfg.view}, F = cfg.free || {};
  const t = v => v == null ? '' : typeof v === 'string' ? v : v[lang];
  /* where this page sits: its chapter (with the article it belongs to) and the page after it */
  const CH = (window.COURSE?.chapters || []).find(c => c.lessons.some(l => l.id === cfg.id)) || null;
  const NEXTPG = CH ? CH.lessons[CH.lessons.findIndex(l => l.id === cfg.id) + 1] || null : null;

  document.body.innerHTML = `<main class="fig">
  <header class="top"><a class="nahn" href="https://ntnhan23.github.io/" aria-label="nahn. home"><b class="n1">n<svg class="hat" viewBox="0 0 19 16" aria-hidden="true"><path class="hr" d="M3.5 12C4.5 6 8.5 2.8 12.8 3.2c2.5.2 3.8 1.8 4.2 4l-2.4.4c-.8-1.2-1.8-1.4-2.6-.8-1.6 1.2-1.8 3.2-1.4 5.2z"/><rect class="hb" x="2" y="11" width="11.4" height="3.8" rx="1.9"/><circle class="hb" cx="16.8" cy="8.4" r="1.9"/></svg></b>ahn<i>.<svg class="mk mk-off" viewBox="0 0 20 20" aria-hidden="true"><path class="mw" d="M10 7.5v11M5.2 10.2l9.6 5.6M5.2 15.8l9.6-5.6M8.4 8.3 10 9.6l1.6-1.3M8.4 17.7 10 16.4l1.6 1.3"/></svg><svg class="mk mk-tet" viewBox="0 0 20 20" aria-hidden="true"><path class="lh" d="M10 1.2v2.4"/><rect class="lc" x="7.4" y="3.4" width="5.2" height="1.9" rx=".6"/><path class="lb" d="M10 5.2c4.6 0 6.2 2.6 6.2 5.6S14.6 16.4 10 16.4 3.8 13.8 3.8 10.8 5.4 5.2 10 5.2z"/><path class="lr" d="M10 5.4v10.8M7 5.9c-1.6 1.4-1.6 8.4 0 9.8M13 5.9c1.6 1.4 1.6 8.4 0 9.8"/><rect class="lc" x="7.4" y="16.2" width="5.2" height="1.7" rx=".6"/><path class="lt" d="M10 17.9v2.6M8.8 18.4v1.6M11.2 18.4v1.6"/></svg><svg class="mk mk-spring" viewBox="0 0 20 20" aria-hidden="true"><circle class="mb" cx="10.00" cy="10.00" r="2.6"/><circle class="mb" cx="12.85" cy="12.07" r="2.6"/><circle class="mb" cx="11.76" cy="15.43" r="2.6"/><circle class="mb" cx="8.24" cy="15.43" r="2.6"/><circle class="mb" cx="7.15" cy="12.07" r="2.6"/><circle class="mbc" cx="10" cy="13" r="1.5"/><g style="display:none"><path class="ms" d="M10 18.5v-6"/><path class="msl" d="M10 13.5C6.6 13.6 4.8 11.4 4.9 8.4 8.2 8.3 10 10.4 10 13.5zM10 12.3c0-3 1.9-5 5.1-5.1.1 3.1-2 5.1-5.1 5.1z"/></g></svg><svg class="mk mk-summer" viewBox="0 0 20 20" aria-hidden="true"><path class="mu" d="M10 6.6v1.7M10 17.7v1.7M3.6 13h1.7M14.7 13h1.7M5.5 8.5l1.2 1.2M13.3 16.3l1.2 1.2M5.5 17.5l1.2-1.2M13.3 9.7l1.2-1.2"/><circle class="mus" cx="10" cy="13" r="3.1"/></svg><svg class="mk mk-autumn" viewBox="0 0 20 20" aria-hidden="true"><path class="mlf" d="M10 2.5l1.6 3.2 3.3-.8-1.6 3.2 2.5 1.6-3.7.8-.4 3.7L10 12l-1.7 2.2-.4-3.7-3.7-.8 2.5-1.6-1.6-3.2 3.3.8zM10 12v5.5"/><path class="ost" d="M12.6 8.4 17.4 2.6"/><path class="os" d="M10.00 7.80L11.18 10.98L14.57 11.12L11.90 13.22L12.82 16.48L10.00 14.60L7.18 16.48L8.10 13.22L5.43 11.12L8.82 10.98z"/><circle class="osc" cx="10" cy="12.6" r="1"/></svg></i></a><a class="toc back" id="backbtn" href="/learn/"><svg viewBox="0 0 24 24"><path d="M14.5 5.5 8 12l6.5 6.5M8.5 12H19"/></svg><span></span></a><button hidden class="toc" id="menubtn" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6"/></svg><span></span></button>
    <div class="brand"><svg viewBox="0 0 34 34" fill="none" stroke="var(--line)" stroke-width="2" stroke-linejoin="round"><path d="M3 10h7l2-4h10l2 4h7v18H3z" fill="var(--f-blue)"/><circle cx="17" cy="18" r="6.5" fill="var(--f-orange)"/><circle cx="17" cy="18" r="2" fill="var(--line)"/></svg><span></span></div>
    <div class="tools"><button class="switch" id="free" role="switch"></button><button class="lang" id="lang"></button><button class="round" id="theme"></button></div></header>
  <aside class="menu" id="menu"></aside>
  <div class="book"><i class="nb-deco" aria-hidden="true"><svg class="dk dk-winter" viewBox="0 0 80 80"><path d="M14 70C26 60 40 46 58 26" fill="none" stroke="#6B4A36" stroke-width="2.6" stroke-linecap="round"/><path transform="translate(26 48) rotate(-20)" d="M0 0c3-3 4-7 8-7-1 3 2 5 4 5-2 2-1 5 1 7-3 0-5 2-5 5-2-2-5-2-7 0 0-3-2-5-5-5 2-2 2-5 0-7 3 0 4-2 4-5z" fill="#3E7A4A" stroke="#24503A" stroke-width=".9"/><path transform="translate(42 40) rotate(40)" d="M0 0c3-3 4-7 8-7-1 3 2 5 4 5-2 2-1 5 1 7-3 0-5 2-5 5-2-2-5-2-7 0 0-3-2-5-5-5 2-2 2-5 0-7 3 0 4-2 4-5z" fill="#3E7A4A" stroke="#24503A" stroke-width=".9"/><path transform="translate(48 22) rotate(-60)" d="M0 0c3-3 4-7 8-7-1 3 2 5 4 5-2 2-1 5 1 7-3 0-5 2-5 5-2-2-5-2-7 0 0-3-2-5-5-5 2-2 2-5 0-7 3 0 4-2 4-5z" fill="#3E7A4A" stroke="#24503A" stroke-width=".9"/><circle cx="40" cy="46" r="3.6" fill="#D8352A" stroke="#7E1A14" stroke-width=".8"/><circle cx="38.9" cy="44.9" r="1" fill="#fff" opacity=".7"/><circle cx="46" cy="49" r="3.6" fill="#D8352A" stroke="#7E1A14" stroke-width=".8"/><circle cx="44.9" cy="47.9" r="1" fill="#fff" opacity=".7"/><circle cx="41" cy="53" r="3.6" fill="#D8352A" stroke="#7E1A14" stroke-width=".8"/><circle cx="39.9" cy="51.9" r="1" fill="#fff" opacity=".7"/><path d="M50 20c4-3 9-3 12 0-4 1-8 1-12 0z" fill="#fff" stroke="#B8CCE0" stroke-width=".7"/><path d="M22 46c4-3 8-3 11 0-4 1-7 1-11 0z" fill="#fff" stroke="#B8CCE0" stroke-width=".7"/></svg><svg class="dk dk-spring" viewBox="0 0 80 80"><path d="M6 70C22 58 34 44 46 30S66 10 74 6" fill="none" stroke="#6B4A36" stroke-width="3.2" stroke-linecap="round"/><path d="M30 50C30 40 26 34 20 30M52 24C58 26 62 32 62 40" fill="none" stroke="#6B4A36" stroke-width="2" stroke-linecap="round"/><path transform="rotate(-30 36 44)" d="M36 44c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#8DBF5A" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(20 56 22)" d="M56 22c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#8DBF5A" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(-50 22 60)" d="M22 60c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#8DBF5A" stroke="#4F7A35" stroke-width=".8"/><circle cx="46.0" cy="24.3" r="4.3" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="51.4" cy="28.2" r="4.3" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="49.4" cy="34.6" r="4.3" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="42.7" cy="34.6" r="4.3" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="40.6" cy="28.2" r="4.3" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="46" cy="30" r="2.5" fill="#F2C94C"/><circle cx="64.0" cy="7.2" r="3.6" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="68.5" cy="10.5" r="3.6" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="66.8" cy="15.8" r="3.6" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="61.2" cy="15.8" r="3.6" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="59.5" cy="10.5" r="3.6" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="64" cy="12" r="2.1" fill="#F2C94C"/><circle cx="22.0" cy="25.2" r="3.6" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="26.5" cy="28.5" r="3.6" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="24.8" cy="33.8" r="3.6" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="19.2" cy="33.8" r="3.6" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="17.5" cy="28.5" r="3.6" fill="#F7C3D2" stroke="#A33A60" stroke-width=".9"/><circle cx="22" cy="30" r="2.1" fill="#F2C94C"/><circle cx="62.0" cy="35.7" r="3.2" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="66.1" cy="38.7" r="3.2" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="64.5" cy="43.5" r="3.2" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="59.5" cy="43.5" r="3.2" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="57.9" cy="38.7" r="3.2" fill="#F4A7BD" stroke="#A33A60" stroke-width=".9"/><circle cx="62" cy="40" r="1.9" fill="#F2C94C"/></svg><svg class="dk dk-tet" viewBox="0 0 80 80"><path d="M6 70C22 58 34 44 46 30S66 10 74 6" fill="none" stroke="#6B4A36" stroke-width="3.2" stroke-linecap="round"/><path d="M30 50C30 40 26 34 20 30M52 24C58 26 62 32 62 40" fill="none" stroke="#6B4A36" stroke-width="2" stroke-linecap="round"/><path transform="rotate(-30 36 44)" d="M36 44c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#9CC46A" stroke="#4F7A35" stroke-width=".8"/><circle cx="46.0" cy="23.9" r="4.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="51.8" cy="28.1" r="4.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="49.6" cy="34.9" r="4.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="42.4" cy="34.9" r="4.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="40.2" cy="28.1" r="4.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="46" cy="30" r="2.7" fill="#C8452C"/><circle cx="64.0" cy="7.2" r="3.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="68.5" cy="10.5" r="3.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="66.8" cy="15.8" r="3.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="61.2" cy="15.8" r="3.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="59.5" cy="10.5" r="3.6" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="64" cy="12" r="2.1" fill="#C8452C"/><circle cx="22.0" cy="25.1" r="3.7" fill="#F2C14E" stroke="#9A6A12" stroke-width=".9"/><circle cx="26.7" cy="28.5" r="3.7" fill="#F2C14E" stroke="#9A6A12" stroke-width=".9"/><circle cx="24.9" cy="34.0" r="3.7" fill="#F2C14E" stroke="#9A6A12" stroke-width=".9"/><circle cx="19.1" cy="34.0" r="3.7" fill="#F2C14E" stroke="#9A6A12" stroke-width=".9"/><circle cx="17.3" cy="28.5" r="3.7" fill="#F2C14E" stroke="#9A6A12" stroke-width=".9"/><circle cx="22" cy="30" r="2.2" fill="#C8452C"/><circle cx="62.0" cy="35.6" r="3.3" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="66.2" cy="38.6" r="3.3" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="64.6" cy="43.5" r="3.3" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="59.4" cy="43.5" r="3.3" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="57.8" cy="38.7" r="3.3" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="62" cy="40" r="1.9" fill="#C8452C"/><circle cx="14.0" cy="58.2" r="2.9" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="17.6" cy="60.8" r="2.9" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="16.2" cy="65.1" r="2.9" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="11.8" cy="65.1" r="2.9" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="10.4" cy="60.8" r="2.9" fill="#F7CC4A" stroke="#9A6A12" stroke-width=".9"/><circle cx="14" cy="62" r="1.7" fill="#C8452C"/><path d="M30 50v8" stroke="#7E1A14" stroke-width="1"/><rect x="26" y="57" width="8" height="2.6" rx=".8" fill="#F2C14E" stroke="#7E1A14" stroke-width=".6"/><ellipse cx="30" cy="66" rx="7" ry="7.4" fill="#D8352A" stroke="#7E1A14" stroke-width="1"/><path d="M30 59v14M26 60c-2.4 2-2.4 10 0 12M34 60c2.4 2 2.4 10 0 12" stroke="#F2C14E" stroke-width=".8" fill="none"/><rect x="26" y="72.6" width="8" height="2.4" rx=".8" fill="#F2C14E" stroke="#7E1A14" stroke-width=".6"/><path d="M30 75v5" stroke="#D8352A" stroke-width="1.4"/></svg><svg class="dk dk-summer" viewBox="0 0 80 80"><path d="M6 70C22 58 34 44 46 30S66 10 74 6" fill="none" stroke="#6B4A36" stroke-width="3.2" stroke-linecap="round"/><path d="M30 50C30 40 26 34 20 30M52 24C58 26 62 32 62 40" fill="none" stroke="#6B4A36" stroke-width="2" stroke-linecap="round"/><path transform="rotate(-40 30 46)" d="M30 46c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#6FAE4A" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(-20 40 40)" d="M40 40c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#6FAE4A" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(10 54 24)" d="M54 24c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#6FAE4A" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(-60 18 58)" d="M18 58c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#6FAE4A" stroke="#4F7A35" stroke-width=".8"/><circle cx="46.0" cy="24.7" r="4.0" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="51.1" cy="28.4" r="4.0" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="49.1" cy="34.3" r="4.0" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="42.9" cy="34.3" r="4.0" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="40.9" cy="28.4" r="4.0" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="46" cy="30" r="2.4" fill="#FFD36A"/><circle cx="64.0" cy="7.2" r="3.6" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="68.5" cy="10.5" r="3.6" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="66.8" cy="15.8" r="3.6" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="61.2" cy="15.8" r="3.6" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="59.5" cy="10.5" r="3.6" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="64" cy="12" r="2.1" fill="#FFD36A"/><circle cx="24.0" cy="23.4" r="3.5" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="28.3" cy="26.6" r="3.5" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="26.7" cy="31.7" r="3.5" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="21.3" cy="31.7" r="3.5" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="19.7" cy="26.6" r="3.5" fill="#E8412C" stroke="#7E1A14" stroke-width=".9"/><circle cx="24" cy="28" r="2.0" fill="#FFD36A"/><circle cx="62.0" cy="35.8" r="3.2" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="66.0" cy="38.7" r="3.2" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="64.5" cy="43.4" r="3.2" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="59.5" cy="43.4" r="3.2" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="58.0" cy="38.7" r="3.2" fill="#F26B3A" stroke="#7E1A14" stroke-width=".9"/><circle cx="62" cy="40" r="1.8" fill="#FFD36A"/></svg><svg class="dk dk-autumn" viewBox="0 0 80 80"><path d="M10 74 56 20" stroke="#8A6A3A" stroke-width="2.4" stroke-linecap="round"/><path d=""/><g class="dmaple" transform="translate(58 22) rotate(20)"><path d="M0 -15L4 -7L12 -9L8 -1L14 3L5 5L4 14L0 8L-4 14L-5 5L-14 3L-8 -1L-12 -9L-4 -7z" fill="#D2602A" stroke="#7E3214" stroke-width="1.2"/><path d="M0 14V-6" stroke="#7E3214" stroke-width="1"/></g><g class="nstar" transform="translate(58 22)"><path d="M0.0 -15.0L3.8 -5.2L14.3 -4.6L6.1 2.0L8.8 12.1L0.0 6.4L-8.8 12.1L-6.1 2.0L-14.3 -4.6L-3.8 -5.2z" fill="#E8473A" stroke="#7E1A14" stroke-width="1.2"/><circle r="3.4" fill="#F2C14E"/><path d="M-4 14v10M0 15v12M4 14v10" stroke="#F2C14E" stroke-width="1.2"/></g><path transform="rotate(-70 20 60)" d="M20 60c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#D98A34" stroke="#4F7A35" stroke-width=".8"/><path transform="rotate(-20 30 52)" d="M30 52c4-6 12-6 14 0-4 5-10 5-14 0z" fill="#C9652B" stroke="#4F7A35" stroke-width=".8"/></svg></i>
  <section class="panel"><div class="meta" id="lesson"></div><h1></h1><div class="meta" id="count"></div><h2></h2><p id="text"></p>
    <div class="box" id="key"><span></span><p></p></div><div class="box try" id="try"><span></span><p aria-live="polite"></p></div>
    <div id="controls"></div><div class="nav"><button class="btn" id="prev"></button><button class="btn go" id="next"></button></div></section>
  <svg class="bind" aria-hidden="true"><defs><pattern id="rings" width="34" height="36" patternUnits="userSpaceOnUse"><path d="M17 0V36" stroke="var(--hair)"/><circle cx="6" cy="18" r="4" fill="var(--bg)"/><circle cx="28" cy="18" r="4" fill="var(--bg)"/><path d="M6 18C9 9 25 9 28 18" fill="none" stroke="var(--mute)" stroke-width="3.5" stroke-linecap="round"/></pattern></defs><rect width="34" height="100%" fill="url(#rings)"/></svg>
  <section class="stage"><svg class="plot" role="group"><g id="back"></g><g id="art"></g><g id="grips"></g></svg><div class="readout"></div>
    <div class="acts"><button class="act" id="reset"><svg viewBox="0 0 24 24"><path d="M4 4v6h6M4.6 10A8 8 0 1 1 4 14"/></svg><span></span></button><button class="act" id="play"><svg viewBox="0 0 24 24"><path class="pl" d="M7 4.5v15l12-7.5z"/><path class="pa" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg><span></span></button></div></section>
  <nav class="rail"><ol></ol></nav></div></main>`;
  /* the backdrop is one shared module (scene.css + scene.js), the same behind every lesson */
  const backdrop = () => window.Scene.mount({avoid:".panel,.bind,.stage", avoidTop:".rail ol", through:".fig,.top,.book,.rail,.rail ol,.rail li", onOrb: () => document.querySelector("#theme").click()});
  if (!embed) { if (window.Scene) backdrop(); else if (HERE) { const l = document.createElement("link"), j = document.createElement("script"); l.rel = "stylesheet"; l.href = HERE + "scene.css"; j.src = HERE + "scene.js"; j.onload = backdrop; document.head.append(l, j) } }
  const $ = q => document.querySelector(q), plot = $('.plot'), art = $('#art'), grips = $('#grips'), back = $('#back');

  /* ---------- painter: maths coordinates in, pixels out ---------- */
  let g = art, used = new Set(), note = ''; const sizes = new Map();
  /* while things move, numbers keep one decimal so they do not flicker or change width */
  const num = (v, d) => raf && d == null ? v.toFixed(1).replace(/^-0\.0$/, '0.0').replace('-', '−') : Fig.num(v, d);
  const X = x => ox + x*k, Y = y => oy - y*k;
  const p = {X, Y, num,
    get unit(){ return k },                                  // pixels per maths unit
    el: (tag, at) => svg(tag, at, g),                        // any other SVG shape
    layer(name, fn){                                         // fades in and out with the step's `show` list
      const a = alpha[name] || 0; if (a <= .01) return;
      const up = g; g = svg('g', {opacity:a}, up); fn(); g = up },
    line(a, b, c='mute', o={}){ return svg('line', {x1:X(a[0]), y1:Y(a[1]), x2:X(b[0]), y2:Y(b[1]), stroke:col(c), 'stroke-width':o.width||2.5, 'stroke-linecap':'round', 'stroke-dasharray':o.dash?'3 8':null}, g) },
    ray(a, d, c='mute', o={}){                               // endless line through a along d
      const n = Math.hypot(...d) || 1, L = (W+H)/k, u = [d[0]/n*L, d[1]/n*L];
      return p.line([a[0]-u[0], a[1]-u[1]], [a[0]+u[0], a[1]+u[1]], c, {dash:true, ...o}) },
    vector(a, b, c='blue', o={}){                            // o.label, o.grip (leaves room for a handle), o.width
      const x = X(a[0]), y = Y(a[1]); let dx = X(b[0])-x, dy = Y(b[1])-y; const n = Math.hypot(dx, dy), L = n - (o.grip ? 12 : 0);
      if (n) { dx /= n; dy /= n }
      if (L > 3) {
        const q = Math.min(15, L), w = q*.45, ex = x+dx*L, ey = y+dy*L, bx = ex-dx*q, by = ey-dy*q, nx = ex-dx*q*.7, ny = ey-dy*q*.7;
        svg('line', {x1:x, y1:y, x2:nx, y2:ny, stroke:col(c), 'stroke-width':o.width||3.5, 'stroke-linecap':'round'}, g);
        svg('path', {d:`M${ex} ${ey}L${bx-dy*w} ${by+dx*w}L${nx} ${ny}L${bx+dy*w} ${by-dx*w}Z`, fill:col(c), stroke:col(c), 'stroke-width':1.5, 'stroke-linejoin':'round'}, g) }
      if (o.label) p.text(b, o.label, {dx:(n?dx:1)*28, dy:(n?dy:0)*28}) },
    poly(pts, c='blue', fill='f-blue', o={}){ return svg('polygon', {points:pts.map(q => X(q[0])+','+Y(q[1])).join(' '), fill:col(fill), stroke:col(c), 'stroke-width':o.width||2.5, 'stroke-linejoin':'round'}, g) },
    dot(a, c='ink', r=5){ return svg('circle', {cx:X(a[0]), cy:Y(a[1]), r, fill:col(c)}, g) },
    text(a, str, o={}){                                      // always kept inside the stage
      const e = svg('text', {x:X(a[0])+(o.dx||0), y:Y(a[1])+(o.dy||0), 'text-anchor':o.anchor||'middle', 'dominant-baseline':'central'}, g); e.textContent = str;
      const at0 = [+e.getAttribute('x'), +e.getAttribute('y')], key = str + '|' + (o.anchor||''); let z = sizes.get(key);   // measuring is slow: once per label
      if (!z) { const q = e.getBBox(); sizes.set(key, z = [q.x-at0[0], q.y-at0[1], q.width, q.height]) }
      const b = {x:at0[0]+z[0], y:at0[1]+z[1], width:z[2], height:z[3]}, m = 8, x = b.x < m ? m-b.x : Math.min(0, W-m-b.x-b.width), y = b.y < m ? m-b.y : Math.min(0, H-m-b.y-b.height);
      if (x || y) e.setAttribute('transform', `translate(${x} ${y})`); return e },
    angle(o, a, b, label, c='gold', r=38){                   // arc at o from direction a to direction b
      const A = Math.atan2(a[1], a[0]); let d = Math.atan2(b[1], b[0]) - A; d = Math.atan2(Math.sin(d), Math.cos(d));
      const at = (q, R) => [X(o[0])+Math.cos(q)*R, Y(o[1])-Math.sin(q)*R], u = at(A, r), v = at(A+d, r);
      svg('path', {d:`M${u}A${r} ${r} 0 0 ${d>0?0:1} ${v}`, fill:'none', stroke:col(c), 'stroke-width':3, 'stroke-linecap':'round'}, g);
      if (label) { const q = at(A+d/2, r+28); p.text(o, label, {dx:q[0]-X(o[0]), dy:q[1]-Y(o[1])}) } },
    right(o, a, b, c='green', r=22){                         // square corner mark
      const n = v => { const m = Math.hypot(...v) || 1; return [v[0]/m*r, -v[1]/m*r] }, u = n(a), v = n(b), x = X(o[0]), y = Y(o[1]);
      svg('path', {d:`M${x+u[0]} ${y+u[1]}L${x+u[0]+v[0]} ${y+u[1]+v[1]}L${x+v[0]} ${y+v[1]}`, fill:'none', stroke:col(c), 'stroke-width':3, 'stroke-linejoin':'round'}, g) },
    /* o: {at:[x,y], color, name:{vi,en}, snap:0.1, move(x,y) returns the state to change} */
    handle(id, o){
      used.add(id); const h = handles[id] || (handles[id] = makeHandle()), c = col(o.color || 'blue'), n = h.n; h.o = o;
      n.style.display = ''; n.setAttribute('transform', `translate(${X(o.at[0])} ${Y(o.at[1])})`);
      n.querySelector('.dot').style.stroke = c; n.querySelector('.core').style.fill = c;
      n.setAttribute('aria-label', t(o.name)); n.setAttribute('aria-valuenow', round(o.at[0])); n.setAttribute('aria-valuetext', o.at.map(v => num(v)).join(', ')) }
  };
  function makeHandle(){
    const n = svg('g', {class:'handle', tabindex:0, role:'slider'}, grips), h = {n}; let grab = null;
    svg('circle', {r:22, fill:'transparent'}, n); svg('circle', {class:'ring', r:17}, n); svg('circle', {class:'dot', r:9}, n); svg('circle', {class:'core', r:4}, n);
    const put = (x, y) => { const before = done;             // snap, and keep the handle on the stage
      const z = h.o.snap || .1, m = 16/k, c = (v, a, b) => round(clamp(Math.round(v/z), Math.ceil((a+m)/z), Math.floor((b-m)/z))*z, 6);
      user(h.o.move(c(x, -ox/k, (W-ox)/k), c(y, (oy-H)/k, oy/k))); if (done && !before) burst(h.o.at) };
    const at = e => { const r = plot.getBoundingClientRect(); return [(e.clientX-r.left-ox)/k, (oy-e.clientY+r.top)/k] };
    n.addEventListener('pointerdown', e => { if (e.button) return; stop(); settle(); const q = at(e); grab = [h.o.at[0]-q[0], h.o.at[1]-q[1]]; n.setPointerCapture(e.pointerId) });
    n.addEventListener('touchstart', e => e.preventDefault(), {passive:false});   // a finger on a tip drags it, anywhere else it scrolls the page
    n.addEventListener('pointermove', e => { if (grab) { const q = at(e); put(q[0]+grab[0], q[1]+grab[1]) } });
    for (const v of ['pointerup', 'pointercancel']) n.addEventListener(v, () => { grab = null });
    n.addEventListener('keydown', e => {
      const d = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,1], ArrowDown:[0,-1]}[e.key]; if (!d) return;
      e.preventDefault(); stop(); settle(); const m = e.shiftKey ? 1 : h.o.snap || .1; put(h.o.at[0]+d[0]*m, h.o.at[1]+d[1]*m) });
    return h }

  function burst(a){ if (calm.matches) return; const e = svg('g', {class:'burst'}, plot); for (let i = 0; i < 2; i++) svg('circle', {cx:X(a[0]), cy:Y(a[1]), r:10}, e); setTimeout(() => e.remove(), 1300) }

  /* ---------- drawing ---------- */
  function grid(){
    back.replaceChildren(); if (!view.grid) return;
    const x0 = Math.ceil(-ox/k), x1 = Math.floor((W-ox)/k), y0 = Math.ceil((oy-H)/k), y1 = Math.floor(oy/k), every = k < 34 ? 2 : 1;
    const tick = (x, y, v, a) => { svg('text', {class:'tick', x, y, 'text-anchor':a}, back).textContent = num(v) };
    const f = k < 60 ? .5 : .25; let d = '';                 // small squares, like a Vietnamese school notebook
    for (let x = Math.ceil(-ox/k/f); x <= (W-ox)/k/f; x++) if (x*f%1) d += `M${X(x*f)} 0V${H}`;
    for (let y = Math.ceil((oy-H)/k/f); y <= oy/k/f; y++) if (y*f%1) d += `M0 ${Y(y*f)}H${W}`;
    svg('path', {class:'sub', d}, back);
    for (let x = x0; x <= x1; x++) if (x) svg('line', {class:'grid', x1:X(x), x2:X(x), y1:0, y2:H}, back);
    for (let y = y0; y <= y1; y++) if (y) svg('line', {class:'grid', x1:0, x2:W, y1:Y(y), y2:Y(y)}, back);
    svg('line', {class:'axis', x1:ox, x2:ox, y1:0, y2:H}, back); svg('line', {class:'axis', x1:0, x2:W, y1:oy, y2:oy}, back);
    for (let x = x0; x <= x1; x++) if (x && x%every === 0 && X(x) > 14 && X(x) < W-14) tick(X(x), oy+19, x, 'middle');
    for (let y = y0; y <= y1; y++) if (y && y%every === 0 && Y(y) > 14 && Y(y) < H-14) tick(ox-9, Y(y)+5, y, 'end') }
  function draw(){
    if (!W) return; art.replaceChildren(); g = art; used = new Set(); cfg.draw(p, s, {step, free, lang, t});
    for (const id in handles) if (!used.has(id)) handles[id].n.style.display = 'none';
    const r = free ? F.readout : cfg.steps[step].readout; const h = r ? t(r(s, num)) : ''; if (h !== note) $('.readout').innerHTML = note = h;
    for (const e of document.querySelectorAll('[data-key]')) { e.value = s[e.dataset.key]; e.parentNode.querySelector('output').textContent = num(s[e.dataset.key]) } }
  function size(){ const r = plot.getBoundingClientRect(); W = r.width; H = r.height; k = Math.min(W/view.w, H/view.h); ox = W/2 - view.x*k; oy = H/2 + view.y*k; grid(); draw() }

  /* ---------- state ---------- */
  const layers = () => new Set([...Object.keys(alpha), ...shown]);
  function settle(){ if (!raf) return; cancelAnimationFrame(raf); raf = 0; Object.assign(s, goal); for (const n of layers()) alpha[n] = +shown.has(n); draw() }
  /* glide from where things are now, through `via` when given, to `to`. Nothing ever jumps. Returns the time it takes. */
  const ease = q => (1 - Math.cos(Math.PI*q))/2;
  function tween(to, ms=650, via){
    cancelAnimationFrame(raf); raf = 0; goal = {...s, ...to}; const start = {...s}, fa = {...alpha}, names = layers(), mid = via && {...goal, ...via};
    const far = mid ? Math.max(...Object.keys(goal).map(n => typeof goal[n] === 'number' ? Math.abs(mid[n]-start[n]) : 0)) : 0, lead = far < .01 ? 0 : clamp(350+far*220, 500, 1100);
    const mix = (a, b, e) => { for (const n in goal) s[n] = typeof goal[n] === 'number' && typeof a[n] === 'number' ? a[n]+(b[n]-a[n])*e : b[n] };
    const at = time => {
      if (time >= lead+ms) Object.assign(s, goal); else if (time < lead) mix(start, mid, ease(time/lead)); else mix(mid || start, goal, ease((time-lead)/ms));
      const e = ease(clamp(time/Math.min(500, lead+ms), 0, 1)); for (const n of names) alpha[n] = (fa[n]||0) + (+shown.has(n)-(fa[n]||0))*e;
      draw() };
    if (calm.matches || document.hidden) { at(Infinity); return 0 }
    let t0 = 0; const f = now => { t0 = t0 || now; const time = now-t0; raf = time < lead+ms ? requestAnimationFrame(f) : 0; at(time) }; raf = requestAnimationFrame(f);
    return lead+ms }
  /* every change made by the reader goes through here, so a TRY task only finishes on their own action */
  function user(patch){ Object.assign(s, patch); const T = !free && cfg.steps[step].task; if (T && !done && T.done(s)) { done = true; words() } else draw() }
  function stop(){ if (!timer) return; clearTimeout(timer); timer = 0; $('.rail').style.removeProperty('--wait'); words() }
  function go(i){ const was = free ? -1 : step; step = clamp(i, 0, cfg.steps.length-1); free = false; done = false; const c = cfg.steps[step]; shown = new Set(c.show); seen.add(step); if (step === cfg.steps.length-1 && !embed) finish(); words(); if (was !== step) slide(step > was ? 1 : -1);
    const to = {...cfg.state, ...c.set};                     // c.from: the step first glides to this state, then to its own
    return tween(to, c.from ? 1700 : 650, c.from) }
  /* a new step's words slide in from the side they come from; the figure already glides on its own */
  function slide(d){ if (calm.matches) return; ['#count', '.panel h2', '#text', '#key', '#try'].forEach((q, n) => { const e = $(q); if (!e || e.hidden) return;
    e.animate([{opacity:0, transform:`translateX(${18*d}px)`}, {opacity:1, transform:'none'}], {duration:380, delay:n*45, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'}) }) }
  const finished = () => { try { return JSON.parse(mem.get('cvfig-done')) || [] } catch { return [] } };
  function finish(){ const d = finished(); if (cfg.id && !d.includes(cfg.id)) { d.push(cfg.id); mem.set('cvfig-done', JSON.stringify(d)) } }
  function menu(){
    const M = window.COURSE, u = UI[lang], d = finished(); if (!M) return; const all = M.chapters.flatMap(c => c.lessons), n = all.filter(l => d.includes(l.id)).length;
    $('.brand span').textContent = M.title; $('#menu').setAttribute('aria-label', u.menu); $('#menubtn').setAttribute('aria-label', u.menu); $('#menubtn span').textContent = u.menu;
    $('#menu').innerHTML = M.chapters.map((c, i) => `<section class="c${i%5}"><h2>${t(c.title)}</h2><ul>${c.lessons.map(l => { const on = l.id === cfg.id, tick = d.includes(l.id) ? '<span>✓</span>' : '';
      return '<li>' + (l.ready ? `<a href="${l.path}"${on ? ' aria-current="page"' : ''}>${t(l.title)}${tick}</a>` : `<div>${t(l.title)}<span class="soon">${u.soon}</span></div>`) + '</li>' }).join('')}</ul></section>`).join('')
      + `<div class="progress" style="--p:${n/all.length*100}%"><div><span>${u.progress}</span><span>${n} / ${all.length}</span></div><i></i></div>` }
  function setFree(v){ stop(); if (!v) return go(step); free = true; shown = new Set(F.show); words(); tween({...F.set}) }

  /* ---------- words and buttons ---------- */
  function controls(){
    const box = $('#controls'); box.replaceChildren(); if (!free) return;
    for (const c of F.controls || []) {
      if (c.key) {
        const l = document.createElement('label'); l.className = 'ctl';
        l.innerHTML = `<span><span></span><output></output></span><input type="range" data-key="${c.key}" min="${c.min}" max="${c.max}" step="${c.step||.1}">`;
        l.querySelector('span span').textContent = t(c.label); l.querySelector('input').oninput = e => { const v = +e.target.value; settle(); user({[c.key]:v}) }; box.append(l) }
      else {
        const b = document.createElement('button'); b.textContent = t(c.label); box.append(b);
        if (c.flag) {                                        // switch on a state key (0 or 1), with its layer when given
          b.className = 'switch'; b.setAttribute('role', 'switch'); const on = () => ((raf && goal) || s)[c.flag] > .5, mark = () => b.setAttribute('aria-checked', on()); mark();
          b.onclick = () => { settle(); const v = on() ? 0 : 1; if (c.layer) { if (v) shown.add(c.layer); else shown.delete(c.layer) }
            tween({[c.flag]: v, ...(typeof c.also === 'function' ? c.also({...s, [c.flag]: v}) : c.also)}); mark() } }
        else if (c.layer) { b.className = 'switch'; b.setAttribute('role', 'switch'); const mark = () => b.setAttribute('aria-checked', shown.has(c.layer)); mark();
          b.onclick = () => { settle(); if (!shown.delete(c.layer)) shown.add(c.layer); mark(); tween({}, 220) } }
        else { b.className = 'btn'; b.onclick = () => { settle(); tween(typeof c.set === 'function' ? c.set({...s}) : c.set) } } } } }
  function words(){
    const u = UI[lang], c = cfg.steps[step], last = step === cfg.steps.length-1, put = (q, v) => { $(q).textContent = v }, aria = (q, n, v) => $(q).setAttribute('aria-'+n, v);
    document.documentElement.lang = lang; document.documentElement.dataset.theme = theme; document.title = t(cfg.title);
    put('h1', t(cfg.title)); put('#lesson', `${u.lesson} ${cfg.lesson}`); menu(); aria('.plot', 'label', u.stage); aria('.rail', 'label', u.steps);
    put('#free', u.free); aria('#free', 'checked', free); put('#play span', u.play); aria('#play', 'label', u.play); aria('#play', 'pressed', !!timer);
    if (!$('#lang .lk')) $('#lang').innerHTML = '<i class="lk" aria-hidden="true"></i><b>VI</b><b>EN</b>'; $('#lang').dataset.on = lang; if (CH?.article) { $('#backbtn').href = CH.article; $('#backbtn span').textContent = (lang === 'vi' ? 'Bài ' : 'Lesson ') + CH.no; $('#backbtn').setAttribute('aria-label', lang === 'vi' ? `Về bài đọc ${CH.no}` : `Back to lesson ${CH.no}`) } else { $('#backbtn span').textContent = lang === 'vi' ? 'Học' : 'Learn'; $('#backbtn').setAttribute('aria-label', lang === 'vi' ? 'Về trang Học' : 'Back to Learn') } aria('#lang', 'label', u.lang); aria('#theme', 'label', u.theme); put('#reset span', free ? u.reset : u.replay); aria('#reset', 'label', free ? u.reset : u.replay);
    const icon = `<svg viewBox="0 0 24 24">${theme === 'day' ? '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z"/>' : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6 19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>'}</svg>`; if ($('#theme').dataset.icon !== theme) { $('#theme').dataset.icon = theme; $('#theme').innerHTML = icon }
    $('.fig').className = 'fig c' + step%5;
    cfg.steps.forEach((c, i) => { const b = $('.rail ol').children[i].firstChild, on = !free && i === step;
      b.children[0].textContent = seen.has(i) && !on ? '✓' : i+1; b.parentNode.className = 'c' + i%5 + (seen.has(i) && !on ? ' past' : ''); b.children[1].textContent = t(c.nav); b.setAttribute('aria-label', `${i+1}. ${t(c.nav)}`); b.classList.toggle('timed', on && !!timer);
      on ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current') });
    put('#count', free ? u.free : `${u.step} ${step+1} / ${cfg.steps.length}`); put('.panel h2', free ? u.freeTitle : t(c.title)); $('#text').innerHTML = t(free ? F.text : c.text);
    $('#key').hidden = free || !c.key; put('#key span', u.key); $('#key p').innerHTML = t(c.key);
    const T = !free && c.task; $('#try').hidden = !T; $('#try').classList.toggle('done', done); put('#try span', u.tryit + (done ? ' ✓' : '')); $('#try p').innerHTML = T ? t(done ? T.ok : T.text) : '';
    $('.nav').hidden = free; put('#prev', '← ' + u.back); $('#prev').disabled = step === 0; const endTxt = !last ? '' : NEXTPG ? `${lang === 'vi' ? 'Trang sau' : 'Next page'}: ${t(NEXTPG.short || NEXTPG.title)}\u00a0→` : CH?.article ? `${lang === 'vi' ? 'Đọc bài' : 'Read lesson'} ${CH.no}\u00a0→` : u.again;
    put('#next', last ? endTxt : `${u.next}\u00a0→`); $('#next').setAttribute('aria-label', last ? endTxt.replace('\u00a0→', '') : `${u.next}: ${t(cfg.steps[step+1].nav)}`); $('#next').title = last ? '' : t(cfg.steps[step+1].nav); const out = last && !!(NEXTPG || CH?.article); $('#next').classList.toggle('out', out);
    if (out) { const k = NEXTPG ? (lang === 'vi' ? 'Trang sau' : 'Next page') : (lang === 'vi' ? 'Đọc bài' : 'Read lesson'), v = NEXTPG ? t(NEXTPG.short || NEXTPG.title) : CH.no; $('#next').innerHTML = `<small>${k}</small><span>${v}\u00a0→</span>` }
    controls(); draw() }

  cfg.steps.forEach((_, i) => { const li = document.createElement('li'), b = document.createElement('button'); b.innerHTML = '<b></b><i></i>'; b.onclick = () => { stop(); go(i) }; li.append(b); $('.rail ol').append(li) });
  const next = () => go(step === cfg.steps.length-1 ? 0 : step+1);
  $('#prev').onclick = () => { stop(); go(step-1) };
  const drawer = v => { $('#menu').classList.toggle('open', v); $('#menubtn').setAttribute('aria-expanded', v) };
  $('#menubtn').onclick = e => { e.stopPropagation(); drawer(true) };
  addEventListener('click', e => { if (!e.target.closest('#menu')) drawer(false) });
  addEventListener('keydown', e => { if (e.key === 'Escape') drawer(false) });
  $('#next').onclick = () => { stop(); if (step === cfg.steps.length-1 && (NEXTPG || CH?.article)) { location.href = NEXTPG ? NEXTPG.path : CH.article; return } next() };
  $('#free').onclick = () => setFree(!free);
  /* Replay: a short blink, then the movement starts at once from its first position. No crawling backwards. */
  function replay(){
    const c = cfg.steps[step], from = free ? cfg.state : {...cfg.state, ...c.set, ...c.from}, again = () => { settle(); Object.assign(s, from); if (free) { shown = new Set(F.show); words(); tween({...cfg.state, ...F.set}) } else go(step) };
    if (calm.matches) return again();
    const fade = k => ['#art', '#grips', '.readout'].map(q => $(q).animate(k, {duration:170, easing:'ease-out', fill:'forwards'})), out = fade([{opacity:1}, {opacity:0}]); $('#reset svg').animate([{rotate:'0deg'}, {rotate:'-360deg'}], {duration:600, easing:'ease-out'});
    const at = step, wasFree = free; out[0].finished.then(() => { if (step === at && free === wasFree) again(); for (const q of fade([{opacity:0}, {opacity:1}])) q.finished.then(() => q.cancel()); for (const q of out) q.cancel() }) }
  $('#reset').onclick = () => { stop(); replay() };
  $('#play').onclick = () => { if (timer) return stop(); 
    const wait = moving => { const ms = moving+4500; timer = setTimeout(() => { const m = next(); step === cfg.steps.length-1 ? stop() : wait(m) }, ms); words(); $('.rail').style.setProperty('--wait', ms + 'ms') };
    wait(go(free || step === cfg.steps.length-1 ? 0 : step)) };
  const setLang = v => { lang = v; mem.set('cvfig-lang', v); words() }, setTheme = v => { theme = v; mem.set('theme', v); words() };
  const inkSwap = f => {
    const Q = 'body *:not(svg):not(svg *):not(script):not(style):not(.lang *)', txt = e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    const old = new Map([...document.querySelectorAll(Q)].filter(txt).map(e => [e, e.textContent])); f();
    const ch = [...document.querySelectorAll(Q)].filter(e => txt(e) && old.get(e) !== e.textContent && e.getClientRects().length);
    const top = ch.map(e => e.getBoundingClientRect().top), lo = Math.min(...top), hi = Math.max(...top);
    const esc = x => x.replace(/[&<>]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);
    ch.forEach((e, i) => { const tx = e.textContent;
      if (tx.length <= 44 && !/\\d/.test(tx) && !e.children.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const d = Math.round((top[i]-lo)/((hi-lo)||1)*170);
        e.innerHTML = tx.split(/(\s+)/).map((w, k) => /^\s+$/.test(w) ? w : `<span class="wr" style="--w:${d + (k>>1)*25}ms"><span>${esc(w)}</span></span>`).join('');
        clearTimeout(e._ink); e._ink = setTimeout(() => { if (e.querySelector('.wr')) e.textContent = tx }, 800); return }
      e.classList.remove('inkin'); void e.offsetWidth; e.style.setProperty('--d', Math.round((top[i]-lo)/((hi-lo)||1)*170) + 'ms'); e.classList.add('inkin'); clearTimeout(e._ink); e._ink = setTimeout(() => e.classList.remove('inkin'), 900) });
  };
  const cloudGuard = () => { const B = [...document.querySelectorAll('.book, .top > *, .rail li')].map(e => e.getBoundingClientRect()); document.querySelectorAll('.sc-cloud').forEach(c => { const r = c.getBoundingClientRect(); c.classList.toggle('behind', B.some(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top)) }) };
  cloudGuard(); setInterval(cloudGuard, 1200); addEventListener('resize', cloudGuard);
  $('#lang').onclick = () => inkSwap(() => setLang(lang === 'vi' ? 'en' : 'vi'));
  $('#backbtn').onclick = e => { if (!/github\.io$|localhost|127\.0\.0\.1/.test(location.hostname)) e.preventDefault() };
  $('#theme').onclick = () => {
    const flip = () => setTheme(theme === 'day' ? 'night' : 'day'); settle();
    if (!document.startViewTransition || calm.matches) return flip();
    const r = $('#theme').getBoundingClientRect(), x = r.left+r.width/2, y = r.top+r.height/2, R = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y));
    document.startViewTransition(flip).ready.then(() => document.documentElement.animate({clipPath:[`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`]}, {duration:900, easing:'cubic-bezier(.5,0,.2,1)', pseudoElement:'::view-transition-new(root)'})).catch(() => {}) };
  addEventListener('keydown', e => {
    if (free || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,.handle')) return;
    const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (d) { e.preventDefault(); stop(); go(step+d) } });

  window.__fig = {
    stepCount: () => cfg.steps.length, goStep: i => { stop(); go(i) },
    getState: () => ({...s, ...(cfg.values ? cfg.values(s) : {}), step, free, lang, theme, taskDone:done, show:[...shown]}),
    setState(q){
      if (q.step != null) go(q.step); if (q.free != null) setFree(q.free); if (q.lang) setLang(q.lang); if (q.theme) setTheme(q.theme); settle();
      const own = Object.fromEntries(Object.entries(q).filter(([n]) => n in cfg.state)); if (Object.keys(own).length) user(own) },
    selfTest(){
      const failures = [], ok = (name, got, want=true) => { if (typeof want === 'number' ? !(Math.abs(got-want) < 1e-6) : got !== want) failures.push(`${name}: got ${got}, expected ${want}`) };
      try { cfg.selfTest(ok) } catch (e) { failures.push(String(e)) } return {ok:!failures.length, failures} } };
  go(embed ? (Q.get('step') || 1)-1 : 0); settle();
  if (embed) {
    const main = $('.fig'), fit = () => { try { if (frameElement) frameElement.style.height = main.offsetHeight + 'px' } catch { /* another site */ } };
    new ResizeObserver(fit).observe(main); if (host) new MutationObserver(() => { if (theme !== hostTheme()) { theme = hostTheme(); words() } }).observe(host, {attributes:true, attributeFilter:['class']});
    if (!calm.matches) { const eye = new IntersectionObserver(e => { if (e[0].isIntersecting) { eye.disconnect(); Object.assign(s, cfg.state, cfg.steps[step].set, cfg.steps[step].from); go(step) } }, {threshold:.6}); eye.observe($('.stage')) }
  }
  new ResizeObserver(size).observe(plot); document.fonts.ready.then(() => { sizes.clear(); draw() });
}
window.Fig = {create, num};
})();
