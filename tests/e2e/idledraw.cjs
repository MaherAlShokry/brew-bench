// The blocks a page skips drawing until you scroll to them (content-visibility:auto) are drawn in quiet moments once it's
// open (cvDrawIdle), so the first scroll has nothing left to build. Checked here: every one on the pages that have them is
// drawn a few seconds after opening, Varieties' late families included, and the rules are read in short batches.
// Also: no Explore page is wider than a 320 px phone (Processes' pills carried hidden text past the
// edge, and the whole page slid sideways).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async w=>{const c=await b.newContext({viewport:{width:w,height:740},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2000);return p};
// Blocks on the page (not in a hidden view) whose contents are still skipped.
const skipped=(p,id)=>p.evaluate(id=>[...document.getElementById(id).querySelectorAll('*')].filter(e=>{const f=e.firstElementChild;return f&&e.checkVisibility()&&f.checkVisibility()&&!f.checkVisibility({contentVisibilityAuto:true})&&getComputedStyle(e).contentVisibility==='auto'}).length,id);
const [p,q,z]=await Promise.all([open(390),open(320),open(390)]);
await Promise.all([(async()=>{
  // Left a moment after it opened, a page is finished off it: coming back, nothing is left to draw (it was ~500 elements in the second
  // frame of the visit). Drawn anew while that runs (a filter cleared), the new cards get their turn too.
  const back=async id=>{let n=-1;for(let t=0;t<40&&n;t++){await z.waitForTimeout(500);n=await z.evaluate(id=>{const s=$(id);s.classList.add('warm');try{return [...s.querySelectorAll(cvSel()||'x')].filter(e=>e.firstElementChild&&!e.closest('[hidden]')&&e.checkVisibility()&&getComputedStyle(e).contentVisibility==='auto').length+s.querySelectorAll('.cvhold').length}finally{s.classList.remove('warm')}},id)}return n};
  await z.evaluate(async()=>{showTab('process');await new Promise(r=>setTimeout(r,150));showTab('dial')});const a=await back('process');ok('a page you leave at once is finished in quiet moments',a===0,a);
  await z.evaluate(async()=>{showTab('process');await new Promise(r=>setTimeout(r,150));showTab('dial');renderProcesses()});const b2=await back('process');ok('and so is one drawn anew meanwhile',b2===0,b2);
})(),(async()=>{
  for(const id of ['recipes','variety','process','champs']){await p.evaluate(id=>showTab(id),id);let n=-1;for(let t=0;t<30&&n;t++){await p.waitForTimeout(500);n=await skipped(p,id)}ok(id+': everything is drawn in quiet moments',n===0,n)}
  const r=await p.evaluate(()=>{const was=CV_SEL;CV_SEL=null;CV_H=null;let n=0,s;while((s=cvSel())==null&&n<500)n++;return {batches:n+1,same:s===was,rules:s.split(',').length}});
  ok('the skippable blocks are found from the stylesheet, a batch at a time',r.batches>1&&r.same&&r.rules>10,r);
})(),(async()=>{const wide=[];
  for(const id of ['explore','map','variety','process','champs','tech','history','words','flow','wheel','gear']){await q.evaluate(id=>showTab(id),id);await q.waitForTimeout(600);const o=await q.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth);if(o>0)wide.push([id,o])}
  ok('no Explore page is wider than a 320 px phone',!wide.length,wide)})()]);
ok('no page errors',!errs.length,errs);await b.close()})();
