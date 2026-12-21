// QA: Brew log → Overview, the Advent calendar card's "Best door so far" row. The rating beside each face (e.g. "4.5")
// is below 4.5:1 in every look: 2.74–3.72:1 in light, 3.11–4.18:1 in dark. 65bdf27 (#224) changed its colour from fixed
// honey to the season's --btn-hy (template.html:17634), which helped dark mode but made light Spring, Autumn and Winter
// fainter (Spring 3.16 → 2.74:1). The "Best door so far" label and the door number are also just under 4.5:1 in some
// seasons (3.87–4.36:1). All three are small text. In Seasons the little bean beside the rating stays honey
// (`.lgf-tp .lg-rt svg .bo{fill:#E2B866}`, template.html:6934) while the number beside it now takes the season colour.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of each piece of text in the row against what it sits on.
const scan=()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};
  const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
  const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
  const top=document.querySelector('#l-stats .lgf-top');if(!top)return null;
  return [...top.querySelectorAll('*')].filter(e=>!e.closest('svg')&&e.getClientRects().length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>{const cs=getComputedStyle(e),f=P(cs.color),bg=bgOf(e),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),c=L(bg);
    return {k:e.className||e.tagName,t:e.textContent.trim().slice(0,20),cr:+((Math.max(a,c)+.05)/(Math.min(a,c)+.05)).toFixed(2)}})};
for(const theme of ['light','dark'])for(const look of ['roastery','spring','summer','autumn','winter']){
  const shot=theme==='light'&&look==='spring';const ui=look==='roastery'?{vibe:'roastery'}:{vibe:'seasons',season:look};
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(([t,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify(u))},[theme,ui]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  // An advent calendar for this year with two opened doors (the seed's rated coffees).
  await p.evaluate(()=>{const y=new Date().getFullYear();localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1x2345',name:'Advent box',roaster:'Archers',year:y,n:24,g:15,ts:Date.now()}]));
    const B=JSON.parse(localStorage.getItem('bb-beans'));B[0].cal={id:'cal1x2345',d:3};B[1].cal={id:'cal1x2345',d:5};localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(800);
  const tag=theme+' '+look;
  await p.evaluate(()=>showTab('log'));await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('#l-tabs [data-lt=ov]').click());await p.waitForTimeout(1200);
  const r=await p.evaluate(scan);ok(tag+': the Advent card shows "Best door so far"',!!r);
  if(r){const rt=r.filter(x=>/lg-rt|lgf-trt/.test(x.k)),lab=r.filter(x=>!/lg-rt|lgf-trt/.test(x.k));
    ok(tag+': "Best door so far" ratings are 4.5:1 or better',rt.length&&rt.every(x=>x.cr>=4.5),rt);
    ok(tag+': "Best door so far" label and door number are 4.5:1 or better',lab.every(x=>x.cr>=4.5),lab.filter(x=>x.cr<4.5))}
  if(look!=='roastery'){const f=await p.evaluate(()=>{const e=document.querySelector('#l-stats .lgf-trt')||document.querySelector('#l-stats .lgf-tp .lg-rt'),bo=e&&e.querySelector('svg .bo');return e&&bo?{num:getComputedStyle(e).color,bean:getComputedStyle(bo).fill}:null});
    ok(tag+': the rating\'s bean is the same colour as its number',f&&f.num===f.bean,f)}
  if(shot){await p.evaluate(()=>document.querySelector('#l-stats .lgf-top').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:'advbest.png',clip:await p.locator('#l-stats .lgf-top').boundingBox()})}
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
