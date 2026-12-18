// QA: Brew page, Recipe and cup, Target cup (#335, bd2ee4f). The chosen cup's tile turns var(--pop) and its icon disc
// var(--accent), and the icon inside is drawn in var(--pop) too (template.html, `#g-goal button[aria-pressed=true] .gi
// {background:var(--accent);color:var(--pop,var(--esp))}`). In light that is a dark icon on the accent disc and reads; in
// dark --pop and --accent are both light, so the chosen cup's icon is a pale line on a pale disc (about 1.4:1) and all
// but disappears, in every look. The unchosen tiles' icons are fine. (Create a recipe's Save disc had the same problem and
// draws its bookmark in espresso instead.)
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark'])for(const vibe of ['roastery','winter','spring','summer','autumn']){
  const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});
  await c.addInitScript(([t,v])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);if(v!=='roastery')localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:v}))},[theme,vibe]);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function');await p.waitForTimeout(1200);
  await p.evaluate(()=>{showTab('dial');loadRecipe(0);document.querySelector('#dial .dstep[data-step="recipe"]').open=true});await p.waitForTimeout(800);
  await p.evaluate(()=>document.querySelector('#g-goal [data-v="sweet"]').click());await p.waitForTimeout(600);
  const r=await p.evaluate(()=>{const P=s=>{let m=/color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)/.exec(s);if(m)return [m[1]*255,m[2]*255,m[3]*255];m=/rgba?\(([\d.]+), ([\d.]+), ([\d.]+)/.exec(s);return m?[+m[1],+m[2],+m[3]]:null};
    const L=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2])},C=(a,b)=>{const x=L(a),y=L(b);return +((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)};
    const on=document.querySelector('#g-goal button[aria-pressed="true"]'),gi=on&&on.querySelector('.gi'),svg=gi&&gi.querySelector('svg');if(!svg)return null;
    return {cup:on.textContent.trim(),icon:C(P(getComputedStyle(svg).stroke),P(getComputedStyle(gi).backgroundColor))}});
  ok(theme+' '+vibe+': the chosen Target cup tile\'s icon stands out from its disc (contrast at least 3)',r&&r.icon>=3,r);
  if(vibe==='winter')await p.locator('#g-goal').screenshot({path:'goalicon-'+theme+'.png'});
  ok(theme+' '+vibe+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
