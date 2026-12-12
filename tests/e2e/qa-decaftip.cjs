// QA: Brew tab with a decaf coffee (Swiss Water, sugarcane...): the cup tips say "Decaf extracts faster than regular
// coffee. Start a few clicks coarser." on every grinder, also on ones with no clicks: numbered dials (Baratza Encore,
// Fellow Ode Gen 2) and stepless ones (Mahlkönig EK43). The tip is a fixed string (src/app.js:1283); it should speak
// in the grinder's own units (clicks only where GRINDERS[g].unit is 'clicks', else numbers/settings), ideally with
// the actual coarser setting. The Comandante C40 (unit 'clicks') is the control.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-mygrinders',JSON.stringify(['encore','ode2','ek43','comandante']))});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof render==='function');await p.waitForTimeout(800);
for(const g of ['encore','ode2','ek43','comandante']){
  const r=await p.evaluate(async g=>{S.grinder=g;S.brewer='v60';S.rec=null;S.setting=base(g,'v60');showTab('dial');const e=$('i-process');e.value='swisswater';e.dispatchEvent(new Event('change',{bubbles:true}));render();await new Promise(r=>setTimeout(r,400));
    const G=GRINDERS[g];return {grinder:G.name,unit:G.unit||'(none: '+G.adjust+')',tip:[...document.querySelectorAll('#o-tips .onote')].map(n=>n.textContent.trim()).find(t=>/decaf/i.test(t))||null}},g);
  ok(r.grinder+': the decaf tip shows',!!r.tip,r);
  if(g==='comandante')ok(r.grinder+' (counts clicks): the decaf tip may say clicks',!!r.tip);
  else ok(r.grinder+' (no clicks): the decaf tip doesn\'t talk about clicks',!!r.tip&&!/click/i.test(r.tip),r)}
ok('no page errors',!errs.length,errs);await b.close()})();
