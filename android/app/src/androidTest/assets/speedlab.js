/* The page's half of the speed lab (SpeedLabTest.java): switches tabs and opens a coffee as a finger does, with one part of
   the app switched off at a time, and times every frame. Works on main's build too (what it lacks is skipped). */
(function(){
  const S=(id,css)=>{let e=document.getElementById('lab-'+id);if(!e){e=document.createElement('style');e.id='lab-'+id;document.head.appendChild(e)}e.textContent=css};
  const R='html'+':root'.repeat(60)+' body ';
  const has=f=>{try{return typeof (0,eval)(f)==='function'}catch(e){return false}};
  const keep={};const off=(f,by)=>{if(!has(f))return;if(!(f in keep))keep[f]=(0,eval)(f);window.__labf=by;(0,eval)(f+'=window.__labf')};
  const on=f=>{if(f in keep){window.__labf=keep[f];(0,eval)(f+'=window.__labf')}};
  const P={
    // The whole page's own movement as it comes in.
    move:v=>v?off('replay',function(el,c){if(c==='nav-in')return;return keep.replay(el,c)}):on('replay'),
    // The whole page held as one graphics layer.
    layer:v=>{for(const s of document.querySelectorAll('main>section'))v?s.style.setProperty('will-change','auto','important'):s.style.removeProperty('will-change')},
    // The page you leave dimming.
    dim:v=>v?off('navWait',function(){}):on('navWait'),
    // The page's drawing ahead in quiet moments.
    idle:v=>v?off('cvDrawIdle',function(){}):on('cvDrawIdle'),
    // Shadows, blurs, filters.
    flat:v=>S('flat',v?R+'*,'+R+'*::before,'+R+'*::after{box-shadow:none!important;text-shadow:none!important;filter:none!important;backdrop-filter:none!important}':''),
    // Pages you're not on: hidden the ordinary way, and kept ready.
    none:v=>S('none',v?R+'main>section:not(.pgon){display:none!important}':''),
    // Sheets: no slide, no layer of their own, no dimmed background.
    slide:v=>S('slide',v?R+'dialog[open]{animation:none!important;transition:none!important;opacity:1!important}':''),
    sheetlayer:v=>S('sl',v?R+'dialog[open]{will-change:auto!important}':''),
    scrim:v=>S('scrim',v?R+'dialog[open]::backdrop{animation:none!important;background:none!important}':'')
  };
  const set=l=>{for(const k in P)P[k](l.includes(k))};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),page=()=>{const s=document.querySelector('main section.pgon')||[...document.querySelectorAll('main section')].find(x=>x.id&&!x.hidden&&x.offsetHeight>0);return s?s.id:''};
  // One action: how much frame time was lost, the longest gap between frames, and when the new screen was up.
  const act=(go,there,ms)=>new Promise(done=>{let last=performance.now(),t0=last,lost=0,worst=0,up=0,n=0;const f=()=>{const t=performance.now(),g=t-last;last=t;n++;lost+=Math.max(0,g-17);worst=Math.max(worst,g);if(!up&&there())up=t-t0;if(t-t0<ms)requestAnimationFrame(f);else done([Math.round(lost),Math.round(worst),Math.round(up),n])};requestAnimationFrame(f);go()});
  const TABS=['recipes','beans','explore','settings','dial'];
  window.lab={set,
    tabs:async()=>{const o={};for(const t of TABS){o[t]=await act(()=>document.querySelector('.bottomnav [data-bn="'+t+'"]').click(),()=>page()===t,900);await sleep(250)}return o},
    coffee:async i=>{if(page()!=='beans'){document.querySelector('.bottomnav [data-bn="beans"]').click();await sleep(1200)}
      const r=await act(()=>openBean(BEANS[i%BEANS.length].id),()=>!!document.querySelector('dialog[open]'),1000);document.querySelectorAll('dialog[open]').forEach(d=>d.close());await sleep(500);return {coffee:r}},
    ready:async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());for(const t of TABS){document.querySelector('.bottomnav [data-bn="'+t+'"]').click();await sleep(1500)}return 1}};
  // Runs something and leaves its answer where the test can read it.
  window.labRun=(k,a)=>{window.__labr=null;lab[k](a).then(r=>window.__labr=JSON.stringify(r),e=>window.__labr='ERR '+e);return 1};
})();
