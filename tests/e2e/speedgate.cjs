// Speed gate: every tab and page counts how many elements it restyles when shown, from the browser's own trace (a count,
// so the same on any machine). A page is kept styled while hidden, so showing it again restyles only what changed; a rule
// keyed on the shown page above its cards (main>section:not(.pgon) .card) restyled every element of it on each visit
// (Varieties: 10,234 elements, 116 ms; the old app's pages restyle under 150). First visits are counted too, after the
// pages were built and warmed in the background as a user would find them.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});const p=await c.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');
await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(16000);
const cdp=await c.newCDPSession(p);
// Elements restyled from the moment it's asked for until the frame after it is drawn.
const count=async js=>{const ev=[];const on=d=>ev.push(...d.value);cdp.on('Tracing.dataCollected',on);
  await cdp.send('Tracing.start',{categories:'devtools.timeline',transferMode:'ReportEvents'});
  await p.evaluate(js=>new Promise(d=>requestAnimationFrame(()=>{(0,eval)(js);requestAnimationFrame(()=>requestAnimationFrame(()=>d()))})),js);
  const done=new Promise(r=>cdp.once('Tracing.tracingComplete',r));await cdp.send('Tracing.end');await done;cdp.off('Tracing.dataCollected',on);
  let n=0;for(const e of ev)if(e.name==='UpdateLayoutTree'&&e.args&&e.args.elementCount)n+=e.args.elementCount;return n};
const PAGES=[['Recipes',"showTab('recipes')"],['Beans',"showTab('beans')"],['Settings',"showTab('settings')"],['Brew',"showTab('dial')"],['Explore',"showTab('explore')"],
  ['Varieties',"showTab('explore');showTab('variety')"],['Processes',"showTab('explore');showTab('process')"],['Map',"showTab('explore');showTab('map')"],
  ['Words',"showTab('explore');showTab('words')"],['Champs',"showTab('explore');showTab('champs')"],['History',"showTab('explore');showTab('history')"],
  ['Techniques',"showTab('explore');showTab('tech')"],['Gear',"showTab('settings');showTab('gear')"],['Brew log',"showTab('log')"]];
const first={},again={};
for(const [n,js] of PAGES){await p.evaluate("showTab('dial')");await p.waitForTimeout(500);first[n]=await count(js)}
await p.evaluate("showTab('dial')");await p.waitForTimeout(5000); // let pages held for quiet moments finish building
for(const [n,js] of PAGES){await p.evaluate("showTab('dial')");await p.waitForTimeout(500);again[n]=await count(js)}
console.log('elements restyled, first visit / again:');for(const [n] of PAGES)console.log('  '+n.padEnd(12)+String(first[n]).padStart(6)+String(again[n]).padStart(7));
// Limits sit above today's counts with room for ordinary growth, far below a page-wide restyle (thousands).
const bad=(o,lim)=>Object.entries(o).filter(([,v])=>v>lim);
ok('a first visit to any page restyles under 1,500 elements',!bad(first,1500).length,bad(first,1500));
ok('coming back to any page restyles under 700 elements',!bad(again,700).length,bad(again,700));
ok('no page errors',!errs.length,errs);await b.close()})();
