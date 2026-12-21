// node tabloaf.cjs PORT [tries] [tabs]: perfguard's first-tab-visit jank per tab, with the long animation frames and the scripts in them
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');const port=+process.argv[2],N=+(process.argv[3]||2),T=(process.argv[4]||'recipes,beans,explore,settings,dial').split(',');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
   window.__lo=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries())__lo.push({t:Math.round(e.startTime),d:Math.round(e.duration),r:Math.round(e.renderStart?e.startTime+e.duration-e.renderStart:0),sl:Math.round(e.styleAndLayoutStart?e.startTime+e.duration-e.styleAndLayoutStart:0),s:e.scripts.map(x=>(x.invokerType+':'+(x.sourceFunctionName||x.invoker||'').slice(0,40)+'@'+(x.sourceCharPosition||'')+' '+Math.round(x.duration)))})}).observe({type:'long-animation-frame',buffered:false})}catch(e){}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 for(let k=0;k<N;k++){if(k){await p.reload();await p.waitForTimeout(4000)}
  for(const t of T){const t0=await p.evaluate(()=>{window.__fr=[];let l=performance.now();const f=x=>{__fr.push(x-l);l=x;if(__fr.length<54)requestAnimationFrame(f)};requestAnimationFrame(f);return performance.now()});
   await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000);const r=await p.evaluate(t0=>({fr:__fr,lo:__lo.filter(x=>x.t>=t0-5)}),t0);
   console.log(port,'try'+k,t.padEnd(9),'jank',Math.round(r.fr.reduce((a,x)=>a+Math.max(0,x-16.7),0)));
   for(const l of r.lo)console.log('    +'+Math.round(l.t-t0)+'ms dur',l.d,'render',l.r,'style+layout',l.sl,'|',l.s.join(' ; '))}}
 await b.close()})();
