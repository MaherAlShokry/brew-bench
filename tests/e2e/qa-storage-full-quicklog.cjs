// QA: storage full, rating a brew on the timer's finish card still says "Saved to your brew log" (what the #376 fix in
// 5269204 leaves out). The fix checks save()'s answer in Log a brew and for recipes, but the timer's quick log
// (quickLog, app.js:1803, called by tmQuickSave, app.js:1783) ignores it: the timer closes with "Saved to your brew log
// · Open", the brew shows in the log, and after a restart it is gone.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(2000);
await p.evaluate(()=>{window.__T=[];const t=document.getElementById('toast');new MutationObserver(()=>{const s=t.textContent.trim();if(s&&window.__T[window.__T.length-1]!==s)window.__T.push(s)}).observe(t,{subtree:true,childList:true,characterData:true})});
const n0=await p.evaluate(()=>LOG.length);
// Brew The Ultimate V60 with the timer to the end.
await p.evaluate(()=>{showTab('recipes');openTimer(RECIPES.findIndex(r=>r.name==='The Ultimate V60'))});await p.waitForTimeout(1200);
await p.evaluate(()=>{TM.ev.forEach((e,i)=>{if(e.h)TM.held.add(i)});$('tm-go').click()});await p.waitForTimeout(300);
await p.evaluate(()=>{TM.t0-=(TM.total+1)*1000});await p.waitForFunction(()=>TM.fin,null,{timeout:8000});await p.waitForTimeout(800);
// Storage full. Rate it 4 on the finish card and tap the done button.
await p.evaluate(()=>{let s='x'.repeat(1<<20),n=0;while(s.length>4){try{localStorage.setItem('zfill'+n,s);n++}catch(e){s=s.slice(0,s.length>>1)}}});
await p.evaluate(()=>{window.__T.length=0;document.querySelector('#tm-next [data-qs="4"]').click()});await p.waitForTimeout(200);
await p.evaluate(()=>$('tm-skip').click());await p.waitForTimeout(1200);
await p.screenshot({path:'qa-storage-full-quicklog.png'});
const t1=await p.evaluate(()=>window.__T.slice());
ok('storage full: rating on the finish card doesn\'t say "Saved to your brew log"',!t1.some(s=>/Saved to your brew log/.test(s)),t1);
await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('zfill'))localStorage.removeItem(k)});await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
const n1=await p.evaluate(()=>LOG.length);
ok('a brew the app said was saved is still there after a restart',!t1.some(s=>/Saved to your brew log/.test(s))||n1===n0+1,{before:n0,after:n1,toasts:t1});
ok('no page errors',!errs.length,errs);await b.close()})();
