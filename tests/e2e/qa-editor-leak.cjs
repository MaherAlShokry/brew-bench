// QA: memory. Each time the coffee editor opens, it adds a click listener to the sheet's inner box #vd-in (beans.js:2614,
// the photo menu's "tap outside closes it") and a scroll listener to the sheet #vd (beans.js:2529) that are never removed
// when the editor closes. Both keep that editor's whole page alive (about 1,900 elements each time), and every later
// tap anywhere in any sheet runs all the old click listeners. Open and close the editor 30 times: 30 of each are left.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(2500);
const cdp=await c.newCDPSession(p);
const lis=async sel=>{const {result}=await cdp.send('Runtime.evaluate',{expression:'document.querySelector("'+sel+'")'});return (await cdp.send('DOMDebugger.getEventListeners',{objectId:result.objectId})).listeners};
const count=async()=>({vdin:(await lis('#vd-in')).filter(l=>l.type==='click').length,vd:(await lis('#vd')).filter(l=>l.type==='scroll').length});
const nodes=async()=>{await cdp.send('HeapProfiler.collectGarbage');await p.waitForTimeout(300);await cdp.send('HeapProfiler.collectGarbage');return (await cdp.send('Performance.getMetrics')).metrics.find(m=>m.name==='Nodes').value};
await cdp.send('Performance.enable');
// (The test lets go of each element handle it gets, or the handles themselves would keep every closed editor alive.)
// The editor once (a coffee's Edit), so whatever it keeps for good is there before counting.
const edit=async()=>{await p.evaluate(()=>openBeanEdit(BEANS[0]));(await p.waitForSelector('#be-cancel',{state:'visible'})).dispose();await p.waitForTimeout(250);await p.click('#be-cancel');await p.waitForFunction(()=>!document.getElementById('vd').open);await p.waitForTimeout(150)};
await edit();const a=await count(),n0=await nodes();
for(let i=0;i<30;i++)await edit();
const z=await count(),n1=await nodes();
ok('coffee editor opened and closed 30 times: no click listeners left behind on the sheet',z.vdin-a.vdin<=1,{before:a,after:z});
ok('coffee editor opened and closed 30 times: no scroll listeners left behind on the sheet',z.vd-a.vd<=1,{before:a,after:z});
ok('coffee editor opened and closed 30 times: elements kept alive grow by under 3,000',n1-n0<3000,{grew:n1-n0});
await p.evaluate(()=>openBeanEdit(BEANS[0]));await p.waitForTimeout(800);await p.screenshot({path:'qa-editor-leak.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
