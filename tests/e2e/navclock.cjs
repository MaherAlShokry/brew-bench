// #381: pages appear in place, and sheets slide in full, on a busy phone. The browser dates an animation from the start
// of the frame it begins in; on a phone that frame had often waited behind a long task (the page or sheet being built),
// so a motion began ~150 ms in: a page held on its first frame for two frames, then jumped; a sheet popped up nearly all
// the way. Here animations are dated on the main thread, as the phone did (--disable-threaded-animation), and a 150 ms
// task runs right after the first frame, as the phone's work did. A page must come in without any motion at all; a sheet
// must show its slide frame by frame (several in-between frames, no single jump over half the way), and a closing sheet
// must slide all the way down.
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
// A page appears complete and in place: neither the page nor its blocks are offset or move, in any frame, as it comes in.
// Any entrance motion jumped on the phone (its first frames reach the screen ~100 ms after the code sees them drawn, so
// the motion had run most of its course: two frames held, then a jump), and a sideways one cut the page off at one edge.
// (How far they move: a block that always sits offset in its layout isn't motion.)
for(const [from,act,to] of [['dial',"document.querySelector('.bottomnav [data-bn=recipes]').click()",'recipes'],['recipes',"document.querySelector('.bottomnav [data-bn=dial]').click()",'dial'],
    ['dial',"document.querySelector('.bottomnav [data-bn=explore]').click()",'explore'],['explore',"document.querySelector('.bottomnav [data-bn=beans]').click()",'beans'],['explore',"showTab('map')",'map']]){
  await p.evaluate(f=>showTab(f),from);await p.waitForTimeout(900);
  const mv=await track(act,`(()=>{const s=document.getElementById('${to}');if(!s.classList.contains('pgon'))return null;let m=0;
    for(const el of [s,...s.children]){const t=getComputedStyle(el).transform;if(t&&t!=='none'){const d=new DOMMatrix(t);m+=Math.abs(d.m41)+Math.abs(d.m42)+Math.abs(d.a-1)*100}}return Math.round(m*10)/10})()`,150,to==='map'?0:1);
  const v=mv.filter(x=>typeof x==='number');
  ok(from+' to '+to+': the page appears in place, nothing on it moving in, even on a busy phone',v.length>5&&Math.max(...v)-Math.min(...v)<0.5,v.slice(0,12))}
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
