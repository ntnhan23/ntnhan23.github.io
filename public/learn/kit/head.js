/* the viewer may write its own theme name on the page; keep the lesson's */(()=>{const h=document.documentElement;let own='';new MutationObserver(()=>{const v=h.dataset.theme;if(v==='night'||v==='day')own=v;else if(own)h.dataset.theme=own}).observe(h,{attributes:true,attributeFilter:['data-theme']})})()
/* Season of the backdrop: by month, or ?season=winter|spring|tet|summer|autumn|none (also #winter, #none ...). ?dev=1 shows the test switch. Only winter is drawn so far. */
window.Season=(()=>{const all=['winter','spring','tet','summer','autumn','none'],h=document.documentElement,q=new URLSearchParams(location.search),
 byMonth=['winter','tet','spring','spring','summer','summer','summer','summer','autumn','autumn','winter','winter'][new Date().getMonth()],
 set=s=>{for(const a of all)h.classList.remove('season-'+a);if(s!=='none')h.classList.add('season-'+s);if(s==='tet')h.classList.add('season-spring');h.dataset.season=s},
 ask=q.get('season')||location.hash.slice(1);
 set(all.includes(ask)?ask:byMonth);return{set,get now(){return h.dataset.season},dev:q.get('dev')==='1'||h.hasAttribute('data-dev')}})();
/* Page-to-page motion (cross-document View Transitions). The new page picks the motion in pagereveal:
   a page turn between two pages of one lesson, a rise when coming from an article or the shelf.
   The names exist only while a transition runs (class vtx). The animation waits for the fonts (at most
   0.7 s), so the first visit does not swap letters in the middle of the motion. A page restored from the
   back/forward cache gets no transition from the browser, so it plays the rise itself. */
(()=>{const h=document.documentElement,K='vtFrom',
 idx=p=>{for(const c of (window.COURSE?.chapters||[]))for(let i=0;i<c.lessons.length;i++)if(c.lessons[i].path===p)return [c.no,i];return null},
 fromPath=()=>{let f='';try{const u=window.navigation?.activation?.from?.url;if(u)f=new URL(u).pathname}catch(_){}try{f=f||sessionStorage.getItem(K)||'';sessionStorage.removeItem(K)}catch(_){}return f},
 hold=vt=>vt.ready.then(()=>{const a=document.getAnimations().filter(x=>String(x.effect?.pseudoElement||'').startsWith('::view-transition'));if(!a.length||document.fonts?.status==='loaded')return;
  a.forEach(x=>x.pause());Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,700))]).then(()=>requestAnimationFrame(()=>a.forEach(x=>x.play())))}).catch(()=>{});
 let revealed=false;
 addEventListener('pageswap',e=>{if(!e.viewTransition)return;try{sessionStorage.setItem(K,location.pathname)}catch(_){}h.classList.add('vtx')});
 addEventListener('pagereveal',e=>{revealed=!!e.viewTransition;if(!e.viewTransition)return;const from=fromPath();
  const a=idx(from),b=idx(location.pathname);let kind='vtx-in';
  if(a&&b&&a[0]===b[0])kind=b[1]>=a[1]?'vtx-fwd':'vtx-back';else if(a)kind='vtx-fwd';
  h.classList.add('vtx',kind);hold(e.viewTransition);e.viewTransition.finished.finally(()=>h.classList.remove('vtx',kind))});
 addEventListener('pagehide',()=>{revealed=false});
 addEventListener('pageshow',e=>{if(!e.persisted)return;h.classList.remove('vtx');
  requestAnimationFrame(()=>requestAnimationFrame(()=>{if(revealed||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   const go=(q,k,o)=>{const el=document.querySelector(q);if(el)el.animate(k,{fill:'backwards',...o})};
   go('.fig>.book',[{opacity:0,transform:'translateY(60px) scale(.98)'},{opacity:1,transform:'none'}],{duration:650,delay:60,easing:'cubic-bezier(.18,.8,.2,1)'});
   go('.fig>.top',[{opacity:0,transform:'translateY(-14px)'},{opacity:1,transform:'none'}],{duration:500,delay:120,easing:'cubic-bezier(.2,.85,.25,1)'});
   go('.fig>.menu',[{opacity:0,transform:'translateX(-24px)'},{opacity:1,transform:'none'}],{duration:500,delay:260,easing:'cubic-bezier(.2,.85,.25,1)'})}))});
 /* load the next page ahead when the pointer rests on a link to it, so the first visit is as smooth as the second */
 if(HTMLScriptElement.supports?.('speculationrules')){const r=document.createElement('script');r.type='speculationrules';
  r.textContent=JSON.stringify({prerender:[{source:'document',where:{href_matches:'/learn/*'},eagerness:'moderate'}]});document.head.append(r)}})();
