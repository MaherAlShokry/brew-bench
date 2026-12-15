// QA: closing a coffee page with the left-edge swipe leaves the page under it frozen. Since 68d8266 a full sheet pauses
// every animation in <main> when it opens (pauseUnder) and only close() plays them again (resumeUnder); the swipe path in
// close() returns early (this._swiped) before resumeUnder. So the Beans tab's Top 5 crown, sparkles and sheen stay frozen,
// and the coffee card you tapped stays shrunk to 96% (its press spring-back is paused mid-way). Closing with ✕ is fine.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const setup=async(w,dsf)=>{const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:dsf,serviceWorkers:'block'});
  await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(1200);
  return {c,p,errs,cdp:await c.newCDPSession(p)}};
// The phone's back gesture inside a sheet: from the left edge, swipe right.
const edgeSwipe=async(p,cdp)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:5,y:400}]});
  for(let x=20;x<=260;x+=20){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:402}]});await p.waitForTimeout(16)}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(1200)};
// Animations inside a hidden view or page are paused on purpose (they'd tick unseen); only shown ones count.
const paused=p=>p.evaluate(()=>document.querySelector('main').getAnimations({subtree:true}).filter(a=>a.playState==='paused'&&!(a.effect&&a.effect.target&&a.effect.target.closest('.bview[hidden],main>section:not(.pgon)'))).map(a=>a.animationName||'waapi'));
for(const w of [320,360,412]){
  // 1. Top 5: its looping animations run again after the coffee page is swiped away.
  {const {c,p,errs,cdp}=await setup(w,1);
    await p.evaluate(()=>{goTab('beans');BVIEW='top3';renderBeanViews()});await p.waitForTimeout(2500);
    const before=await paused(p);
    await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1500);
    await edgeSwipe(p,cdp);
    ok(w+'px: the swipe closed the coffee page',!(await p.evaluate(()=>document.getElementById('vd').open)));
    await p.waitForTimeout(800);const after=(await paused(p)).filter(n=>!before.includes(n));
    ok(w+'px: Top 5 animations run again after swiping the coffee page away',!after.length,after);
    // Closing with ✕ for comparison (this path resumes them).
    await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1500);await p.evaluate(()=>document.getElementById('vd').close());await p.waitForTimeout(1200);
    ok(w+'px: Top 5 animations run again after closing the coffee page with ✕',!(await paused(p)).filter(n=>!before.includes(n)).length);
    ok(w+'px: no page errors',!errs.length,errs);await c.close()}
  // 2. The coffee card you tapped is back to full size after swiping its page away.
  {const shot=w===360;const {c,p,errs,cdp}=await setup(w,shot?2:1);
    await p.evaluate(()=>{goTab('beans');BVIEW='coffees';renderBeanViews()});await p.waitForTimeout(1800);
    await p.evaluate(()=>{const e=document.querySelector('#beans article.crow[data-bean]');e.id='qa-card';e.scrollIntoView({block:'center'})});await p.waitForTimeout(800);
    const bx=await p.locator('#qa-card').boundingBox();
    // A real tap: the finger rests ~160 ms, so the press dip starts (it waits 90 ms) before the page opens.
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:bx.x+bx.width/2,y:bx.y+bx.height/2}]});await p.waitForTimeout(160);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(1300);
    ok(w+'px: tapping the card opened its coffee page',await p.evaluate(()=>document.getElementById('vd').open));
    await edgeSwipe(p,cdp);await p.waitForTimeout(800);
    const s=await p.evaluate(()=>{const e=document.getElementById('qa-card');return {scale:getComputedStyle(e).scale,anims:e.getAnimations().map(a=>a.playState)}});
    ok(w+'px: the tapped card is back to full size after swiping its page away',s.scale==='none'||s.scale==='1',s);
    if(shot){const r=await p.locator('#qa-card').boundingBox();await p.screenshot({path:'swipeclose.png',clip:{x:0,y:Math.max(0,r.y-110),width:w,height:Math.min(330,r.height+220)}})}
    ok(w+'px: no page errors',!errs.length,errs);await c.close()}
}
await b.close()})();
