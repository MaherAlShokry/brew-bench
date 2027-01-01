// QA (audit #501/#503, Edit coffee after c123b90): saving Edit coffee throws away the bag's time in the freezer. A bag put
// in the freezer on its page (the snowflake) is out of it again after any save, even with nothing changed: its freshness
// clock starts running again and the days it spent frozen are forgotten. The Save handler (src/beans.js:2633-2634) rebuilds
// the coffee from a list of fields that has no `frz`, and okBean (src/beans.js:87) keeps frz only when it is passed in.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-yicmoment','2026');localStorage.setItem('bb-tips','99')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// Roasted 40 days ago, opened, then in the freezer for the last 20 days (and once before, for a week).
await p.evaluate(()=>{const iso=d=>new Date(Date.now()-d*864e5).toISOString().slice(0,10),B=JSON.parse(localStorage.getItem('bb-beans'));
  Object.assign(B[0],{roastDate:iso(40),shelf:true,frz:[[iso(35),iso(28)],[iso(20),'']]});localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(800);
const state=()=>p.evaluate(()=>{const b=beanById('guj1x2345'),f=fresh(b);return{frz:b.frz||null,frozen:!!(f&&f.fz),day:f&&f.d,button:$('bd-frz')&&$('bd-frz').getAttribute('aria-pressed')}});
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForSelector('#vd[open] #bd-edit');await p.waitForTimeout(900);
const before=await state();
await p.tap('#bd-edit');await p.waitForSelector('#be-save');await p.waitForTimeout(700);
await p.tap('#be-save');await p.waitForTimeout(1200);
await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(600);
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForSelector('#vd[open] #bd-frz');await p.waitForTimeout(900);
const after=await state();
await p.evaluate(()=>document.querySelector('#vd .bd-fresh').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:'qa-editfreezer.png'});
ok('before: the bag is in the freezer',before.frozen&&before.button==='true',before);
ok('Edit coffee › Save changes with nothing changed keeps the freezer record (still frozen, same days off roast) after a reload',
  JSON.stringify(after.frz)===JSON.stringify(before.frz)&&after.frozen&&after.button==='true'&&after.day===before.day,{before,after});
ok('no page errors',!errs.length,errs);await b.close()})();
