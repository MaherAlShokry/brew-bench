// QA: Create a recipe (#334, bd2ee4f). "Coffee and water" now sits straight on the page with no white box
// (card(...,0,1) in openRecipeEditor, app.js), so the "Ratio 1:16.7" line under the three tiles is drawn on the
// page's own background instead of the white card. In light summer that page background is a warm tint, and the bold
// ratio (14.4 px, --accent-ink from template.html:18164) drops to about 4.2:1, under the 4.5:1 small text needs. It read fine in the old
// white card.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark'])for(const vibe of ['roastery','winter','spring','summer','autumn'])for(const w of [320,360,412]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);if(v!=='roastery')localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:v}))},[theme,vibe]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openRecipeEditor==='function');await p.waitForTimeout(1000);
  await p.evaluate(()=>openRecipeEditor());await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255,m[4]==null?1:+m[4]];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)/.exec(s);return m?[+m[1],+m[2],+m[3],m[4]==null?1:+m[4]]:[0,0,0,0]};
    const over=(t,u)=>[0,1,2].map(i=>t[i]*t[3]+u[i]*(1-t[3])).concat(1);
    const BG=e=>{const l=[];for(let x=e;x;x=x.parentElement)l.push(P(getComputedStyle(x).backgroundColor));let c=document.documentElement.classList.contains('zdk')?[22,17,14,1]:[255,255,255,1];for(let i=l.length-1;i>=0;i--)c=over(l[i],c);return c};
    const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},C=(a,b)=>{const x=L(a),y=L(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
    const T=e=>{const bg=BG(e),fg=P(getComputedStyle(e).color);return C([0,1,2].map(i=>fg[i]*fg[3]+bg[i]*(1-fg[3])),bg)};
    const q=document.getElementById('re-ratio'),bb=q&&q.querySelector('b');if(!bb)return null;return {text:q.textContent.trim(),label:T(q),value:T(bb),size:getComputedStyle(bb).fontSize}});
  ok(theme+' '+vibe+' '+w+'px, Create a recipe: "Ratio 1:x" under the tiles reads clearly (contrast at least 4.5)',r&&r.label>=4.5&&r.value>=4.5,r);
  if(theme==='light'&&vibe==='summer'&&w===360)await p.locator('#vd .re-card:nth-child(2)').screenshot({path:'reratio-summer.png'});
  if(errs.length)ok(theme+' '+vibe+' '+w+'px: no page errors',false,errs);await c.close()}
await b.close()})();
