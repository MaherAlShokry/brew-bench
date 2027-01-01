// QA: storage full, then saved again: the bag is charged twice (side effect of the #376 fix in 5269204). A brew logged
// straight after the timer is linked to the cup the timer already took off the bag (e.cup = LAST_CUP, app.js:5354),
// and LAST_CUP is cleared right there, before the save. When the save fails for lack of room, the fix puts back the
// snapshot, seconds and taste (app.js:5361) but not LAST_CUP. Saved again once there's room, the brew is no longer that
// cup: its 15 g come off the bag a second time (gramsLeft, beans.js:182: the logged brew and the timer's cup both count).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&typeof parseSettings==='function',null,{timeout:15000});await p.waitForTimeout(1200);
await p.evaluate(()=>{const t=Date.now()-100*864e5;BEANS.forEach(b=>b.ts=t);beanById('inj1x2345').shelf=true;saveBeans()});
const left=()=>p.evaluate(()=>gramsLeft(beanById('inj1x2345')));const g0=await left();
// The timer brewed 15 g of El Injerto and took them off the bag, as it does (takeCup, LAST_CUP: app.js:1841).
await p.evaluate(()=>{const gb=beanById('inj1x2345'),id=takeCup(gb,15);LAST_CUP={ts:Date.now(),bean:gb.id,id}});
const g1=await left();ok('(the timer took 15 g off the bag: '+g0+' → '+(g0-15)+')',g1===g0-15,{g0,g1});
// Log this brew, with El Injerto picked and 15 g.
await p.evaluate(()=>{showTab('log');$('l-new').click()});await p.waitForTimeout(1000);
await p.evaluate(()=>{LBEAN='inj1x2345';renderLBean()});await p.click('#lset .tk-st [data-d="1"]');await p.waitForTimeout(300);
await p.fill('#l-notes','Lovely cup');
// Storage full: Save doesn't save (and says so).
await p.evaluate(()=>{let s='x'.repeat(1<<20),n=0;while(s.length>4){try{localStorage.setItem('zfill'+n,s);n++}catch(e){s=s.slice(0,s.length>>1)}}});
await p.click('#l-save');await p.waitForTimeout(1000);
const n1=await p.evaluate(()=>LOG.filter(l=>l.notes==='Lovely cup').length);ok('(storage full: the brew isn\'t saved)',n1===0,n1);
// Room again: Save once more.
await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('zfill'))localStorage.removeItem(k)});
await p.click('#l-save');await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const l=LOG.find(l=>l.notes==='Lovely cup');return l&&{cup:l.cup||null,dose:brewDose(l)}});
ok('(saved the second time, 15 g)',r&&r.dose===15,r);
const g2=await left();
ok('the 15 g come off the bag once ('+g0+' → '+(g0-15)+' g), not twice',g2===g0-15,{before:g0,after:g2,entry:r});
await p.evaluate(()=>openBean('inj1x2345'));await p.waitForTimeout(1500);await p.evaluate(()=>{const e=document.querySelector('#vd .rps-grid');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(400);
await p.screenshot({path:'qa-storage-full-cup.png'});
ok('no page errors',!errs.length,errs);
await b.close()})();
