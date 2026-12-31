// QA (#502): closing a full sheet with the in-app edge swipe (app.js:2775-2790). While you drag, the page underneath is dimmed by the
// sheet's ::backdrop. Let go past a third and the sheet glides off (230 ms), but the dim stays at full strength over the uncovered page
// until close() shuts the dialog at once (`_swiped`, app.js:2764: no `.closing`, so no bb-undim), and then the whole page brightens in one
// frame. × and Back fade the dim out with the slide (bb-undim). At 4x CPU the grey page sits there ~170 ms after the sheet has gone, then
// flashes bright (frames: coffee-swipe50 contact sheet). Expected: the dim fades out with the sheet, as on × / Back.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
const cdp=await c.newCDPSession(p);
for(const [name,op] of [['coffee',()=>openBean(BEANS[0].id)],['recipe',()=>openRecipe(0)],['profile',()=>openMe()]]){
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('beans')});await p.waitForTimeout(700);
  await p.evaluate(op);await p.waitForFunction(()=>$('vd').open&&!$('vd').classList.contains('dlg-mv')&&!$('vd').classList.contains('dlg-pre'),null,{timeout:5000}).catch(()=>{});await p.waitForTimeout(600);
  // Every frame: where the sheet is and how strong the dim behind it is.
  await p.evaluate(()=>{window.F=[];const d=$('vd');const t=()=>{const bd=getComputedStyle(d,'::backdrop'),a=+(bd.backgroundColor.match(/[\d.]+(?=\))/)||[1])[0]*+bd.opacity;
    F.push({open:d.open,x:Math.round(new DOMMatrix(getComputedStyle(d).transform).m41),dim:+a.toFixed(3)});if(F.length<200&&(d.open||F.length<3))requestAnimationFrame(t)};requestAnimationFrame(t)});
  // An edge swipe from the left, let go half way across.
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:8,y:420}]});
  for(let i=1;i<=12;i++){await p.waitForTimeout(40);await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:8+187*i/12,y:420}]})}
  await p.waitForTimeout(100);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await p.waitForFunction(()=>!$('vd').open,null,{timeout:3000}).catch(()=>{});await p.waitForTimeout(200);
  const F=await p.evaluate(()=>F),open=F.filter(f=>f.open),start=open[0]||{},end=open[open.length-1]||{};
  const off=open.filter(f=>f.x>=389);
  ok(name+': the swipe closed the sheet',F.length&&!F[F.length-1].open,F.slice(-2));
  ok(name+': the dim fades out with the sheet (last open frame dimmed under a third of its start)',end.dim<=start.dim/3,{start:start.dim,lastOpenFrame:end});
  ok(name+': no frame shows the sheet gone with the page still fully dimmed',!off.some(f=>f.dim>=start.dim*.9),{framesOffScreenFullyDimmed:off.filter(f=>f.dim>=start.dim*.9).length})}
ok('no errors',!errs.length,errs);await b.close()})();
