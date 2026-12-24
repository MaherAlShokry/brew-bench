// "When I open the app, the animation stucks. Let it play until the app is ready to be open" (the owner, Dec 24). The scene used to finish and
// stand still while the app drew its pages underneath. Watched on the real screen (not asked of the page, which is busy): from the
// moment that starts until the scene leaves, something in it keeps moving; and its ring closes as the app opens.
const {chromium}=require('playwright'),sharp=require('sharp');const ok=(n,c,x)=>{console.log((c?'ok  ':'FAIL')+' '+n+(c?'':' '+JSON.stringify(x)));if(!c)process.exitCode=1};
(async()=>{const b=await chromium.launch(),errs=[];const c=await b.newContext({viewport:{width:412,height:870},isMobile:true,hasTouch:true,serviceWorkers:'block'}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}};window.__t={};
  new MutationObserver(()=>{const s=document.getElementById('splash'),t=(performance.timeOrigin+performance.now())/1000;if(s&&s.classList.contains('sp-hold')&&!__t.hold)__t.hold=t;if(s&&s.classList.contains('out')&&!__t.out){__t.out=t;__t.close=s.querySelector('.sp-ring circle').getAnimations().map(a=>a.animationName).join()}if(__t.hold&&!s&&!__t.gone)__t.gone=t}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['class']})});
const cdp=await c.newCDPSession(p),F=[];cdp.on('Page.screencastFrame',f=>{F.push([f.metadata.timestamp,f.data]);cdp.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
await cdp.send('Page.startScreencast',{format:'jpeg',quality:70,maxWidth:412,maxHeight:870});await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.__t&&__t.gone,null,{timeout:30000});await cdp.send('Page.stopScreencast');const t=await p.evaluate(()=>__t);
let last=null,at=t.hold,worst=0,n=0;for(const [ts,d] of F){if(ts<t.hold||ts>t.out)continue;const px=await sharp(Buffer.from(d,'base64')).extract({left:60,top:200,width:290,height:290}).greyscale().raw().toBuffer();
  if(last){let ch=0;for(let i=0;i<px.length;i++)if(Math.abs(px[i]-last[i])>24)ch++;if(ch>25){worst=Math.max(worst,ts-at);at=ts;n++}}last=px}
worst=Math.max(worst,t.out-at);const held=+(t.out-t.hold).toFixed(2);
ok('the scene goes on playing while the app gets ready',held>.5&&n>8&&worst<.7,{held,moved:n,longestStill:+worst.toFixed(2)});ok('its ring closes as the app opens',t.close==='sp-close',t);ok('no errors',!errs.length,errs);await b.close()})();
