// QA (#457 kind 7): pages drawn inside a sheet that have no back button, only ×, and × closes the sheet under them too.
// Edit a coffee (its Cancel ×) and Edit the calendar return to the coffee / calendar, and a roastery opened from the
// Roasteries list has a back chip; but these close everything:
//  - Your profile › Edit profile (pencil) › × closes Your profile too.
//  - Your profile › All trophies › × closes Your profile too.
//  - A coffee › its roastery chip (e.g. Archers) › × closes the coffee too (no back chip, unlike from Roasteries).
//  - A coffee › New recipe (A recipe for your coffee) › × closes the coffee too.
// Android back (history.back) does return one step from each; only the on-screen route is missing.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const CH=[['Your profile','openMe()','#pf-edit','Edit your profile'],['Your profile','openMe()','.mx-mall','Trophies'],['Guji Hambela','openBean(BEANS[0].id)','#bd-ro','Archers'],['Guji Hambela','openBean(BEANS[0].id)','#bd-mkrec','A recipe for your coffee'],
  ['Guji Hambela (control: Edit coffee)','openBean(BEANS[0].id)','#bd-edit','Edit Guji Hambela']];
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.addStyleTag({content:'#toast{display:none!important}'});
const title=()=>p.evaluate(()=>{const d=document.getElementById('vd');return d&&d.open&&!d.classList.contains('closing')?(document.getElementById('vd-title')||{}).textContent.trim():'(no sheet)'});
let shot=0;
for(const [first,open,sel,sub] of CH){await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(500);await p.evaluate(open);await p.waitForSelector('#vd[open]');await p.waitForTimeout(900);const t0=await title();
  const L=p.locator('#vd '+sel).locator('visible=true').first();await L.scrollIntoViewIfNeeded();await L.tap();await p.waitForTimeout(1000);const t1=await title();
  const back=await p.locator('#vd .vd-back, #vd [aria-label^="Back"]').locator('visible=true').count();
  if(!shot++&&!back)await p.screenshot({path:'qa-subpage-back.png',clip:{x:0,y:0,width:360,height:160}});
  await p.locator('#vd :is(#vd-x,.vd-close)').locator('visible=true').first().tap();await p.waitForTimeout(1000);const t2=await title();
  ok(first+' › '+sub+' › ×: back on '+first.replace(/ \(.*/,''),t1.startsWith(sub.slice(0,10))&&t2===t0,{before:t0,sub:t1,backButton:back>0,afterX:t2});
  for(let i=0;i<4&&await p.evaluate(()=>document.querySelectorAll('dialog[open]').length);i++){await p.goBack();await p.waitForTimeout(500)}}
ok('no page errors',!errs.length,errs);await b.close()})();
