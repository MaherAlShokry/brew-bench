// Android 12's own web view (Chrome 91) froze for 4-6 s building the graphics programs of the whole first screen in one
// frame (#476). There, and on any browser before 110, its shadows, icons and other drawings join one after another, under the opening
// scene, whose own drawings are there from the start. A current browser never holds anything back.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const UA=v=>'Mozilla/5.0 (Linux; Android 12; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/'+v+' Mobile Safari/537.36';
for(const [name,v,old] of [['Chrome 91','91.0.4472.114',true],['Chrome 109','109.0.0.0',true],['Chrome 110','110.0.0.0',false],['Chrome 140','140.0.0.0',false]]){
  const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA(v)});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  // Every frame from the first: is the bottom bar's shadow there, its icons, the scene's own drawing, and the cup.
  await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};window.__f=[];const f=()=>{const n=document.querySelector('.bottomnav'),s=document.querySelector('#splash svg');
    if(n)__f.push([getComputedStyle(n).boxShadow!=='none',getComputedStyle(n.querySelector('svg')).visibility==='visible',!s||getComputedStyle(s).visibility==='visible',(c=>!!c&&getComputedStyle(c).visibility==='visible')(document.querySelector('#dcup svg.dc-art'))]);if(performance.now()<5000)requestAnimationFrame(f)};requestAnimationFrame(f)});
  await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(3500);
  const F=await p.evaluate(()=>__f),first=i=>F.findIndex(x=>x[i]),end=F[F.length-1],settled=await p.evaluate(()=>{const e=document.querySelector('.bottomnav button');return{t:getComputedStyle(e).transitionDuration!=='0s',left:document.querySelectorAll('style[data-ov]').length}});
  if(old){ok(name+': the first frame has neither shadows nor drawings',!F[0][0]&&!F[0][1]&&!F[0][3],F[0]);
    ok(name+': shadows, icons and the cup join in turn, frames apart',first(0)>0&&first(1)>=first(0)+6&&first(3)>=first(1)+6,[first(0),first(1),first(3)]);
    ok(name+': the opening scene\u2019s own drawing is there throughout',F.every(x=>x[2]))}
  else ok(name+': nothing is ever held back',F.every(x=>x[0]&&x[1]),[first(0),first(1)]);
  ok(name+': everything is there in the end, moving as usual',end[0]&&end[1]&&end[3]&&settled.t&&!settled.left,[end,settled]);
  ok(name+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
