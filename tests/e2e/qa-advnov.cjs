// An advent calendar for this year, looked at in late November: no door's day has come yet, so every door should show
// its day ("Dec 5") as a door still to come, as the calendar's own editor strip says (0 open). Before December the page
// drew all 24 as past doors you skipped (a plus, no date).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)fails++};
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.clock.setFixedTime(new Date('2026-11-25T12:00'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>localStorage.setItem('bb-advent',JSON.stringify([{id:'advnov2026',name:'Coffee Advent',roaster:'Archers',year:2026,n:24,g:50,ts:Date.now()}])));
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
await p.evaluate(()=>{showTab('beans');openCal('advnov2026')});await p.waitForTimeout(900);
const s=await p.evaluate(()=>{const d=[...document.querySelectorAll('#vd-in .adv-door')];return{n:d.length,fut:d.filter(x=>x.classList.contains('fut')).length,
  past:d.filter(x=>x.classList.contains('open')).length,d5:(d[4]||{}).textContent}});
ok('24 doors on the calendar page',s.n===24,s);
ok('in November no door is shown as a past door',s.past===0,s);
// The number is the day, so a door still to come shows it alone (#431: the date under it said it twice).
ok('every door is still to come, numbered by its day',s.fut===24&&s.d5==='5',s);
ok('no page errors',!errs.length,errs);
await b.close();process.exit(fails?1:0)})();
