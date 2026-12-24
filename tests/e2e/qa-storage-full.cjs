// QA: storage full. With the app's storage full, logging a brew still says "Brew saved" (and unlocks a trophy), the form
// clears and the brew shows in the list, but nothing was written: after a restart it is gone. save() (app.js:22)
// returns false and the Save handler (app.js:5265) ignores it. The "storage is full" warning (saveFailed, app.js:24) is
// queued behind the "Brew saved / Share it" toast and is shown at most once a minute, so a second brew logged within the
// minute is lost with no warning at all.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(2500);
// Every toast the app shows from here on, in order.
await p.evaluate(()=>{window.__T=[];const t=document.getElementById('toast');new MutationObserver(()=>{const s=t.textContent.trim();if(s&&window.__T[window.__T.length-1]!==s)window.__T.push(s)}).observe(t,{subtree:true,childList:true,characterData:true})});
// Fill the storage to the brim with something that isn't the app's.
await p.evaluate(()=>{let s='x'.repeat(1<<20),n=0;while(s.length>4){try{localStorage.setItem('zfill'+n,s);n++}catch(e){s=s.slice(0,s.length>>1)}}});
const logBrew=async name=>{await p.evaluate(()=>{window.__T.length=0;showTab('beans');openLogForm()});await p.waitForSelector('#l-coffee',{state:'visible'});await p.fill('#l-coffee',name);await p.click('#l-save');await p.waitForTimeout(1200)};
await logBrew('Full one');await p.screenshot({path:'qa-storage-full.png'});await p.waitForTimeout(7000);const t1=await p.evaluate(()=>window.__T.slice());
await logBrew('Full two');await p.waitForTimeout(7000);const t2=await p.evaluate(()=>window.__T.slice());
const full=l=>l.some(s=>/storage/i.test(s)),said=l=>l.some(s=>/Brew saved/.test(s));
ok('storage full, first brew: the app doesn\'t say "Brew saved" for a brew it couldn\'t save',!said(t1),t1);
ok('storage full, second brew a few seconds later: it still says the brew didn\'t save',full(t2),t2);
await p.evaluate(()=>{for(const k of Object.keys(localStorage))if(k.startsWith('zfill'))localStorage.removeItem(k)});await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
const kept=await p.evaluate(()=>LOG.map(l=>l.coffee).filter(c=>/^Full/.test(c)));
ok('a brew the app said was saved is still there after a restart',!said(t1)||kept.includes('Full one'),{kept,saidSaved:said(t1)});
ok('no page errors',!errs.length,errs);await b.close()})();
