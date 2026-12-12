// A 17.5 g dose shows as "18 g" on the dial-in's Coffee tile, while the brew timer says 17.5g.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 await p.evaluate(()=>{useBean(BEANS[1]);loadRecipe(RECIPES.findIndex(r=>/Ultimate V60/.test(r.name)));showTab('dial');document.querySelector('#dial .dstep[data-step="recipe"]').open=true;scrollTo(0,0)});await p.waitForTimeout(600);
 const inp=p.locator('#i-dose');await inp.scrollIntoViewIfNeeded();await inp.fill('17.5');await inp.press('Enter');await inp.blur();await p.waitForTimeout(500);
 const r=await p.evaluate(()=>({S:S.dose,tile:document.querySelector('#d-recipe .drs b').textContent,sum:$('ds-recipe').textContent}));
 ok('dose is 17.5 g',r.S===17.5,r.S);
 ok('Coffee tile shows the dose you set (17.5 g)',/^17\.5\s*g/.test(r.tile),r.tile);
 await p.locator('#d-recipe .dr-stats').scrollIntoViewIfNeeded();await p.screenshot({path:require('path').join(__dirname,'dosehalf.png')});
 await p.locator('[data-dtimer]').click();await p.waitForTimeout(800);
 const tm=await p.evaluate(()=>document.body.innerText.match(/(\d+(?:\.\d+)?)g\s*Coffee/));
 ok('timer and dial-in agree on the dose',tm&&tm[1]===r.tile.replace(/\s*g$/,''),{timer:tm&&tm[1],tile:r.tile});
 ok('no page errors',!errs.length,errs);await b.close()})();
