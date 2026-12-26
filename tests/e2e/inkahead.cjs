// Pages are drawn once, out of sight, before you open them (inkPage): behind the opening scene and in quiet moments. A phone's
// graphics chip builds its drawing programs the first time each thing is drawn, which froze every first visit. This checks it
// happens for every page, can't be seen or touched, and leaves nothing behind.
const {chromium}=require('playwright'),sharp=require('sharp'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');let fails=0;const ok=(n,c,x)=>{console.log((c?'ok  ':'FAIL')+' '+n+(c?'':' '+JSON.stringify(x)));if(!c)fails++};
const URL_='http://localhost:'+(process.env.PORT||8099)+'/index.html',vp={viewport:{width:412,height:870},isMobile:true,hasTouch:true,serviceWorkers:'block'};
(async()=>{const b=await chromium.launch(),errs=[];const seed=require('./seedbig.cjs');
const app=async(c,fn)=>{const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));if(fn)await p.addInitScript(fn);return p};
// The Android app's build carries a stamp of its own: without one, every update looked like the version already prepared for.
{const root=path.join(__dirname,'..','..');execFileSync('python3',['tools/build.py','--app'],{cwd:root});const m=/const BUILD_ID="(\w{12})"/.exec(fs.readFileSync(path.join(root,'dist/app/index.html'),'utf8'));ok('the Android app knows its own version',!!m)}
// 1. The opening scene, as in the Android app.
const scene=()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};window.__t={};
  new MutationObserver(()=>{const s=document.getElementById('splash'),t=performance.now();if(s&&s.classList.contains('sp-hold')&&!__t.hold)__t.hold=t;if(__t.hold&&!__t.out&&(!s||s.classList.contains('out'))){__t.out=t;__t.inked=INKED.size;__t.order=[...INKED];__t.sheets=SHEETS_WARM;__t.built=['variety','map','process'].filter(k=>BUILT[k]).length}}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})};
{const c=await b.newContext(vp),p=await app(c,scene);const open=async()=>{await p.goto(URL_);await p.waitForFunction(()=>window.__t&&__t.out,null,{timeout:30000});return p.evaluate(()=>({took:Math.round(__t.out-__t.hold),inked:__t.inked,order:__t.order.slice(0,4).sort().join(' '),inner:__t.order.some(k=>INK_PAGES.includes(k)),sheets:__t.sheets,built:__t.built,of:inkList().length,seen:localStorage.getItem('bb-ink')}))};
  const a=await open();ok('the first time a version opens, the scene holds while the pages are drawn, for 8 s at most',a.inked>=1&&a.took<8700,a);
  ok('the bottom-bar pages are drawn before anything else',a.order.split(' ').every(k=>['beans','explore','recipes','settings'].includes(k)),a.order);
  ok('then the sheets, before Explore\'s inner pages',a.sheets===5||!a.inner,a);
  // (Whatever it didn't reach is finished in quiet moments.)
  await p.waitForFunction(()=>INKED.size>=inkList().length&&SHEETS_WARM>=SHEETS_N&&localStorage.getItem('bb-ink'),null,{timeout:60000}).catch(()=>{});
  const l=await p.evaluate(()=>({left:inkList().filter(k=>!INKED.has(k)),sheets:SHEETS_WARM,v:localStorage.getItem('bb-ink')}));ok('every page, view and sheet gets drawn',!l.left.length&&l.sheets===5&&!!l.v,l);
  const z=await open();ok('opened again, it holds only for the bottom-bar pages',z.took<1800&&z.inked<=8,z);
  ok('with Explore\'s main pages built by then, not on your second tap',z.built===3,z);
  await p.waitForFunction(()=>inkList().every(k=>INKED.has(k)),null,{timeout:40000}).catch(()=>{});await p.waitForTimeout(2500);
  const f=await p.evaluate(()=>({of:inkList().length,left:inkList().filter(k=>!INKED.has(k)),extra:[...INKED].filter(k=>!inkList().includes(k)),sheet:document.querySelectorAll('dialog.ink,dialog.warm').length,known:inkList().every(k=>inkList(true).includes(k))}));
  ok('and only the few screens that cover the rest are drawn after it, once each',f.of===9&&!f.left.length&&!f.extra.length&&!f.sheet&&f.known,f);
  await p.evaluate(()=>localStorage.removeItem('bb-ink'));await p.goto(URL_);await p.waitForFunction(()=>window.__t&&__t.hold,null,{timeout:30000});await p.touchscreen.tap(200,600);await p.waitForTimeout(500);
  const t=await p.evaluate(()=>({gone:!document.getElementById('splash'),tab:curSec().id}));ok('a tap still skips it at once, and presses nothing',t.gone&&t.tab==='dial',t);await c.close()}
// A page that can never be got ready (here the map: no drawing in the background) doesn't hold up every opening.
{const c=await b.newContext(vp),p=await app(c,()=>{delete window.OffscreenCanvas});await p.addInitScript(scene);const r=[];for(let i=0;i<2;i++){await p.goto(URL_);await p.waitForFunction(()=>window.__t&&__t.out,null,{timeout:30000});r.push(await p.evaluate(()=>Math.round(__t.out-__t.hold)))}
  ok('a page that can\'t be got ready doesn\'t hold the scene again next time',r[1]<1800,r);await c.close()}
