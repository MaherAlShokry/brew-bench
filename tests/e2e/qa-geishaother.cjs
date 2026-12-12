// A Geisha from a region without its own profile (Kenya, Guatemala...) is named "Other origins" in the coffee summary and the shared brew.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 await p.evaluate(()=>{showTab('dial');S.bean=null;render();document.querySelector('#dial .dstep[data-step="coffee"]').open=true});await p.waitForTimeout(300);
 await p.selectOption('#i-variety','geisha');await p.waitForTimeout(200);
 await p.selectOption('#i-region','kenya');await p.waitForTimeout(300);
 await p.evaluate(()=>{loadRecipe(RECIPES.findIndex(r=>/Ultimate V60/.test(r.name)));scrollTo(0,0)});await p.waitForTimeout(500);
 const r=await p.evaluate(()=>({v:S.variety,sum:$('ds-coffee').textContent}));
 ok('regional profile applied',r.v==='geisha:other',r.v);
 ok('Your coffee summary names the variety (Geisha), not "Other origins"',/Geisha|Gesha/.test(r.sum)&&!/Other origins/.test(r.sum),r.sum);
 await p.locator('#ab-share').click();await p.waitForTimeout(1200);
 const sh=await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();return d?d.innerText.replace(/\s+/g,' ').slice(0,120):''});
 ok('the Share sheet names the variety, not "Other origins (Bolivia, Peru, ...)"',sh&&!/Other origins/.test(sh),sh);
 await p.screenshot({path:require('path').join(__dirname,'geishaother.png')});
 ok('no page errors',!errs.length,errs);await b.close()})();
