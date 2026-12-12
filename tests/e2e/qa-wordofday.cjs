// Explore's "Today in coffee" and the Coffee words page both show a "Word of the day": on the same day they must be the
// same word (Explore picks GLOSSARY[day % n] by UTC day, Coffee words picks GLOSSARY[(localDay*37) % n]).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1200);
await p.tap('nav [data-bn="explore"]');await p.waitForTimeout(1000);
const hub=await p.evaluate(()=>{const e=document.querySelector('#explore .xh-word b');return e&&e.textContent.trim()});
await p.evaluate(()=>showTab('words'));await p.waitForTimeout(1000);
const page=await p.evaluate(()=>{const e=document.querySelector('#wday .wd-w');return e&&!$('wday').hidden&&e.textContent.trim()});
ok('both pages show a word of the day',!!hub&&!!page,[hub,page]);
ok('it is the same word on Explore and on Coffee words',hub===page,[hub,page]);
ok('no errors',!errs.length,errs);await b.close()})();
