// Pop-in audit: what a slow phone shows blank for a moment and then fills in. Each scenario (a tab, a page, a view, a
// sheet, a scroll, a sideways swipe) is played at 4x CPU, and on every frame from the third one after the action, it
// notes anything on screen that isn't drawn yet:
//   - a picture (<img>) on screen that hasn't loaded or decoded,
//   - a coffee photo slot still showing its placeholder ([data-bimg] without its photo), or a stamp its waiting ring,
//   - a block whose content the browser skipped (content-visibility) while it's on screen,
//   - an element put on the page after it was already showing (built late, not with the page),
//   - something fading in from (nearly) invisible while on screen.
// This sees main-thread delays the way a phone has them, whatever this machine's drawing speed (headless Chrome paints
// far faster than a phone, so screenshots alone miss most of these).
// (The Championships countdown, redrawn each second, isn't counted.)
// Usage: PORT=8099 node tools/popaudit.cjs [cold|mid|warm|all] [filter]   (prints each scenario with what popped, and when)
const {chromium}=require('playwright');const path=require('path');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));const port=process.env.PORT||8099;
const MODE=process.argv[2]||'all',FILTER=process.argv[3]||'';

const MONITOR=()=>{window.__popStart=label=>{const st={label,t0:performance.now(),frames:0,hits:{},added:[],on:true,cv:null};window.__pop=st;
  // A tap or swipe counts from when it really reaches the page (#421): on a busy machine it can land a few frames late.
  addEventListener('pointerdown',()=>{if(window.__pop===st&&st.frames<30){st.t0=performance.now();st.frames=0;st.added=[]}},{capture:true,once:true});
  const vis=r=>r.width>1&&r.height>1&&r.bottom>4&&r.top<innerHeight-4&&r.right>4&&r.left<innerWidth-4;
  const root=()=>[...document.querySelectorAll('dialog[open]')].pop()||document.querySelector('main section.pgon')||document.body;
  const name=e=>{const s=e.closest('main>section,dialog');return (s?s.id+' ':'')+e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.classList.length?'.'+[...e.classList].slice(0,3).join('.'):'')};
  const mark=(e,why)=>{const k=why+' | '+name(e);const h=st.hits[k]||(st.hits[k]={frames:0,first:null,els:new Set()});h.frames++;h.els.add(e);if(h.first==null)h.first=Math.round(performance.now()-st.t0)};
  const shown=e=>e.checkVisibility({opacityProperty:true,visibilityProperty:true,contentVisibilityAuto:true});
  st.mo=new MutationObserver(l=>{const t=performance.now()-st.t0;for(const m of l)for(const n of m.addedNodes)if(n.nodeType===1&&n.tagName!=='SCRIPT'&&n.tagName!=='STYLE'&&!(m.target.closest&&m.target.closest('#cd-clock')))st.added.push([n,t,st.frames])});
  st.mo.observe(document.body,{childList:true,subtree:true});
  const tick=()=>{if(!st.on)return;st.frames++;const R=root();
    if(st.frames===3){st.cv=[...R.querySelectorAll('*')].filter(e=>{const c=getComputedStyle(e).contentVisibility;return c&&c!=='visible'})}
    if(st.frames>=3){
      for(const im of R.getElementsByTagName('img')){if(im.complete&&im.naturalWidth)continue;if(!im.getAttribute('src'))continue;const r=im.getBoundingClientRect();if(vis(r)&&shown(im))mark(im,'picture not drawn')}
      // A passport or origin stamp still showing its faint waiting ring.
      if(typeof STAMP_WAIT==='string')for(const im of R.querySelectorAll('img[data-stamp]')){if(im.getAttribute('src')!==STAMP_WAIT)continue;const r=im.getBoundingClientRect();if(vis(r)&&shown(im))mark(im,'stamp not drawn yet')}
      for(const el of R.querySelectorAll('[data-bimg]:not(.has)')){const r=el.getBoundingClientRect();if(vis(r)&&shown(el))mark(el,'photo slot empty')}
      for(const el of st.cv||[]){if(!el.isConnected)continue;const c=el.firstElementChild;if(!c)continue;const r=el.getBoundingClientRect();if(!vis(r)||!shown(el))continue;
        if(!c.checkVisibility({contentVisibilityAuto:true})&&getComputedStyle(c).display!=='none')mark(el,'content skipped on screen')}
      // Fading in from (nearly) invisible while on screen: a reveal or entrance that starts blank (the page itself starts
      // at 0.85 or more, so it isn't counted).
      for(const an of document.getAnimations()){const el=an.effect&&an.effect.target;if(!el||!el.isConnected||!R.contains(el)||el===R||an.effect.pseudoElement)continue;if(an.playState!=='running')continue;
        // Not: endless decorative loops (sparkles, beams), effects tied to scrolling (a title that shows as you scroll), or a
        // tab's own label opening as it's picked.
        if(an.effect.getComputedTiming().iterations===Infinity||(an.timeline&&an.timeline!==document.timeline)||el.closest('.ntab'))continue;
        const kf=an.effect.getKeyframes();if(!kf.some(k=>'opacity' in k))continue;if(parseFloat(getComputedStyle(el).opacity)>=0.5)continue;const r=el.getBoundingClientRect();if(vis(r))mark(el,'fading in from blank')}
      // Put on the page after its first two frames, and on screen now (once each).
      for(const a of st.added){if(a[3])continue;const [n,t,f]=a;if(f<3||!n.isConnected)continue;a[3]=1;const r=n.getBoundingClientRect();if(vis(r)&&shown(n)&&R.contains(n))mark(n,'added after showing')}}
    requestAnimationFrame(tick)};requestAnimationFrame(tick)};
 window.__popStop=()=>{const st=window.__pop;st.on=false;st.mo.disconnect();
  return Object.entries(st.hits).map(([k,h])=>[k,h.frames,h.first,h.els.size]).sort((a,b)=>b[1]-a[1])}};

