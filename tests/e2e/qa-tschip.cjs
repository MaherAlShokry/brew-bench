// Guide > What does it taste like?: the answer you tap turns invisible (white text on a white chip).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 await p.evaluate(()=>{showTab('guide');scrollTo(0,0)});await p.waitForTimeout(800);
 const lum=s=>{const [r,g,b]=s.match(/[\d.]+/g).map(Number).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
 for(const k of ['sour','muddy']){await p.locator('[data-ts="'+k+'"]').click();await p.waitForTimeout(700);
  const c=await p.evaluate(k=>{const cs=getComputedStyle(document.querySelector('[data-ts="'+k+'"]'));return {fg:cs.color,bg:cs.backgroundColor,pressed:document.querySelector('[data-ts="'+k+'"]').getAttribute('aria-pressed')}},k);
  const a=lum(c.fg),b2=lum(c.bg),ratio=(Math.max(a,b2)+.05)/(Math.min(a,b2)+.05);
  ok('the tapped answer ('+k+') stays readable: text contrast at least 4.5:1 on its chip',c.pressed==='true'&&ratio>=4.5,Object.assign(c,{ratio:+ratio.toFixed(2)}))}
 await p.locator('#ts-chips').scrollIntoViewIfNeeded();await p.screenshot({path:require('path').join(__dirname,'tschip.png')});
 ok('no page errors',!errs.length,errs);await b.close()})();
