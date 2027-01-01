// Scroll check for a pull request, the way a phone draws: the Brew log and Beans flung down and back, light and dark,
// with a camera-sized bag photo on every coffee, on the base build (BASE, port 8098) and the pull request's (PR, 8099),
// run by run in turn at 4x CPU and a phone's pixel density. For each: the time spent drawing the screen (raster, the
// work a phone's graphics chip does: blurred shadows, gradients and filters show up here and nowhere else) and the
// frames over 33 ms. A page whose drawing grows by 30% and 4 ms, still so when measured again, fails the check.
// (Checked on the release whose dark cards had blurred shadows: dark Brew log 8 → 20 ms, Beans 8 → 13 ms, light level.)
// (The speed check times taps; this is what caught nothing when dark mode's card shadows made scrolling stutter.)
// Writes scrollguard.md (for the PR comment) and scrollguard.json.
// Usage: node tools/scrollguard.cjs [rounds]   (needs Playwright; serve both builds first)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));
const BASE=+(process.env.BASE||8098),PR=+(process.env.PR||8099),ROUNDS=+(process.argv[2]||2);
const VIEWS=[['Brew log','log'],['Beans','beans'],['Coffee stacks','stacks']];
// Every coffee gets a 1512×2016 JPEG in the photo store (as a phone camera's, shrunk by the app's own import).
async function photos(p){await p.evaluate(async()=>{const B=JSON.parse(localStorage.getItem('bb-beans')||'[]');
  const db=await new Promise((ok,no)=>{const r=indexedDB.open('bb-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
  for(let i=0;i<B.length;i++){const c=document.createElement('canvas');c.width=1512;c.height=2016;const g=c.getContext('2d');g.fillStyle='hsl('+(i*37%360)+',45%,45%)';g.fillRect(0,0,1512,2016);
    for(let k=0;k<900;k++){g.fillStyle='hsla('+((i*13+k)%360)+',50%,'+(30+k%50)+'%,.5)';g.fillRect((k*97)%1512,(k*61)%2016,20+(k%60),20+(k%45))}
    const u=c.toDataURL('image/jpeg',.85);await new Promise(ok=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(u,B[i].id);t.oncomplete=ok});B[i].img=true}
  localStorage.setItem('bb-beans',JSON.stringify(B))})}
async function run(port,scheme){const b=await chromium.launch({args:['--force-gpu-rasterization']});const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2.6,isMobile:true,hasTouch:true,colorScheme:scheme,serviceWorkers:'block'});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}},seed.toString());
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2000);await photos(p);await p.reload();await p.waitForTimeout(3000);
  // Each page visited once first, so its small photo copies are made (as on a phone after the first visits).
  for(const t of ['beans','log','dial']){await p.evaluate(t=>showTab(t),t);await p.waitForTimeout(2000)}
  const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});const out={};
  for(const [name,v] of VIEWS){
    await p.evaluate(v=>{if(v==='stacks'){LF.sort='az';LF.coffee=[];saveLF();showTab('log');renderLogList(1)}else{if(v==='log'){LF.sort='new';saveLF()}if(v==='beans')(typeof bvStep==='function'&&typeof BVIEW!=='undefined'&&BVIEW!=='coffees'?(BVIEW='coffees',renderBeanViews()):0);showTab(v)}scrollTo(0,0)},v);await p.waitForTimeout(2200);
    await b.startTracing(p,{categories:['cc','disabled-by-default-devtools.timeline','gpu','viz','disabled-by-default-cc.debug']});
    await p.evaluate(()=>{window.__f=[];let t=performance.now(),go=true;window.__stop=()=>go=false;const f=n=>{__f.push(n-t);t=n;if(go)requestAnimationFrame(f)};requestAnimationFrame(f)});
    await cdp.send('Input.synthesizeScrollGesture',{x:200,y:650,yDistance:-2600,speed:2200,gestureSourceType:'touch'});
    await cdp.send('Input.synthesizeScrollGesture',{x:200,y:300,yDistance:2600,speed:2200,gestureSourceType:'touch'});
    const slow=await p.evaluate(()=>{__stop();return __f.slice(1).filter(x=>x>33).length});
    const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
    out[name]={raster:Math.round(ev.filter(e=>e.name==='RasterTask'&&e.ph==='X').reduce((a,e)=>a+(e.dur||0),0)/1000),slow}}
  await b.close();return out}
(async()=>{const S={};const add=(k,o)=>{for(const [v,x] of Object.entries(o)){const key=k+'|'+v;(S[key]=S[key]||{raster:[],slow:[]});S[key].raster.push(x.raster);S[key].slow.push(x.slow)}};
  const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
  const round=async()=>{for(const sc of ['light','dark']){add('base|'+sc,await run(BASE,sc));add('pr|'+sc,await run(PR,sc))}};
  for(let r=0;r<ROUNDS;r++)await round();
  const keys=[];for(const sc of ['light','dark'])for(const [n] of VIEWS)keys.push([sc,n]);
  const worse=([sc,n])=>{const a=med(S['base|'+sc+'|'+n].raster),q=med(S['pr|'+sc+'|'+n].raster);return q>a*1.3&&q-a>4};
  let bad=keys.filter(worse);if(bad.length){for(let r=0;r<ROUNDS;r++)await round();bad=bad.filter(worse)}
  const rows=keys.map(([sc,n])=>{const A=S['base|'+sc+'|'+n],P=S['pr|'+sc+'|'+n],a=med(A.raster),q=med(P.raster);
    return '| '+n+' | '+sc+' | '+a+' | '+q+' | '+med(A.slow)+' → '+med(P.slow)+' | '+(bad.some(([s,m])=>s===sc&&m===n)?'**slower to draw**':q<a*.8&&a-q>15?'quicker':'')+' |'});
  const md='### Scroll check\nThe Brew log, Beans and the coffee stacks flung down and back with a bag photo on every coffee, at 4x CPU and a phone\'s pixel density: time spent drawing the screen (ms, middle of '+ROUNDS+' runs) and frames over 33 ms. Only drawing that grows by 30% and 4 ms, again when measured twice, fails.\n\n| Page | Mode | Base | This PR | Slow frames | |\n|---|---|---:|---:|---:|---|\n'+rows.join('\n')+'\n';
  fs.writeFileSync('scrollguard.md',md);fs.writeFileSync('scrollguard.json',JSON.stringify({S,bad},null,1));console.log(md);if(bad.length)process.exit(1)})();