// [name, setup js (run before, page settles), action: js | {swipe:[selector, dx, dy]} | {scroll:dy}, ms to watch]
const tabs=['recipes','beans','explore','settings','dial'];
const SC=[
  ...tabs.map(t=>['tab '+t,"0",".bottomnav [data-bn=\""+t+"\"]",1400]),
  ...['map','variety','process','words','history','flow','wheel','champs','tech'].map(t=>['explore '+t,"showTab('explore')","js:showTab('"+t+"')",1400]),
  ...['map','variety','process','words','history','champs','tech'].map(t=>['scroll '+t,"showTab('explore');showTab('"+t+"');scrollTo(0,0)",{scroll:2400},2200]),
  ...['coffees','log','roasteries','passport','top3'].map(v=>['beans view '+v,"showTab('beans')","#bg-views [data-v=\""+v+"\"]",1400]),
  ['scroll beans',"showTab('beans');document.querySelector('#bg-views [data-v=\"coffees\"]').click();scrollTo(0,0)",{scroll:2400},2200],
  ['scroll recipes',"showTab('recipes');scrollTo(0,0)",{scroll:2400},2200],
  ['scroll dial',"showTab('dial');scrollTo(0,0)",{scroll:1800},2200],
  ...['gear','guide'].map(t=>['settings '+t,"showTab('settings')","js:showTab('"+t+"')",1400]),
  ['sheet coffee',"showTab('beans')","js:openBean(BEANS[0].id)",1400],
  ['sheet coffee scroll',"showTab('beans');openBean(BEANS[1].id)",{scroll:1600,in:'dialog[open] .vd-body,dialog[open]'},2200],
  ['sheet recipe',"showTab('recipes')","js:openRecipe(0)",1400],
  ['sheet recipe scroll',"showTab('recipes');openRecipe(1)",{scroll:1600,in:'dialog[open]'},2200],
  ['sheet origin',"showTab('explore')","js:openOrigin('ethiopia')",1400],
  ['sheet origin scroll',"showTab('explore');openOrigin('colombia')",{scroll:1600,in:'dialog[open]'},2200],
  ['sheet roastery',"showTab('beans')","js:openRoaster(roasteries()[0].name)",1400],
  ['sheet roasteries',"showTab('beans')","js:openRoasters()",1400],
  ['sheet variety',"showTab('explore');showTab('variety')","js:openVariety(V[0].id)",1400],
  ['sheet process',"showTab('explore');showTab('process')","js:openProcess(Object.keys(PROC||{})[0]||'washed')",1400],
  ['sheet me',"showTab('settings')","js:openMe()",1400],
  ['sheet trophies',"showTab('settings')","js:openTrophies()",1400],
  ['sheet timer',"showTab('recipes')","js:openTimerNow(2)",1400],
  ['sheet log form',"showTab('beans')","js:openLogForm()",1400],
  ['sheet search',"showTab('explore')","js:openSearch()",1400],
  ['sheet coffee pick',"showTab('dial')","js:openBeanPick&&openBeanPick()",1400],
  ...['map','variety','process','history','tech'].map(t=>['back from '+t,"showTab('explore');showTab('"+t+"')","js:history.back()",1400]),
  ['back from coffee',"showTab('beans');openBean(BEANS[0].id)","js:history.back()",1400],
  ['back from recipe',"showTab('recipes');openRecipe(0)","js:history.back()",1400],
  ['back from gear',"showTab('settings');showTab('gear')","js:history.back()",1400],
  ['sheet compare',"showTab('explore');showTab('variety')","js:openCompare&&CMP.length>1?openCompare():0",1400],
  ['sheet surprise',"showTab('recipes')","js:openMakeRecipe&&openMakeRecipe()",1400],
  ['sheet coffee filter',"showTab('beans')","js:openBeanFilter()",1400],
  ['sheet log filter',"showTab('beans');document.querySelector('#bg-views [data-v=\"log\"]').click()","js:openLogFilter()",1400],
  ['scroll top5',"showTab('beans');document.querySelector('#bg-views [data-v=\"top3\"]').click();scrollTo(0,0)",{scroll:1800},2200],
  ['scroll passport',"showTab('beans');document.querySelector('#bg-views [data-v=\"passport\"]').click();scrollTo(0,0)",{scroll:1800},2200],
  ['scroll log view',"showTab('beans');document.querySelector('#bg-views [data-v=\"log\"]').click();scrollTo(0,0)",{scroll:2400},2200],
  ['scroll roasteries',"showTab('beans');document.querySelector('#bg-views [data-v=\"roasteries\"]').click();scrollTo(0,0)",{scroll:1800},2200],
  ['scroll settings',"showTab('settings');scrollTo(0,0)",{scroll:2000},2200],
  ['scroll guide',"showTab('settings');showTab('guide');scrollTo(0,0)",{scroll:2400},2200],
  ['scroll gear',"showTab('settings');showTab('gear');scrollTo(0,0)",{scroll:2000},2200],
  ['swipe varieties',"showTab('explore');showTab('variety');scrollTo(0,0)",{swipe:['#variety .vrow',-900,0]},2200],
  ['swipe processes',"showTab('explore');showTab('process');scrollTo(0,0)",{swipe:['#process .prow',-900,0]},2200],
  ['swipe origins',"showTab('explore');showTab('map');document.querySelector('#map .orow').scrollIntoView({block:'center'})",{swipe:['#map .orow',-900,0]},2200],
  ['swipe recipes shelf',"showTab('recipes');document.querySelector('#recipes .rshelf').scrollIntoView({block:'center'})",{swipe:['#recipes .rshelf',-900,0]},2200],
  ['swipe recipes collections',"showTab('recipes');document.querySelector('#recipes .colshelf').scrollIntoView({block:'center'})",{swipe:['#recipes .colshelf',-900,0]},2200],
  ['swipe drinking now',"showTab('beans');document.querySelector('#beans .bshelf2,#beans .clist.now').scrollIntoView({block:'center'})",{swipe:['#beans .bshelf2,#beans .clist.now',-900,0]},2200],
  ['swipe explore hub',"showTab('explore');document.querySelector('#explore .xrow').scrollIntoView({block:'center'})",{swipe:['#explore .xrow',-900,0]},2200],
];

