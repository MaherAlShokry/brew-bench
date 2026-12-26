// QA: Beans → Top 5. 65bdf27 pauses the podium's endless animations (crown bob, light beam, sparkles) while the Top 5
// view is hidden, with CSS only (template.html:17629, `#bv-top3[hidden] ... {animation-play-state:paused}`). That works
// until a coffee page is opened from the Top 5 and closed (✕ or back): opening it pauses them from script (pauseUnder,
// app.js:2450) and closing plays them from script (resumeUnder, app.js:2452, a.play()). A CSS animation that script has
// played no longer follows animation-play-state, so from then on they keep running behind Coffees, Roastery, Passport...
// for the rest of the visit, which is the cost the change was meant to remove. Going to another tab and back does the
// same with no sheet at all: the hidden Beans page's loops are paused from script (settleHidden, app.js:2055) and played
// again on return (settleWake, app.js:2053).
// Since Dec 23 they aren't endless: a few rounds, then rest, so after a while there may be none at all to pause.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// The podium's looping animations and their state (read per element, after a style flush).
const loops=p=>p.evaluate(()=>{const t=document.getElementById('bv-top3'),els=[...t.querySelectorAll('.t5-cr,.t5-beam,.t5-spk i')];els.forEach(e=>getComputedStyle(e).animationPlayState);
  const o={};for(const e of els)for(const a of e.getAnimations())o[a.playState]=(o[a.playState]||0)+1;return o});
const view=(p,v)=>p.evaluate(v=>{BVIEW=v;BDIRTY.add(v);renderBeanViews()},v);
for(const w of [320,360,412])for(const how of ['✕','back','tab']){
  const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
  await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(1200);
  const tag=w+'px, '+(how==='tab'?'after Home and back':'closed by '+how);
  await p.evaluate(()=>goTab('beans'));await view(p,'top3');await p.waitForTimeout(2000);
  await view(p,'roasteries');await p.waitForTimeout(800);let s=await loops(p);
  ok(tag+': before any coffee page, hiding Top 5 pauses its loops',s.paused&&!s.running,s);
  await view(p,'top3');await p.waitForTimeout(800);
  if(how==='tab'){await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(4000);await p.evaluate(()=>goTab('beans'));await p.waitForTimeout(1500)}
  else{await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1500);
    if(how==='✕')await p.evaluate(()=>document.getElementById('vd').close());else await p.evaluate(()=>history.back());await p.waitForTimeout(1300);
    ok(tag+': the coffee page closed',!(await p.evaluate(()=>document.getElementById('vd').open)))}
  s=await loops(p);ok(tag+': none is left stuck part-way when Top 5 is shown again',!s.paused,s);
  await view(p,'roasteries');await p.waitForTimeout(800);s=await loops(p);
  ok(tag+': hiding Top 5 again leaves none running',!s.running,s);
  await view(p,'passport');await p.waitForTimeout(800);s=await loops(p);
  ok(tag+': and none behind Passport',!s.running,s);
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
