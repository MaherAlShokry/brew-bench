// QA: with the phone's Reduce motion setting on, the running brew timer has no endless animation: the dot beside the
// current step ("now") stands still. Found in the motion sweep (Seasons, light and dark, 320/360/412 px).
// The dot's rule has :not(.fin), which outranks the reduced-motion rule written for it, so it keeps pulsing.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [season,theme,w] of [['winter','dark',320],['summer','light',360],[null,'light',412]]){const shot=w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(s=>{localStorage.setItem('bb-ui',JSON.stringify(s[0]?{vibe:'seasons',season:s[0]}:{vibe:'roastery'}));localStorage.setItem('bb-theme',s[1])},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(500);
  const look=(season?'Seasons '+season:'Roastery')+' '+theme+', '+w+'px';
  ok(look+': the phone asks for reduced motion',await p.evaluate(()=>matchMedia('(prefers-reduced-motion: reduce)').matches));
  await p.evaluate(()=>openRecipe(0));await p.waitForTimeout(1200);await p.click('#vd-in .pbtn.main');await p.waitForTimeout(1200);
  await p.click('#tm-go');await p.waitForTimeout(2500);
  const running=await p.evaluate(()=>document.querySelector('#timer .tm-now')&&!!document.querySelector('#timer .tm-now').offsetWidth);ok(look+': the timer runs and shows the current step',running);
  const a=await p.evaluate(()=>document.getAnimations().filter(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations===Infinity).map(a=>(a.animationName||'animation')+' on '+(a.effect.target.className||a.effect.target.id)+(a.effect.pseudoElement||'')));
  ok(look+': nothing on the timer keeps animating with Reduce motion on',!a.length,a);
  const dot=await p.evaluate(()=>{const e=document.querySelector('#timer .tm-sheet .tm-now .tm-text');return e?getComputedStyle(e,'::before').animationName:null});
  ok(look+': the dot beside the current step has no animation',dot==='none',{animation:dot});
  if(shot){const r=await p.evaluate(()=>{const e=document.querySelector('#timer .tm-sheet .tm-now .tm-text')||document.querySelector('#timer .tm-now');e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect();return {y:r.top}});await p.screenshot({path:'rmtimerdot.png',clip:{x:0,y:Math.max(0,r.y-20),width:w,height:110}})}
  ok(look+': no errors',!errs.length,errs);await c.close()}
await b.close()})();
