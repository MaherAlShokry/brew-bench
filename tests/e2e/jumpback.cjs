// #308: a tap that scrolls far down the same page (an Origins country card, a Recipes home pill, a Processes family)
// adds one history entry: back returns to the same page with the tapped item where it was, not to the page before.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(800);
for(const [tab,sel] of [['map','#olist [data-o]'],['recipes','#rhome button'],['process','#pm-leg [data-pf]']]){
  await p.evaluate(()=>{NAV_FORCE='push';showTab('explore')});await p.waitForTimeout(500);await p.evaluate(t=>{NAV_FORCE='push';goTab(t)},tab);await p.waitForTimeout(1200);
  const el=await p.$(sel);if(!el){ok(tab+': has the item to tap ('+sel+')',false);continue}
  // The item sits at the bottom of the screen, as after scrolling down to it (scrollIntoViewIfNeeded centres it
  // or edge-aligns it depending on whether it already peeks in, so a small layout shift flipped the start point).
  await el.evaluate(e=>e.scrollIntoView({block:'end'}));await p.waitForTimeout(300);const before=await p.evaluate(s=>({top:Math.round(document.querySelector(s).getBoundingClientRect().top),y:scrollY}),sel);
  await el.click();await p.waitForTimeout(1200);const moved=await p.evaluate(()=>scrollY);
  await p.evaluate(()=>history.back());await p.waitForTimeout(1200);
  const after=await p.evaluate(s=>({tab:document.querySelector('main section.pgon').id,top:Math.round(document.querySelector(s).getBoundingClientRect().top)}),sel);
  ok(tab+': the tap scrolled the page',Math.abs(moved-before.y)>100,{before,moved});
  ok(tab+': back stays on the page',after.tab===tab,after);
  ok(tab+': back puts the tapped item where it was (±40 px)',Math.abs(after.top-before.top)<=40,{before:before.top,after:after.top});
  await p.evaluate(()=>history.back());await p.waitForTimeout(900);
  ok(tab+': a second back leaves the page',await p.evaluate(t=>document.querySelector('main section.pgon').id!==t,tab))}
ok('no page errors',!errs.length,errs);await b.close()})();
