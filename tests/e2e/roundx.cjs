// Round X fixes, as the user reported them on the phone:
// - A coffee's photo: tapping it stays on the coffee (it opened the map); it runs down to the name bar (no fade gap).
// - Explore's pages have no strip of Explore's parts at the top (the hub's cards are the way in).
// - The diary's "About" coffee photo stays round beside a long name.
// - A coffee's process and roast tiles sit side by side.
// - Your best brew is a card like the page's others: icon tiles for the settings.
// - List photos are made sharp enough for a card two columns wide.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:320,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
// A big photo for the first coffee (1200 px wide), so the hero and the list copy can be checked.
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=1200;cv.height=900;const x=cv.getContext('2d');x.fillStyle='#7a4a2a';x.fillRect(0,0,1200,900);x.fillStyle='#f3e3c8';x.fillRect(300,100,600,700);
  await BIMG.put(BEANS[0].id,cv.toDataURL('image/jpeg',.8));BEANS[0].img=true;BEANS[0].roast='medium';BEANS[0].process=BEANS[0].process||Object.keys(PROCESSES)[0];
  BEANS[0].variety=Object.keys(VBY).find(k=>VBY[k].name.length>18)||BEANS[0].variety;saveBeans()});
await p.reload();await p.waitForTimeout(1500);
// The photo
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1200);
const hero=await p.evaluate(()=>{const band=document.querySelector('#vd .bp-hero>.bp-band'),cap=document.querySelector('#vd .bp-hero .bd-cap');const a=band.getBoundingClientRect(),q=cap.getBoundingClientRect();
  const fade=parseFloat(getComputedStyle(band,'::after').height);return {photo:band.classList.contains('bn-photo'),gap:Math.round(q.top-a.bottom),fade,o:band.hasAttribute('data-o')}});
ok('Coffee photo: runs down to the name bar (the bar sits on it), with only a short fade at the foot',hero.photo&&hero.gap<0&&hero.fade<=64&&!hero.o,hero);
await p.tap('#vd .bp-hero>.bp-band',{position:{x:160,y:140}});await p.waitForTimeout(900);
const tap=await p.evaluate(()=>({vd:$('vd').open,tab:curSec().id}));
ok('Tapping a coffee\'s photo stays on the coffee (no map)',tap.vd&&tap.tab!=='map',tap);
// Process and roast side by side; the best brew card
const tiles=await p.evaluate(()=>{const g=document.querySelector('#vd .bfacts.bd-tiles');const f=k=>[...g.children].find(e=>(e.querySelector('small')||{}).textContent===k);const a=f('Process'),r=f('Roast');
  return a&&r?{same:Math.abs(a.getBoundingClientRect().top-r.getBoundingClientRect().top)<2,half:r.getBoundingClientRect().width<g.getBoundingClientRect().width*.7}:null});
ok('A coffee\'s process and roast tiles sit side by side',!!tiles&&tiles.same&&tiles.half,tiles);
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const best=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));const bn=BEANS.find(x=>bestBrewFor(x.id));if(!bn)return {none:true};openBean(bn.id);await w(900);
  const c=document.querySelector('#vd .bd-best');const r={card:!!c&&c.classList.contains('bb2'),tiles:c?c.querySelectorAll('.bb2-t').length:0,icons:c?c.querySelectorAll('.bb2-t i svg').length:0};document.querySelectorAll('dialog[open]').forEach(d=>d.close());return r});
ok('Your best brew: a card with an icon tile for each setting',best.none||best.card&&best.tiles>=2&&best.icons===best.tiles,best);
// Explore's pages: no strip of its parts
const strips=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),o=[];for(const k of XPARTS){showTab(k);await w(200);if(document.querySelector('#'+k+'>.xtabs [data-xt]'))o.push(k)}showTab('dial');return o});
ok('Explore\'s pages have no strip of Explore\'s parts at the top',!strips.length,strips);
// The diary's coffee
const dy=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));BEANS[0].name='Bani Ofair Carbonic Honey Special Lot';BEANS[0].shelf=true;saveBeans();DYB=BEANS[0].id;goTab('beans');BVIEW='diary';BDIRTY.add('diary');renderBeanViews();await w(800);
  const pl=document.querySelector('#dy-beans .dyp-sel .dyb-pl');if(!pl)return null;const r=pl.getBoundingClientRect();return {w:Math.round(r.width),h:Math.round(r.height)}});
