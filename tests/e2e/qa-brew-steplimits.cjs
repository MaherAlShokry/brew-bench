// QA (#501, Brew page): at their limits the Tune it dials' − and + and the recipe's cup − and + turn disabled, but the
// Coffee and Water − and + under "Recipe and cup" stay lit: at 120 g coffee (or 3 g) they still look tappable and still
// tick under the finger, yet nothing changes. A dead Water − / + also leaves a stale fixed-water amount behind.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.__t=[];Object.defineProperty(navigator,'vibrate',{configurable:true,value:x=>{__t.push(x);return true}})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{showTab('dial');useBean(BEANS.filter(x=>x.shelf)[0]);S.rec=techList(S.brewer)[0][1];tune();document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(1200);
const show=async s=>{await p.locator(s).first().evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(400)};
// The dials, for comparison: at the top of their range + is disabled.
await p.evaluate(()=>{const i=$('i-temp');i.value=i.max;i.dispatchEvent(new Event('input',{bubbles:true}))});await p.waitForTimeout(500);
ok('Tune it: Water at 100° has its + disabled (as every dial does at its limit)',await p.evaluate(()=>document.querySelector('#dknobs [data-k="temp"] [data-kstep="1"]').disabled));
for(const [what,dose,sel,word] of [['Coffee at 120 g','120','#d-dplus','+'],['Water at 1800 g (coffee at 120 g)','120','#d-wplus','+'],['Coffee at 3 g','3','#d-dminus','−'],['Water at 45 g (coffee at 3 g)','3','#d-wminus','−']]){
  await p.evaluate(d=>{S.dose=+d;S.wfix=null;render()},dose);await p.waitForTimeout(500);await show(sel);
  const before=await p.evaluate(()=>[S.dose,dialWater(),$('i-dose').value,$('i-water').value].join('/'));await p.evaluate(()=>{__t.length=0});
  const dis=await p.evaluate(s=>document.querySelector(s).disabled||document.querySelector(s).getAttribute('aria-disabled')==='true',sel);
  if(!dis)await p.locator(sel).tap();await p.waitForTimeout(500);
  const after=await p.evaluate(()=>[S.dose,dialWater(),$('i-dose').value,$('i-water').value].join('/')),t=await p.evaluate(()=>__t.length),wfix=await p.evaluate(()=>S.wfix);
  ok(what+': its '+word+' is disabled, since it can go no further',dis,{disabled:dis,before,after,ticks:t});
  ok(what+': a tap on '+word+' gives no tick when nothing changes',dis||t===0||after!==before,{before,after,ticks:t});
  if(what.startsWith('Water'))ok(what+': the dead tap leaves no fixed water amount behind',wfix==null||false,{wfix});
}
await p.evaluate(()=>{S.dose=120;S.wfix=null;render()});await show('.dose-row');await p.locator('.dose-row').screenshot({path:'qa-brew-steplimits.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
