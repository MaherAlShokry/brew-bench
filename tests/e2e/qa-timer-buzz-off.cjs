// QA: the timer vibrates at every step and three times before each one even with "Vibrate at each step" off (the default).
// beep() (app.js, `function beep(soft){...if(navigator.vibrate)navigator.vibrate(120)}`) buzzes for 120 ms each time it
// sounds, without looking at CUES.buzz, and it sounds at each new step and at each of the three warning beeps before it.
// The Android app has the VIBRATE permission, so the WebView passes these to the phone. (It also skips webBuzz's
// userActivation check, so after a reload that restarts a brew Chrome logs a blocked-vibrate intervention.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__vib=[];
  Object.defineProperty(Navigator.prototype,'vibrate',{configurable:true,value:function(p){__vib.push(p);return true}})});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openTimerNow==='function');await p.waitForTimeout(1000);
const cues=await p.evaluate(()=>({voice:CUES.voice,buzz:CUES.buzz}));ok('setup: vibrate cue is off',cues.buzz===false,cues);
await p.evaluate(()=>{showTab('recipes');openTimerNow(0)});await p.waitForFunction(()=>$('timer').open&&!$('timer').classList.contains('dlg-pre'));await p.waitForTimeout(500);
await p.screenshot({path:'timer-buzz-off.png',clip:{x:0,y:0,width:360,height:120}});
// Start (one tap buzz from the button press is fine), then jump to just before step 2 and let the clock run past it.
await p.click('#tm-go');await p.waitForTimeout(400);const atStart=await p.evaluate(()=>__vib.length);
await p.evaluate(()=>{TM.t0=performance.now()-41000;tick()});await p.waitForFunction(()=>TM.el>=46,null,{timeout:12000});
const v=await p.evaluate(n=>__vib.slice(n),atStart);
ok('with Vibrate off, the countdown and the new step don\u2019t vibrate',v.length===0,v);
ok('no page errors',!errs.length,errs);await b.close()})();
