// Where one action's time goes: main-thread time by kind (style, layout, paint, script...) and the script functions it
// spent it in, for the ms after the action, 4x CPU, after two warm-up runs. Usage:
//   node tools/brk.cjs PORT "<setup js>" "<action js>" [ms]   e.g. node tools/brk.cjs 8099 "showTab('recipes')" "openTimer(2)"
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));const [port,setup,act,ms]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(12000);
for(let i=0;i<2;i++){await p.evaluate(setup);await p.waitForTimeout(800);await p.evaluate(act);await p.waitForTimeout(1500);await p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}try{$('timer').close()}catch(e){}});await p.waitForTimeout(1500)}
await p.evaluate(setup);await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(500);
await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:250});await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline']});await cdp.send('Profiler.start');
await p.evaluate(act);await p.waitForTimeout(+(ms||1500));const {profile}=await cdp.send('Profiler.stop');const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
const main=new Set(ev.filter(e=>e.ph==='M'&&e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid));
const top={};for(const e of ev)if(e.ph==='X'&&e.dur&&main.has(e.pid+':'+e.tid)&&['UpdateLayoutTree','Layout','Paint','PrePaint','Layerize','Commit','FunctionCall','EvaluateScript','TimerFire','FireAnimationFrame','EventDispatch','ParseHTML','Decode Image','RunTask','HitTest','IntersectionObserverController::computeIntersections'].includes(e.name))top[e.name]=(top[e.name]||0)+e.dur/1000;
console.log(Object.entries(top).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+'='+Math.round(v)).join(' '));
const byId=new Map(profile.nodes.map(n=>[n.id,n]));const par=new Map();for(const n of profile.nodes)for(const x of (n.children||[]))par.set(x,n.id);
const tot={};profile.samples.forEach((id,i)=>{const seen=new Set();let x=id;while(x){const n=byId.get(x);const k=n.callFrame.functionName||'(anon)';if(!seen.has(k)){seen.add(k);tot[k]=(tot[k]||0)+(profile.timeDeltas[i]||0)/1000}x=par.get(x)}});
console.log(Object.entries(tot).filter(([k])=>!/^\((root|idle|program|anon|garbage collector)\)$/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,25).map(([k,v])=>Math.round(v)+' '+k).join(' | '));await b.close()})();
