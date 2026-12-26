// QA (0a5d851 / 4f92e19 / 5650be6, pages drawn ahead): the full drawing-ahead (every page, view and sheet, ~40 of them and 5 sheets)
// is meant to run once per version; later openings draw only 9 (INK_FEW, app.js:2319). Whether this version was done is stored as
// bb-ink, but only inside inkHold (app.js:2349), which only the opening scene calls (template.html:12215). With reduced motion
// (the phone's setting, or Settings › Motion: reduced) there is no opening scene, so bb-ink is never stored, INK_NEW stays true
// (app.js:2315) and every launch redoes the whole first-opening job in the background, the "half a minute of background work each
// time" 4f92e19 removed, under the taps of exactly the people who asked for less going on.
// Expected: the second launch is a later opening (INK_NEW false) and draws about as much as with motion on.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const how of ['phone','app']){
  const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:how==='phone'?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  // The opening scene is asked for (test browsers skip it otherwise), as a real launch has it; reduced motion is what takes it away.
  await p.addInitScript(how=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-splash-test','1');
    if(how==='app')localStorage.setItem('bb-ui',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('bb-ui')||'{}'),{motion:'reduced'})))},how);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  const launch=async()=>{await p.evaluate(()=>sessionStorage.removeItem('bb-splashed'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&!document.documentElement.classList.contains('splashing'),null,{timeout:30000})};
  await launch();
  // First launch: let the drawing-ahead run its course (it stops growing).
  let n=-1;for(let i=0;i<40;i++){await p.waitForTimeout(1000);const m=await p.evaluate(()=>INKED.size);if(m===n&&m>0&&i>8)break;n=m}
  const first=await p.evaluate(()=>({motion:document.documentElement.getAttribute('data-motion'),splash:!!document.getElementById('splash'),bbInk:localStorage.getItem('bb-ink'),drawn:INKED.size}));
  await launch();for(let i=0;i<25;i++){await p.waitForTimeout(1000);if(await p.evaluate(()=>INKED.size>12))break}
  const second=await p.evaluate(()=>({INK_NEW,drawn:INKED.size,sheetsWarmed:SHEETS_WARM}));
  const tag='reduced motion ('+(how==='phone'?'phone setting':'Settings › Motion')+')';
  ok(tag+': after the first launch the version is noted as drawn (bb-ink stored)',!!first.bbInk,first);
  ok(tag+': the second launch is a later opening, not a first one (INK_NEW false)',second.INK_NEW===false,second);
  ok(tag+': the second launch draws no more than a later opening does (12 or fewer pages ahead)',second.drawn<=12,second);
  if(how==='phone')await p.screenshot({path:'qa-ink-reduced.png'});
  await c.close()}
ok('no page errors',!errs.length,errs);
await b.close()})();
