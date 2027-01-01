// QA: change your nickname in the profile editor and the Beans hero follows ("Alex's journal"), but the Coffee passport
// keeps the old name ("Sam · Since 2026") until some coffee or brew changes. profileChanged (profile.js:47) redraws the
// hero only; the passport view is cached by beansSig (beans.js:137), which doesn't include the profile.
// Not from #223 (beansSig is from a0d9d6f); found while checking pages built in the background for stale content.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [w,theme] of [[360,'light'],[412,'dark']]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:w===360?2:1,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(1500);
  const pass=async()=>{await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());showTab('beans');if(BVIEW!=='passport'){bvStep(BVIEW,'passport');BVIEW='passport'}renderBeanViews();scrollTo(0,0)});await p.waitForTimeout(1200);
    return p.evaluate(()=>({passport:$('bv-passport').innerText.replace(/\s+/g,' ').slice(0,40),hero:($('bg-hero')||{}).innerText?.replace(/\s+/g,' ').slice(0,60)}))};
  const tag=theme+' '+w+'px';const a=await pass();ok(tag+': (the passport starts with Sam)',/Sam/.test(a.passport),a);
  // Rename yourself in the profile editor.
  await p.evaluate(()=>openProfileEditor());await p.waitForTimeout(1200);await p.fill('#pf-nick','Alex');await p.evaluate(()=>$('pf-save').click());await p.waitForTimeout(1000);
  const z=await pass();
  ok(tag+': (the Beans hero follows the new name)',/Alex/.test(z.hero||''),z.hero);
  ok(tag+': the Coffee passport shows the new name',/Alex/.test(z.passport)&&!/Sam/.test(z.passport),z.passport);
  if(w===360){await p.evaluate(()=>{const e=$('bv-passport');e.scrollIntoView({block:'start'});scrollBy(0,-140)});await p.waitForTimeout(500);await p.screenshot({path:'qa-passport-name.png'})}
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
