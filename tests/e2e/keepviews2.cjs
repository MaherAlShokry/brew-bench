// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
const picks=await p.evaluate(()=>{const bf=BFILTERS.map(x=>x[0]).find(f=>f!=='all'&&BEANS.some(b=>bfKeep(b,f)));BF=[bf];renderCoffees();
  return {bf}});
await p.waitForTimeout(500);
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>({BF,filterBtn:document.getElementById('bg-lt-f')&&document.getElementById('bg-lt-f').getAttribute('aria-pressed')}));
ok('gallery filter kept',JSON.stringify(r.BF)===JSON.stringify([picks.bf]),r);ok('gallery filter button shows it is on',r.filterBtn==='true',r.filterBtn);
ok('no errors',!errs.length,errs);await b.close()})();
