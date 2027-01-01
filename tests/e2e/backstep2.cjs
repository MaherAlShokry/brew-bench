// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// One back, one step (owner's recordings, Dec 22):
// 1. Beans > Brew log > a brew card from Everyone's brews: a tap outside its sheet closed it AND dropped you from
//    Brew log to Coffees (the sheet's own backdrop handler asked for back while the sheet was already closing, so the
//    back landed on the page). Same through the app's back and the browser's back.
// 2. A coffee > Compare with...: back closed the whole coffee sheet (Compare had no step of its own). Back now returns
//    to the coffee, and once more closes it.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const errs=[];
const open=async()=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{localStorage.setItem('bb-syncdb','http://localhost:1');localStorage.setItem('bb-group',JSON.stringify({code:'ABCD-EFGH'}));localStorage.setItem('bb-name','Sam');
    const lg=JSON.parse(localStorage.getItem('bb-log'));lg.forEach(l=>{if(!l.by)l.by='Sam'});const t=Date.now();
    lg.push({id:'fr1abc',by:'Lina',coffee:'Guji Hambela',stars:5,taste:'good',settings:'15g : 250g',brewer:'v60',ts:t-36e5,date:new Date(t-36e5).toISOString().slice(0,10)});lg.sort((a,b)=>b.ts-a.ts);localStorage.setItem('bb-log',JSON.stringify(lg))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(600);return{c,p}};
const st=p=>p.evaluate(()=>({view:BVIEW,dlgs:openDialogs(true).map(d=>d.id),bean:$('vd').dataset.bean||null,title:($('vd-title')||{}).textContent||''}));
for(const how of ['tap outside','app back','browser back']){const {c,p}=await open();
  await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(600);await (await p.$('#beans [data-v="log"]')).tap();await p.waitForTimeout(700);
  await p.evaluate(()=>logTab('fr'));await p.waitForTimeout(400);
  const card=(await p.$$('#l-friends .lgf-b:not(:has(.lgf-stb)) .lgf-bc'))[0];await card.scrollIntoViewIfNeeded();await card.evaluate(e=>e.click());
  await p.waitForSelector('#fr-brew[open]');await p.waitForTimeout(500);
  if(how==='tap outside')await p.touchscreen.tap(195,90);else if(how==='app back')await p.evaluate(()=>window.bbBack());else await p.evaluate(()=>history.back());
  await p.waitForTimeout(900);const s=await st(p);
  ok('Brew log brew card, '+how+': the sheet closes and you stay on Brew log',s.view==='log'&&!s.dlgs.includes('fr-brew'),s);await c.close()}
{const {c,p}=await open();
  const id=await p.evaluate(()=>{showTab('beans');const b=BEANS[0];openBean(b.id);return b.id});await p.waitForSelector('#vd[open]');await p.waitForTimeout(700);
  await p.evaluate(id=>openBeanCmpPick(id),id);await p.waitForTimeout(700);const a=await st(p);
  ok('Compare with... opens over the coffee',a.title==='Compare with…'&&a.dlgs.includes('vd'),a);
  await p.evaluate(()=>window.bbBack());await p.waitForTimeout(900);const b1=await st(p);
  ok('back from Compare with... returns to the coffee',b1.dlgs.includes('vd')&&b1.bean===id,b1);
  await p.evaluate(()=>window.bbBack());await p.waitForTimeout(900);const b2=await st(p);
  ok('back once more closes the coffee, on Beans',!b2.dlgs.includes('vd')&&await p.evaluate(()=>curTab()==='beans'),b2);
  await p.evaluate(id=>{openBean(id)},id);await p.waitForTimeout(700);await p.evaluate(id=>openBeanCmpPick(id),id);await p.waitForTimeout(600);
  await p.click('#bcp-back');await p.waitForTimeout(800);const b3=await st(p);
  await p.evaluate(()=>window.bbBack());await p.waitForTimeout(900);const b4=await st(p);
  ok('Compare\u2019s own back chip returns to the coffee, and back then closes it (no extra step)',b3.bean===id&&b3.dlgs.includes('vd')&&!b4.dlgs.includes('vd'),{b3,b4});
  await c.close()}
ok('no page errors',errs.length===0,errs);
await b.close()})();
