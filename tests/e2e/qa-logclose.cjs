// QA (#502): Log a brew, closed with ×. closeLogForm (app.js:5061) hides the form (`f.hidden=true`) before it calls d.close(), so the
// sheet goes blank in one frame (only its "Log a brew" title and × left) and the empty paper slides away (rec: logbrew-x contact sheet,
// frame 1 at 61 ms). Closed with Back the form stays until the sheet has gone (the 'close' listener at app.js:5062 hides it then).
// Expected: the sheet slides away with its form on it, as with Back.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
for(const how of ['Back','×']){
  await p.evaluate(()=>{showTab('dial');openLogForm()});await p.waitForTimeout(1500);
  // Every frame while the sheet is still on screen: is the form on it?
  await p.evaluate(()=>{window.F=[];const d=$('lsheet'),f=$('l-form');const t=()=>{if(!d.open)return;F.push({hidden:f.hidden||!f.checkVisibility(),closing:d.classList.contains('closing')});requestAnimationFrame(t)};requestAnimationFrame(t)});
  if(how==='×'){await p.tap('#lsh-x');await p.waitForTimeout(16);await p.screenshot({path:'qa-logclose-x.png'})}else await p.evaluate(()=>history.back());
  await p.waitForFunction(()=>!$('lsheet').open,null,{timeout:3000}).catch(()=>{});
  const F=await p.evaluate(()=>F),blank=F.filter(f=>f.hidden).length;
  ok(how+': Log a brew closed',!(await p.evaluate(()=>$('lsheet').open)));
  ok(how+': the form stays on the sheet while it slides away (no empty sheet)',F.length>2&&!blank,{framesOnScreen:F.length,framesWithFormHidden:blank})}
ok('no errors',!errs.length,errs);await b.close()})();
