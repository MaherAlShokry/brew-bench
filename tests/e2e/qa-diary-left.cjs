// QA: leftovers of the Diary, removed in 0974d89. (1) Finishing a bag says "Finished: it's in the cabinet now. Add how it
// ended in its diary" (src/beans.js:2346), but there is no diary to add to any more. (2) Someone who earned the Diarist
// trophy before the update keeps it in bb-trophies, so Settings counts more trophies won than there are to win
// ("66 of 65 to win"): the count is Object.keys(TGOT).length (src/app.js:7131 via profileStats) while the total is
// TROPHIES.length, which lost Diarist.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1500);
// 1. Finish a bag
await p.evaluate(()=>openBean(BEANS.find(b=>b.shelf).id));await p.waitForTimeout(1200);
await p.evaluate(()=>document.getElementById('bd-done').click());await p.waitForTimeout(700);
const t=await p.evaluate(()=>document.getElementById('toast').textContent.trim());
ok('finishing a bag: the message doesn\'t send you to a diary that no longer exists',!!t&&!/diary/i.test(t),t);
await p.screenshot({path:'qa-diary-toast.png'});
// 2. Trophies saved by the version with the Diary: all of them, Diarist included
await p.evaluate(()=>{const T={};TROPHIES.forEach(t=>T[t[0]]='2026-11-01');T.diary='2026-11-01';localStorage.setItem('bb-trophies',JSON.stringify(T))});
await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(1500);
const f=await p.evaluate(()=>{const s=[...document.querySelectorAll('#settings-in .st-ti')].find(x=>/Trophies/.test(x.textContent));const d=s&&s.parentElement;return d?{won:+d.querySelector('b').textContent,of:d.querySelector('small')&&d.querySelector('small').textContent}:null});
const of=f&&+((/of (\d+)/.exec(f.of||'')||[])[1]);
ok('Settings, every trophy won before the update: no more trophies won than there are ("N of M to win", N at most M)',!!f&&f.won<=of,f);
await p.evaluate(()=>{const s=[...document.querySelectorAll('#settings-in .st-ti')].find(x=>/Trophies/.test(x.textContent));s&&s.scrollIntoView({block:'center'})});await p.waitForTimeout(300);await p.screenshot({path:'qa-diary-trophies.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
