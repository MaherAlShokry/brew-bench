// Brew tab: "All N brews" (and the last-brew card) opens the Brew log. Back must bring you back to the Brew tab where
// you were, as "Log this brew" does; it stayed on the log, and the website's back left the app.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(b,w,dsf)=>{const c=await b.newContext({viewport:{width:w||360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:dsf||1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('fs').existsSync(__dirname+'/seed2.cjs')?'./seed2.cjs':'../tests/e2e/seed2.cjs'));await p.reload();await p.waitForTimeout(1500);p.errs=errs;return p};
(async()=>{const b=await chromium.launch();
for(const sel of ['#lb-all','#lb-open'])for(const how of ['bbBack','history']){const p=await open(b);
  const y0=await p.evaluate(s=>{document.querySelector(s).scrollIntoView({block:'center'});return scrollY},sel);await p.waitForTimeout(400);
  await p.evaluate(s=>document.querySelector(s).click(),sel);await p.waitForTimeout(1200);
  ok(sel+': opens the Brew log',await p.evaluate(()=>document.documentElement.dataset.tab==='beans'&&bvNow()==='log'));
  if(how==='bbBack')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(1500);
  const s=await p.evaluate(()=>({tab:document.documentElement.dataset.tab,y:Math.round(scrollY)})).catch(()=>({tab:'(left the app: '+p.url()+')'}));
  ok(sel+' then back ('+how+'): back on the Brew tab where you were',s.tab==='dial'&&Math.abs(s.y-y0)<60,{want:{tab:'dial',y:Math.round(y0)},got:s});
  await p.context().close()}
await b.close()})();
