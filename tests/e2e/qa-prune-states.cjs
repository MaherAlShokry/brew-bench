// QA: states the build's dead-rule pruning (tools/cssdead.txt, since 6b8c92d) no longer styles, because the coverage run
// never put the app in them: a recipe saved with the bookmark (no longer lit), the Family tree with a family picked in its
// legend (the other families no longer fade), the coffee form with four origins (Add another origin stays on screen:
// its [hidden] rule is gone), the in-app camera (the viewfinder is a small unstyled video, the frame corners and shutter
// fall into the page), and the Top 5 picker's rows past the first screen (their content-visibility is gone).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce',permissions:['camera']});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
const close=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// 1. Save a recipe with the bookmark
await p.evaluate(()=>openRecipe(3));await p.waitForTimeout(1200);
const fb=async()=>p.evaluate(()=>{const e=document.querySelector('#vd .favbtn');return {pressed:e.getAttribute('aria-pressed'),col:getComputedStyle(e.querySelector('svg')).color,fill:getComputedStyle(e.querySelector('svg path')).fill}});
const f0=await fb();await p.evaluate(()=>document.querySelector('#vd .favbtn').click());await p.waitForTimeout(600);const f1=await fb();
ok('recipe: the bookmark, tapped, lights up to show the recipe is saved',f0.pressed==='false'&&f1.pressed==='true'&&(f0.col!==f1.col||f0.fill!==f1.fill),{before:f0,after:f1});
await p.screenshot({path:'qa-state-bookmark.png',clip:{x:0,y:0,width:360,height:120}});
await p.evaluate(()=>document.querySelector('#vd .favbtn').click());await close();await p.waitForTimeout(400);
// 2. The Family tree, one family picked
await p.evaluate(()=>{showTab('explore');showTab('history')});await p.waitForTimeout(1500);
await p.evaluate(()=>document.querySelectorAll('#treelegend>.tleg')[1].click());await p.waitForTimeout(800);
const tr=await p.evaluate(()=>{const t=document.getElementById('tree'),es=[...t.querySelectorAll('path.e')],on=es.filter(e=>e.classList.contains('on')),off=es.filter(e=>!e.classList.contains('on'));
  return {focus:t.classList.contains('focus'),on:on.length,off:off.length,offMax:Math.max(...off.map(e=>+getComputedStyle(e).opacity)),onMin:Math.min(...on.map(e=>+getComputedStyle(e).opacity))}});
ok('Family tree, a family picked: the other families\' branches fade (opacity under 0.2)',tr.focus&&tr.off>0&&tr.offMax<0.2,tr);
await p.screenshot({path:'qa-state-tree.png'});
// 3. A coffee with four origins
await p.evaluate(()=>openBeanEditor());await p.waitForTimeout(1200);
for(let i=0;i<4;i++){const has=await p.evaluate(()=>{const b=document.getElementById('be-addo');if(!b||b.hidden)return false;b.click();return true});if(!has)break;await p.waitForTimeout(700);
  await p.evaluate(i=>{const s=document.querySelector('dialog#selsheet[open]');if(!s)return;const o=[...s.querySelectorAll('[role=option],.selopt,button[data-v]')].filter(x=>x.offsetWidth)[i+3];if(o)o.click()},i);await p.waitForTimeout(700)}
const ad=await p.evaluate(()=>{const b=document.getElementById('be-addo');return {hidden:b.hidden,display:getComputedStyle(b).display,h:Math.round(b.getBoundingClientRect().height)}});
ok('coffee form, four origins: "Add another origin" goes (the most a blend takes)',ad.hidden&&ad.display==='none',ad);
await p.evaluate(()=>document.getElementById('be-addo').scrollIntoView({block:'center'}));await p.waitForTimeout(300);await p.screenshot({path:'qa-state-origins.png'});
await close();await p.waitForTimeout(400);
// 4. The in-app camera (a fake camera here)
await p.evaluate(()=>openCamera());await p.waitForTimeout(2500);
const cam=await p.evaluate(()=>{const c=document.querySelector('#vd .cam'),v=document.getElementById('cam-v'),w=document.querySelector('#vd .cam-view');if(!c)return null;const r=v.getBoundingClientRect(),q=w.getBoundingClientRect();
  return {open:document.getElementById('vd').open,cam:getComputedStyle(c).display,video:[Math.round(r.width),Math.round(r.height)],view:[Math.round(q.width),Math.round(q.height)],pos:getComputedStyle(v).position}});
ok('camera: the viewfinder fills the screen above the shutter bar (video as big as its view, view over 400 px tall)',!!cam&&cam.open&&cam.view[1]>400&&cam.video[1]>=cam.view[1]-2&&cam.video[0]>=cam.view[0]-2,cam);
await p.screenshot({path:'qa-state-camera.png'});await close();await p.waitForTimeout(600);
// 5. The Top 5 picker's rows past the first screen
await p.evaluate(()=>openTop3(new Date().getFullYear()));await p.waitForTimeout(1500);
const cv=await p.evaluate(()=>{const e=document.querySelector('#vd .t3list>.t3opt.cv');return e?getComputedStyle(e).contentVisibility:'no row'});
ok('Top 5 picker: rows past the first screen skip drawing while off screen (content-visibility auto)',cv==='auto',cv);
ok('no page errors',!errs.length,errs);await b.close()})();
