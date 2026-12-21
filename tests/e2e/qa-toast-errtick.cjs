// QA: every toast shows the "done" tick, errors included: Create a recipe's "Add how much coffee it takes", and
// "Couldn't take the photo", "That brew link looks broken", "Couldn't make the PDF"… (toast() at app.js:208 always uses lIc('ok')).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const b=await chromium.launch();const p=await(await b.newContext({viewport:{width:360,height:800}})).newPage();
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();
await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
const tick=()=>p.evaluate(()=>{const i=document.querySelector('#toast.show .t-ic');const n=document.createElement('i');n.innerHTML=lIc('ok');const sig=e=>[...e.querySelectorAll('path,polyline,circle,line')].map(x=>x.getAttribute('d')||x.getAttribute('points')||x.tagName).join('|');return i?{tick:sig(i)===sig(n)&&sig(n)!=='',text:document.getElementById('toast').textContent.trim()}:null});
// 1. Create a recipe, Save with Coffee empty.
await p.evaluate(()=>{showTab('recipes');openRecipeEditor(null,true)});await p.waitForTimeout(1500);
await p.fill('#re-name','Test');await p.fill('#re-dose','');await p.click('#re-save');await p.waitForTimeout(400);
const a=await tick();ok('Create a recipe, empty Coffee: the error toast has no "done" tick',a&&!a.tick,a);
await p.screenshot({path:'qa-toast-errtick.png'});
// 2. A failure message from elsewhere (the same toast() every error uses).
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());toast('Couldn’t make the PDF. Try again')});await p.waitForTimeout(300);
const c=await tick();ok('"Couldn’t make the PDF. Try again" has no "done" tick',c&&!c.tick,c);
// Control: a real success keeps its tick.
await p.waitForTimeout(2800);await p.evaluate(()=>toast('Added to your recipes'));await p.waitForTimeout(300);
const d=await tick();ok('control: "Added to your recipes" keeps its tick',d&&d.tick,d);
await b.close()})();
