// A coffee's page compares your cups with its bag: a small wheel of every note tasted across its brews, the bag's notes
// marked found / close / not yet, and what else you keep tasting. Without tasted brews it shows the bag's notes as before.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
 localStorage.setItem('bb-beans',JSON.stringify([{id:'cvb1xxxx',name:'Kochere',roaster:'R',flavours:'Jasmine, Orange, Peach, Honey',tried:'2026-12-01',bag:250,shelf:true,diary:[],ts:Date.now()},
   {id:'cvb2xxxx',name:'Other',roaster:'R',flavours:'Peach',tried:'2026-12-01',bag:250,shelf:true,diary:[],ts:Date.now()}]));
 localStorage.setItem('bb-log',JSON.stringify([{id:'c1',ts:Date.now(),date:'',coffee:'Kochere',stars:4,beanId:'cvb1xxxx',fl:[['floral.floral.jasmine',3],['fruity.citrus-fruit.lemon',2],['nutty-cocoa.cocoa.dark-chocolate',2]]},
   {id:'c2',ts:Date.now()-1e3,date:'',coffee:'Kochere',stars:3,snap:{b:'v60',bean:{id:'cvb1xxxx',name:'Kochere'}},fl:[['floral.floral.jasmine',2],['sweet.brown-sugar.honey',2]]}]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('beans');openBean('cvb1xxxx')});await p.waitForTimeout(900);
const r=await p.evaluate(()=>{const e=document.querySelector('#vd-in .cv3'),q=[...document.querySelectorAll('#vd-in .bd-nc')],w=q[0]&&[...q[0].children];return e&&{t:e.innerText.replace(/\s+/g,' '),wheel:!!e.querySelector('.cv3-w>*'),
  st:w.map(c=>c.className.replace(/.*nt-/,'')),words:w.map(x=>x.querySelector('small').textContent),also:q[1]&&q[1].previousElementSibling.textContent+' '+q[1].innerText.replace(/\s+/g,' '),
  // Every row of cards runs from edge to edge, four notes too.
  edge:q.map(g=>{const G=g.getBoundingClientRect(),y=new Map();[...g.children].forEach(c=>{const r=c.getBoundingClientRect(),k=Math.round(r.top),v=y.get(k)||[1e9,0];y.set(k,[Math.min(v[0],r.left),Math.max(v[1],r.right)])});return [...y.values()].every(([a,b])=>Math.abs(a-G.left)<1&&Math.abs(b-G.right)<1)})}});
ok('the card counts brews from both kinds of link and draws a wheel',r&&/From 2 brews/.test(r.t)&&r.wheel,r);
ok('bag notes: jasmine and honey found, orange close (lemon), peach not yet',r&&r.st.join()==='hit,near,miss,hit',r);
ok('and each says so in words',r&&r.words.join()==='Found,Close,Not yet,Found',r);
ok('what else you taste: dark chocolate',r&&/Also in your cup Dark chocolate/i.test(r.also),r);
ok('the note cards fill every row',r&&r.edge.every(Boolean),r);
await p.evaluate(()=>{openDialogs(1).forEach(d=>d.close());openBean('cvb2xxxx')});await p.waitForTimeout(800);
ok('a coffee with no tasted brews keeps its plain tasting notes',await p.evaluate(()=>!document.querySelector('#vd-in .cv3')&&/Tasting notes/i.test($('vd-in').innerText)));
const c=await p.evaluate(()=>{const x=document.createElement('canvas').getContext('2d');x.fillStyle=getComputedStyle(document.querySelector('#vd-in .bd-nc .vx-nt')).backgroundColor;x.fillRect(0,0,1,1);return [...x.getImageData(0,0,1,1).data]});
ok('a peach card is orange, as on the wheel, not red',c[1]>45&&c[0]>c[1]&&c[1]>c[2],c);
ok('no errors',!errs.length,errs);await b.close()})();
