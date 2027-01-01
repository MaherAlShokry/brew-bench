// An origin's page shows its stamp from its first frame (#381). The stamps are drawn one at a time while the phone is
// idle, so an origin opened soon after the app starts, or one from the map that isn't in your cabinet (never drawn
// ahead), showed a faint waiting ring on its plate and popped its stamp in a second later.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openOrigin==='function');
// Right after start: one from the cabinet and one from the map only, neither drawn yet.
const r=await p.evaluate(()=>{const mine=[...new Set(BEANS.map(b=>b.origin).filter(Boolean))].filter(k=>ALLO()[k]);const other=Object.keys(ALLO()).find(k=>!mine.includes(k));
  return [mine[0],other].filter(Boolean).map(k=>{STAMPS.delete(k);try{document.querySelectorAll('dialog[open]').forEach(d=>d.close())}catch(e){}showTab('explore');openOrigin(k);
    const im=document.querySelector('#vd img[data-stamp]');return {k,mine:mine.includes(k),waiting:!im||im.getAttribute('src')===STAMP_WAIT}})});
for(const x of r)ok('opening '+x.k+(x.mine?' (in the cabinet)':' (from the map)')+' right after start: its stamp is on the plate, not the waiting ring',!x.waiting,x);
await p.waitForTimeout(500);await p.screenshot({path:'ogstamp.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
