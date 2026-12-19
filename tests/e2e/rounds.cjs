// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Round S fixes, as the user reported them on the phone:
// - Each brewer you can pick has its own drawing (no two listed brewers share one).
// - Your gear in dark mode: the brewer drawings read against their tiles.
// - The Brew page: two shortcuts, three numbered steps, and a setup card's settings open right under its own row.
// - New content: two drippers with recipes, Burai and Bernardina, the rooftop natural; many more trophies, seasonal ones too.
// - Explore: coming back to a page starts it fresh (search, filters, swiped strips, the picked origin, the map's zoom).
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
// Brewer drawings
const br=await p.evaluate(()=>{const ks=Object.keys(BREWERS).filter(LISTED),seen={},dup=[];for(const k of ks){const a=brewArt(k);if(seen[a])dup.push(seen[a]+'='+k);else seen[a]=k}return{n:ks.length,dup}});
ok('Brewers: each listed brewer has its own drawing',br.n>15&&!br.dup.length,br);
// New content and trophies
const ct=await p.evaluate(()=>({br:['staggxf','binocular'].every(k=>BREWERS[k]&&RECIPES.some(r=>r.b===k)),v:['burai','bernardina'].every(k=>vById(k)),
  o:O.yemen.vars.includes('burai')&&O.elsalvador.vars.includes('bernardina'),p:!!PROCESSES.rooftop,n:TROPHIES.length,ids:new Set(TROPHIES.map(t=>t[0])).size,
  descs:new Set(TROPHIES.map(t=>t[2])).size,ny:seasonNow(new Date('2027-01-01T12:00')).some(t=>t.id==='newyear'),ln:seasonNow(new Date('2026-12-21T12:00')).some(t=>t.id==='longnight'),
  ld:seasonNow(new Date('2027-06-21T12:00')).some(t=>t.id==='longday'),bl:seasonNow(new Date('2027-04-10T12:00')).some(t=>t.id==='bloom')}));
ok('New drippers with their recipes, Burai and Bernardina mapped to their origins, the rooftop natural',ct.br&&ct.v&&ct.o&&ct.p,ct);
ok('Trophies: sixty or more, each one different',ct.n>=60&&ct.ids===ct.n&&ct.descs===ct.n,ct);
ok('Seasonal trophies: first cup, longest night, longest day and In bloom run in their windows',ct.ny&&ct.ln&&ct.ld&&ct.bl,ct);
// The Brew page
await p.evaluate(()=>{showTab('dial');scrollTo(0,0)});await p.waitForTimeout(500);
const bp=await p.evaluate(async()=>{const acts=[...document.querySelectorAll('#dacts [data-dact]')].map(x=>x.dataset.dact).join();
  const nums=[...document.querySelectorAll('#dial .dsec .dsn')].map(x=>x.textContent).join();
  const cof=document.querySelector('#dial .dstep[data-step="coffee"]');if(!cof.open)document.querySelector('[data-dsopen="coffee"]').click();await new Promise(r=>setTimeout(r,300));
  const cr=document.querySelector('[data-dsopen="coffee"]').getBoundingClientRect(),pr=cof.getBoundingClientRect(),gr=document.querySelector('[data-dsopen="gear"]').getBoundingClientRect();
  return{acts,nums,under:pr.top>=cr.bottom-1&&pr.top-cr.bottom<24,gearFirst:gr.bottom<=cr.top+1}});
ok('Brew page: two shortcuts (log, save) and numbered steps 1 to 3',bp.acts==='log,save'&&bp.nums==='1,2,3',bp);
ok('Brew page: your gear comes first; the coffee settings open right under the Coffee card',bp.under&&bp.gearFirst,bp);
// Explore resets
await p.evaluate(()=>showTab('variety'));await p.waitForTimeout(500);
const v=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),s=$('vsearch');s.value='gei';s.dispatchEvent(new Event('input'));await w(400);
  const n0=document.querySelectorAll('#variety .vcard').length;showTab('recipes');await w(400);showTab('variety');await w(400);
  return{n0,n1:document.querySelectorAll('#variety .vcard').length,q:s.value,VQ}});
ok('Explore: back on Varieties, the search is cleared and every variety shows',v.n0<v.n1&&!v.q&&!v.VQ,v);
const m=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('map');await w(300);selectOrigin('kenya',true);await w(700);
  const picked=SEL;showTab('explore');await w(400);showTab('map');await w(300);return{picked,sel:SEL,view:VIEW.join(),empty:!!document.querySelector('#info .mi-empty')}});
