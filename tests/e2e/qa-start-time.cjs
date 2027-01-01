// QA (#501, Brew page → timer): the foot of the recipe says how long the brew takes ("Start brewing · Guji Hambela ·
// 3:20", from the last timed step), but the timer holds you to 30 s more whenever the last step doesn't say "finish",
// "drain" or "serve" (clockTotal adds 30 s). Brew Tetsu Kasuya 4:6 exactly as written, tap Next at "3:20 Remove the
// dripper", and the finished card says "0:28 early · Recipe 3:50"; "When did the drawdown finish?" aims for 3:50 and is
// already set to −30 s, which tells the next brew to grind finer. Since the "of 3:57" under the clock went (on purpose),
// the foot is the only time the page shows, and it disagrees with the timer.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(800);
<<<<<<< HEAD
// How many recipes have a last step the timer doesn't count as the end.
const n=await p.evaluate(()=>{const mm=x=>Math.floor(x/60)+':'+String(x%60).padStart(2,'0'),l=[];RECIPES.forEach(r=>{const ts=parseSteps(r.steps).map(e=>e.t).filter(t=>t>=0);if(!ts.length)return;const end=Math.max(...ts),tot=clockTotal(r.steps);if(tot!==end)l.push(r.name+' '+mm(end)+'→'+mm(tot))});return {n:l.length,of:RECIPES.length,some:l.slice(0,6)}});
ok('every timed recipe: the time its steps end on (what Start brewing shows) is the time the timer holds you to',n.n===0,n);
=======
>>>>>>> b81a1e921e612fde6f64a984903f27357ca035d6
await p.evaluate(()=>{showTab('dial');useBean(BEANS.filter(x=>x.shelf)[0]);S.rec=techList('v60').find(x=>x[0].name==='Tetsu Kasuya 4:6')[1];tune()});await p.waitForTimeout(1200);
await p.locator('#d-recipe .dr-go').evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(500);
const foot=await p.evaluate(()=>(document.querySelector('#d-recipe .dr-go small').textContent.match(/(\d+:\d\d)\s*$/)||[])[1]);
await p.screenshot({path:'qa-start-time-foot.png'});
await p.locator('#d-recipe .dr-go').tap();await p.waitForSelector('#timer[open] #tm-go');await p.waitForTimeout(800);await p.locator('#tm-go').tap();await p.waitForTimeout(400);
// Follow the recipe: the clock moved on to its last step ("3:20 remove the dripper"), then Next.
const last=await p.evaluate(()=>{const e=TM.ev[TM.ev.length-1];TM.t0=performance.now()-(e.t+1)*1000;return e.s});await p.waitForFunction(()=>TM.el>=TM.ev[TM.ev.length-1].t);await p.waitForTimeout(400);
await p.locator('#tm-skip').tap();await p.waitForFunction(()=>TM.fin);await p.waitForTimeout(800);
const f=await p.evaluate(()=>({on:document.querySelector('.tm-onp').textContent,aim:((document.querySelector('.tm-dd,.tm-draw,[class*="tm-d"] ')||{}).textContent||''),dd:(document.querySelector('.tm-dseg [aria-pressed="true"],.tm-dseg [aria-checked="true"]')||{}).textContent||'',recipe:Math.floor(TM.total/60)+':'+String(TM.total%60).padStart(2,'0')}));
ok('Tetsu Kasuya 4:6: the timer\'s recipe time is the '+foot+' the Start button said',f.recipe===foot,{foot,timer:f.recipe});
ok('brewed as written (Next at "'+last+'"): the finished card says On time, not early',/On time/.test(f.on),{foot,card:f.on});
ok('and "When did the drawdown finish?" isn\'t already set to finishing early',!/−|-/.test(f.dd),{picked:f.dd});
await p.evaluate(()=>{$('timer').scrollTop=0});await p.waitForTimeout(400);await p.screenshot({path:'qa-start-time-finish.png'});
await p.evaluate(()=>{const e=document.querySelector('.tm-dseg');if(e)e.scrollIntoView({block:'center'})});await p.waitForTimeout(500);await p.screenshot({path:'qa-start-time-drawdown.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
