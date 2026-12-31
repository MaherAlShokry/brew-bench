// QA: trophies don't follow a deleted coffee. Add two coffees by mistake (8 become 10): "Ten bags" is won. Remove both
// (or tap Undo on the second): you have 8 coffees again, yet Ten bags stays won and the count stays one higher, after a
// reload too. (Trophies are kept once won on purpose for brews over time; a coffee that was never really had shouldn't win one.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
const count=async()=>{await p.evaluate(()=>openTrophiesNow());await p.waitForTimeout(1000);const r=await p.evaluate(()=>({won:+($('vd').innerText.match(/(\d+)\s*\n?\s*of \d+/)||[])[1],ten:!!load('bb-trophies',{}).ten,bags:BEANS.length}));await closeAll();await p.waitForTimeout(300);return r};
const t0=await count();
for(const n of ['Mistake one','Mistake two']){await p.evaluate(()=>{openBeanEditor()});await p.waitForTimeout(1200);await p.fill('#be-name',n);await p.click('#be-save');await p.waitForTimeout(1500);await closeAll()}
const t1=await count();
for(const n of ['Mistake one','Mistake two']){await p.evaluate(n=>openBean(BEANS.find(b=>b.name===n).id),n);await p.waitForTimeout(1500);await p.evaluate(()=>$('bd-del').click());await p.waitForTimeout(800)}
await p.waitForTimeout(7000);await reload();const t2=await count();
await p.evaluate(()=>openTrophiesNow());await p.waitForTimeout(1000);await p.screenshot({path:'qa-trophydel.png'});await closeAll();
ok('setup: adding two coffees (8 to 10) wins Ten bags',t1.ten&&t1.won===t0.won+1,{before:t0,after:t1});
ok('both removed (8 coffees again): Ten bags is no longer shown as won, and the count is back',!(t2.ten)&&t2.won===t0.won,{now:t2});
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
