// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// The steps chart ends in the Finish step's flag (the goal), not a done tick, in the recipe sheet and the recipe
// editor, light and dark (#450).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const mode of ['light','dark']){const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(m=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',m)},mode);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  const end=()=>p.evaluate(()=>{const e=document.querySelector('dialog[open] .pline .pl-ck');return e?e.getAttribute('d'):null});
  // A flag: a pole (a vertical line) and the flag; the old tick was one short "l3 3 6-6.5" stroke.
  const flag=d=>!!d&&/V[\d.]+M/.test(d)&&!/l3 3 6-6\.5/.test(d);
  await p.evaluate(()=>openRecipe(0));await p.waitForTimeout(900);const a=await end();
  ok(mode+': recipe sheet chart ends in the flag',flag(a),a);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300);
  await p.evaluate(()=>openRecipeEditor(0));await p.waitForTimeout(900);const z=await end();
  ok(mode+': recipe editor chart ends in the flag',flag(z),z);
  ok(mode+': no errors',!errs.length,errs);await c.close()}
await b.close()})();
