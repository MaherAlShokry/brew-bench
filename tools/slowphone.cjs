// A slow phone, whole: the browser with its drawing held to a share of one processor, with a photo on
// every coffee and an Android browser's name (the app turns its blurs off there), and what reaches the screen after each tap. CDP's CPU slowdown only slows the app's own code: a page that
// is quick to build and slow to draw or move looks fast with it (and did, for a week).
//   node tools/slowphone.cjs PORT [rounds]     each line: first new frame / the new screen up / last wait over 50 ms done / longest wait / frame time lost (ms)
//   env ONLY='coffee|Map' picks lines, FIRST=1 opens a new browser each round, as a phone after an update (a browser kept open has already built its graphics
//   programs, and hid every first-visit freeze from us), WAIT ms after the opening scene, CPU=0.7 the share, CSS adds a stylesheet,
//   GPU=1 draws through a graphics chip as Android does (one played by the processor, so slower than a phone's: compare builds,
//   don't read it as a phone's time); run it under xvfb-run -a. Outlines with thousands of points only show their cost there.
//   GROUP=name lets two runs go side by side (one per build), each with its own share. Needs root (cgroup v1, as in the cloud container).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const root=path.join(__dirname,'..'),seed=require(path.join(root,'tests/e2e/seedbig.cjs')),lab=fs.readFileSync(path.join(root,'android/app/src/androidTest/assets/speedlab.js'),'utf8');
const E=process.env,port=process.argv[2]||'8099',rounds=+(process.argv[3]||2),cg='/sys/fs/cgroup/cpu/'+(E.GROUP||'slowphone');
fs.mkdirSync(cg,{recursive:true});fs.writeFileSync(cg+'/cpu.cfs_period_us','10000');fs.writeFileSync(cg+'/cpu.cfs_quota_us',String(Math.round((+E.CPU||(E.GPU?2:.7))*10000)));
const kids=pid=>{let o=[pid];try{for(const k of execSync('pgrep -P '+pid,{stdio:['ignore','pipe','ignore']}).toString().trim().split('\n').filter(Boolean))o=o.concat(kids(+k))}catch(e){}return o};
const tap=q=>'[...document.querySelectorAll('+JSON.stringify(q)+')].find(x=>x.offsetHeight).click()',tab=t=>[t,"showTab('"+(t==='dial'?'recipes':'dial')+"')","document.querySelector('.bottomnav [data-bn="+t+"]').click()"],page=(n,g)=>[n,"showTab('explore')","document.querySelector('#explore [data-go="+g+"]').click()"];
const F=[...['recipes','beans','explore','settings','dial'].map(tab),page('Varieties','variety'),page('Processes','process'),page('Map','map'),page('Championships','champs'),page('Techniques','tech'),page('Coffee words','words'),page('History','history'),page('Flavour wheel','wheel'),['Gear',"showTab('settings')","showTab('gear')"],
  ...['log','passport','top3','roasteries'].map(v=>['Beans: '+v,"showTab('beans');if(typeof bvStep==='function')bvStep(BVIEW,'coffees');BVIEW='coffees';renderBeanViews()","BVIEW='"+v+"';renderBeanViews()"]),
  ['open a coffee',"showTab('beans')","openBean(BEANS[0].id)"],['close a coffee',"showTab('beans');openBean(BEANS[0].id)","history.back()"],['open a recipe',"showTab('recipes')","openRecipe(0)"],['timer',"showTab('recipes')","openTimerNow(0)"],['a variety',"showTab('variety')","openVariety('geisha')"],['an origin',"showTab('beans')","openOrigin('ethiopia')"],
  ['roastery to coffee',"showTab('beans');openRoaster(BEANS[0].roaster)","openBean(BEANS[0].id)"],['profile',"showTab('dial')","openMe()"],
  // Taps that change a part of the page you're on ('in: ' picks them all).
  ['in: beans, open ones',"showTab('beans')",tap("#beans [data-bqf=open]")],['in: log, open a brew',"showTab('beans');BVIEW='log';renderBeanViews()",tap("#beans .lg-row[aria-expanded=false]")],['in: a coffee word',"showTab('words')",tap("#words [aria-expanded=false]")],['in: championships, a year',"showTab('champs')",tap("#champs [aria-expanded=false]")],['in: gear, a section',"showTab('gear');gearTab('dials')",tap("#gear .ntab button[aria-pressed=false],#gear-tabs button[aria-pressed=false]")],['in: gear, the other dial',"showTab('gear');gearTab('dials')",tap("#gear-dialpick button[aria-pressed=false]")],['in: profile, a part',"openMe()",tap("#vd-in .seg button[aria-pressed=false]")],['in: roastery, rename',"showTab('beans');openRoaster(BEANS.filter(x=>x.roaster)[0].roaster)",tap("#ro-ren")]].filter(f=>!E.ONLY||new RegExp(E.ONLY,'i').test(f[0]));
