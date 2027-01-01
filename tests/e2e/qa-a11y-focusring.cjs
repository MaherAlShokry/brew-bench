// QA: keyboard focus. Tabbing onto these controls changes nothing on screen (a screenshot of the control with focus is
// pixel-identical to one without), so a keyboard user can't see where they are:
// - Brew page Region / Process / Variety tiles: the select's ring is drawn but cut off by the tile (.ftile overflow:hidden,
//   template.html:4312-4314);
// - Beans, Drinking now cards: the tab stop is a 1 px visually-hidden "Open <coffee>" button (.vh, beans.js:1566,
//   template.html:2712) and the card shows nothing;
// - Brew log rows (Beans > Brew log), the flavour wheel petals (Explore > Flavour wheel), the Add a coffee sheet's
//   Process, Variety, Roasted and Tried tiles, the profile editor's "A few words", brewer and origin fields.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:400,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// Tab (real key presses) until the selector has focus; then compare the screen around it (and its card) with and without focus.
const check=async(name,setup,sel,shot)=>{await p.evaluate(f=>(0,eval)(f),setup);await p.waitForTimeout(1200);await p.evaluate(()=>document.activeElement&&document.activeElement.blur());
  let hit=false;for(let i=0;i<120&&!hit;i++){await p.keyboard.press('Tab');hit=await p.evaluate(s=>document.activeElement.matches(s),sel)}
  if(!hit){ok(name+': reachable with Tab',false);await close();await p.waitForTimeout(500);return}
  const box=await p.evaluate(()=>{const a=document.activeElement,t=a.closest('.bnc,.ftile')||a;t.scrollIntoView({block:'center'});const r=t.getBoundingClientRect();return {x:Math.max(0,r.x-8),y:Math.max(0,r.y-8),width:Math.min(400,r.right+8)-Math.max(0,r.x-8),height:Math.min(260,Math.min(800,r.bottom+8)-Math.max(0,r.y-8))}});
  await p.waitForTimeout(150);const on=await p.screenshot({clip:box});if(shot)await p.screenshot({path:shot,clip:box});
  await p.evaluate(()=>{window.__f=document.activeElement;__f.blur()});await p.waitForTimeout(150);const off=await p.screenshot({clip:box});await p.evaluate(()=>__f.focus());
  ok(name+': focus is visible',!on.equals(off),'focused and unfocused screenshots are identical');await close();await p.waitForTimeout(500)};
await check('Brew page, Region tile','goTab("dial")','#i-region','qa-a11y-focus-region.png');
await check('Brew page, Process tile','goTab("dial")','#i-process');
await check('Beans, Drinking now card','goTab("beans")','#beans .bnc .vh','qa-a11y-focus-drinking.png');
await check('Brew log row','goTab("log")','#log .lg-row','qa-a11y-focus-logrow.png');
await check('Flavour wheel petal','goTab("wheel")','#wheel .tn-pet');
await check('Add a coffee, Process','openBeanEditor(null)','#be-process');
await check('Add a coffee, Roasted date','openBeanEditor(null)','dialog[open] .datew');
await check('Profile editor, A few words','openProfileEditor()','#pf-brief');
await check('Profile editor, brewer','openProfileEditor()','#pf-brewer');
ok('no errors',!errs.length,errs);await b.close()})();
