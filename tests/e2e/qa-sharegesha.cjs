// QA: Brew tab > Share, with a recipe chosen and Geisha from Ethiopia: the sheet's title reads
// 'Kalita pulse pour: Ethiopian Gesha ("Gesha 1931" and forest selections)', while the Brew tab, the pickers and the
// Brew card all trim the bracket ("Ethiopian Gesha", "Geisha"). Same without a recipe ("My brew: Geisha (Gesha)").
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){
  const shot=w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function');await p.waitForTimeout(800);
  for(const [v,rec] of [['geisha:ethiopia',true],['geisha',false]]){
    await p.evaluate(([v,rec])=>{if(rec)loadRecipe(RECIPES.findIndex(r=>r.name==='Kalita pulse pour'));else{S.rec=null;S.brewer='v60'}S.variety=v;S.region=v.includes('ethiopia')?'ethiopia':'panama';render();showTab('dial')},[v,rec]);await p.waitForTimeout(500);
    const brewTab=(await p.locator('#ds-coffee').textContent()).trim();
    await p.waitForSelector('#ab-share:not([hidden])');await p.click('#ab-share');await p.waitForSelector('#sh-in .sh-eb',{state:'visible'});await p.waitForTimeout(400);
    const t=(await p.locator('#sh-in .sh-eb').textContent()).trim();
    ok(w+'px '+v+(rec?' with a recipe':'')+': share title has no bracketed long name',!/[()]/.test(t),{title:t,brewTab});
    if(shot&&rec)await p.screenshot({path:'sharegesha.png',clip:{x:0,y:Math.max(0,(await p.locator('#sh-in .sh-eb').boundingBox()).y-40),width:w,height:160}});
    await p.evaluate(()=>{const d=document.getElementById('sharesheet');if(d&&d.open)d.close()});await p.waitForTimeout(300)}
  ok(w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
