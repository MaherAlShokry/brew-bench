// QA: a brew left paused is lost on a reload (or when the phone closes the app in the background), while a running brew
// and one held on a "wait for you" step come back (#346). Pausing calls tmWidget() → tmKeep(), which keeps the brew only
// if it runs or is held (app.js tmKeep: `if(TM&&(TM.run||TM.hold!=null)&&...)... else localStorage.removeItem('bb-tmrun')`),
// so the pause itself throws the saved brew away. Reopened, the app shows no timer; the brew starts again from 0:00.
// (In the Android app the phone's own timer may bring it back; in the web app it is gone.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openTimerNow==='function');await p.waitForTimeout(1000);
const run=async(pause)=>{await p.evaluate(()=>{showTab('recipes');openTimerNow(0)});await p.waitForFunction(()=>$('timer').open&&!$('timer').classList.contains('dlg-pre'));await p.waitForTimeout(500);
  await p.click('#tm-go');await p.waitForFunction(()=>TM.run&&(performance.now()-TM.t0)/1000>=3.2,null,{timeout:15000});
  if(pause){await p.click('#tm-go');await p.waitForFunction(()=>!TM.run)}
  const before=await p.evaluate(()=>$('tm-big').textContent);
  await p.reload();await p.waitForFunction(()=>typeof openTimerNow==='function');await p.waitForFunction(()=>$('timer').open,null,{timeout:5000}).catch(()=>{});await p.waitForTimeout(800);
  const after=await p.evaluate(()=>({open:$('timer').open,big:$('timer').open?$('tm-big').textContent:null,lbl:$('timer').open?$('tm-go').getAttribute('aria-label'):null}));
  return {before,after}};
const r1=await run(false);ok('control: a running brew comes back after a reload',r1.after.open&&r1.after.big>=r1.before,r1);
await p.evaluate(()=>{$('timer').close();localStorage.removeItem('bb-tmrun')});await p.waitForTimeout(800);
const r2=await run(true);await p.screenshot({path:'timer-paused-reload.png'});
ok('a paused brew comes back after a reload, paused at the same time',r2.after.open&&r2.after.big===r2.before&&r2.after.lbl==='Resume',r2);
ok('no page errors',!errs.length,errs);await b.close()})();
