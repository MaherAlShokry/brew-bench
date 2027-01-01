// #381: motion glides in from its first frame on screen, even when the phone is slow to draw what moves. On the owner's
// phone a newly shown page or sheet reaches the screen ~100 ms after the code sees it laid out, because the phone draws
// it first. Motion started any sooner ran on unseen: a page held for two frames and then jumped most of the way, and a
// sheet popped up nearly all the way. Here the page or sheet carries a layer that is slow to draw (soft glows), at a
// phone's pixel density and 4x CPU, and the real screen frames are recorded (screencast). A red marker on what moves is
// found in each frame: its first frame on screen must be near where the motion starts, and no frame may skip more than
// half of the way. Pages, sheets that fill the screen and a page turned inside one move sideways (Dec 31), smaller sheets come up from the foot.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// [name, setup, action, where the slow layer and marker go, put them in after the action (a sheet's new content), how far it comes: px from the side, or up ('up')]
const cases=[
  ['a bottom-bar tab (Brew to Recipes)',"showTab('dial')","document.querySelector('.bottomnav [data-bn=recipes]').click()",'#recipes',0,55],
  ['a page opened inside a section (Explore to Varieties)',"showTab('explore')","showTab('variety')",'#variety',0,390],
  ['the recipe sheet',"showTab('recipes')","openRecipe(0)",'#vd-in',1,390],
  ['the Log a brew sheet',"showTab('log')","openLogForm()",'#lsheet .lsh-in',1,390],
  ['the recipe sort sheet',"showTab('recipes')","openRSort()",'#sel-in',1,'up'],
  ['a page turn inside the sheet (one recipe to another)',"showTab('recipes');setTimeout(()=>openRecipe(0),50)","openRecipe(1)",'#vd-in',1,58]];
(async()=>{const b=await chromium.launch();const errs=[];const dec=await b.newPage();
for(const [name,setup,act,tgt,after,way] of cases){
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
  // Where the marker is in each recorded frame (its left edge, or its top for a sheet coming up), in the order they were shown (they can arrive
  // out of order): null when it isn't on screen. (Red, or red showing through a page still fading up.)
  fr.sort((a,b)=>a[0]-b[0]);let row=null;const find=d=>dec.evaluate(async([d,up,row])=>{const im=new Image();im.src='data:image/png;base64,'+d;await im.decode();
    const cv=new OffscreenCanvas(im.width,im.height),x=cv.getContext('2d');x.drawImage(im,0,0);const W=im.width,px=x.getImageData(0,0,W,im.height).data,red=(X,Y)=>{const i=(Y*W+X)*4;return px[i]-px[i+1]>60&&px[i]-px[i+2]>60&&Math.abs(px[i+1]-px[i+2])<25};
    for(let Y=row===null?60:row;Y<(row===null?im.height:row+1);Y+=4)for(let X=0;X<W-3;X++){if(!red(X,Y))continue;let w=1;while(X+w<W&&red(X+w,Y))w++;if(w>=10&&w<=16||X+w===W&&w>=3){let y=Y;while(y&&red(X+5,y-1))y--;return [X,y,Y]}X+=w}return null},[d,way==='up',row]);
  // (Sideways, it's looked for along the row it ends on: a page can have something red of its own.)
  const last=await find(fr[fr.length-1][1]);if(way!=='up'&&last)row=last[2];const at=[];for(const [,d] of fr){const m=await find(d);at.push(m&&m[way==='up'?1:0])}
  const seen=at.filter(v=>v!==null),end=seen[seen.length-1],all=way==='up'?844-end:way,l=seen.map(v=>Math.abs(v-end)/all*100);
  // The biggest step between two frames, counting the one in from off the screen when it comes from there.
  const steps=[...(all>300?[100]:[]),...l].map((v,i,a)=>i?a[i-1]-v:0),skip=Math.round(Math.max(...steps)),first=Math.round(l[0]);
  ok(name+': on screen near where its motion starts, then glides with no frame skipping over half the way',seen.length>4&&(all>300||first>=50)&&skip<=50&&l[l.length-1]===0,{first,skip,at:at.slice(0,24)});
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
