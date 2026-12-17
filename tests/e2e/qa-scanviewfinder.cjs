// QA: the Scan page's camera viewfinder (dark frame, corner marks, bag drawing, "Scan a bag", Photos/shutter/Type bar)
// has collapsed to zero width, and opening "Type the label" squeezes its text box and "Read this text" into a ~75 px
// column at the right edge (partly off-screen at 130% text); so the page shows a blank cream gap with the shutter bar floating in it. The late rule
// `#scan .sx-top{display:flex}` (meant for the scanned-coffee card's top row) also matches the viewfinder's
// `.panel.sx-top`, which turns it into a flex row and squeezes #scan-drop to 0 px. Every look, light and dark, every width.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [W,theme] of [[320,'light'],[360,'dark'],[412,'light']]){
const c=await b.newContext({viewport:{width:W,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');
await p.evaluate(()=>showTab('scan'));await p.waitForFunction(()=>document.getElementById('scan').classList.contains('pgon'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const d=document.getElementById('scan-drop'),t=document.querySelector('#scan-empty b');const a=d.getBoundingClientRect(),x=t.getBoundingClientRect();return {drop:Math.round(a.width),page:document.documentElement.clientWidth,textLeft:Math.round(x.left)}});
ok(theme+' '+W+' px, Scan: the camera viewfinder spans the page (at least 80% of its width)',r.drop>=r.page*.8,r);
ok(theme+' '+W+' px, Scan: "Scan a bag" sits on screen',r.textLeft>=0,r);
await p.screenshot({path:'qa-scan-viewfinder-'+theme+'-'+W+'.png'});
await p.evaluate(()=>{document.getElementById('scan-textbox').open=true});await p.waitForTimeout(500);
const t=await p.evaluate(()=>{const a=document.querySelector('#scan-textbox textarea,#scan-textbox input'),g=document.getElementById('scan-text-go');const q=a.getBoundingClientRect(),h=g.getBoundingClientRect();return {box:Math.round(q.width),goRight:Math.round(h.right),page:document.documentElement.clientWidth}});
ok(theme+' '+W+' px, Scan, Type the label: the text box spans the page (at least 70% of its width) and Read this text is on screen',t.box>=t.page*.7&&t.goRight<=t.page,t);
await p.screenshot({path:'qa-scan-typelabel-'+theme+'-'+W+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
