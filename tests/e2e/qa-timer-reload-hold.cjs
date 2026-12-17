// QA: brew timer, reload mid-brew. A running brew is kept in bb-tmrun (app.js:1679, tmKeep) as only its recipe and start
// time, and reopened by tmRestore (app.js:1680). The steps you already got past that wait for you ("Stir once each way,
// then tap Next") aren't kept, so after a reload the clock runs into the first of them again: a brew at 2:06 jumps back
// to 1:45 and stops on "Your move", and the 21 s it had run are gone. (While held on such a step it isn't kept at all:
// a reload there drops the brew.)
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// A recipe with a step that waits for you (The Ultimate V60: "1:45 Stir once each way, then…").
const idx=await p.evaluate(()=>RECIPES.findIndex(r=>r.name==='The Ultimate V60'));
await p.evaluate(i=>{showTab('recipes');openTimer(i)},idx);await p.waitForTimeout(1000);
const hold=await p.evaluate(()=>{const e=TM.ev.find(e=>e.h&&e.t>0);return e?e.t:null});
ok('the recipe has a step that waits for you',hold!=null,hold);
await p.evaluate(()=>$('tm-go').click());await p.waitForTimeout(300);
// Run up to the waiting step (the clock moved on instead of waiting 1:45).
await p.evaluate(h=>{TM.t0-=(h-1)*1000},hold);await p.waitForFunction(()=>TM.hold!=null,null,{timeout:5000}).catch(()=>{});
// Tap Next to go on, and brew 20 s past it.
await p.evaluate(()=>$('tm-go').click());await p.waitForTimeout(300);await p.evaluate(()=>{TM.t0-=20000});await p.waitForTimeout(600);
const before=await p.evaluate(()=>({el:Math.round(TM.el),run:TM.run}));
ok('before the reload: running, past the waiting step',before.run&&before.el>hold+15,before);
await p.reload();await p.waitForFunction(()=>typeof showTab==='function');
await p.waitForFunction(()=>$('timer')&&$('timer').open&&TM&&TM.el>0,null,{timeout:6000}).catch(()=>{});await p.waitForTimeout(1500);
const after=await p.evaluate(()=>({open:$('timer').open,el:TM?Math.round(TM.el):null,run:TM?TM.run:null,hold:TM?TM.hold:null,step:($('tm-step')||{}).textContent}));
await p.screenshot({path:'qa-timer-reload-hold.png'});
ok('after the reload the timer is back',after.open,after);
ok('after the reload the brew carries on from where it was (at least '+(before.el)+' s), not back at the waiting step ('+hold+' s)',after.el>=before.el,after);
ok('after the reload it is still running, not stopped on a step already done',after.run&&after.hold==null,after);
ok('no page errors',!errs.length,errs);
await b.close()})();
