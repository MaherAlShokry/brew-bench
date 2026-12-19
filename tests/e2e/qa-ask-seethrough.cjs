// QA: on Android, question cards ("What's left in the bag?", Remove…?, any askSheet) are see-through: the card is the
// sheet colour at 84% (template.html:11151, `#sel-in:has(.ask2)`), meant to sit on a 22 px blur, but every Android phone
// gets `html.droid *{backdrop-filter:none!important}` (template.html:2922), so the page behind shows through the card
// sharp: buttons, labels and the slider read through the title and the number field. Light and dark, any width.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
for(const theme of ['light','dark'])for(const w of [320,412]){
const c=await b.newContext({viewport:{width:w,height:800},userAgent:UA,hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;localStorage.setItem('bb-theme',t)},theme);
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof askSheet==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>{void askSheet({title:'What’s left in the bag?',text:'Weigh the bag, or a good guess.',ok:'Save',input:{value:120,unit:'g',step:5,min:0,max:5000,label:'Grams left'}})});
await p.waitForFunction(()=>document.querySelector('#selsheet[open] .ask2'));await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const e=document.getElementById('sel-in'),cs=getComputedStyle(e);const m=/\/ ([\d.]+)\)|rgba\([^)]*, ([\d.]+)\)/.exec(cs.backgroundColor);const a=m?+(m[1]||m[2]):1;
  return {droid:document.documentElement.classList.contains('droid'),alpha:a,blur:cs.backdropFilter}});
ok(theme+' '+w+'px, Android: the question card is solid, or blurs what is behind it',r.alpha>=0.97||r.blur!=='none',r);
if(w===320)await p.screenshot({path:'qa-ask-seethrough-'+theme+'.png'});await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
