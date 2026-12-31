// QA (#503): Brew page, Your setup: focus order doesn't follow the screen. The "Your gear" card (Brewer, Grinder) is drawn
// first, above Coffee and Recipe, by CSS order (template.html:17093-17095: [data-dsopen="gear"]{order:1}, coffee 3,
// recipe 4), but in the page it comes after them (template.html:12393-12395). With a keyboard or switch access, Tab goes
// Coffee, Recipe, then jumps back up to Your gear (WCAG 2.4.3). The steps below are reordered the same way.
// Output (screenshots) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(900);
// Start on the control just before Your setup and Tab through it.
await p.evaluate(()=>{const e=[...document.querySelectorAll('#dial button')].find(e=>/^All \d+ brews/.test(e.textContent.trim()));e.focus()});
const seq=[];for(let i=0;i<3;i++){await p.keyboard.press('Tab');seq.push(await p.evaluate(()=>{const a=document.activeElement,q=a.getBoundingClientRect();return{t:(a.querySelector('small')||a).textContent.trim(),y:Math.round(q.top+scrollY)}}))}
await p.evaluate(()=>{const g=document.querySelector('#dial [data-dsopen="gear"]');scrollBy(0,g.getBoundingClientRect().top-160)});await p.waitForTimeout(400);await p.screenshot({path:'qa-focus-dialorder.png'});
ok('Brew page: after "All brews", Tab goes to the card drawn next (Your gear), then Coffee, then Recipe',seq.map(x=>x.t).join(' > ')==='Your gear > Coffee > Recipe',seq);
ok('Brew page: focus never jumps back up the page in Your setup',seq.every((x,i)=>!i||x.y>=seq[i-1].y-4),seq);
ok('no page errors',!errs.length,errs);await b.close()})();
