// Dec 31, QA audit 3 (#520-#527): with the keyboard up nothing covers the field you type in; "15,5" is 15.5; a removed coffee keeps
// its Top 5 place everywhere until you clear it; undoing a grinder's deletion puts everything back; a trophy won by a mistake goes
// with it; emoji you type stay yours; long names are kept short; a roastery isn't added twice.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async()=>{const c=await b.newContext({viewport:{width:412,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme','light')});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openBean==='function');await p.waitForTimeout(600);return p};
await Promise.all([async()=>{const p=await page();
  // #520: the field in view, with nothing over it.
  const kb=async(n,js,id)=>{await p.setViewportSize({width:412,height:800});await p.evaluate(js=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());(0,eval)(js)},js);await p.waitForTimeout(700);
    const there=await p.evaluate(id=>{const e=document.querySelector(id);if(!e)return false;e.closest('details')&&(e.closest('details').open=true);e.scrollIntoView({block:'end',behavior:'instant'});e.focus({preventScroll:true});return e.checkVisibility()},id);await p.waitForTimeout(150);await p.setViewportSize({width:412,height:450});await p.waitForTimeout(1100);
    const r=await p.evaluate(id=>{const e=document.querySelector(id),q=e.getBoundingClientRect(),h=document.elementFromPoint(q.x+q.width/2,q.bottom-6);return{bottom:Math.round(q.bottom),screen:innerHeight,over:h===e||e.contains(h)||h&&h.contains(e)?'':h&&(h.id||h.className)}},id);
    ok('keyboard up, '+n+': in view and nothing covers it',there&&r.bottom<=r.screen&&!r.over,{there,...r});await p.evaluate(()=>document.activeElement.blur())};
  await kb('Edit your profile, where you brew','openProfileEditor()','#pf-city');await kb('Edit your profile, a few words about you','openProfileEditor()','#pf-brief');
  await kb('Log a brew, anything else','openLogForm(false)','#ls-x');await kb('Add a coffee, its name','openBeanEditor(null,{})','#be-name');
  ok('no page errors, keyboard',!p.errs.length,p.errs);await p.context().close()},
async()=>{const p=await page();
  // #521: a comma, typed key by key or put in at once, and Arabic digits.
  await p.evaluate(()=>openRecipeEditor(null));await p.waitForTimeout(500);await p.fill('#re-name','Comma');
  for(const [id,v] of [['re-dose','15,5'],['re-temp','92,5']]){await p.evaluate(id=>{const i=$(id);i.focus();i.select()},id);await p.keyboard.type(v)}
  const typed=await p.evaluate(()=>[$('re-dose').value,$('re-temp').value]);await p.evaluate(()=>{const i=$('re-water');i.focus();i.select()});await p.keyboard.insertText('٢٥٠');await p.evaluate(()=>$('re-save').click());await p.waitForTimeout(500);
  if(await p.evaluate(()=>!!document.querySelector('#re-save')&&$('vd').open))await p.evaluate(()=>$('re-save').click());await p.waitForTimeout(300);
  const R=await p.evaluate(()=>{const r=CREC.find(r=>r.name==='Comma');return r&&[r.dose,r.temp,r.water]});ok('New recipe, "15,5" g, "92,5" °C and "٢٥٠" g: saved as 15.5, 92.5 and 250',JSON.stringify(R)==='[15.5,92.5,250]',{R,typed});
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());goTab('dial');useBean(BEANS[0]);S.rec=0;tune();render();$('i-dose').closest('details').open=true});await p.waitForTimeout(900);await p.evaluate(()=>{$('i-dose').focus();$('i-dose').select()});await p.keyboard.insertText('17,5');await p.evaluate(()=>$('i-dose').blur());await p.waitForTimeout(200);
  ok('Brew page, "17,5" g put in at once: the dose is 17.5',await p.evaluate(()=>S.dose)===17.5,await p.evaluate(()=>[S.dose,$('i-dose').value]));
  // #523
  const g=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),g='ctest';CUSTOM_G[g]={name:'Mine',v60:20};GRINDERS[g]=Object.assign({},GRINDERS.kultra,{name:'Mine',custom:true});MYG=[g];save('bb-mygrinders',MYG);S.grinder=g;S.setting=base(g,S.brewer)-1;grindersChanged();
    const was=[MYG.join(),S.grinder,S.setting];openGearGrinder(g);await w(400);document.querySelector('#vd [data-gdel]').click();await w(400);const gone=[MYG.join(),S.grinder];document.querySelector('#toast .tact').click();await w(400);return{was,gone,back:[MYG.join(),S.grinder,S.setting]}});
  ok('a grinder deleted, then Undo: your grinders and the Brew page are as before',g.gone[0]==='kultra'&&JSON.stringify(g.was)===JSON.stringify(g.back),g);
  // #524
  const t=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),bags=()=>!!TGOT.bags10||!!TGOT.ten||Object.keys(TGOT).length;checkTrophies();for(const k in TGOT)TGOT[k]='2026-01-01';const n0=Object.keys(TGOT).sort().join();const base=BEANS.length,add=Math.max(1,10-base),ids=[];
    for(let i=0;i<add;i++){const x=Object.assign({},BEANS[0],{id:'tmp'+i,name:'Mistake '+i,rating:0,added:todayISO()});BEANS.push(x);ids.push(x.id)}saveBeans();checkTrophies();const won=Object.keys(TGOT).filter(k=>TGOT[k]===todayISO());
    let undone;for(const id of ids){openBean(id);await w(500);$('bd-del').click();await w(300);if(id===ids[0]&&ids.length){const mid=Object.keys(TGOT).filter(k=>TGOT[k]===todayISO()).length;document.querySelector('#toast .tact').click();await w(300);undone=[mid,Object.keys(TGOT).filter(k=>TGOT[k]===todayISO()).length];openBean(id);await w(500);$('bd-del').click();await w(300)}}
    return{base,won,undone,same:Object.keys(TGOT).sort().join()===n0}});
  ok('a trophy won by coffees added by mistake goes with them; Undo brings it back; older ones stay',t.won.length>0&&t.same&&t.undone[1]===t.won.length,t);
  ok('no page errors, numbers',!p.errs.length,p.errs);await p.context().close()},
