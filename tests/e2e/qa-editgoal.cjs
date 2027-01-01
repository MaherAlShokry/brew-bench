// QA: brew Tetsu Kasuya 4:6 with the "Sweeter" target and log it: its settings line reads "Tetsu Kasuya 4:6 (sweeter),
// 20g : 300g, ...". Edit the brew and nudge the water (or coffee, temperature or grind) with the form's − / + and save:
// the line becomes "Tetsu Kasuya 4:6, 20g : 310g, ...". The "(sweeter)" is gone from the line (the brew card and log
// list read it), while the brew's snapshot still says goal "Sweeter". parseSettings drops the "(…)" after a recipe
// name (src/brewcard.js:729) and lsWrite writes back only the recipe's name (src/app.js:4283).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
for(const [goal,word] of [['sweet','sweeter'],['body','more body']]){
  await p.evaluate(g=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'));showTab('dial');S.goal=g;S.amt='mid';tune()},goal);await p.waitForTimeout(500);
  await p.evaluate(()=>$('tolog').click());await p.waitForTimeout(800);await p.click('#l-save');await p.waitForTimeout(700);
  const a=await p.evaluate(()=>({settings:LOG[0].settings,goal:LOG[0].snap&&LOG[0].snap.goal}));
  ok(word+': the logged brew\'s line names the target cup',a.settings.includes('('+word+')'),a);
  // A notes-only edit.
  await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p.waitForTimeout(800);await p.fill('#l-notes','Juicy');await p.click('#l-save');await p.waitForTimeout(700);
  const n=await p.evaluate(()=>LOG[0].settings);ok(word+': a notes-only edit keeps "('+word+')" in the line',n.includes('('+word+')'),n);
  // Water one step up (10 g from whatever the target logged: "more body" now logs less water, #301) with the form's stepper, then save.
  await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p.waitForTimeout(800);
  await p.locator('#lset [data-dial="water"]').click();const w0=await p.evaluate(()=>LS.water);await p.waitForTimeout(250);await p.locator('#lset [data-ls="water"][data-d="1"]').click();await p.waitForTimeout(250);
  const form=await p.evaluate(()=>$('l-settings').value);await p.click('#l-save');await p.waitForTimeout(700);
  const e=await p.evaluate(()=>({settings:LOG[0].settings,goal:LOG[0].snap&&LOG[0].snap.goal,water:LOG[0].snap&&LOG[0].snap.water}));
  ok(word+': the water edit was saved (one step up, '+(w0+10)+' g)',e.water===w0+10&&new RegExp(' '+(w0+10)+'g').test(e.settings),e);
  ok(word+': after the water edit the line still says "('+word+')", as the snapshot\'s goal does',e.settings.includes('('+word+')'),{line:e.settings,snapGoal:e.goal,formLine:form})}
ok('no page errors',!errs.length,errs);await b.close()})();
