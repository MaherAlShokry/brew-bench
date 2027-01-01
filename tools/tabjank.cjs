// node tabjank.cjs PORT [tries] : perfguard's first-tab-visits jank, per tab (dropped-frame ms over 54 frames after each tap), page reloaded between tries
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');const port=+process.argv[2],N=+(process.argv[3]||3);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 const T=['recipes','beans','explore','settings','dial'],R={};
 for(let k=0;k<N;k++){if(k){await p.reload();await p.waitForTimeout(4000)}
  for(const t of T){await p.evaluate(()=>{window.__fr=[];let l=performance.now();const f=x=>{__fr.push(x-l);l=x;if(__fr.length<54)requestAnimationFrame(f)};requestAnimationFrame(f)});
   await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000);const fr=await p.evaluate(()=>__fr);(R[t]=R[t]||[]).push(Math.round(fr.reduce((a,x)=>a+Math.max(0,x-16.7),0))+'('+fr.filter(x=>x>50).map(x=>Math.round(x)).slice(0,6).join(',')+')')}}
 for(const t of T)console.log(port,t.padEnd(9),R[t].join('  '));await b.close()})();
