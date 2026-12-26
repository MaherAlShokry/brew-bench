// QA (#457 kind 6): with the phone's status bar (`--cut-top:32px` on <html>, as the APK sets it), every sheet's top
// buttons move down below the bar (close at y=44 on a coffee, Advent, Search...). Three sheets ignore it: a brewer's
// and a grinder's gear page (Gear › a brewer / a grinder) keep close at y=20 and their picture card at y=12, and New
// recipe keeps close at y=12 and its title at y=18, so close and the title sit under the clock and battery icons.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const SHEETS=[['Hario V60 (gear)',"openGearBrewer('v60')",['#vd-x','#vd .gx-stage']],['1Zpresso ZP6 (gear)','openGearGrinder(Object.keys(GRINDERS)[0])',['#vd-x','#vd .gx-stage']],['New recipe','openRecipeEditor(null)',['#vd-x','#vd-title']],
  ['a coffee (for comparison)','openBean(BEANS[0].id)',['#vd-x']]];
for(const theme of ['light','dark'])for(const w of [320,360,412]){const shot=theme==='light'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});await p.evaluate(()=>document.documentElement.style.setProperty('--cut-top','32px'));
  for(const [name,open,sels] of SHEETS){await p.evaluate(open);await p.waitForSelector('#vd[open] #vd-x');await p.waitForTimeout(800);
    const r=await p.evaluate(sels=>sels.map(s=>{const e=document.querySelector(s);return {s,top:e?Math.round(e.getBoundingClientRect().top):null}}),sels);
    ok(theme+' '+w+': '+name+', top buttons and title start below a 32 px status bar',r.every(x=>x.top!==null&&x.top>=32),r);
    if(shot&&/New recipe|V60/.test(name)){await p.evaluate(()=>{const s=document.createElement('div');s.id='qa-sb';s.style.cssText='position:fixed;left:0;right:0;top:0;height:32px;background:rgba(255,0,0,.35);z-index:2147483647;pointer-events:none';document.querySelector('#vd').appendChild(s)});
      await p.screenshot({path:'qa-sheet-cuttop-'+(name.startsWith('New')?'recipe':'gear')+'.png',clip:{x:0,y:0,width:w,height:160}});await p.evaluate(()=>document.getElementById('qa-sb').remove())}
    await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300)}
  ok(theme+' '+w+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
