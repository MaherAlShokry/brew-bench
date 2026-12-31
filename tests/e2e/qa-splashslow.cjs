// QA (#502, re-check of #475): the opening scene plays without a catch until the app is ready, on a slow phone too. splashplay.cjs
// runs it at full speed and allows 0.7 s still; here the CPU is 4x slower (as cast.cjs records), and a still moment over 0.7 s (splashplay.cjs's own limit)
// in the ring and bean while the app gets ready is a catch the eye sees. Watched on the real screen, frame by frame, from the moment
// the scene holds (sp-hold) until it leaves. Pixel changes are counted in a canvas (no sharp needed). Env RATE (default 4).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const RATE=+(process.env.RATE||4);
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
(async()=>{const b=await chromium.launch(),errs=[];const c=await b.newContext({viewport:{width:412,height:870},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await c.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};window.__t={};
  new MutationObserver(()=>{const s=document.getElementById('splash'),t=(performance.timeOrigin+performance.now())/1000;if(s&&s.classList.contains('sp-hold')&&!__t.hold)__t.hold=t;if(s&&s.classList.contains('out')&&!__t.out)__t.out=t;if(__t.hold&&!s&&!__t.gone)__t.gone=t}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})});
// A first opening with coffees: seeded, then opened again from cold (a new page; the seed stays).
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.waitForTimeout(500);await p.close();
const q=await c.newPage();q.on('pageerror',e=>errs.push(e.message));const cdp=await c.newCDPSession(q);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});const F=[];
cdp.on('Page.screencastFrame',f=>{F.push([f.metadata.timestamp,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:412,maxHeight:870});await q.goto('http://localhost:8099/index.html');await q.waitForFunction(()=>window.__t&&__t.gone,null,{timeout:90000,polling:100});await cdp.send('Page.stopScreencast');
const t=await q.evaluate(()=>__t);F.sort((a,b)=>a[0]-b[0]);const W=F.filter(([ts])=>ts>=t.hold&&ts<=t.out);
const s=await b.newPage();const moves=await s.evaluate(async L=>{const cv=document.createElement('canvas');cv.width=290;cv.height=290;const x=cv.getContext('2d',{willReadFrequently:true});let last=null;const o=[];
  for(const [ts,d] of L){const im=new Image();im.src='data:image/jpeg;base64,'+d;await im.decode();x.drawImage(im,-60,-200);const px=x.getImageData(0,0,290,290).data;let ch=0;if(last)for(let i=0;i<px.length;i+=4)if(Math.abs(px[i]+px[i+1]+px[i+2]-last[i]-last[i+1]-last[i+2])/3>24)ch++;o.push([ts,ch]);last=px}return o},W);
let at=t.hold,worst=0,wat=0,n=0;for(const [ts,ch] of moves)if(ch>25){if(ts-at>worst){worst=ts-at;wat=at}at=ts;n++}if(t.out-at>worst){worst=t.out-at;wat=at}
// The frames either side of the longest still moment, side by side, for the eye (qa-splashslow.png).
const pick=[F.filter(f=>f[0]<=wat+.001).pop(),F.find(f=>f[0]>=wat+worst-.001)].filter(Boolean);
await s.setContent('<body style="margin:0;display:flex;gap:4px;background:#888">'+pick.map(([ts,d])=>'<figure style="margin:0;position:relative"><img src="data:image/jpeg;base64,'+d+'"><figcaption style="position:absolute;top:0;background:#000;color:#fff;font:16px sans-serif">'+Math.round((ts-t.hold)*1000)+' ms after the hold</figcaption></figure>').join(''));await s.setViewportSize({width:830,height:870});await s.screenshot({path:'qa-splashslow-'+RATE+'x.png'});
const held=+(t.out-t.hold).toFixed(2);
ok('at '+RATE+'x CPU, the opening scene never stands still for more than 0.7 s (the limit splashplay.cjs sets at full speed) while the app gets ready',held>.5&&worst<.7,{held,moved:n,longestStill:+worst.toFixed(2),from:+(wat-t.hold).toFixed(2)});ok('no errors',!errs.length,errs);await b.close()})();
