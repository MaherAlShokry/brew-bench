// QA: a question asked over a sheet (coffee page → "What's left in the bag?"), answered or cancelled with its own button,
// leaves a dead history step. Closing it goes back one step (history.go(-1)), and the popstate handler then pushes a new
// {dlg:1} step because the coffee page is still open (app.js popstate, `if(open.length)history.pushState(...)` under
// BACKING), although the coffee page already has its own. So Back then closes the coffee page but one {dlg:1} step stays
// with no sheet open: the next Back does nothing. Same for any sheet closed by its own button over another sheet.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1500);
const st=()=>p.evaluate(()=>({len:history.length,state:history.state,open:openDialogs().filter(d=>!d.classList.contains('closing')).map(d=>d.id)}));
const until=(f,a)=>p.waitForFunction(f,a,{timeout:5000}).catch(()=>{});
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);const base=await st();
for(const [how,btn] of [['cancelled','#ask-no'],['answered','#ask-ok']]){
  await p.evaluate(()=>openBean(BEANS[0].id));await until(()=>$('vd').open&&!$('vd').classList.contains('dlg-pre'));await p.waitForTimeout(500);
  await p.evaluate(()=>$('bd-left').click());await until(()=>$('selsheet').open&&$('#ask-ok'.slice(1)));await p.waitForTimeout(600);
  if(how==='answered')await p.evaluate(()=>{$('ask-v').value='120'});
  await p.click(btn);await until(()=>!$('selsheet').open);await p.waitForTimeout(800);
  await p.goBack();await until(()=>!$('vd').open);await p.waitForTimeout(900);
  const s=await st();await p.screenshot({path:'back-nested-'+how+'.png'});ok(how+' the question: one Back closes the coffee page and leaves no sheet step behind',!s.open.length&&!(s.state&&s.state.dlg),s);
  // The next Back, on the plain Beans page, should leave it or do something; with the dead step it changes nothing.
  // Make sure we're back on the plain Beans step for the next round.
  for(let i=0;i<3&&(await p.evaluate(()=>history.state&&history.state.dlg));i++){await p.goBack();await p.waitForTimeout(500)}}
// The phone's Back button (bbBack, as the APK calls it): Explore → Varieties → coffee page → question cancelled. Back
// closes the coffee page; the next Back should return to Explore, but lands on the dead step and stays on Varieties.
await p.evaluate(()=>showTab('explore'));await p.waitForTimeout(600);await p.evaluate(()=>showTab('variety'));await p.waitForTimeout(900);
await p.evaluate(()=>openBean(BEANS[0].id));await until(()=>$('vd').open&&!$('vd').classList.contains('dlg-pre'));await p.waitForTimeout(500);
await p.evaluate(()=>$('bd-left').click());await until(()=>$('selsheet').open);await p.waitForTimeout(600);await p.click('#ask-no');await until(()=>!$('selsheet').open);await p.waitForTimeout(800);
await p.evaluate(()=>bbBack());await until(()=>!$('vd').open);await p.waitForTimeout(900);
await p.evaluate(()=>bbBack());await p.waitForTimeout(1000);
const t=await p.evaluate(()=>curTab());ok('phone Back: the second Back after the coffee page goes back to Explore, not a dead press',t==='explore',t);
ok('no page errors',!errs.length,errs);await b.close()})();
