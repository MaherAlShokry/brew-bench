// Recipe editor: the coffee, water and temperature numbers must show in full. A late app-wide input rule
// (padding 12px 14px) lands on the 4.2ch-wide number boxes, leaving about 4px for "18": only a sliver of each shows.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(b,w,dsf)=>{const c=await b.newContext({viewport:{width:w||360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block',deviceScaleFactor:dsf||1});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require(require('fs').existsSync(__dirname+'/seed2.cjs')?'./seed2.cjs':'../tests/e2e/seed2.cjs'));await p.reload();await p.waitForTimeout(1500);p.errs=errs;return p};
(async()=>{const b=await chromium.launch();
for(const w of [320,360,412]){const p=await open(b,w,2);
  await p.locator('.bottomnav [data-bn=recipes]').click();await p.waitForTimeout(1000);
  await p.evaluate(()=>document.querySelector('#recipes .rr-open').click());await p.waitForTimeout(1200);
  await p.evaluate(()=>document.querySelector('#vd [data-rmine]').click());await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>['re-dose','re-water','re-temp'].map(id=>{const e=document.getElementById(id),cs=getComputedStyle(e),s=document.createElement('span');
    s.style.cssText='position:absolute;white-space:pre;font:'+cs.font;s.textContent=e.value;document.body.appendChild(s);const need=s.getBoundingClientRect().width;s.remove();
    return {id,value:e.value,need:Math.round(need),room:Math.round(e.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight))}}));
  for(const x of r)ok(w+'px: '+x.id+' shows "'+x.value+'" in full',x.room>=x.need,x);
  if(w===360){const t=p.locator('#vd .re-tile').first();await t.scrollIntoViewIfNeeded();await p.waitForTimeout(300);await t.locator('xpath=..').screenshot({path:'editnums.png'})}
  ok(w+'px: no errors',!p.errs.length,p.errs);await p.context().close()}
await b.close()})();
