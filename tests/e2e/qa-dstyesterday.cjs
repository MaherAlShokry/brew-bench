// QA: the date picker's "Yesterday" chip picks the day before yesterday in the first hour after midnight on the day after
// clocks go forward (New York 9 Mar, London 30 Mar, Sydney 5 Oct 2026). It is worked out as now minus 24 hours
// (src/select.js:75), and the day the clocks went forward only had 23.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// [time zone, the moment (00:30 local the day after the change), today, yesterday]
const cases=[['America/New_York','2026-03-09T04:30:00Z','2026-03-09','2026-03-08'],['Europe/London','2026-03-29T23:30:00Z','2026-03-30','2026-03-29'],
  ['Australia/Sydney','2026-10-04T13:30:00Z','2026-10-05','2026-10-04'],['America/New_York','2026-03-10T04:30:00Z','2026-03-10','2026-03-09']];
for(const [tz,at,today,yest] of cases){
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:tz,isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.clock.setFixedTime(new Date(at));
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));delete bs[0].roastDate;localStorage.setItem('bb-beans',JSON.stringify(bs))});
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);
  // A coffee without a roast date: its page asks "When was it roasted?"
  await p.evaluate(()=>{showTab('beans');openBean(BEANS[0].id)});await p.waitForSelector('#bd-rd',{state:'attached'});await p.waitForTimeout(600);
  await p.waitForFunction(()=>!document.querySelector('.dlg-pre,.dlg-mv'));// (a page still sliding in takes no taps)
  await p.locator('.datew:has(#bd-rd)').click();await p.waitForSelector('.calq .chip',{state:'visible'});await p.waitForTimeout(300);
  const r=await p.evaluate(()=>[...document.querySelectorAll('.calq .chip[data-d]')].map(x=>[x.textContent,x.dataset.d]));
  const y=(r.find(x=>x[0]==='Yesterday')||[])[1];
  ok(tz+' at '+at+': "Today" is '+today,(r.find(x=>x[0]==='Today')||[])[1]===today,r);
  ok(tz+' at '+at+': "Yesterday" is '+yest,y===yest,r);
  if(tz==='America/New_York'&&at.startsWith('2026-03-09')){await p.locator('.calq .chip',{hasText:'Yesterday'}).click();await p.waitForTimeout(500);
    const v=await p.evaluate(()=>BEANS[0].roastDate);
    ok('tapping "Yesterday" sets the roast date to '+yest,v===yest,v)}
  ok(tz+': no errors',!errs.length,errs);await c.close()}
await b.close()})();
