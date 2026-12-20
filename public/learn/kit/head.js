/* the viewer may write its own theme name on the page; keep the lesson's */(()=>{const h=document.documentElement;let own='';new MutationObserver(()=>{const v=h.dataset.theme;if(v==='night'||v==='day')own=v;else if(own)h.dataset.theme=own}).observe(h,{attributes:true,attributeFilter:['data-theme']})})()
/* Season of the backdrop: by month, or ?season=winter|spring|tet|summer|autumn|none (also #winter, #none ...). ?dev=1 shows the test switch. Only winter is drawn so far. */
window.Season=(()=>{const all=['winter','spring','tet','summer','autumn','none'],h=document.documentElement,q=new URLSearchParams(location.search),
 byMonth=['winter','tet','spring','spring','summer','summer','summer','summer','autumn','autumn','winter','winter'][new Date().getMonth()],
 set=s=>{for(const a of all)h.classList.remove('season-'+a);if(s!=='none')h.classList.add('season-'+s);if(s==='tet')h.classList.add('season-spring');h.dataset.season=s},
 ask=q.get('season')||location.hash.slice(1);
 set(all.includes(ask)?ask:byMonth);return{set,get now(){return h.dataset.season},dev:q.get('dev')==='1'||h.hasAttribute('data-dev')}})();
