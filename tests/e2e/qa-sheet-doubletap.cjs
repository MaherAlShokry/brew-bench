// QA (bc2d6e6, "a page pours in"): a full-screen sheet now runs down from the top over a third of a second (pourIn, app.js:2557),
// and while it does the sheet's own background and backdrop are switched off. The part of the screen the sheet hasn't reached yet
// is the bare <dialog>, and #vd treats a tap on the bare dialog as a tap outside the sheet (app.js:4216): it closes. So a quick
// second tap (a double tap, or tapping again because the first seemed not to take) closes the coffee or recipe you just opened.
// Expected: a tap while the sheet runs in leaves it open (or finishes the pour, as a tap on the leaving page does).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
const closeAll=async()=>{for(let i=0;i<3&&await p.evaluate(()=>document.querySelectorAll('dialog[open]').length);i++){await p.evaluate(()=>history.back());await p.waitForTimeout(700)}};
// Taps the card, waits for the sheet to start running in, then taps low on the screen where the sheet hasn't got to yet.
const run=async(name,setup,sel,shotName)=>{await closeAll();await p.evaluate(setup);await p.waitForTimeout(1200);
  const pt=await p.evaluate(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center'});const q=e.getBoundingClientRect();return [q.x+q.width/2,q.y+q.height/2]},sel);await p.waitForTimeout(400);
  await p.touchscreen.tap(pt[0],pt[1]);
  await p.waitForFunction(()=>document.getElementById('vd').classList.contains('pouring'),null,{timeout:3000,polling:'raf'}).catch(()=>{});
  const y=Math.round(915*.85),bare=await p.evaluate(y=>{const h=document.elementFromPoint(206,y);return !!h&&h.id==='vd'},y);
  await p.touchscreen.tap(206,y);await p.waitForTimeout(1200);
  const s=await p.evaluate(()=>({open:document.getElementById('vd').open,title:(document.querySelector('#vd #vd-title')||{}).textContent}));
  ok(name+': (the second tap landed on the part the sheet had not covered yet)',bare);
  ok(name+': a second tap while the sheet runs in leaves it open',s.open,s);
  // The picture: the same moment, held still (where the second tap lands is the bare dialog, the page showing through).
  if(shotName){await closeAll();await p.touchscreen.tap(pt[0],pt[1]);await p.waitForFunction(()=>document.getElementById('vd').classList.contains('pouring'),null,{timeout:3000,polling:'raf'}).catch(()=>{});
    await p.evaluate(()=>new Promise(r=>setTimeout(()=>{document.getAnimations().forEach(a=>{a.pause();if(a.effect&&a.effect.getComputedTiming().duration===340)a.currentTime=150});r()},0)));await p.screenshot({path:shotName});await p.evaluate(()=>document.getAnimations().forEach(a=>a.play()));await p.waitForTimeout(800)}};
await run('Beans, a coffee',()=>{showTab('beans');if(BVIEW!=='coffees'){bvStep(BVIEW,'coffees');BVIEW='coffees';renderBeanViews()}},'#bv-coffees .crow','qa-sheet-doubletap.png');
await run('Recipes, a shelf card',()=>showTab('recipes'),'#rhome .rsh');
ok('no page errors',!errs.length,errs);
await b.close()})();
