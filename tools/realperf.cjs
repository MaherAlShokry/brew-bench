// Tap cost table: the same actions as tools/perfguard.cjs on two builds served on two ports (A first, then B), 4x CPU. For each: the main thread's total work after the tap (ms) and its longest single task (ms) —
// what a phone feels, unlike perfguard's busy-time, which swings with the machine. Read it as a comparison, not a gate.
// Usage: node tools/realperf.cjs PORT_A PORT_B   (env WAIT=ms settle before measuring; INJ=js run in each page first;
//   QUIET=1 starts each try only once the page's background work has stopped)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
// A bench lived in for a year (24 extra coffees, 150 brews with flavours and notes): some slowdowns only show with a real log.
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));

// ONLY=name,name measures just those actions.
const want=n=>!process.env.ONLY||process.env.ONLY.split(',').includes(n);
const ACTIONS=['tap a rating','roast choice','light/dark','bottom tabs','open a coffee','passport view','passport country','top 5 picker','brew log and back','coffee stack and back','open the timer','first tab visits'];
async function run(port,work){const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();
  const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(+(process.env.WAIT||4000));
  if(process.env.INJ)await p.evaluate(process.env.INJ);const out={};const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
  const frame=work?(await cdp.send('Page.getFrameTree')).frameTree.frame.id:null;
  const CAT=['devtools.timeline','disabled-by-default-devtools.timeline'];
  // In the work pass each try is traced and counted instead of timed; the middle count of the tries is kept.
  const traced=async(fn)=>{await b.startTracing(p,{categories:CAT});await fn();const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;const tn={};for(const e of ev)if(e.name==='thread_name')tn[e.pid+':'+e.tid]=e.args.name;let tot=0,mx=0;for(const e of ev){if(e.ph==='X'&&e.name==='RunTask'&&tn[e.pid+':'+e.tid]==='CrRendererMain'){tot+=e.dur;mx=Math.max(mx,e.dur)}}return{work:Math.round(tot/1000),longest:Math.round(mx/1000)}};
  const mid=list=>({work:med(list.map(x=>x.work)),longest:med(list.map(x=>x.longest))});
  // First visits of the five bottom-bar pages, soon after opening: dropped-frame time over each slide. A first visit
  // happens once per page load, so one reading swung with whatever else the machine was doing; it's taken three times
  // (the page reloaded in between, each a true first visit) and the middle one kept.
  if(!want('first tab visits'));else if(work){const w=await traced(async()=>{for(const t of ['recipes','beans','explore','settings','dial']){await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000)}});out['first tab visits']=w}
  else{const tries=[];for(let k=0;k<3;k++){if(k){await p.reload();await p.waitForTimeout(4000)}let jank=0;for(const t of ['recipes','beans','explore','settings','dial']){await p.evaluate(()=>{window.__fr=[];let l=performance.now();const f=x=>{__fr.push(x-l);l=x;if(__fr.length<54)requestAnimationFrame(f)};requestAnimationFrame(f)});
    await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000);jank+=(await p.evaluate(()=>__fr)).reduce((a,x)=>a+Math.max(0,x-16.7),0)}tries.push(Math.round(jank))}out['first tab visits']=med(tries)}
  await p.waitForTimeout(8000);
  await p.evaluate(()=>{window.__lf=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__lf.push(e.duration)}).observe({type:'long-animation-frame'});window.__ev=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)__ev.push(e.duration)}).observe({type:'event',durationThreshold:16})});
  // QUIET=1: each try starts once the page's own background work (building and warming pages ahead, drawing pictures)
  // has stopped (3.5 s in which no 100 ms timer runs over 25 ms late: the builder itself waits up to 3 s after a touch;
  // idle-callback time can't tell, as any running animation keeps it under a frame), so the reading is the
  // tap's cost alone rather than whatever was running alongside it.
  const quiet=()=>process.env.QUIET?p.evaluate(()=>new Promise(r=>{const t0=performance.now();let ok=0,last=performance.now();const f=()=>{const now=performance.now(),late=now-last-100;last=now;ok=late<25?ok+1:0;if(ok>=35||now-t0>60000)r();else setTimeout(f,100)};setTimeout(f,100)})):0;
  const meas=async(name,fn,n=6,w=700)=>{if(!want(name))return;if(work){const r=[];for(let i=0;i<n;i++){await quiet();r.push(await traced(async()=>{await fn(i);await p.waitForTimeout(w)}))}out[name]=mid(r);return}
    const r=[];for(let i=0;i<n;i++){await p.evaluate(()=>{__ev=[];__lf=[]});await fn(i);await p.waitForTimeout(w);r.push(await p.evaluate(()=>Math.round(__lf.reduce((a,x)=>a+Math.max(0,x-16),0)+Math.max(0,...__ev))))}out[name]=med(r)};
  // The log form folds away on newer builds (opened with its button); older ones show it open.
  await p.evaluate(()=>{showTab('log');if(typeof openLogForm==='function')openLogForm(false)});await p.waitForTimeout(900);
  await meas('tap a rating',i=>p.tap('#l-stars [data-s="'+(i%2?4:3)+'"]'));
  // Newer builds show the log form as a sheet over the page: it is closed before the next page is used.
  await p.evaluate(()=>{if(typeof openDialogs==='function')openDialogs(1).forEach(d=>d.close())});await p.waitForTimeout(400);
  await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(900);
  await meas('roast choice',i=>p.tap('#dial .seg button:has-text("'+(i%2?'Medium':'Light')+'")'));
  await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(900);
  await meas('light/dark',i=>p.tap('#st-mode button:has-text("'+(i%2?'Light':'Dark')+'")'),4,1500);
  await meas('bottom tabs',i=>p.tap('.bottomnav [data-bn="'+(['recipes','settings'][i%2])+'"]'),6,900);
  // The Brew log is a view inside Beans on newer builds: back to the coffees before tapping one.
  await p.evaluate(()=>{(typeof bvStep==='function'&&typeof BVIEW!=='undefined'&&BVIEW!=='coffees'?(BVIEW='coffees',renderBeanViews()):0);showTab('beans')});await p.waitForTimeout(900);
  await meas('open a coffee',async i=>{await p.tap('#beans .crow >> nth='+(i%3));await p.waitForTimeout(700);await p.evaluate(()=>$('vd').close())},5,700);
  await meas('passport view',async i=>{await p.tap('#bg-views [data-v="'+(i%2?'coffees':'passport')+'"]')},6,900);
  // A country in the passport, and the Top 5 picker (a place tapped), each closed after.
  await p.tap('#bg-views [data-v="passport"]');await p.waitForTimeout(900);
  await meas('passport country',async i=>{await p.tap('#bv-passport [data-ppo] >> nth='+(i%3));await p.waitForTimeout(700);await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()))},4,700);
  await p.tap('#bg-views [data-v="top3"]');await p.waitForTimeout(900);
  await meas('top 5 picker',async i=>{await p.tap('#bv-top3 [data-top3] >> nth='+(i%2));await p.waitForTimeout(700);await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()))},4,700);
  await p.tap('#bg-views [data-v="coffees"]');await p.waitForTimeout(600);
  // Settings, then the Brew log over it and back: the page you reported, with the year of brews in it.
  await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(900);
  // The log's way in: the Beans button (older builds: Settings).
  await p.evaluate(()=>showTab(document.querySelector('#bg-views [data-v="log"]')?'beans':'settings'));await p.waitForTimeout(900);
  await meas('brew log and back',async i=>{await p.tap('#bg-views [data-v="log"], #settings [data-go="log"]');await p.waitForTimeout(800);await p.evaluate(()=>history.back())},4,900);
  // Sorted by coffee: a coffee's stack opened, then back to the stacks.
  await p.evaluate(()=>{LF.sort='az';LF.coffee=[];saveLF();showTab('log');renderLogList(1)});await p.waitForTimeout(900);
  await meas('coffee stack and back',async i=>{await p.tap('#l-list [data-lstack] >> nth='+(i%3));await p.waitForTimeout(800);await p.evaluate(()=>history.back())},4,900);
  await p.evaluate(()=>{LF.sort='new';saveLF()});
  await meas('open the timer',async i=>{await p.evaluate(()=>showTab('recipes'));await p.waitForTimeout(300);await p.evaluate(()=>openTimer(2));await p.waitForTimeout(700);await p.evaluate(()=>$('timer').close())},4,700);
  await b.close();return out}
(async()=>{const [A,B]=process.argv.slice(2);const a=await run(A,true);process.env.INJ=process.env.INJB||'';const b=await run(B,true);
console.log('action'.padEnd(24),'work A','work B','|','longest A','longest B');for(const k of Object.keys(a))console.log(k.padEnd(24),String(a[k].work).padStart(6),String(b[k].work).padStart(6),'|',String(a[k].longest).padStart(9),String(b[k].longest).padStart(9))})();
