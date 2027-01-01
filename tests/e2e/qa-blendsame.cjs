// A blend of two regions of one country (Ethiopia Guji 60% + Ethiopia Sidama 40%, as a label scan or a backup keeps it):
// opening it in the editor and saving without changing anything must keep both parts and their shares. The editor
// folded the two Ethiopia rows into one and saved a single-origin Ethiopia, losing the blend, Sidama and the shares.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)fails++};
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));bs.push({id:'ethbl1234',name:'Two Ethiopias',roaster:'Archers',origin:'blend',
  blend:[{o:'ethiopia',r:'Guji',p:60},{o:'ethiopia',r:'Sidama',p:40}],process:'washed',tried:'2026-12-01',rating:4,shelf:true,bag:250,ts:Date.now(),diary:[]});localStorage.setItem('bb-beans',JSON.stringify(bs))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
const before=await p.evaluate(()=>{const b=beanById('ethbl1234');return b&&{origin:b.origin,blend:b.blend}});
ok('the blend loads with both parts',before&&before.origin==='blend'&&before.blend.length===2,before);
await p.evaluate(()=>{goTab('beans');openBeanEditor(beanById('ethbl1234'))});await p.waitForTimeout(700);
await p.click('#be-save');await p.waitForTimeout(700);
const after=await p.evaluate(()=>{const b=beanById('ethbl1234');return b&&{origin:b.origin,blend:b.blend}});
ok('saved unchanged, it is still a blend',after&&after.origin==='blend',after);
ok('both parts kept with their regions and shares',after&&JSON.stringify(after.blend)===JSON.stringify([{o:'ethiopia',r:'Guji',p:60},{o:'ethiopia',r:'Sidama',p:40}]),after);
ok('no page errors',!errs.length,errs);
await b.close();process.exit(fails?1:0)})();
