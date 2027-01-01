// QA: Log a brew → "How it tasted". The pad you drag is hidden from the keyboard (aria-hidden); the keyboard gets six
// buttons instead (Sour / Balanced / Bitter, Weak / Just right / Strong), but they sit in two 1×1 px boxes with
// overflow:hidden (`.lf-tp .seg.tm-tseg`, src/app.js taste pad markup), so each is a Tab stop with nothing on screen:
// pressing Tab six times through "How it tasted" shows no focus at all. Every look, light and dark.
// Checked by comparing the taste block with a taste button focused against the same block with nothing focused.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const theme of ['light','dark']){const c=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openLogForm==='function');await p.waitForTimeout(1200);
  await p.evaluate(()=>openLogForm());await p.waitForTimeout(1200);
  const clip=await p.evaluate(()=>{const t=document.querySelector('#lsheet .tm-taste');t.scrollIntoView({block:'center'});const r=t.getBoundingClientRect();return {x:0,y:Math.max(0,Math.floor(r.top-10)),width:360,height:Math.floor(Math.min(r.height+20,800-Math.max(0,r.top-10)))}});
  await p.waitForTimeout(300);const before=await p.screenshot({clip});
  for(const lab of ['Sour','Balanced','Bitter','Weak','Just right','Strong']){
    await p.evaluate(l=>{[...document.querySelectorAll('#lsheet .tm-taste .seg button')].find(b=>b.textContent.trim()===l).focus()},lab);await p.keyboard.press('Shift+Tab');await p.keyboard.press('Tab');await p.waitForTimeout(150);
    const f=await p.evaluate(()=>{const e=document.activeElement,r=e.getBoundingClientRect();return {name:e.textContent.trim(),tab:e.tabIndex,box:Math.round(r.width)+'x'+Math.round(r.height)}});
    const now=await p.screenshot({clip});if(theme==='light'&&lab==='Sour')require('fs').writeFileSync('focus-taste.png',now);
    ok(theme+', "How it tasted": Tab reaches "'+lab+'" and something on screen shows it',f.name===lab&&!now.equals(before),{focused:f,screenUnchanged:now.equals(before)})}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
