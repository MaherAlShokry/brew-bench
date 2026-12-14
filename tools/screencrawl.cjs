// Screen crawl: every tab, Explore page, Beans view and the main sheets, full length, in light and dark and each look
// (plain, the four seasons, nordic, pure, black), with the clock and random numbers frozen so two builds can be compared
// pixel for pixel. Usage: PORT=8099 node tools/screencrawl.cjs outdir   (then tools/screencmp.cjs a b)
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const seed=require('../tests/e2e/seedbig.cjs');
const PORT=process.env.PORT||8099,OUT=process.argv[2];fs.mkdirSync(OUT,{recursive:true});
const SCREENS=[['brew',"showTab('dial')"],['recipes',"showTab('recipes')"],['beans',"showTab('beans')"],['explore',"showTab('explore')"],['settings',"showTab('settings')"],['log',"showTab('log')"],
 ...['variety','process','map','words','champs','history','tech','wheel','flow','guide'].map(x=>[x,"showTab('explore');showTab('"+x+"')"]),['gear',"showTab('settings');showTab('gear')"],
 ...['log','roasteries','diary','passport','top3'].map(v=>['beans-'+v,"showTab('beans');document.querySelector('#bg-views button[data-v="+v+"]').click()"]),
 ['coffee',"openBean(BEANS[0].id)",1],['recipe',"openRecipe(3)",1],['timer',"showTab('recipes');openTimer(2)",1],['logform',"openLogForm()",1],['profile',"openMe()",1],['picker',"showTab('dial');openSelect($('i-brewer'))",1]];
const LOOKS=(process.env.LOOKS||'plain,winter,spring,summer,autumn,nordic,pure,black').split(',');
(async()=>{const b=await chromium.launch();let n=0;
 for(const theme of ['light','dark'])for(const look of LOOKS){
  const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
  await p.addInitScript(([s,theme,look])=>{let x=7;Math.random=()=>(x=(x*16807)%2147483647)/2147483647;sessionStorage.setItem('bb-splashed','1');
   if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}
   const set=()=>{const h=document.documentElement;h.dataset.theme=theme;const [k,v]=look.includes(':')?look.split(':'):['vibe',look];if(v!=='plain')h.dataset[k]=v;else delete h.dataset.vibe};set();addEventListener('DOMContentLoaded',set)},[seed.toString(),theme,look]);
  await p.goto('http://localhost:'+PORT+'/index.html');await p.waitForTimeout(9000);
  await p.evaluate(([theme,look])=>{const h=document.documentElement;h.dataset.theme=theme;const [k,v]=look.includes(':')?look.split(':'):['vibe',look];if(v!=='plain')h.dataset[k]=v;else delete h.dataset.vibe},[theme,look]);await p.waitForTimeout(800);
  for(const [name,js,sheet] of SCREENS){try{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(()=>scrollTo(0,0));await p.evaluate(js);await p.waitForTimeout(sheet?1200:900);
    // images that load late are waited for, every animation is put at its end
    await p.evaluate(()=>Promise.all([...document.images].filter(i=>!i.complete).slice(0,60).map(i=>new Promise(r=>{i.onload=i.onerror=r;setTimeout(r,1500)}))));
    await p.evaluate(()=>document.getAnimations().forEach(a=>{try{a.finish()}catch(e){try{a.pause()}catch(e){}}}));await p.waitForTimeout(150);
    const f=path.join(OUT,`${theme}-${look.replace(':','_')}-${name}.png`);
    if(sheet){const d=await p.evaluateHandle(()=>[...document.querySelectorAll('dialog[open]')].pop());const H=await p.evaluate(d=>d?Math.min(d.scrollHeight,6000):0,d);
      // a sheet scrolls inside itself: shot a screen at a time
      for(let y=0,k=0;y<Math.max(H,1);y+=800,k++){await p.evaluate(([d,y])=>{if(d)d.scrollTop=y},[d,y]);await p.waitForTimeout(120);await p.screenshot({path:f.replace('.png','-'+k+'.png')});n++}}
    else{await p.screenshot({path:f,fullPage:true});n++}}catch(e){console.log('skip',theme,look,name,String(e.message).slice(0,80))}}
  await c.close()}
 console.log('shots',n);await b.close()})();
