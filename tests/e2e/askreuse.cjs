// A question sheet asked right after another reuses the same sheet; the first one's close event, which comes a moment
// after it closes, must not close the second as it opens (#379: "Restore this backup?" closed as it appeared, so
// restoring in the test app sometimes did nothing).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const P=process.env.PORT||8099;
for(const rm of ['reduce','no-preference']){
const c=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:rm});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:'+P+'/index.html');await p.waitForFunction(()=>typeof askConfirm==='function');await p.waitForTimeout(1000);
// The first question answered, the second asked at once (as Restore my backup, then the file, then Restore this backup?).
const r=await p.evaluate(async()=>{const a=askConfirm('One','OK',false,'First question');await new Promise(r=>setTimeout(r,400));$('ask-ok').click();await a;
  // Under reduced motion the first sheet is shut at once and its close event is still to come; otherwise it is mid-slide.
  if(!document.documentElement.matches('[data-motion]')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)await new Promise(r=>setTimeout(r,260));
  let said=null;askConfirm('Two','Restore',false,'Second question').then(v=>said=v);await new Promise(r=>setTimeout(r,500));
  const open=$('selsheet').open&&!$('selsheet').classList.contains('closing'),title=$('sel-title').textContent;
  if(open)$('ask-ok').click();await new Promise(r=>setTimeout(r,500));return {open,title,said}});
ok(rm+': the second question stays open after the first closes',r.open&&r.title==='Second question',r);
ok(rm+': and its answer counts',r.said===true,r);
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
