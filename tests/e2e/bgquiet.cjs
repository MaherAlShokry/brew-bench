// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Background drawing waits for a real pause (#223): a job queued while someone taps through the app runs only once
// they've stopped touching the screen for 2.5 s. Started 1.5 s after a tap, those jobs (30-120 ms each on a phone)
// kept landing on the next tap, and the page tapped came up late.
// And a quick tap on a coffee's card, a passport stamp or a Top 5 place answers at once (the dip every button has):
// their "lit" colour is hidden under the new cards' own colours, so a quick tap showed nothing until the sheet came up.
const {chromium}=require('playwright');const seed=require('./seed2.cjs');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(2000);
 // A finger on the screen (a tap on an empty spot of the page), then a job queued: it waits for 2.5 s of quiet.
 const spot=async()=>{await p.touchscreen.tap(195,300)};
 await spot();await p.evaluate(()=>{window.__t=performance.now();window.__ran=0;cvIdle(()=>{__ran=performance.now()-__t})});
 // Taps keep coming every 0.8 s for 3 s: the job keeps waiting.
 for(let i=0;i<4;i++){await p.waitForTimeout(800);await spot()}
 const mid=await p.evaluate(()=>({ran:__ran,since:performance.now()-__t}));
 ok('a background job waits while you keep tapping',mid.ran===0,mid);
 await p.waitForTimeout(4500);const fin=await p.evaluate(()=>({ran:Math.round(__ran)}));
 ok('it runs once you stop (2.5 s after the last tap)',fin.ran>=3200+2400&&fin.ran<3200+6500,fin);
 // Press feedback on the cards that open a sheet straight away.
 const dip=async(sel,name)=>{const box=await p.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]},sel);
   if(!box){ok(name+' is there',false);return}await p.waitForTimeout(400);
   // The tap's own dip, read the moment the finger lifts (before its sheet is built).
   await p.evaluate(s=>{const e=document.querySelector(s);window.__dip=null;addEventListener('pointerup',()=>{__dip=e.getAnimations().some(a=>a.effect&&a.effect.getKeyframes().some(k=>k.scale!=null&&+k.scale<1))},{once:true})},sel);
   await p.touchscreen.tap(box[0],box[1]);await p.waitForTimeout(80);
   ok('a quick tap on '+name+' dips it at once',await p.evaluate(()=>__dip===true));
   await p.waitForTimeout(900);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(600)};
 await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(1200);
 await dip('#beans .crow[data-bean]','a coffee card');
 await p.evaluate(()=>{const v=document.querySelector('#bg-views [data-v="passport"]');if(v)v.click()});await p.waitForTimeout(1200);
 await dip('#bv-passport [data-ppo]','a passport stamp');
 // Waiting must not stall it: with nobody touching a slow phone, the Varieties pictures are bitmaps well before anyone
 // could reach that page (a wait for long idle gaps left them drawings 30 s after opening, and a first visit drew them all).
 {const p2=await c.newPage();p2.on('pageerror',e=>errs.push(e.message));await p2.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  const cdp=await c.newCDPSession(p2);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p2.goto('http://localhost:8099/index.html');
  // (Flags are ready-drawn pictures already, tools/flags.cjs: only the drawings are counted.)
  // (Polled up to 24 s, for a test machine busy with other tests; the stalled version needed 30 s even when not busy.)
  const t0=Date.now();let v;do{await p2.waitForTimeout(1000);v=await p2.evaluate(()=>{const im=[...document.querySelectorAll('#vgrid img')].filter(i=>!/\.webp$/.test(i.getAttribute('src')||''));return {imgs:im.length,bitmaps:im.filter(i=>/^blob:/.test(i.getAttribute('src')||'')).length}})}while(!(v.imgs>100&&v.bitmaps===v.imgs)&&Date.now()-t0<24000);
  v.s=Math.round((Date.now()-t0)/1000);ok('Varieties pictures are bitmaps within 24 s of opening on a slow phone, untouched',v.imgs>100&&v.bitmaps===v.imgs,v);await p2.close()}
 ok('no errors',!errs.length,errs);await b.close()})();