// Android 12's own web view (91) is left out: drawing on its graphics chip held the whole app up at launch.
{const c=await b.newContext({...vp,userAgent:'Mozilla/5.0 (Linux; Android 12; Pixel 6) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/91.0.4472.114 Mobile Safari/537.36'}),p=await app(c,scene);await p.goto(URL_);
  await p.waitForFunction(()=>window.__t&&__t.out,null,{timeout:30000});await p.evaluate(()=>showTab('map'));await p.waitForFunction(()=>document.querySelectorAll('#worldmap .land').length>20,null,{timeout:15000});await p.waitForTimeout(1500);
  const o=await p.evaluate(()=>({held:Math.round(__t.out-__t.hold),inked:INKED.size,pic:document.querySelectorAll('#worldmap .land-im').length,shown:getComputedStyle(document.querySelector('#worldmap .land')).visibility}));
  ok('an old web view skips all of it and keeps the drawn map',o.held<300&&o.inked===0&&o.pic===0&&o.shown==='visible',o);await c.close()}
// A phone that draws slowly isn't made to do it all behind the scene: one slow page, and it lifts.
{const c=await b.newContext(vp),p=await app(c,scene);await p.addInitScript(()=>{const raf=requestAnimationFrame;window.requestAnimationFrame=f=>raf(t=>document.querySelector('.ink')?setTimeout(()=>f(t),600):f(t))});
  await p.goto(URL_);await p.waitForFunction(()=>window.__t&&__t.out,null,{timeout:40000});const o=await p.evaluate(()=>({took:Math.round(__t.out-__t.hold),inked:__t.inked}));
  ok('a phone that draws slowly isn\'t held: the scene lifts after one slow page',o.inked===1&&o.took<5000,o);await c.close()}
// 2. Out of sight, step by step, with a lived-in app, at a phone's sharpness (what gives it away is edges drawn a hair differently).
const c=await b.newContext({...vp,deviceScaleFactor:2.625}),p=await app(c,()=>sessionStorage.setItem('bb-splashed','1'));const go=async()=>{await p.goto(URL_);await p.waitForFunction(()=>window.BEANS_OK)};await go();await p.evaluate(seed);await go();
await p.evaluate(()=>{USER_AT=1e12;renderBeansIfChanged();for(const k of INK_PAGES)if(!BUILT[k]){BUILT[k]=1;LAZY[k]();holdQ(k)}for(const v of [...BDIRTY]){BDIRTY.delete(v);BVIEWS[v]()}if(!EXPLORE_PRE){EXPLORE_PRE=1;renderExplore()}if(!$('st-mode'))renderSettings()});
await p.waitForFunction(()=>inkList().every(inkReady),null,{timeout:20000});await p.waitForTimeout(1500);
await p.addStyleTag({content:'*,*::before,*::after{animation-play-state:paused!important;caret-color:transparent!important}'});
// (The sample data's trophies are announced first; the pictures compared below start once that's gone.)
await p.waitForFunction(()=>!$('toast').classList.contains('show'),null,{timeout:20000});await p.waitForTimeout(700);
const st=()=>p.evaluate(()=>({tab:curSec().id,view:BVIEW,hist:history.length,open:document.querySelectorAll('dialog[open]').length,vd:$('vd-in').innerHTML.length,tm:$('tm-in').innerHTML.length,TM,recent:RECENT.join(),y:scrollY,ink:document.querySelectorAll('.ink').length,inert:document.querySelectorAll('main section[inert],.bview[inert],dialog[inert]').length,from:BFROM,h:document.documentElement.scrollHeight}));
const s0=await st(),shot=async()=>sharp(await p.screenshot()).removeAlpha().raw().toBuffer(),base=await shot();let worst=0,where='',empty=[],wide=[];
const during=async(n,run)=>{// held on its frames until the picture is taken
  await p.evaluate(r=>{window.__raf=window.__raf||requestAnimationFrame;window.__go=0;window.__done=0;window.requestAnimationFrame=f=>__raf(t=>{const w=()=>window.__go?__raf(f):setTimeout(w,15);w()});(0,eval)(r).then(()=>{__done=1})},run);
  await p.waitForTimeout(120);const i=await p.evaluate(()=>{const l=[...document.querySelectorAll('.ink')].filter(e=>getComputedStyle(e).opacity==='0.0019'),e=l[0],r=e&&e.getBoundingClientRect();return {n:l.length,h:r&&r.height,w:r&&r.width,drawn:!!e&&e.checkVisibility({contentVisibilityAuto:true}),real:curSec().getBoundingClientRect().width}});
  const now=await shot();let d=0;for(let k=0;k<now.length;k++)d=Math.max(d,Math.abs(now[k]-base[k]));if(d>worst){worst=d;where=n}
  if(!i.drawn||i.h<800)empty.push([n,i]);if(!/^sheet/.test(n)&&i.w!==i.real)wide.push([n,i.w,i.real]);
  await p.evaluate(()=>{window.__go=1});await p.waitForFunction(()=>window.__done);await p.evaluate(()=>{window.requestAnimationFrame=__raf})};
