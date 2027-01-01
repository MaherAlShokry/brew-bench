// QA: with the keyboard up, the field you're typing in hides behind the sheet's pinned Save bar. Profile editor ("Where you
// brew", "A few words about you", Name) and Log a brew (the cup's "Anything else" line, the flavour search): the field
// is brought up only to just above the keyboard, where the sticky Save / Save to my log dock still sits over it. Add a
// coffee hides its dock while typing (.kbup rule); these two docks aren't in that rule.
// The keyboard is simulated by shrinking the viewport from 800 to 450 px tall once the field has focus.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
// Scroll the field low on the screen (where a finger would tap it), focus it, then bring the keyboard up.
const typeIn=async(open,id,shot)=>{await p.setViewportSize({width:360,height:800});await p.evaluate(open);await p.waitForTimeout(1400);
  await p.evaluate(id=>{const e=document.getElementById(id),d=e.closest('dialog');d.scrollTop+=e.getBoundingClientRect().top-690},id);await p.waitForTimeout(200);
  await p.evaluate(id=>document.getElementById(id).focus(),id);await p.setViewportSize({width:360,height:450});
  await p.waitForFunction(()=>document.documentElement.classList.contains('kbup'));await p.waitForTimeout(1200);
  const r=await p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();const pts=[[r.left+r.width*.25,r.top+r.height/2],[r.left+r.width*.75,r.top+r.height/2]];
    const over=pts.map(([x,y])=>document.elementFromPoint(x,y)).filter(t=>t&&t!==e&&!e.contains(t)).map(t=>(t.closest('[id]')||t).id);return {top:Math.round(r.top),bottom:Math.round(r.bottom),screen:innerHeight,coveredBy:over}},id);
  await p.screenshot({path:shot});await p.evaluate(()=>document.activeElement.blur());await closeAll();await p.setViewportSize({width:360,height:800});await p.waitForTimeout(500);return r};
const pc=await typeIn('openProfileEditor()','pf-city','qa-kbdock-profile.png');
ok('Profile editor, keyboard up: "Where you brew" is in view and nothing covers it',pc.top>=0&&pc.bottom<=pc.screen&&!pc.coveredBy.length,pc);
const pb=await typeIn('openProfileEditor()','pf-brief','qa-kbdock-profile2.png');
ok('Profile editor, keyboard up: "A few words about you" is in view and nothing covers it',pb.top>=0&&pb.bottom<=pb.screen&&!pb.coveredBy.length,pb);
const lt=await typeIn('showTab("beans");openLogForm(false)','tn-q','qa-kbdock-log.png');
ok('Log a brew, keyboard up: the flavour search is in view and nothing covers it',lt.top>=0&&lt.bottom<=lt.screen&&!lt.coveredBy.length,lt);
const lx=await typeIn('showTab("beans");openLogForm(false)','ls-x','qa-kbdock-log2.png');
ok('Log a brew, keyboard up: the cup\'s "Anything else" line is in view and nothing covers it',lx.top>=0&&lx.bottom<=lx.screen&&!lx.coveredBy.length,lx);
// Control: Add a coffee's dock steps aside, so its bag field is clear.
const bg=await typeIn('openBeanEditor()','be-bag','qa-kbdock-coffee.png');
ok('control, Add a coffee, keyboard up: the bag field is clear (its dock steps aside)',bg.top>=0&&bg.bottom<=bg.screen&&!bg.coveredBy.length,bg);
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
