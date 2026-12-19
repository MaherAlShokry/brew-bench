// QA: Guide > "What does it taste like?" > "Flat, no acidity", with a Hario Skerton Pro or Porlex Mini II on the
// recipe's own grind (e.g. 9 clicks on a V60): it says "Your grind is already at the coarse end of the usual range"
// and, in the same tip, "Usual range on a Hario V60: 7 to 11". 9 is the middle. The one-click nudge rounds to no
// change on these coarse-step grinders and that is read as "at the end".
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){
  const shot=w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-mygrinders',JSON.stringify(['skerton','porlex']))});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof render==='function');await p.waitForTimeout(800);
  for(const [g,br] of [['skerton','v60'],['porlex','v60'],['skerton','frenchpress']]){
    await p.evaluate(([g,br])=>{S.grinder=g;S.brewer=br;S.rec=null;S.setting=base(g,br);render();showTab('guide')},[g,br]);await p.waitForTimeout(500);
    await p.locator('#ts-chips [data-ts="flat"]').scrollIntoViewIfNeeded();await p.click('#ts-chips [data-ts="flat"]');await p.waitForTimeout(400);
    const tx=(await p.locator('#ts-out').textContent()).replace(/\s+/g,' ');const cur=await p.evaluate(()=>dial(S.grinder,S.setting));
    const m=tx.match(/Usual range on .*?: (\S+) to (\S+) on/);
    const says=/already at the coarse end/.test(tx);
    ok(w+'px '+g+' on '+br+' at '+cur+': "at the coarse end" only when the grind is at the top of the range it prints',!says||(m&&m[2]===cur),{range:m&&m[1]+' to '+m[2],tip:tx.slice(0,170)});
    if(shot&&g==='skerton'&&br==='v60'){const o=p.locator('#ts-out');await p.addStyleTag({content:'#toast{display:none!important}'});await o.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await o.screenshot({path:'tsflat.png'})}}
  ok(w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
