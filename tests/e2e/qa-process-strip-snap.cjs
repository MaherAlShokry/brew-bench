// QA: Explore → Processes: a swipe along a family's row stops part-way between two cards, both cut off at the screen's
// sides, where every other row (Varieties, Origins, Recipes, Drinking now) settles on a card lined up with the title.
// The row snaps by proximity (template.html:8625 `:is(#variety,#process) .vrow{...scroll-snap-type:x proximity;...}`), and
// a process card is nearly the screen's width (~290 px of 347), so most swipes end too far from a snap point to snap.
// Checked with real touch swipes (12 moves) of three lengths, at 320 and 412 px.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));const errs=[];
for(const w of [320,412]){
  const c=await b.newContext({viewport:{width:w,height:760},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1500);
  const cdp=await c.newCDPSession(p);const T=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y}]});
  for(const [sel,pg] of [['#process .prow','process'],['#variety .vrow','variety']])for(const len of [120,180,240]){
    await p.evaluate(([sel,pg])=>{showTab('explore');showTab(pg);const e=document.querySelector(sel);e.scrollLeft=0;e.scrollIntoView({block:'center'})},[sel,pg]);await p.waitForTimeout(900);
    const at=await p.evaluate(s=>{const q=document.querySelector(s).getBoundingClientRect(),z=visualViewport.scale;return {x:Math.round((q.left+q.width*.75)*z),y:Math.round((q.top+Math.min(q.height/2,120))*z)}},sel);
    await T('touchStart',at.x,at.y);for(let i=1;i<=12;i++){await T('touchMove',at.x-i*len/12,at.y);await p.waitForTimeout(16)}await T('touchEnd');
    // Settled: the same scroll position for 1.2 s (a snap can start a moment after the finger lifts).
    await p.evaluate(s=>new Promise(r=>{const e=document.querySelector(s);let v=-1,n=0,t=0;const f=()=>{if(e.scrollLeft===v)n++;else{n=0;v=e.scrollLeft}if(n>=6||++t>40)r();else setTimeout(f,200)};setTimeout(f,400)}),sel);
    const r=await p.evaluate(s=>{const e=document.querySelector(s),er=e.getBoundingClientRect(),pl=parseFloat(getComputedStyle(e).scrollPaddingLeft)||0;
      const lefts=[...e.children].map(k=>Math.round(k.getBoundingClientRect().left-er.left));return {sl:Math.round(e.scrollLeft),pl,lefts:lefts.slice(0,5),aligned:lefts.some(x=>Math.abs(x-pl)<=2)}},sel);
    ok(w+'px '+pg+', a '+len+' px swipe: the row settles on a card lined up with the page',r.aligned,r);
    if(!r.aligned&&w===320)await p.screenshot({path:'process-strip-'+w+'.png'})}
  await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
