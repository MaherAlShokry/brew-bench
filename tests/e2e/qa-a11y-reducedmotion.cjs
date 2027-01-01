// QA: reduced motion. With the phone's Reduce motion on, or Settings > Motion set to reduced, pages still slide in
// sideways (bb-tab, 300 ms) and every sheet still slides up from the bottom (bb-sheet, 300 ms). The reduced-motion
// overrides lose on specificity to the late !important motion rules: template.html:17938 (pages, with [data-nav]) and
// :17966 (sheets, with :not(.camdlg):not(.dlg-pre)) outrank :17970-17971 by one class each.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const mode of ['phone setting','app setting']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:mode==='phone setting'?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  if(mode==='app setting')await p.evaluate(()=>{const u=JSON.parse(localStorage.getItem('bb-ui')||'{}');u.motion='reduced';localStorage.setItem('bb-ui',JSON.stringify(u))});
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
  ok(mode+': the app knows motion is reduced',await p.evaluate(()=>RM()));
  // What moves (transform or translate) in the 700 ms after the action, polled.
  const moving=async act=>{await p.evaluate(a=>(0,eval)(a),act);const s=new Set();const t0=Date.now();while(Date.now()-t0<700){(await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getKeyframes().some(k=>'transform' in k||'translate' in k)).map(a=>(a.animationName||'?')+' on '+(a.effect.target.id||a.effect.target.tagName)))).forEach(x=>s.add(x));await p.waitForTimeout(40)}return [...s]};
  let m=await moving("goTab('recipes')");ok(mode+': switching to Recipes, the page doesn\'t slide',!m.length,m);
  m=await moving("goTab('settings')");ok(mode+': switching to Settings, the page doesn\'t slide',!m.length,m);
  m=await moving('openBean(BEANS[0].id)');ok(mode+': a coffee page doesn\'t slide up',!m.length,m);
  if(mode==='phone setting'){await p.evaluate(()=>document.getElementById('vd').close());await p.waitForTimeout(500);await p.evaluate(()=>openTimerNow(0));await p.waitForTimeout(60);await p.screenshot({path:'qa-a11y-rm-timer.png'})}
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500);
  m=await moving('openTimerNow(0)');ok(mode+': the timer doesn\'t slide up',!m.length,m);
  await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
