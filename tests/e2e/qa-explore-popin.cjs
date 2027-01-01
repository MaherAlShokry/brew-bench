// QA: first visit to an Explore page on a wide screen (tablet, desktop). Since 3e5922b/c6bb5cc the pages are built in the
// background with the cards past the third of the first rows held unstyled (.cvhold = content-visibility:hidden,
// src/app.js:2160 cvHoldKids; template.html:18216) and let go one per idle moment after the page shows. "Three cards" is
// what fits across a phone; at 1280 px six or more fit, so the first frame shows the row's first cards and blank slots
// beside them that fill in a moment later (pop-in inside the first screen).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [412,1280])for(const page of ['variety','process']){
const c=await b.newContext({viewport:{width:w,height:844},serviceWorkers:'block',deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(5000);
// Explore, then (as a person would, a moment later) the page: what the first two frames after the tap show.
const r=await p.evaluate(page=>new Promise(res=>{showTab('explore');setTimeout(()=>{showTab(page);requestAnimationFrame(()=>requestAnimationFrame(()=>{const vh=innerHeight,vw=innerWidth;
  const held=[...document.querySelectorAll('#'+page+' .vcard,#'+page+' .pcard')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.top<vh&&r.bottom>0&&r.left<vw&&r.right>0&&(e.closest('.cvhold,.vhold')||getComputedStyle(e).contentVisibility==='hidden')});
  res(held.map(e=>Math.round(e.getBoundingClientRect().left)+','+Math.round(e.getBoundingClientRect().top)))}))},800)}),page);
ok(w+' px, '+page+' first visit: no card on the first screen is held blank in the first frames',!r.length,r);
if(w===1280&&page==='variety')await p.screenshot({path:'qa-explore-popin.png'});
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
