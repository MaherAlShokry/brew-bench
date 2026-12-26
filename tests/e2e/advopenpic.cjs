// Opening an Advent calendar: its box photo goes in once, with the page, and is never swapped after (owner, Dec 22: "the
// moment I open the Advent calendar page, the whole page flickers, specifically the image of the box"). It used to show
// the list copy, then ~0.6 s later fade the full photo in over it as a new layer, which redrew the top of the page on a
// phone. The box photos are read in at start-up, so the full one is there for the first open.
// A photo that arrives late anywhere (a door's coffee not yet read in) fades in over its placeholder instead of the
// tile going blank first.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'The Barn',year:2026,n:24,g:50,img:true,ts:Date.now()}]));
  localStorage.setItem('bb-beans',JSON.stringify([{id:'bean1',name:'La Colina',roaster:'The Barn',origin:'guatemala',tried:'2026-12-01',bag:50,shelf:true,cal:{id:'cal1',d:1},diary:[],ts:Date.now()}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK);
// A 900px box photo, as the calendar editor stores it.
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=900;cv.height=675;const g=cv.getContext('2d');for(let i=0;i<40;i++){g.fillStyle='hsl('+(i*47%360)+',50%,45%)';g.fillRect((i*83)%900,(i*61)%675,220,180)}await BIMG.put('cal1',cv.toDataURL('image/jpeg',.85))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(7000);
ok('the box photo is read into memory at start-up',await p.evaluate(()=>!!BIMG.peek('cal1')));
await p.evaluate(()=>{showTab('beans')});await p.waitForTimeout(1200);
await p.evaluate(()=>{window.__IN=[];new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.tagName==='IMG'&&n.closest&&n.closest('.adv-hero'))__IN.push(n.className)}).observe(document.body,{subtree:true,childList:true})});
await p.evaluate(()=>document.querySelector('.adv-card').scrollIntoView({block:'center'}));await p.waitForTimeout(300);
await p.tap('.adv-card');await p.waitForTimeout(1800);
const r=await p.evaluate(()=>{const h=document.querySelector('#vd-in .adv-hero'),im=h&&h.querySelectorAll(':scope>img');return {ins:__IN,n:im?im.length:-1,w:im&&im[0]?im[0].naturalWidth:0}});
ok('the box photo goes in once, at full size, and is not swapped after the page opens',r.ins.length===1&&!/\bhi\b/.test(r.ins[0])&&r.n===1&&r.w===900,r);
// A late photo: the placeholder stays until the photo has faded in; one there from the start never shows its placeholder.
const ph=await p.evaluate(async()=>{const host=document.createElement('div');host.innerHTML='<span class="bpic" style="width:80px;height:80px"><span class="bph">x</span></span><span class="bpic has" style="width:80px;height:80px"><span class="bph">x</span></span>';document.body.append(host);
  const [late,early]=host.querySelectorAll('.bpic');await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const e0=getComputedStyle(early.firstChild).display;
  late.classList.add('has');const d0=getComputedStyle(late.firstChild).display;await new Promise(r=>setTimeout(r,600));const d1=getComputedStyle(late.firstChild).display;host.remove();return {early:e0,lateNow:d0,lateAfter:d1}});
ok('a late photo fades in over its placeholder; the placeholder goes once it has',ph.lateNow!=='none'&&ph.lateAfter==='none'&&ph.early==='none',ph);
ok('no page errors',errs.length===0,errs);await b.close()})();
