// Speed check for a pull request: the same common actions timed on the base build (BASE, default port 8098) and the
// pull request's build (PR, port 8099), interleaved run by run so both see the same machine, at 4x CPU slowdown.
// For each action: how long the main thread stays busy after the tap (long-frame time past 16 ms, summed) and the tap
// to the next frame. An action counts as slower only when its median is both 30% and 30 ms worse; those are measured
// again, and only a slowdown that holds fails the check. Writes perfguard.json and perfguard.md (a table for the PR).
// Timings on a shared machine swing by 30 ms either way, so a second pass also counts the work each action makes the
// browser do, which doesn't depend on how busy the machine is: elements restyled, layout objects recalculated and
// screens painted (from a browser trace). Work that grows by 25% and a clear margin, again when counted a second time,
// fails the check too: that is how a change that quietly makes every tap redo more shows up, even when the clock
// happens to hide it.
// (Painted area counts how much is painted, not how costly it is to paint: a picture and 300 shapes over the same
// area count the same.)
// Usage: node tools/perfguard.cjs [rounds]   (needs Playwright; serve both builds first)
const {chromium}=require('playwright');const path=require('path'),fs=require('fs');
// A bench lived in for a year (24 extra coffees, 150 brews with flavours and notes): some slowdowns only show with a real log.
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));
const BASE=+(process.env.BASE||8098),PR=+(process.env.PR||8099),ROUNDS=+(process.argv[2]||3);
// ONLY=name,name times just those actions (to check a fix quickly); UA=droid measures as the Android app runs (blur off).
const ONLY=process.env.ONLY?process.env.ONLY.split(','):null,want=a=>!ONLY||ONLY.includes(a);
const ACTIONS=['tap a rating','roast choice','light/dark','bottom tabs','open a coffee','passport view','passport country','top 5 picker','brew log and back','coffee stack and back','open the timer','first tab visits'];
// The work in one browser trace of the page's own frame: elements restyled, layout objects recalculated, and the area
// painted in screens (each paint counted up to 6 screens: a scrolling layer reports its whole length).
function workOf(buf,frame){const ev=JSON.parse(buf.toString()).traceEvents,F=String(frame).toUpperCase(),V=390*844;let st=0,lo=0,pa=0;
  for(const e of ev){if(e.ph!=='X'&&e.ph!=='B')continue;const a=e.args||{},fr=String((a.beginData&&a.beginData.frame)||(a.data&&a.data.frame)||'').toUpperCase();if(fr&&fr!==F)continue;
    if(e.name==='UpdateLayoutTree')st+=a.elementCount||0;else if(e.name==='Layout'&&a.beginData)lo+=a.beginData.dirtyObjects||0;
    else if(e.name==='Paint'&&a.data&&a.data.clip){const c=a.data.clip,w=Math.abs(c[2]-c[0]),h=Math.abs(c[5]-c[1]);pa+=Math.min(w*h,6*V)/V}}
  return {style:st,layout:lo,paint:Math.round(pa*10)/10}}
