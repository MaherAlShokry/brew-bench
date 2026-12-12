// QA: Beans tab, "A year in coffee" card, "Month by month" chart: the month letters under the bars (J F M ... N) are
// 9.9 px cream at 50% on the card's dark panel (src/template.html:16740), 2.65-3.74:1 in every look, light and dark,
// except Pure light (only the busiest month, in full cream, passes). Small text needs 4.5:1. #288 covers the card's other labels; its test skips one-letter text.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of an element's text as drawn: its box shot as is and with its text hidden; the pixels that change are the letters.
const contrast=async(p,el)=>{const A=(await el.screenshot()).toString('base64');await el.evaluate(e=>{e.dataset.qaC=e.style.cssText;e.style.setProperty('color','transparent','important')});
  const B=(await el.screenshot()).toString('base64');await el.evaluate(e=>{e.style.cssText=e.dataset.qaC});
  return p.evaluate(async([A,B])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);r(x.getImageData(0,0,i.width,i.height).data)};i.src='data:image/png;base64,'+s});
    const a=await ld(A),b=await ld(B),px=[];for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>24)px.push([d,i])}
    if(px.length<6)return null;px.sort((u,v)=>v[0]-u[0]);const t=px.slice(0,Math.max(3,Math.ceil(px.length*.12)));const f=[0,0,0],g=[0,0,0];for(const[,i]of t)for(let k=0;k<3;k++){f[k]+=a[i+k]/t.length;g[k]+=b[i+k]/t.length}
    const L=c=>{const q=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*q(c[0])+.7152*q(c[1])+.0722*q(c[2])};const l1=L(f),l2=L(g);return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2)},[A,B])};
for(const theme of ['light','dark'])for(const look of ['roastery','pure','black','nordic','winter','spring','summer','autumn']){
  const shot=look==='spring'&&theme==='light';const ui=['winter','spring','summer','autumn'].includes(look)?{vibe:'seasons',season:look}:{vibe:look};
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([u,t])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[ui,theme]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>showTab('beans'));await p.waitForSelector('#bv-coffees .yic3 .yc-bars',{state:'attached'});await p.waitForTimeout(600);
  await p.locator('#bv-coffees .yic3 .yc-bars').scrollIntoViewIfNeeded();await p.waitForTimeout(400);
  const els=await p.$$('#bv-coffees .yic3 .yc-bar>em');const bad=[];
  for(const [i,el] of els.entries()){const cr=await contrast(p,el);if(cr==null||cr<4.5)bad.push((i+1)+':'+(await el.textContent())+' '+cr)}
  const name=look+' '+theme;ok(name+': the chart shows 12 month letters',els.length===12,els.length);
  ok(name+': every month letter under the chart is 4.5:1 or better',!bad.length,bad);
  if(shot){const bx=await p.locator('#bv-coffees .yic3 .yc-bars').boundingBox();await p.screenshot({path:'yearmonths.png',clip:{x:0,y:Math.max(0,bx.y-30),width:360,height:bx.height+50}})}
  ok(name+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
