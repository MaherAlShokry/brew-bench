// QA: Brew log left open on screen over midnight (follow-up to #350, fixed in 5269204). The fix redraws the log only on
// a visibilitychange to "visible" on a new day (app.js:7644). A phone that stays on the log page across midnight never
// fires it, and switching tabs and back doesn't redraw it either (renderLogList only runs when the log changed), so
// last night's brew still sits under "Today" with just its time, and the one from two days ago under "Yesterday".
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce',timezoneId:'Europe/Lisbon'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.clock.install({time:new Date('2026-12-17T23:58:00Z')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.clock.runFor(1500);
await p.evaluate(()=>showTab('log'));await p.clock.runFor(1500);
const read=()=>p.evaluate(()=>{const li=[...document.querySelectorAll('#l-track > li')];let g=(document.querySelector('#l-today h3')||{textContent:''}).textContent.trim();const out=[];for(const x of li){if(x.classList.contains('lg-day'))g=x.textContent.trim();else if(out.length<2)out.push({group:g,time:(x.querySelector('time')||{}).textContent})}return out});
const before=await read();
ok('at 23:58 the newest brew is under "Today"',before[0]&&before[0].group==='Today',before);
// The app stays in front, on the log, past midnight (no visibilitychange). Then you look at another tab and come back.
await p.clock.runFor(4*60*1000);
const still=await read();
await p.evaluate(()=>showTab('beans'));await p.clock.runFor(1200);await p.evaluate(()=>showTab('log'));await p.clock.runFor(1500);
const after=await read();
await p.evaluate(()=>{const e=document.querySelector('#l-track');if(e)e.scrollIntoView({block:'start'});scrollBy(0,-60)});await p.clock.runFor(500);
await p.screenshot({path:'qa-log-midnight-open.png'});
ok('left open past midnight, last night\'s brew moves to "Yesterday"',still[0]&&still[0].group==='Yesterday',still);
ok('after a trip to another tab and back, last night\'s brew is under "Yesterday"',after[0]&&after[0].group==='Yesterday',after);
ok('no page errors',!errs.length,errs);
await b.close()})();
