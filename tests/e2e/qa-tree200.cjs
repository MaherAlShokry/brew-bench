// QA (audit #501/#503, Family tree after c123b90): with text at 200%, (1) the family chip "Timor Hybrid descendants" above
// the tree is cut at its right edge ("descendan") at 320 and 360 px: the key is a two-column grid of minmax(0,1fr)
// (src/template.html:11437) and the chip (:11413) can't wrap a word that is wider than its column; (2) the names in the
// tree itself stay 13 px whatever the text size (src/template.html `#tree .n text{font:700 13px ...}`), so at 200% they are
// a third the size of the words around them.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360]){
const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-yicmoment','2026');localStorage.setItem('bb-tips','99')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
const size=()=>p.evaluate(()=>({tree:parseFloat(getComputedStyle(document.querySelector('#tree .n:not(.big) text')).fontSize),chip:parseFloat(getComputedStyle(document.querySelector('#treelegend .tleg')).fontSize)}));
await p.evaluate(()=>goTab('history'));await p.waitForSelector('#history .tgen');await p.waitForTimeout(1200);const s1=await size();
await p.addStyleTag({content:'html{font-size:200%!important}#toast{display:none!important}'});await p.waitForTimeout(1500);const s2=await size();
const cut=await p.evaluate(()=>[...document.querySelectorAll('#treelegend .tleg')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>({t:e.textContent,sw:e.scrollWidth,cw:e.clientWidth})));
ok(w+' px, 200% text: every family chip in the tree key shows its whole name',!cut.length,cut);
ok(w+' px, 200% text: names in the tree grow with the text like the key beside them',s2.tree>s1.tree*1.4,{at100:s1,at200:s2});
if(w===320){await p.evaluate(()=>{const e=document.querySelector('#treelegend');scrollTo({top:scrollY+e.getBoundingClientRect().top-80,behavior:'instant'})});await p.waitForTimeout(400);await p.screenshot({path:'qa-tree200.png'})}
ok(w+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
