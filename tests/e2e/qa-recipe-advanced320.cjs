// QA: a recipe's sheet at 320 px (e.g. Hybrid method ("Devil" recipe), any "Advanced" recipe). The level tile's word
// breaks in the middle: "Advance" / "d". It fits at 360 and 412. The level shares the six-tile grid with the other
// figures and the word is too wide for a third of a 320 px sheet (the tile has no smaller size or hyphenation for it).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark'])for(const w of [320,360,412]){const shot=theme==='light'&&w===320;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});
  await p.evaluate(()=>openRecipe(RECIPES.findIndex(r=>r.temp2)));await p.waitForTimeout(900);
  const r=await p.evaluate(()=>{const d=document.querySelector('#vd');const tw=document.createTreeWalker(d,NodeFilter.SHOW_TEXT);let n;while((n=tw.nextNode())){const i=n.textContent.indexOf('Advanced');if(i<0||!n.parentElement.getClientRects().length)continue;
     const rg=document.createRange();rg.setStart(n,i);rg.setEnd(n,i+8);const rs=[...rg.getClientRects()].filter(x=>x.width);return {lines:new Set(rs.map(x=>Math.round(x.top))).size,el:n.parentElement.tagName+'.'+n.parentElement.className}}return null});
  ok(theme+' '+w+': the recipe level "Advanced" stays on one line',r&&r.lines===1,r);
  if(shot){const L=p.locator('#vd b',{hasText:'Advanced'}).first();await L.evaluate(e=>e.scrollIntoView({block:'center'}));await p.waitForTimeout(400);const bx=await L.boundingBox();await p.screenshot({path:'qa-recipe-advanced320.png',clip:{x:0,y:Math.max(0,bx.y-150),width:w,height:240}})}
  ok(theme+' '+w+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
