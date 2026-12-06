// The brew log's Friends tab: your advent calendar door by door (who brewed each door's coffee), each of you at a
// glance, and the same coffee brewed by you and a friend side by side, with Compare opening the two brews.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(friends,w)=>{const c=await b.newContext({viewport:{width:w,height:800}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(F=>{const y=new Date().getFullYear();localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1x2345',name:'Advent of Origins',roaster:'Archers',year:y,n:24,g:20,ts:Date.now()}]));
    const bs=JSON.parse(localStorage.getItem('bb-beans'));['guj1x2345','kar1x2345','aji1x2345'].forEach((id,i)=>{bs.find(x=>x.id===id).cal={id:'cal1x2345',d:i+1}});localStorage.setItem('bb-beans',JSON.stringify(bs));
    if(!F)return;localStorage.setItem('bb-syncdb','http://localhost:1');localStorage.setItem('bb-group',JSON.stringify({code:'ABCD-EFGH'}));localStorage.setItem('bb-name','Sam');
    const lg=JSON.parse(localStorage.getItem('bb-log'));lg.forEach(l=>{if(!l.by)l.by='Sam'});const t=Date.now();
    lg.push({id:'fr1abc',by:'Lina',coffee:'Guji Hambela',stars:5,taste:'good',settings:'15g : 250g',brewer:'v60',ts:t-36e5,date:new Date(t-36e5).toISOString().slice(0,10)});
    lg.push({id:'fr2abc',by:'Omar',coffee:'Karimukui AA',stars:3,taste:'sour',settings:'18g : 300g',brewer:'origami',ts:t-72e5,date:new Date(t-72e5).toISOString().slice(0,10)});
    lg.sort((a,b)=>b.ts-a.ts);localStorage.setItem('bb-log',JSON.stringify(lg))},friends);
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.evaluate(()=>{showTab('log');logTab('fr')});await p.waitForTimeout(700);return p};
let p=await open(true,320);
const a=await p.evaluate(()=>{const f=$('l-friends'),vis=e=>!!(e&&e.getClientRects().length);return{shown:vis(f),hist:vis($('l-list')),ov:vis($('l-stats')),
  doors:f.querySelectorAll('.lgf-d').length,open:f.querySelectorAll('.lgf-d.on').length,dots:[...f.querySelectorAll('.lgf-d.on')].map(d=>d.querySelectorAll('.lgf-dp i').length),
  people:[...f.querySelectorAll('.lgf-p b')].map(b=>b.textContent).filter(t=>/^[A-Za-z]/.test(t)),same:[...f.querySelectorAll('.lgf-c .lgf-ct b')].map(b=>b.textContent),
  tastes:[...f.querySelectorAll('.lgf-tt')].map(t=>t.textContent),pressed:document.querySelector('#l-tabs [data-lt="fr"]').getAttribute('aria-pressed')}});
ok('the Friends tab shows alone',a.shown&&!a.hist&&!a.ov&&a.pressed==='true',a);
ok('the advent calendar: every door, the opened ones filled, dots for who brewed them',a.doors===24&&a.open===3&&a.dots[0]===2&&a.dots[1]===2,a);
ok('each of you at a glance',a.people.includes('You')&&a.people.includes('Lina')&&a.people.includes('Omar'),a.people);
ok('the same coffee brewed by you and a friend, side by side with the taste',a.same.includes('Guji Hambela')&&a.same.includes('Karimukui AA')&&a.tastes.includes('Balanced')&&a.tastes.includes('Sour'),a);
const cl=await p.evaluate(()=>[...document.querySelectorAll('#l-friends *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').map(e=>e.className));
ok('nothing cut at 320 px',!cl.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=320),cl);
await p.click('#l-friends [data-fcmp]');await p.waitForTimeout(700);
const cm=await p.evaluate(()=>({open:$('vd').open,txt:$('vd-in').textContent}));
ok('Compare opens the two brews',cm.open&&/Guji Hambela/.test(cm.txt),cm.open);
p=await open(false,392);
const n=await p.evaluate(()=>({inv:!!document.querySelector('#l-friends .lgf-inv [data-finvite]'),adv:!!document.querySelector('#l-friends .lgf-adv')}));
ok('with no friends yet: the calendar, and an invitation to share the log',n.inv&&n.adv,n);
ok('no page errors',!errs.length,errs);await b.close()})();
