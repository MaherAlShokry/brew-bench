// Flavour wheel > Log a brew > tasting notes: pick two notes, Clear all, then Undo brings both notes back (it threw
// "sel.add is not a function": the picked notes are a Map, and the undo called a Set's add).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.evaluate(()=>showTab('wheel'));await p.waitForTimeout(1000);
await p.evaluate(()=>$('fw-log').scrollIntoView({block:'center'}));await p.tap('#fw-log');await p.waitForTimeout(1000);
for(const q of ['jasmine','peach']){await p.fill('#fl-q',q);await p.waitForTimeout(250);await p.tap('#fl-res [data-fa]');await p.waitForTimeout(250)}
const rows=()=>p.evaluate(()=>document.querySelectorAll('#fl-sel .fl-selrow').length);
ok('two notes picked',await rows()===2,await rows());
await p.tap('#fl-clear');await p.waitForTimeout(400);ok('clear all empties the list',await rows()===0,await rows());
await p.evaluate(()=>[...document.querySelectorAll('button.tact')].find(b=>b.textContent.trim()==='Undo').click());await p.waitForTimeout(400);
ok('undo brings both notes back',await rows()===2,await rows());
ok('no errors',!errs.length,errs);await b.close()})();
