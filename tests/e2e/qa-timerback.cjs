// A recipe's page, then Start timer: closing the timer with back must return to that recipe's page, where you were.
// It dropped you on the Recipes list (the page was closed under the timer), and on the website one back did nothing.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(b,w,dsf)=>{const c=await b.newContext({viewport:{width:w||360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:dsf||1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('fs').existsSync(__dirname+'/seed2.cjs')?'./seed2.cjs':'../tests/e2e/seed2.cjs'));await p.reload();await p.waitForTimeout(1500);p.errs=errs;return p};
const title=p=>p.evaluate(()=>{const d=openDialogs().map(x=>x.id);return d.includes('timer')?'(timer)':d.includes('vd')?((document.getElementById('vd-title')||{}).textContent||'?').trim():'(none)'}).catch(()=>'(left the app)');
(async()=>{const b=await chromium.launch();
for(const how of ['bbBack','history']){const p=await open(b);
  await p.locator('.bottomnav [data-bn=recipes]').click();await p.waitForTimeout(1000);
  await p.evaluate(()=>document.querySelector('#recipes .rr-open').click());await p.waitForTimeout(1200);
  await p.evaluate(()=>{document.getElementById('vd').scrollTop=150});await p.waitForTimeout(300);const t0=await title(p);
  await p.evaluate(()=>document.querySelector('#vd [data-timer]').click());await p.waitForTimeout(1200);
  ok(how+': the timer opens',await title(p)==='(timer)',await title(p));
  if(how==='bbBack')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(1300);
  ok(how+': back returns to the recipe page',await title(p)===t0,{want:t0,got:await title(p)});
  if(how==='bbBack')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(1200);
  ok(how+': back again closes it, on Recipes',await title(p)==='(none)'&&await p.evaluate(()=>document.documentElement.dataset.tab).catch(()=>'left')==='recipes');
  ok(how+': no errors',!p.errs.length,p.errs);await p.context().close()}
await b.close()})();
