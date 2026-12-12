// QA: finish a brew in the timer and tap the tick without rating on the card: the full "Log this brew" form opens.
// The saved brew has no brew time ("Brewed in …" is missing from its card), from the Brew tab and from a recipe page,
// while the same brew saved with a rating on the finish card (quickLog) keeps it (e.secs, src/app.js:1726). Neither
// "Log this brew" path hands TM.el to the form: TM.log (src/app.js:1766) opens it through $('tolog') or with the
// recipe line only, and the Save handler (src/app.js:4956) has no secs.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
// Run the timer to its end with Next, then tap the tick with nothing picked: the full form opens.
const brew=async()=>{await p.waitForSelector('#tm-go',{state:'visible'});await p.click('#tm-go');await p.waitForTimeout(2200);
  for(let i=0;i<40&&!(await p.evaluate(()=>TM.fin));i++){await p.evaluate(()=>document.getElementById('tm-skip').click());await p.waitForTimeout(100)}
  await p.waitForTimeout(400);const el=await p.evaluate(()=>Math.round(TM.el)),shown=await p.evaluate(()=>$('tm-big').textContent);
  await p.click('#tm-skip');await p.waitForTimeout(1200);return{el,shown}};
const save=async()=>{await p.waitForSelector('#l-save',{state:'visible'});await p.click('#l-stars [data-s="4"]');await p.click('#l-save');await p.waitForTimeout(800);
  return p.evaluate(()=>{const e=LOG[0],m=logModel(e);return{secs:e.secs,pills:(m.pills||[]).map(x=>x[0])}})};
// 1. From the Brew tab.
await p.evaluate(()=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'));showTab('dial')});await p.waitForTimeout(600);
await p.locator('[data-dtimer]').scrollIntoViewIfNeeded();await p.locator('[data-dtimer]').click();
let t=await brew();ok('Brew tab: the tick opened the full log form',await p.evaluate(()=>$('lsheet').open&&!$('timer').open));
let e=await save();
ok('Brew tab: the saved brew keeps its time ('+t.shown+')',e.secs===t.el,{secs:e.secs,timer:t});
ok('Brew tab: its card says "Brewed in '+t.shown+'"',e.pills.includes('Brewed in '+t.shown),e.pills);
// 2. From a recipe's page ("Start timer").
await p.evaluate(()=>{showTab('recipes');openRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'))});await p.waitForTimeout(900);
await p.evaluate(()=>{const b=document.querySelector('#vd [data-timer]');b.click()});
t=await brew();ok('recipe page: the tick opened the full log form',await p.evaluate(()=>$('lsheet').open&&!$('timer').open));
e=await save();
ok('recipe page: the saved brew keeps its time ('+t.shown+')',e.secs===t.el,{secs:e.secs,timer:t});
ok('no page errors',!errs.length,errs);await b.close()})();