ok('Diary: the coffee you write about keeps a round photo beside a long name (320 px)',!!dy&&dy.w===dy.h,dy);
// Writing in the diary with the keyboard up (the screen made shorter): the note sits under the pinned strip and Add is
// in sight; switching the moment keeps it so.
await p.evaluate(()=>{const t=$('dy-dt');t.scrollIntoView({block:'center'})});await p.waitForTimeout(300);await p.tap('#dy-dt');await p.waitForTimeout(100);
await p.setViewportSize({width:320,height:460});await p.waitForTimeout(1100);
const kbm=()=>p.evaluate(()=>{const t=$('dy-dt').getBoundingClientRect(),v=$('bg-views').getBoundingClientRect(),a=$('dy-dadd').getBoundingClientRect();return {top:Math.round(t.top),strip:Math.round(v.bottom),add:Math.round(a.bottom),vh:innerHeight,kb:document.documentElement.classList.contains('kbup')}});
const k1=await kbm();await p.tap('#dy-write [data-mom]:nth-child(4)');await p.waitForTimeout(900);const k2=await kbm();
ok('Diary with the keyboard up: the note below the pinned strip, Add in sight, steady when the moment changes',[k1,k2].every(k=>k.kb&&k.top>=k.strip+4&&k.add<=k.vh)&&Math.abs(k1.top-k2.top)<=4,{k1,k2});
await p.evaluate(()=>document.activeElement&&document.activeElement.blur());await p.setViewportSize({width:320,height:800});await p.waitForTimeout(500);
// The list copy of a photo
const th=await p.evaluate(async()=>{const u=await BIMG.thumb(BEANS[0].id);if(!u)return null;const i=new Image();await new Promise(r=>{i.onload=r;i.src=u});return Math.max(i.width,i.height)});
ok('List photos are made at 720 px (sharp on a card two columns wide)',th===720,th);
// A coffee opened from its roastery, scrolled: the back pill folds to a round arrow beside the name
const hd=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));const bn=BEANS.find(x=>x.roaster);openRoasterNow(bn.roaster);await w(900);
  const card=document.querySelector('#vd [data-bean]:not(#vd)');if(!card)return null;card.click();await w(1100);const v=$('vd');v.scrollTop=900;await w(700);
  const h=document.querySelector('#vd .vd-head'),bk=h.querySelector(':scope>.vd-back'),t=h.querySelector('.bd-mtitle');if(!bk||!t)return {none:true,named:h.classList.contains('named')};
  const a=bk.getBoundingClientRect(),c=t.getBoundingClientRect();const r={named:h.classList.contains('named'),bw:Math.round(a.width),gap:Math.round(c.left-a.right)};document.querySelectorAll('dialog[open]').forEach(d=>d.close());return r});
ok('A coffee from its roastery, scrolled: the back button never runs into the name',!!hd&&!hd.none&&hd.named&&hd.gap>=4&&hd.bw<=44,hd);
// The freezer
const fz=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));const bn=BEANS.find(x=>x.shelf&&x.roastDate);bn.frz=null;saveBeans();openBean(bn.id);await w(900);
  const top=()=>Math.round(document.querySelector('#vd .fr2-line').getBoundingClientRect().top),c0=document.querySelector('#vd .bd-fresh').getBoundingClientRect().height;$('bd-frz').click();await w(600);
  const st=document.querySelector('#vd .fr2.frz .fr2-st'),bg=st?getComputedStyle(st).backgroundColor:'',chip=!!document.querySelector('#vd .fr2-chip.fr2-fz'),row=!!document.querySelector('#vd .fr2-meta');
  const c1=document.querySelector('#vd .bd-fresh').getBoundingClientRect().height;$('bd-frz').click();await w(400);document.querySelectorAll('dialog[open]').forEach(d=>d.close());return {bg,chip,row,grow:Math.round(c1-c0)}});
ok('Freezing a bag: a solid icy pill, how long as a chip, and the card doesn\'t grow',fz.bg==='rgb(78, 143, 186)'&&fz.chip&&!fz.row&&Math.abs(fz.grow)<=2,fz);
// Your profile with a photo: a short strip at the top and the photo sharp on the card
const me=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));const cv=document.createElement('canvas');cv.width=cv.height=384;cv.getContext('2d').fillRect(0,0,384,384);
  const P=Object.assign({nick:'Tester',name:'',since:Date.now(),av:{e:'',c:'#7a4a2a'}},PROFILE||{});P.photo=cv.toDataURL('image/jpeg',.8);saveProfile(P);openMe();await w(900);
  const nc=document.querySelector('#vd .mx-nc'),ph=document.querySelector('#vd .mx-ph'),face=document.querySelector('#vd .mx-card>.mx-face'),h=nc&&nc.querySelector('h2'),pr=ph.getBoundingClientRect(),cr=nc.getBoundingClientRect(),r={over:Math.round(pr.bottom-cr.top),face:face?face.getBoundingClientRect().width:0,sharp:getComputedStyle(ph).filter==='none',glass:getComputedStyle(nc).backdropFilter!=='none',line:h.getClientRects().length===1&&h.offsetHeight<parseFloat(getComputedStyle(h).fontSize)*1.6};document.querySelectorAll('dialog[open]').forEach(d=>d.close());return r});
ok('Profile with a photo: the photo sharp across the top, your name on one line on a frosted card over its foot, no round face',me.over>40&&me.face===0&&me.sharp&&me.glass&&me.line,me);
ok('no errors',!errs.length,errs);await b.close()})();
