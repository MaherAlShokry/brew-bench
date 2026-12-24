// QA: with the browser's text size (page zoom) at 200% on a 360 px phone, the coffee page header breaks: its first tool,
// "Change the banner", sits wholly off the left edge (left -51 px, can't be reached), the second is half off. Emulated as a 180 px wide layout (360 px at 200% zoom).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){
const c=await b.newContext({viewport:{width:180,height:400},hasTouch:true,isMobile:true,deviceScaleFactor:4,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1000);
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForFunction(()=>document.querySelector('#vd .vd-tools button'));await p.waitForTimeout(1000);
const r=await p.evaluate(()=>{const W=document.documentElement.clientWidth;const tools=[...document.querySelectorAll('#vd .vd-tools button')].filter(b=>b.checkVisibility()).map(b=>{const q=b.getBoundingClientRect();return [b.getAttribute('aria-label'),Math.round(q.left),Math.round(q.right)]});
  const t=document.getElementById('vd-title'),w=document.querySelector('#vd .bd-hon .hon-w, #vd .bd-hon');const rg=document.createRange();rg.selectNodeContents(t);const tr=[...rg.getClientRects()];const wr=w&&w.getBoundingClientRect();
  const over=wr?tr.some(q=>q.right>wr.left+2&&q.left<wr.right&&q.bottom>wr.top&&q.top<wr.bottom):false;return {W,off:tools.filter(x=>x[1]<0||x[2]>W),over}});
ok(theme+', 200% text, coffee page: every header tool is on screen',!r.off.length,r.off);
await p.screenshot({path:'qa-zoom200-bean-'+theme+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
