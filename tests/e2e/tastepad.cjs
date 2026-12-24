// The taste pad after a brew: a finger sliding over it scrolls the page (the dot stays), a tap on it moves the dot
// there, and a drag that starts on the dot moves the dot.
{const o=require('path').join(__dirname,'out');for(const d of ['','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1800);
await p.evaluate(()=>{openTimer(RECIPES.findIndex(r=>r.name==='Rao-style V60'))});await p.waitForTimeout(700);
await p.evaluate(()=>{TM.el=TM.total;done()});await p.waitForTimeout(900);
const cdp=await c.newCDPSession(p);
const st=()=>p.evaluate(()=>{const pad=document.querySelector('#timer .tm-pad'),r=pad.getBoundingClientRect(),d=pad.querySelector('.tm-pd').getBoundingClientRect(),sc=[document.scrollingElement,...document.querySelectorAll('#timer *')].find(e=>e.scrollTop>0);
  return{top:r.top,left:r.left,w:r.width,h:r.height,dx:d.left+d.width/2,dy:d.top+d.height/2,y:sc?sc.scrollTop:0,tt:(document.querySelector('[data-tt][aria-pressed="true"]')||{}).dataset?.tt||'',tb:(document.querySelector('[data-tb][aria-pressed="true"]')||{}).dataset?.tb||''}});
await p.evaluate(()=>document.querySelector('#timer .tm-pad').scrollIntoView({block:'center'}));await p.waitForTimeout(300);
let a=await st();
// A slide up from the pad's left side (away from the dot).
const sw=async(x,y,d)=>{await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y+d*i/12}]});await p.waitForTimeout(16)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500)};
// A finger sliding down from the pad's left side (away from the dot): the page scrolls back up.
await sw(Math.round(a.left+a.w*.25),Math.round(a.top+a.h*.3),200);
let s=await st();ok('sliding a finger over the pad scrolls the page',Math.abs(s.top-a.top)>100,{before:a.top,after:s.top});
ok('and leaves the taste unanswered',!s.tt&&!s.tb,s);
await p.evaluate(()=>document.querySelector('#timer .tm-pad').scrollIntoView({block:'center'}));await p.waitForTimeout(300);a=await st();
await p.touchscreen.tap(Math.round(a.left+a.w*.85),Math.round(a.top+a.h*.5));await p.waitForTimeout(500);
s=await st();ok('a tap on the right of the pad answers Bitter',s.tt==='bitter',s);
// Drag from the dot to the left.
a=await st();
await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.dx,y:a.dy}]});
for(let i=1;i<=10;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a.dx-i*(a.w*.07),y:a.dy}]});await p.waitForTimeout(16)}
await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500);
s=await st();ok('dragging the dot to the left answers Sour, and the page did not move',s.tt==='sour'&&Math.abs(s.top-a.top)<4,{a,s});
await p.screenshot({path:'shots/tastepad.png'});
ok('no errors',!errs.length,errs);await b.close()})();
