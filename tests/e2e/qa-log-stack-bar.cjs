// QA: Brew log sorted Coffee A–Z, scrolled down: tap a coffee's stack and the page scrolls so the list starts at
// "top bar bottom + 12 px" (lstOpen, app.js:5055). That ignores the sticky view switcher (Coffees / Brew log / … strip,
// template.html:1870, top: --ab-b + 6px, ~57 px tall), so the stack's "All coffees · N brews" bar, the way back to the
// stacks, lands entirely under the switcher. #223's 5d851e5 made it 6 px worse: --ab-b is now set on #beans only
// (beans.js:1217), but lstOpen still reads it from <html>, gets nothing and falls back to 64 px (the real bar is 70).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [w,theme] of [[360,'light'],[412,'dark']]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:w===360?2:1,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(2000);
  await p.evaluate(()=>{LF.sort='az';saveLF();showTab('log');renderLogList(1)});await p.waitForTimeout(1500);
  await p.evaluate(()=>{const s=[...document.querySelectorAll('#l-list [data-lstack]')];s[8].scrollIntoView({block:'center'})});await p.waitForTimeout(600);
  const xy=await p.evaluate(()=>{const s=[...document.querySelectorAll('#l-list [data-lstack]')];const r=s[8].getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
  await p.touchscreen.tap(...xy);await p.waitForTimeout(1500);
  const r=await p.evaluate(()=>{const bar=document.querySelector('#l-list .lst-bar'),sw=document.querySelector('#beans .seg.bviews');if(!bar)return null;const b=bar.getBoundingClientRect(),s=sw.getBoundingClientRect(),h=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);
    return {bar:[Math.round(b.top),Math.round(b.bottom)],switcher:[Math.round(s.top),Math.round(s.bottom)],hit:h?(h.closest('.lst-bar')?'bar':h.closest('.seg.bviews')?'switcher':h.tagName):'none',
      rootAbB:getComputedStyle(document.documentElement).getPropertyValue('--ab-b')||'(unset)',appbar:Math.round($('appbar').getBoundingClientRect().bottom)}});
  const tag=theme+' '+w+'px';
  ok(tag+': (a stack opened: its All coffees bar is there)',!!r,r);
  ok(tag+': the stack\'s "All coffees" bar is not hidden under the view switcher',r&&r.hit==='bar'&&r.bar[0]>=r.switcher[1],r);
  ok(tag+': the top bar\'s bottom (--ab-b) that lstOpen reads from <html> is set',r&&parseInt(r.rootAbB)===r.appbar,r&&{root:r.rootAbB,appbar:r.appbar});
  if(w===360)await p.screenshot({path:'qa-log-stack-bar.png'});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
