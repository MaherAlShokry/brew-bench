// One thing per tile, in the middle of it. The owner (Dec 30): "they feel empty... centralize some numbers, some icons...
// make sure the tiles don't feel like all over the place". A tile whose words sat at its left left its right half empty, a
// dial's ring sat in a corner away from its number, and one long process text stretched its whole strip.
// Every tile named here has the same room left and right of what it holds, at 320 and 412 px, light and dark.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  '+JSON.stringify(x)));
const PAGES=[
 ['Brew','showTab("dial")',['#dial .ds-gear .dsg-t','#dial .ds-card:not(.ds-gear)','#dial .dstep-in>.ftile:not(.wide):not(.fage)','#dknobs .knob','#dcup .orb']],
 ['Coffee page','openBean(BEANS[0].id)',['#vd .bp-rings .rps','#vd .bd-tiles>.bf:not(.bf-reg)','#vd .bg2-st>span']],
 ['Explore','showTab("explore")',['#explore-in .xcard2']],
 ['Recipes','showTab("recipes")',['#recipes .colshelf button']],
 ['Recipe','openRecipe(0)',['#vd .rs-wr>.rs-t']],
 ['Passport','showTab("beans");document.querySelectorAll("#bg-views button")[3].click()',['#beans .pp-rt']],
 ['Settings','showTab("settings")',['#settings .st-two>div','#settings .st-duo>.st-rem','#settings .bfacts.top>.bf']],
 ['Gear','showTab("gear")',['#gear .gx-kt']],
 ['Brewer','openGearBrewer("v60")',['#vd .gx-facts>.gx-fact']],
 ['Guide','showTab("guide")',['#guide .bfacts.c2>.bf']],
 ['Champion','openChamp(CHAMPS[0])',['#vd .chg-li','#vd .ch-nums span']],
 ['Trophies','openTrophies()',['#vd .tr-sc']]];
// The room left and right of what a tile shows (its words and pictures; not backgrounds, scenes or full-width bars).
const lean=sel=>{const out=[],seen=[...document.querySelectorAll(sel)].filter(e=>e.checkVisibility());
  for(const e of seen){const r=e.getBoundingClientRect();let L=1e9,R=-1e9;const add=q=>{if(q.width<2||q.height<2||q.width>r.width*.94)return;L=Math.min(L,q.left);R=Math.max(R,q.right)};
    const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const p=n.parentElement;if(!n.data.trim()||p.closest('.vh,select,svg,.tr-scf')||!p.checkVisibility({visibilityProperty:true}))continue;const g=document.createRange();g.selectNodeContents(n);for(const q of g.getClientRects())add(q)}
    for(const s of e.querySelectorAll('svg,img')){if(s.closest('.pp-rt-art,.bpic,.xc-pl')||!s.checkVisibility())continue;add(s.getBoundingClientRect())}
    if(R<0)continue;const d=Math.round((L-r.left)-(r.right-R));if(Math.abs(d)>Math.max(8,r.width*.06))out.push([e.textContent.trim().replace(/\s+/g,' ').slice(0,28),d])}
  return {n:seen.length,out}};
(async()=>{const b=await chromium.launch();
await Promise.all([[412,'light'],[320,'light'],[412,'dark']].map(async([w,theme])=>{const c=await b.newContext({viewport:{width:w,height:860},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:'winter'}))},theme);
  const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openGearBrewer==='function'&&typeof openTrophies==='function');await p.waitForTimeout(900);
  const tag=w+' '+theme;
  for(const [name,js,sels] of PAGES){await p.evaluate(j=>{openDialogs(1).reverse().forEach(d=>d.close());(0,eval)(j)},js);await p.waitForTimeout(1100);
    for(const s of sels){const r=await p.evaluate(lean,s);ok(tag+' '+name+': '+s+' sit in the middle of their tiles',r.n>0&&!r.out.length,r)}
    if(name==='Brew'){const k=await p.evaluate(()=>[...document.querySelectorAll('#dknobs .knob')].map(e=>{const a=e.querySelector('svg').getBoundingClientRect(),n=e.querySelector('b').getBoundingClientRect();return {k:e.dataset.k,off:Math.round(Math.hypot(a.x+a.width/2-n.x-n.width/2,a.y+a.height/2-n.y-n.height/2)),room:Math.round(a.width*.72-n.width)}}));
      ok(tag+' Brew: every dial has its number inside its ring',k.length===4&&k.every(x=>x.off<=3&&x.room>=0),k)}}
  // A strip of processes: no card with a hole in it because one text ran on; the long ones open in place.
  await p.evaluate(()=>{openDialogs(1).reverse().forEach(d=>d.close());showTab('process')});await p.waitForTimeout(1100);
  const h=await p.evaluate(()=>[...document.querySelectorAll('#process .pcard')].map(e=>{const k=[...e.children].map(x=>x.getBoundingClientRect());let g=0;for(let i=1;i<k.length;i++)g=Math.max(g,k[i].top-k[i-1].bottom);return [e.id,Math.round(g)]}).filter(x=>x[1]>72));
  ok(tag+' Processes: no card has a hole in it',!h.length,h);
  const f=await p.evaluate(async()=>{const e=document.querySelector('#process .p2-long'),b=e.querySelector('.p2-all'),t=e.querySelector('.p2-c'),cut=()=>t.scrollHeight>t.clientHeight+2,a=[cut(),b.getAttribute('aria-expanded')];b.click();await new Promise(r=>setTimeout(r,450));a.push(cut(),b.getAttribute('aria-expanded'),b.textContent);b.click();await new Promise(r=>setTimeout(r,450));a.push(cut());return a});
  ok(tag+' Processes: a long text folds, opens on Read more and folds again',f.join()==='true,false,false,true,Show less,true',f);
  ok(tag+': no errors',!errs.length,errs);await c.close()}));
await b.close()})();
