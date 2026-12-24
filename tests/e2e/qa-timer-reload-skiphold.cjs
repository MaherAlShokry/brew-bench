// QA: brew timer, reload before a step that waits for you (side effect of the #346 fix in 5269204). tmRestore
// (app.js:1718) now calls tmPassed() (app.js:1699), which marks every waiting step before the restored clock as done.
// When the app was away (reloaded, or killed and reopened) for longer than it took to reach such a step, the brew comes
// back past it, running, and "Stir once each way, then tap Next" is skipped. Without a reload the clock stops on that
// step (tick, app.js:1703), and before 5269204 a reload stopped there too.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});let p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
const idx=await p.evaluate(()=>RECIPES.findIndex(r=>r.name==='The Ultimate V60'));
await p.evaluate(i=>{showTab('recipes');openTimer(i)},idx);await p.waitForTimeout(1000);
const hold=await p.evaluate(()=>{const i=TM.ev.findIndex(e=>e.h&&e.t>0);return i<0?null:{i,t:TM.ev[i].t}});
ok('the recipe has a step that waits for you',hold!=null,hold);
await p.evaluate(()=>$('tm-go').click());await p.waitForTimeout(300);
// 30 s before the waiting step, running.
await p.evaluate(t=>{TM.t0-=(t-30)*1000},hold.t);await p.waitForTimeout(500);
const before=await p.evaluate(()=>({el:Math.round(TM.el),run:TM.run,hold:TM.hold}));
ok('before: running, 30 s short of the waiting step',before.run&&before.hold==null&&before.el<hold.t,before);
// (Control) without a reload, a minute later the clock stops on the waiting step.
// The app goes to the background and is reopened a minute later, fresh (a reload).
// (Its clock is kept as the app goes, then put back a minute as the app opens again.)
await p.close();await c.addInitScript(()=>{try{const k=JSON.parse(localStorage.getItem('bb-tmrun'));if(k&&!sessionStorage.getItem('bb-moved')){k.at-=60000;localStorage.setItem('bb-tmrun',JSON.stringify(k));sessionStorage.setItem('bb-moved','1')}}catch(e){}});
p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function');
await p.waitForFunction(()=>$('timer')&&$('timer').open&&TM&&TM.el>0,null,{timeout:6000}).catch(()=>{});await p.waitForTimeout(1500);
const after=await p.evaluate(()=>({el:Math.round(TM.el),run:TM.run,hold:TM.hold,step:($('tm-step')||{}).textContent,now:($('tm-now')||{}).textContent}));
await p.screenshot({path:'qa-timer-reload-skiphold.png'});
ok('after the reload the brew waits on the step it never got to ("'+hold.t+' s"), not running past it',after.hold===hold.i,after);
// Control: same minute away without a reload.
await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});await p.waitForTimeout(800);
await p.evaluate(i=>{localStorage.removeItem('bb-tmrun');openTimer(i)},idx);await p.waitForTimeout(1000);await p.evaluate(()=>$('tm-go').click());await p.waitForTimeout(300);
await p.evaluate(t=>{TM.t0-=(t-30+60)*1000},hold.t);await p.waitForTimeout(800);
const ctl=await p.evaluate(()=>({el:Math.round(TM.el),run:TM.run,hold:TM.hold}));
ok('(control) without a reload, the same minute away stops on the waiting step',ctl.hold===hold.i,ctl);
ok('no page errors',!errs.length,errs);
await b.close()})();
