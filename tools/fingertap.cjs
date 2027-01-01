// The realistic tab tap: page settled, setup, WAIT ms (a person reading), then a finger tap; every main-thread slice
// from 200 ms before the tap until the new page's first frame, at 4x, Android setup. REP runs: median tap->page frame.
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const [port,setup,to]=process.argv.slice(2);const WAIT=+(process.env.WAIT||1500),REP=+(process.env.REP||5);
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
if(process.env.INJ)await p.evaluate(process.env.INJ);if(process.env.CSS)await p.addStyleTag({content:process.env.CSS});
const cdp=await c.newCDPSession(p);await p.waitForTimeout(+(process.env.LOAD||10000));const res=[];
for(let r=0;r<REP;r++){await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await p.evaluate(s=>(0,eval)(s),setup);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(WAIT);
  const box=await p.evaluate(v=>{const e=/^[.#\[]/.test(v)?document.querySelector(v):document.querySelector('.bottomnav [data-bn="'+v+'"]');if(/^[.#\[]/.test(v))e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},to);
  await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline']});await p.waitForTimeout(200);
  await p.evaluate(()=>{window.__seen=0;const sec=()=>document.querySelector('main section.pgon');const id0=sec()&&sec().id;const f=t=>{const s=sec();if(s&&s.id!==id0&&!__seen)__seen=t;if(!__seen)requestAnimationFrame(f)};requestAnimationFrame(f)});
  await p.touchscreen.tap(box[0],box[1]);await p.waitForTimeout(900);
  const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
  const main=new Set(ev.filter(e=>e.ph==='M'&&e.name==='thread_name'&&e.args.name==='CrRendererMain').map(e=>e.pid+':'+e.tid));
  const M=ev.filter(e=>e.ph==='X'&&main.has(e.pid+':'+e.tid)).sort((a,b)=>a.ts-b.ts);
  const pd=M.find(e=>e.name==='EventDispatch'&&(e.args.data||{}).type==='pointerdown');if(!pd){continue}
  // the new page's first frame: the first Commit after the showTab task
  const st=M.find(e=>e.ts>pd.ts&&e.name==='FunctionCall'&&/showTab/.test((e.args.data||{}).functionName||''))||M.find(e=>e.ts>pd.ts&&e.name==='TimerFire'&&e.dur>8000);
  const cm=st&&M.find(e=>e.ts>st.ts+st.dur&&e.name==='Commit');const first=cm?Math.round((cm.ts+cm.dur-pd.ts)/1000):null;res.push(first);const pt=M.filter(e=>e.name==='Paint'&&e.ts>st.ts&&e.ts<cm.ts).reduce((a,e)=>a+e.dur,0)/1000;(global.PT=global.PT||[]).push(Math.round(pt));
  if(r===REP-1||process.env.ALL){console.log('-- run',r,'tap->new page frame committed',first,'ms');
    for(const t of M.filter(e=>e.name==='RunTask'&&e.dur>4000&&e.ts>pd.ts-200000&&e.ts<(cm?cm.ts+cm.dur:pd.ts+900000))){const kids=M.filter(e=>e.ts>=t.ts&&e.ts+e.dur<=t.ts+t.dur&&e!==t);
      const top=kids.find(k=>['TimerFire','FireIdleCallback','FireAnimationFrame','EventDispatch','FunctionCall'].includes(k.name));const fc=kids.filter(k=>k.name==='FunctionCall'&&(k.args.data||{}).functionName).sort((a,b)=>b.dur-a.dur).slice(0,2).map(k=>k.args.data.functionName+'@'+k.args.data.lineNumber+' '+Math.round(k.dur/1000));
      const by={};for(const k of kids)if(['UpdateLayoutTree','Layout','Paint','PrePaint','Layerize','Commit'].includes(k.name))by[k.name]=(by[k.name]||0)+k.dur/1000;
      console.log(String(Math.round((t.ts-pd.ts)/1000)).padStart(6),String(Math.round(t.dur/1000)).padStart(5),'ms',(top?top.name+((top.args.data||{}).type?':'+top.args.data.type:''):'').padEnd(26),('['+fc.join(', ')+']').padEnd(44),Object.entries(by).map(([k,v])=>k+' '+Math.round(v)).join(', '))}}}
const s=res.filter(x=>x!=null).sort((a,b)=>a-b);console.log(port,(process.env.LABEL||'').padEnd(10),'tap->new page frame (ms):',res.join(' '),' median',s[s.length>>1],' paint',(global.PT||[]).join(' '));await b.close()})();
