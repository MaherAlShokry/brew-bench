// Dec 31. A swipe up or down on the Family tree scrolls the page (the tree used to take it), a sideways one the tree.
// Pages whose buttons float over their picture put them on a bar with the page's name once it has gone under them.
// Edit coffee has no notes box, and notes written before stay through a save. The coffee page's honours are the
// roastery page's card.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [theme,w] of [['light',320],['dark',412]]){const T=theme+' '+w+': ';
  const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  const cdp=await c.newCDPSession(p),swipe=async(x,y,dx,dy)=>{const t=(type,k)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+dx*k,y:y+dy*k}]});
    await t('touchStart',0);for(let k=1;k<=8;k++){await t('touchMove',k/8);await p.waitForTimeout(16)}await t('touchEnd');await p.waitForTimeout(500)};
  // The family tree.
  await p.evaluate(()=>goTab('history'));await p.waitForSelector('#history .tgen');await p.waitForTimeout(700);
  const at=()=>p.evaluate(()=>{const x=document.querySelector('#history .treebox');return{page:Math.round(scrollY),up:x.scrollTop,side:Math.round(x.scrollLeft)}});
  await p.evaluate(()=>{const r=document.querySelector('#history .treebox').getBoundingClientRect();scrollTo({top:scrollY+r.top-150,behavior:'instant'})});await p.waitForTimeout(300);
  const a=await at();await swipe(w/2,600,0,-250);const d=await at();await swipe(w/2,400,0,150);const u=await at();await swipe(w-60,400,-200,0);const s=await at();
  ok(T+'family tree: a swipe up or down on it scrolls the page, a sideways one the tree',d.page-a.page>150&&u.page<d.page-80&&!d.up&&!s.up&&s.side-u.side>120,{a,d,u,s});
  // The buttons' bar: covers what passes under them from edge to edge, with the page's name; not there at the top.
  const bar=async()=>p.evaluate(()=>{const h=document.querySelector('#vd-in>.bf3-head'),q=getComputedStyle(h,'::before'),x=h.querySelector('.vd-close').getBoundingClientRect(),n=h.querySelector('.bf3-nm'),t=h.querySelector('.bn-tool');
    return{on:+q.opacity,h:parseFloat(q.height),w:parseFloat(q.width),x:x.bottom,solid:!/, 0(\.\d+)?\)$/.test(q.backgroundColor),name:n&&+getComputedStyle(n).opacity===1?n.textContent:'',clear:!n||n.getBoundingClientRect().right<=x.left,tool:!!t&&t.checkVisibility({visibilityProperty:true})}});
  const pages=[['Edit coffee',"openBeanEditor(BEANS[0])",'beanTitle(BEANS[0])'],['Add a coffee','openBeanEditor(null,{})',"'Add a coffee'"],['a brewer','openGearBrewer("v60")',"$('vd-title').textContent"],['a grinder','openGearGrinder("zp6")',"$('vd-title').textContent"],['Compare brews','openBrewPick(0)',"$('vd-title').textContent"],['a calendar','openCalEditor(null)',"$('vd-title').textContent"]];
  for(const [n,js,nm] of pages){await p.evaluate(js);await p.waitForSelector('#vd[open] .bf3-head .vd-close');await p.waitForTimeout(600);const top=await bar();
    await p.evaluate(()=>{$('vd').scrollTop=420});await p.waitForTimeout(500);const r=await bar(),name=await p.evaluate(nm),deep=await p.evaluate(()=>$('vd').scrollTop>300);
    ok(T+n+': a bar with its name once scrolled, none at the top',!top.on&&!top.name&&(!deep||r.on===1&&r.solid&&r.w>=w-1&&r.h>=r.x+8&&r.clear&&!r.tool&&r.name===name),{top,r,name});
    await p.evaluate(()=>$('vd').close());await p.waitForTimeout(350)}
  // Notes: no box to fill in; what was written before is there to change, and a save keeps it.
  const notes=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),B=BEANS[0],id=B.id,out={};B.notes='';openBeanEditor(B);await w(500);out.none=!$('be-notes');$('be-save').click();await w(700);out.still=beanById(id).notes;$('vd').open&&$('vd').close();await w(300);
    beanById(id).notes='Best at 1:16.';openBeanEditor(beanById(id));await w(500);out.box=$('be-notes')&&$('be-notes').value;$('be-save').click();await w(700);out.kept=beanById(id).notes;$('vd').open&&$('vd').close();await w(300);return out});
  ok(T+'Edit coffee: no notes box, and notes written before stay',notes.none&&notes.still===''&&notes.box==='Best at 1:16.'&&notes.kept==='Best at 1:16.',notes);
  // One card on the banner, never two (the owner, Dec 31): name and roastery, with a rating, or a place and a rating, inside it.
  const hon=await p.evaluate(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms)),B=BEANS[0],o=[];const look=async()=>{openBean(B.id);await w(700);const all=$('vd-in').querySelectorAll('.bp-hon'),h=all[0],C=h.getBoundingClientRect(),x=s=>h.querySelector(s),
        within=[...h.querySelectorAll('.bd-capt>b,.bd-caprl,.hon')].every(e=>{const r=e.getBoundingClientRect();return r.left>=C.left&&r.right<=C.right&&r.top>=C.top&&r.bottom<=C.bottom});
      const L=x('.hon-rk'),R=x('.hon-rt'),n=x('.bd-capt').getBoundingClientRect();
      const q={cards:all.length,name:x('.bd-capt>b').textContent===beanTitle(B),ro:!!x('#bd-ro'),rank:L&&L.querySelector('b').textContent,rate:R&&R.querySelector('b').textContent,within,beside:!L||L.getBoundingClientRect().left>=n.right-1};$('vd').close();await w(300);return q};
    const y=beanYear(B),was=TOP3[y];delete TOP3[y];B.rating=0;o.push(await look());B.rating=4.5;o.push(await look());TOP3[y]={ids:[B.id],hm:[],snap:[]};o.push(await look());if(was)TOP3[y]=was;return o});
  ok(T+'coffee page: name, roastery, rating and place are in one card',hon.every(h=>h.cards===1&&h.name&&h.ro&&h.within&&h.beside)&&!hon[0].rate&&!hon[0].rank&&hon[1].rate==='4½'&&!hon[1].rank&&hon[2].rate==='4½'&&hon[2].rank==='1st',hon);
  // Seasons: a card's scene is whole. It fills the card, or stands at its own height; its top is never sliced off inside the card.
  await p.evaluate(()=>localStorage.setItem('bb-ui',JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('bb-ui')||'{}'),{vibe:'seasons',season:'winter'}))));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  const cut=[];let seen=0;for(const js of ["openBean(BEANS[0].id)","openRoaster(BEANS[0].roaster)","goTab('dial')","goTab('explore')","goTab('recipes')","goTab('log')"]){await p.evaluate(js=>{if($('vd').open)$('vd').close();(0,eval)(js)},js);await p.waitForTimeout(900);
    const r=await p.evaluate(()=>[...document.querySelectorAll(':is(.ssn-deck,.ssn-card)>.sfx>.sfx-scene.sfx-wide')].filter(e=>e.getClientRects().length).map(e=>{const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return{card:e.parentElement.parentElement.className,cut:a.top>b.top+1.5&&a.height<a.width*150/400-1.5,side:b.width-a.width>2}}));
    seen+=r.length;cut.push(...r.filter(x=>x.cut||x.side).map(x=>js+' '+x.card))}
  ok(T+'seasons: no scene is cut off inside its card',seen>5&&!cut.length,{seen,cut});
  ok(T+'no page errors',!errs.length,errs);await c.close()}
await b.close()})();
