// QA: profile, Journey tab. "Coffee brewed" adds up only the dose kept in a timer snapshot (profile.js:150,
// `l.snap&&+l.snap.dose`) and counts only logged brews (`ml.length`). A brew logged by hand ("18g : 300g") adds 0 g,
// and a cup finished on the timer but not logged is left out, so the tile says less coffee over fewer cups than the
// profile's own "Cups" count and the Year in coffee (both use myCups/brewDose in beans.js:141 and :181).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// The seed's coffees were added 100 days ago.
await p.evaluate(()=>{const t=Date.now()-100*864e5;BEANS.forEach(b=>b.ts=t);beanById('nya1x2345').shelf=true;saveBeans()});
// 1. A brew logged by hand: 18 g of coffee, typed in the settings line.
await p.evaluate(()=>{showTab('log');openLogForm(false)});await p.waitForTimeout(800);
await p.fill('#l-coffee','Market stall coffee');await p.evaluate(()=>{$('l-settings').value='18g : 300g, 1:16.7';renderLSet()});
await p.click('#l-save');await p.waitForTimeout(900);
// 2. A cup brewed with the dial-in's timer and finished, but not logged (the timer is closed).
await p.evaluate(()=>{S.rec=RECIPES.findIndex(r=>r.b==='v60');useBean(beanById('nya1x2345'));showTab('dial');render();dialTimer()});await p.waitForTimeout(1200);
await p.evaluate(()=>$('tm-go').click());await p.waitForTimeout(300);await p.evaluate(()=>{TM.t0-=(TM.total+2)*1000});
await p.waitForFunction(()=>TM.fin,null,{timeout:5000}).catch(()=>{});await p.waitForTimeout(500);
await p.evaluate(()=>{$('timer').close()});await p.waitForTimeout(600);
const want=await p.evaluate(()=>{const cups=myCups();return{n:cups.length,g:Math.round(cups.reduce((s,c)=>s+(c.g||0),0))}});
// The profile: its Cups count, then the Journey tab's "Coffee brewed".
await p.evaluate(()=>openMe());await p.waitForTimeout(1500);
const head=await p.evaluate(()=>{const t=document.querySelector('#vd-in').innerText.replace(/\n+/g,' | ');const m=/(\d+) \| Cups?\b/.exec(t);return m?+m[1]:null});
await p.evaluate(()=>{const t=[...document.querySelectorAll('#vd-in button,#vd-in [role=tab]')].find(x=>/^\s*Journey\s*$/.test(x.textContent));if(t)t.click()});await p.waitForTimeout(900);
const jr=await p.evaluate(()=>{const e=[...document.querySelectorAll('#vd-in li,#vd-in div,#vd-in span')].filter(x=>/^Coffee brewed/.test(x.innerText.trim())).sort((a,b)=>a.innerText.length-b.innerText.length)[0];if(!e)return null;e.scrollIntoView({block:'center'});
  const t=e.innerText.replace(/\s+/g,' '),g=/brewed\s*([\d.]+)\s*(kg|g)/.exec(t),n=/over (\d+) cups?/.exec(t);return{t,g:g?(g[2]==='kg'?+g[1]*1000:+g[1]):null,n:n?+n[1]:null}});
await p.waitForTimeout(500);await p.screenshot({path:'qa-profile-brewed.png'});
ok('profile: the Cups count is every cup made, logged or not ('+want.n+')',head===want.n,{head,want});
ok('profile, Journey: "Coffee brewed" adds up every cup\'s coffee, the hand-logged 18 g and the unlogged timer cup too ('+want.g+' g)',jr&&jr.g===want.g,{jr,want});
ok('profile, Journey: "Coffee brewed" is over as many cups as the profile\'s Cups count',jr&&jr.n===head,{jr,head});
ok('no page errors',!errs.length,errs);
await b.close()})();
