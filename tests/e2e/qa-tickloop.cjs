// QA (#502): the shared "everything a tap changes moves" rule (watch / look / tick, app.js:8291-8295) starts a requestAnimationFrame
// loop on every tap and keeps it going for 900 ms (`until=performance.now()+900`), right through the movement it starts. Each loop frame
// reads the page's position (top()) and, when anything changed, runs look() (positions of every part of the page) inside the frame.
// The house rule (SKILL.md, Motion): "Never run a frame loop (requestAnimationFrame calling itself) while something moves, not even to
// measure it. Each loop frame makes the phone work through a full main-thread frame, so the motion stutters." At 4x CPU the loop's frames
// took 35-136 ms during the list's slide after a filter tap (LoAF attribution: "FrameRequestCallback tick"; rec: filter-open, row-open).
// Expected: no app frame loop runs while the movement plays.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');
  // Count frame callbacks that ask for the next frame again (a loop), and how many finite movements are playing then (endless season drifts left out).
  const raf=window.requestAnimationFrame.bind(window);window.LOOP=[];window.requestAnimationFrame=f=>raf(t=>{window.__inraf=f;try{f(t)}finally{window.__inraf=null}});
  const r2=window.requestAnimationFrame;window.requestAnimationFrame=f=>{if(window.__inraf&&window.__inraf.name===f.name&&f.name)LOOP.push({n:f.name,t:performance.now(),moving:document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getComputedTiming().iterations!==Infinity).length});return r2(f)}});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
for(const [n,set,sel] of [['Beans, only the open ones',"showTab('beans')",'#beans [data-bqf=open]'],['Brew log, a brew opened',"showTab('beans');BVIEW='log';renderBeanViews()",'#beans .lg-row[aria-expanded=false]'],['Gear, another section',"showTab('gear')",'#gear .ntab button[aria-pressed=false],#gear-tabs button[aria-pressed=false]']]){
  await p.evaluate(s=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());(0,eval)(s)},set);await p.waitForTimeout(1200);
  const at=await p.evaluate(async sel=>{const e=[...document.querySelectorAll(sel)].find(x=>x.checkVisibility());if(!e)return null;e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,500));const q=e.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]},sel);
  if(!at){ok(n+': found',false);continue}
  await p.evaluate(()=>{LOOP.length=0;window.T0=performance.now()});await p.touchscreen.tap(...at);await p.waitForTimeout(1300);
  const L=await p.evaluate(()=>LOOP.map(x=>({n:x.n,ms:Math.round(x.t-T0),moving:x.moving})));const during=L.filter(x=>x.moving);
  ok(n+': no frame loop runs while the movement plays',!during.length,{loopFramesWhileMoving:during.length,loops:[...new Set(during.map(x=>x.n))],lastAt:during.length&&during[during.length-1].ms})}
ok('no errors',!errs.length,errs);await b.close()})();