const l=await p.evaluate(()=>{INKED.clear();SHEETS_WARM=9;return inkList().filter(k=>!k.endsWith('+')&&k!=='beans:'+BVIEW)});ok('all the pages are there to draw',l.length>=18,l);
for(const k of l)await during(k,"inkPage('"+k+"')");for(let i=0;i<5;i++)await during('sheet '+i,"SHEETS_WARM="+i+";warmSheets()");
ok('nothing of it can be seen: the screen doesn\'t change by one shade in 255',worst===0,[worst,where]);
ok('each fills the screen and is really drawn',!empty.length,empty);ok('each is drawn at the width it has when you open it',!wide.length,wide);
const s1=await st();ok('it leaves nothing behind: page, view, history, sheets, timer, recent recipes, scroll',JSON.stringify(s0)===JSON.stringify(s1),[s0,s1]);
// Entrances wait for you.
const tl=await p.evaluate(async()=>{INKED.delete('history');INKED.delete('history+');await inkPage('history');await inkPage('history+');return $('timeline').querySelectorAll('li.in').length});ok('a timeline\'s reveal isn\'t used up out of sight',tl===0,tl);
// A finger that lands while a page is being drawn: it goes at once, and the tap does what your own page says. (Held on its frames, with
// real touches: on a tab, on a card of the page you're on, and on a Beans view drawn while you're on Beans.)
const held=async(code,act)=>{await p.evaluate(c=>{window.__raf=window.__raf||requestAnimationFrame;window.__go=0;window.requestAnimationFrame=f=>__raf(t=>{const w=()=>window.__go?__raf(f):setTimeout(w,15);w()});window.__q=(0,eval)(c)},code);await p.waitForTimeout(150);
  const on=await p.evaluate(()=>{const h=document.elementFromPoint(200,300);return !!(h&&h.closest('.ink'))});const r=await act();await p.evaluate(()=>{window.__go=1;window.requestAnimationFrame=__raf;return __q});await p.waitForTimeout(500);return {on,...r}};
const mid0=async sel=>p.evaluate(s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},sel);
{await p.evaluate(()=>{INKED.delete('recipes');showTab('dial')});await p.waitForTimeout(600);const at=await mid0('.bottomnav [data-bn="beans"]');
 const t=await held("inkPage('recipes')",async()=>{await p.touchscreen.tap(...at);await p.waitForTimeout(80);return p.evaluate(()=>({gone:!document.querySelector('.ink')}))});t.tab=await p.evaluate(()=>curSec().id);ok('a tap on a tab while a page is being drawn ahead still changes tab',t.on&&t.gone&&t.tab==='beans',t);
 await p.evaluate(()=>{INKED.delete('beans:top3');scrollTo(0,0)});const c=await mid0('#beans .crow');const v=await held("inkPage('beans:top3')",async()=>{await p.touchscreen.tap(...c);return {}});v.open=await p.evaluate(()=>$('vd').open&&!!$('vd').dataset.bean);v.left=await p.evaluate(()=>document.querySelectorAll('.ink').length);
 ok('a tap on a coffee while another Beans view is being drawn opens that coffee',v.on&&v.open&&!v.left,v);await p.evaluate(()=>{$('vd').close();showTab('dial')});await p.waitForTimeout(700)}
// Opened while it's being drawn: there at once, usable.
const mid=await p.evaluate(async()=>{INKED.delete('recipes');const q=inkPage('recipes');await new Promise(r=>requestAnimationFrame(r));const was=$('recipes').classList.contains('ink');document.querySelector('.bottomnav [data-bn="recipes"]').click();await new Promise(r=>setTimeout(r,60));const s=$('recipes'),o={was,on:s.classList.contains('pgon'),inert:s.inert,ink:s.classList.contains('ink'),op:getComputedStyle(s).opacity,pos:getComputedStyle(s).position};await q;return o});
ok('a page opened while it\'s being drawn ahead shows and works at once',mid.was&&mid.on&&!mid.inert&&!mid.ink&&mid.op==='1'&&mid.pos!=='fixed',mid);
// A coffee opened while a sheet is being drawn ahead stays.
const vd=await p.evaluate(async()=>{USER_AT=performance.now();SHEETS_WARM=1;const q=warmSheets();await new Promise(r=>requestAnimationFrame(r));openBean(BEANS[0].id);await new Promise(r=>requestAnimationFrame(r));const live=!$('vd').open||!$('vd').inert;await q;await new Promise(r=>setTimeout(r,700));const d=$('vd');return {live,open:d.open,full:$('vd-in').textContent.includes(BEANS[0].name.split(' ')[0]),inert:d.inert,ink:d.classList.contains('ink')}});
ok('a coffee opened while a sheet is being drawn ahead stays open and works',vd.live&&vd.open&&vd.full&&!vd.inert&&!vd.ink,vd);
ok('no page errors',!errs.length,errs);await b.close();process.exit(fails?1:0)})();
