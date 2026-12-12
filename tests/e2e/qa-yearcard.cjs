// QA: dark theme, Beans tab, "A year in coffee" card: the small labels are cream at 70% or fixed honey on the card's
// tinted panels. "brews" / "first tried" under the best coffee are 3.59-3.94:1 and "Best of the year" (#E2B866) is
// 4.07-4.25:1 in the default look, Black, Nordic and every season; Nordic and the seasons also drop "coffees",
// "Busiest December" (fixed light blue) and the seasons "coffees" / "Month by month" to 4.17-4.46:1. All are 11.5-13 px and need 4.5:1. Pure passes.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const cr=sel=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  return [...document.querySelectorAll(sel)].filter(e=>e.checkVisibility()&&[...e.childNodes].some(n=>n.nodeType===3&&n.nodeValue.trim().length>1)).map(e=>{const bg=bgOf(e),f=P(getComputedStyle(e).color),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
    return {t:[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.nodeValue).join('').trim(),cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2),col:getComputedStyle(e).color,bg:'rgb('+bg.map(Math.round).join(',')+')'}})};
for(const look of ['roastery','pure','black','nordic','winter','spring','summer','autumn'])for(const w of [320,360,412]){
  const shot=look==='spring'&&w===360;const ui=['winter','spring','summer','autumn'].includes(look)?{vibe:'seasons',season:look}:{vibe:look};
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(u=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme','dark');localStorage.setItem('bb-ui',JSON.stringify(u))},ui);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>showTab('beans'));await p.waitForSelector('#bv-coffees .yic3 .yfav',{state:'attached'});await p.waitForTimeout(600);
  await p.locator('#bv-coffees .yic3 .yfav').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
  const r=await p.evaluate(cr,'#bv-coffees .yic3 .yc *');
  const bad=r.filter(x=>x.cr<4.5);
  ok(look+' '+w+'px: the year card has its labels',r.length>=8,r.length);
  ok(look+' '+w+'px: every label on the year card is 4.5:1 or better',!bad.length,bad.map(x=>x.t+' '+x.cr));
  if(shot){const bx=await p.locator('#bv-coffees .yic3 .yfav').boundingBox();await p.screenshot({path:'yearcard.png',clip:{x:0,y:Math.max(0,bx.y-10),width:w,height:Math.min(360,bx.height+150)}})}
  ok(look+' '+w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
