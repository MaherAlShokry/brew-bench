// QA: adding a roastery you already added (no coffees from it yet) says it was added again. Add a roastery "Test House
// Roasters", then add "TEST HOUSE ROASTERS": the toast says "TEST HOUSE ROASTERS added", though nothing was added (the
// list keeps one, under its first spelling). Its "already in your roasteries" message only knows roasteries with coffees.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
for(const n of ['Test House Roasters','TEST HOUSE ROASTERS']){await p.evaluate(()=>openAddRoastery());await p.waitForTimeout(1300);await p.fill('#ra-name',n);await p.click('#ra-save');await p.waitForTimeout(600)}
const r=await p.evaluate(()=>({toast:$('toast').textContent,list:roAdded()}));await p.screenshot({path:'qa-roastdup.png'});
ok('setup: the list keeps one Test House Roasters',r.list.length===1,r.list);
ok('the second add says it is already in your roasteries, not "added"',/already/i.test(r.toast)&&!/ added$/.test(r.toast),r.toast);
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
