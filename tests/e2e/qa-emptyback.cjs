// QA (#457 kind 7, back skips a step): two "get started" shortcuts move you to another page with goTab(), which replaces
// the history entry instead of adding one (src/app.js:1028 data-empty="dial", src/app.js:5056 lb-open/lb-start). So
// Back can't bring you back: from an empty Brew log, "Dial in a brew" opens the Brew page and Back stays there; from the
// Brew page's "Your first brew" card, Recipes opens and Back stays on Recipes. Every other shortcut between pages (Scan
// a bag, All brews, a passport stamp, a process chip) adds a step that Back retraces.
// (Since #512 an empty Brew log shows only "Log a brew" under Today: its sheet opens, and Back returns to the log.)
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.evaluate(()=>localStorage.setItem('bb-log','[]'));
await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const tab=()=>p.evaluate(()=>document.documentElement.dataset.tab+(document.documentElement.dataset.tab==='beans'&&!document.getElementById('bv-log').hidden&&document.querySelector('#bg-views [data-v="log"][aria-pressed="true"],#bg-views [data-v="log"][aria-selected="true"]')?'/log':''));
const back=async()=>{await p.evaluate(()=>window.bbBack());await p.waitForTimeout(900)};
// 1. Beans → Brew log (empty) → "Dial in a brew" → Back
await p.locator('.bottomnav [data-bn="beans"]').tap();await p.waitForTimeout(900);await p.locator('#bg-views [data-v="log"]').tap();await p.waitForTimeout(900);
const at1=await tab();await p.locator('#l-new').scrollIntoViewIfNeeded();await p.screenshot({path:'qa-emptyback-log.png'});
const only=await p.evaluate(()=>!document.querySelector('#l-list').textContent.trim());await p.locator('#l-new').tap();await p.waitForTimeout(1000);const on1=await p.evaluate(()=>$('lsheet').open);await back();const b1=await tab();
ok('empty Brew log: "Log a brew" is the only row, and opens its sheet',only&&on1,{only,on1});
ok('empty Brew log → Log a brew → Back returns to the Brew log',b1===at1&&b1!=='dial'&&!(await p.evaluate(()=>$('lsheet').open)),{from:at1,afterBack:b1});
// 2. Brew page "Your first brew" (it asks what you brew with first; Skip goes on without) → Recipes → Back
await p.locator('.bottomnav [data-bn="dial"]').tap();await p.waitForTimeout(900);await p.evaluate(()=>scrollTo(0,0));
await p.locator('#lb-open').scrollIntoViewIfNeeded();await p.waitForTimeout(300);await p.screenshot({path:'qa-emptyback-first.png'});
await p.locator('#lb-open').tap();await p.waitForTimeout(900);ok('Brew page: "Your first brew" asks for your brewer and grinder',await p.evaluate(()=>$('sharesheet').open&&!!$('fg-b')&&!!$('fg-g')));await p.locator('#fg-skip').tap();await p.waitForTimeout(1000);const on2=await tab();await back();const b2=await tab();
ok('Brew page: "Your first brew" opens Recipes',on2==='recipes',on2);
ok('Brew page → Your first brew → Back returns to the Brew page',b2==='dial',{afterBack:b2});
ok('no page errors',!errs.length,errs);await b.close()})();
