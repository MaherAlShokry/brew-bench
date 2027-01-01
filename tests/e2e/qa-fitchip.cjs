// QA: Brew page, Recipe and cup, the fit card (#335, bd2ee4f). "98% | match" became one chip: a 16% tint of the fit
// colour (template.html, `#g-fit .fit-pct{background:color-mix(in srgb,var(--fc,var(--accent)) 16%,var(--surface))}`)
// with "match" in --muted (`#g-fit .fit-pct>.duo-r{font-weight:500;color:var(--muted)}`). Muted text on the tinted chip
// is darker ground than the plain card, and in light spring "match" (13.4 px, weight 500) comes out at about 4.4:1, under
// the 4.5:1 small text needs.
// Older, also in the last build: the card's title ("On target", bold 16 px in the fit colour) is about 4.0:1 in light
// summer.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const measure=p=>p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:[0,0,0,0]};
  const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);
  const BG=e=>{const l=[];for(let x=e;x;x=x.parentElement)l.push(P(getComputedStyle(x).backgroundColor));let c=document.documentElement.classList.contains('zdk')?[22,17,14,1]:[255,255,255,1];for(let i=l.length-1;i>=0;i--)c=over(l[i],c);return c};
  const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},C=(a,b)=>{const x=L(a),y=L(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
  const T=e=>{const bg=BG(e),fg=P(getComputedStyle(e).color);return C([0,1,2].map(i=>fg[i]*fg[3]+bg[i]*(1-fg[3])),bg)};
  return [...document.querySelectorAll('#g-fit .fit-pct>*'),...[...document.querySelectorAll('#g-fit b')].filter(e=>!e.closest('.fit-pct'))].filter(e=>e.checkVisibility()&&e.textContent.trim()).map(e=>[e.textContent.trim(),T(e)])});
for(const theme of ['light','dark'])for(const vibe of ['roastery','winter','spring','summer','autumn']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);if(v!=='roastery')localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:v}))},[theme,vibe]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function');await p.waitForTimeout(1000);
  await p.evaluate(()=>{showTab('dial');loadRecipe(0);document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(800);
  const on=await measure(p);
  ok(theme+' '+vibe+', on target: the fit card\'s title and match chip read clearly (contrast at least 4.5)',on.length&&on.every(x=>x[1]>=4.5),on);
  if(theme==='light'&&vibe==='spring')await p.locator('#g-fit').screenshot({path:'fitchip-spring.png'});
  if(errs.length)ok(theme+' '+vibe+': no page errors',false,errs);await c.close()}
await b.close()})();
