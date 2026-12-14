// Transition audit: every tab, page, view and sheet the app opens, each recorded frame by frame. For each action:
// the longest frame (the gap between two drawn frames) and how many frames went over 8.3 ms of work (a 120 Hz frame)
// and over 16.7 ms (a dropped frame at 60 Hz). Run at 1x and at 4x CPU.
// Usage: PORT=8099 RATE=1 node tools/transaudit.cjs [out.json]
const {chromium}=require('playwright');const fs=require('fs');const seed=require('../tests/e2e/seedbig.cjs');
const PORT=process.env.PORT||8099,RATE=+(process.env.RATE||1),out=process.argv[2];
const close="document.querySelectorAll('dialog[open]').forEach(d=>d.close())";
const ACTIONS=[
  ['tab Recipes',"showTab('recipes')"],['tab Beans',"showTab('beans')"],['tab Explore',"showTab('explore')"],['tab Settings',"showTab('settings')"],['tab Brew',"showTab('dial')"],
  ['Explore > Varieties',"showTab('explore');showTab('variety')"],['Explore > Processes',"showTab('explore');showTab('process')"],['Explore > Map',"showTab('explore');showTab('map')"],
  ['Explore > Words',"showTab('explore');showTab('words')"],['Explore > Champs',"showTab('explore');showTab('champs')"],['Explore > History',"showTab('explore');showTab('history')"],
  ['Explore > Techniques',"showTab('explore');showTab('tech')"],['Explore > Wheel',"showTab('explore');showTab('wheel')"],['Settings > Gear',"showTab('settings');showTab('gear')"],
  ['Beans > Top 5',"showTab('beans');document.querySelector('#bg-views button[data-v=top3]').click()"],['Beans > Passport',"showTab('beans');document.querySelector('#bg-views button[data-v=passport]').click()"],
  ['Beans > Diary',"showTab('beans');document.querySelector('#bg-views button[data-v=diary]').click()"],['Beans > Roasteries',"showTab('beans');document.querySelector('#bg-views button[data-v=roasteries]').click()"],
  ['Beans > Coffees',"showTab('beans');document.querySelector('#bg-views button[data-v=coffees]').click()"],['Brew log',"showTab('log')"],
  ['open a coffee',"openBean(BEANS[0].id)"],['close the coffee',close],['open a recipe',"openRecipe(3)"],['close the recipe',close],
  ['open the timer',"openTimer&&openTimer()"],['close the timer',close],['Log a brew',"openLogForm()"],['close Log a brew',close],
  ['profile',"openMe()"],['close profile',close],['brewer picker',"showTab('dial');openSelect($('i-brewer'))"],['close picker',close],
];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});
  const p=await c.newPage();await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}},seed.toString());
  await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForTimeout(20000);
  const cdp=await c.newCDPSession(p);const res=[];
  for(const [name,js] of ACTIONS){
    await p.waitForTimeout(900);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});
    const r=await p.evaluate(js=>new Promise(done=>{const f=[];let last=performance.now(),t0=last;const tick=t=>{f.push(t-last);last=t;if(t-t0<700)requestAnimationFrame(tick);else done(f)};
      requestAnimationFrame(t=>{last=t;t0=t;try{(0,eval)(js)}catch(e){}requestAnimationFrame(tick)})}),js);
    await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
    const worst=Math.round(Math.max(...r)),over60=r.filter(x=>x>20).length;
    res.push({name,worst,over60,frames:r.length});
    console.log(name.padEnd(22),'longest frame',String(worst).padStart(4)+'ms','dropped@60',over60)}
  if(errs.length)console.log('page errors:',errs.slice(0,3));if(out)fs.writeFileSync(out,JSON.stringify(res,null,1));await b.close()})();
