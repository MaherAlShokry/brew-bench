// QA (#457 kinds 2/4, light icon on a light disc): in dark mode two pages put a cream icon on a disc of the look's light
// accent, so the icon all but disappears (about 1.1-2.1:1; icons need 3:1).
//  - Techniques: the family headers (Blooming, Pouring, ...). `#tech .tf-ic` takes `background:var(--c)` (a light accent in
//    dark) and its icon `color:var(--crm)` (cream) - src/template.html:11615 and :15959 (stroke #FFF8EE at :11679).
//  - Gear and dials > Grind: the grinder's disc in the dial card. `#gear .gx-tune .gx-th .gx-d{background:var(--kc);
//    color:var(--crm)}` - src/template.html:15263; in dark --kc is the light accent (dark Pure: white icon on #F4F4F5).
// Light mode is fine everywhere (a cream icon on an espresso or deep accent disc).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
for(const theme of ['light','dark'])for(const [vibe,season] of LOOKS){const shot=theme==='dark'&&(vibe==='pure'||season==='winter');
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
  // The icon's main ink (the paint most of its shapes use) against its disc.
  const measure=sel=>p.evaluate(sel=>{const cv=document.createElement('canvas').getContext('2d');const P=s=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=s;cv.fillRect(0,0,1,1);const d=cv.getImageData(0,0,1,1).data;return [d[0],d[1],d[2],d[3]/255]};
    const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
    return [...document.querySelectorAll(sel)].slice(0,3).map(e=>{const bg=P(getComputedStyle(e).backgroundColor),cnt={};
      for(const sh of e.querySelectorAll('svg path,svg circle,svg rect,svg line,svg polyline,svg ellipse')){const k=getComputedStyle(sh);if(k.display==='none')continue;
        for(const [pp,on] of [[k.fill,+k.fillOpacity],[k.stroke,parseFloat(k.strokeWidth)>0?+k.strokeOpacity:0]]){if(pp==='none'||!on)continue;const q=P(pp);if(q[3]*on<.3)continue;const key=q.slice(0,3).join(',');cnt[key]=(cnt[key]||0)+1}}
      const ink=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0].split(',').map(Number),x=L(ink),y=L(bg);
      return {name:(e.closest('h3,.gx-th')||e).textContent.trim().slice(0,22),ratio:+((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2),disc:bg.slice(0,3).map(Math.round),ink}})},sel);
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  await p.evaluate(()=>goTab('tech'));await p.waitForSelector('#tech .tf-ic svg');await p.waitForTimeout(600);
  const t=await measure('#tech .tf-ic');ok(tag+': Techniques family icons (Blooming, Pouring...) are 3:1 on their discs',t.length&&t.every(x=>x.ratio>=3),t);
  if(shot)await p.locator('#tech h3:has(.tf-ic)').first().screenshot({path:'qa-darkdiscs-tech-'+(season||vibe)+'.png'});
  await p.evaluate(()=>goTab('gear'));await p.waitForSelector('#gear .gx-tune .gx-th .gx-d svg');await p.waitForTimeout(600);
  const g=await measure('#gear .gx-tune .gx-th .gx-d');ok(tag+': Gear and dials, the grinder icon is 3:1 on its disc',g.length&&g.every(x=>x.ratio>=3),g);
  if(shot)await p.locator('#gear .gx-tune .gx-th').first().screenshot({path:'qa-darkdiscs-gear-'+(season||vibe)+'.png'});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
