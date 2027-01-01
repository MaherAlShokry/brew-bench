// QA: keyboard. On the Scan page, after the "Type the label" button, Tab lands on a 1x1 px
// <summary>Type the label</summary> at the screen edge (the <details id="scan-textbox"> in template.html, a duplicate of
// the visible Type button), so focus disappears for one stop.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:400,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>goTab('scan'));await p.waitForTimeout(1000);
const bad=[];for(let i=0;i<30;i++){await p.keyboard.press('Tab');const r=await p.evaluate(()=>{const a=document.activeElement;if(!a.closest('#scan'))return null;const r=a.getBoundingClientRect(),s=getComputedStyle(a);
  const seen=r.width>=4&&r.height>=4&&s.display!=='none'&&!a.closest('[hidden]');return seen?null:(a.tagName+(a.id?'#'+a.id:'')+' "'+(a.getAttribute('aria-label')||a.textContent).trim().slice(0,24)+'" '+Math.round(r.width)+'x'+Math.round(r.height))});
  if(r){bad.push(r);if(bad.length===1)await p.screenshot({path:'qa-a11y-hiddenstop.png'})}}
ok('Scan page: every Tab stop is something you can see',!bad.length,bad);
ok('no errors',!errs.length,errs);await b.close()})();
