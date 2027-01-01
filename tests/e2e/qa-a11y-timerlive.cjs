// QA: screen readers. The timer has no live region (no aria-live, status or timer role anywhere in #timer), so while it
// runs a screen reader says nothing when the step changes ("Step 2 of 6", "Pour 60g (to 120g)"). The step card is built
// in openTimer (src/app.js:1601: #tm-card / #tm-step). Toasts are fine (#toast is role=status).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openTimerNow==='function');await p.waitForTimeout(1200);
ok('toasts are announced (role=status)',await p.evaluate(()=>{const t=document.getElementById('toast');return t.getAttribute('role')==='status'||t.getAttribute('aria-live')==='polite'}));
await p.evaluate(()=>openTimerNow(0));await p.waitForTimeout(1200);await p.evaluate(()=>document.getElementById('tm-go').click());
await p.waitForFunction(()=>/Step 1/.test(document.getElementById('tm-step').textContent),null,{timeout:5000}).catch(()=>{});
await p.screenshot({path:'qa-a11y-timer.png'});
const r=await p.evaluate(()=>{const s=document.getElementById('tm-step'),l=s.closest('[aria-live]:not([aria-live=off]),[role=status],[role=alert],[role=log]');return {step:s.textContent.trim(),live:l?l.id||l.className:null}});
ok('running timer: the step ("'+r.step+'") is inside a live region, so step changes are announced',!!r.live,r);
ok('no errors',!errs.length,errs);await b.close()})();
