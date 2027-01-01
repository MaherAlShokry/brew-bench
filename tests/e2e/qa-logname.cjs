// QA: Log a brew's Coffee field takes any length. Pasting a long text (300 characters here) saves it whole, and the Brew
// page's "Your last brew" card grows into a wall of 20 lines. Add a coffee stops a name at 60 characters (maxlength).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
await p.evaluate(()=>{showTab('beans');openLogForm(false)});await p.waitForTimeout(1300);
const long='Pasted by mistake '+'x'.repeat(282);await p.fill('#l-coffee',long);
const max=await p.evaluate(()=>$('l-coffee').maxLength);await p.click('#l-save');await p.waitForTimeout(1200);await closeAll();
const saved=await p.evaluate(()=>LOG[0].coffee.length);
await p.evaluate(()=>showTab('dial'));await p.waitForTimeout(1500);
const h=await p.evaluate(()=>{const e=$('lastbrew');e.scrollIntoView({block:'center'});const b=e.querySelector('.lb-tx b');return {card:Math.round(e.getBoundingClientRect().height),nameLines:b?Math.round(b.getBoundingClientRect().height/parseFloat(getComputedStyle(b).lineHeight)):null}});
await p.waitForTimeout(400);await p.screenshot({path:'qa-logname.png'});
ok('Log a brew: the Coffee field has a length limit like Add a coffee (60)',max>0&&max<=80,{maxLength:max});
ok('a pasted 300-character coffee isn\'t saved whole',saved<=80,{saved});
ok('the Brew page\'s last-brew card keeps the name to a few lines',h.nameLines!=null&&h.nameLines<=3,h);
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
