// node tabprof.cjs PORT TAB [prevTabs]: sampled CPU profile of TAB's first visit (perfguard warm-up), self time by function, and by top-level caller
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');const [port,tab,prev='']=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 for(const t of prev.split(',').filter(Boolean)){if(t==='RELOAD'){await p.reload();await p.waitForTimeout(4000);continue}await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000)}
 await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:200});await cdp.send('Profiler.start');
 await p.tap('.bottomnav [data-bn="'+tab+'"]');await p.waitForTimeout(1000);const {profile}=await cdp.send('Profiler.stop');
 const byId={};for(const n of profile.nodes)byId[n.id]=n;const parent={};for(const n of profile.nodes)for(const ch of n.children||[])parent[ch]=n.id;
 const dt=profile.timeDeltas,self={},top={};let tot=0;
 profile.samples.forEach((id,i)=>{const d=(dt[i]||0)/1000;const n=byId[id];const cf=n.callFrame;if(cf.functionName==='(program)'||cf.functionName==='(garbage collector)'){const k2=cf.functionName;self[k2]=(self[k2]||0)+d;tot+=d;return}const k=(cf.functionName||'('+(cf.url?'anon':cf.functionName||'?')+')')+(cf.url?':'+(cf.lineNumber+1):'');if(cf.functionName==='(idle)')return;tot+=d;self[k]=(self[k]||0)+d;
  // top-level JS frame under (root)
  let x=id,chain=[];while(x&&byId[x]){chain.push(byId[x]);x=parent[x]}chain.reverse();const f=chain.find(z=>z.callFrame.url)||chain[1]||n;const tk=(f.callFrame.functionName||'anon')+(f.callFrame.url?':'+(f.callFrame.lineNumber+1):'');top[tk]=(top[tk]||0)+d;const fi=chain.indexOf(f);const deep=chain.slice(fi,fi+5).map(z=>(z.callFrame.functionName||'anon')+':'+(z.callFrame.lineNumber+1)).join('>');(globalThis.DEEP=globalThis.DEEP||{})[deep]=(DEEP[deep]||0)+d});
 console.log(port,tab,'busy ms',Math.round(tot));
 console.log(' self:',Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,16).map(([k,v])=>k+' '+Math.round(v)).join(' | '));
 console.log(' top:',Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,14).map(([k,v])=>k+' '+Math.round(v)).join(' | '));
 console.log(' deep:\n  '+Object.entries(globalThis.DEEP||{}).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>Math.round(v)+' '+k).join('\n  '));
 await b.close()})();
