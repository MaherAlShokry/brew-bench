// A user tapping through the app every GAP ms at 4x: every main-thread task over 30 ms, what it was, and when (vs taps).
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const port=process.argv[2];const GAP=+(process.env.GAP||2200);
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const STEPS=(process.env.STEPS||'nav:recipes,nav:beans,nav:explore,go:variety,back,nav:settings,nav:dial,nav:recipes,nav:beans,nav:explore,go:map,back,nav:dial').split(',');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
const cdp=await c.newCDPSession(p);await p.waitForTimeout(+(process.env.WAIT||3000));await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline','disabled-by-default-devtools.timeline.stack']});
const taps=[];const T=()=>p.evaluate(()=>performance.timeOrigin+performance.now());
for(const s of STEPS){const [k,v]=s.split(':');let box=null;
  if(k==='nav')box=await p.evaluate(v=>{const r=document.querySelector('.bottomnav [data-bn="'+v+'"]').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},v);
  if(k==='go')box=await p.evaluate(v=>{const e=document.querySelector('main section.pgon [data-go="'+v+'"], main section.on [data-go="'+v+'"]');if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},v);
  const t=await T();taps.push([t,s]);if(k==='back')await p.evaluate(()=>history.back());else if(box)await p.touchscreen.tap(box[0],box[1]);await p.waitForTimeout(GAP)}
const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
const main=new Set(ev.filter(e=>e.ph==='M'&&e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid));
const M=ev.filter(e=>e.ph==='X'&&main.has(e.pid+':'+e.tid)).sort((a,b)=>a.ts-b.ts);
// trace ts (µs, monotonic) vs performance.timeOrigin+now (ms epoch): align on the first tap's EventDispatch
const firstTouch=M.find(e=>e.name==='EventDispatch'&&/pointerdown|touchstart|click/.test((e.args.data||{}).type||''));const off=firstTouch.ts/1000-taps[0][0];
let longSum=0,blocked=0;const AGG={};
for(const t of M.filter(e=>e.name==='RunTask'&&e.dur>30000)){const ms=t.ts/1000-off;const kids=M.filter(e=>e.ts>=t.ts&&e.ts+e.dur<=t.ts+t.dur&&e!==t);
  const fn=kids.filter(k=>k.name==='FunctionCall'||k.name==='TimerFire'||k.name==='FireIdleCallback'||k.name==='FireAnimationFrame'||k.name==='EventDispatch').map(k=>{const d=k.args.data||{};return k.name+(d.functionName?':'+d.functionName+'@'+d.lineNumber:'')+(d.type?':'+d.type:'')}).slice(0,3).join('>')||'';const fc=kids.filter(k=>k.name==='FunctionCall'&&(k.args.data||{}).functionName).sort((a,b)=>b.dur-a.dur).slice(0,3).map(k=>k.args.data.functionName+'@'+k.args.data.lineNumber+' '+Math.round(k.dur/1000)).join(',');
  const by={};for(const k of kids)if(['UpdateLayoutTree','Layout','Paint','Layerize','ParseHTML'].includes(k.name))by[k.name]=(by[k.name]||0)+k.dur/1000;
  let near=taps[0],dt=1e9;for(const tp of taps){if(ms>=tp[0]-5&&ms-tp[0]<dt){dt=ms-tp[0];near=tp}}
  const bg=dt>700;if(bg){blocked+=t.dur/1000;const key=(fc.split(',')[0]||fn).replace(/ \d+$/,'');AGG[key]=(AGG[key]||0)+t.dur/1000}longSum+=t.dur/1000;
  console.log((bg?'BG ':'   ')+String(Math.round(dt)).padStart(6)+'ms after '+near[1].padEnd(12)+String(Math.round(t.dur/1000)).padStart(5)+' ms  '+fn.slice(0,50).padEnd(50)+' ['+fc+'] '+Object.entries(by).map(([k,v])=>k+' '+Math.round(v)).join(', '))}
const SK={};for(const e of M){if(!['UpdateLayoutTree','Layout'].includes(e.name)||e.dur<5000)continue;const st=(e.args.beginData&&e.args.beginData.stackTrace)||(e.args.data&&e.args.data.stackTrace)||[];if(!st.length)continue;const k=e.name+' < '+st.slice(0,4).map(f=>f.functionName+':'+f.lineNumber).join(' < ');SK[k]=SK[k]||[0,0];SK[k][0]+=e.dur/1000;SK[k][1]++}console.log('FORCED by stack:\n'+Object.entries(SK).sort((a,b)=>b[1][0]-a[1][0]).slice(0,25).map(([k,v])=>Math.round(v[0])+'ms x'+v[1]+'  '+k).join('\n'));
console.log('BG by function:',Object.entries(AGG).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+' '+Math.round(v)).join(' | '));console.log('long tasks total',Math.round(longSum),'ms; in the background (>700 ms after a tap)',Math.round(blocked),'ms');await b.close()})();
