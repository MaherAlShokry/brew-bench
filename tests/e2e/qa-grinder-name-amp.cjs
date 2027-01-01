// QA: a grinder's own name loses its "&" and quotes (side effect of the #380 hardening in 5269204). plainName
// (app.js:387-388) deletes < > " & ` from a custom grinder's name and burr text instead of escaping them where they're shown,
// both when you add one and, at every start, for grinders already saved. "Fellow & Co Opus" is saved and shown as
// "Fellow  Co Opus" (two spaces, the & gone), and 'Comandante "Red Clix"' as "Comandante Red Clix". The page is already
// safe without it: the grinder lists now go through esc() (grinderOpts, app.js:791).
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// One grinder saved before the change.
await p.evaluate(()=>localStorage.setItem('bb-custom-grinders',JSON.stringify({cold1:{custom:true,name:'Comandante "Red Clix"',full:'Comandante "Red Clix"',type:'manual',burr:'39 mm',adjust:'Clicks counted from fully closed',fmt:'num',sub:1,first:0,body:0,clarity:0,min:0,max:40,v60:24,k:30,range:'V60 24'}})));
await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
const old=await p.evaluate(()=>GRINDERS.cold1&&GRINDERS.cold1.name);
ok('a grinder saved as \'Comandante "Red Clix"\' keeps its name',old==='Comandante "Red Clix"',old);
// Add one in Gear: Add your own grinder.
await p.evaluate(()=>{showTab('gear');const g=$('gcustom');g.open=true;g.dispatchEvent(new Event('toggle'))});await p.waitForTimeout(800);
await p.evaluate(()=>{const set=(id,v)=>{const i=$(id);i.value=v;i.dispatchEvent(new Event('input'));i.dispatchEvent(new Event('change'))};set('cg-name','Fellow & Co Opus');set('cg-min','0');set('cg-max','40');set('cg-v60','20');$('cg-save').click()});
await p.waitForTimeout(800);
const added=await p.evaluate(()=>{const g=Object.values(GRINDERS).find(g=>g.custom&&/Fellow/.test(g.name));return g&&g.name});
const shown=await p.evaluate(()=>{const t=document.getElementById('toast');return t.textContent});
await p.evaluate(()=>{showTab('dial')});await p.waitForTimeout(800);
const onDial=await p.evaluate(()=>[...document.querySelectorAll('#dial button')].map(b=>b.textContent.trim()).find(t=>/Fellow/.test(t)));
await p.evaluate(()=>{const b=[...document.querySelectorAll('#dial button')].find(b=>/Fellow/.test(b.textContent));if(b)b.scrollIntoView({block:'center'})});await p.waitForTimeout(400);await p.screenshot({path:'qa-grinder-name-amp.png'});
ok('a grinder added as "Fellow & Co Opus" is saved with that name',added==='Fellow & Co Opus',{saved:added,toast:shown,dial:onDial});
ok('no page errors',!errs.length,errs);
await b.close()})();
