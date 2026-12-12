// The cup profile's tips recommend gear you already use: on a ZP6 Special and a V60 it says to use "the ZP6 Special, V60 or Chemex".
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
 const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
 const seed=require(require('fs').existsSync(require('path').join(__dirname,'seed2.cjs'))?require('path').join(__dirname,'seed2.cjs'):'/home/user/brew-bench/tests/e2e/seed2.cjs');
 await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForTimeout(800);
 const slide=async(id,v)=>{await p.evaluate(([id,v])=>{const e=document.getElementById(id);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))},[id,v]);await p.waitForTimeout(300)};
 await p.evaluate(()=>{showTab('dial');scrollTo(0,0)});await p.waitForTimeout(300);
 await p.evaluate(()=>{const e=$('i-process');e.value='natural';e.dispatchEvent(new Event('change',{bubbles:true}))});
 await slide('i-ratio',13);await slide('i-grind',30);
 const r=await p.evaluate(()=>({g:gname(S.grinder),b:BREWERS[S.brewer].name,tips:$('o-tips').innerText}));
 console.log(r.g,'/',r.b);
 const bad=/The ZP6 Special, V60 or Chemex/.test(r.tips)&&r.g==='ZP6 Special'&&/V60/.test(r.b);
 ok('the cup tips do not tell you to switch to the grinder and brewer you are already using',!bad,r.tips.split('\n').filter(l=>/separate the flavours/.test(l)));
 await p.locator('#o-tips .onotes').scrollIntoViewIfNeeded();await p.screenshot({path:require('path').join(__dirname,'cuptip.png')});
 ok('no page errors',!errs.length,errs);await b.close()})();
