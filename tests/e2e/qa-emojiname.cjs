// QA: emoji you type in a coffee's name come out half swapped. Every bit of HTML goes through emoIc (app.js), which turns
// the emoji the app uses as icons into its own small drawings: in "☕🍓🫐 Berry bomb 🌸" the cup and the blossom become
// flat drawings while the strawberry and blueberries stay colour emoji. Same for a nickname ("Sam ☕" on the Beans card).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
await p.evaluate(()=>{openBeanEditor()});await p.waitForTimeout(1200);await p.fill('#be-name','☕🍓🫐 Berry bomb 🌸');await p.click('#be-save');await p.waitForTimeout(1500);await closeAll();await reload();
const saved=await p.evaluate(()=>BEANS.some(b=>b.name==='☕🍓🫐 Berry bomb 🌸'));ok('the name is saved exactly as typed',saved);
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(1500);
const r=await p.evaluate(()=>{const e=[...document.querySelectorAll('#beans .bnc-n,#beans b,#beans h3,#beans h4')].find(x=>/Berry bomb/.test(x.textContent));if(!e)return null;const c=e.closest('button,article,li,.bnc')||e;c.id='qemo';return {text:e.textContent,drawn:e.querySelectorAll('svg').length}});
await p.waitForTimeout(600);if(r){await p.locator('#qemo').scrollIntoViewIfNeeded();await p.waitForTimeout(500);await p.locator('#qemo').screenshot({path:'qa-emojiname.png'})}
ok('on its Drinking now card the name shows the emoji as typed, none swapped for a drawing',r&&r.drawn===0&&r.text.includes('☕')&&r.text.includes('🌸'),r);
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
