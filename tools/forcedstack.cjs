// node tools/forcedstack.cjs PORT TAB: style or layout passes over 8 ms during TAB's first visit, with the script stack that forced them.
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');const [port,tab]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.stack']});
 await p.tap('.bottomnav [data-bn="'+tab+'"]');await p.waitForTimeout(900);
 const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
 for(const e of ev){if(!/UpdateLayoutTree|^Layout$/.test(e.name)||!e.dur||e.dur<8000)continue;const a=e.args||{};const st=(a.beginData&&a.beginData.stackTrace)||(a.data&&a.data.stackTrace)||a.stackTrace;
  console.log(e.name,Math.round(e.dur/1000)+'ms','els',a.elementCount||'',(a.beginData&&a.beginData.dirtyObjects)||'', st?st.slice(0,6).map(f=>f.functionName+':'+f.lineNumber).join(' < '):'(no stack: lifecycle)')}
 await b.close()})();
