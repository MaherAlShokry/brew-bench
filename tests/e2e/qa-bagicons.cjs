// QA: coffee page, bag card ("Brewed" and "Bag"): in dark mode each icon's disc turns espresso (--esp) while the icon
// itself is forced to --esp too, so the cup and bag icons are drawn in the disc's own colour (about 1:1); only the faint
// white highlight shows. Fails in every look in dark (Roastery and all four seasons; worst seen in Seasons winter dark,
// where the card is pale and the discs navy). Icons need 3:1 against their disc. Light mode passes. #274 is the labels.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(season,theme,w,dsf)=>{const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:dsf||1,serviceWorkers:'block'});const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openBean==='function');
  await p.evaluate(require('./seed2.cjs'));await p.evaluate(s=>{localStorage.setItem('bb-ui',JSON.stringify(s[0]?{vibe:'seasons',season:s[0]}:{vibe:'roastery'}));localStorage.setItem('bb-theme',s[1])},[season,theme]);
  await p.reload();await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);await p.waitForTimeout(500);return {c,p}};
const looks=[];for(const t of ['dark','light'])for(const s of [null,'spring','summer','autumn','winter'])looks.push([s,t]);
const name=(s,t,w)=>(s?'Seasons '+s:'Roastery')+' '+t+', '+w+'px';
for(const [s,t] of looks)for(const w of (s==='winter'&&t==='dark'?[320,360,412]:[360])){const shot=s==='winter'&&t==='dark'&&w===360;const {c,p}=await open(s,t,w,shot?2:1);
  await p.evaluate(()=>openBean('guj1x2345'));await p.waitForTimeout(1200);
  // Each disc: the icon's own colour (its solid fill is currentColor) against the disc it sits on.
  const r=await p.evaluate(()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};
    const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
    const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
    const l=[...document.querySelectorAll('#vd-in .bd-bagp .bg2-st i')].filter(e=>e.getBoundingClientRect().width);if(l[0])l[0].scrollIntoView({block:'center'});
    return l.map(i=>{const sv=i.querySelector('svg'),main=sv.querySelector('path'),bg=bgOf(i),f=P(getComputedStyle(main).fill),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),z=L(bg);
      return {label:(i.parentElement.querySelector('small')||{}).textContent,cr:+((Math.max(a,z)+.05)/(Math.min(a,z)+.05)).toFixed(2),icon:getComputedStyle(main).fill,disc:'rgb('+bg.map(Math.round).join(',')+')'}})});
  await p.waitForTimeout(400);
  ok(name(s,t,w)+': the bag card shows its two icon discs',r.length>=2,r.length);
  for(const x of r)ok(name(s,t,w)+': the “'+x.label+'” icon is at least 3:1 against its disc',x.cr>=3,x);
  if(shot){const st=await p.$('#vd-in .bd-bagp .bg2-st');await st.screenshot({path:'bagicons.png'})}
  ok(name(s,t,w)+': no errors',!p.errs.length,p.errs);await c.close()}
await b.close()})();
