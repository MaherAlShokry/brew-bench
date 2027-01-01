// node tools/unlock.cjs PORT 'class[+class]': after start-up settles, add the classes to #recipes three times and print how many elements each style pass restyled (a hidden page that restyles ~all its elements when shown was dirtied while hidden).
const {chromium}=require('playwright');const seed=require('../tests/e2e/seedbig.cjs');const [port,variant]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();
 await p.waitForTimeout(9000);
 await p.addStyleTag({content:'main section#recipes.t-cv{content-visibility:visible}main section#recipes.t-h{height:auto}main section#recipes.t-ov{overflow:visible}main section#recipes.t-wc{will-change:opacity}'});await p.waitForTimeout(300);
 await b.startTracing(p,{categories:['devtools.timeline']});
 await p.evaluate(v=>{const s=document.getElementById('recipes');const on=()=>{for(const k of v.split('+'))s.classList.add(k);s.getBoundingClientRect()},off=()=>{for(const k of v.split('+'))s.classList.remove(k);s.getBoundingClientRect()};on();off();on();off();return new Promise(r=>setTimeout(()=>{on();off();r()},500))},variant);
 const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
 console.log(variant,ev.filter(e=>e.name==='UpdateLayoutTree'&&e.args&&e.args.elementCount).map(e=>e.args.elementCount+'('+Math.round(e.dur/1000)+'ms)').join(' '),'| layout',ev.filter(e=>e.name==='Layout'&&e.args&&e.args.beginData).map(e=>e.args.beginData.dirtyObjects).join(' '));
 await b.close()})();
