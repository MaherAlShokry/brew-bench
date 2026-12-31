// QA (#502): Android's predictive back drag (bbBackStart / bbBackMove, app.js:7860-7863) moves the sheet or page by setting two custom
// properties on it every time the finger moves (`--bk-x`, `--bk-s`, read by `.bk-drag` at template.html:1166). Custom properties are
// inherited, so each move restyles every element inside the sheet (500-760 on a coffee or the profile; a page holds 1,000-2,800): ~10 ms a
// move here against 0.1 ms for the same move set as a plain transform. tried.md already notes this trap ("a custom property on a sliding
// page ... all 2,351 elements in it were restyled"). At 4x CPU the drag ran in 100-450 ms frames (rec: coffee-pbcancel, 9-12 long frames
// over 100 ms during one half-way drag): the sheet follows the finger in jerks. Expected: the drag costs about what a transform does
// (register the two properties with `inherits:false`, or set the transform directly).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
for(const [name,op] of [['coffee',"showTab('beans');openBean(BEANS[0].id)"],['profile',"showTab('beans');openMe()"]]){
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(600);await p.evaluate(op);await p.waitForTimeout(1500);
  const r=await p.evaluate(async()=>{const d=$('vd'),all=d.querySelectorAll('*'),deep=all[all.length-1];
    // Median time to restyle after one move: through the drag, and the same move as a plain transform.
    const T=f=>{const t=[];for(let i=1;i<=25;i++){f(i);const a=performance.now();getComputedStyle(deep).color;d.offsetHeight;t.push(performance.now()-a)}t.sort((a,b)=>a-b);return +t[12].toFixed(2)};
    bbBackStart('left');bbBackMove(.5);const inherited=getComputedStyle(deep).getPropertyValue('--bk-x').trim();
    const drag=T(i=>bbBackMove(i/50));bbBackCancel();await new Promise(r=>setTimeout(r,400));
    const plain=T(i=>{d.style.transform='translateX('+i+'px) scale(.98)'});d.style.transform='';return {elements:all.length,inherited,drag,plain}});
  ok(name+': the drag\'s position isn\'t handed down to every element in the sheet',!r.inherited,r);
  ok(name+': a drag move restyles no more than a transform would (under 3x + 1 ms)',r.drag<=r.plain*3+1,r)}
ok('no errors',!errs.length,errs);await b.close()})();
