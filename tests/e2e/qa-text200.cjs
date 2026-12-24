// QA: with the phone's large text applied to the text alone (root font size 200%, layout width unchanged: a 360 px phone),
// text that grows breaks out of its box: the recipe cards cut "18 → 300 g" at the card edge, the passport's share button
// sits past the passport's clipped right edge (invisible), process cards' taste tags spill out of their card over the next one, and the
// coffee page's "Light roast assumed" chip runs off the right edge, and the origin page's
// dock cuts "See it on the map" and draws the Africa disc over it.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{font-size:32px!important}';document.head.appendChild(s)})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
// scroll the page or sheet (not the element's own clipped box) so the element sits mid-screen
const centre=s=>p.evaluate(s=>{const e=document.querySelector(s);if(!e)return;const d=e.closest('dialog');const y=e.getBoundingClientRect().top-innerHeight/2;if(d)d.scrollTop+=y;else scrollBy(0,y)},s).then(()=>p.waitForTimeout(500));
// 1. Recipe cards: the dose → water line inside the play button
await p.evaluate(()=>goTab('recipes'));await p.waitForTimeout(1000);await centre('.rr-play');
let r=await p.evaluate(()=>[...document.querySelectorAll('#recipes .rr-play .rc-gt small>span')].filter(e=>e.checkVisibility()&&e.getBoundingClientRect().top<innerHeight).slice(0,4).map(e=>{const q=e.getBoundingClientRect(),bt=e.closest('.rr-play').getBoundingClientRect();return [e.textContent.trim(),Math.round(q.right),Math.round(bt.right)]}));
ok('200% text, Recipes: each card\'s "20 → 300 g" fits inside its button',r.length&&r.every(x=>x[1]<=x[2]),r);await p.screenshot({path:'qa-t200-recipes.png'});
// 2. Passport share button
await p.evaluate(()=>{goTab('beans');BVIEW='passport';renderBeanViews()});await p.waitForTimeout(1000);await p.evaluate(()=>scrollBy(0,document.querySelector('#beans .pp-cover').getBoundingClientRect().top-120));await p.waitForTimeout(400);
r=await p.evaluate(()=>{const e=document.querySelector('#beans .pp-share2').getBoundingClientRect();return [Math.round(e.left),Math.round(e.right),document.documentElement.clientWidth]});
ok('200% text, passport: the share button is on screen',r[0]>=0&&r[1]<=r[2],r);await p.screenshot({path:'qa-t200-passport.png'});
// 3. Process cards: tags stay inside their card
await p.evaluate(()=>goTab('process'));await p.waitForTimeout(1200);
// (Each row is brought on screen first, as you would scroll to it: a row off screen skips drawing at a stand-in height, so
// what's inside it isn't laid out the way it shows.)
r=await p.evaluate(async()=>{const out=[];for(const row of document.querySelectorAll('#process .prow')){row.scrollIntoView({block:'center'});await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  for(const c of row.querySelectorAll('.pcard')){if(!c.checkVisibility())continue;const k=c.getBoundingClientRect();for(const t of c.querySelectorAll('.p2-tags .npill')){const q=t.getBoundingClientRect();if(q.right>k.right+1||q.left<k.left-1||q.bottom>k.bottom+1)out.push(c.id+': '+t.textContent.trim())}}}return out});
ok('200% text, Processes: every card\'s taste tags stay inside the card',!r.length,r.slice(0,8));await centre('#pc-nitro');await p.screenshot({path:'qa-t200-process.png'});
// 4. Coffee page freshness chips
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForFunction(()=>document.querySelector('#vd .fr2-chips'));await p.waitForTimeout(1200);await centre('#vd .fr2-chips');
r=await p.evaluate(()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('#vd .fr2-chips .fr2-chip')].filter(e=>e.checkVisibility()).map(e=>{const q=e.getBoundingClientRect();return [e.textContent.trim(),Math.round(q.left),Math.round(q.right),W]})});
ok('200% text, coffee page: the freshness chips ("Opened …", "Light roast assumed") are on screen',r.length&&r.every(x=>x[1]>=0&&x[2]<=x[3]),r);await p.screenshot({path:'qa-t200-bean.png'});
// 5. Origin page dock: "See it on the map" is cut and the Africa disc sits on top of it
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300);await p.evaluate(()=>openOrigin(BEANS[0].origin));await p.waitForFunction(()=>document.querySelector('#vd .og-dock'));await p.waitForTimeout(1200);
await p.evaluate(()=>{const d=document.getElementById('vd');d.scrollTop=d.scrollHeight});await p.waitForTimeout(600);
r=await p.evaluate(()=>{const d=document.querySelector('#vd .og-dock');const tx=[...d.querySelectorAll('b,small,span')].filter(e=>e.checkVisibility()&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));
  const pics=[...d.querySelectorAll('svg,img,.flg,[class*="flag"],[class*="ic"]')].filter(e=>e.checkVisibility()&&!tx.some(t=>t.contains(e)));
  return tx.map(t=>{const q=t.getBoundingClientRect();return [t.textContent.trim().slice(0,20),t.scrollWidth>t.clientWidth+1||pics.some(e=>{const z=e.getBoundingClientRect();return z.width>8&&z.left<q.right-3&&z.right>q.left+3&&z.top<q.bottom-3&&z.bottom>q.top+3&&!e.contains(t)})]})});
ok('200% text, origin page: the dock\'s labels are whole and nothing is drawn over them',r.length&&r.every(x=>!x[1]),r);await p.screenshot({path:'qa-t200-origin.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
