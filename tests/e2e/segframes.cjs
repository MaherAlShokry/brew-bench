// Every strip's highlight sits on its picked option in every frame, opening each page for the first time and scrolling
// it, light and dark (no frame off by more than 1.5px, none gliding into place). The theme strip opening Settings, and
// the grinder strip on the Brew page, used to show their highlight off their option and glide over: the strip was
// measured before it became the highlight's box (its position:relative waited for a class added after measuring).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const scheme of ['light','dark']){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,colorScheme:scheme});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(2500);
  await p.evaluate(()=>{window.__log=[];const f=()=>{for(const s of document.querySelectorAll('main section.pgon .seg,dialog[open] .seg')){const r0=s.getBoundingClientRect();if(r0.bottom<0||r0.top>innerHeight||!r0.width)continue;
    const on=s.querySelector(':scope>button[aria-pressed="true"]'),ind=s.querySelector(':scope>.seg-ind');if(!on||!ind)continue;const cs=getComputedStyle(ind);if(+cs.opacity<.5||cs.display==='none')continue;
    const a=on.getBoundingClientRect(),q=ind.getBoundingClientRect(),d=Math.max(Math.abs(a.left-q.left),Math.abs(a.top-q.top),Math.abs(a.width-q.width),Math.abs(a.height-q.height));
    if(d>1.5)__log.push((s.id||s.className)+' off '+Math.round(d))}requestAnimationFrame(f)};requestAnimationFrame(f)});
  const bad=[];
  for(const t of ['dial','recipes','beans','log','explore','settings','gear','guide']){await p.evaluate(()=>__log.length=0);await p.evaluate(t=>{showTab(t);scrollTo(0,0)},t);await p.waitForTimeout(1100);
    await p.evaluate(async()=>{for(let y=0;y<4000;y+=200){scrollTo(0,y);await new Promise(r=>requestAnimationFrame(r))}});await p.waitForTimeout(1200);
    bad.push(...[...new Set(await p.evaluate(()=>__log.slice()))].map(x=>t+': '+x))}
  ok(scheme+': every highlight on its option in every frame (each page opened and scrolled)',!bad.length,bad.slice(0,6));await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
