// #381: on a busy phone, pages rise in and sheets slide in frame by frame, never a jump. The browser dates an animation
// from the start of the frame it begins in; on a phone that frame had often waited behind a long task (the page or sheet
// being built), so a motion began ~150 ms in: a page held on its first frame for two frames, then jumped; a sheet popped
// up nearly all the way. Here animations are dated on the main thread (--disable-threaded-animation) and a 150 ms task
// runs right after the first frame, as the phone's work did. A page must rise in and a sheet slide up frame by frame
// (several in-between frames, no single jump over half the way), nothing may move sideways, and a closing sheet must
// slide all the way down. (tests/e2e/slowdraw.cjs checks the same on real screen frames with slow drawing.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({args:['--disable-threaded-animation']});const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(3000);
// Every frame's value of `meas` for 1.2 s after `act`, with a busy task (150 ms) right after the first frame (`late`: the second).
const track=(act,meas,busy=150,late=0)=>p.evaluate(([act,meas,busy,late])=>new Promise(res=>{const M=new Function('return ('+meas+')'),L=[];const t0=performance.now();
  const f=()=>{let v;try{v=M()}catch(e){v=null}L.push(v);if(performance.now()-t0<1200)requestAnimationFrame(f);else res(L)};requestAnimationFrame(f);
  const work=()=>setTimeout(()=>{const z=performance.now();while(performance.now()-z<busy){}},0);
  (0,eval)(act);if(busy)requestAnimationFrame(()=>late?requestAnimationFrame(work):work())}),[act,meas,busy,late]);
// The run from the held first frame on: how far the first frame after the hold has gone (a jump to the end showed ~0
// there), and how many frames show the motion part-way.
const glide=(L,from)=>{const v=L.filter(x=>typeof x==='number');const s=v.findIndex(x=>Math.abs(x)>=Math.abs(from)*.85);const run=s<0?[]:v.slice(s);
  const h=run.findIndex(x=>Math.abs(x)<Math.abs(from)*.85);return {after:h<0?null:Math.round(Math.abs(run[h])/Math.abs(from)*100),mid:run.filter(x=>Math.abs(x)>from*.1&&Math.abs(x)<from*.9).length,run:run.slice(0,10).map(x=>Math.round(x*10)/10)}};
const fine=g=>g.after!=null&&g.after>=40&&g.mid>=3;
const tx=(sel,i)=>`(()=>{const m=getComputedStyle(document.querySelector('${sel}')).transform;return m==='none'?0:new DOMMatrix(m)[${i}===4?'m41':'m42']})()`;
// A bottom-bar tab: the page rises into place.
await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(1200);
// (A tab's page is built a frame after the tap, so the busy task comes a frame later: after the page's first frame.)
let g=glide(await track("document.querySelector('.bottomnav [data-bn=recipes]').click()",tx('#recipes',5),150,1),12);
ok('a bottom-bar tab rises in frame by frame on a busy phone (no jump to the end)',fine(g),g);
// Nothing moves sideways as a page comes in, the page or its blocks: a sideways slide left an empty strip down one edge of
// the screen and cut the page off at the other.
for(const [from,to] of [['dial','recipes'],['recipes','dial'],['dial','explore'],['explore','beans']]){
  await p.evaluate(f=>showTab(f),from);await p.waitForTimeout(900);
  const side=await track("document.querySelector('.bottomnav [data-bn="+to+"]').click()",`(()=>{const s=document.getElementById('${to}');let m=0;
    for(const el of [s,...s.children]){const t=getComputedStyle(el).transform;if(t&&t!=='none')m+=Math.abs(new DOMMatrix(t).m41)}return Math.round(m*10)/10})()`,0);
  // (How far they move: a block that always sits offset sideways in its layout isn't motion.)
  const v=side.filter(x=>typeof x==='number');
  ok(from+' to '+to+': the page and its blocks never move sideways as it comes in',v.length>5&&Math.max(...v)-Math.min(...v)<0.5,side.slice(0,12))}
// A page opened inside a section (Explore, then the Origins map) rises in.
await p.evaluate(()=>showTab('explore'));await p.waitForTimeout(1200);
g=glide(await track("showTab('map')",tx('#map',5)),12);
ok('a page opened inside a section rises in frame by frame on a busy phone',fine(g),g);
// A sheet slides up, and back down when closed.
await p.evaluate(()=>showTab('recipes'));await p.waitForTimeout(1200);
const ty="(()=>{const t=getComputedStyle(document.getElementById('vd')).translate;return t==='none'?null:parseFloat(t.split(' ')[1]||0)})()";
g=glide(await track('openRecipe(0)',ty),100);
ok('a sheet slides up frame by frame on a busy phone (no pop)',fine(g),g);
await p.waitForTimeout(800);
// (No busy task here: with the motion drawn by the page itself, a pause of any kind holds it still for that long.)
const down=(await track("document.getElementById('vd').close()",ty,0)).filter(x=>typeof x==='number');
// (Its last frames are quick: an ease-in slide is past 75% with a frame or two to go. Cut short, it went at 56%.)
ok('a closing sheet slides all the way down before it goes (the dimming ending first no longer cuts it short)',Math.max(...down)>=70,down.map(Math.round).slice(0,14));
ok('no page errors',!errs.length,errs);await b.close()})();
