// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// A page sliding out on back doesn't swallow taps: one that lands on it reaches the page coming in underneath.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
 await p.click('.bottomnav [data-bn="settings"]');await p.waitForTimeout(900);
 await p.evaluate(()=>document.querySelector('#settings [data-go="log"]').scrollIntoView({block:'center'}));await p.waitForTimeout(300);
 await p.click('#settings [data-go="log"]');await p.waitForTimeout(900);ok('the Brew log opened',await p.evaluate(()=>$('log').classList.contains('pgon')));
 // Slow the slide right down so the tap surely lands while the log is still over Settings.
 await p.evaluate(()=>{const s=document.createElement('style');s.id='slow';s.textContent='main section.nav-out{animation-duration:3s!important}';document.head.appendChild(s)});
 await p.evaluate(()=>history.back());await p.waitForTimeout(150);
 const at=await p.evaluate(()=>{const r=document.querySelector('#settings [data-go="log"]').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,u=document.elementFromPoint(x,y);
   return {x,y,covered:!!(u&&u.closest('#log.nav-out')),settings:$('settings').classList.contains('pgon')}});
 ok('back shows Settings at once (the log is gone, not over it)',at.settings&&!at.covered,at);
 await p.mouse.click(at.x,at.y);await p.waitForTimeout(900);
 ok('the tap reached Settings underneath (the log opened again)',await p.evaluate(()=>$('log').classList.contains('pgon')&&!$('log').classList.contains('nav-out')));
 ok('no errors',!errs.length,errs);await b.close()})();
