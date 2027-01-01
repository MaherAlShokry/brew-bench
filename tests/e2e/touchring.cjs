// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// A finger pick leaves no focus ring. Picking a recipe on the Brew page with a tap closed the picker sheet and handed
// focus back to the Recipe row, which drew the keyboard ring there (a dark band with a cream halo). Rings show only
// while a keyboard drives; a keyboard still gets the ring, inside the tile's rounded corners. Light and dark.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const mode of ['light','dark']){const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(m=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',m)},mode);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.evaluate(()=>{goTab('dial');S.brewer='sw';render();document.querySelector('#dial .dstep[data-step="recipe"]').open=true;$('i-rec').scrollIntoView({block:'center'})});await p.waitForTimeout(500);
  const ring=()=>p.evaluate(()=>{const a=document.activeElement,cs=getComputedStyle(a);return {id:a.id,fv:a.matches(':focus-visible'),col:cs.outlineColor,w:cs.outlineWidth,sh:cs.boxShadow,rad:cs.borderRadius}});
  const clear=v=>/rgba\(0, 0, 0, 0\)|transparent/.test(v.col)&&(v.sh==='none'||/rgba\(0, 0, 0, 0\)/.test(v.sh));
  await (await p.$('#dial .dstep[data-step="recipe"] .ftile:has(#i-rec)')).tap();await p.waitForSelector('#selsheet[open]');await p.waitForTimeout(400);
  await (await p.$('#selsheet[open] [role="option"]:not([aria-selected="true"]), #selsheet[open] [data-v]:not([aria-selected="true"])')).tap();
  await p.waitForFunction(()=>!$('selsheet').open);await p.waitForTimeout(400);
  const t=await ring();ok(mode+': after a finger pick the Recipe row has focus back but no ring',t.id==='i-rec'&&clear(t),t);
  await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');await p.waitForTimeout(200);
  const k=await ring();ok(mode+': a keyboard still draws the ring on the Recipe row, round like the tile',k.id==='i-rec'&&k.fv&&!clear(k)&&parseFloat(k.w)>=2&&parseFloat(k.rad)>=12,k);
  await (await p.$('#dial .dstep[data-step="recipe"] .ftile:has(#i-rec)')).tap();await p.waitForTimeout(300);await p.keyboard.press('Escape');await p.waitForTimeout(300);
  ok(mode+': a tap ends keyboard mode',await p.evaluate(()=>!document.documentElement.classList.contains('kbd')));
  ok(mode+': no page errors',errs.length===0,errs);await c.close()}
await b.close()})();
