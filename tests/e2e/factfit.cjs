// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// A fact card whose date doesn't fit is shrunk to fit, without a resize-loop page error (Android 12's WebView fails
// the app flows on one).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:60000});await p.waitForTimeout(1000);
 const r=await p.evaluate(async()=>{const errs=[];addEventListener('error',e=>errs.push(String(e.message)));const c=document.createElement('div');c.className='bfacts c2';c.style.width='160px';
   c.innerHTML='<div class="bf"><span><small>Roasted</small><b class="nw" style="font-size:calc(1.6rem * var(--bfs,1));white-space:nowrap;display:block;overflow:hidden">September 28, 2026</b></span></div>';
   document.querySelector('main section.pgon').prepend(c);await new Promise(r=>setTimeout(r,800));const b=c.querySelector('b');return {errs,bfs:+c.style.getPropertyValue('--bfs'),fits:b.scrollWidth<=b.clientWidth+1}});
 ok('the long date is shrunk to fit',r.bfs<1,r);
 ok('no resize-loop error',!r.errs.length,r.errs);
 ok('no errors',!errs.length,errs);await b.close()})();
