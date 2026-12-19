// QA: Scan, a label roasted on 29 February with no year printed, read the next January (side effect of the #352 fix in
// 5269204). findDate's add() (app.js:5665) now drops a day that doesn't exist in the year it first tries, before trying
// last year: "Roasted 29 Feb" read on 15 January 2029 is tried as 29 Feb 2029 (no such day) and dropped, though
// 29 Feb 2028 is real and 11 months ago. Before the fix it was read as 2028-02-29. On Scan, Type the label, with the
// bag weight on the next line ("Roasted 29 Feb" / "250 g"), the Roast date then comes out as Feb 25, 2028: with 29 Feb
// gone, the month-first pattern reads "Feb" + "25" of "250 g". Dates with a year, ISO dates,
// 31.12 and other leap-day labels still read right (checked below).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.clock.install({time:new Date('2029-01-15T12:00:00Z')});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof findDate==='function');
const r=await p.evaluate(()=>Object.fromEntries(['Roasted 29 Feb','Roasted Feb 29th','Roasted 29/02/2028','Roast 2028-02-29','Roasted 31.12.2028','Roasted 31 Dec','Roasted 31.11.2028'].map(x=>[x,findDate(x)])));
ok('"Roasted 29 Feb" read in January 2029 is 2028-02-29',r['Roasted 29 Feb']==='2028-02-29',r);
ok('"Roasted Feb 29th" read in January 2029 is 2028-02-29',r['Roasted Feb 29th']==='2028-02-29',r);
ok('(with the year printed it reads right)',r['Roasted 29/02/2028']==='2028-02-29'&&r['Roast 2028-02-29']==='2028-02-29'&&r['Roasted 31.12.2028']==='2028-12-31',r);
ok('(31 Dec with no year is last year\'s)',r['Roasted 31 Dec']==='2028-12-31',r);
ok('(31.11 is still refused)',r['Roasted 31.11.2028']===null,r);
// On screen: Scan, Type the label.
await p.evaluate(()=>showTab('scan'));await p.clock.runFor(1500);
await p.evaluate(()=>{const t=$('scan-textbox');t.open=true;const a=$('scan-text');a.value='Archers Coffee\nGuji Hambela\nNatural, Ethiopia\nRoasted 29 Feb\n250 g';a.dispatchEvent(new Event('input'))});await p.clock.runFor(300);
await p.evaluate(()=>{$('scan-text-go').click()});await p.clock.runFor(4000);
const form=await p.evaluate(()=>({name:$('s-name').value,roaster:$('s-roaster').value,date:$('s-date').value}));
await p.evaluate(()=>{const d=$('s-date');(d.closest('.field,label,div')||d).scrollIntoView({block:'center'})});await p.clock.runFor(500);
await p.screenshot({path:'qa-label-date-leap.png',fullPage:false});
ok('on Scan, Type the label: the roast date is filled in as 2028-02-29',form.date==='2028-02-29',form);
ok('no page errors',!errs.length,errs);await b.close()})();
