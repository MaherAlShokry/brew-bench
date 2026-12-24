// QA: Scan, the roast date read from a label. findDate (app.js:5569) checks only that the day is 1–31 and then builds
// the date with new Date(y, m-1, d), which rolls an impossible day into the next month: "Roasted 31.11.2026" becomes
// 1 December and "30/02/2026" 2 March. The coffee is saved with a roast date that's not on the bag, and the reader's
// own fix for misread digits (addFix: try 6, 8, 9 as 0 when a date is impossible) never runs for these, since the
// impossible date was accepted.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.clock.setFixedTime(new Date('2026-12-17T12:00:00'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
const r=await p.evaluate(()=>['Roasted 31.11.2026','Roast date 30/02/2026','Roasted on 2026-06-31','Roasted 01.12.2026'].map(s=>[s,findDate(s)]));
ok('"Roasted 31.11.2026" (no such day) isn\'t read as 1 December',r[0][1]!=='2026-12-01',r[0]);
ok('"Roast date 30/02/2026" (no such day) isn\'t read as 2 March',r[1][1]!=='2026-03-02',r[1]);
ok('"Roasted on 2026-06-31" (no such day) isn\'t read as 1 July',r[2][1]!=='2026-07-01',r[2]);
ok('(control) "Roasted 01.12.2026" reads as 1 December',r[3][1]==='2026-12-01',r[3]);
// As the Scan page shows it, for a label read on the phone.
await p.evaluate(()=>{applyInfo(parseLabel('KENYA\nKarimikui AA\nWashed\nSL28\nRoasted 31.11.2026\n250g'));showTab('scan');renderScan()});await p.waitForTimeout(1500);
const shown=await p.evaluate(()=>{const e=[...document.querySelectorAll('#scan input[type=date]')].find(x=>x.value);if(e)e.scrollIntoView({block:'center'});return {sc:SC.date,input:e&&e.value}});
await p.waitForTimeout(500);await p.screenshot({path:'qa-label-date.png'});
ok('the Scan page doesn\'t fill in 1 December for a label that says 31.11',shown.sc!=='2026-12-01',shown);
ok('no page errors',!errs.length,errs);
await b.close()})();
