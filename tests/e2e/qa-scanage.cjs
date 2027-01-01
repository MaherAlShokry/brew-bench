// Days off roast after a scan, west of Greenwich: a bag roasted on 3 December, scanned on the morning of 10 December in
// Los Angeles, is 7 days off roast (the coffee's own page says "day 7"). The scan read the roast date as midnight UTC,
// the evening before in Los Angeles, and said 8.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)fails++};
for(const [tz,at] of [['America/Los_Angeles','2026-12-10T10:00:00-08:00'],['Pacific/Auckland','2026-12-10T00:30:00+13:00']]){
const c=await b.newContext({viewport:{width:390,height:844},timezoneId:tz});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.clock.setFixedTime(new Date(at));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
const r=await p.evaluate(async()=>{goTab('scan');await new Promise(r=>setTimeout(r,300));applyInfo(parseLabel('ETHIOPIA GUJI\nWashed Heirloom\nRoasted 3 Dec 2026\nNet wt 250g'));renderScan();
  await new Promise(r=>setTimeout(r,300));const t=($('scan-head')||{}).textContent||'',m=/(\d+)\s*Days? off roast/i.exec(t);
  return{date:SC.date,age:m?+m[1]:null,page:daysAgo(SC.date)}});
ok(tz+': the label’s roast date is read as 3 December',r.date==='2026-12-03',r);
ok(tz+': days off roast after the scan is 7, as on the coffee’s page',r.age===7&&r.page===7,r);
ok(tz+': no page errors',!errs.length,errs);await c.close()}
await b.close();process.exit(fails?1:0)})();
