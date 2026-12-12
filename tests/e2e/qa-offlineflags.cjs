// QA: offline, the Origins map shows every origin flag (no broken-image icons).
// Found in the sweep of text over photos, long pages and the map (Seasons, light and dark, 320/360/412 px). The flags in
// vendor/flags are not in the service worker's saved files (sw.js SHELL), so a flag you never saw online is missing offline.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const broken=(p,r)=>p.evaluate(r=>[...document.querySelectorAll(r+' img.flg')].filter(i=>i.getClientRects().length&&i.complete&&!i.naturalWidth).map(i=>i.getAttribute('src').replace(/^.*\//,'')),r);
for(const [w,season,theme] of [[320,'winter','dark'],[360,'summer','light'],[412,'spring','dark']]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:w===320?2:1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(([s,t])=>{localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}));localStorage.setItem('bb-theme',t)},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');
  // The app is saved for offline use (as after a first visit), then the phone goes offline and the app is opened again.
  const sw=await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>new Promise(r=>{if(navigator.serviceWorker.controller)return r(true);navigator.serviceWorker.addEventListener('controllerchange',()=>r(true));setTimeout(()=>r(false),10000)})));
  ok(w+'px: the app is saved for offline use',sw);await p.waitForTimeout(1500);
  await c.setOffline(true);await p.reload({timeout:60000});await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(600);
  await p.evaluate(()=>showTab('map'));await p.waitForTimeout(1500);
  ok(w+'px: offline, the Origins map draws its countries',await p.evaluate(()=>document.querySelectorAll('#worldmap path.o').length>20));
  for(let y=0;y<6000;y+=700){await p.evaluate(y=>scrollTo(0,y),y);await p.waitForTimeout(150)}await p.waitForTimeout(800);
  const m=await broken(p,'#map');ok(w+'px: offline, every flag on the Origins map loads',!m.length,{broken:m.length,first:m.slice(0,6)});
  if(w===320){await p.evaluate(()=>{const i=[...document.querySelectorAll('#map img.flg')].find(i=>i.complete&&!i.naturalWidth);if(i)i.closest('.ocard,button,div').scrollIntoView({block:'center'})});await p.waitForTimeout(500);await p.screenshot({path:'offlineflags.png'})}
  const bf=await broken(p,'#vd-in');ok(w+'px: offline, the flags on a coffee page (Nyamasheke, Rwanda) load',!bf.length,{broken:bf});
  ok(w+'px: no errors',!errs.length,errs);await c.close()}
await b.close()})();
