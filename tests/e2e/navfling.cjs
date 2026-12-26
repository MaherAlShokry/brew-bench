// A tab on the bottom bar always takes on the first tap (owner, Dec 22: "sometimes it doesn't register my clicks and I
// have to repeat the clicks"). On a phone, a tap while the page is still gliding from a scroll is spent stopping the
// glide: the browser sends the touch but no click. The bar doesn't scroll, so a clean tap there is a tab change.
// Here the phone's dropped click is played as a press and lift with no click after; a normal tap still changes tab once.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(1500);
const cur=()=>p.evaluate(()=>document.querySelector('main section.pgon').id);
const lift=id=>p.evaluate(id=>{const btn=document.querySelector('.bottomnav [data-bn="'+id+'"]'),r=btn.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,o={bubbles:true,cancelable:true,composed:true,isPrimary:true,pointerId:7,pointerType:'touch',clientX:x,clientY:y,button:0};
  const t=document.elementFromPoint(x,y);t.dispatchEvent(new PointerEvent('pointerdown',o));t.dispatchEvent(new PointerEvent('pointerup',Object.assign({},o,{button:0})))},id);
for(const id of ['explore','beans','settings']){await lift(id);await p.waitForTimeout(700);const now=await cur();ok('a tap with its click dropped still opens '+id,now===id||id==='explore'&&/explore|map/.test(now),now)}
// A normal tap: one tab change, not two (the click arrives, so the stand-in stays quiet).
await p.evaluate(()=>{window.__N=0;const f=showTab;showTab=function(){__N++;return f.apply(this,arguments)}});
await p.tap('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(700);
const n=await p.evaluate(()=>__N);ok('a normal tap changes tab once',n===1&&await cur()==='recipes',{calls:n,page:await cur()});
// A press on a coffee card that turns out to be a scroll-stop is left alone (only the bar stands in for a dropped click).
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const card=document.querySelector('#beans [data-bean]');if(!card)return 'none';const b=card.getBoundingClientRect(),x=b.x+b.width/2,y=b.y+Math.min(b.height/2,40),o={bubbles:true,cancelable:true,composed:true,isPrimary:true,pointerId:8,pointerType:'touch',clientX:x,clientY:y,button:0};
  const t=document.elementFromPoint(x,y);t.dispatchEvent(new PointerEvent('pointerdown',o));t.dispatchEvent(new PointerEvent('pointerup',o));return 'sent'});
await p.waitForTimeout(500);ok('a scroll-stopping touch on the page opens nothing',r==='none'||!(await p.evaluate(()=>$('vd').open)),r);
ok('no page errors',errs.length===0,errs);await b.close()})();
