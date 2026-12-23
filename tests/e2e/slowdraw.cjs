// #381: motion glides in from its first frame on screen, even when the phone is slow to draw what moves. On the owner's
// phone a newly shown page or sheet reaches the screen ~100 ms after the code sees it laid out, because the phone draws
// it first. Motion started any sooner ran on unseen: a page held for two frames and then jumped most of the way, and a
// sheet popped up nearly all the way. Here the page or sheet carries a layer that is slow to draw (soft glows), at a
// phone's pixel density and 4x CPU, and the real screen frames are recorded (screencast). A red marker on what moves is
// found in each frame: its first frame on screen must be near where the motion starts, and no frame may skip more than
// half of the way. Pages and sheets that fill the screen don't move: they must be in place in their first frame.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// [name, setup, action, where the slow layer and marker go, put them in after the action (a sheet's new content), marker column, start offset]
const cases=[
  ['a bottom-bar tab (Brew to Recipes)',"showTab('dial')","document.querySelector('.bottomnav [data-bn=recipes]').click()",'#recipes',0,19],
  ['a page opened inside a section (Explore to Varieties)',"showTab('explore')","showTab('variety')",'#variety',0,19],
  ['the recipe sheet',"showTab('recipes')","openRecipe(0)",'#vd-in',1,10],
  ['the Log a brew sheet',"showTab('log')","openLogForm()",'#lsheet .lsh-in',1,10],
  ['the recipe sort sheet',"showTab('recipes')","openRSort()",'#sel-in',1,10],
  ['a page turn inside the sheet (one recipe to another)',"showTab('recipes');setTimeout(()=>openRecipe(0),50)","openRecipe(1)",'#vd-in',1,10]];
(async()=>{const b=await chromium.launch();const errs=[];const dec=await b.newPage();
for(const [name,setup,act,tgt,after,sx] of cases){
  const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2.6,serviceWorkers:'block'});
  await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();
  await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(3000);
  await p.evaluate(([setup,tgt,after])=>{(0,eval)(setup);window.__slow=()=>{const s=document.querySelector(tgt);const w=document.createElement('div');
    w.style.cssText='position:absolute;left:0;top:0;width:100%;height:1600px;pointer-events:none;z-index:60;overflow:hidden';
    for(let i=0;i<24;i++){const d=document.createElement('div');d.style.cssText='position:absolute;left:'+((i*37)%300)+'px;top:'+((i*67)%1400)+'px;width:380px;height:380px;border-radius:50%;box-shadow:0 0 120px 60px hsla('+(i*40)+',60%,50%,.03),inset 0 0 90px 30px hsla('+(i*70)+',60%,50%,.03)';w.appendChild(d)}
    const m=document.createElement('div');m.style.cssText='position:absolute;left:4px;top:120px;width:14px;height:14px;background:#f00';w.appendChild(m);s.style.position='relative';s.prepend(w)};
    if(!after)__slow()},[setup,tgt,after]);
  await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});const fr=[];
  cdp.on('Page.screencastFrame',async f=>{fr.push([f.metadata.timestamp,f.data]);try{await cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId})}catch(e){}});
  await cdp.send('Page.startScreencast',{format:'png',maxWidth:390,maxHeight:844,everyNthFrame:1});await p.waitForTimeout(400);fr.length=0;
  await p.evaluate(([act,after])=>{(0,eval)(act);if(after)__slow()},[act,after]);await p.waitForTimeout(1600);await cdp.send('Page.stopScreencast');
  // Where the marker is (its top, in CSS px) in each recorded frame, in the order they were shown (they can arrive out of
  // order): -1 when it isn't on screen.
  fr.sort((a,b)=>a[0]-b[0]);const ys=[];for(const [,d] of fr)ys.push(await dec.evaluate(async([d,sx])=>{const im=new Image();im.src='data:image/png;base64,'+d;await im.decode();
    const cv=new OffscreenCanvas(im.width,im.height),x=cv.getContext('2d');x.drawImage(im,0,0);const px=x.getImageData(sx,0,1,im.height).data;
    for(let y=0;y<im.height;y++)if(px[y*4]>200&&px[y*4+1]<60&&px[y*4+2]<60)return y;return -1},[d,sx]));
  const seen=ys.filter(y=>y>=0),end=seen[seen.length-1];
  // A page, or a sheet that fills the screen, is there at once: in its final place in the first frame that shows it.
  if(!/sort|turn/.test(name)){ok(name+': in place from its first frame on screen',seen.length>0&&seen.every(y=>Math.abs(y-end)<=1),{ys:seen.slice(0,12)});await c.close();continue}
  // Where the motion starts: a sheet from the foot of the screen (its marker below it), a page from just below, a page
  // turn from just above.
  const from=after&&!/turn/.test(name)?end+844:seen[0];const way=Math.max(1,Math.abs(from-end));
  const first=seen.length?Math.round(Math.abs(seen[0]-end)/way*100):0;let skip=0;for(let i=1;i<seen.length;i++)skip=Math.max(skip,Math.round(Math.abs(seen[i-1]-seen[i])/way*100));
  ok(name+': on screen near where its motion starts, then glides with no frame skipping over half the way',seen.length>4&&first>=50&&skip<=50&&way>=6,{first,skip,way,ys:seen.slice(0,12)});
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
