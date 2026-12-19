// QA: bag weight and typed coffee names, what the #344 fix (5269204) leaves out. The fix links a typed name to its
// gallery coffee only when a NEW brew is saved (app.js:5357, e.beanId=logBean(e).id). The log row, its photo and
// roastery, and the coffee's Brewed count all find the coffee by name (logBean, app.js:4842) for every brew, but the
// bag (gramsLeft, beans.js:182) still counts only brews with an id, so:
// 1) brews typed before the fix (already on the phone) still don't come off the bag;
// 2) editing a brew and typing the gallery coffee's name into it doesn't take it off the bag either (the edit path,
//    app.js:5350, keeps o.beanId).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// A brew of El Injerto typed by name before the fix: 15 g, no id.
await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('bb-log'));L.unshift({id:'typedold1',ts:Date.now()-3600e3,date:new Date().toISOString(),coffee:'El Injerto',settings:'15g : 240g, 1:16',stars:4,notes:''});localStorage.setItem('bb-log',JSON.stringify(L))});
await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&typeof parseSettings==='function',null,{timeout:15000});await p.waitForTimeout(1200);
await p.evaluate(()=>{const t=Date.now()-100*864e5;BEANS.forEach(b=>b.ts=t);beanById('inj1x2345').shelf=true;saveBeans()});
const left=id=>p.evaluate(id=>gramsLeft(beanById(id)),id);
const r1=await p.evaluate(()=>{const l=LOG.find(x=>x.id==='typedold1'),b=logBean(l);return{linked:b&&b.id,dose:brewDose(l)}});
ok('(the old typed brew shows as El Injerto in the log, 15 g)',r1.linked==='inj1x2345'&&r1.dose===15,r1);
const g1=await left('inj1x2345');
ok('a brew of El Injerto typed by name before the fix comes off its bag (250 g → 235 g)',g1===235,{left:g1});
await p.evaluate(()=>openBean('inj1x2345'));await p.waitForTimeout(1500);
await p.evaluate(()=>{const e=document.querySelector('#vd .bd-bagt');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(400);await p.screenshot({path:'qa-typed-coffee-bag-edit.png'});
await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close()});await p.waitForTimeout(800);
// A brew typed as something else, then edited to Karimukui AA by typing its name.
const k0=await left('kar1x2345');
await p.evaluate(()=>{showTab('log');$('l-new').click()});await p.waitForTimeout(1000);
await p.fill('#l-coffee','Something else');await p.click('#lset .tk-st [data-d="1"]');await p.waitForTimeout(300);await p.click('#l-save');await p.waitForTimeout(1200);
await p.evaluate(()=>editBrew(LOG[0]));await p.waitForTimeout(1000);
await p.fill('#l-coffee','Karimukui AA');await p.click('#l-save');await p.waitForTimeout(1200);
const r2=await p.evaluate(()=>{const l=LOG[0],b=logBean(l);return{coffee:l.coffee,linked:b&&b.id,beanId:l.beanId||null}});
ok('(the edited brew now shows as Karimukui AA in the log)',r2.linked==='kar1x2345',r2);
const k1=await left('kar1x2345');
ok('editing a brew to Karimukui AA by name takes its 15 g off that bag ('+k0+' g → '+(k0-15)+' g)',k1===k0-15,{before:k0,after:k1,entry:r2});
ok('no page errors',!errs.length,errs);
await b.close()})();