(async()=>{const b=await chromium.launch();const all=[];
for(const mode of MODE==='all'?['cold','mid','warm']:[MODE]){
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.6,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.addInitScript(MONITOR);
  await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);
  const cdp=await c.newCDPSession(p);
  // cold: each scenario right after a fresh start (what a first visit looks like before the app has built ahead);
  // warm: one long session, the app settled (built and drawn ahead) before the scenarios.
  if(mode==='warm'){await p.reload();await p.waitForTimeout(30000)}
  for(const [nm,setup,act,ms] of SC){if(FILTER&&!nm.includes(FILTER))continue;
    // mid: a visit while the app is still building and drawing ahead (about 8 s after it opened).
    if(mode==='cold'||mode==='mid'){await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await p.reload();await p.waitForTimeout(mode==='cold'?2500:8000)}
    try{await p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}});await p.waitForTimeout(400);await p.evaluate(setup);await p.waitForTimeout(mode==='warm'?1500:600)}catch(e){all.push([mode,nm,'SETUP FAILED '+e.message.slice(0,80)]);continue}
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(200);
    // A scripted action starts the count in the same task it runs in, so a late start can't count its own work as "after showing" (#421).
    if(!(typeof act==='string'&&act.startsWith('js:')))await p.evaluate(l=>__popStart(l),nm);
    try{if(typeof act==='string'){if(act.startsWith('js:'))await p.evaluate(([l,a])=>{__popStart(l);(0,eval)(a)},[nm,act.slice(3)]);else await p.tap(act)}
      else if(act.swipe){const r=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const q=e.getBoundingClientRect();return {x:q.left+q.width*0.75,y:q.top+Math.min(q.height/2,120)}},act.swipe[0]);
        if(r)await cdp.send('Input.synthesizeScrollGesture',{x:Math.round(r.x),y:Math.round(r.y),xDistance:act.swipe[1],yDistance:act.swipe[2],speed:1600,gestureSourceType:'touch',repeatCount:1})}
      else if(act.scroll){const r=act.in?await p.evaluate(s=>{const e=document.querySelector(s);const q=e&&e.getBoundingClientRect();return q?{x:q.left+q.width/2,y:Math.min(q.bottom-80,innerHeight-120)}:null},act.in):{x:195,y:620};
        if(r)await cdp.send('Input.synthesizeScrollGesture',{x:Math.round(r.x),y:Math.round(r.y),xDistance:0,yDistance:-act.scroll,speed:2000,gestureSourceType:'touch'})}}catch(e){all.push([mode,nm,'ACTION FAILED '+e.message.slice(0,80)])}
    await p.waitForTimeout(ms);const hits=await p.evaluate(()=>__popStop());await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    all.push([mode,nm,hits]);console.log(mode.padEnd(5),nm.padEnd(26),hits.length?hits.slice(0,8).map(([k,f,t,n])=>'\n      '+k+'  ×'+n+' el, '+f+' frames, from '+t+' ms').join(''):'clean')}
  if(errs.length)console.log('page errors:',errs.slice(0,5));await c.close()}
await b.close()})();
