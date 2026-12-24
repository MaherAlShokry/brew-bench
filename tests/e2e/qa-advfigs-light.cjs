// QA: Advent box → Ratings tab, the figures card (average · best · lowest · rated). 232d706 (#431 R5) gave the card the
// light surface (`#vd .ab-rstats{background:var(--surface)!important}`, template.html ~7391) but its captions still take the
// hero's cream (`#vd .ab-st small{color:color-mix(in srgb,var(--crm) 72%,transparent)!important}`, ~7356), which beats
// `#vd .ab-rstats small{color:var(--muted)}` (no !important, ~7396). In every light look the words "average", "best",
// "lowest" and "rated" are cream on cream (~1.1:1): the four figures lose their captions. Dark is fine.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const theme of ['light','dark'])for(const [vibe,season] of LOOKS){const shot=theme==='light'&&vibe==='roastery';
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  // A calendar with the eight coffees behind doors 1-8, all rated.
  await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}]));B.forEach((b,i)=>b.cal={id:'cfcal1',d:i+1});localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>typeof openCal==='function'&&window.BEANS_OK);
  await p.evaluate(()=>openCal('cfcal1'));await p.waitForSelector('#vd [data-abt="rate"]');await p.evaluate(()=>document.querySelector('#vd [data-abt="rate"]').click());
  await p.waitForSelector('#vd .ab-rstats small');
  const r=await p.evaluate(()=>{const cv=document.createElement('canvas').getContext('2d');const rgba=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return[d[0],d[1],d[2],d[3]/255]};
    const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    const card=document.querySelector('#vd .ab-rstats'),bg=rgba(getComputedStyle(card).backgroundColor);
    return [...card.querySelectorAll('.ab-st>small')].map(s=>{const f=rgba(getComputedStyle(s).color),m=f.slice(0,3).map((v,i)=>v*f[3]+bg[i]*(1-f[3])),a=lum(m),z=lum(bg);
      return{t:s.textContent,ratio:+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2)}})});
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  ok(tag+': Ratings figures captions (average, best, lowest, rated) are 4.5:1 on their card',r.length===4&&r.every(x=>x.ratio>=4.5),r);
  if(shot){await p.evaluate(()=>document.querySelector('#vd .ab-rstats').scrollIntoView({block:'center'}));await p.waitForTimeout(600);await p.locator('#vd .ab-rstats').screenshot({path:'advfigs-light.png'})}
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
