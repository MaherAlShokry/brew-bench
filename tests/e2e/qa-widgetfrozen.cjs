// QA: a bag that spent days in the freezer shows a different "day" on the home-screen widgets than in the app, in
// time zones ahead of UTC by more than 12 hours (New Zealand in summer, Samoa, Tonga, Kiribati).
// wRoast (src/beans.js:955) moves the roast date on by the freezer days at local noon, then reads it back as a UTC date.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const tz of ['Europe/London','Pacific/Auckland']){
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,timezoneId:tz});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.clock.setFixedTime(new Date('2026-12-11T21:30:00Z')); // 10:30 on 12 Dec in Auckland, 21:30 on 11 Dec in London
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__w={sent:[]};
    window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{Widget:{update:async o=>{window.__w.sent.push(o)},pending:async()=>({open:''})}}}});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  // The coffee on the widget: roasted 1 Dec, in the freezer from 3 to 5 Dec (2 days on hold).
  await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));const x=bs.find(b=>b.shelf);x.roastDate='2026-12-01';x.frz=[['2026-12-03','2026-12-05']];localStorage.setItem('bb-beans',JSON.stringify(bs));localStorage.setItem('bb-wbean',x.id)});
  await p.reload();await p.waitForFunction(()=>window.__w&&window.__w.sent.length>0,null,{timeout:15000});
  const r=await p.evaluate(()=>{const s=window.__w.sent.slice(-1)[0],b=beanById(s.id),cab=JSON.parse(s.cabinet).find(x=>x.id===s.id);
    return{app:fresh(b).d,sent:s.roastDate,cab:cab&&cab.roastDate,widgetDay:daysAgo(s.roastDate),today:todayISO()}});
  ok(tz+': Drinking now gets the roast date moved on by the 2 freezer days (2026-12-03)',r.sent==='2026-12-03',r);
  ok(tz+': the widget day (from what is sent) matches the app ("day '+r.app+'")',r.widgetDay===r.app,r);
  ok(tz+': Your cabinet gets the same roast date',r.cab==='2026-12-03',r);
  ok(tz+': no errors',!errs.length,errs);await c.close()}
await b.close()})();
