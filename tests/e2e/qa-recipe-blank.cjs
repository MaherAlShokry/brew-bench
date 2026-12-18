// QA: Create a recipe. Clearing the coffee and water boxes and saving keeps the recipe with 1 g of coffee and 5 g of
// water: sanRec (app.js:458) turns the empty boxes (+'' = 0) into the lowest allowed values, num(0,15,1,200) → 1 and
// num(0,250,5,3000) → 5, without a word. The "Worth a look" check (recipeIssues, app.js:2991) says nothing either,
// because its ratio check only runs when both are above 0. The new recipe then shows "1 g" and "5 g".
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>{showTab('recipes');openRecipeEditor()});await p.waitForTimeout(1200);
await p.fill('#re-name','My morning V60');await p.fill('#re-dose','');await p.fill('#re-water','');await p.waitForTimeout(600);
const warn=await p.evaluate(()=>!$('re-check').hidden&&$('re-check').innerText.trim());
await p.evaluate(()=>$('re-save').click());await p.waitForTimeout(1200);
const saved=await p.evaluate(()=>{const r=CREC.find(x=>x.name==='My morning V60');return r?{dose:r.dose,water:r.water}:null});
const kept=!!saved,stillOpen=await p.evaluate(()=>$('vd').open&&!!$('re-save'));
ok('empty coffee and water: the recipe isn\'t saved as 1 g of coffee and 5 g of water',!(saved&&saved.dose===1&&saved.water===5),saved);
ok('empty coffee and water: the editor says what\'s missing (a toast or the "Worth a look" note) instead of saving',stillOpen||!!warn,{warn,stillOpen,kept});
if(saved){await p.evaluate(()=>openRecipe(RECIPES.findIndex(r=>r.name==='My morning V60')));await p.waitForTimeout(1200)}
await p.screenshot({path:'qa-recipe-blank.png'});
ok('no page errors',!errs.length,errs);
await b.close()})();
