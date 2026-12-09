// Round W fixes, as the user reported them on the phone:
// - Back: tabs picked in the bottom bar are not steps; inside pages it steps back one page at a time; on a tab it goes
//   to the top first, then does nothing (never to another tab).
// - Brew page: tapping a setup tile keeps it where your finger is (switching panels used to jump way down).
// - Share opened from a coffee and cancelled leaves you on the coffee.
// - A backup restored keeps its roasteries' logos.
// - All your coffees as a grid: a coffee's photo fills its card's top.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
const st=()=>p.evaluate(()=>({id:curSec().id,y:Math.round(scrollY)}));const back=async()=>{await p.evaluate(()=>bbBack());await p.waitForTimeout(900);return st()};
await p.evaluate(()=>scrollTo(0,1500));await p.waitForTimeout(300);
const b1=await back(),b2=await back();
ok('Back on a tab, scrolled down: to its top, then it stays (no other tab, no exit)',b1.id==='dial'&&b1.y===0&&b2.id==='dial',[b1,b2]);
await p.click('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(900);const b3=await back();
ok('A tab picked in the bottom bar is not a step back (Recipes stays Recipes)',b3.id==='recipes',b3);
await p.click('.bottomnav [data-bn="explore"]');await p.waitForTimeout(900);await p.click('#explore .hubgrid button >> nth=0');await p.waitForTimeout(900);const s1=(await st()).id;
await p.evaluate(()=>showTab(XPARTS.find(k=>k!==curSec().id)));await p.waitForTimeout(900);const s2=(await st()).id;
const r1=(await back()).id,r2=(await back()).id,r3=(await back()).id;
ok('Inside pages, back retraces them one at a time, then stays on the tab',r1===s1&&r2==='explore'&&r3==='explore'&&s2!==s1,{s1,s2,r1,r2,r3});
// Brew page: switching setup panels keeps the tapped tile where it was
await p.click('.bottomnav [data-bn="dial"]');await p.waitForTimeout(900);
const jump=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),q=k=>document.querySelector('#dstrip [data-dsopen="'+k+'"]');scrollTo(0,q('coffee').getBoundingClientRect().top+scrollY-300);await w(300);const out=[];
  for(const k of ['recipe','coffee','recipe','gear','coffee']){scrollBy(0,q(k).getBoundingClientRect().top-300);await w(200);const t0=q(k).getBoundingClientRect().top;q(k).click();await w(900);out.push(Math.round(q(k).getBoundingClientRect().top-t0));scrollBy(0,q(k).getBoundingClientRect().top-300);await w(200)}return out});
ok('Brew page: tapping a setup tile never moves it (no jump down the page)',jump.every(d=>Math.abs(d)<=2),jump);
// Share from a coffee, then cancel
const sh=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));openBean(BEANS[0].id);await w(900);$('bd-share').click();await w(1200);const both=$('sharesheet').open&&$('vd').open;$('sh-x').click();await w(700);return{both,after:$('vd').open&&!$('sharesheet').open,bean:$('vd').dataset.bean}});
ok('Share from a coffee, cancelled: back on the coffee',sh.both&&sh.after&&!!sh.bean,sh);
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
// A backup keeps roastery logos
const bk=await p.evaluate(()=>{const j={app:'brew-bench',data:{'bb-beans':'[]'},images:{'logo:the barn':'data:image/png;base64,iVBORw0KGgo=','abcd1234':'data:image/jpeg;base64,AAAA','stamp:x:1':'data:image/png;base64,AA'}};const b=backupParts(j);return b.imgs.map(x=>x[0]).sort()});
ok('A backup restored keeps roastery logos (and photos), not cached stamps',JSON.stringify(bk)===JSON.stringify(['abcd1234','logo:the barn']),bk);
// Going back from an Explore page, nothing of the page you leave stays on screen over the one coming back (it
// showed through the strip above the title).
const band=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));goTab('explore');await w(700);scrollTo(0,380);await w(300);
  [...document.querySelectorAll('#explore .hubgrid button')].find(x=>/History/.test(x.textContent)).click();await w(900);
  $('ab-back').click();await w(40);return{kept:!!document.querySelector('main section.nav-out'),on:document.querySelectorAll('main section.pgon').length}});
ok('Back from an Explore page: nothing of the page you leave is left showing over the one coming back',!band.kept&&band.on===1,band);
// A season card's landscape (the Top 5 stage) runs edge to edge, even on a short card (it was drawn as a narrow strip in the middle).
const deck=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t));UI.vibe='seasons';try{applyUI()}catch(e){}showTab('beans');await w(600);document.querySelector('#bg-views [data-v="top3"]').click();await w(1200);
  const c=document.querySelector('#beans .t5-stage.ssn-deck'),sv=c&&c.querySelector(':scope>.sfx .sfx-scene');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  return sv?{par:sv.getAttribute('preserveAspectRatio'),cw:Math.round(c.getBoundingClientRect().width),sw:Math.round(sv.getBoundingClientRect().width)}:null});
ok('Season cards: the landscape spans the whole card',!!deck&&(/slice/.test(deck.par)&&Math.abs(deck.cw-deck.sw)<=2),deck);
ok('no errors',!errs.length,errs);await b.close()})();
