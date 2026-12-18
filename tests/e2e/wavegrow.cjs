// #223: pages and sheets slide their blocks up from 16px below as they open. A block at the very bottom of its sheet
// made the sheet's scroll area taller on every frame of that slide, and the phone redrew and re-layered the sheet and
// the page under it each frame (the timer opened at twice main's cost). Every page and sheet must open without its
// scroll area changing size while its blocks slide in.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=BEANS[0];localStorage.setItem('bb-advent',JSON.stringify([{id:'calbk1',name:'Box',roaster:b.roaster,year:2026,n:24,g:50,ts:Date.now()}]));
  b.cal={id:'calbk1',d:1};localStorage.setItem('bb-beans',JSON.stringify(BEANS))});
await p.reload();await p.waitForTimeout(1500);
// Each wave records its scroll area's size before the blocks are moved and with their first frame applied.
await p.evaluate(()=>{window.__w=[];const o=window.czWave;window.czWave=function(root){if(root._cz){root._cz.forEach(a=>a.cancel());root._cz=null}
  const sc=root.closest('dialog')||document.scrollingElement;const h0=sc.scrollHeight;const L=o.apply(this,arguments);window.__w.push({n:L.length,h0,h1:sc.scrollHeight});return L}});
const flows=[...['dial','beans','recipes','log','explore','settings','variety','gear','map','guide','champs','words','tech','process','history','wheel'].map(t=>['the '+t+' page',`showTab('${t}')`]),
  ['the timer','openTimer(2)'],['a coffee','openBean(BEANS[0].id)'],['a roastery','openRoaster(BEANS[0].roaster)'],['a variety','openVariety("geisha")'],['a recipe','openRecipe(0)'],
  ['an origin','openOrigin(Object.keys(O)[0])'],['Roasteries','openRoasters()'],['Log a brew',"goTab('log');openLogForm()"],['the profile','openMe()'],['tips','openTips()'],
  ['recipe sort','openRSort()'],['recipe filter','openRFilter()'],['a grinder','openGearGrinder(Object.keys(GRINDERS)[0])'],['the gear picker','openGearPicker("brewer")'],
  ['a brewer','openGearBrewer(Object.keys(BREWERS)[0])'],['Which recipe','openBrewPick(0)'],['log filter',"goTab('log');openLogFilter()"],['log sort','openLogSort()'],['search','openSearch()'],
  ['a recipe for your coffee','openMakeRecipe(BEANS[0].id)'],['bean filter',"showTab('beans');openBeanFilter()"],['bean sort','openBeanSort()'],['trophies','openTrophies()'],
  ['compare coffees','openBeanCmpPick(BEANS[0].id)'],['add a roastery','openAddRoastery()'],['compare brews','openComparePick(0)'],['Which coffee','openBeanPick()'],
  ['the calendar',"openCal('calbk1')"],['a family branch','openFlowBranch(0)']];
let waves=0;
for(const [n,f] of flows){await p.evaluate(()=>window.__w.length=0);
  try{await p.evaluate(f)}catch(e){ok(n+' opens',false,e.message.slice(0,120));continue}await p.waitForTimeout(900);
  const W=await p.evaluate(()=>window.__w.filter(w=>w.n));waves+=W.length;const grew=W.filter(w=>w.h1!==w.h0);
  ok(n+': the scroll area keeps its size while the blocks slide in',!grew.length,grew);
  await p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}});await p.waitForTimeout(350)}
// (Pages appear in place with no wave since #381; every sheet still has one.)
ok('the slide-ins ran (at least one per sheet)',waves>=flows.filter(f=>!/ page$/.test(f[0])).length-2,waves);
ok('no errors',!errs.length,errs);await b.close()})();
