// Exact style comparison of two builds: every element's computed style on every main screen and sheet, light and dark,
// plain and a season. Only the stylesheet should differ between the builds, so the elements line up one to one.
// Usage: A=8097 B=8099 node tools/stylecheck.cjs [looks]   (prints each differing element with its properties)
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');
const A=process.env.A||8097,B=process.env.B||8099,LOOKS=(process.argv[2]||'plain,winter').split(',');
const SCREENS=[['brew',"showTab('dial')"],['recipes',"showTab('recipes')"],['beans',"showTab('beans')"],['explore',"showTab('explore')"],['settings',"showTab('settings')"],['log',"showTab('log')"],
 ...['variety','process','map','words','champs','history','tech','wheel','flow','guide'].map(x=>[x,"showTab('explore');showTab('"+x+"')"]),['gear',"showTab('settings');showTab('gear')"],
 ...['log','roasteries','diary','passport','top3'].map(v=>['beans-'+v,"showTab('beans');document.querySelector('#bg-views button[data-v="+v+"]').click()"]),
 ['coffee',"openBean(BEANS[0].id)"],['coffee2',"openBean(BEANS[3].id)"],['recipe',"openRecipe(3)"],['timer',"showTab('recipes');openTimer(2)"],['logform',"openLogForm()"],['profile',"openMe()"],['picker',"showTab('dial');openSelect($('i-brewer'))"],
 ['trophies',"typeof openTrophies==='function'&&openTrophies()"],['roastery',"openRoaster(BEANS[0].roaster)"]];
const dump=()=>{const all=[...document.querySelectorAll('*')].filter(e=>{const s=e.closest('main>section');if(s&&!s.classList.contains('pgon'))return false;const d=e.closest('dialog');if(d&&!d.open)return false;const v=e.closest('.bview');return !(v&&v.hidden)}),out=new Array(all.length);
  for(let i=0;i<all.length;i++){const e=all[i],cs=getComputedStyle(e),o={};for(let k=0;k<cs.length;k++){const p=cs[k];o[p]=cs.getPropertyValue(p)}
    for(const ps of ['::before','::after']){const c2=getComputedStyle(e,ps);if(c2.content&&c2.content!=='none')for(let k=0;k<c2.length;k++){const p=c2[k];o[ps+p]=c2.getPropertyValue(p)}}
    out[i]=[e.tagName+(e.id?'#'+e.id:'')+(typeof e.className==='string'&&e.className?'.'+e.className.trim().split(/\s+/).slice(0,3).join('.'):''),o]}return out};
async function grab(b,port,theme,look){const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.clock.setFixedTime(new Date('2026-12-10T10:00:00'));
  await p.addInitScript(([s,theme,look])=>{let x=7;Math.random=()=>(x=(x*16807)%2147483647)/2147483647;sessionStorage.setItem('bb-splashed','1');
    if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
    const set=()=>{const h=document.documentElement;h.dataset.theme=theme;if(look!=='plain')h.dataset.vibe=look;else delete h.dataset.vibe};set();addEventListener('DOMContentLoaded',set)},[seed.toString(),theme,look]);
  await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(7000);
  await p.evaluate(([theme,look])=>{const h=document.documentElement;h.dataset.theme=theme;if(look!=='plain')h.dataset.vibe=look;else delete h.dataset.vibe},[theme,look]);await p.waitForTimeout(600);
  const res={};for(const [name,js] of SCREENS.filter(x=>!process.env.ONLY||process.env.ONLY.split(',').includes(x[0]))){try{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(js);await p.waitForTimeout(900);res[name]=await p.evaluate(dump)}catch(e){res[name]=null;console.log('err',name,String(e.message).slice(0,150))}}
  await c.close();return res}
(async()=>{const b=await chromium.launch();let bad=0;const seen={};
  for(const theme of (process.env.THEMES||'light,dark').split(','))for(const look of LOOKS){const [ra,rb]=await Promise.all([grab(b,A,theme,look),grab(b,B,theme,look)]);
    for(const [name] of SCREENS){const x=ra[name],y=rb[name];if(!x||!y){console.log('skip',theme,look,name);continue}
      if(x.length!==y.length){console.log('DOM',theme,look,name,x.length,y.length);continue}
      for(let i=0;i<x.length;i++){const [ta,oa]=x[i],[,ob]=y[i];const d=[];for(const k in oa)if(oa[k]!==ob[k])d.push(k+': '+String(oa[k]).slice(0,60)+' -> '+String(ob[k]).slice(0,60));for(const k in ob)if(!(k in oa))d.push(k+' new');
        if(d.length){const key=ta+' | '+d.join(' ; ');if(!seen[key]){seen[key]=1;bad++;if(bad<=200)console.log('DIFF',theme,look,name,ta,'::',d.slice(0,6).join(' ; '))}}}}}
  console.log('differing elements (unique):',bad);await b.close()})();