async()=>{const p=await page();
  // #522
  const T=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),y=beanYear(BEANS[0]),l=BEANS.filter(b=>beanYear(b)===y).slice(0,4);TOP3[y]={ids:l.map(b=>b.id).concat(''),hm:[],snap:l.map(b=>({id:b.id,name:beanTitle(b),roaster:b.roaster,origin:b.origin,rating:b.rating}))};saveTop3();
    const gold=beanTitle(l[0]),all=new Set(l.map(b=>b.origin)).size;goTab('beans');BVIEW='top3';BPOD=y;renderBeans();await w(400);const fig=()=>((document.querySelector('#bv-top3').innerText.match(/(\d+)\s*(?:<[^>]*>)?\s*[Oo]rigins?/)||[])[1]);const f0=fig();
    BEANS=BEANS.filter(b=>b.id!==l[0].id);saveBeans();renderBeans();await w(400);const pod=document.querySelector('#bv-top3 .t5-c1 .t5-nm').textContent,f1=fig();openTop3(y,0);await w(500);const sheet=document.querySelector('#t3-msg b').textContent;$('t3-save').click();await w(400);
    return{gold,pod,sheet,f0,f1,all,saved:TOP3[y].ids[0]===l[0].id&&t3name(TOP3[y],l[0].id)}});
  ok('gold coffee removed: the podium, the Change sheet, a save and the figures still agree',T.pod===T.gold&&T.sheet===T.gold&&T.saved===T.gold&&T.f1===T.f0&&+T.f1===T.all,T);
  // #525
  const E=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),B=BEANS[0],nm='☕🍓🫐 Berry bomb 🌸';B.name=nm;B.nick='';B.shelf=true;saveBeans();BVIEW='coffees';goTab('beans');renderBeans();await w(500);const e=[...document.querySelectorAll('#beans *')].filter(x=>/Berry bomb/.test(x.textContent)&&!x.querySelector('div,button,section')).map(x=>x.textContent.includes(nm)&&!x.querySelector('svg.emo,.emo'));
    const d=document.createElement('div');d.innerHTML='☕ '+esc('Sam ☕');return{n:e.length,typed:e.every(Boolean),own:d.querySelectorAll('svg,img').length,kept:d.textContent.includes('Sam ☕')}});
  ok('emoji in a coffee’s name stay as typed; the app’s own are still drawings',E.n>0&&E.typed&&E.own===1&&E.kept,E);
  // #527
  const D=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),o=[];for(const n of ['Test House Roasters','TEST HOUSE ROASTERS']){document.querySelectorAll('dialog[open]').forEach(d=>d.close());openAddRoasteryNow();await w(400);$('ra-name').value=n;$('ra-save').click();await w(500);o.push($('toast').textContent)}return{o,n:roAdded().filter(x=>/test house/i.test(x)).length}});
  ok('a roastery added twice in other capitals says it’s already there',/added$/.test(D.o[0])&&/already in your roasteries/.test(D.o[1])&&D.n===1,D);
  // #526
  const L=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));openLogForm(false);await w(500);const i=$('l-coffee');i.value='x'.repeat(300);const o={max:i.maxLength};STAR=4;$('l-save').click();await w(700);o.saved=Math.max(...LOG.slice(0,3).map(l=>(l.coffee||'').length));return o});
  ok('Log a brew: a coffee’s name is 60 letters at most',L.max===60&&L.saved<=60,L);
  ok('no page errors, names',!p.errs.length,p.errs);await p.context().close()}].map(f=>f().catch(e=>ok('ran to the end',false,e.message.slice(0,300)))));
await b.close()})();
