// QA: the app's own text size set to the largest (Settings, Text size XL), 360 px phone: on Recipes, "Brew by kind" labels
// are wider than their round tiles, so "Champions" is cut at the strip's left edge and "AeroPress" and "Espresso-like"
// run into each other.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.evaluate(()=>localStorage.setItem('bb-ui',JSON.stringify({text:'xl'})));await p.reload();await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>goTab('recipes'));await p.waitForTimeout(1000);await p.evaluate(()=>document.querySelector('#recipes .cups').scrollIntoView({block:'center'}));await p.waitForTimeout(600);
const r=await p.evaluate(()=>{const strip=document.querySelector('#recipes .cups'),s=strip.getBoundingClientRect();const L=[...strip.querySelectorAll('.cupcard>b')].filter(e=>e.checkVisibility());
  const rs=L.map(e=>{const g=document.createRange();g.selectNodeContents(e);const q=g.getBoundingClientRect();return {t:e.textContent.trim(),l:q.left,r:q.right,cut:e.scrollWidth>e.clientWidth+1}});
  const bad=[];rs.forEach((x,i)=>{if(x.cut)bad.push(x.t+' cut');if(i===0&&x.l<s.left-1)bad.push(x.t+' past the strip edge');if(i&&x.l<rs[i-1].r+2)bad.push(rs[i-1].t+' runs into '+x.t)});return bad});
ok(theme+', text size XL, Recipes "Brew by kind": every label is whole and apart from its neighbours',!r.length,r);
await p.screenshot({path:'qa-xl-kinds-'+theme+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
