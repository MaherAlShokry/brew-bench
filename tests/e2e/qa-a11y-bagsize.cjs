// QA: touch targets. Add a coffee: the Bag size field (#be-bag, beans.js) is an input only 1.1ch wide while empty,
// about 18x21 px, under the 24x24 px minimum (WCAG 2.5.8). Tapping anywhere else on the Bag tile (its icon or the word
// "Bag") does nothing, unlike the Roasted and Tried tiles beside it, which open on any tap.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBeanEditor==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>openBeanEditor(null));await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const e=document.getElementById('be-bag');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),t=e.closest('.bf5-bag').getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height),tx:t.x+t.width/2,ty:t.y+24,clip:{x:t.x-6,y:t.y-6,width:t.width+12,height:t.height+12}}});
await p.screenshot({path:'qa-a11y-bagsize.png',clip:r.clip});
ok('Add a coffee: the Bag size field is at least 24x24 px',r.w>=24&&r.h>=24,{w:r.w,h:r.h});
await p.touchscreen.tap(r.tx,r.ty);await p.waitForTimeout(300);
ok('Add a coffee: a tap on the Bag tile\'s icon puts you in the Bag size field',await p.evaluate(()=>document.activeElement.id==='be-bag'),await p.evaluate(()=>document.activeElement.id||document.activeElement.tagName));
ok('no errors',!errs.length,errs);await b.close()})();
