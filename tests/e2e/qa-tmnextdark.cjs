// QA: dark theme, brew timer: while a brew runs, the "Next in 44s" line under the current step stays a fixed brown
// (#8A5A1C) on the dark sheet: about 2.5:1 for its 11.8 px text (needs 4.5:1). Light theme is fine.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const cr=()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  const e=document.querySelector('#tm-next>span:first-child');if(!e)return null;const bg=bgOf(e),f=P(getComputedStyle(e).color),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
  return {t:e.textContent.trim(),cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2),col:getComputedStyle(e).color,bg:'rgb('+bg.map(Math.round).join(',')+')'}};
for(const theme of ['dark','light'])for(const w of [320,360,412]){
  const shot=theme==='dark'&&w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>{loadRecipe(RECIPES.findIndex(r=>r.name==='Kalita pulse pour'));showTab('dial')});await p.waitForTimeout(500);
  await p.locator('[data-dtimer]').scrollIntoViewIfNeeded();await p.locator('[data-dtimer]').click();await p.waitForSelector('#tm-go',{state:'visible'});
  await p.click('#tm-go');await p.waitForTimeout(1500);
  const r=await p.evaluate(cr);
  ok(theme+' '+w+'px: running timer shows "Next in …"',!!r&&/^Next in/.test(r.t),r);
  ok(theme+' '+w+'px: "Next in …" is 4.5:1 or better',!!r&&r.cr>=4.5,r);
  if(shot){await p.click('#tm-go');const card=p.locator('#tm-card');await card.scrollIntoViewIfNeeded();await card.screenshot({path:'tmnextdark.png'})}
  ok(theme+' '+w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
