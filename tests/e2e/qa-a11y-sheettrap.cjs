// QA: keyboard. Sheets open in the top layer as popovers (openTop, src/app.js:2513) instead of modal dialogs, so the
// page under them is never made inert. With a keyboard, Tab walks out of an open sheet into the app bar and the page
// behind it (which can't be seen and whose buttons still work with Enter), instead of staying in the sheet.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:400,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
const where=()=>p.evaluate(()=>{const a=document.activeElement,d=[...document.querySelectorAll('dialog[open]')].pop();if(!a||a===document.body)return 'nothing';return d&&d.contains(a)?'sheet':'page: '+(a.getAttribute('aria-label')||a.textContent).trim().slice(0,30)});
// A coffee opened from the Beans page with the keyboard (Tab to its row, Enter).
await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(1000);
for(let i=0;i<90;i++){await p.keyboard.press('Tab');if(await p.evaluate(()=>document.activeElement.matches('#beans .crow.bcl')))break}
await p.keyboard.press('Enter');await p.waitForTimeout(1200);
ok('Enter on a coffee opens its page with focus inside it',await where()==='sheet',await where());
// (Focus may pass through the browser itself, 'nothing'; what counts is landing on the page behind.)
const left=async()=>{for(let i=0;i<60;i++){await p.keyboard.press('Tab');const w=await where();if(w.startsWith('page'))return {tab:i+1,to:w}}return null};
let r=await left();if(r){await p.evaluate(()=>document.activeElement.style.setProperty('outline','3px solid red','important'));await p.screenshot({path:'qa-a11y-sheettrap.png'})}ok('coffee page: Tab stays inside the sheet',!r,r);
await p.keyboard.press('Escape');await p.waitForTimeout(600);
// The same for other sheets, opened from code.
for(const [n,f] of [['recipe','openRecipe(0)'],['timer','openTimerNow(0)'],['share sheet','openShareNow(beanDoc(BEANS[0]))'],['brew log filter','openLogFilter()']]){
  await p.evaluate(f=>(0,eval)(f),f);await p.waitForTimeout(1200);await p.evaluate(()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();const f=d.querySelector('button');f&&f.focus()});
  r=await left();ok(n+': Tab stays inside the sheet',!r,r);await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});await p.waitForTimeout(600)}
ok('no errors',!errs.length,errs);await b.close()})();
