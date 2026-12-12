// The taste troubleshooter tells you to "use water at 100°C" when you already brew at 100°C (and 85°C at 85°C).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 const cases=[[100,'sour'],[85,'bitter'],[100,'sour',45]];
 for(const [t,k,set] of cases){await p.evaluate(([t,set])=>{S.brewer='v60';S.grinder='zp6';S.setting=set||56;S.temp=t;S.rec=null;render();showTab('guide')},[t,set]);await p.waitForTimeout(300);
  await p.locator('[data-ts="'+k+'"]').click();await p.waitForTimeout(250);
  const txt=await p.evaluate(()=>$('ts-out').innerText.replace(/\s+/g,' '));
  ok(k+' at '+t+'°C (grind '+(set||56)+'): the water advice is a change, not the temperature you already use',!new RegExp('water (at|to) '+t+'°C').test(txt),txt)}
 await p.locator('#ts-out').scrollIntoViewIfNeeded();await p.screenshot({path:require('path').join(__dirname,'tstemp.png')});
 ok('no page errors',!errs.length,errs);await b.close()})();
