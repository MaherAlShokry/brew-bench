// QA: with Karimukui AA picked on the Brew tab, brew New Hybrid from its recipe page ("Start timer"; the timer shows
// the ZP6 setting). Saved with a rating on the finish card, the brew names Karimukui AA and keeps the grind. Tapping
// the tick with nothing picked opens the full "Log this brew" form instead, and that form has no coffee ("Pick a
// coffee") and a settings line without the grind; the saved brew has no coffee, no grind and no snapshot, so it is in
// no coffee's stack and Brew again can't repeat it. TM.log (src/app.js:1766) fills only the recipe, dose, water and
// temperature for a timer opened from a recipe page.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{useBean(BEANS[1]);showTab('dial')});await p.waitForTimeout(500);
const start=async()=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('recipes');openRecipe(RECIPES.findIndex(r=>r.name==='New Hybrid (2025)'))});await p.waitForTimeout(900);
  await p.evaluate(()=>document.querySelector('#vd [data-timer]').click());await p.waitForSelector('#tm-go',{state:'visible'});
  const meta=await p.evaluate(()=>document.querySelector('#timer .tm-meta').innerText.replace(/\s+/g,' '));
  await p.click('#tm-go');await p.waitForTimeout(1500);for(let i=0;i<40&&!(await p.evaluate(()=>TM.fin));i++){await p.evaluate(()=>document.getElementById('tm-skip').click());await p.waitForTimeout(100)}await p.waitForTimeout(400);return meta};
const entry=()=>p.evaluate(()=>{const e=LOG[0],b=logBean(e);return{coffee:e.coffee,bean:b&&b.name,settings:e.settings,g:e.snap&&e.snap.g,c:e.snap&&e.snap.c,again:!!againPlan(e)}});
// Control: rated on the finish card.
let meta=await start();ok('the timer shows the ZP6 setting',/ZP6/.test(meta),meta);
await p.click('#tm-next [data-qs="4"]');await p.click('#tm-skip');await p.waitForTimeout(900);
const q=await entry();ok('rated on the card: the brew is Karimukui AA, with the ZP6 grind',q.bean==='Karimukui AA'&&q.g==='zp6',q);
// The full form: the tick with nothing picked.
meta=await start();await p.click('#tm-skip');await p.waitForTimeout(1300);
const f=await p.evaluate(()=>({open:$('lsheet').open,coffee:$('l-coffee').value,bean:$('l-bean').innerText.replace(/\s+/g,' '),settings:$('l-settings').value}));
ok('the full form opened',f.open,f);
ok('the form shows the coffee you brewed (Karimukui AA)',/Karimukui AA/.test(f.coffee+' '+f.bean),f);
ok('the form’s settings include the grind the timer showed (ZP6)',/ZP6/.test(f.settings),f.settings);
await p.click('#l-stars [data-s="4"]');await p.click('#l-save');await p.waitForTimeout(800);
const e=await entry();
ok('the saved brew belongs to Karimukui AA',e.bean==='Karimukui AA',e);
ok('the saved brew keeps the grind',e.g==='zp6'&&e.c!=null||/ZP6/.test(e.settings),e);
ok('Brew again can repeat it, as it can the brew rated on the card',e.again&&q.again,{full:e.again,quick:q.again});
ok('no page errors',!errs.length,errs);await b.close()})();