async function run(port,work){const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',...(process.env.UA==='droid'?{userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'}:{})});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.addInitScript(s=>{if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
  // Opened as a person does, scene and all, on both builds: once as a new version, then again. (Skipping the scene, the app got
  // its pages ready in the middle of the taps measured here instead of behind it.) First taps come a second after it lifts.
  const gone=async()=>{await p.waitForFunction(()=>window.BEANS_OK&&!document.documentElement.classList.contains('splashing'),null,{timeout:60000});await p.waitForTimeout(1000)};
  await p.goto('http://localhost:'+port+'/index.html');await gone();await p.reload();
  const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await gone();
  const out={};const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
  const frame=work?(await cdp.send('Page.getFrameTree')).frameTree.frame.id:null;
  const CAT=['devtools.timeline','disabled-by-default-devtools.timeline'];
  // In the work pass each try is traced and counted instead of timed; the middle count of the tries is kept.
  const traced=async(fn)=>{await b.startTracing(p,{categories:CAT});await fn();return workOf(await b.stopTracing(),frame)};
  const mid=list=>({style:med(list.map(x=>x.style)),layout:med(list.map(x=>x.layout)),paint:med(list.map(x=>x.paint))});
  // First visits of the five bottom-bar pages, soon after opening: dropped-frame time over each slide. A first visit
  // happens once per page load, so one reading swung with whatever else the machine was doing; it's taken three times
  // (the page reloaded in between, each a true first visit) and the middle one kept.
  if(!want('first tab visits'));else if(work){const w=await traced(async()=>{for(const t of ['recipes','beans','explore','settings','dial']){await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000)}});out['first tab visits']=w}
  else{const tries=[];for(let k=0;k<3;k++){if(k){await p.reload();await gone()}let jank=0;for(const t of ['recipes','beans','explore','settings','dial']){await p.evaluate(()=>{window.__fr=[];let l=performance.now();const f=x=>{__fr.push(x-l);l=x;if(__fr.length<54)requestAnimationFrame(f)};requestAnimationFrame(f)});
    await p.tap('.bottomnav [data-bn="'+t+'"]');await p.waitForTimeout(1000);jank+=(await p.evaluate(()=>__fr)).reduce((a,x)=>a+Math.max(0,x-16.7),0)}tries.push(Math.round(jank))}out['first tab visits']=med(tries)}
  await p.waitForTimeout(8000);
  await p.evaluate(()=>{window.__lf=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__lf.push(e.duration)}).observe({type:'long-animation-frame'});window.__ev=[];new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.interactionId)__ev.push(e.duration)}).observe({type:'event',durationThreshold:16})});
  const meas=async(name,fn,n=6,w=700)=>{if(!want(name))return;if(work){const r=[];for(let i=0;i<n;i++)r.push(await traced(async()=>{await fn(i);await p.waitForTimeout(w)}));out[name]=mid(r);return}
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
(async()=>{const S={base:{},pr:{}};const add=(k,o)=>{for(const [a,v] of Object.entries(o))(S[k][a]=S[k][a]||[]).push(v)};
  const med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1];
  for(let r=0;r<ROUNDS;r++){add('base',await run(BASE));add('pr',await run(PR))}
  // First tab visits swing most from run to run (the same build measured against itself moved by 60 ms), so it needs a
// bigger change to count: 40% and 60 ms.
  const LIM={'first tab visits':[1.4,60]},slower=a=>{const b=med(S.base[a]),q=med(S.pr[a]),[r,ms]=LIM[a]||[1.3,30];return q>b*r&&q-b>ms};
  let bad=ACTIONS.filter(a=>S.base[a]&&slower(a));
  // A slowdown is only believed if it holds when measured again.
  // QUICK=1: one pass, no recheck and no work count (a quick look while fixing).
  if(process.env.QUICK){for(const a of ACTIONS.filter(a=>S.base[a]))console.log(a.padEnd(24),String(med(S.base[a])).padStart(5),String(med(S.pr[a])).padStart(5),'  ',S.base[a].join('/'),'|',S.pr[a].join('/'));return}
  if(bad.length){for(let r=0;r<ROUNDS;r++){add('base',await run(BASE));add('pr',await run(PR))}bad=bad.filter(slower)}
  const rows=ACTIONS.filter(a=>S.base[a]).map(a=>({action:a,base:med(S.base[a]),pr:med(S.pr[a]),slower:bad.includes(a)}));
  // The work pass: each build counted once, in turn; an action whose work grew is counted again on both, and only
  // growth that holds (in the smaller of its two counts) fails.
  const W={base:[],pr:[]},KEYS=[['style','elements restyled',300],['layout','layout objects',300],['paint','screens painted',1]];
  W.base.push(await run(BASE,true));W.pr.push(await run(PR,true));
  const least=(k,a,m)=>Math.min(...W[k].map(o=>o[a]&&o[a][m]).filter(v=>v!=null));
  const grew=(a,m,abs)=>{const x=least('base',a,m),y=least('pr',a,m);return y>x*1.25&&y-x>=abs};
  const wbad=()=>ACTIONS.filter(a=>W.base[0][a]&&KEYS.some(([m,,abs])=>grew(a,m,abs)));
  if(wbad().length){W.base.push(await run(BASE,true));W.pr.push(await run(PR,true))}
  const wb=wbad();
  const wrows=ACTIONS.filter(a=>W.base[0][a]&&W.pr[0][a]).map(a=>({action:a,...Object.fromEntries(KEYS.map(([m])=>[m,[least('base',a,m),least('pr',a,m)]])),more:wb.includes(a)}));
  for(const a of wb)if(!bad.includes(a))bad.push(a+' (work)');
  fs.writeFileSync('perfguard.json',JSON.stringify({rows,wrows,bad},null,1));
  const md='### Speed check\nBusy time after each action (ms, median of '+(S.base[(rows[0]||{}).action]||[]).length+' interleaved runs, 4x CPU). Lower is better; only a slowdown of 30% and 30 ms (first tab visits: 40% and 60 ms) that holds when measured again fails.\n\n| Action | Base | This PR | |\n|---|---:|---:|---|\n'+
    rows.map(r=>'| '+r.action+' | '+r.base+' | '+r.pr+' | '+(r.slower?'**slower**':r.pr<r.base*0.8&&r.base-r.pr>20?'faster':'')+' |').join('\n')+'\n';
  const f=([x,y])=>x===y?String(y):x+' → '+y;
  const md2='\n**Work done after each action** (counted from a browser trace, so it doesn\'t swing with the machine): elements restyled, layout objects recalculated, screens painted. Growth of 25% and 300 elements or objects (or 1 screen) that holds when counted again fails.\n\n| Action | Restyled | Layout | Painted | |\n|---|---:|---:|---:|---|\n'+
    wrows.map(r=>'| '+r.action+' | '+f(r.style)+' | '+f(r.layout)+' | '+f(r.paint)+' | '+(r.more?'**more work**':KEYS.every(([m])=>r[m][1]<=r[m][0])&&KEYS.some(([m,,abs])=>r[m][0]-r[m][1]>=abs)?'less':'')+' |').join('\n')+'\n';
  fs.writeFileSync('perfguard.md',md+md2);console.log(md2);console.log(md);if(bad.length){console.log('Slower: '+bad.join(', '));process.exitCode=1}})();
