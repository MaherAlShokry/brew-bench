// A slow phone, whole: the browser with its drawing held to a share of one processor, at phone sharpness, with a photo on
// every coffee and an Android browser's name (the app turns its blurs off there), and what reaches the screen after each tap. CDP's CPU slowdown only slows the app's own code: a page that
// is quick to build and slow to draw or move looks fast with it (and did, for a week).
//   node tools/slowphone.cjs PORT [rounds]     each line: first new frame / the new screen up / settled / longest wait / frame time lost (ms)
//   env ONLY='coffee|Map' picks lines, FIRST=1 starts fresh each round (first visits), CPU=0.7 the share, CSS adds a stylesheet,
//   GPU=1 draws through a graphics chip as Android does (one played by the processor, so slower than a phone's: compare builds,
//   don't read it as a phone's time); run it under xvfb-run -a. Outlines with thousands of points only show their cost there.
//   GROUP=name lets two runs go side by side (one per build), each with its own share. Needs root (cgroup v1, as in the cloud container).
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execSync}=require('child_process');
const root=path.join(__dirname,'..'),seed=require(path.join(root,'tests/e2e/seedbig.cjs')),lab=fs.readFileSync(path.join(root,'android/app/src/androidTest/assets/speedlab.js'),'utf8');
const E=process.env,port=process.argv[2]||'8099',rounds=+(process.argv[3]||2),cg='/sys/fs/cgroup/cpu/'+(E.GROUP||'slowphone');
fs.mkdirSync(cg,{recursive:true});fs.writeFileSync(cg+'/cpu.cfs_period_us','10000');fs.writeFileSync(cg+'/cpu.cfs_quota_us',String(Math.round((+E.CPU||(E.GPU?2:.7))*10000)));
const kids=pid=>{let o=[pid];try{for(const k of execSync('pgrep -P '+pid,{stdio:['ignore','pipe','ignore']}).toString().trim().split('\n').filter(Boolean))o=o.concat(kids(+k))}catch(e){}return o};
const tab=t=>[t,"showTab('"+(t==='dial'?'recipes':'dial')+"')","document.querySelector('.bottomnav [data-bn="+t+"]').click()"],page=(n,g)=>[n,"showTab('explore')","document.querySelector('#explore [data-go="+g+"]').click()"];
const F=[...['recipes','beans','explore','settings','dial'].map(tab),page('Varieties','variety'),page('Processes','process'),page('Map','map'),page('Championships','champs'),page('Techniques','tech'),page('Coffee words','words'),page('History','history'),page('Flavour wheel','wheel'),['Gear',"showTab('settings')","showTab('gear')"],
  ...['log','passport','top3','roasteries'].map(v=>['Beans: '+v,"showTab('beans');if(typeof bvStep==='function')bvStep(BVIEW,'coffees');BVIEW='coffees';renderBeanViews()","BVIEW='"+v+"';renderBeanViews()"]),
  ['open a coffee',"showTab('beans')","openBean(BEANS[0].id)"],['close a coffee',"showTab('beans');openBean(BEANS[0].id)","history.back()"],['open a recipe',"showTab('recipes')","openRecipe(0)"],['timer',"showTab('recipes')","openTimerNow(0)"],['a variety',"showTab('variety')","openVariety('geisha')"],['an origin',"showTab('beans')","openOrigin('ethiopia')"],
  ['roastery to coffee',"showTab('beans');openRoaster(BEANS[0].roaster)","openBean(BEANS[0].id)"],['profile',"showTab('dial')","openMe()"]].filter(f=>!E.ONLY||new RegExp(E.ONLY,'i').test(f[0]));
(async()=>{const srv=await chromium.launchServer({...(E.GPU?{headless:false,channel:'chromium'}:{}),args:[...(E.GPU?['--use-gl=angle','--window-size=600,1000']:[]),'--use-angle=swiftshader','--enable-gpu-rasterization','--ignore-gpu-blocklist','--enable-unsafe-swiftshader']}),b=await chromium.connect(srv.wsEndpoint());
const c=await b.newContext({viewport:{width:412,height:870},isMobile:true,hasTouch:true,deviceScaleFactor:2.625,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/133.0.0.0 Mobile Safari/537.36'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
const slow=()=>{for(const pid of kids(srv.process().pid))try{for(const t of fs.readdirSync('/proc/'+pid+'/task'))fs.writeFileSync(cg+'/tasks',t)}catch(e){}};
const start=async()=>{await p.goto('http://localhost:'+port+'/index.html');await p.waitForFunction(()=>window.BEANS_OK);await p.evaluate(lab);if(E.CSS)await p.addStyleTag({content:E.CSS})};
await start();await p.evaluate(seed);await start();await p.evaluate(()=>lab.photos());await start();if(!E.FIRST){await p.waitForTimeout(3000);await p.evaluate(()=>lab.ready())}slow();await p.waitForTimeout(3000);const R={};
for(let r=0;r<rounds;r++){if(E.FIRST){await start();slow();await p.waitForTimeout(4000)}
  for(const [n,setup,act] of F){await p.evaluate(s=>{(0,eval)(s)},setup);await p.waitForTimeout(1600);await b.startTracing(p,{categories:['viz','blink.user_timing']});
    await p.evaluate(a=>new Promise(res=>requestAnimationFrame(()=>{performance.mark('TAP');(0,eval)(a);requestAnimationFrame(()=>performance.mark('UP'));setTimeout(res,1300)})),act);
    const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents,at=k=>ev.find(e=>e.name===k&&/user_timing/.test(e.cat)).ts/1000,tap=at('TAP'),up=at('UP');
    const dr=ev.filter(e=>e.name==='Display::DrawAndSwap'&&e.ph!=='E').map(e=>(e.ts+(e.dur||0))/1000).filter(x=>x>tap).sort((a,b)=>a-b),seen=dr.find(x=>x>up);let gap=0,lost=0,prev=tap;
    // (A quiet 180 ms after the new screen is up is the end of it, not a wait.)
    for(const x of dr){if(prev>=seen&&x-prev>180)break;gap=Math.max(gap,x-prev);lost+=Math.max(0,x-prev-18);prev=x}
    (R[n]=R[n]||[]).push([dr[0]-tap,seen-tap,prev-tap,gap,lost]);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500)}}
const mid=l=>l.sort((a,b)=>a-b)[l.length>>1];console.log(port+(E.FIRST?', first visits':'')+': first frame / up / settled / longest wait / lost');for(const n in R)console.log('  '+n.padEnd(20)+[0,1,2,3,4].map(i=>String(Math.round(mid(R[n].map(x=>x[i])))).padStart(5)).join(''));await b.close();await srv.close()})();
