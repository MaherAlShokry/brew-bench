// How a tap feels on a phone, for two builds side by side: 4x CPU, the app's Android setup (Android user agent, the
// app shell), a bench lived in for a year. For each tap: ms until the new page or sheet is first on screen, ms until it
// has settled (stopped moving), and the stutter while it moves (time lost to frames longer than one, i.e. dropped).
// Usage: node tools/tapfeel.cjs PORT_A PORT_B   (REP=n tries each, median kept; ONLY=name,name)
const {chromium}=require('playwright');const path=require('path');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
// [name, set up (js), the tap (selector, tapped like a finger) or js:, what appears (selector)]
const CASES=[
  ...['recipes','beans','explore','settings','dial'].map(t=>['tab '+t,"showTab('"+(t==='dial'?'recipes':'dial')+"')",'.bottomnav [data-bn="'+t+'"]','main section#'+t]),
  ['Explore > Varieties',"showTab('explore')",'#explore [data-go="variety"]','main section#variety'],
  ['open a coffee',"showTab('beans')",'js:openBean(BEANS[0].id)','#vd[open]'],
  ['open a recipe',"showTab('recipes')",'js:openRecipe(0)','#vd[open]'],
  ['back from a coffee',"showTab('beans');openBean(BEANS[0].id)",'js:history.back()','main section#beans'],
];
const want=n=>!process.env.ONLY||process.env.ONLY.split(',').some(x=>n.includes(x));
async function run(port){const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA,deviceScaleFactor:2.6});
  await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
  await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK||document.querySelector('main section'),null,{timeout:30000});
  const cdp=await c.newCDPSession(p);await p.waitForTimeout(6000);const out={};
  for(const [nm,setup,tap,sel] of CASES){if(!want(nm))continue;const tries=[];
    for(let k=0;k<(+process.env.REP||3);k++){
      await p.evaluate(()=>{try{document.querySelectorAll('dialog[open]').forEach(d=>d.close())}catch(e){}scrollTo(0,0)});await p.waitForTimeout(500);
      await p.evaluate(s=>(0,eval)(s),setup);await p.waitForTimeout(1500);
      await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(300);
      // Every frame from the tap: is what appears on screen yet, and where is it (its top edge)?
      await p.evaluate(sel=>{const F=window.__tf=[];const t0=performance.now();window.__t0=t0;addEventListener('pointerdown',()=>{window.__t0=performance.now()},{once:true,capture:true});
        const f=now=>{const e=document.querySelector(sel);let y=null,vis=false;if(e){const r=e.getBoundingClientRect(),cs=getComputedStyle(e);vis=cs.display!=='none'&&cs.visibility!=='hidden'&&r.height>0&&r.top<innerHeight&&(e.matches('main section')?(e.classList.contains('pgon')||e.classList.contains('on')):true);
          // where it really is on screen, moving ancestors included
          y=Math.round(r.top*10)/10;const m=new DOMMatrix(cs.transform==='none'?undefined:cs.transform);if(vis)y=Math.round((r.top)*10)/10}
          F.push([now,vis,y]);if(now-t0<1600)requestAnimationFrame(f)};requestAnimationFrame(f)},sel);
      if(tap.startsWith('js:'))await p.evaluate(s=>{window.__t0=performance.now();(0,eval)(s)},tap.slice(3));else await p.tap(tap);
      await p.waitForTimeout(1700);await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
      const F=await p.evaluate(()=>({F:__tf,t0:__t0}));const t0=F.t0,fr=F.F.filter(x=>x[0]>=t0);
      const first=fr.find(x=>x[1]);if(!first){tries.push(null);continue}
      // settled: from this frame on, its position no longer changes
      let si=fr.length-1;while(si>0&&fr[si-1][1]&&Math.abs(fr[si-1][2]-fr[fr.length-1][2])<0.5)si--;const settled=fr[si];
      let stut=0,worst=0;for(let i=1;i<fr.length&&fr[i][0]<=settled[0]+50;i++){const d=fr[i][0]-fr[i-1][0];stut+=Math.max(0,d-16.7);worst=Math.max(worst,d)}
      tries.push({show:Math.round(first[0]-t0),settle:Math.round(settled[0]-t0),stutter:Math.round(stut),worst:Math.round(worst)})}
    const ok=tries.filter(Boolean),md=k=>{const s=ok.map(x=>x[k]).sort((a,b)=>a-b);return s[s.length>>1]};out[nm]=ok.length?{show:md('show'),settle:md('settle'),stutter:md('stutter'),worst:md('worst')}:null}
  await b.close();return out}
(async()=>{const [A,B]=[process.argv[2]||8098,process.argv[3]||8099];const a=await run(A),b=await run(B);
  console.log('tap'.padEnd(22)+' | first on screen | settled     | stutter     | worst frame  (ms, '+A+' vs '+B+')');
  for(const n of Object.keys(b)){const x=a[n]||{},y=b[n]||{};const f=k=>(String(x[k]??'-')+' / '+String(y[k]??'-')).padEnd(12);console.log(n.padEnd(22)+' | '+f('show')+'    | '+f('settle')+'| '+f('stutter')+'| '+f('worst'))}})();