ok('Explore: back on the map, no origin is picked and the map shows the world',m.picked==='kenya'&&m.sel===null&&m.view==='55,40,900,468'&&m.empty,m);
const st=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('tech');await w(400);
  const row=[...document.querySelectorAll('#tech *')].find(e=>!e.matches('.xtabs,.jumpnav')&&e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX));if(!row)return{none:true};
  row.scrollLeft=160;await w(150);const a=row.scrollLeft;showTab('recipes');await w(400);showTab('tech');await w(300);return{a,b:row.scrollLeft}});
ok('Explore: a swiped strip is back at its start on return',st.a>0&&st.b===0,st);
const xs=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),bad=[];for(const k of XPARTS){showTab(k);await w(350);const sc=document.querySelector('#'+k+'>.xtabs');if(!sc)continue;
  const b=sc.querySelector('[aria-pressed="true"]'),r=b.getBoundingClientRect(),q=sc.getBoundingClientRect();if(r.left<q.left-1||r.right>q.right+1)bad.push(k)}return bad});
ok('Explore: the section you are on shows whole in the strip at the top, never cut at the edge',!xs.length,xs);
// A sideways swipe from the edge on a strip is not back
const bs=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('explore');await w(300);showTab('variety');await w(500);
  const row=[...document.querySelectorAll('#variety *')].find(e=>e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.getBoundingClientRect().top>80);
  const r=row.getBoundingClientRect(),x=innerWidth-8,y=r.top+r.height/2,t=new Touch({identifier:1,target:row,clientX:x,clientY:y});
  row.dispatchEvent(new TouchEvent('touchstart',{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true}));row.scrollLeft=220;await w(50);
  bbBackStart('right');const a=bbBack();await w(400);const stay=curSec().id;await w(1300);const b=bbBack();await w(700);return{a,stay,after:curSec().id,b}});
ok('Back swipe: a swipe from the edge that scrolls a strip stays on the page; back still works after',bs.a===true&&bs.stay==='variety'&&bs.after!=='variety',bs);
// A back swipe that starts over a strip but doesn't move it is back (Explore's pages are mostly strips).
const bs2=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('explore');await w(300);showTab('process');await w(500);
  const row=[...document.querySelectorAll('#process *')].find(e=>e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.getBoundingClientRect().top>80);
  const r=row.getBoundingClientRect(),t=new Touch({identifier:2,target:row,clientX:4,clientY:r.top+r.height/2});
  row.dispatchEvent(new TouchEvent('touchstart',{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true}));
  bbBackStart('left');bbBack();await w(700);return curSec().id});
ok('Back swipe over a strip that did not move goes back',bs2!=='process',bs2);
// Android lets a strip move a few pixels before it takes an edge swipe as back: that nudge doesn't cancel back
// (on Varieties back failed again and again this way).
const bs3=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('explore');await w(300);showTab('variety');await w(500);
  const row=[...document.querySelectorAll('#variety *')].find(e=>e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX)&&e.getBoundingClientRect().top>80);
  row.scrollLeft=0;await w(400);const r=row.getBoundingClientRect(),t=new Touch({identifier:3,target:row,clientX:innerWidth-6,clientY:r.top+r.height/2});
  row.dispatchEvent(new TouchEvent('touchstart',{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true}));row.scrollLeft=14;await w(50);
  bbBackStart('right');bbBack();await w(700);return curSec().id});
ok('Back swipe over a strip that moved only a few pixels goes back',bs3!=='variety',bs3);
// A coffee opened from its roastery: the banner button sits in the top row, nothing overlaps; back from the roastery shows no stale back label
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});await p.waitForTimeout(400);
await p.evaluate(()=>openRoaster(BEANS[0].roaster));await p.waitForTimeout(700);await p.click('#vd-in [data-bean]');await p.waitForTimeout(900);
const hd=await p.evaluate(()=>{const h=document.querySelector('#vd-in>.vd-head'),R=e=>e.getBoundingClientRect(),bk=h.querySelector(':scope>.vd-back'),ts=[...h.querySelectorAll('.vd-tool,.vd-close')];
  const over=ts.some(t=>R(t).left<R(bk).right-1&&R(t).right>R(bk).left+1);return{tool:!!h.querySelector('.vd-tools>.bn-tool'),band:getComputedStyle(document.querySelector('#vd-in .bn-band .bn-btn')).display,over,tops:[...new Set(ts.map(t=>Math.round(R(t).top)))]}});
