// QA: a number typed with a decimal comma is read wrong without a word. New recipe: Coffee "15,5" is saved as 155 g and
// Water temp "92,5" as 100 °C (925 clamped); the "Worth a look" check says nothing and Save recipe closes the sheet.
// The fields are type="number": Chromium drops the comma (and an Android keyboard that commits "15,5" leaves the field
// empty, which reads as 0). Typed both ways here: key by key, and committed in one go as a phone keyboard does.
// Same field type in Add a coffee's bag size ("12,5" becomes 125 g).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
for(const [how,put] of [['typed key by key',v=>p.keyboard.type(v)],['committed by the keyboard',v=>p.keyboard.insertText(v)]]){
  await p.evaluate(()=>{openRecipeEditor()});await p.waitForTimeout(1200);await p.fill('#re-name','Comma recipe '+how);
  for(const [id,v] of [['#re-dose','15,5'],['#re-temp','92,5']]){await p.click(id,{clickCount:3});await p.keyboard.press('Backspace');await put(v)}
  const warn=await p.evaluate(()=>{const c=$('re-check');return c.hidden?'':c.textContent});
  if(how==='typed key by key')await p.screenshot({path:'qa-comma-recipe.png'});
  await p.click('#re-save');await p.waitForTimeout(1000);
  const r=await p.evaluate(n=>{const x=load('bb-myrecipes',[]).find(r=>r.name===n);return x?{dose:x.dose,temp:x.temp,sheetOpen:$('vd').open}:{saved:false,sheetOpen:$('vd').open,toast:$('toast').textContent}},'Comma recipe '+how);
  ok('New recipe, "15,5" g '+how+': saved as 15.5 g, or refused with a word (not another amount)',r.dose===15.5||(r.saved===false&&r.sheetOpen),Object.assign({warn},r));
  ok('New recipe, "92,5" °C '+how+': saved as 92.5 °C, or refused with a word (not another temperature)',r.temp===92.5||(r.saved===false&&r.sheetOpen),r);
  await closeAll();await p.waitForTimeout(400)}
await p.evaluate(()=>{openBeanEditor()});await p.waitForTimeout(1200);await p.fill('#be-name','Comma bag');await p.click('#be-bag');await p.keyboard.type('12,5');
const bag=await p.inputValue('#be-bag');await p.screenshot({path:'qa-comma-bag.png'});
ok('Add a coffee, bag "12,5" g: the field doesn\'t turn it into another number',bag!=='125',bag);
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
