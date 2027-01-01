// QA: keyboard focus rings cut off by the sideways strips they sit in. The strip scrolls (overflow auto), so it clips
// whatever reaches past its padding box, and the ring (2px, 2px out) reaches 2px past its top: the top of the ring is
// cut off flat, so only its corners show there:
//  - Recipes page, the brewer shelf chips (Hario V60, Kono…) (`.bshelf`);
//  - Settings → Vibe, the look cards (`.vibes`).
// Every look, light and dark (the strip geometry is the same).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){const c=await b.newContext({viewport:{width:360,height:800},deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
  for(const [name,tab,sel] of [['Recipes, brewer shelf chip','recipes','.bshelf button'],['Settings, Vibe card','settings','.vibes .vibe']]){
    await p.evaluate(t=>goTab(t),tab);await p.waitForTimeout(1200);
    await p.evaluate(sel=>{const e=document.querySelector(sel);e.scrollIntoView({block:'center'});e.focus()},sel);await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await p.waitForTimeout(250);
    const r=await p.evaluate(sel=>{const e=document.activeElement;if(e!==document.querySelector(sel))return {wrong:e.outerHTML.slice(0,80)};const cs=getComputedStyle(e),x=(parseFloat(cs.outlineWidth)||0)+(parseFloat(cs.outlineOffset)||0),r=e.getBoundingClientRect();
      let a=e.parentElement;while(a&&getComputedStyle(a).overflowX==='visible'&&getComputedStyle(a).overflowY==='visible')a=a.parentElement;const q=a.getBoundingClientRect();
      const cut={left:Math.max(0,q.left-(r.left-x)),top:Math.max(0,q.top-(r.top-x)),right:Math.max(0,r.right+x-q.right),bottom:Math.max(0,r.bottom+x-q.bottom)};
      for(const k in cut)cut[k]=+cut[k].toFixed(1);return {by:a.className,cut,shot:{x:Math.max(0,r.left-14),y:r.top-14,width:Math.min(r.width+28,360-Math.max(0,r.left-14)),height:r.height+28}}},sel);
    if(theme==='light')await p.screenshot({path:'focus-clipped-'+tab+'.png',clip:r.shot});delete r.shot;
    ok(theme+', '+name+': the focus ring is drawn whole, not cut by its strip',!r.wrong&&Object.values(r.cut).every(v=>v<=.5),r)}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
