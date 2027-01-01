// QA: Brew log search. Every brew row shows its coffee's roastery under the name ("Archers · Ethiopia"), but searching
// for the roastery finds nothing: the search (lfKeep, app.js:4853) looks in the coffee name, settings, notes, who,
// flavours, origin and brewer, never in the roastery of the coffee the brew is linked to (logBean(l).roaster).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>showTab('log'));await p.waitForTimeout(1200);
const shown=await p.evaluate(()=>[...document.querySelectorAll('#l-track .lg-e .lg-m')].filter(e=>/Archers/.test(e.textContent)).length);
ok('the log shows brews of Archers coffees, with "Archers" on their rows',shown>0,shown);
const q=async s=>{await p.evaluate(()=>openLogFilter());await p.waitForSelector('#lf-q');await p.fill('#lf-q',s);await p.press('#lf-q','Enter');await p.waitForTimeout(900);return p.evaluate(()=>document.querySelectorAll('#l-track .lg-e').length)};
const byName=await q('Guji');ok('(control) searching a coffee name finds its brews',byName>0,byName);
const byRo=await q('Archers');
await p.evaluate(()=>{const e=$('l-tabs');e.scrollIntoView({block:'start'});scrollBy(0,-80)});await p.waitForTimeout(500);await p.screenshot({path:'qa-log-search-roastery.png'});
ok('searching "Archers" finds the brews whose rows say Archers ('+shown+')',byRo>=shown&&byRo>0,byRo);
ok('searching "Spirit Hub" finds its coffees\' brews',await q('Spirit Hub')>0);
ok('no page errors',!errs.length,errs);
await b.close()})();