// A browser of its own, with the app's saved data put back into it (st), so a fresh one starts as a phone does after an update.
const open=async(st,scene)=>{const srv=await chromium.launchServer({...(E.GPU?{headless:false,channel:'chromium'}:{}),args:[...(E.GPU?['--use-gl=angle','--window-size=600,1000']:[]),'--use-angle=swiftshader','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--disable-lcd-text']}),b=await chromium.connect(srv.wsEndpoint());
  const c=await b.newContext({...(st?{storageState:st}:{}),viewport:{width:412,height:870},isMobile:true,hasTouch:true,deviceScaleFactor:2.625,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/133.0.0.0 Mobile Safari/537.36'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
  await p.addInitScript(sc=>{if(!sc)sessionStorage.setItem('bb-splashed','1');else window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},!!scene);
  const slow=()=>{for(const pid of kids(srv.process().pid))try{for(const t of fs.readdirSync('/proc/'+pid+'/task'))fs.writeFileSync(cg+'/tasks',t)}catch(e){}};
  const start=async()=>{await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>window.BEANS_OK&&!document.documentElement.classList.contains('splashing'),null,{timeout:60000});await p.evaluate(lab);if(E.CSS)await p.addStyleTag({content:E.CSS});
    await p.evaluate(()=>{const d=document.createElement('i');d.popover='manual';d.style.cssText='position:fixed;inset:0 auto auto 0;margin:0;border:0;padding:0;width:2px;height:2px;background:#000';document.body.append(d);d.showPopover();
      let n=0;const t=()=>{d.style.background=n++%2?'#000':'#111';requestAnimationFrame(t)};t()})};
  return {b,c,p,slow,start,close:async()=>{await b.close();await srv.close()}}};
const R={};
// (As a finger would: the app holds its background work after a touch.)
const TOUCH="try{USER_AT=performance.now()}catch(e){};";
const round=async({b,p})=>{for(const [n,setup,act] of F){await p.evaluate(s=>{(0,eval)(s)},TOUCH+setup);await p.waitForTimeout(E.FIRST?700:1600);await b.startTracing(p,{categories:['viz','blink.user_timing']});
    await p.evaluate(a=>new Promise(res=>requestAnimationFrame(()=>{performance.mark('TAP');(0,eval)(a);requestAnimationFrame(()=>{performance.mark('UP');setTimeout(()=>{performance.mark('END');res()},1300)})})),TOUCH+act);
    const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents,at=k=>ev.find(e=>e.name===k&&/user_timing/.test(e.cat)).ts/1000,tap=at('TAP'),up=at('UP'),end=at('END');
    const dr=ev.filter(e=>e.name==='Display::DrawAndSwap'&&e.ph!=='E').map(e=>(e.ts+(e.dur||0))/1000).filter(x=>x>tap&&x<end).sort((a,b)=>a-b),seen=dr.find(x=>x>up)||end;let gap=0,lost=0,prev=tap,calm=seen;
    // (The dot changes on every frame, so a gap is always a wait and never the page having nothing left to draw.)
    for(const x of [...dr,end]){const g=x-prev;gap=Math.max(gap,g);lost+=Math.max(0,g-18);if(g>50)calm=Math.max(calm,x);prev=x}
    (R[n]=R[n]||[]).push([(dr[0]||end)-tap,seen-tap,calm-tap,gap,lost]);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500)}};
(async()=>{let o=await open();await o.start();await o.p.evaluate(seed);await o.start();await o.p.evaluate(()=>lab.photos());await o.start();
  if(E.FIRST){await o.p.waitForTimeout(4000);const st=await o.c.storageState({indexedDB:true});await o.close();
    for(let r=0;r<rounds;r++){o=await open(st,1);o.slow();await o.start();o.slow();await o.p.waitForTimeout(+(E.WAIT||500));await round(o);await o.close()}}
  else{await o.p.waitForTimeout(3000);await o.p.evaluate(()=>lab.ready());o.slow();await o.p.waitForTimeout(3000);for(let r=0;r<rounds;r++)await round(o);await o.close()}
  const mid=l=>l.sort((a,b)=>a-b)[l.length>>1];console.log(port+(E.FIRST?', first visits':'')+': first frame / up / smooth from / longest wait / lost');for(const n in R)console.log('  '+n.padEnd(20)+[0,1,2,3,4].map(i=>String(Math.round(mid(R[n].map(x=>x[i])))).padStart(5)).join(''));
  const a=Object.values(R).flat();console.log('  '+'average'.padEnd(20)+[0,1,2,3,4].map(i=>String(Math.round(a.reduce((s,x)=>s+x[i],0)/a.length)).padStart(5)).join(''))})();
