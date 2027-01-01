// #223: a sheet's scroll area must keep its size while the sheet slides in. Blocks once slid up from 16px below inside
// each sheet; one at the very bottom made the scroll area taller on every frame of the slide, and the phone redrew and
// re-layered the sheet and the page under it each frame (the timer opened at twice main's cost). Sheets and page turns
// now move as one piece (#381: each moving block split the page into extra layers on the phone, which popped in).
// Every sheet must slide in with its scroll area the same size on every frame, every page must slide in whole, and a page
// turned inside the sheet must settle in the same way.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=BEANS[0];localStorage.setItem('bb-advent',JSON.stringify([{id:'calbk1',name:'Box',roaster:b.roaster,year:2026,n:24,g:50,ts:Date.now()}]));
  b.cal={id:'calbk1',d:1};localStorage.setItem('bb-beans',JSON.stringify(BEANS))});
await p.reload();await p.waitForTimeout(1500);
// Every frame for 0.9 s after an action: whether the sheet slid in, and its scroll area's size while its content moves
// (a page turn); for a page, whether anything moved it. (A sheet's scroll area can still grow as it opens: its lower sections
// are laid out once it lands, by design.)
const watch=act=>p.evaluate(act=>new Promise(res=>{const H=[];let rose=false,slid=false,now=false;const t0=performance.now();(0,eval)(act);
  const f=()=>{const d=[...document.querySelectorAll('dialog[open]')].pop();const sec=document.querySelector('main section.pgon');
    if(sec&&sec.getAnimations().some(a=>a.animationName||!a.transitionProperty))rose=true;
    if(d){if(d.classList.contains('dlg-now'))now=true;if(d.getAnimations().some(a=>a.playState==='running'&&a.effect.target===d&&/^bb-sheet$/.test(a.animationName||'')))slid=true;
      if([$('vd-in'),d].some(e=>e.getAnimations().some(a=>a.playState==='running')))H.push(d.scrollHeight)}
    if(performance.now()-t0<900)requestAnimationFrame(f);else res({H,rose,slid,now})};requestAnimationFrame(f)}),act);
const flows=[...['beans','dial','recipes','log','explore','settings','variety','gear','map','guide','champs','words','tech','process','history','wheel'].map(t=>['the '+t+' page',`showTab('${t}')`]),
  ['the timer','openTimer(2)'],['a coffee','openBean(BEANS[0].id)'],['a roastery','openRoaster(BEANS[0].roaster)'],['a variety','openVariety("geisha")'],['a recipe','openRecipe(0)'],
  ['an origin','openOrigin(Object.keys(O)[0])'],['Roasteries','openRoasters()'],['Log a brew',"goTab('log');openLogForm()"],['the profile','openMe()'],['tips','openTips()'],
  ['recipe sort','openRSort()'],['recipe filter','openRFilter()'],['a grinder','openGearGrinder(Object.keys(GRINDERS)[0])'],['the gear picker','openGearPicker("brewer")'],
  ['a brewer','openGearBrewer(Object.keys(BREWERS)[0])'],['Which recipe','openBrewPick(0)'],['log filter',"goTab('log');openLogFilter()"],['log sort','openLogSort()'],['search','openSearch()'],
  ['a recipe for your coffee','openMakeRecipe(BEANS[0].id)'],['bean filter',"showTab('beans');openBeanFilter()"],['bean sort','openBeanSort()'],['trophies','openTrophies()'],
  ['compare coffees','openBeanCmpPick(BEANS[0].id)'],['add a roastery','openAddRoastery()'],['compare brews','openComparePick(0)'],['Which coffee','openBeanPick()'],
  ['the calendar',"openCal('calbk1')"],['a family branch','openFlowBranch(0)']];
let moved=0;
for(const [n,f] of flows){let r;try{r=await watch(f)}catch(e){ok(n+' opens',false,e.message.slice(0,120));continue}
  if(/ page$/.test(n))ok(n+' slides in, moved as one',r.rose);
  // (A sheet that fills the screen is a page and slides in from the side. The rest rise.)
  else{ok(n+(r.now?' slides in from the side':' rises'),r.slid===!r.now,r);if(r.slid||r.now)moved++}
  await p.waitForTimeout(300);await p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}});await p.waitForTimeout(350)}
// A page turned inside the sheet (one recipe to another) settles in, its scroll area keeping its size.
await p.evaluate(()=>openRecipe(0));await p.waitForTimeout(900);const t=await watch('openRecipe(1)');
ok('a page turn inside the sheet settles in with its scroll area the same size on every frame',t.H.length>2&&Math.max(...t.H)===Math.min(...t.H),{frames:t.H.length});
ok('every sheet opened',moved>=flows.filter(x=>!/ page$/.test(x[0])).length-1,moved);
ok('no errors',!errs.length,errs);await b.close()})();
