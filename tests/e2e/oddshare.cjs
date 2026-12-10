// Odd data from a shared log, a backup or a link (a coffee name that isn't text, a brewer or process named after
// something every JavaScript object has, like __proto__) is set aside: the Log, Recipes, the shelves and the dial-in
// still draw.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');
await p.evaluate(()=>{localStorage.setItem('bb-log',JSON.stringify([{id:'a1',ts:Date.now(),coffee:5,notes:{},stars:'x'},{id:'a2',ts:Date.now()-1,coffee:'Fine',brewer:'__proto__',snap:{b:'__proto__'}},{id:'a3',ts:'nope',coffee:'Kenya',snap:'x'}]));
  localStorage.setItem('bb-myrecipes',JSON.stringify([{id:'r1',name:'Odd',b:'__proto__'},{id:'r2',name:'Odd 2',b:'toString'}]))});
await p.reload();await p.waitForFunction(()=>typeof goTab==='function');
await p.evaluate(()=>goTab('log'));await p.waitForTimeout(600);
ok('the log draws every brew',await p.evaluate(()=>document.querySelectorAll('#tab-log .logentry, .logentry').length>=3),await p.evaluate(()=>document.querySelectorAll('.logentry').length));
await p.evaluate(()=>goTab('recipes'));await p.waitForTimeout(400);
ok('recipes with a brewer that isn’t one are set aside',await p.evaluate(()=>!CREC.some(r=>r.id==='r1'||r.id==='r2')));
ok('a shelf with an odd process draws',await p.evaluate(()=>{CABS={x:{by:'Sam',ts:1,beans:[{n:'Odd',p:'__proto__',o:'constructor'}]}};return /Odd/.test(cabinetHTML())}));
await p.goto('http://localhost:8099/index.html#plan='+encodeURIComponent(JSON.stringify({p:'__proto__'})));await p.waitForTimeout(800);
ok('a link with an odd process leaves the dial-in working',await p.evaluate(()=>S.process!=='__proto__'));
ok('no errors',!errs.length,errs);await b.close()})();
