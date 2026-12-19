// QA: Gear's grinder match, "On every other grinder": the count and the words are read as one word ("34On every other
// grinder") because the count's <i> has no space after it (app.js:3480, via dxOpen).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:390,height:844}})).newPage();
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();
await p.waitForFunction(()=>typeof showTab==='function');await p.evaluate(()=>{showTab('gear');renderMatch()});
await p.waitForSelector('.gx-more summary',{state:'attached',timeout:15000});
// A role=button with no label is named from its text, so its text is what a screen reader says.
const snap=await p.evaluate(()=>{const e=document.querySelector('.gx-more summary');return e.getAttribute('aria-label')||e.textContent});
ok('"On every other grinder" is read with a space after its count (not "34On every…")',!/\d+On every/.test(snap)&&/On every other grinder/.test(snap),snap);
await b.close()})();
