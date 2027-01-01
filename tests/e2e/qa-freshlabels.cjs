// QA: a coffee page's freshness line for an older coffee (here 350 days off roast) squeezes the Peak and Lovely
// windows into the left end of the bar, and their two labels print on top of each other ("Pea𝗅sely"). The labels are
// placed at the middle of each window (src/beans.js, the fr2-tk line) with nothing keeping them apart.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [W,theme] of [[360,'light'],[412,'dark']]){
const c=await b.newContext({viewport:{width:W,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// The first coffee, roasted 350 days ago.
await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));const d=new Date(Date.now()-350*864e5);B[0].roastDate=d.toISOString().slice(0,10);localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(800);
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForFunction(()=>document.querySelector('#vd .fr2-tk em'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const [a,c]=[...document.querySelectorAll('#vd .fr2-tk em')].map(e=>e.getBoundingClientRect());const e=document.querySelector('#vd .fr2-tk');const d=document.getElementById('vd');d.scrollTop+=e.getBoundingClientRect().top-300;return {peakRight:Math.round(a.right),lovelyLeft:Math.round(c.left)}});
ok(theme+' '+W+' px, coffee 350 days off roast: the Peak and Lovely labels don\'t overlap',r.peakRight<=r.lovelyLeft,r);
await p.waitForTimeout(300);await p.screenshot({path:'qa-fresh-labels-'+theme+'-'+W+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
