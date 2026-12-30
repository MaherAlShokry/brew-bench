// QA: with the phone's text size at 200% (emulated as in qa-zoom200.cjs: a 360 px phone at 200% zoom, a 180 px wide
// layout), controls are pushed off the screen or cut: the tab bar's Explore and Settings tabs sit past the right edge
// (no way to reach Settings), the big Save button of Add a coffee / Edit coffee / Edit the calendar / Add a roastery is
// wider than the screen (its icon disc cut at the left), the filter sheets' "Show N" button runs off the right, the
// passport's share button is drawn past the passport's clipped edge (invisible, can't be tapped), Settings' "Back up" button is off screen, the roastery list cuts
// names to one letter ("S", "A", "M"), the coffee page's "Bought once" / "Finish the bag" labels are cut by the
// −/+ buttons, and the origin page's dock prints its flag over its own label.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:180,height:400},hasTouch:true,isMobile:true,deviceScaleFactor:4,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// [label, left, right] of each element matching sel that is drawn, and the screen width
const box=sel=>p.evaluate(s=>({W:document.documentElement.clientWidth,r:[...document.querySelectorAll(s)].filter(e=>e.checkVisibility()).map(e=>{const q=e.getBoundingClientRect();return [(e.getAttribute('aria-label')||e.textContent).trim().slice(0,24),Math.round(q.left),Math.round(q.right)]})}),sel);
const onScreen=x=>x.r.length&&x.r.every(([,l,r])=>l>=0&&r<=x.W+1);
const until=js=>p.waitForFunction(js,null,{timeout:6000}).catch(()=>{});
// 1. Tab bar
await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(800);
let r=await box('nav.bottomnav>button');ok('200% text: all five tabs (Brew, Recipes, Beans, Explore, Settings) are on screen',onScreen(r)&&r.r.length===5,r);
await p.screenshot({path:'qa-z200-tabs.png'});
// 2. Big Save buttons of the coffee, calendar and roastery forms
for(const [n,js,sel] of [['Edit coffee',"openBeanEditor(BEANS[0])",'#be-save'],['Add a coffee',"openBeanEditor(null)",'#be-save'],['Add a roastery',"openAddRoastery()",'#ra-save']]){
  await close();await p.waitForTimeout(300);await p.evaluate(js);await until(`document.querySelector('${sel}')&&document.querySelector('${sel}').checkVisibility()`);await p.waitForTimeout(800);
  r=await box(sel);ok('200% text, '+n+': its Save button fits the screen',onScreen(r),r);if(n==='Edit coffee'){await p.evaluate(()=>{const d=document.getElementById('vd');d.scrollTop=d.scrollHeight});await p.waitForTimeout(500);await p.screenshot({path:'qa-z200-save.png'})}}
// 3. Filter sheets: "Show N"
for(const [n,js] of [['Filter recipes',"goTab('recipes');openRFilter()"],['Filter coffees',"goTab('beans');openBeanFilter()"],['Filter brews',"goTab('log');openLogFilter()"]]){
  await close();await p.waitForTimeout(300);await p.evaluate(js);await until("document.querySelector('#rs-done')&&document.querySelector('#rs-done').checkVisibility()");await p.waitForTimeout(800);
  r=await box('#rs-done');ok('200% text, '+n+': the "Show …" button fits the screen',onScreen(r),r);if(n==='Filter recipes')await p.screenshot({path:'qa-z200-filter.png'})}
await close();await p.waitForTimeout(300);
// 4. Passport: share button and title
await p.evaluate(()=>{goTab('beans');BVIEW='passport';renderBeanViews()});await p.waitForTimeout(1000);await p.evaluate(()=>scrollBy(0,document.querySelector('#beans .pp-cover').getBoundingClientRect().top-120));await p.waitForTimeout(500);
r=await box('#beans .pp-share2');ok('200% text, passport: the share button is on screen (inside the passport, which clips it)',onScreen(r),r);await p.screenshot({path:'qa-z200-passport.png'});
// 5. Settings: Back up
await p.evaluate(()=>goTab('settings'));await p.waitForTimeout(900);await p.evaluate(()=>scrollBy(0,document.getElementById('st-export').getBoundingClientRect().top-200));await p.waitForTimeout(500);
r=await box('#st-export');ok('200% text, Settings: the "Back up" button is on screen',onScreen(r),r);await p.screenshot({path:'qa-z200-settings.png'});
// 6. Roasteries: names readable
await p.evaluate(()=>openRoasters());await until("document.querySelector('#vd .ro-row .ro-tx>b')");await p.waitForTimeout(900);
r=await p.evaluate(()=>[...document.querySelectorAll('#vd .ro-row .ro-tx>b')].map(e=>[e.textContent.trim(),e.clientWidth,e.scrollWidth]));
ok('200% text, Your roasteries: each roastery name shows more than its first letter (at least 40 px wide)',r.length&&r.every(x=>x[1]>=40),r);await p.screenshot({path:'qa-z200-roasteries.png'});
// 7. Coffee page: the cup/bag counters
await close();await p.waitForTimeout(300);await p.evaluate(()=>openBean(BEANS[0].id));await until("document.querySelector('#vd .bd-buys')");await p.waitForTimeout(1000);
await p.evaluate(()=>{const d=document.getElementById('vd');d.scrollTop+=document.querySelector('#vd .bd-buys').getBoundingClientRect().top-200});await p.waitForTimeout(500);
r=await p.evaluate(()=>[...document.querySelectorAll('#vd .bm3-l>small')].filter(e=>e.checkVisibility()).map(e=>{const q=e.getBoundingClientRect(),dock=e.closest('.bm3-r');const bt=[...dock.querySelectorAll('.bm3-s,.bm3-b')].filter(x=>x.checkVisibility()).map(x=>x.getBoundingClientRect());
  return [e.textContent.trim(),e.scrollWidth>e.clientWidth+1,bt.some(z=>z.left<q.right-2&&z.right>q.left+2&&z.top<q.bottom&&z.bottom>q.top)]}));
ok('200% text, coffee page: "A cup you didn’t log" / "Bought" labels are whole, not cut or covered by the − / + buttons',r.length&&r.every(x=>!x[1]&&!x[2]),r);await p.screenshot({path:'qa-z200-bean-dock.png'});
// 8. Origin page dock
await close();await p.waitForTimeout(300);await p.evaluate(()=>openOrigin(BEANS[0].origin));await until("document.querySelector('#vd .og-dock')");await p.waitForTimeout(1200);
r=await p.evaluate(()=>{const d=document.querySelector('#vd .og-dock');const tx=[...d.querySelectorAll('b,small,span')].filter(e=>e.checkVisibility()&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
  const pics=[...d.querySelectorAll('svg,img,.flg,[class*="flag"],[class*="ic"]')].filter(e=>e.checkVisibility()&&!tx.some(t=>t.contains(e)));
  return tx.map(t=>{const q=t.getBoundingClientRect();return [t.textContent.trim().slice(0,20),t.scrollWidth>t.clientWidth+1||pics.some(e=>{const z=e.getBoundingClientRect();return z.width>8&&z.left<q.right-3&&z.right>q.left+3&&z.top<q.bottom-3&&z.bottom>q.top+3&&!e.contains(t)})]})});
ok('200% text, origin page: the dock\'s labels are whole and nothing is drawn over them',r.length&&r.every(x=>!x[1]),r);await p.screenshot({path:'qa-z200-origin.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
