// QA: brew a recipe that has a steep and no bloom (Clever steep) from the Brew tab's timer and log it with the tick.
// The dial-in shows Steep (no Bloom), but the log entry's settings say "bloom 35s" (the bloom slider's last value), its share card says "Bloom 35 s",
// and the steep time you brewed with is saved nowhere (the snapshot has no steep, unlike a brew logged from a recipe page).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [360]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
  await p.evaluate(()=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='Clever steep'));showTab('dial');document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(600);
  // Set the steep to 2:30 on the dial-in's slider.
  await p.evaluate(()=>{const e=document.getElementById('i-steep');e.value=150;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});await p.waitForTimeout(500);
  const dial=await p.evaluate(()=>({bloomShown:!document.getElementById('i-bloom').closest('.field').hidden,steepShown:!document.getElementById('i-steep').closest('.field').hidden,steep:document.getElementById('v-steep').textContent,steps:dialPlan().steps}));
  ok('dial-in: Clever steep shows Steep, not Bloom',dial.steepShown&&!dial.bloomShown,dial);
  ok('dial-in: steep set to 2:30',dial.steep==='2:30',dial.steep);
  await p.locator('[data-dtimer]').scrollIntoViewIfNeeded();await p.locator('[data-dtimer]').click();await p.waitForSelector('#tm-go',{state:'visible'});
  await p.click('#tm-go');for(let i=0;i<30&&!(await p.evaluate(()=>TM.fin));i++){await p.evaluate(()=>document.getElementById('tm-skip').click());await p.waitForTimeout(120)}
  await p.waitForTimeout(500);await p.click('#tm-next [data-qs="4"]');await p.waitForTimeout(200);await p.click('#tm-skip');await p.waitForTimeout(800);
  const e=await p.evaluate(()=>{const e=LOG[0],m=logModel(e);return {settings:e.settings,rec:e.snap&&e.snap.rec,bl:e.snap&&e.snap.bl,st:e.snap&&e.snap.st,cardLine:m.grind&&m.grind.line}});
  ok('the brew was logged from the timer',e.rec==='Clever steep',e);
  ok('log settings don’t claim a bloom the recipe and dial-in don’t have',!/bloom/i.test(e.settings),e.settings);
  ok('log settings name the steep you brewed with (2:30)',/steep[^,]*2:30|2:30[^,]*steep|150\s?s/i.test(e.settings),e.settings);
  ok('the brew’s snapshot keeps the steep (150 s)',e.st===150,{st:e.st,bl:e.bl});
  ok('share card doesn’t show a bloom time for a recipe with no bloom',!/Bloom\s+\d/.test(e.cardLine||''),e.cardLine);
  // Screenshot: the log entry's settings line as the log form shows it.
  await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p.waitForTimeout(900);
  const c2=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',storageState:await c.storageState()});await c2.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  const p2=await c2.newPage();await p2.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p2.goto('http://localhost:8099/index.html');await p2.waitForFunction(()=>typeof editBrew==='function'&&typeof LOG!=='undefined'&&LOG.length);await p2.waitForTimeout(800);
  await p2.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p2.waitForTimeout(900);
  // The log form for this brew: its ticket ends with "bloom 35s".
  const s=p2.locator('#l-ticket');await s.scrollIntoViewIfNeeded();await p2.waitForTimeout(300);await s.screenshot({path:'logsteep.png'});
    
await c2.close();
  ok('no page errors',!errs.length,errs);await c.close()}
await b.close()})();
