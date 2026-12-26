// QA (#457 kind 1): What did you taste? (the flavour wheel sheet). Tap a family (e.g. Fruity), then tap the wheel's
// centre to step back out: the centre keeps a square browser focus ring (a black box with a white edge) after the finger
// tap. Rings should only show after a keyboard Tab. The petals have `.fwheel path:focus{outline:none}`
// (template.html:1086) but the centre is a `<g class="fw-mid" tabindex="0">` (wheel.js:86) that no rule covers, so
// Chrome draws its own ring on :focus.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});
  await p.evaluate(()=>openNotesPicker(null,{pre:[],done:()=>{}}));await p.waitForSelector('#vd[open] .fw-mid');await p.waitForTimeout(800);
  await p.locator('#vd .fw-mid').scrollIntoViewIfNeeded();
  await p.locator('#vd .fwheel [data-id]').locator('visible=true').first().tap();await p.waitForTimeout(500);
  await p.locator('#vd .fw-mid').tap();await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const a=document.activeElement,cs=getComputedStyle(a);return {el:a.getAttribute('class'),kbd:document.documentElement.classList.contains('kbd'),outline:cs.outlineStyle+' '+cs.outlineWidth+' '+cs.outlineColor}});
  ok(theme+': after a finger tap on the wheel centre, no focus ring is drawn on it',!(r.el||'').includes('fw-mid')||/^none/.test(r.outline),r);
  if(theme==='light'){const bx=await p.locator('#vd .fwheel').first().boundingBox();await p.screenshot({path:'qa-wheel-midring.png',clip:bx})}
  await p.keyboard.press('Tab');await p.keyboard.press('Shift+Tab');await p.waitForTimeout(200);
  ok(theme+': a keyboard still gets a ring somewhere',await p.evaluate(()=>document.documentElement.classList.contains('kbd')));
  ok(theme+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
