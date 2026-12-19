// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// The drawdown ends 30 s before the recipe's "finished" step and you tap Next: the brew ends there, at your time (not the
// recipe's), the card says 0:30 early, the drawdown answer "30 s early" is already picked, and Next time grinds finer.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
// A V60 recipe whose last step is "finished" at the recipe's total, brewed from the Brew page with the ZP6.
const a=await p.evaluate(async()=>{goTab('dial');S.brewer='v60';S.grinder='zp6';const i=RECIPES.findIndex(r=>r.b==='v60'&&r.kind!=='46'&&stepKind(r.steps[r.steps.length-1])==='end');
  loadRecipe(i);render();await new Promise(z=>setTimeout(z,300));dialTimer();await new Promise(z=>setTimeout(z,800));
  return{name:RECIPES[i].name,total:TM.total,last:TM.ev[TM.ev.length-1].s,set:TM.p.set.zp6}});
ok('timer open on a recipe ending in a finish step',a.total>60&&/finish/i.test(a.last),a);
await p.click('#tm-go');await p.waitForTimeout(300);
// The brew has run to 30 s before the recipe's end (the clock moved on, as if the minutes had passed).
await p.evaluate(()=>{TM.t0=performance.now()-(TM.total-30)*1000});await p.waitForTimeout(400);
// Let the timer tick onto the last step, then reset the clock and press Skip in one step, so a busy machine can't add seconds between them.
await p.evaluate(()=>{TM.t0=performance.now()-(TM.total-30)*1000;$('tm-skip').click()});await p.waitForTimeout(900);
const r=await p.evaluate(()=>({fin:TM.fin,el:TM.el,big:$('tm-big').textContent,chip:(document.querySelector('.tm-onl')||{}).textContent||'',
  dd:TM.dd,picked:[...document.querySelectorAll('.tm-dseg [aria-pressed="true"]')].map(x=>x.dataset.dd),why:(document.querySelector('.tm-why')||{}).textContent||'',next:TM.tasteRec&&TM.tasteRec.set}));
ok('the brew is finished',r.fin,r);
ok('it ends at your time, about 30 s before the recipe’s',Math.abs(r.el-(a.total-30))<3,{el:r.el,total:a.total,big:r.big});
ok('the card says 0:30 early',/0:30 early/.test(r.chip),r.chip);
ok('the drawdown answer "30 s early" is picked',r.dd===-30&&r.picked.join()==='-30',r);
ok('next time grinds finer',r.next!=null&&r.next<a.set,{was:a.set,next:r.next,why:r.why});
ok('no page errors',!errs.length,errs);await b.close()})();
