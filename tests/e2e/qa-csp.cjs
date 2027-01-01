// QA: no Content-Security-Policy. The app builds most of its screens with innerHTML; one missed escape is enough to run
// script (see qa-hostile-backup.cjs). Neither index.html (no <meta http-equiv="Content-Security-Policy">) nor
// firebase.json's hosting headers set a policy. The built page has no inline on*="" handlers, so a policy that allows
// only the page's own scripts (by hash) would stop an injected onerror/onload from running.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__ran=0});
await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1000);
const r=await p.evaluate(async()=>{const meta=document.querySelector('meta[http-equiv="Content-Security-Policy" i]');let hdr=false;
  try{const f=await (await fetch('firebase.json')).json();hdr=JSON.stringify(f.hosting.headers||[]).includes('Content-Security-Policy')}catch(e){}
  // An injected handler, the way a missed escape would put one in.
  document.body.insertAdjacentHTML('beforeend','<img src=x onerror="window.__ran=1">');await new Promise(r=>setTimeout(r,500));
  return {meta:!!meta,header:hdr,injectedRan:window.__ran===1}});
ok('a Content-Security-Policy is set (meta in index.html or a hosting header)',r.meta||r.header,r);
ok('an injected onerror handler is blocked',!r.injectedRan,r);
ok('no page errors',!errs.length,errs);await b.close()})();
