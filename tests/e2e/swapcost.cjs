// Two tolls a slow phone paid on common taps, kept off here.
// 1. Showing or hiding a part with content-visibility: if its style containment comes and goes with it, the browser recounts the lists of
//    the whole app each time (12 ms at 4x, on every tab and every section let in). What's switched keeps contain:style both ways.
// 2. Light/dark: every button started a colour change of its own, which the app then ended at once (longer than the fade itself).
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');let fails=0;const ok=(n,c,x)=>{console.log((c?'ok  ':'FAIL')+' '+n+(c?'':' '+JSON.stringify(x)));if(!c)fails++};
(async()=>{const b=await chromium.launch(),errs=[];const open=async native=>{const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',colorScheme:'light'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(n=>{sessionStorage.setItem('bb-splashed','1');if(n)window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},native);const go=async()=>{await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK)};await go();await p.evaluate(seed);await go();
  // (Opened as the Android app, the opening scene plays: nobody can press anything under it, and pages still being got ready change with the look.)
  await p.waitForFunction(()=>!document.documentElement.classList.contains('splashing'),null,{timeout:15000});await p.waitForTimeout(1500);return p};
const p=await open(true);
const has=e=>/style|content|strict/.test(e);
const shown=await p.evaluate(async()=>{const o=[],c=e=>getComputedStyle(e).contain;for(const t of ['recipes','beans','explore','map','settings','dial']){const s=$(t),was=c(s);showTab(t);await new Promise(r=>setTimeout(r,450));o.push([t,was,c(s)])}return o});
ok('a page keeps its containment hidden and shown',shown.every(x=>has(x[1])&&has(x[2])),shown);
const views=await p.evaluate(()=>[...document.querySelectorAll('.bview')].map(e=>[e.id,e.hidden,getComputedStyle(e).contain]));ok('so do the Beans views',views.length>4&&views.every(x=>has(x[2])),views);
// (Only a wide screen's sheets, which slide up, hold any.)
await p.setViewportSize({width:900,height:844});await p.waitForTimeout(300);
const sheet=await p.evaluate(async()=>{openBean(BEANS[0].id);const l=[...document.querySelectorAll('#vd .vdh')],a=l.map(e=>getComputedStyle(e).contain);await new Promise(r=>setTimeout(r,1100));const z=l.map(e=>[e.classList.contains('vdh'),getComputedStyle(e).contain]);$('vd').close();return {a,z}});
ok('and the lower sections of a coffee, held and let in',sheet.a.length>1&&sheet.a.every(has)&&sheet.z.every(x=>!x[0]&&has(x[1])),sheet);
await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);
await p.evaluate(()=>{showTab('settings');window.__n=0;document.addEventListener('transitionrun',e=>{if(e.target.tagName==='BUTTON'&&/color|shadow/.test(e.propertyName))__n++},true)});await p.waitForTimeout(700);
const flip=async(q,m)=>{await q.tap('#st-mode button:has-text("'+m+'")');await q.waitForTimeout(150);await q.waitForFunction(()=>!document.documentElement.matches(':active-view-transition'),null,{timeout:4000}).catch(()=>{});await q.waitForTimeout(900);return q.evaluate(()=>({dark:document.documentElement.classList.contains('zdk'),set:document.documentElement.dataset.theme,held:[...document.querySelectorAll('button')].filter(b=>b.style.transitionProperty).length,n:window.__n,paper:getComputedStyle(document.body).backgroundColor,bar:[...document.head.querySelectorAll('meta[name="theme-color"]')].map(x=>x.content)}))};
const d=await flip(p,'Dark'),l=await flip(p,'Light');ok('light/dark works by a tap, both ways',d.dark&&d.set==='dark'&&!l.dark&&l.set==='light'&&d.paper!==l.paper,[d,l]);
ok('no more than the tapped switch\'s own buttons change colour by themselves',l.n<=16,l.n);ok('the buttons have their colour changes back afterwards',d.held===0&&l.held===0,[d.held,l.held]);
// The website's browser bar still follows; the Android app has none.
const w=await open(false);await w.evaluate(()=>showTab('settings'));await w.waitForTimeout(700);const wd=await flip(w,'Dark'),wl=await flip(w,'Light');ok('on the website the browser bar follows light and dark',wd.bar.length>0&&wd.bar.every((x,i)=>x!==wl.bar[i]),[wd.bar,wl.bar]);
const top=await w.evaluate(async()=>{const a=curTheme();$('themebtn').click();await new Promise(r=>setTimeout(r,900));return [a,curTheme()]});ok('the top bar\'s theme button changes it too',top[0]!==top[1],top);
ok('no page errors',!errs.length,errs);await b.close();console.log(fails?fails+' failed':'all ok');process.exit(fails?1:0)})();