ok('Coffee from its roastery: the banner button is in the top row with the others, the back button clear of them',hd.tool&&hd.band==='none'&&!hd.over&&hd.tops.length===1,hd);
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});await p.waitForTimeout(400);
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(800);await p.evaluate(()=>openRoaster(BEANS[0].roaster));await p.waitForTimeout(700);await p.evaluate(()=>bbBack());await p.waitForFunction(()=>$('vd').open&&$('vd').dataset.bean,null,{timeout:4000}).catch(()=>{});await p.waitForTimeout(300);
const rb=await p.evaluate(()=>({bean:$('vd').dataset.bean,back:!!document.querySelector('#vd-in>.vd-head>.vd-back')}));
ok('Coffee, its roastery, then back: the coffee shows no back button to the roastery',rb.bean&&!rb.back,rb);
await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close())});await p.waitForTimeout(400);
// Profile: your photo and banner show, and milestones (your trophies) replace the coffee cards
const pf=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),mk=c=>{const cv=document.createElement('canvas');cv.width=cv.height=60;const x=cv.getContext('2d');x.fillStyle=c;x.fillRect(0,0,60,60);return cv.toDataURL('image/jpeg',.8)};
  const P=Object.assign({},PROFILE||{nick:'sam',since:Date.now()});P.photo='';P.banner=mk('#3a5aa3');saveProfile(P);openMe();await w(700);
  const ban=getComputedStyle(document.querySelector('#vd .me-cover')).backgroundImage;document.querySelector('#vd').close();await w(400);
  openProfileEditor();await w(700);const ed=getComputedStyle($('pf-cover')).backgroundImage;document.querySelector('#vd').close();await w(400);
  P.photo=mk('#2f6b4a');saveProfile(P);openMe();await w(700);const ph=(()=>{const st=document.querySelector('#vd .me-cover>.mx-ph'),fc=document.querySelector('#vd .mx-card>.mx-face');return st&&fc&&fc.src===P.photo?getComputedStyle(st).backgroundImage:''})();
  const ms=document.querySelectorAll('#vd .mx-ms .mx-m').length,earned=TROPHIES.filter(t=>TGOT&&TGOT[t[0]]).length,beans=document.querySelectorAll('#vd .mx-bean').length;
  document.querySelector('#vd .mx-ms [data-mxtro]').click();await w(700);const tro=!!document.querySelector('#vd .tro-page');document.querySelector('#vd').close();await w(400);
  return{ban:/url\(/.test(ban),ed:/url\(/.test(ed),ph:/url\(/.test(ph),ms,earned,beans,tro}});
ok('Profile: the banner shows only in the editor (never on your page), your photo across the top of your page and sharp on your card',!pf.ban&&pf.ed&&pf.ph,pf);
ok('Profile: milestone badges (one per trophy earned, then all trophies) in place of coffee cards; a tap opens your trophies',pf.ms===Math.min(12,pf.earned)+1&&!pf.beans&&pf.tro,pf);
// Brew page: a number on the cup is edited in place with a − / + pill
const nd=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('dial');await w(400);const v0=+$('i-temp').value;document.querySelector('#dcup [data-knob=temp]').click();await w(150);
  const n=$('dnudge');if(!n)return{n:false};n.querySelector('[data-nstep="1"]').click();await w(150);const v1=+$('i-temp').value,shown=$('dc-t').textContent;document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await w(50);
  return{n:true,v0,v1,shown,closed:!$('dnudge')}});
ok('Brew page: tap a number on the cup, nudge it with + right there; a tap elsewhere closes it',nd.n&&nd.v1===nd.v0+1&&nd.shown===nd.v1+'°'&&nd.closed,nd);
// Scanner: one scan line while a label is read, kept inside the viewfinder's corners
const sl=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));showTab('scan');await w(500);const d=$('scan-drop');d.classList.add('scanning');await w(100);
  const after=getComputedStyle(d,'::after').content,ln=d.querySelector('.sx-line'),cs=getComputedStyle(ln),c=[...d.querySelectorAll('.sc-corner i')].map(i=>i.getBoundingClientRect()),r=d.getBoundingClientRect();
  const lo=r.top+r.height*.10,hi=r.top+r.height*.62;d.classList.remove('scanning');return{after,line:cs.display!=='none'&&cs.visibility!=='hidden',anim:cs.animationName,inside:lo>=Math.min(...c.map(x=>x.top))-1&&hi<=Math.max(...c.map(x=>x.bottom))+1}});
ok('Scanner: one scan line sweeping inside the viewfinder while reading',(sl.after==='none'||sl.after==='normal')&&sl.line&&sl.anim==='sxScan'&&sl.inside,sl);
// Your gear in dark mode
await p.evaluate(()=>{document.documentElement.dataset.theme='dark';openGearPickerNow('brewers')});await p.waitForTimeout(700);
const g=await p.evaluate(()=>{const a=document.querySelector('#vd .gpick .gp-art'),c=getComputedStyle(a).color.match(/\d+/g).map(Number);return{c,lum:(.299*c[0]+.587*c[1]+.114*c[2])/255}});
ok('Your gear (dark): brewer drawings are light on their tiles',g.lum>.5,g);
ok('no errors',!errs.length,errs);await b.close()})();
