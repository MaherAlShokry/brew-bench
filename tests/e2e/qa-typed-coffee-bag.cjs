// QA: Log a brew by typing the coffee's name ("Or type its name") instead of picking it. The log treats the brew as that
// coffee (logBean, app.js:4756, matches it by name: its roastery, flag and photo show on the row, and it counts in the
// coffee's "Brewed" total, beanLogStats), but the bag never goes down: gramsLeft (beans.js:182) only counts brews
// found by id (beanBrews, beans.js:174), and the form saves a beanId only for a coffee picked from the gallery
// (app.js:5269). The coffee page still says the full 250 g are left, "full · not opened yet".
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// The seed's coffees were added 100 days ago; El Injerto is on the shelf, a full 250 g bag.
await p.evaluate(()=>{const t=Date.now()-100*864e5;BEANS.forEach(b=>b.ts=t);beanById('inj1x2345').shelf=true;saveBeans()});
const left=()=>p.evaluate(()=>gramsLeft(beanById('inj1x2345')));
const g0=await left();
await p.evaluate(()=>{showTab('log');$('l-new').click()});await p.waitForTimeout(1000);
await p.fill('#l-coffee','El Injerto');
await p.click('#lset .tk-st [data-d="1"]');await p.waitForTimeout(300);
const line=await p.evaluate(()=>$('l-settings').value);
await p.click('#l-save');await p.waitForTimeout(1200);
const row=await p.evaluate(()=>{const l=LOG[0],b=logBean(l);return{coffee:l.coffee,linked:b&&b.id,meta:(document.querySelector('#l-track .lg-e .lg-m')||{}).textContent}});
ok('the brew is logged with 15 g of coffee ("'+line+'")',/^15g/.test(line),line);
ok('(the log shows it as the gallery coffee El Injerto: its roastery and origin on the row)',row.linked==='inj1x2345'&&/Kayan/.test(row.meta||''),row);
const g1=await left();
ok('the 15 g come off El Injerto\'s bag ('+g0+' g → '+(g0-15)+' g)',g1===g0-15,{before:g0,after:g1});
await p.evaluate(()=>openBean('inj1x2345'));await p.waitForTimeout(1500);
const page=await p.evaluate(()=>{const e=document.querySelector('#vd .bd-bagt');if(e)e.scrollIntoView({block:'center'});return e?e.innerText.replace(/\s+/g,' '):''});
await p.waitForTimeout(500);await p.screenshot({path:'qa-typed-coffee-bag.png'});
ok('the coffee page doesn\'t call the bag "full · not opened yet" after a brew of it',!/not opened yet/.test(page),page);
ok('no page errors',!errs.length,errs);
await b.close()})();
