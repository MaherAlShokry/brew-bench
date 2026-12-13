// Scroll audit: each page scrolled by a finger-like swipe at 4x CPU, with the frames that missed (over 20 ms, i.e. a
// dropped frame at 60 Hz) and the longest. Usage: PORT=8099 node tools/scrollaudit.cjs [out.json]
// Headless Chromium draws in software, so this measures the page's own work (script, style, layout, paint); the
// phone's graphics chip adds its own cost on top.
const {chromium}=require('playwright');const fs=require('fs');const seed=require('../tests/e2e/seedbig.cjs');
const PORT=process.env.PORT||8099,out=process.argv[2];
const PAGES=[['dial'],['recipes'],['beans','coffees'],['beans','top3'],['beans','passport'],['beans','diary'],['log'],['explore'],
  ['variety'],['process'],['map'],['words'],['champs'],['history'],['tech'],['settings'],['coffee']];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});
  const p=await c.newPage();await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}},seed.toString());
  await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForTimeout(9000);
  const cdp=await c.newCDPSession(p);const res=[];
  for(const [pg,view] of PAGES){
    await p.evaluate(([pg,view])=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());
      if(pg==='coffee'){openBean(BEANS[0].id);return}
      if(['variety','process','map','words','champs','history','tech'].includes(pg))showTab('explore');showTab(pg);
      if(view&&BVIEW!==view){BVIEW=view;BDIRTY.add(view);renderBeanViews()}scrollTo(0,0)},[pg,view]);
    await p.waitForTimeout(1500);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
    await p.evaluate(()=>{window.__f=[];let last=performance.now();const tick=t=>{window.__f.push(t-last);last=t;if(window.__on)requestAnimationFrame(tick)};window.__on=1;requestAnimationFrame(tick)});
    await cdp.send('Input.synthesizeScrollGesture',{x:195,y:600,yDistance:-1800,speed:1600,gestureSourceType:'touch',repeatCount:1});
    await p.waitForTimeout(400);
    const f=await p.evaluate(()=>{window.__on=0;return window.__f.slice(1)});
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    const miss=f.filter(x=>x>20).length,worst=Math.round(Math.max(0,...f));
    res.push({page:pg+(view?'/'+view:''),frames:f.length,missed:miss,pct:f.length?Math.round(miss/f.length*100):0,worst});
    console.log((pg+(view?'/'+view:'')).padEnd(16),'frames',String(f.length).padStart(4),'missed',String(miss).padStart(3),'('+(f.length?Math.round(miss/f.length*100):0)+'%)','worst',worst+'ms')}
  if(out)fs.writeFileSync(out,JSON.stringify(res,null,1));await b.close()})();
