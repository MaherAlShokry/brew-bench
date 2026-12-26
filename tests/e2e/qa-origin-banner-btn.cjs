// QA (#457 kind 6): an origin's sheet (e.g. Kenya). "Change the banner" sits on a row of its own under the close button
// and isn't lined up with it: 36 px instead of 40, its centre 10 px further right (8 px from the edge instead of 14), and
// a dark disc under a light one. On a coffee's or a roastery's sheet the banner button is one of the round top buttons,
// in the same row and size as close.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark'])for(const w of [320,360,412]){const shot=theme==='light'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.addStyleTag({content:'#toast{display:none!important}'});await p.evaluate(()=>document.documentElement.style.setProperty('--cut-top','32px'));
  await p.evaluate(()=>openOrigin('kenya'));await p.waitForSelector('#vd[open] .bn-btn');await p.waitForTimeout(800);
  const r=await p.evaluate(()=>{const q=s=>{const r=document.querySelector(s).getBoundingClientRect();return {cx:Math.round(r.left+r.width/2),cy:Math.round(r.top+r.height/2),w:Math.round(r.width)}};return {close:q('#vd-x'),banner:q('#vd .bn-btn')}});
  const tag=theme+' '+w;
  ok(tag+': "Change the banner" is the same size as close',r.banner.w===r.close.w,r);
  ok(tag+': "Change the banner" lines up with close (same row, or straight under it)',Math.abs(r.banner.cy-r.close.cy)<=1||Math.abs(r.banner.cx-r.close.cx)<=1,r);
  if(shot)await p.screenshot({path:'qa-origin-banner-btn.png',clip:{x:0,y:0,width:w,height:170}});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
