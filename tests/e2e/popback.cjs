// Pop-in on coming back to a page: the cards of a sideways row skip drawing while off to the side (content-visibility:
// auto). A card that kept that "off screen" answer while its page was hidden was drawn blank for a frame or more when the
// page came back, before the browser looked again: the first cards of Origins, Varieties, Processes and Techniques
// flashed empty. Once the app has settled (its pages built and drawn ahead), the cards a row shows before it's swiped are
// always drawn, and coming back to each of those pages shows no blank card on screen in its first frames. (Rows further
// down skip until a scroll brings them near, which the browser handles in time.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function');
const PAGES={map:'.orow>.ocard',variety:'.vrow>.vcard',process:'.prow>.pcard',tech:'.tswipe>.tsc'};
// Settled: the rows of each page have been set to skip what's off to the side.
await p.waitForFunction(P=>Object.entries(P).every(([id,q])=>document.querySelector('#'+id+' '+q+'[style*="content-visibility"]')),PAGES,{polling:500,timeout:90000}).catch(()=>{});
for(const [id,q] of Object.entries(PAGES)){
  // Leave for Explore, come back: what the first frames show.
  await p.evaluate(()=>{showTab('explore')});await p.waitForTimeout(600);
  const blank=await p.evaluate(id=>new Promise(res=>{showTab(id);scrollTo(0,0);let f=0;const seen=new Set();const vis=r=>r.width>1&&r.bottom>4&&r.top<innerHeight-4&&r.right>4&&r.left<innerWidth-4;
    const skip=new Set();const t=()=>{f++;for(const el of document.querySelectorAll('#'+id+' *')){if(getComputedStyle(el).contentVisibility!=='auto')continue;if(!vis(el.getBoundingClientRect()))continue;skip.add(el.className);const k=el.firstElementChild;if(f>=2&&k&&!k.checkVisibility({contentVisibilityAuto:true}))seen.add(el.className)}
      if(f<6)requestAnimationFrame(t);else res({skip:[...skip],seen:[...seen]})};requestAnimationFrame(t)}),id);
  ok(id+': the cards on screen as the page comes back are always drawn (none set to skip)',!blank.skip.length,blank.skip);
  ok(id+': coming back, no card on screen is drawn blank in the first frames',!blank.seen.length,blank.seen);
  await p.waitForTimeout(400)}
ok('no page errors',!errs.length,errs);await b.close()})();
