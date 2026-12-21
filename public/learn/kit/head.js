/* the viewer may write its own theme name on the page; keep the lesson's */(()=>{const h=document.documentElement;let own='';new MutationObserver(()=>{const v=h.dataset.theme;if(v==='night'||v==='day')own=v;else if(own)h.dataset.theme=own}).observe(h,{attributes:true,attributeFilter:['data-theme']})})()
/* Season of the backdrop: by month, or ?season=winter|spring|tet|summer|autumn|none (also #winter, #none ...). ?dev=1 shows the test switch. Only winter is drawn so far. */
window.Season=(()=>{const all=['winter','spring','tet','summer','autumn','none'],h=document.documentElement,q=new URLSearchParams(location.search),
 byMonth=['winter','tet','spring','spring','summer','summer','summer','summer','autumn','autumn','winter','winter'][new Date().getMonth()],
 set=s=>{for(const a of all)h.classList.remove('season-'+a);if(s!=='none')h.classList.add('season-'+s);if(s==='tet')h.classList.add('season-spring');h.dataset.season=s},
 ask=q.get('season')||location.hash.slice(1);
 set(all.includes(ask)?ask:byMonth);return{set,get now(){return h.dataset.season},dev:q.get('dev')==='1'||h.hasAttribute('data-dev')}})();
/* Page-to-page motion (cross-document View Transitions). The old page records where it was in pageswap;
   the new page picks the motion in pagereveal: a page turn between two pages of one lesson, a rise when
   coming from an article or the shelf. The names exist only while a transition runs (class vtx). */
(()=>{const h=document.documentElement,K='vtFrom',
 idx=p=>{for(const c of (window.COURSE?.chapters||[]))for(let i=0;i<c.lessons.length;i++)if(c.lessons[i].path===p)return [c.no,i];return null};
 addEventListener('pageswap',e=>{if(!e.viewTransition)return;try{sessionStorage.setItem(K,location.pathname)}catch(_){}h.classList.add('vtx')});
 addEventListener('pagereveal',e=>{if(!e.viewTransition)return;let from='';try{from=sessionStorage.getItem(K)||'';sessionStorage.removeItem(K)}catch(_){}
  const a=idx(from),b=idx(location.pathname);let kind='vtx-in';
  if(a&&b&&a[0]===b[0])kind=b[1]>=a[1]?'vtx-fwd':'vtx-back';else if(a)kind='vtx-fwd';
  h.classList.add('vtx',kind);e.viewTransition.finished.finally(()=>h.classList.remove('vtx',kind))});
 addEventListener('pageshow',e=>{if(e.persisted)h.classList.remove('vtx')})})();
