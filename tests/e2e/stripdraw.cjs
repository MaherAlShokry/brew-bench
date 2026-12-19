// #381: nothing inside a sideways strip skips drawing. Cards that each skipped while past the strip's edge
// (content-visibility:auto) were drawn late on a phone, so a swipe brought them in blank and they popped in at the edge
// of the screen: Recipes' brewers, Origins, Varieties, Processes and History. A whole strip may skip while it's off
// screen up or down, never the cards inside it. Checked once the app has set its rows, on every strip of those pages.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);
// Settled: the app has set the rows of Varieties to skip while off screen.
await p.waitForFunction(()=>document.querySelector('#variety [style*="content-visibility"]'),null,{polling:500,timeout:90000}).catch(()=>{});
for(const id of ['recipes','map','variety','process','history']){
  await p.evaluate(id=>{showTab(id);scrollTo(0,0)},id);await p.waitForTimeout(600);
  const r=await p.evaluate(async id=>{const sec=document.getElementById(id),bad=[];let strips=0;const H=document.documentElement.scrollHeight;
    // Down the whole page, so every strip has been near the screen at least once.
    for(let y=0;y<H;y+=innerHeight*.8){scrollTo(0,y);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))}
    for(const el of sec.querySelectorAll('*')){if(!/(auto|scroll)/.test(getComputedStyle(el).overflowX)||el.scrollWidth<=el.clientWidth+4)continue;strips++;
      for(const k of el.querySelectorAll('*'))if(getComputedStyle(k).contentVisibility==='auto')bad.push((el.className||el.tagName)+' > '+String(k.className).slice(0,30))}
    scrollTo(0,0);return {strips,bad:bad.slice(0,4),n:bad.length}},id);
  ok(id+': no card inside a sideways strip skips drawing ('+r.strips+' strips)',r.strips>0&&!r.n,r)}
ok('no page errors',!errs.length,errs);await b.close()})();
