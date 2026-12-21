// Each main-thread task over a frame (16 ms) in the ms after a tap, in order, with what it was: style, layout, paint, and
// the script functions inside it. As the app runs on Android (user agent, app shell), 4x CPU, the page settled first.
// Usage: node tools/tasks.cjs PORT "<setup js>" "<tap: selector, or js:code>" [ms]
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const [port,setup,tap,ms]=process.argv.slice(2);
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(8000);
if(process.env.CSS)await p.addStyleTag({content:process.env.CSS});if(process.env.INJ)await p.evaluate(process.env.INJ);await p.evaluate(s=>(0,eval)(s),setup);await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(400);
await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline']});
const T0=await p.evaluate(()=>performance.timeOrigin+performance.now());
if(tap.startsWith('js:'))await p.evaluate(s=>(0,eval)(s),tap.slice(3));else await p.tap(tap);
await p.waitForTimeout(+(ms||900));const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
const main=new Set(ev.filter(e=>e.ph==='M'&&e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid));
const M=ev.filter(e=>e.ph==='X'&&main.has(e.pid+':'+e.tid)).sort((a,b)=>a.ts-b.ts);
const tasks=M.filter(e=>e.name==='RunTask'&&e.dur>16000);const t0=tasks.length?Math.min(...M.filter(e=>e.name==='EventDispatch'||e.name==='FunctionCall').map(e=>e.ts)):0;
for(const t of tasks){const kids=M.filter(e=>e.ts>=t.ts&&e.ts+e.dur<=t.ts+t.dur&&e!==t);const by={};
  for(const k of kids)if(['UpdateLayoutTree','Layout','Paint','PrePaint','Layerize','Commit','ParseHTML','Decode Image'].includes(k.name))by[k.name]=(by[k.name]||0)+k.dur;
  const fns={};for(const k of kids)if(k.name==='FunctionCall'||k.name==='TimerFire'||k.name==='FireAnimationFrame'||k.name==='EventDispatch'||k.name==='FireIdleCallback'){const d=k.args&&k.args.data||{};const n=k.name==='FunctionCall'?(d.functionName||'(anon)')+':'+(d.lineNumber||''):k.name+(d.type?'('+d.type+')':'');fns[n]=(fns[n]||0)+k.dur}
  console.log(String(Math.round((t.ts-t0)/1000)).padStart(5)+' ms  '+String(Math.round(t.dur/1000)).padStart(4)+' ms  '+Object.entries(by).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v/1000)).join(', ')+'  |  '+Object.entries(fns).sort((a,b)=>b[1]-a[1]).slice(0,4).map(([k,v])=>k+' '+Math.round(v/1000)).join(', '))}
await b.close()})();
