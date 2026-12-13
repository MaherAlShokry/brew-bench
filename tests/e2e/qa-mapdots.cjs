// QA: Explore > Origins map. Each origin is a dot: a 2-3 px visible circle inside an invisible hit circle (r=11 in
// the 900-wide map) that comes out 8.5 px across at 320 px and 10.9 px at 412 px, far under the 24x24 CSS px that
// WCAG 2.2 (2.5.8 target size) asks for, and the hit circles of neighbours overlap, so the spacing exception doesn't
// apply either. Tapping a dot opens that origin's card, but tapping exactly on a small origin's dot opens a neighbour:
// at 320-412 px 8-10 of 51 dots open another country (Rwanda opens Burundi or Uganda, Guatemala Honduras, El Salvador,
// Honduras and Costa Rica Nicaragua, Réunion Madagascar, the Dominican Republic Haiti or Puerto Rico). Zoomed to Africa or
// the Americas the targets are still 15-22 px and Rwanda, Guatemala, El Salvador, Honduras, Costa Rica stay unreachable.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){const shot=w===320;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.addStyleTag({content:'#toast{display:none!important}'});await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(800);
  await p.evaluate(()=>goTab('map'));await p.waitForSelector('#worldmap .dot',{state:'attached'});await p.waitForTimeout(1500);
  for(const z of ['all','africa','americas']){
    if(z!=='all'){await p.evaluate(z=>document.querySelector('#mapzoom [data-z="'+z+'"]').click(),z);await p.waitForTimeout(1200)}
    await p.evaluate(()=>document.getElementById('worldmap').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(400);
    // Every dot on screen: its hit area, and whether another dot's 24 px circle would overlap its own.
    const dots=await p.evaluate(()=>{const svg=document.getElementById('worldmap'),R=svg.getBoundingClientRect();return [...svg.querySelectorAll('.dot')].map(d=>{const h=d.querySelector('circle').getBoundingClientRect(),v=d.querySelector('circle.v').getBoundingClientRect();
      return {k:d.dataset.k,x:h.x+h.width/2,y:h.y+h.height/2,hit:+Math.min(h.width,h.height).toFixed(1),vis:+v.width.toFixed(1)}}).filter(d=>d.x>R.left+4&&d.x<Math.min(R.right,innerWidth)-4&&d.y>R.top+4&&d.y<Math.min(R.bottom,innerHeight)-4)});
    const small=dots.filter(d=>d.hit<24),crowded=dots.filter(d=>d.hit<24&&dots.some(e=>e!==d&&Math.hypot(e.x-d.x,e.y-d.y)<24));
    const name=w+'px, map '+z+':';
    if(z==='all')ok(name+' the map shows its origin dots',dots.length>=40,dots.length);
    ok(name+' every origin dot is a target of at least 24x24 px (or has 24 px to itself)',!crowded.length,{dots:dots.length,under24:small.length,crowdedUnder24:crowded.length,
      hit:[Math.min(...dots.map(d=>d.hit)),Math.max(...dots.map(d=>d.hit))],visible:[Math.min(...dots.map(d=>d.vis)),Math.max(...dots.map(d=>d.vis))]});
    // Tap the middle of each dot as a finger would: the card that opens should be that origin's.
    const wrong=[];for(const d of dots){
      // Picking a dot scrolls the phone down to its card (smooth); wait for that to end before scrolling back and measuring.
      await p.evaluate(()=>new Promise(r=>{let y=-1,n=0;const f=()=>{n=scrollY===y?n+1:0;y=scrollY;n>=5?r():requestAnimationFrame(f)};f()}));
      await p.evaluate(()=>{SEL=null;document.getElementById('worldmap').scrollIntoView({block:'center',behavior:'instant'})});await p.waitForTimeout(120);
      const at=await p.evaluate(k=>{const r=document.querySelector('#worldmap .dot[data-k="'+k+'"] circle.v').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}},d.k);
      await p.touchscreen.tap(at.x,at.y);await p.waitForTimeout(250);const got=await p.evaluate(()=>SEL);if(got!==d.k)wrong.push(d.k+'→'+got)}
    ok(name+' tapping the middle of an origin\'s dot opens that origin',!wrong.length,{tapped:dots.length,wrong});
    if(shot&&z==='all'){await p.evaluate(()=>{SEL=null;document.querySelectorAll('#worldmap .sel').forEach(e=>e.classList.remove('sel'))});await (await p.$('#worldmap')).screenshot({path:'mapdots.png'})}}
  ok(w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
