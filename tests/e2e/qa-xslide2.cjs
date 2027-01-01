// QA (#502): opening an Explore page a second time, and going back from it, as the screen shows it. Recorded frame by frame (every frame
// Chrome presents) while you tap Explore's card for the page, then press back; done once and then again. The first time the page slides
// in and back out. The second time (seen on Varieties, Processes and Championships):
//   - going in, the page stops short of its place for about 200 ms (12 frames) with the Explore page still showing at the left edge, then
//     jumps the last 20-50 px in one frame;
//   - going back, the page you leave stands still for about 400 ms and Explore then simply replaces it in one frame: no slide.
// Nor may the screen go empty before the slide (Jan 1: the page's sheet of paper covered Explore until the move began, 33 ms on a fast phone,
// 100-300 ms on a slow one).
// A pause counts from the page's own first step: the card you tapped dips just before (up to 6% of the screen changes), and the wait for the
// page to be drawn comes between the two. And it has to happen again: a pause of the app's comes back every time, one of a busy machine's
// doesn't, so an opening that paused is done over, twice at most (a first opening in the app started afresh). An empty screen fails at once.
// Checked on the screen, not asked of the page (the page's own animation clock says the slide ran; the screen shows it didn't).
// Each frame is compared with the one before it (share of 4 px cells that changed). A slide is a run of changing frames; a jump is one
// frame that changes more than a fifth of the screen with no moving frames after it. Env RATE (default 1; 4 = cast.cjs's slow phone).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const RATE=+(process.env.RATE||1);const PAGES=(process.env.PAGES||'variety,process,champs').split(',');
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
(async()=>{const b=await chromium.launch(),errs=[];const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
const start=async()=>{await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof showTab==='function');await p.waitForTimeout(6000)};
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await start();
const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:RATE});const sheet=await b.newPage();
const rec=async(tag,fn,first)=>{const F=[];const h=f=>{F.push([f.metadata.timestamp,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})};cdp.on('Page.screencastFrame',h);
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:390,maxHeight:844});await p.waitForTimeout(300);const t0=(performance.timeOrigin+performance.now())/1000;await fn();await p.waitForTimeout(1500);await cdp.send('Page.stopScreencast');cdp.off('Page.screencastFrame',h);
  F.sort((a,b)=>a[0]-b[0]);const L=F.filter(f=>f[0]>=t0-.05);
  const [d,ink]=await sheet.evaluate(async L=>{const cv=document.createElement('canvas');cv.width=97;cv.height=190;const x=cv.getContext('2d',{willReadFrequently:true});let last=null;const o=[],ink=[];
    // (The top bar and the bottom bar are left out: the greeting tucks and the tab pill moves on their own.)
    for(const s of L){const im=new Image();im.src='data:image/jpeg;base64,'+s;await im.decode();x.drawImage(im,0,70,390,690,0,0,97,190);const g=x.getImageData(0,0,97,190).data;let ch=0;if(last)for(let i=0;i<g.length;i+=4)if(Math.abs(g[i]+g[i+1]+g[i+2]-last[i]-last[i+1]-last[i+2])/3>24)ch++;o.push(+(ch/(g.length/4)*100).toFixed(1));let k=0;for(let i=0;i<g.length;i+=4)if(Math.abs(g[i]-g[0])+Math.abs(g[i+1]-g[1])+Math.abs(g[i+2]-g[2])>60)k++;ink.push(+(k/(g.length/4)*100).toFixed(1));last=g}return [o,ink]},L.map(f=>f[1]));
  const fr=L.map((f,i)=>[Math.round((f[0]-t0)*1000),d[i]]);
  // The move: from the first frame that changes more than `first` % to the last that changes at all.
  const mv=fr.filter(f=>f[1]>=.3),big=fr.filter(f=>f[1]>=first);if(!big.length)return {none:1};
  const a=big[0][0],z=mv[mv.length-1][0];const moving=fr.filter(f=>f[0]>=a&&f[0]<=z&&f[1]>=.3);
  // A stall: 100 ms or more with nothing changing, inside the move, and then more than 5% changes after it.
  let stall=null;for(let i=1;i<moving.length;i++)if(moving[i][0]-moving[i-1][0]>=100&&moving.slice(i).some(f=>f[1]>=5)){stall={still:moving[i][0]-moving[i-1][0],then:moving[i][1],at:moving[i-1][0]};break}
  const slid=moving.filter(f=>f[1]>=1).length;
  // The frames either side of a stall, for the eye.
  if(stall){const i=L.findIndex((f,k)=>fr[k][0]===stall.at),j=L.findIndex((f,k)=>fr[k][0]===stall.at+stall.still);
    await sheet.setContent('<body style="margin:0;display:flex;gap:4px;background:#888">'+[i-2,i,j].filter(k=>k>=0).map(k=>'<figure style="margin:0;position:relative"><img src="data:image/jpeg;base64,'+L[k][1]+'"><figcaption style="position:absolute;top:0;background:#000;color:#fff;font:16px sans-serif">'+fr[k][0]+' ms</figcaption></figure>').join(''));
    await sheet.setViewportSize({width:1180,height:844});await sheet.screenshot({path:'qa-xslide2-'+tag+'.png'})}
  return {slid,stall,frames:fr.length,empty:fr.filter((f,i)=>ink[i]<Math.min(ink[0],ink[ink.length-1])*.35).map(f=>f[0])}};
const R={};
const open=async(k,run)=>{
  if(await p.evaluate(()=>document.documentElement.dataset.tab)!=='explore'){await p.tap('.bottomnav [data-bn="explore"]');await p.waitForTimeout(1500)}
  await p.evaluate(k=>document.querySelector('#explore-in [data-go="'+k+'"]').scrollIntoView({block:'center'}),k);await p.waitForTimeout(1200);
  const i=await rec(k+'-in-'+run,()=>p.tap('#explore-in [data-go="'+k+'"]'),10);await p.waitForTimeout(1200);
  const o=await rec(k+'-back-'+run,()=>p.evaluate(()=>history.back()),5);await p.waitForTimeout(1200);return [i,o]};
for(const run of [1,2])for(const k of PAGES){let [i,o]=await open(k,run);
  for(let n=0;n<2&&i.stall;n++){console.log('(paused, done over: '+k+' '+run+' '+JSON.stringify(i.stall)+')');const e=[i.empty,o.empty||[]];if(run===1)await start();[i,o]=await open(k,run);if(i.empty)i.empty.push(...e[0]);if(o.empty)o.empty.push(...e[1])}
  R[k+' in '+run]=i;R[k+' back '+run]=o}
for(const k of PAGES)for(const run of [1,2]){const i=R[k+' in '+run],o=R[k+' back '+run],n=k+(run===2?', the second time':', the first time');
  ok(n+': it slides in without stopping short and jumping',!i.none&&!i.stall,i);
  ok(n+': the screen is never empty on the way in or back',!i.none&&!o.none&&!i.empty.length&&!o.empty.length,[i.empty,o.empty]);
  ok(n+': back, it slides away (several moving frames, not one swap)',!o.none&&o.slid>=4,o)}
ok('no errors',!errs.length,errs);await b.close()})();
