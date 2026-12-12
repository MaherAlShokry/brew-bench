// Scan a bag > Type the label > Read this text: every "How to brew it" tip has its icon. A tip about none of roast,
// process, variety or freshness fell back to ICO.cup, which doesn't exist, so its icon circle was empty and the console
// logged "<path> attribute d: ... undefined".
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_FAILED/.test(m.text()))errs.push(m.text())});
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.evaluate(()=>{showTab('scan');newScan()});await p.waitForTimeout(800);await p.tap('#sx-type');await p.waitForTimeout(400);
await p.fill('#scan-text','ONYX COFFEE LAB\nEthiopia Guji Hambela\nNatural process\nHeirloom\n250g');await p.tap('#scan-text-go');await p.waitForTimeout(1500);
const tips=await p.evaluate(()=>[...document.querySelectorAll('#scan-out .bp-tips li')].map(li=>({t:li.textContent.trim().slice(0,40),d:(li.querySelector('.tp-ic path')||{getAttribute:()=>null}).getAttribute('d')})));
ok('brew tips shown',tips.length>0,tips.length);
const bad=tips.filter(x=>!x.d||!/^\s*[Mm]/.test(x.d));ok('every tip has a drawn icon',!bad.length,bad);
ok('no errors',!errs.length,errs);await b.close()})();
