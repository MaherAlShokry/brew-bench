// QA: Advent box page, "Remove this calendar" at its foot. `#vd .ab-rm{color:var(--adv,#C2413A)}` (template.html ~7783)
// has no dark twin, so in every dark look the red label is 3.4-4.1:1 on the page (needs 4.5:1 at 14.7 px), and 4.4:1 in
// light Roastery. The coffee page's "Remove this coffee" next to it in the app turns to a lighter red in dark
// (rgb(232,131,108)) and reads fine. Older than e7666f8 (6f447e0), found while checking the Advent page redesign.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const theme of ['dark','light'])for(const [vibe,season] of LOOKS){const shot=theme==='dark'&&season==='winter';
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}]));B.slice(0,3).forEach((b,i)=>b.cal={id:'cfcal1',d:i+1});localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>typeof openCal==='function'&&window.BEANS_OK);
  await p.evaluate(()=>openCal('cfcal1'));await p.waitForSelector('#adv-del span');
  const r=await p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d');const rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
    const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    const s=document.querySelector('#adv-del span');let bg=[255,255,255,1];for(let a=s;a;a=a.parentElement){const v=rgba(getComputedStyle(a).backgroundColor);if(v[3]>.99){bg=v;break}}
    const f=rgba(getComputedStyle(s).color),x=lum(f),y=lum(bg);return{fg:getComputedStyle(s).color,bg:'rgb('+bg.slice(0,3)+')',ratio:+((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)}});
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  ok(tag+': "Remove this calendar" is 4.5:1 on the page',r.ratio>=4.5,r);
  if(shot){await p.evaluate(()=>document.getElementById('adv-del').scrollIntoView({block:'center'}));await p.waitForTimeout(600);await p.locator('#adv-del').screenshot({path:'advrm-dark.png'})}
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
