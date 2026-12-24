// QA: 320 px phone, "A recipe for your coffee" (Make a recipe from a coffee page): the dock button's second line is cut
// with an ellipsis, "Hario V60 · saved to your rec…", so it never says where the recipe goes. Light and dark.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:320,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openMakeRecipe==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>openMakeRecipe(BEANS[0].id));await p.waitForFunction(()=>document.querySelector('#mk-save .mk-gt small'));await p.waitForTimeout(1500);
const r=await p.evaluate(()=>[...document.querySelectorAll('#mk-save .mk-gt>*')].map(e=>[e.textContent.trim(),e.clientWidth,e.scrollWidth]));
ok(theme+' 320px, Make a recipe: the Save button\'s lines are shown whole (no ellipsis)',r.length&&r.every(x=>x[2]<=x[1]+1),r);
await p.screenshot({path:'qa-make-dock320-'+theme+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
