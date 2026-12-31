// QA (#503): Settings › Appearance, tapping a look chip ("Pure", "Black coffee", "Nordic roast"…) shows a message naming
// the look you just LEFT, not the one you picked: tap Pure on the house look and it says "Roastery on". The chip handler
// (app.js:7773) runs the change inside lookSwap(), which hands it to document.startViewTransition: the change happens a
// frame later, but toast() reads UI.vibe straight away, so it still holds the old look. (With reduced motion or no
// view transitions the change runs at once and the message is right, which is why it only shows on phones.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(1200);
const toastFor=async name=>{const e=p.locator('#settings .vibe[data-vibe]',{hasText:new RegExp('^'+name+'$')}).first();await e.scrollIntoViewIfNeeded();await p.waitForTimeout(300);
  await p.waitForFunction(()=>!(document.getElementById('toast')||{}).classList?.contains('show'),null,{timeout:6000}).catch(()=>{});
  const bb=await e.boundingBox();await p.touchscreen.tap(bb.x+bb.width/2,bb.y+bb.height/2);
  await p.waitForFunction(()=>{const t=document.getElementById('toast');return t&&t.classList.contains('show')},null,{timeout:4000}).catch(()=>{});
  return p.evaluate(()=>(document.getElementById('toast')||{}).textContent||'')};
let shot=false;
for(const n of ['Pure','Black coffee','Nordic roast','Roastery']){const t=await toastFor(n);
  if(!shot){await p.screenshot({path:'vibe-toast.png'});shot=true}
  ok('tap "'+n+'": the message names it ("'+n+' on")',t.trim()===n+' on',t.trim())}
ok('no page errors',!errs.length,errs);await b.close()})();
