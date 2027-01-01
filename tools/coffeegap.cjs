// node tools/coffeegap.cjs PORT ["<extra css>"]  (NODIP=1 turns the press dip off): open a coffee 5 times at 4x CPU, as the speed
// check does; for each tap, ms from the finger going down to the coffee page's first script call, and the full-page
// paints before it. Compare with main's port.
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));const port=+process.argv[2],css=process.argv[3]||'';
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
 await c.route(/.*/,r=>r.request().url().startsWith('http://localhost')?r.continue():r.abort());const p=await c.newPage();
 await p.addInitScript(([s,css,nodip])=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1')}window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};
   if(nodip){const a=Element.prototype.animate;Element.prototype.animate=function(k,o){if(Array.isArray(k)&&k.some(f=>'scale' in f))return {cancel(){},finished:Promise.resolve()};return a.call(this,k,o)}}
   if(css)document.addEventListener('DOMContentLoaded',()=>{const st=document.createElement('style');st.textContent=css;document.head.appendChild(st)})},[seed.toString(),css,!!process.env.NODIP]);
 await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.reload();const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});await p.waitForTimeout(4000);
 await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(1500);
 await b.startTracing(p,{categories:['devtools.timeline','disabled-by-default-devtools.timeline']});
 for(let i=0;i<5;i++){await p.tap('#beans .crow >> nth='+(i%3));await p.waitForTimeout(700);await p.evaluate(()=>$('vd').close());await p.waitForTimeout(700)}
 const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents.sort((a,b)=>a.ts-b.ts);let pd=null,n=0,out=[],seen=false;
 for(const e of ev){const d=(e.args&&e.args.data)||{};
  if(e.name==='EventDispatch'&&d.type==='pointerdown'){pd=e.ts;n=0;seen=false}
  else if(pd&&!seen&&e.name==='Paint'&&d.clip&&Math.abs(d.clip[2]-d.clip[0])<1000&&Math.abs(d.clip[5]-d.clip[1])>4000)n++;
  else if(pd&&!seen&&e.name==='FunctionCall'&&e.dur>30000){seen=true;out.push(Math.round((e.ts-pd)/1000)+'ms/'+n+'p')}}
 console.log(out.join('  '));await b.close()})();
