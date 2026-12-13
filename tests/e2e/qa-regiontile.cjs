// QA: Beans → Passport, region tiles (Africa 3/16, Arabia 1/3, ...). In light mode the "/16" part of each count is
// 3.4–4.4:1 on its tile, in every look: 3.83–4.18:1 in Roastery and 3.45–4.46:1 across the four seasons. It is small text
// (14.4 px, 700), so it needs 4.5:1. #224 (65bdf27, template.html:17635) gave the tiles the season tint but kept the
// muted text colour (`#beans .pp-rt-n small{color:var(--muted)}`, template.html:6000). Dark mode passes.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of each tile's "/N" against the tile (its colour composited over what's behind it).
const cr=()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};
  const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  return [...document.querySelectorAll('#beans .pp-rt .pp-rt-n small')].filter(e=>e.getClientRects().length).map(e=>{const cs=getComputedStyle(e),f=P(cs.color),bg=bgOf(e),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
    return {t:e.closest('.pp-rt').querySelector('em').textContent+' '+e.textContent,cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2)}})};
for(const theme of ['light','dark'])for(const look of ['roastery','spring','summer','autumn','winter'])for(const w of [320,412]){
  const shot=theme==='light'&&look==='spring'&&w===412;const ui=look==='roastery'?{vibe:'roastery'}:{vibe:'seasons',season:look};
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([t,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[theme,ui]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof renderBeanViews==='function');await p.waitForTimeout(800);
  const tag=theme+' '+look+' '+w+'px';
  await p.evaluate(()=>{goTab('beans');BVIEW='passport';BDIRTY.add('passport');renderBeanViews()});await p.waitForTimeout(1500);
  await p.evaluate(()=>document.querySelector('#beans .pp-regs2').scrollIntoView({block:'center'}));await p.waitForTimeout(600);
  const r=await p.evaluate(cr),bad=r.filter(x=>x.cr<4.5);
  ok(tag+': every region tile\'s "/N" is 4.5:1 or better',r.length&&!bad.length,bad);
  if(shot)await p.screenshot({path:'regiontile.png',clip:await p.locator('#beans .pp-regs2').boundingBox()});
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
