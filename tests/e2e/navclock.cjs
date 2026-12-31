// #381: on a busy phone, sheets and pages slide in frame by frame, never a jump. The browser dates an animation
// from the start of the frame it begins in; on a phone that frame had often waited behind a long task (the page or sheet
// being built), so a motion began ~150 ms in: a page held on its first frame for two frames, then jumped; a sheet popped
// up nearly all the way. Here animations are dated on the main thread (--disable-threaded-animation) and a 150 ms task
// runs right after the first frame, as the phone's work did. A sheet must slide up frame by frame
// (several in-between frames, no single jump over half the way), so must a tab's page and a coffee or recipe, sideways, and a
// closing sheet must slide all the way out. (tests/e2e/slowdraw.cjs checks the same on real screen frames with slow drawing.)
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
// A tab's page glides the last 14% in from the side of the tab you tapped (slides.cjs has the rest of the page changes).
for(const [from,to] of [['dial','recipes'],['recipes','dial'],['dial','explore'],['explore','beans']]){
  await p.evaluate(f=>showTab(f),from);await p.waitForTimeout(900);
  const g=glide(await track("document.querySelector('.bottomnav [data-bn="+to+"]').click()",tx('#'+to,4)),390*.14);
  ok(from+' to '+to+': the page glides in frame by frame on a busy phone (no pop)',fine(g),g)}
// A sheet slides up, and back down when closed.
await p.evaluate(()=>showTab('recipes'));await p.waitForTimeout(1200);
// (A recipe fills the screen, so it comes in from the right; the recipe sorting sheet rises.)
const at=(id,i)=>"(()=>{const t=getComputedStyle(document.getElementById('"+id+"')).translate;return t==='none'?null:parseFloat(t.split(' ')["+i+"]||0)})()";
const rs=await p.evaluate(()=>{openRSort();const d=document.querySelector('dialog[open]').id;document.getElementById(d).close();return d});await p.waitForTimeout(600);
const g=glide(await track('openRSort()',at(rs,1)),100);
ok('a sheet slides up frame by frame on a busy phone (no pop)',fine(g),g);
// (No busy task here: with the motion drawn by the page itself, a pause of any kind holds it still for that long. Its last frames are quick:
// an ease-in slide is past 75% with a frame or two to go. Cut short, it went at 56%.)
const down=(await track("document.getElementById('"+rs+"').close()",at(rs,1),0)).filter(x=>typeof x==='number');
ok('a closing sheet slides all the way down before it goes (the dimming ending first no longer cuts it short)',Math.max(...down)>=70,down.map(Math.round).slice(0,14));
await p.waitForTimeout(300);const v=glide(await track('openRecipe(0)',at('vd',0)),100);ok('a recipe slides in from the right frame by frame on a busy phone (no pop)',fine(v),v);
const out=(await track("document.getElementById('vd').close()",at('vd',0),0)).filter(x=>typeof x==='number');ok('and all the way out as it closes',Math.max(...out)>=70,out.map(Math.round).slice(0,14));
ok('no page errors',!errs.length,errs);await b.close()})();
