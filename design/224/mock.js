// PROTOTYPE ONLY (design session; injected in the test browser, not app code). Issue #224 fixes.
(()=>{const M=window.__mock||{};
const CHEV='M8.6 5.1a1.4 1.4 0 0 1 2 0l5.9 5.9a1.4 1.4 0 0 1 0 2l-5.9 5.9a1.4 1.4 0 0 1-2-2l4.9-4.9-4.9-4.9a1.4 1.4 0 0 1 0-2z';
const SRCH='M10.5 2.8a7.7 7.7 0 0 1 6.2 12.3l4 4a1.3 1.3 0 0 1-1.9 1.9l-4-4A7.7 7.7 0 1 1 10.5 2.8zm0 2.7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z';
const PLUS='M12 4a1.5 1.5 0 0 1 1.5 1.5v5h5a1.5 1.5 0 0 1 0 3h-5v5a1.5 1.5 0 0 1-3 0v-5h-5a1.5 1.5 0 0 1 0-3h5v-5A1.5 1.5 0 0 1 12 4z';
const MINUS='M5.5 10.5h13a1.5 1.5 0 0 1 0 3h-13a1.5 1.5 0 0 1 0-3z';
const solid=(svg,d)=>{const p0=svg.querySelector('path,circle,line,polyline,rect');const col=p0?getComputedStyle(p0).stroke:'currentColor';svg.innerHTML='<path d="'+d+'"/>';svg.querySelector('path').style.cssText='fill:'+col+'!important;stroke:none!important'};
if(M.icons){const nav={dial:'cup',recipes:'book',beans:'bean',explore:'compass',settings:'sun'};
 document.querySelectorAll('.bottomnav [data-bn]').forEach(b=>{const s=b.querySelector('svg');const k=nav[b.dataset.bn];if(s&&SXI[k]){s.outerHTML=SXI[k]}});
 const lineOnly=s=>{const ps=[...s.querySelectorAll('path,circle,line,polyline,rect')];return ps.length&&ps.every(p=>{const c=getComputedStyle(p);return c.fill==='none'&&c.stroke!=='none'})};
 document.querySelectorAll('svg').forEach(s=>{if(!s.checkVisibility()||!lineOnly(s))return;const host=s.parentElement;const cls=(host.className&&host.className.baseVal!==undefined?host.className.baseVal:host.className)+'';
  const d=s.innerHTML;if(/M9 6l6 6-6 6/.test(d)||/-go|setchev|tros/.test(cls))solid(s,CHEV);else if(/lf-q/.test(cls)||host.closest('.rsearchw,.lf-top'))solid(s,SRCH);
  else if(/^\s*<path d="M12 5v14M5 12h14"/.test(d)||host.closest('.lg-more,.pbtn'))solid(s,PLUS);else if(host.matches('.rng-b')&&host.textContent.trim()==='')solid(s,MINUS)})}
if(M.gear){document.querySelectorAll('#gear button[data-gall]').forEach(b=>{const sp=b.querySelector('span');const fin=b.parentElement.querySelector('button[data-gall="-1"] span')||[...b.parentElement.querySelectorAll('button[data-gall] span')].find(x=>x!==sp);if(sp&&fin&&sp!==fin){const c=getComputedStyle(fin);sp.style.background=c.backgroundColor;sp.style.color=c.color}})}
if(M.grad){const st=document.createElement('style');st.textContent=`.hubgrid.xrow::before{background:none!important}.treewrap::before,.treewrap::after{background:none!important}`;document.head.appendChild(st)}
if(M.font){const st=document.createElement('style');st.textContent=':root{--body:var(--display)}';document.head.appendChild(st)}
})();
