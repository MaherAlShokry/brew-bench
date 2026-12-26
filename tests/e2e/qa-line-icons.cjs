// QA (#457 kind 5, house rule "Icons: solid, never line"): groups of line (stroke-only) icons still left in sheets.
//  - A variety (e.g. Geisha) › Brewing it: Grind, Heat, Agitation, Ratio, Brewer, Roast discs.
//  - A process's step (Learn › From seed to cup › Washed) › Variations: the flask icons (and the step's own icon).
//  - Share sheet: the Send row (More, WhatsApp, Telegram, Messages, Email).
//  - Timer: Read each step aloud / Vibrate at each step (beside a solid-filled timer).
//  - Top 5 (Crown your favourites): the Places / Mentions switcher.
//  - An origin (e.g. Kenya): Share this origin (a coffee's own Share is the solid tray icon).
//  - Filter brews (Brew log › Filter): the section icons (Rating's outline star, When, Brewer, Coffee...).
//  - New recipe: the step type icons (Bloom, Pour, Wait, Stir...).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const G=[['Geisha › Brewing it',"openVariety('geisha')",'#vd .vx-gl i'],['Washed › Variations','openFlowBranch(0)','#vd .fx-vars .fx-vi'],['Share › Send row','openShareNow(beanDoc(BEANS[0]))','#sharesheet .s3-app'],
  ['Timer › cue buttons','openTimerNow(0)','#timer .tm-cue'],['Top 5 › switcher','openTop3(new Date().getFullYear())','#t3-mode > button'],['Kenya › Share this origin',"openOrigin('kenya')",'#og-share'],
  ['Filter brews › section icons','openLogFilter()','#selsheet .cs-si'],['New recipe › step types','openRecipeEditor(null)','#vd .se-chip']];
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.addStyleTag({content:'#toast{display:none!important}'});
let n=0;for(const [name,open,sel] of G){await p.evaluate(open);await p.waitForTimeout(1000);
  const r=await p.evaluate(sel=>{const kind=svg=>{let solid=0,line=0;for(const s of svg.querySelectorAll('path,circle,rect,line,polyline,polygon,ellipse')){if(!s.getClientRects().length)continue;const cs=getComputedStyle(s);
      if(cs.fill!=='none'&&!/rgba\(\d+, \d+, \d+, 0\)/.test(cs.fill)&&+cs.fillOpacity>=.5)solid++;else if(cs.stroke!=='none'&&parseFloat(cs.strokeWidth)>0)line++}return solid?'solid':line?'line':'none'};
    return [...document.querySelectorAll(sel)].filter(e=>e.getClientRects().length&&e.querySelector('svg')).map(e=>({icon:(e.getAttribute('aria-label')||e.parentElement.textContent).trim().slice(0,16),kind:kind(e.querySelector('svg'))}))},sel);
  const line=r.filter(x=>x.kind==='line');
  ok(name+': solid icons, no line icons',r.length>0&&!line.length,{found:r.length,line:line.map(x=>x.icon)});
  const L=p.locator(sel).locator('visible=true').first();if(await L.count()){await L.scrollIntoViewIfNeeded().catch(()=>{});await p.waitForTimeout(300);await L.locator('xpath=..').screenshot({path:'qa-line-icons-'+(++n)+'.png'}).catch(()=>{})}
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(300)}
ok('no page errors',!errs.length,errs);await b.close()})();
