// QA (audit #501, coffee page name card after c123b90): with text at 200%, words of a long coffee name are wider than the
// name's column and run on under the rating beside it (320 px: "Anaerobic" is drawn through the big "3½"; with a place,
// "Karimukui" runs into the laurel's column). The name is a 1.5-1.75rem word block in a minmax(0,1fr) grid column
// (src/template.html:18366 grid, :18373 `.bd-capt>b`) with nothing to break or shrink a word that doesn't fit.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360]){
const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});
await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-yicmoment','2026');localStorage.setItem('bb-tips','99')});
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));
  B.push({...B[0],id:'lng1x2345',name:'Finca El Paraíso Lychee Thermal Shock Double Anaerobic Geish',roaster:'Made-up Roasting Company of the Northern Hills',rating:3.5,diary:[]});localStorage.setItem('bb-beans',JSON.stringify(B))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
await p.addStyleTag({content:'html{font-size:200%!important}#toast{display:none!important}'});await p.waitForTimeout(800);
for(const id of ['lng1x2345','kar1x2345']){
  await p.evaluate(()=>{if($('vd').open)$('vd').close()});await p.waitForTimeout(400);await p.evaluate(id=>openBean(id),id);await p.waitForSelector('#vd[open] .bd-cap');await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>{const h=document.querySelector('#vd .bd-cap'),n=h.querySelector('.bd-capt>b'),hon=[...h.querySelectorAll('.hon')];const rg=document.createRange();rg.selectNodeContents(n);
    const lines=[...rg.getClientRects()],col=n.getBoundingClientRect();
    const hit=hon.filter(x=>{const q=x.getBoundingClientRect();return lines.some(l=>l.right>q.left+1&&l.left<q.right-1&&l.bottom>q.top+1&&l.top<q.bottom-1)}).map(x=>x.className);
    return{name:n.textContent,colRight:Math.round(col.right),textRight:Math.round(Math.max(...lines.map(l=>l.right))),under:hit}});
  ok(w+' px, 200% text, '+id+': the coffee name stays in its column and nothing of it runs under the rating or place',r.textRight<=r.colRight+1&&!r.under.length,r);
  if(w===320&&id==='lng1x2345'){const C=await p.evaluate(()=>{const q=document.querySelector('#vd .bd-cap').getBoundingClientRect();return{x:0,y:Math.max(0,q.top),width:innerWidth,height:Math.min(700,q.height)}});await p.screenshot({path:'qa-cardname200.png',clip:C})}}
ok(w+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
