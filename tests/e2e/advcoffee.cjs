// A calendar door's coffee: the Advent tile reads "Door 1" with the calendar's name under it in whole words (it broke
// "INSPIRATIO / N COFFEE" mid-word); every diary moment is in view and none is cut, three to a row, at 360px; and its
// roastery and back returns to the coffee (it went straight back to the calendar), then back again to the calendar.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'Inspiration Coffee',year:2026,n:24,g:50,ts:Date.now()}]));
  localStorage.setItem('bb-beans',JSON.stringify([{id:'bean1',name:'',roaster:'The Barn',tried:'2026-11-30',bag:50,shelf:true,cal:{id:'cal1',d:1},diary:[],ts:Date.now()}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(2000);await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(700);
await p.tap('.adv-door[data-door="1"]');await p.waitForTimeout(1100);
let s=await p.evaluate(()=>{const t=[...document.querySelectorAll('#vd-in .bf')].find(x=>/Advent/.test(x.textContent));const v=t&&t.querySelector('b'),sub=v&&v.querySelector('.bf-sub');
  const words=sub?[...sub.textContent.split(' ')]:[];const r=document.createRange();let broken=false;
  if(sub){const tn=sub.firstChild;let i=0;for(const w of words){r.setStart(tn,i);r.setEnd(tn,i+w.length);if(r.getClientRects().length>1)broken=true;i+=w.length+1}}
  return{main:v&&v.firstChild.textContent,sub:sub&&sub.textContent,broken}});
ok('Advent tile: "Door 1", the calendar name under it, no word broken',s.main==='Door 1'&&s.sub==='INSPIRATION COFFEE'&&!s.broken,s);
s=await p.evaluate(()=>{const w=$('bd-write'),box=w.getBoundingClientRect();return [...w.querySelectorAll('[data-mom]')].map(x=>{const r=x.getBoundingClientRect();return{k:x.dataset.mom,in:r.left>=box.left&&r.right<=box.right,cut:x.scrollWidth>x.clientWidth+1,top:Math.round(r.top)}})});
ok('all six moments inside the box, none cut, in two rows',s.length===6&&s.every(x=>x.in&&!x.cut)&&new Set(s.map(x=>x.top)).size===2,s);
await p.fill('#bd-dt','Sweet and clean');await p.tap('#bd-dadd');await p.waitForTimeout(700);
ok('a note goes into the diary',await p.evaluate(()=>beanById('bean1').diary.length===1&&/Sweet/.test($('bd-tl').textContent)));
await p.evaluate(()=>{$('vd').scrollTop=0});await p.tap('#bd-ro');await p.waitForTimeout(800);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
s=await p.evaluate(()=>({bean:!!$('bd-write'),cal:!!document.querySelector('.adv-door'),advback:!!$('bd-advback')}));ok('back from its roastery: the coffee again (with its ‹ Calendar)',s.bean&&!s.cal&&s.advback,s);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
ok('back again: the calendar',await p.evaluate(()=>!!document.querySelector('.adv-door')&&$('vd').open));
ok('no errors',!errs.length,errs);await b.close()})();
