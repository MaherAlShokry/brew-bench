// QA: a coffee roasted 95 days ago: its coffee page says "Day 95", but pick it on the Brew tab and "Days since roast"
// says "60 days", and the plan and the predicted cup are worked out for a 60-day-old coffee. The dial-in clamps the age
// to 3-60 (beanSync, src/app.js:920) because the slider stops at 60 (src/template.html:12484, max="60"); the clamped
// value is shown as if it were the real age and saved with the logged brew.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
// Guji Hambela, roasted 95 days ago.
await p.evaluate(()=>{const d=new Date(Date.parse(todayISO()+'T12:00')-95*864e5).toISOString().slice(0,10);const b=beanById('guj1x2345');b.roastDate=d;delete b.frz;saveBeans()});
await p.reload();await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForTimeout(1200);
const page=await p.evaluate(()=>({day:(document.querySelector('#vd-in .fr2-day')||{}).textContent,fresh:fresh(beanById('guj1x2345')).d}));
ok('the coffee page says day 95',/95/.test(page.day||'')&&page.fresh===95,page);
// The coffee page's "Brew it" takes it to the Brew tab.
await p.evaluate(()=>document.getElementById('bd-brew').click());await p.waitForTimeout(1500);
const dial=await p.evaluate(()=>({tab:document.querySelector('.pgon')&&document.querySelector('.pgon').id,coffee:S.bean&&S.bean.name,label:$('v-age').textContent,slider:$('i-age').value,max:$('i-age').max,age:S.age}));
ok('Brew tab: "Days since roast" doesn\'t claim 60 days: it says 95 (or plainly "60+")',/^95\b|60\+|over 60|more than 60/i.test(dial.label),dial);
// Logged from here, the brew records how old the coffee was.
await p.evaluate(()=>$('tolog').click());await p.waitForTimeout(800);await p.click('#l-save');await p.waitForTimeout(700);
const snap=await p.evaluate(()=>({age:LOG[0].snap&&LOG[0].snap.age,coffee:LOG[0].coffee}));
ok('the logged brew records the coffee as 95 days off roast',snap.age===95,snap);
ok('no page errors',!errs.length,errs);await b.close()})();
