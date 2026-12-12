// QA: in the browser (PWA), reload the page while a brew timer runs: the brew is gone. The timer doesn't come back,
// nothing is kept (no log entry, no saved timer state) and there is no "leave site?" warning first. The timer keeps a
// running brew only through the Android widget plugin (tmWidget / tmSync / tmResume, src/app.js:1652, 1659, 1670), which the
// web app doesn't have, and no beforeunload handler or localStorage copy of TM exists for the web.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
let dialogs=0;p.on('dialog',d=>{dialogs++;d.dismiss().catch(()=>{})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'));showTab('dial');document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(600);
await p.locator('[data-dtimer]').scrollIntoViewIfNeeded();await p.locator('[data-dtimer]').click();await p.waitForSelector('#tm-go',{state:'visible'});
await p.click('#tm-go');await p.waitForTimeout(5000);
const before=await p.evaluate(()=>({open:$('timer').open,run:TM.run,el:+TM.el.toFixed(1),rec:TM.r&&TM.r.name,log:LOG.length,clock:$('tm-big').textContent}));
ok('the brew is running on the timer',before.open&&before.run&&before.el>=4,before);
// Would the page ask before it goes? (what a reload, a closed tab or a pull-to-refresh hits)
const warns=await p.evaluate(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented});
const keys=await p.evaluate(()=>Object.keys(localStorage).filter(k=>{const v=localStorage.getItem(k)||'';return /tm|timer|brew/i.test(k)&&/Tetsu|4:6|"el"|elapsed|t0/.test(v)}));
await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
const after=await p.evaluate(()=>({open:!!$('timer')&&$('timer').open,rec:typeof TM!=='undefined'&&TM&&TM.r?TM.r.name:null,el:typeof TM!=='undefined'&&TM?+(TM.el||0).toFixed(1):null,log:LOG.length}));
ok('reloading mid-brew keeps the brew: the timer is back on the same recipe, its clock past where it was',after.open&&after.rec===before.rec&&after.el>=before.el,{before,after,savedTimerKeys:keys});
ok('or, short of that, the page warns before a reload drops a running brew',warns||dialogs>0||(after.open&&after.rec===before.rec),{beforeunloadPrevented:warns,dialogs});
ok('no page errors',!errs.length,errs);await b.close()})();
