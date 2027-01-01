// QA: Log a brew / Edit brew rating bar: since the #303 redo (68d8266) the beans not yet chosen are solid ink at 22% on
// the bar (template.html:7697), down from a 30% outline. They're the only sign of where to tap, and they're now
// 1.56:1 (light) and 1.87:1 (dark) against the bar, from 1.87:1 / 2.34:1 before. Non-text controls need 3:1 (WCAG 1.4.11).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of the empty bean's fill over the bar it sits on (the bar's own colour composited over what's behind it).
const cr=()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};
  const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  const bt=[...document.querySelectorAll('#l-stars>button:not(.lit)')];if(!bt.length)return null;const e=bt[bt.length-1],bo=e.querySelector('svg .bo');
  const bg=bgOf(document.querySelector('#lsheet .lf-hb')),paint=getComputedStyle(bo).fill==='none'?getComputedStyle(bo).stroke:getComputedStyle(bo).fill,f=P(paint),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
  return {n:bt.length,cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2),paint,bar:'rgb('+bg.map(Math.round).join(',')+')'}};
for(const theme of ['light','dark'])for(const look of ['roastery','winter'])for(const w of [320,412]){
  const shot=theme==='dark'&&look==='roastery'&&w===320;const ui=look==='roastery'?{vibe:'roastery'}:{vibe:'seasons',season:look};
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([t,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[theme,ui]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openLogForm==='function');await p.waitForTimeout(800);
  const tag=theme+' '+look+' '+w+'px';
  // New brew, nothing rated yet: all five beans empty.
  await p.evaluate(()=>{showTab('log');openLogForm(false)});await p.waitForTimeout(900);
  let r=await p.evaluate(cr);ok(tag+': Log a brew, unrated: empty beans are 3:1 or better against the bar',r&&r.cr>=3,r);
  if(shot){await p.locator('#lsheet .l-rate').scrollIntoViewIfNeeded();await p.waitForTimeout(300);await p.screenshot({path:'ratingempty.png',clip:await p.locator('#lsheet .l-rate').boundingBox()})}
  // Rated 2: the three beans past the fill.
  await p.locator('#l-stars [data-s="2"]').click();await p.waitForTimeout(500);
  r=await p.evaluate(cr);ok(tag+': Log a brew, rated 2: empty beans are 3:1 or better against the bar',r&&r.cr>=3,r);
  // Edit brew of a 3-bean brew.
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(500);
  await p.evaluate(()=>{const l=LOG[0];l.stars=3;editBrew(l)});await p.waitForTimeout(1000);
  r=await p.evaluate(cr);ok(tag+': Edit brew, rated 3: empty beans are 3:1 or better against the bar',r&&r.cr>=3,r);
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
