// Each page's restyle and layout cost when shown from scratch, with its element count: where a tab's time goes.
// As the app on Android. Usage: node tools/pagecost.cjs PORT
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const port=process.argv[2]||8099;const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(8000);
for(const id of (process.env.IDS||'dial,recipes,beans,explore,settings,variety,process,map').split(',')){
  await p.evaluate(id=>showTab(id),id);await p.waitForTimeout(1500);
  const r=await p.evaluate(id=>{const s=document.getElementById(id);if(!s)return null;const n=s.querySelectorAll('*').length;const S=[],L=[];
    for(let i=0;i<7;i++){s.style.display='none';getComputedStyle(s).color;s.offsetHeight;let t=performance.now();s.style.display='';getComputedStyle(s).color;S.push(performance.now()-t);t=performance.now();void s.offsetHeight;L.push(performance.now()-t)}
    S.sort((a,b)=>a-b);L.sort((a,b)=>a-b);
    const vis=[...s.querySelectorAll('*')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}).length;
    return {style:Math.round(S[3]*10)/10,layout:Math.round(L[3]*10)/10,elements:n,firstScreen:vis}},id);
  console.log(id.padEnd(9),JSON.stringify(r))}
await b.close()})();
