// Cards in sideways strips, and the first groups of cards on the Explore list pages, are drawn by the time they're on
// screen (#219: on a phone, cards at a strip's edge, and the second group on Varieties, came in blank and popped in a
// few frames later). Every frame for a second after each page opens, and while its first strip scrolls, at 6x CPU, any
// card that is on screen but not drawn yet (skipped by content-visibility) is counted. AppFlowsTest does the same in
// the Android WebView.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(c,m,x)=>console.log((c?'  ok  ':'  FAIL')+' '+m+(x!==undefined?'  ('+x+')':''));
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();
 await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(2500);
 const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:6});
 await p.evaluate(()=>{window.__late=[];window.__probe=(tag,n)=>{const Q='.vcard,.pcard,.rcard,.ocard,.chwin';(function f(){const s=document.querySelector('main section.pgon');
   if(s)s.querySelectorAll(Q).forEach(e=>{const r=e.getBoundingClientRect();if(r.width&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight&&!e.checkVisibility({contentVisibilityAuto:true}))__late.push(tag)});
   if(--n>0)requestAnimationFrame(f)})()}});
 for(const t of ['variety','process','recipes','map']){
  await p.evaluate(t=>{scrollTo(0,0);showTab(t);__probe(t,60)},t);await p.waitForTimeout(1500);
  await p.evaluate(t=>{const st=[...document.querySelectorAll('main section.pgon *')].find(e=>e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX));if(!st)return;
   let k=0;__probe(t+' strip',90);(function f(){st.scrollLeft+=24;if(++k<80)requestAnimationFrame(f)})()},t);await p.waitForTimeout(1800);
  const n=await p.evaluate(t=>__late.filter(x=>x.startsWith(t)).length,t);ok(n===0,t+': no card on screen left undrawn as the page opens and its strip scrolls',n+' card-frames')}
 ok(!errs.length,'no page errors',errs.join(' | '));await b.close()})();
