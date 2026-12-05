// The calendar's taps (from a screen recording): after a door's coffee and back, a tap on the calendar's photo or on
// plain text opened door 1's coffee again (the sheet still carried that coffee's id, so "a coffee was tapped" matched
// every tap); back swiped from a door's coffee showed the whole sheet shrinking as if closing (a faded copy of the
// calendar), when it only goes back a page. Back from Door N's editor keeps the calendar where it was.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
 localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'The Barn',year:2026,n:24,g:50,img:true,ts:Date.now()}]));
 const mk=(d,r)=>({id:'adv'+d+'yyyy',name:'C'+d,roaster:'The Barn',origin:'kenya',tried:'2026-12-0'+d,bag:50,rating:r,cal:{id:'cal1',d},diary:[],ts:Date.now()+d});
 localStorage.setItem('bb-beans',JSON.stringify([mk(1,5),mk(2,4),mk(3,4.5),mk(4,3.5)]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=cv.height=200;const x=cv.getContext('2d');x.fillStyle='#38f';x.fillRect(0,0,200,200);await BIMG.put('cal1',cv.toDataURL('image/jpeg'))});await p.reload();await p.waitForTimeout(1500);
const title=()=>p.evaluate(()=>$('vd').open?$('vd-title').textContent:'closed');
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(700);await p.tap('.adv-card');await p.waitForTimeout(800);
await p.tap('.adv-door[data-door="1"]');await p.waitForTimeout(900);ok('door 1 opens its coffee',await title()==='C1');
ok('back swiped from it: no shrinking preview of the whole sheet',await p.evaluate(()=>{window.bbBackStart('left');window.bbBackMove(.5);const on=$('vd').classList.contains('bk-drag');window.bbBackCancel();return !on}));
await p.evaluate(()=>window.bbBack());await p.waitForTimeout(900);ok('back: the calendar',await title()==='INSPIRATION COFFEE');
await p.tap('.adv-hero');await p.waitForTimeout(800);ok('a tap on the calendar\'s photo opens nothing',await title()==='INSPIRATION COFFEE',await title());
await p.tap('#vd-in .adv-score');await p.waitForTimeout(800);ok('nor a tap on its rating',await title()==='INSPIRATION COFFEE',await title());
await p.evaluate(()=>document.querySelector('.adv-door[data-door="5"]').scrollIntoView({block:'center'}));await p.waitForTimeout(300);const y0=await p.evaluate(()=>$('vd').scrollTop);
await p.tap('.adv-door[data-door="5"]');await p.waitForTimeout(900);ok('door 5 opens its editor',/Door 5/.test(await title()));
await p.evaluate(()=>window.bbBack());await p.waitForTimeout(1500);const y1=await p.evaluate(()=>$('vd').scrollTop);
ok('back: the calendar, still at the doors',await title()==='INSPIRATION COFFEE'&&Math.abs(y1-y0)<120,{y0,y1});
await p.tap('.adv-door[data-door="2"]');await p.waitForTimeout(900);ok('another door still opens its coffee',await title()==='C2');
ok('no errors',!errs.length,errs);await b.close()})();
