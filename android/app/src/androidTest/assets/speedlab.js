/* The page's half of the speed lab (SpeedLabTest.java): switches tabs, opens Explore's pages, a coffee and a recipe as a
   finger does, with one part of the app switched off at a time, and times every frame. Works on main's build too (what it lacks is skipped). */
(function(){
  const S=(id,css)=>{let e=document.getElementById('lab-'+id);if(!e){e=document.createElement('style');e.id='lab-'+id;document.head.appendChild(e)}e.textContent=css};
  const R='html'+':root'.repeat(60)+' body ';
  const has=f=>{try{return typeof (0,eval)(f)==='function'}catch(e){return false}};
  const keep={};const off=(f,by)=>{if(!has(f))return;if(!(f in keep))keep[f]=(0,eval)(f);window.__labf=by;(0,eval)(f+'=window.__labf')};
  const on=f=>{if(f in keep){window.__labf=keep[f];(0,eval)(f+'=window.__labf')}};
  const P={
    // The page's drawing ahead in quiet moments.
    idle:v=>v?off('cvDrawIdle',function(){}):on('cvDrawIdle'),
    // The small move a page's drawing makes as it opens.
    // Off; started once the page is on screen; one drawing only.
    still:v=>v?off('gest',function(){}):0,
    late:v=>v?off('gest',function(r,k){afterShown(()=>keep.gest(r,k))}):0,
    solo:v=>v?off('gest',function(r,k){keep.gest(r,k);queueMicrotask(()=>[...r.querySelectorAll('[data-g]')].slice(1).forEach(e=>{if(isNaN(e.dataset.g))delete e.dataset.g}))}):0,
    // Shadows, blurs, filters.
    flat:v=>S('flat',v?R+'*,'+R+'*::before,'+R+'*::after{box-shadow:none!important;text-shadow:none!important;filter:none!important;backdrop-filter:none!important}':''),
    // Icons drawn through a mask; pictures; drawings; words.
    mask:v=>S('mask',v?R+'*,'+R+'*::before,'+R+'*::after{-webkit-mask:none!important;mask:none!important}':''),
    img:v=>S('img',v?R+'main img{display:none!important}':''),
    svg:v=>S('svg',v?R+'main svg{display:none!important}':''),
    text:v=>S('text',v?R+'main *{font-family:sans-serif!important}':''),
    // Pages you're not on: hidden the ordinary way, and kept ready.
    none:v=>S('none',v?R+'main>section:not(.pgon){display:none!important}':'')
  };
  const set=l=>{on('gest');for(const k in P)P[k](l.includes(k))};
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),page=()=>{const s=document.querySelector('main section.pgon')||[...document.querySelectorAll('main section')].find(x=>x.id&&!x.hidden&&x.offsetHeight>0);return s?s.id:''};
  // One action: how much frame time was lost, the longest gap between frames, and when the new screen was up.
  // What the slowest frames were busy with, for the log: the app's code, styles and layout, or (a frame far longer than both)
  // the drawing it waited for.
  const why=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())why.push(e)}).observe({type:'long-animation-frame'})}catch(e){}
  window.labWhy=()=>why.splice(0).sort((a,b)=>b.duration-a.duration).slice(0,6).map(e=>Math.round(e.duration)+' ms: code '+Math.round(e.scripts.reduce((n,x)=>n+x.duration,0))+' (its own layout '+Math.round(e.scripts.reduce((n,x)=>n+x.forcedStyleAndLayoutDuration,0))+'), before drawing '+Math.round((e.renderStart||e.startTime)-e.startTime)+', styles and layout and paint '+Math.round(e.styleAndLayoutStart?e.startTime+e.duration-e.styleAndLayoutStart:0)+(e.scripts[0]?' '+[...e.scripts].sort((a,b)=>b.duration-a.duration)[0].invoker:'')).join(' ; ');
  const act=(go,there,ms)=>new Promise(done=>{let last=performance.now(),t0=last,lost=0,worst=0,up=0,n=0;const f=()=>{const t=performance.now(),g=t-last;last=t;n++;lost+=Math.max(0,g-17);worst=Math.max(worst,g);if(!up&&there())up=t-t0;if(t-t0<ms)requestAnimationFrame(f);else done([Math.round(lost),Math.round(worst),Math.round(up),n])};requestAnimationFrame(f);
    // (As a finger would: the app holds its background work after a touch.)
    try{USER_AT=performance.now()}catch(e){}go()});
  const TABS=['recipes','beans','explore','settings','dial'];
  // Thirty coffees with a photo each, 900x1200 like a phone's (shapes plus grain, so it packs like a photo): photos are
  // most of what a lived-in app draws. Kept the way the app keeps them; each build makes its own list copies.
  const photos=async()=>{const base=BEANS.slice(0,12);for(let i=0;BEANS.length<30;i++)BEANS.push(Object.assign({},base[i%base.length],{id:'lab'+i+'x1234',name:'Lab lot '+(i+1),shelf:false}));
    const cv=document.createElement('canvas');cv.width=900;cv.height=1200;const x=cv.getContext('2d'),N=document.createElement('canvas');N.width=N.height=256;const nx=N.getContext('2d'),d=nx.createImageData(256,256);
    for(let i=0;i<d.data.length;i+=4){d.data[i]=d.data[i+1]=d.data[i+2]=Math.random()*255|0;d.data[i+3]=26}nx.putImageData(d,0,0);let s=0;
    for(const b of BEANS){s++;if(!(await BIMG.get(b.id))){const h=(s*47)%360;x.fillStyle='hsl('+h+',35%,45%)';x.fillRect(0,0,900,1200);
        for(let i=0;i<70;i++){x.fillStyle='hsla('+((h+i*7)%360)+',45%,'+(20+i*13%55)+'%,.6)';x.beginPath();x.ellipse((i*137+s*31)%900,(i*91+s*77)%1200,30+i%7*26,20+i%5*34,i,0,7);x.fill()}
        x.fillStyle=x.createPattern(N,'repeat');x.fillRect(0,0,900,1200);await BIMG.put(b.id,cv.toDataURL('image/webp',.8))}b.img=true;await BIMG.thumb(b.id);await BIMG.small(b.id)}
    saveBeans();return BEANS.length};
  window.lab={set,photos,
    tabs:async()=>{const o={};for(const t of TABS){o[t]=await act(()=>document.querySelector('.bottomnav [data-bn="'+t+'"]').click(),()=>page()===t,900);await sleep(250)}return o},
    coffee:async i=>{if(page()!=='beans'){document.querySelector('.bottomnav [data-bn="beans"]').click();await sleep(1200)}
      const up=()=>!!document.querySelector('dialog[open]'),r=await act(()=>openBean(BEANS[i%BEANS.length].id),up,1000),c=await act(()=>history.back(),()=>!up(),700);await sleep(300);
      const rec=await act(()=>openRecipe(i),up,1000);document.querySelectorAll('dialog[open]').forEach(d=>d.close());await sleep(500);return {coffee:r,close:c,recipe:rec}},
    pages:async only=>{const o={};for(const t of only?[only]:['variety','process','map','champs']){document.querySelector('.bottomnav [data-bn="explore"]').click();await sleep(1000);o[t]=await act(()=>document.querySelector('#explore [data-go="'+t+'"]').click(),()=>page()===t,900);await sleep(250)}return o},
    ready:async()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());for(const t of TABS){document.querySelector('.bottomnav [data-bn="'+t+'"]').click();await sleep(1500)}return 1}};
  // Runs something and leaves its answer where the test can read it.
  window.labRun=(k,a)=>{window.__labr=null;lab[k](a).then(r=>window.__labr=JSON.stringify(r),e=>window.__labr='ERR '+e);return 1};
})();
