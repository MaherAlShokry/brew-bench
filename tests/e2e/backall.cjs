// Every sheet, one step in and back: open it, tap plain text (nothing may happen: a page's tap handler left behind by
// the page before it once redrew a calendar door's coffee over its editor), follow a link inside to another page, tap
// plain text there too, then back returns to the first page as it was, and back again closes the sheet.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>{const b=BEANS[0];localStorage.setItem('bb-advent',JSON.stringify([{id:'calbk1',name:'Box',roaster:b.roaster,year:2026,n:24,g:50,ts:Date.now()}]));
  b.cal={id:'calbk1',d:1};localStorage.setItem('bb-beans',JSON.stringify(BEANS))});
await p.reload();await p.waitForTimeout(1500);
const title=()=>p.evaluate(()=>$('vd').open?(($('vd-title')||{}).textContent||'?').trim():'(closed)');
const plain=()=>p.evaluate(()=>{const t=[...document.querySelectorAll('#vd-in p, #vd-in h3')].find(e=>!e.closest('button,a,[data-bean],[data-door],[data-ro],[data-o],[data-v],[data-use],[data-rco],summary,label')&&e.getBoundingClientRect().height);if(t)t.click();return !!t});
const sheets=[['coffee',()=>openBean(BEANS[0].id)],['calendar',()=>openCal('calbk1')],['roastery',()=>openRoaster(BEANS[0].roaster)],['variety',()=>openVariety('geisha')],
  ['recipe',()=>openRecipe(0)],['origin',()=>openOrigin(Object.keys(O)[0])],['roasteries',()=>openRoasters()]];
const LINK='#vd-in [data-door].lit,#vd-in [data-bean],#vd-in [data-ro],#vd-in .vbtn[data-v],#vd-in [data-rco],#vd-in #bd-ro';
for(const [n,f] of sheets){
  try{await p.evaluate(f)}catch(e){ok(n+': opens',false,e.message);continue}await p.waitForTimeout(800);const t1=await title();
  await plain();await p.waitForTimeout(500);ok(n+': plain text does nothing',await title()===t1,[t1,await title()]);
  const went=await p.evaluate(L=>{const e=[...document.querySelectorAll(L)].find(x=>x.getBoundingClientRect().height>0);if(!e)return false;e.scrollIntoView({block:'center'});e.click();return true},LINK);
  await p.waitForTimeout(900);const t2=await title();
  if(went&&t2!==t1&&t2!=='(closed)'){await plain();await p.waitForTimeout(500);ok(n+' → '+t2+': plain text does nothing there either',await title()===t2,[t2,await title()]);
    await p.evaluate(()=>history.back());await p.waitForTimeout(900);ok(n+': back returns to it',await title()===t1,[t1,await title()])}
  await p.evaluate(()=>history.back());await p.waitForTimeout(900);ok(n+': back again closes the sheet',await title()==='(closed)',await title());
  await p.evaluate(()=>openDialogs&&openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(400)}
ok('no errors',!errs.length,errs);await b.close()})();
