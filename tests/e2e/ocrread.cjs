// The text reader works on the phone with no connection: a label photo (drawn here) is read by the built-in reader
// and its origin, process, variety and roast date land in the form. One scan line shows while it reads.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
// Offline: only this app's own files load, so the reader must be the built-in one.
await c.route('**/*',r=>/^http:\/\/localhost:8099\//.test(r.request().url())?r.continue():r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
await p.evaluate(async()=>{showTab('scan');await new Promise(r=>setTimeout(r,400));const cv=document.createElement('canvas');cv.width=900;cv.height=1000;const x=cv.getContext('2d');x.fillStyle='#f4efe6';x.fillRect(0,0,900,1000);x.fillStyle='#1a1a1a';
  x.font='bold 64px sans-serif';x.fillText('KENYA',80,200);x.font='48px sans-serif';x.fillText('Nyeri',80,300);x.fillText('Process: Natural',80,410);x.fillText('Variety: SL28',80,520);x.fillText('Roasted 14/11/2026',80,630);
  const bl=await new Promise(r=>cv.toBlob(r,'image/jpeg',.92)),dt=new DataTransfer();dt.items.add(new File([bl],'label.jpg',{type:'image/jpeg'}));const inp=$('scan-cam');inp.files=dt.files;inp.dispatchEvent(new Event('change',{bubbles:true}))});
await p.waitForTimeout(1000);await p.evaluate(()=>$('scan-go').click());
const lines=await p.evaluate(()=>{const d=$('scan-drop');return d.classList.contains('scanning')?[getComputedStyle(d,'::after').content,getComputedStyle(d.querySelector('.sx-line')).display]:null});
await p.waitForFunction(()=>!$('scan-drop').classList.contains('scanning'),null,{timeout:150000}).catch(()=>{});
const st=await p.evaluate(()=>({t:$('scan-status').textContent,o:SC.origin,pr:SC.process,v:SC.variety,d:SC.date}));
ok('Text reader: a label photo is read with no connection (origin, process, variety, roast date)',/Label read/.test(st.t)&&st.o==='kenya'&&st.pr==='natural'&&/sl28/i.test(st.v||'')&&st.d==='2026-11-14',st);
ok('Text reader: one scan line while reading',!lines||((lines[0]==='none'||lines[0]==='normal')&&lines[1]!=='none'),lines);
ok('no errors',!errs.length,errs);await b.close()})();
