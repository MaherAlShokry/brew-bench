// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:392,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
// The tab bar: the open page is a pill with its name; the others are round buttons with only their marks. Tapping a
// tab moves the pill there at once, and nothing on the bar squashes or wobbles.
await p.click('[data-bn="beans"]');await p.waitForTimeout(500);
const r=await p.evaluate(()=>[...document.querySelectorAll('.bottomnav [data-bn]')].map(b=>{const rc=b.getBoundingClientRect(),sp=b.querySelector('span'),sv=b.querySelector('svg');
  return {k:b.dataset.bn,on:b.getAttribute('aria-current')==='true',w:Math.round(rc.width),h:Math.round(rc.height),lab:Math.round(sp.getBoundingClientRect().width),op:+getComputedStyle(sp).opacity,anim:getComputedStyle(sv).animationName,right:Math.round(rc.right)}}));
const on=r.filter(x=>x.on),off=r.filter(x=>!x.on);
ok('the open page is the only pill, with its name showing',on.length===1&&on[0].k==='beans'&&on[0].lab>20&&on[0].op===1,on);
ok('the others are round, with no names',off.every(x=>x.w===x.h&&x.lab===0),off);
ok('every tab the same height',r.every(x=>x.h===r[0].h),r.map(x=>x.h));
const iw=await p.evaluate(()=>innerWidth);ok('the bar fits the screen',Math.max(...r.map(x=>x.right))<=iw,r.map(x=>x.right));
ok('icons have no jelly animation',r.every(x=>x.anim==='none'));ok('no errors',!errs.length,errs);await b.close()})()
