// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// What the phone has to draw stays in proportion (#223).
// 1. Sideways strips draw as one piece: a strip that wasn't a stacking context left its positioned cards to be drawn after
//    the rest of the page, so the phone gave each its own layer and lumped everything after the strip into one more layer
//    as tall as the page (Beans: seven card layers and an 8,300 px one).
// 2. No *::before/*::after rule (each made every element work out two extra styles on every restyle): every drawn
//    pseudo-element still gets the box-sizing it inherited from its element.
// 4. A coffee card (and the other cards and rows of the old press rule) dips once, by the shared press feedback (the scale
//    property, on the graphics chip): no :active transform as well. With both, Chrome moved a card in the Beans shelf on
//    the main thread and repainted the page every frame of the tap, which held back the coffee page (two to four times
//    slower than on main).
// 3. The Brew page's share picture, drawn ahead in the background, waits for a quiet moment before its drawing (~60 ms on
//    a slow phone), not just before it starts: it used to land on the next tab tap after its pictures had loaded.
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
 await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(2500);
 const cdp=await c.newCDPSession(p);await cdp.send('LayerTree.enable');let layers=[];cdp.on('LayerTree.layerTreeDidChange',e=>{if(e.layers)layers=e.layers});
 const look=async()=>{await p.waitForTimeout(1800);await p.mouse.move(5+Math.random()*4,5);await p.waitForTimeout(400);
   const H=await p.evaluate(()=>innerHeight),d=layers.filter(l=>l.drawsContent);const out={n:d.length,tall:[]};
   // A layer that isn't the page's own (root scroller or the page shown) but stretches over 3 screens is a lump.
   for(const l of d){if(l.height<=3*H)continue;let nm='';try{const r=await cdp.send('DOM.pushNodesByBackendIdsToFrontend',{backendNodeIds:[l.backendNodeId]});const dn=await cdp.send('DOM.describeNode',{nodeId:r.nodeIds[0]});nm=dn.node.nodeName.toLowerCase()+'#'+((dn.node.attributes||[])[(dn.node.attributes||[]).indexOf('id')+1]||'')}catch(e){}
     if(!/^#document|^section#/.test(nm))out.tall.push(nm+' '+l.width+'x'+l.height)}return out};
 await cdp.send('DOM.getDocument',{depth:-1});
 // (Five of the Brew page's are its gauge and four rings, each a small one of its own on purpose: a tap on a dial loses 58 ms
 // with them, 170 without. And two since pages slide (Dec 31): the page has a layer of its own, so it moves without a redraw, over the
 // document's, now one plain fill of paper; and the top bar's strip of paper. Anything more is a lump.)
 for(const [name,go,max] of [['Beans',"showTab('beans')",17],['Brew page',"showTab('dial')",17],['Recipes',"showTab('recipes')",15],['a coffee',"openBean(BEANS[1].id)",24]]){
   await p.evaluate(s=>(0,eval)(s),go);const r=await look();
   ok(name+': no page-tall lump of layers, and a few layers only',r.tall.length===0&&r.n<=max,r)}
 await p.evaluate(()=>$('vd').close());await p.waitForTimeout(600);
 const iso=await p.evaluate(()=>{showTab('beans');return [...document.querySelectorAll('#beans .clist.now,#beans .cdeck,#beans .yc-hl')].filter(e=>getComputedStyle(e).isolation!=='isolate').map(e=>e.className)});
 ok('the Beans strips are drawn as one piece each',iso.length===0,iso);
 // Every box that scrolls sideways, on the screens a first look reaches, is a stacking context of its own. (Not one that
 // casts its own shadow: drawn as one piece it is drawn after what follows it, and its shadow would lie over the next row.)
 const loose=[];for(const go of ["showTab('beans')","showTab('dial')","showTab('recipes')","showTab('explore')","showTab('settings')","showTab('log')",...['variety','process','map','words','champs','history','tech','wheel','flow'].map(x=>"showTab('explore');showTab('"+x+"')"),"showTab('settings');showTab('gear')",...['log','roasteries','passport','top3'].map(v=>"showTab('beans');document.querySelector('#bg-views button[data-v="+v+"]').click()"),"openBean(BEANS[0].id)","openRecipe(3)","openMe()","openTrophies()","openOrigin('ethiopia')","openLogForm()"]){
   await p.evaluate(s=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}(0,eval)(s)},go);await p.waitForTimeout(700);
   loose.push(...await p.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('body *')){if(e.tagName==='DIALOG'||!e.checkVisibility())continue;const cs=getComputedStyle(e);if(cs.boxShadow!=='none')continue;if(!/auto|scroll/.test(cs.overflowX)||e.scrollWidth<=e.clientWidth+1)continue;
     const ctx=cs.isolation==='isolate'||cs.position!=='static'&&cs.zIndex!=='auto'||cs.opacity!=='1'||cs.transform!=='none'||cs.filter!=='none'||/paint|strict|content/.test(cs.contain)||cs.willChange!=='auto'||cs.mixBlendMode!=='normal';
     if(!ctx)o.push((e.id?'#'+e.id:'')+'.'+String(e.className).trim().split(/\s+/).join('.'))}return o}))}
 ok('every sideways strip is drawn as one piece (a stacking context)',loose.length===0,[...new Set(loose)].slice(0,8));
 // 2. Every drawn ::before/::after on these screens has its element's box-sizing (the two that set their own use border-box).
 const bs=[];for(const go of ["showTab('beans')","showTab('dial')","showTab('recipes')","showTab('settings')","showTab('explore');showTab('history')","showTab('recipes');openTimer(2)"]){
   await p.evaluate(s=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}(0,eval)(s)},go);await p.waitForTimeout(900);
   bs.push(...await p.evaluate(()=>{const o=[];let n=0;for(const e of document.querySelectorAll('body *')){for(const pe of ['::before','::after']){const s=getComputedStyle(e,pe);if(s.content==='none'||s.content==='normal')continue;n++;
     const want=(e.matches('#timeline>li')&&pe==='::before')||e.matches('.tm-next')?'border-box':getComputedStyle(e).boxSizing;if(s.boxSizing!==want)o.push((e.id||e.className||e.tagName)+pe+' '+s.boxSizing)}}return o.length?o.slice(0,5):['n='+n]}))}
 ok('drawn ::before/::after keep the box-sizing they had (inherited from their element)',bs.every(x=>/^n=\d+$/.test(x))&&bs.some(x=>+x.slice(2)>20),bs.slice(0,8));
 ok('no *::before / *::after rule in the stylesheet (outside reduced motion)',await p.evaluate(()=>{let bad=0;const walk=rs=>{for(const r of rs){if(r.cssRules&&!r.selectorText)walk(r.cssRules);if(r.selectorText&&/(^|[\s,>+~])\*?::?(before|after)\b/.test(r.selectorText)&&!/data-motion="?reduced/.test(r.selectorText))bad++}};for(const s of document.styleSheets)try{walk(s.cssRules)}catch(e){}return bad===0}));
 // 2b. Android draws no frosted blur: each rule that blurs has an Android twin (tools/cssdroid.py), not html.droid *.
 const blur=[];for(const go of ["showTab('beans')","showTab('dial')","showTab('explore');showTab('map')","openBean(BEANS[0].id)","openTrophies()"]){
   await p.evaluate(s=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}(0,eval)(s)},go);await p.waitForTimeout(700);
   blur.push(...await p.evaluate(()=>{const o=[];for(const e of document.querySelectorAll('*'))for(const pe of [null,'::before','::after']){const v=getComputedStyle(e,pe).backdropFilter;if(v&&v!=='none')o.push((e.id||e.className)+(pe||''))}return document.documentElement.classList.contains('droid')?o:['not droid']}))}
 ok('nothing is blurred on Android',blur.length===0,blur.slice(0,5));
 // 3. A background card drawing started while you're tapping waits for a quiet moment.
 await p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}});await p.waitForTimeout(600);
 const t=await p.evaluate(async()=>{showTab('dial');const calls=[];const od=bcDraw;window.bcDraw=function(m){calls.push(performance.now());return od.apply(this,arguments)};
   const doc=dialDoc();doc._cards=new Map();BC_BG=1;let pr;try{pr=shCardFor(doc,{mode:'light',col:CARD_STYLE.col})}finally{BC_BG=0}
   const t0=performance.now();while(performance.now()-t0<3000){document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await new Promise(r=>setTimeout(r,250))}
   const during=calls.length,stop=performance.now();const bl=await Promise.race([pr,new Promise(r=>setTimeout(()=>r('timeout'),12000))]);window.bcDraw=od;
   return {during,after:calls.length,waited:calls.length?Math.round(calls[0]-stop):null,blob:bl&&bl!=='timeout'&&bl.size>1000}});
 ok('a card drawn ahead waits while you tap, then draws in the next quiet moment',t.during===0&&t.after>=1&&t.blob,t);
 {await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);const {root}=await cdp.send('DOM.getDocument');await cdp.send('CSS.enable');
  const tf=[];for(const sel of ['#beans .crow','#settings .setlink']){const {nodeId}=await cdp.send('DOM.querySelector',{nodeId:root.nodeId,selector:sel});if(!nodeId){tf.push(sel+' missing');continue}
   await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:['active']});tf.push(sel+' '+await p.evaluate(s=>getComputedStyle(document.querySelector(s)).transform,sel));await cdp.send('CSS.forcePseudoState',{nodeId,forcedPseudoClasses:[]})}
  ok('a pressed coffee card or settings row gets no :active transform on top of the shared dip',tf.every(x=>/ none$/.test(x)),tf)}
 ok('no errors',errs.length===0,errs.slice(0,3));
 await b.close()})();
