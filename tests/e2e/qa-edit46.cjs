// QA: log a Tetsu Kasuya 4:6 brew from the dial-in (20 g : 300 g), then edit it and raise the water with the form's +
// (300 → 310 g) and save. The brew's numbers follow (310 g, 1:15.5), but its saved pours still end "(to 300g)", 10 g
// short of the water it now says. Other recipes' pours are rescaled on an edit; snapEdited skips any recipe of kind
// '46' (src/brewcard.js:659: rr.kind!=='46'), and nothing rebuilds the 4:6 pours with steps46 instead.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
const last=st=>{const m=[...(st||[]).join(' ').matchAll(/to (\d+(?:\.\d+)?)\s*g/g)].map(x=>+x[1]);return m.length?Math.max(...m):null};
for(const name of ['Tetsu Kasuya 4:6','The Ultimate V60']){
  const i=await p.evaluate(n=>RECIPES.findIndex(r=>r.name===n),name);if(i<0){ok(name+': recipe exists',false);continue}
  await p.evaluate(i=>{useBean(BEANS[0]);loadRecipe(i);showTab('dial');S.goal='balance';tune()},i);await p.waitForTimeout(500);
  await p.evaluate(()=>$('tolog').click());await p.waitForTimeout(800);await p.click('#l-save');await p.waitForTimeout(700);
  const a=await p.evaluate(()=>({water:LOG[0].snap.water,steps:LOG[0].snap.steps}));
  ok(name+': the logged pours end at the water brewed ('+a.water+' g)',last(a.steps)===a.water,{last:last(a.steps),steps:a.steps});
  await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p.waitForTimeout(800);
  await p.locator('#lset [data-dial="water"]').click();await p.waitForTimeout(250);await p.locator('#lset [data-ls="water"][data-d="1"]').click();await p.waitForTimeout(250);
  await p.click('#l-save');await p.waitForTimeout(700);
  const e=await p.evaluate(()=>({water:LOG[0].snap.water,settings:LOG[0].settings,steps:LOG[0].snap.steps}));
  ok(name+': the edit raised the water ('+a.water+' → '+e.water+' g)',e.water===a.water+10,e.settings);
  ok(name+': after the edit the pours end at the new water ('+e.water+' g)',last(e.steps)===e.water,{last:last(e.steps),steps:e.steps})}
ok('no page errors',!errs.length,errs);await b.close()})();
