// "Mask the stutter on first visits": a tap on the bottom bar or an Explore tile eases the page you leave back at once
// (nav-wait, opacity only, run by the graphics chip) while the next page is built, and lets it go the moment the new page
// is shown. Checked here: it's put on the page you leave (and the Brew page's hero) before the new page shows, it's gone
// in the same step that shows the new page, it fades the page (not a blank or a jump), a tap on the page you're on and
// reduced motion leave it off, and nothing is left faded afterwards.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
// Each change of nav-wait or pgon, in order, with the batch (one task) it came in.
const watch=()=>p.evaluate(()=>{window.NW=[];let n=0;const els=[...document.querySelectorAll('main section'),document.querySelector('.herowrap')].filter(Boolean);
  const mo=new MutationObserver(rs=>{n++;for(const r of rs){const e=r.target,was=r.oldValue||'',k=e.id||e.className.split(' ')[0];
    for(const c of ['nav-wait','pgon']){const a=e.classList.contains(c),w=(' '+was+' ').includes(' '+c+' ');if(a!==w)NW.push([n,k,c,a])}}});
  for(const e of els)mo.observe(e,{attributes:true,attributeFilter:['class'],attributeOldValue:true});window.NWMO=mo});
const log=()=>p.evaluate(()=>{NWMO.disconnect();return NW});
const left=()=>p.evaluate(()=>document.querySelectorAll('.nav-wait').length);
const check=(L,from,to,tag)=>{const on=L.find(x=>x[1]===from&&x[2]==='nav-wait'&&x[3]),off=L.find(x=>x[1]===from&&x[2]==='nav-wait'&&!x[3]),shown=L.find(x=>x[1]===to&&x[2]==='pgon'&&x[3]);
  ok(tag+': the page you leave eases back before the new one shows',!!on&&!!shown&&on[0]<shown[0],L);
  ok(tag+': let go in the same step that shows the new page',!!off&&!!shown&&off[0]===shown[0],L)};
// The bottom bar, Brew -> Recipes (a first visit): the Brew page and its hero both ease back.
await p.evaluate(()=>{showTab('dial');scrollTo(0,0)});await p.waitForTimeout(800);await watch();
await p.tap('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(900);let L=await log();
check(L,'dial','recipes','bottom bar');ok('bottom bar: the Brew page hero eases back with it',L.some(x=>x[1]==='herowrap'&&x[2]==='nav-wait'&&x[3]),L);
ok('bottom bar: nothing is left faded',await left()===0);
// A tap on the page you're on changes nothing.
await watch();await p.tap('.bottomnav [data-bn="recipes"]');await p.waitForTimeout(600);L=await log();
ok('a tap on the page you are on leaves it as it is',!L.some(x=>x[2]==='nav-wait'),L);
// An Explore tile (a first visit to its page).
await p.tap('.bottomnav [data-bn="explore"]');await p.waitForTimeout(900);
const go=await p.evaluate(()=>{const g=document.querySelector('#explore [data-go="variety"],#explore [data-go]');return g&&g.dataset.go});
await watch();await p.tap('#explore [data-go="'+go+'"]');await p.waitForTimeout(1200);L=await log();check(L,'explore',go,'Explore tile ('+go+')');
ok('Explore tile: nothing is left faded',await left()===0);
// What it looks like: a fade to a little under half, from 30 ms on, never a blank.
const fade=await p.evaluate(()=>new Promise(res=>{const s=document.querySelector('main section.pgon');s.classList.add('nav-wait');const t0=performance.now(),v=[];
  const f=()=>{v.push([Math.round(performance.now()-t0),+getComputedStyle(s).opacity]);if(performance.now()-t0<450)requestAnimationFrame(f);else{s.classList.remove('nav-wait');res(v)}};requestAnimationFrame(f)}));
const at=ms=>{const x=fade.find(([t])=>t>=ms);return x?x[1]:null},end=fade[fade.length-1][1];
ok('a page ready in a frame or two never shows it (near solid 25 ms in)',at(25)>.95,fade);ok('it shows well within a slow build (clearly faded 120 ms in)',at(120)<.8,fade);ok('the fade ends a little under half, never blank',end>.35&&end<.55,fade);
ok('it fades through several frames, not in a jump',fade.filter(([,o])=>o<.97&&o>.5).length>=4,fade);
ok('the page is solid again once let go',await p.evaluate(()=>+getComputedStyle(document.querySelector('main section.pgon')).opacity)===1);
// Reduced motion: no fade.
await p.evaluate(()=>document.documentElement.setAttribute('data-motion','reduced'));await watch();
await p.tap('.bottomnav [data-bn="beans"]');await p.waitForTimeout(900);L=await log();ok('reduced motion: no fade',!L.some(x=>x[2]==='nav-wait'),L);
ok('no page errors',!errs.length,errs);await b.close()})();
