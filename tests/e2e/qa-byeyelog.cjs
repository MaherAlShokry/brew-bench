// QA: a recipe brewed "by eye" (no timed steps: the four Barista champion espresso recipes, Batch brew and Half batch,
// the moka pot, Turkish, qahwa and cold brew recipes) opens the timer with only "This one is by eye rather than the
// clock." and the step list: no play button, no tick and no Log, so the brew can't be logged from the timer. Timed
// recipes log from the timer: when the brew ends the tick (Next) becomes "Log this brew" (src/app.js:1935) and opens
// the log form (TM.log, src/app.js:1764). The by-eye branch of openTimerNow (src/app.js:1581) leaves all that out.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof openRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
// The timer from a recipe page's "Start timer", as a user opens it.
const openTimer=async name=>{await p.evaluate(()=>{const t=$('timer');if(t.open)t.close();showTab('recipes')});await p.waitForTimeout(400);
  await p.evaluate(n=>openRecipe(RECIPES.findIndex(r=>r.name===n)),name);await p.waitForTimeout(900);
  await p.evaluate(()=>document.querySelector('#vd-in [data-timer]').click());await p.waitForFunction(()=>$('timer').open);await p.waitForTimeout(700)};
const logCtl=()=>p.evaluate(()=>[...document.querySelectorAll('#tm-in button, #tm-in a')].filter(e=>e.checkVisibility()).map(e=>(e.getAttribute('aria-label')||'')+' '+e.textContent.trim()).filter(t=>/\b(log|save) this brew\b|\blog\b/i.test(t)));
// A timed recipe, for comparison: brew it to the end and the tick offers "Log this brew".
await openTimer('Tetsu Kasuya 4:6');await p.click('#tm-go');
for(let i=0;i<30&&!(await p.evaluate(()=>TM.fin));i++){await p.evaluate(()=>document.getElementById('tm-skip').click());await p.waitForTimeout(120)}await p.waitForTimeout(400);
const timed=await logCtl();ok('a timed recipe (Tetsu Kasuya 4:6) offers Save this brew in the timer once brewed',timed.length>0,timed);
for(const name of ['Pan Wei (Barista 2026)','Berg Wu (Barista 2016)','Batch brew','Moka pot, done right']){await openTimer(name);
  const st=await p.evaluate(()=>({total:TM.total,text:(document.querySelector('#tm-in .tm-sheet .tm-text')||{}).textContent||''}));
  ok(name+': opens the timer as a by-eye brew',st.total===0&&/by eye/.test(st.text),st);
  const l=await logCtl();ok(name+': the timer offers a way to log this brew',l.length>0,{buttons:await p.evaluate(()=>[...document.querySelectorAll('#tm-in button')].filter(e=>e.checkVisibility()).map(e=>e.getAttribute('aria-label')||e.textContent.trim()))});
  if(name==='Batch brew'){const s=await p.$('#tm-in .tm2');await s.screenshot({path:'byeyelog.png'})}}
ok('no page errors',!errs.length,errs);await b.close()})();
