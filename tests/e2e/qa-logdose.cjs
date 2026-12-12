// QA: type the water (250 g) for New Hybrid (2025) on the Switch: the dial-in brews 16.7 g, the timer says 16.7 g,
// but the brew logged from the timer says "17g : 250g" in its settings (and 17 g on its share card).
// Same rounding as #250 (gfmt rounds anything 10 or over), here in what is saved to the log.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{useBean(BEANS[1]);loadRecipe(RECIPES.findIndex(r=>r.name==='New Hybrid (2025)'));showTab('dial');document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(600);
const inp=p.locator('#i-water');await inp.scrollIntoViewIfNeeded();await inp.fill('250');await inp.press('Enter');await inp.blur();await p.waitForTimeout(500);
const d=await p.evaluate(()=>({dose:S.dose,water:dialPlan().water}));
ok('dial-in brews 16.7 g : 250 g',d.dose===16.7&&d.water===250,d);
await p.locator('[data-dtimer]').scrollIntoViewIfNeeded();await p.locator('[data-dtimer]').click();await p.waitForSelector('#tm-go',{state:'visible'});
const tm=await p.evaluate(()=>(document.querySelector('#timer .tm-mf b')||{}).textContent);
ok('timer shows 16.7 g of coffee',/^16\.7/.test(tm||''),tm);
await p.click('#tm-go');for(let i=0;i<40&&!(await p.evaluate(()=>TM.fin));i++){await p.evaluate(()=>document.getElementById('tm-skip').click());await p.waitForTimeout(120)}
await p.waitForTimeout(500);await p.click('#tm-next [data-qs="4"]');await p.waitForTimeout(200);await p.click('#tm-skip');await p.waitForTimeout(800);
const e=await p.evaluate(()=>{const e=LOG[0],m=logModel(e);return {settings:e.settings,dose:e.snap&&e.snap.dose,tile:(m.tiles||[]).find(t=>t[0]==='Coffee')}});
ok('snapshot keeps 16.7 g',e.dose===16.7,e.dose);
ok('log settings say 16.7g : 250g',/\b16\.7g : 250g/.test(e.settings),e.settings);
ok('share card Coffee tile says 16.7 g',!!e.tile&&/^16\.7/.test(e.tile[1]),e.tile);
await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p.waitForTimeout(900);
const c2=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',storageState:await c.storageState()});await c2.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p2=await c2.newPage();await p2.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p2.goto('http://localhost:8099/index.html');await p2.waitForFunction(()=>typeof editBrew==='function'&&typeof LOG!=='undefined'&&LOG.length);await p2.waitForTimeout(800);
await p2.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[0])});await p2.waitForTimeout(900);
const s=p2.locator('#l-ticket');await s.scrollIntoViewIfNeeded();await p2.waitForTimeout(300);await s.screenshot({path:'logdose.png'});
const tk=await p2.evaluate(()=>document.getElementById('lset').innerText.replace(/\s+/g,' '));const tail=tk.split('Batch brewer').pop();ok('log form shows 16.7 g of coffee',/16\.7\s*g\s*Coffee/.test(tail),tail);ok('log form shows the ratio brewed (1:15)',/1:15(?!\.)/.test(tail),tail);
await c2.close();
ok('no page errors',!errs.length,errs);await b.close()})();
