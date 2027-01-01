// QA (#528, filed by the owner from the UI audit #504): with the same lived-in data (seedbig), every screen gives the same
// trophy count (Settings, the Beans season card, the Trophies sheet, the profile), and the year card's "Best of the year"
// is the same coffee on every fresh start (a tie broken the same way each time). The clock is fixed at Dec 31, 2026, the day
// the owner saw it: seedbig dates its coffees from today, so on another day the year holds other coffees.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
(async()=>{const b=await chromium.launch(),errs=[];
const fresh=async(rev)=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.clock.setFixedTime(new Date('2026-12-31T15:00:00'));await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-yicmoment',String(new Date().getFullYear()-1))});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);if(rev)await p.evaluate(()=>localStorage.setItem('bb-beans',JSON.stringify(JSON.parse(localStorage.getItem('bb-beans')).reverse())));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof showTab==='function');await p.waitForTimeout(2500);return [c,p]};
let [c,p]=await fresh();
const num=s=>{const m=String(s||'').match(/(\d+)/);return m?+m[1]:null};
const n={};
await p.evaluate(()=>goTab('settings'));await p.waitForTimeout(900);
n.settings=num(await p.evaluate(()=>{const t=[...document.querySelectorAll('#settings *')].find(e=>e.children.length<6&&/^\s*Trophies/.test(e.textContent)&&/\d/.test(e.textContent));return t&&t.textContent.replace(/^\s*Trophies/,'')}));
await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(900);
n.beansCard=num(await p.evaluate(()=>{const e=document.querySelector('.cd-tros b');return e&&e.textContent}));
await p.evaluate(()=>openTrophiesNow());await p.waitForTimeout(900);
n.trophySheet=num(await p.evaluate(()=>{const d=document.querySelector('dialog[open]');const m=d&&d.innerText.match(/(\d+)\s*of\s*\d+/);return m&&m[1]}));
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500);
await p.evaluate(()=>openMeNow());await p.waitForTimeout(1200);
n.profile=num(await p.evaluate(()=>{const e=document.querySelector('.mx-mall');return e&&e.getAttribute('aria-label').replace(/^\D*/,'')}));
const vals=Object.values(n);
ok('every screen gives the same trophy count (Settings, Beans season card, Trophies sheet, profile)',vals.every(v=>v!=null)&&new Set(vals).size===1,n);
await c.close();
// Best of the year, on four fresh starts: the same coffees, every other time listed in the other order (as a coffee added or
// synced later changes the order). In seedbig eleven 2026 coffees are rated 5 and were added at the same moment, so only a
// real tie-break keeps the pick the same.
const py=2026,picks=[];
for(let i=0;i<4;i++){[c,p]=await fresh(i%2===1);await p.evaluate(y=>goYear(y),py);await p.waitForTimeout(1500);
  picks.push(await p.evaluate(()=>{const k=[...document.querySelectorAll('.yfav-k')].find(e=>/Best of the year|Your regular/.test(e.textContent));const f=k&&k.parentElement.querySelector('.lg-fn');return k?k.textContent+': '+(f&&f.textContent):null}));
  if(i===0)await p.screenshot({path:'qa-trophycount-year.png'});await c.close()}
ok('"Best of the year" on the '+py+' year card is the same coffee on every fresh start',picks.every(x=>x)&&new Set(picks).size===1,picks);
ok('no page errors',!errs.length,errs);await b.close()})();
