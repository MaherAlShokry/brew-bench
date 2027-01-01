// Nothing pops in as a page change ends (#381). The last frame of a page's entrance must look like the page at rest:
// anything the motion's clean-up adds or uncovers appears all at once, a pop at its end. It did at the sides of the
// screen on every page change: while a page rose in it was clipped to its own width (with a screen-tall shadow to cover
// what was under it), so the next card peeking in from a sideways strip and the shadows of cards at the edges were cut,
// and came in at once when the rise ended. For each sheet that rises, the entrance is frozen a
// moment before its end and compared with the page at rest once its motion is over.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const sharp=require('sharp');
// Text drawn without LCD smoothing, as on Android (on a desktop, text in a moving layer is smoothed differently than at rest).
(async()=>{const b=await chromium.launch({args:['--disable-lcd-text']});const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// As a phone app: the Android shell's user agent turns on what the app does there.
const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block',
  userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'});
const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();
await p.waitForFunction(()=>window.BEANS_OK&&typeof showTab==='function');await p.waitForTimeout(2500);
// Pixels that differ by more than a hint of anti-aliasing (at half size, so a sub-pixel shift of an edge or text drawn
// with different smoothing as a layer stops moving isn't counted; a card or a shadow coming in is).
const diff=async(a,b2)=>{const [x,y]=await Promise.all([a,b2].map(i=>sharp(i).resize(206).raw().toBuffer({resolveWithObject:true})));let n=0;
  for(let i=0;i<x.data.length;i+=x.info.channels)if(Math.max(Math.abs(x.data[i]-y.data[i]),Math.abs(x.data[i+1]-y.data[i+1]),Math.abs(x.data[i+2]-y.data[i+2]))>31)n++;return n};
// [name, set up (js), the move (js), what moves (selector), how it's done (js returning true once it's over)]
const CASES=[
  // (Pages, and sheets that fill the screen, are there at once, with no motion to end: pagesnow.cjs.)
  ...[['recipe sort','recipes','openRSort()'],['recipe filter','recipes','openRFilter()'],['bean sort','beans','openBeanSort()'],['log filter','log','openLogFilter()']].map(([n,t,js])=>[n+' sheet',"showTab('"+t+"')",js,'dialog[open]',"(d=>d&&!d.classList.contains('dlg-pre')&&!d.getAnimations({subtree:true}).some(a=>a.playState==='running'&&a.effect.getComputedTiming().iterations!==Infinity))(document.querySelector('dialog[open]'))"]),
];
for(const [nm,setup,move,sel,done] of CASES){
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());scrollTo(0,0)});await p.waitForTimeout(500);
  await p.evaluate(s=>(0,eval)(s),setup);await p.waitForTimeout(900);
  await p.evaluate(s=>(0,eval)(s),move);
  // Once it's let go (held until drawn), freeze what moves a moment before its end.
  const froze=await p.evaluate(sel=>new Promise(res=>{let n=0;const f=()=>{const els=[...document.querySelectorAll(sel)];
      const as=els.flatMap(e=>e.getAnimations()).filter(a=>a.effect&&a.effect.getComputedTiming().iterations!==Infinity);
      const held=els.some(e=>e.classList.contains('dlg-pre'));
      if(as.length&&!held){for(const a of as){const t=a.effect.getComputedTiming();a.pause();a.currentTime=Math.max(0,t.endTime-0.05)}res(as.length)}
      else if(++n<120)requestAnimationFrame(f);else res(0)};f()}),sel);
  await p.waitForTimeout(120);const A=await p.screenshot();
  await p.evaluate(sel=>{for(const e of document.querySelectorAll(sel))for(const a of e.getAnimations())if(a.playState==='paused')a.play()},sel);
  await p.waitForFunction(s=>(0,eval)(s),done,{timeout:6000}).catch(()=>{});await p.waitForTimeout(700);const B=await p.screenshot();
  const n=await diff(A,B);if(n>100){require('fs').writeFileSync('navendpop-'+nm.replace(/\W+/g,'-')+'-end.png',A);require('fs').writeFileSync('navendpop-'+nm.replace(/\W+/g,'-')+'-rest.png',B)}
  ok(nm+': the motion was caught before its end',froze>0,froze);
  ok(nm+': its last frame matches the page at rest (nothing comes in as it ends)',n<=100,{pixels:n})}
ok('no page errors',!errs.length,errs);await b.close()})();
