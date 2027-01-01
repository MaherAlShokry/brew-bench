// QA: Advent calendar → Ratings, the podium. advent.js builds it as [1,0,2].map(col), so a screen reader reads the
// 2nd place first, then the winner, then 3rd, and each button's name is only "<coffee> Door N <rating>": the place
// number (.t5-no) and crown are aria-hidden. Nothing tells a screen reader who won. The Top 5 page's podium gives
// each place an aria-label with its medal (beans.js podiumHTML); the Advent one has none.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}]));B.forEach((b,i)=>{b.cal={id:'cfcal1',d:i+1};b.rating=[4.5,5,4,3.5,3,2.5,2,1.5][i]||1});localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForFunction(()=>typeof openCal==='function'&&window.BEANS_OK);
await p.evaluate(()=>openCal('cfcal1'));await p.waitForSelector('#vd [data-abt="rate"]');await p.evaluate(()=>document.querySelector('#vd [data-abt="top"]').click());
await p.waitForSelector('#vd .t5-pod .t5-col');await p.waitForTimeout(500);
const snap=await p.locator('#vd .t5-pod').ariaSnapshot();
const names=[...snap.matchAll(/- button "([^"]*)"/g)].map(m=>m[1]);
ok('the podium has three places',names.length===3,names);
const place=/1st|2nd|3rd|gold|silver|bronze|first|second|third|place|winner/i;
ok('a screen reader can tell who won: each place names its place, or the winner (Door 2, rated 5) is read first',names.every(n=>place.test(n))||/Door 2\b/.test(names[0]||''),snap);
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
