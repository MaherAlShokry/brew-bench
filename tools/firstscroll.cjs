// First visit then scroll straight down (what a phone feels after opening a page): node tools/firstscroll.cjs PORT [pages] [reps]. 4x CPU, fresh app, page opened 4 s
// after start, 700 ms later a steady scroll down (one step a frame, 2 screens a second) for 3 s. Reports main-thread long
// tasks during the scroll and frames over 33 ms.
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const [port,pagesS='map,variety,process,champs,history,tech,words',reps='3']=process.argv.slice(2);
(async()=>{const b=await chromium.launch();
for(const pg of pagesS.split(',')){const res=[];for(let r=0;r<+reps;r++){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
  await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
    window.__LT=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__LT.push([e.startTime,e.duration]))).observe({type:'longtask',buffered:true})}catch(e){}},seed.toString());
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(2500);
  // A bottom-bar page is named tab:NAME and opened from the bar; any other is an Explore page.
  if(/^tab:/.test(pg))await p.evaluate(pg=>document.querySelector('.bottomnav [data-bn="'+pg.slice(4)+'"]').click(),pg);
  else{await p.evaluate(()=>showTab('explore'));await p.waitForTimeout(1500);await p.evaluate(pg=>document.querySelector('#explore [data-go="'+pg+'"]').click(),pg)}
  await p.waitForTimeout(700);
  const m=await p.evaluate(()=>new Promise(res=>{const t0=performance.now(),F=[];let last=t0;const f=t=>{F.push(t-last);last=t;const el=t-t0;window.scrollTo(0,el/1000*2*innerHeight);if(el<3000)requestAnimationFrame(f);else{
      const lt=__LT.filter(x=>x[0]>=t0);res({lt:Math.round(lt.reduce((a,x)=>a+x[1],0)),longest:Math.round(Math.max(0,...lt.map(x=>x[1]))),big:F.filter(x=>x>33).length,lost:Math.round(F.reduce((a,x)=>a+Math.max(0,x-16.7),0))})}};requestAnimationFrame(f)}));
  res.push(m);await c.close()}
 const med=k=>{const a=res.map(x=>x[k]).sort((x,y)=>x-y);return a[a.length>>1]};
 console.log(pg.padEnd(9),'busy',String(med('lt')).padStart(5),'longest',String(med('longest')).padStart(4),'frames>33ms',String(med('big')).padStart(3),'lost',med('lost'))}
await b.close()})();
