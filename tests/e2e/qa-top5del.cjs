// QA: removing a coffee that's in your Top 5 leaves the Top 5 saying two things. The podium on Beans › Top 5 still crowns
// it (from the saved snapshot), but Change (the "Crown your favourites" sheet) shows that place as Open, and the
// figures under the podium (origins, roasteries, average) leave it out. Saving the sheet then drops it from the podium.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
const cy=await p.evaluate(()=>new Date().getFullYear());
// Save the seed's Top 5 through its own sheet, so it carries the snapshot a real one has.
await p.evaluate(y=>openTop3(y),cy);await p.waitForTimeout(1500);
await p.evaluate(()=>[...document.querySelectorAll('#vd button')].find(x=>/Save my favourites/.test(x.textContent)).click());await p.waitForTimeout(1200);await closeAll();
// Remove the gold coffee from its page and let Undo pass.
await p.evaluate(()=>openBean('esm1x2345'));await p.waitForTimeout(1500);await p.evaluate(()=>$('bd-del').click());await p.waitForTimeout(7500);await reload();
await p.evaluate(()=>{showTab('beans');BVIEW='top3';renderBeanViews()});await p.waitForTimeout(1500);await p.screenshot({path:'qa-top5del-podium.png'});
const pod=await p.evaluate(()=>{const t=$('bv-top3').innerText;return {gold:/Esmeralda Geisha/.test(t),figures:(t.match(/(\d+)\s*\n?\s*Origins?/i)||[])[1]}});
await p.evaluate(y=>openTop3(y),cy);await p.waitForTimeout(1500);await p.screenshot({path:'qa-top5del-sheet.png'});
const sh=await p.evaluate(()=>{document.querySelector('#t3-slots [data-sl="0"]').click();const t=$('vd').innerText.replace(/\n+/g,' | ');return {gold:(t.match(/Gold \| ([^|]+)/)||[])[1]}});
ok('after removing the gold coffee, the podium and Change agree on who is gold',(pod.gold&&!/Tap a coffee/.test(sh.gold))||(!pod.gold&&/Tap a coffee/.test(sh.gold)),{podiumStillShowsIt:pod.gold,sheetGold:sh.gold});
ok('the podium\'s figures count the coffees it shows (4 shown: Panama, Colombia, Yemen, Ethiopia)',!pod.gold||pod.figures==='4',{origins:pod.figures});
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
