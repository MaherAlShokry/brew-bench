// QA: deleting your own grinder and tapping Undo doesn't put things back as they were. With it as your only grinder,
// the delete puts a K-Ultra in its place (you must keep one), and Undo brings your grinder back but leaves the K-Ultra
// in Your grinders, and the Brew page stays on the K-Ultra instead of your grinder. It all survives a reload.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(10000);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);
const closeAll=()=>p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
const reload=async()=>{await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200)};
await p.evaluate(()=>{showTab('gear');gearTab('lib');$('gcustom').open=true});await p.waitForTimeout(1200);
await p.fill('#cg-name','Test Mill');await p.fill('#cg-v60','20');await p.fill('#cg-ref','30');await p.click('#cg-save');await p.waitForTimeout(1000);
const id=await p.evaluate(()=>Object.keys(CUSTOM_G).find(k=>CUSTOM_G[k].name==='Test Mill'));
// Make it your only grinder, as the Brew page's grinder.
await p.evaluate(id=>{for(const g of MYG.slice())if(g!==id)setMine(g,false)},id);await reload();
const before=await p.evaluate(()=>({mine:MYG.slice(),brew:S.grinder}));
await p.evaluate(id=>openGearGrinder(id),id);await p.waitForTimeout(1500);await p.evaluate(id=>document.querySelector('[data-gdel="'+id+'"]').click(),id);await p.waitForTimeout(600);
await p.evaluate(()=>[...document.querySelectorAll('#toast button')].find(x=>/Undo/.test(x.textContent)).click());await p.waitForTimeout(800);await reload();
const after=await p.evaluate(()=>({mine:MYG.slice(),brew:S.grinder}));
await p.evaluate(()=>{showTab('gear');gearTab('dials')});await p.waitForTimeout(1500);await p.screenshot({path:'qa-grinderundo.png'});
ok('delete, then Undo: Your grinders are as before (no extra K-Ultra)',JSON.stringify(after.mine)===JSON.stringify(before.mine),{before:before.mine,after:after.mine});
ok('delete, then Undo: the Brew page is back on your grinder',after.brew===before.brew,{before:before.brew,after:after.brew});
console.log(errs.length?'FAIL page errors: '+errs.join(' | '):'ok   no page errors');await b.close()})();
