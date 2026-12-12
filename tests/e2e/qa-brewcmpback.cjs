// Brew log: open a brew, Compare, pick a second brew. Back from "Two brews" must return to the "Compare with…" list
// (as comparing two recipes does), then back again closes the sheet. It closed everything at once.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(b,w,dsf)=>{const c=await b.newContext({viewport:{width:w||360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:dsf||1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('fs').existsSync(__dirname+'/seed2.cjs')?'./seed2.cjs':'../tests/e2e/seed2.cjs'));await p.reload();await p.waitForTimeout(1500);p.errs=errs;return p};
const title=p=>p.evaluate(()=>{if(!openDialogs().length)return '(closed)';const v=document.getElementById('vd');return ((v.querySelector('.bch-hero h2,.bch-t,h2')||{}).textContent||'?').trim()});
(async()=>{const b=await chromium.launch();
for(const how of ['bbBack','history']){const p=await open(b);
  await p.evaluate(()=>goTab('log'));await p.waitForTimeout(1000);
  await p.locator('#log .lg-row').nth(1).click();await p.waitForTimeout(800);
  await p.locator('#log .le-chip',{hasText:'Compare'}).first().click();await p.waitForTimeout(1000);
  const pick=await p.evaluate(()=>document.getElementById('vd').innerText.includes('Compare with'));ok(how+': the picker opens',pick);
  await p.evaluate(()=>document.querySelectorAll('#vd [data-bcp]')[2].click());await p.waitForTimeout(1200);
  ok(how+': two brews side by side',await p.evaluate(()=>document.getElementById('vd').innerText.includes('Two brews')));
  if(how==='bbBack')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(1200);
  const s=await p.evaluate(()=>({open:openDialogs().length>0,picker:openDialogs().length>0&&document.getElementById('vd').innerText.includes('Compare with')})).catch(()=>({left:1}));
  ok(how+': back returns to the "Compare with…" list',s.open&&s.picker,s);
  if(how==='bbBack')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(1200);
  ok(how+': back again closes it, still in the Brew log',await p.evaluate(()=>!openDialogs().length&&bvNow()==='log').catch(()=>false));
  ok(how+': no errors',!p.errs.length,p.errs);await p.context().close()}
await b.close()})();
