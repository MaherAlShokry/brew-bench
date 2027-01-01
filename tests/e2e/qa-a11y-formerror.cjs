// QA: form errors. Saving Create a recipe with no name (src/app.js:3047), or Add a coffee with nothing filled in
// (src/beans.js:2622), only flashes a toast and moves focus to the field. The field is never marked (no aria-invalid,
// no aria-describedby to an error message, no visible error next to it), and the toast is gone after a few seconds, so
// the error isn't tied to its field. No field anywhere in the app uses aria-invalid.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openRecipeEditor==='function');await p.waitForTimeout(1200);
const tied=id=>p.evaluate(id=>{const n=document.getElementById(id),d=(n.getAttribute('aria-describedby')||'').split(' ').map(x=>document.getElementById(x)).filter(Boolean).map(x=>x.textContent.trim()).join(' ');
  return {invalid:n.getAttribute('aria-invalid'),describedBy:d,toast:document.getElementById('toast').textContent}},id);
await p.evaluate(()=>openRecipeEditor());await p.waitForTimeout(1200);
await p.evaluate(()=>{const n=document.getElementById('re-name');n.value='';n.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('re-save').click()});await p.waitForTimeout(400);
await p.screenshot({path:'qa-a11y-formerror.png'});
let r=await tied('re-name');ok('Create a recipe, no name: the name field is marked invalid and points to the message',r.invalid==='true'&&/name/i.test(r.describedBy),r);
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(600);
await p.evaluate(()=>openBeanEditor(null));await p.waitForTimeout(1200);
await p.evaluate(()=>{document.getElementById('toast').textContent='';document.getElementById('be-save').click()});await p.waitForTimeout(400);
r=await tied('be-name');ok('Add a coffee, nothing filled in: the name field is marked invalid and points to the message',r.invalid==='true'&&r.describedBy.length>0,r);
ok('no errors',!errs.length,errs);await b.close()})();
