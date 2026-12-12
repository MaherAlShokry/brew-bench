// Guide > What does it taste like? > Muddy tells you to use a paper-filter brewer while you brew on a V60 (a paper-filter brewer).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 await p.evaluate(()=>{S.brewer='v60';S.rec=null;render();showTab('guide');scrollTo(0,0)});await p.waitForTimeout(600);
 const out=[];for(const g of ['zp6','kultra']){await p.evaluate(g=>{S.grinder=g;S.setting=roundG(g,baseX(g,'v60'));render()},g);await p.locator('[data-ts="muddy"]').click();await p.waitForTimeout(250);
  out.push([g,await p.evaluate(()=>$('ts-out').innerText.replace(/\s+/g,' '))])}
 for(const [g,t] of out)ok('Muddy advice on a V60 + '+g+' does not tell you to switch to a paper-filter brewer',!/paper-filter brewer/.test(t),t);
 await p.locator('#ts-out').scrollIntoViewIfNeeded();await p.screenshot({path:require('path').join(__dirname,'muddypaper.png')});
 ok('no page errors',!errs.length,errs);await b.close()})();
