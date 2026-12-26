// QA (#457 kind 5): line icons next to solid ones in one group, in three sheets (house rule: icons are solid).
//  - Your profile (openMe): the Taste / Journey / Over time switcher. Taste (wheel) and Over time (hourglass) are solid,
//    Journey (a route) is a thin line. #466 fixed the profile figures; this row next to them still mixes.
//  - Advent calendar (a calendar's sheet): the Top coffees / Tastes / Origins / Ratings switcher. Origins (globe) is a
//    line icon, the other three are solid.
//  - Edit your profile › Symbol: the chocolate bar, the mountain and the bird are outlines among solid cup, bean,
//    sprout, cherry, flower, lemon, flame, teapot and moon.
// (Advent's Ratings bars are drawn with strokes too, but thick short bars read as solid, so they are left out.)
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const GROUPS=[['Your profile switcher','openMe()','#vd [data-mxt]','qa-icon-mix-profile.png'],["Advent switcher","openCal('cfcal1')",'#vd [data-abt]','qa-icon-mix-advent.png'],['Edit your profile › Symbol','openProfileEditor()','#pf-emoji > button','qa-icon-mix-symbol.png']];
for(const theme of ['light','dark']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Test calendar',roaster:'Roaster',year:2026,n:24,g:50}]));B.forEach((x,i)=>{x.cal={id:'cfcal1',d:i+1}});localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openCal==='function');await p.addStyleTag({content:'#toast{display:none!important}'});
  for(const [name,open,sel,png] of GROUPS){await p.evaluate(open);await p.waitForSelector(sel);await p.waitForTimeout(800);
    const r=await p.evaluate(sel=>{const kind=svg=>{let solid=0,line=0;for(const s of svg.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')){if(!s.getClientRects().length)continue;const cs=getComputedStyle(s);
        if(cs.fill!=='none'&&!/rgba\(\d+, \d+, \d+, 0\)/.test(cs.fill)&&+cs.fillOpacity>=.5)solid++;else if(cs.stroke!=='none'&&parseFloat(cs.strokeWidth)>0)line++}return solid?'solid':line?'line':'none'};
      return [...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&e.querySelector('svg')).map(e=>({icon:(e.getAttribute('aria-label')||e.textContent).trim().slice(0,14),kind:kind(e.querySelector('svg'))}))},sel);
    const r2=r.filter(x=>x.icon!=='Ratings'),kinds=new Set(r2.map(x=>x.kind));
    ok(theme+': '+name+', its icons are all solid (no line icon among them)',r2.length>1&&kinds.size===1&&kinds.has('solid'),r2.filter(x=>x.kind!=='solid').map(x=>x.icon+': '+x.kind));
    if(theme==='light'){const L=p.locator(sel).first().locator('xpath=..');await L.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await L.screenshot({path:png})}
    await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300)}
  ok(theme+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
