// QA (#457 kind 2/4): the round pencil on a sheet's photo or logo slot (Add a coffee / Edit a coffee "Photo of the bag",
// Add a roastery "Logo", Edit the calendar "Photo of the box") is a cream icon on a light honey disc. In every dark look
// it is about 1.4-1.9:1, and in light Roastery, Autumn and Summer 2.0-2.95:1 (icons need 3:1). The disc takes the
// season's light accent but the icon stays cream (template.html `.ro-logo-ed`/`.bf5-ed` rules).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const LOOKS=[['roastery'],['pure'],['black'],['nordic'],['seasons','spring'],['seasons','summer'],['seasons','autumn'],['seasons','winter']];
const SHEETS=[['Add a coffee','openBeanEditor(null)','#be-phed'],['Edit a coffee','openBeanEditor(BEANS[0])','#be-phed'],['Add a roastery','openAddRoastery()','#ra-ed'],['Edit the calendar','openCalEditor(CALS[0])','#ac-phed']];
for(const theme of ['light','dark'])for(const [vibe,season] of LOOKS){const shot=theme==='dark'&&vibe==='roastery';
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v,s])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(Object.assign({vibe:v},s?{season:s}:{})))},[theme,vibe,season]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}])));
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openCal==='function');
  const tag=theme+' '+[vibe,season].filter(Boolean).join(' ');
  for(const [name,open,sel] of SHEETS){await p.evaluate(open);await p.waitForSelector('#vd[open] '+sel);await p.waitForTimeout(500);
    const r=await p.evaluate(sel=>{const cv=document.createElement('canvas').getContext('2d');const rgb=c=>{cv.clearRect(0,0,1,1);cv.fillStyle='#000';cv.fillStyle=c;cv.fillRect(0,0,1,1);return [...cv.getImageData(0,0,1,1).data]};
      const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])};
      const e=document.querySelector('#vd '+sel),s=[...e.querySelectorAll('svg path,svg circle,svg rect')].find(x=>getComputedStyle(x).fill!=='none');
      const fg=rgb(getComputedStyle(s).fill),bg=rgb(getComputedStyle(e).backgroundColor),a=lum(fg),z=lum(bg);return {fg:fg.slice(0,3),bg:bg.slice(0,3),ratio:+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2)}},sel);
    ok(tag+': '+name+' sheet, the pencil on its photo slot is at least 3:1 on its disc',r.ratio>=3,r);
    if(shot&&name==='Add a coffee')await p.locator('#vd '+sel).screenshot({path:'qa-sheet-pencil-dark.png'});
    await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300)}
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
