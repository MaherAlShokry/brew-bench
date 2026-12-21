// What a full restyle costs: the whole app restyled from scratch (as when a page is first shown), timed in the page,
// median of runs, with the element count, so builds compare per element. As the app on Android.
// Usage: node tools/restyle.cjs PORT   (env CSS: extra CSS, DROP: regex of <style> rule text to remove first)
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const port=process.argv[2]||8099;const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(8000);
if(process.env.CSS)await p.addStyleTag({content:process.env.CSS});
const r=await p.evaluate(()=>{const B=document.body,T=[];// every section shown, as each is when visited (the hidden ones skip their styles)
  const st=document.createElement('style');st.textContent='main section{content-visibility:visible!important}';document.head.appendChild(st);getComputedStyle(B).color;
  const n=document.querySelectorAll('body *').length;
  for(let i=0;i<7;i++){B.style.display='none';getComputedStyle(B).color;B.offsetHeight;const t=performance.now();B.style.display='';getComputedStyle(B).color;document.querySelectorAll('body *').forEach(()=>{});void B.offsetWidth;T.push(performance.now()-t)}
  T.sort((a,b)=>a-b);const rules=[...document.styleSheets].reduce((s,x)=>{try{return s+x.cssRules.length}catch(e){return s}},0);
  return {ms:Math.round(T[3]*10)/10,elements:n,perElUs:Math.round(T[3]/n*1000*100)/100,rules}});
console.log(JSON.stringify(r));await b.close()})();
