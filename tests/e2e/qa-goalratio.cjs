// QA: Brew tab, Target cup "More body" and "Stronger" (at the default "Clearly"): both promise "a tighter ratio", but
// they move it by one or two ratio steps, and every brewer's step is 0.1 (BREWERS[..].ratio.step). On a V60 at 1:16.7
// (The Ultimate V60) that is 1:16.6 and 1:16.5, i.e. 500 g of water becomes 498 g and 495 g: under 1%, nothing you'd
// taste. Same on the French press and AeroPress. plan() adds dr × step (src/app.js:1425-1428) with dr -1 (body) and -2
// (strong) from GSPEC (src/app.js:1372-1373). The check below asks for at least 3% (about half a ratio point at 1:16).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
for(const name of ['The Ultimate V60','The Ultimate French Press','The Ultimate AeroPress']){
  const r=await p.evaluate(async n=>{const W=ms=>new Promise(r=>setTimeout(r,ms));loadRecipe(RECIPES.findIndex(r=>r.name===n));showTab('dial');await W(300);const o={brewer:BREWERS[S.brewer].name};
    for(const g of ['balance','body','strong']){S.goal=g;S.amt='mid';tune();await W(200);o[g]={ratio:+S.ratio.toFixed(2),water:dialPlan().water,dose:S.dose}}return o},name);
  ok(name+': the recipe loads on the Brew tab',r.balance&&r.balance.ratio>0,r);
  for(const g of ['body','strong']){const d=r.balance.ratio-r[g].ratio,pc=d/r.balance.ratio*100;
    ok(name+' ('+r.brewer+'): "'+(g==='body'?'More body':'Stronger')+'" tightens the ratio by at least 3%',pc>=3,{balanced:'1:'+r.balance.ratio+' ('+r.balance.water+' g)',target:'1:'+r[g].ratio+' ('+r[g].water+' g)',change:'-'+d.toFixed(2)+' ('+pc.toFixed(1)+'%)'})}}
ok('no page errors',!errs.length,errs);await b.close()})();
