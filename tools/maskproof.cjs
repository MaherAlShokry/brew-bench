// Is a slow tap masked? Every frame the browser presents around a tap at 4x CPU, lined up with the app's busy stretches
// (long tasks): a frame shown while BUSY means motion run by the graphics chip kept going. Brightness is the mean of a band
// down the middle of the screen (a fade shows as a steady climb). Usage: node tools/maskproof.cjs PORT "<setup js>" "<selector to tap>"
//   e.g. node tools/maskproof.cjs 8099 "showTab('explore')" '#explore [data-go="variety"]'
const {chromium}=require('playwright');const sharp=require('sharp');
const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));const [port,setup,act]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(+(process.env.W||5000));
await p.evaluate(setup);await p.waitForTimeout(1500);
await p.evaluate(()=>{window.LT=[];new PerformanceObserver(l=>{for(const e of l.getEntries())LT.push([performance.timeOrigin+e.startTime,e.duration])}).observe({type:'longtask'});
  document.addEventListener('pointerdown',()=>{window.TAP=performance.timeOrigin+performance.now()},true)});
const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});const fr=[];
cdp.on('Page.screencastFrame',async f=>{fr.push([f.metadata.timestamp*1000,f.data]);try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:80,everyNthFrame:1});await p.waitForTimeout(400);
await p.tap(act);await p.waitForTimeout(1500);await cdp.send('Page.stopScreencast');
const {TAP,LT}=await p.evaluate(()=>({TAP,LT}));
for(const [t,d] of fr){const rel=Math.round(t-TAP);if(rel<-50||rel>900)continue;
  const img=sharp(Buffer.from(d,'base64'));const m=await img.metadata();const st=await img.extract({left:0,top:Math.round(m.height*.12),width:m.width,height:Math.round(m.height*.5)}).stats();
  const busy=LT.find(([s,du])=>t>=s&&t<=s+du);console.log(String(rel).padStart(5),'ms',busy?'BUSY (task '+Math.round(busy[0]-TAP)+'..'+Math.round(busy[0]+busy[1]-TAP)+')':'    ','brightness',Math.round(st.channels.slice(0,3).reduce((a,x)=>a+x.mean,0)/3))}
console.log('long tasks after the tap:',LT.filter(([s])=>s>=TAP-5).map(([s,d])=>Math.round(s-TAP)+'+'+Math.round(d)).join(' '));await b.close()})();
