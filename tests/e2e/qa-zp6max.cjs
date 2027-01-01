// QA: the ZP6 Special's grind at its maximum (90) reads "1.0.0", while every other setting reads number.click (89 is "8.9", 20 is "2.0").
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const c=await b.newContext();const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof gLabel==='function');
const l=await p.evaluate(()=>[89,90].map(v=>gLabel('zp6',v)));
ok('ZP6 at 89 reads 8.9',l[0]==='ZP6 Special 8.9',l[0]);
ok('ZP6 at its maximum (90) reads 9.0, in the same format as its other settings',l[1]==='ZP6 Special 9.0',l[1]);
ok('no page errors',!errs.length,errs);await b.close()})();
