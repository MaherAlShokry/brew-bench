// QA: Brew log after midnight. The History list sorts brews under "Today", "Yesterday", "This week"… and shows a time
// instead of a date for the first two (logGroup and fmtTime, app.js:4764 and :5001). It is only redrawn when the log
// changes, and the day-change handler (app.js:7548) only reschedules notifications. Left open over midnight (or in the
// background overnight, as a phone does), last night's brew still sits under "Today" with just "11:58 PM", and a brew
// from two days ago under "Yesterday", until a brew is added or edited.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Europe/Lisbon'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
// Two minutes to midnight (Lisbon is on UTC in December).
await p.clock.install({time:new Date('2026-12-17T23:58:00Z')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.clock.runFor(1500);
await p.evaluate(()=>showTab('log'));await p.clock.runFor(1500);
const read=()=>p.evaluate(()=>{const li=[...document.querySelectorAll('#l-track > li')];let g=(document.querySelector('#l-today h3')||{textContent:''}).textContent.trim();const out=[];for(const x of li){if(x.classList.contains('lg-day'))g=x.textContent.trim();else if(out.length<2)out.push({group:g,time:(x.querySelector('time')||{}).textContent})}return out});
const before=await read();
ok('at 23:58 the newest brew is under "Today"',before[0]&&before[0].group==='Today',before);
// Four minutes later: past midnight. The app comes back to the front, and you open the log again.
await p.clock.runFor(4*60*1000);
await p.evaluate(()=>{document.dispatchEvent(new Event('visibilitychange'));showTab('beans')});await p.clock.runFor(1200);await p.evaluate(()=>showTab('log'));await p.clock.runFor(1500);
const after=await read();
await p.evaluate(()=>{const e=document.querySelector('#l-track');if(e)e.scrollIntoView({block:'start'});scrollBy(0,-60)});await p.clock.runFor(500);
await p.screenshot({path:'qa-log-midnight.png'});
ok('after midnight, last night\'s brew is under "Yesterday", not "Today"',after[0]&&after[0].group==='Yesterday',after);
ok('after midnight, the brew from two days ago isn\'t under "Yesterday"',after[1]&&after[1].group!=='Yesterday',after);
await p.evaluate(()=>renderLogList(true));await p.clock.runFor(500);const redrawn=await read();
ok('(control) drawn afresh, the same log does say "Yesterday" for last night\'s brew',redrawn[0]&&redrawn[0].group==='Yesterday',redrawn);
ok('no page errors',!errs.length,errs);
await b.close()})();
