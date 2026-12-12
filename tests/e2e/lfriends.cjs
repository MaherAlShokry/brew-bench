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
// Two views: Brews (each of you, everyone's brews) and Advent (the box, the brews from its doors); the choice is kept.
const sv=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),f=$('l-friends'),q=k=>f.querySelector('[data-frv="'+k+'"]');q('br').click();await w(150);
  const br={doors:f.querySelectorAll('.lgf-d').length,people:f.querySelectorAll('.lgf-p').length};q('adv').click();await w(150);
  const adv={doors:f.querySelectorAll('.lgf-d').length,people:f.querySelectorAll('.lgf-p').length,feed:f.querySelectorAll('.lgf-b').length,allDoor:[...f.querySelectorAll('.lgf-b')].every(b=>b.querySelector('.lg-chadv')),sel:q('adv').getAttribute('aria-selected'),kept:VW.frv};
  return{br,adv}});
ok('Friends switches between Brews and Advent, and remembers it',sv.br.doors===0&&sv.br.people>=3&&sv.adv.doors===24&&sv.adv.people===0&&sv.adv.feed>=3&&sv.adv.allDoor&&sv.adv.sel==='true'&&sv.adv.kept==='adv',sv);
const a=await p.evaluate(()=>{const f=$('l-friends'),vis=e=>!!(e&&e.getClientRects().length);const doors=f.querySelectorAll('.lgf-d').length,open=f.querySelectorAll('.lgf-d.on').length,dots=[...f.querySelectorAll('.lgf-d.on')].map(d=>d.querySelectorAll('.lgf-dp i').length);
  f.querySelector('[data-frv="br"]').click();return{shown:vis(f),hist:vis($('l-list')),ov:vis($('l-stats')),
  doors,open,dots,
  people:[...f.querySelectorAll('.lgf-p b')].map(b=>b.textContent).filter(t=>/^[A-Za-z]/.test(t)),feed:f.querySelectorAll('.lgf-b').length,rateRows:f.querySelectorAll('.lgf-b .lgf-me').length,advChip:f.querySelectorAll('.lgf-b .lg-chadv').length,
  tastes:[...f.querySelectorAll('.lgf-tt')].map(t=>t.textContent),pressed:document.querySelector('#l-tabs [data-lt="fr"]').getAttribute('aria-pressed')}});
ok('the Friends tab shows alone',a.shown&&!a.hist&&!a.ov&&a.pressed==='true',a);
ok('the advent calendar: every door, the opened ones filled, dots for who brewed them',a.doors===24&&a.open===3&&a.dots[0]===2&&a.dots[1]===2,a);
ok('each of you at a glance',a.people.includes('You')&&a.people.includes('Lina')&&a.people.includes('Omar'),a.people);
ok('everyone\'s brews, each friend\'s with your rating to give, advent coffees marked',a.feed>=10&&a.rateRows===2&&a.advChip>=3&&a.tastes.includes('Balanced')&&a.tastes.includes('Sour'),a);
const cl=await p.evaluate(()=>[...document.querySelectorAll('#l-friends *')].filter(e=>e.children.length===0&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).overflow!=='visible').map(e=>e.className));
// Everyone's brews, kept short: whose (a friend, or those you haven't rated) and by coffee (a line each, opening to its brews).
const fl=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),f=$('l-friends'),c=s=>f.querySelector(s);
  c('[data-fwho="Lina"]').click();await w(100);const lina=[...f.querySelectorAll('.lgf-feed .lgf-b')].map(b=>b.querySelector('.lgf-bw').textContent);
  c('[data-fwho="rate"]').click();await w(100);const rate=f.querySelectorAll('.lgf-feed .lgf-b .lgf-me').length===f.querySelectorAll('.lgf-feed .lgf-b').length&&f.querySelectorAll('.lgf-feed .lgf-b').length;
  c('[data-fwho=""]').click();await w(100);c('[data-fg="coffee"]').click();await w(100);const groups=f.querySelectorAll('.lgf-row>*').length,shut=f.querySelectorAll('.lgf-stk:not(.open)').length;
  c('[data-fstk]').click();await w(100);const opened=f.querySelectorAll('.lgf-stk.open .lgf-sq').length,kept=VW.frg;c('[data-fg="day"]').click();await w(100);
  return{lina,rate,groups,shut,opened,kept,days:f.querySelectorAll('.lgf-day').length}});
