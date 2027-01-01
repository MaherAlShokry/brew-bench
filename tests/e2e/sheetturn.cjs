// A page turned inside the sheet (an Advent door's coffee, and back to the calendar) animates, and once it has settled
// the phone has nothing to redraw: no drawing layer is added or dropped while the page sits still. A layer made just for
// the turn and dropped as it ended made the phone redraw the whole page, and it showed blank parts for a frame (the
// flicker in the owner's recording, 0.3-0.6 s after each turn). The door also answers the tap first (it presses in).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
(async()=>{const b=await chromium.launch();const errs=[];const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1');
  const B=JSON.parse(localStorage.getItem('bb-beans')||'[]');B.slice(0,10).forEach((b,i)=>b.cal={id:'cal1',d:i+1});localStorage.setItem('bb-beans',JSON.stringify(B));
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'Inspiration Coffee',year:2026,n:24,g:50,ts:Date.now()}]))}
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(2500);await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);
const cdp=await c.newCDPSession(p);await cdp.send('LayerTree.enable');let ev=[];cdp.on('LayerTree.layerTreeDidChange',e=>ev.push([Date.now(),(e.layers||[]).filter(l=>l.drawsContent&&l.width*l.height>2000).map(l=>l.layerId).sort().join()]));
// Layer changes between `from` and `to` ms after the action (the turn itself may change layers; a page at rest may not).
const rest=async(fn,from,to)=>{await p.waitForTimeout(300);ev=[];const t0=Date.now();await fn();await p.waitForTimeout(to+100);let last=null,n=0;for(const [t,k] of ev){if(t-t0>=from&&t-t0<=to&&last!==null&&k!==last)n++;last=k}return n};
await rest(()=>p.evaluate(()=>openCal('cal1')),0,1400);
// The door presses in at once.
await p.evaluate(()=>{const d=document.querySelector('.adv-door[data-door="2"]');addEventListener('click',()=>requestAnimationFrame(()=>{window.__pressed=d.isConnected&&d.classList.contains('opening')}),{once:true})});
await p.tap('.adv-door[data-door="2"]');await p.waitForFunction(()=>window.__pressed!==undefined,null,{timeout:3000});const pressed=await p.evaluate(()=>window.__pressed);
ok('a door answers the tap first (it presses in before its coffee opens)',pressed);await p.waitForTimeout(1500);await p.evaluate(()=>history.back());await p.waitForTimeout(1500);
let turned=false;const n1=await rest(async()=>{await p.tap('.adv-door[data-door="3"]');turned=await p.evaluate(()=>new Promise(r=>{const t0=performance.now(),f=()=>{if($('vd').getAnimations().some(a=>a.playState==='running'))return r(true);if(performance.now()-t0>900)return r(false);requestAnimationFrame(f)};f()}))},500,1500);
ok('the coffee opened from a door turns in (the sheet animates)',turned);
ok('after the turn, the coffee page has no layer added or dropped while it sits still',n1===0,{changes:n1});
ok('the coffee page shows with its way back to the calendar',await p.evaluate(()=>!!$('bd-advback')));
const n2=await rest(()=>p.evaluate(()=>history.back()),500,1500);
ok('back on the calendar, no layer is added or dropped while it sits still',n2===0,{changes:n2});
ok('back returns to the calendar',await p.evaluate(()=>!!document.querySelector('.adv-door')));
ok('no errors',!errs.length,errs);await b.close()})();
