// QA (#502): the in-app edge swipe on a page opened inside a sheet (a coffee opened from its roastery). Let go half way and the sheet
// glides off to the right, then app.js:2788 runs `history.back(); set(0,0)`: the transform is cleared at once, but history.back() only
// draws the roastery on a later popstate. So the coffee you just swiped away snaps back to fill the screen, and stays there until the
// roastery is drawn over it with no motion (at 4x CPU: ~1.1 s, with a 964 ms frame; rec: inner-swipe50 contact sheet, frames 16-17).
// While you drag, the page showing under the sheet is Beans (under the whole sheet), not the roastery that back goes to.
// Expected: the coffee never comes back once swiped off; the roastery is what you see as it goes.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
const cdp=await c.newCDPSession(p);
await p.evaluate(()=>{showTab('beans');openRoaster(BEANS[0].roaster)});await p.waitForTimeout(1200);
await p.evaluate(()=>document.querySelector('#vd-in [data-bean]').click());await p.waitForTimeout(1500);
ok('a coffee is open over its roastery',await p.evaluate(()=>!!$('vd').dataset.bean&&VD_HIST.length>0));
// Every frame: where the sheet is, and whether it still shows the coffee.
await p.evaluate(()=>{window.F=[];const d=$('vd'),t0=performance.now();const t=()=>{F.push({t:Math.round(performance.now()-t0),x:Math.round(new DOMMatrix(getComputedStyle(d).transform).m41),coffee:!!d.dataset.bean,open:d.open});if(performance.now()-t0<3000)requestAnimationFrame(t)};requestAnimationFrame(t);
  // And every change to the sheet's position as the app makes it (a frame can be drawn after any task, and on a busy phone is).
  window.M=[];let off=false;new MutationObserver(()=>{const tf=d.style.transform;if(/translate3d\((3[89]\d|[4-9]\d\d)/.test(tf))off=true;if(off&&!tf&&d.open)M.push({coffee:!!d.dataset.bean})}).observe(d,{attributes:true,attributeFilter:['style']})});
// At 4x CPU, as a mid-range phone: the step back is drawn a frame or more after the sheet is put back.
await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:8,y:420}]});
for(let i=1;i<=12;i++){await p.waitForTimeout(40);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:8+187*i/12,y:420}]})}
await p.waitForTimeout(100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
await p.waitForTimeout(3200);await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
const M=await p.evaluate(()=>M);
ok('once swiped off, the sheet is never put back on screen still showing the coffee',!M.some(m=>m.coffee),M);
const F=await p.evaluate(()=>F),gone=F.findIndex(f=>f.x>=380),back=gone<0?[]:F.slice(gone).filter(f=>f.coffee&&f.x<20);
ok('the swipe took the sheet off the screen',gone>=0);
ok('and no frame drawn shows it back',!back.length,{framesCoffeeBackAtX0:back.length,from:back[0]&&back[0].t,to:back.length&&back[back.length-1].t});
ok('back went to the roastery',await p.evaluate(()=>$('vd').open&&!$('vd').dataset.bean));
await p.screenshot({path:'qa-innerswipe-end.png'});
ok('no errors',!errs.length,errs);await b.close()})();