// An opened stack starts with its best brew: its settings, each of you with your average, and Brew it when it can be brewed again.
const sm=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),f=$('l-friends');FR_OPEN.clear();renderFriends();const k=[...f.querySelectorAll('[data-fstk]')].map(b=>b.dataset.fstk).find(x=>/ultimate|guji/i.test(x))||f.querySelector('[data-fstk]').dataset.fstk;
  FR_OPEN.add(k);renderFriends();await w(80);const st=[...f.querySelectorAll('.lgf-stk.open')][0],sum=st&&st.querySelector('.lgf-sum');
  const o={first:st&&st.firstElementChild.className,rows:sum?sum.querySelectorAll('.lgf-sumf>span').length:0,avgs:sum?sum.querySelectorAll('.lgf-sumr>span').length:0,best:st?st.querySelectorAll('.lgf-sq.best .lgf-bst').length:0};FR_OPEN.clear();renderFriends();return o});
ok('an opened stack leads with its best brew, settings and averages, and marks that brew',sm.first==='lgf-sum'&&sm.rows>=2&&sm.avgs>=1&&sm.best===1,sm);
ok('whose brews and by coffee keep a long feed short',fl.lina.length===1&&fl.lina[0]==='Lina'&&fl.rate===2&&fl.groups===3&&fl.shut>=2&&fl.opened>=2&&fl.kept==='coffee'&&fl.days>=2,fl);
ok('nothing cut at 320 px',!cl.length&&await p.evaluate(()=>document.documentElement.scrollWidth<=320),cl);
await p.evaluate(()=>{document.querySelectorAll('#l-friends [data-fstk]').forEach(b=>FR_OPEN.add(b.dataset.fstk));renderFriends()});await p.click('#l-friends .lgf-b .lgf-me [data-frate$=":4"]');await p.waitForTimeout(300);
const rt=await p.evaluate(()=>{const l=LOG.find(x=>x.by==='Lina');const pd=JSON.parse(localStorage.getItem('bb-pending')||'[]');
  return{mine:l.rates&&l.rates.sam&&l.rates.sam.s,pend:pd.some(x=>x.sub&&x.id===l.id+'/rates/sam'&&x.data&&x.data.s===4),lit:document.querySelectorAll('#l-friends .lgf-b .lgf-me')[0].querySelectorAll('button.on').length,
    shows:[...document.querySelectorAll('#l-friends .lgf-b')].some(b=>/Lina/.test(b.querySelector('.lgf-bw').textContent)&&b.querySelector('.lgf-me small').textContent==='Your rating')}});
ok('rating a friend\'s brew keeps yours on it, queued under it alone, and shows beside theirs',rt.mine===4&&rt.pend&&rt.lit===4&&rt.shows,rt);
await p.evaluate(()=>logTab('hi'));await p.waitForTimeout(300);
const h=await p.evaluate(()=>({adv:document.querySelectorAll('#l-track .lg-e.lg-adv').length,badge:document.querySelectorAll('#l-track .lg-adv .lg-adb').length,chip:document.querySelectorAll('#l-track .lg-adv .lg-chadv').length,rby:document.querySelectorAll('#l-track .lg-rby .lgf-av').length}));
ok('History marks advent coffees (door on the plate, a chip) and shows friends who rated a brew',h.adv>=3&&h.badge===h.adv&&h.chip===h.adv&&h.rby>=1,h);
await p.evaluate(()=>logTab('ov'));await p.waitForTimeout(300);
const o=await p.evaluate(()=>({adv:!!document.querySelector('#l-stats .lgf-adv'),days:document.querySelectorAll('#l-stats .lgc-d.adv').length}));
ok('Overview shows the advent calendar and marks the days you brewed from it',o.adv&&o.days>=1,o);
p=await open(false,392);
const n=await p.evaluate(()=>({inv:!!document.querySelector('#l-friends .lgf-inv [data-finvite]'),adv:!!document.querySelector('#l-friends .lgf-adv')}));
ok('with no friends yet: the calendar, and an invitation to share the log',n.inv&&n.adv,n);
ok('no page errors',!errs.length,errs);await b.close()})();
