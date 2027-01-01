// QA: (see also Start/Resume: the honey plate #C98A3E under the cream icon is 2.6:1 in every look.) While a brew runs, the timer's Pause button shows its icon on a round plate. In dark mode with the house look
// (Roastery) the plate and the icon are the same cream, so the pause icon is gone: just a blank cream circle beside "Pause".
// template.html:14817 `#timer .tm-sheet .tm-ctl .tm-play.on svg{background:var(--esp)}` — in dark --esp is cream, and the
// icon's fill is the fixed #FFF8EE from :14813. Icons and UI parts need 3:1. Every look and season, light and dark.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));const errs=[];
const looks=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const th of ['light','dark'])for(const [vibe,season] of looks){const tag=th+' '+(season||vibe);
  const c=await b.newContext({viewport:{width:360,height:740},deviceScaleFactor:2,serviceWorkers:'block'});
  await c.addInitScript(([t,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[th,season?{vibe,season}:{vibe}]);
  const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openTimerNow==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>{showTab('recipes');openTimerNow(0)});await p.waitForFunction(()=>$('timer').open&&!$('timer').classList.contains('dlg-pre'));await p.waitForTimeout(700);
  for(const st of ['Start','Pause','Resume']){
  if(st!=='Start'){await p.click('#tm-go');await p.waitForFunction(s=>$('tm-go').getAttribute('aria-label')===s,st);await p.waitForTimeout(500)}
  const r=await p.evaluate(()=>{const s=$('tm-go').querySelector('svg'),path=s.querySelector('path');
    const rgb=c=>{const x=document.createElement('canvas').getContext('2d');x.fillStyle='#000';x.fillStyle=c;x.fillRect(0,0,1,1);x.fillStyle=c;const cv=x.canvas;cv.width=1;cv.height=1;const y=cv.getContext('2d');y.fillStyle=c;y.fillRect(0,0,1,1);return [...y.getImageData(0,0,1,1).data].slice(0,3)};
    const L=a=>{const f=v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4;return .2126*f(a[0])+.7152*f(a[1])+.0722*f(a[2])};
    const bg=getComputedStyle(s).backgroundColor,fg=getComputedStyle(path).fill,l1=L(rgb(bg)),l2=L(rgb(fg));
    return {bg,fg,ratio:+((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2)}});
  ok(tag+': the '+st+' icon stands out from its plate (3:1)',r.ratio>=3,r);
  if(r.ratio<3){const bx=await p.locator('#tm-go').boundingBox();await p.screenshot({path:'timer-'+st.toLowerCase()+'-'+th+'-'+(season||vibe)+'.png',clip:{x:0,y:bx.y-14,width:360,height:bx.height+28}})}}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
