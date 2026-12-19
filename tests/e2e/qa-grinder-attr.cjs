// #393: a grinder's own name keeps "&" and quotes as typed, so every place that puts a name inside an attribute must escape
// it: a quote there would end the attribute and let the rest of the name add its own (an event handler, #380). A grinder
// named 'Q" data-xss="1' is chosen and used across the app (Brew, the timer, a recipe, Gear and its grinder sheets, the
// calibration table, Log a brew, the brew log, compare, share): no element may ever carry a data-xss attribute, and the
// name must show as typed.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
const NAME='Q" data-xss="1 & Co';
await p.evaluate(n=>{localStorage.setItem('bb-custom-grinders',JSON.stringify({cq1:{custom:true,name:n,full:n,type:'manual',burr:'38 mm "steel" & co',adjust:'Clicks "from" zero',fmt:'num',sub:1,first:0,min:0,max:40,v60:24,k:30,range:'V60 "24"',body:0,clarity:0,unit:'clicks'}}));
  const m=JSON.parse(localStorage.getItem('bb-mygrinders')||'[]');localStorage.setItem('bb-mygrinders',JSON.stringify(['cq1',...m.filter(g=>g!=='cq1')]))},NAME);
await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(1500);
const hits=[];const scan=async w=>{const h=await p.evaluate(()=>[...document.querySelectorAll('[data-xss]')].map(e=>e.tagName+'.'+String(e.className).slice(0,30)));if(h.length)hits.push([w,h])};
const steps=[['Brew',"showTab('dial');S.grinder='cq1';render()"],['timer',"openTimer(0)"],['recipe',"openDialogs(1).forEach(d=>d.close());openRecipe(0)"],
  ['Gear',"openDialogs(1).forEach(d=>d.close());showTab('gear')"],['grinder sheet',"openGearGrinder('cq1')"],['grinder picker',"openDialogs(1).forEach(d=>d.close());openGearPicker('grinder')"],
  ['calibration',"openDialogs(1).forEach(d=>d.close());showTab('gear');const x=document.querySelector('#gcal,details.cal');if(x){x.open=true;x.dispatchEvent(new Event('toggle'))};typeof renderCal==='function'&&renderCal()"],
  ['Log a brew',"goTab('log');openLogForm()"],['brew log',"openDialogs(1).forEach(d=>d.close());goTab('log')"],['compare',"openComparePick(0)"],['Which recipe',"openDialogs(1).forEach(d=>d.close());openBrewPick(0)"],
  ['coffee',"openDialogs(1).forEach(d=>d.close());openBean(BEANS[0].id)"],['a recipe for your coffee',"openDialogs(1).forEach(d=>d.close());openMakeRecipe(BEANS[0].id)"]];
for(const [n,js] of steps){try{await p.evaluate(js)}catch(e){errs.push(n+': '+e.message.slice(0,80))}await p.waitForTimeout(700);await scan(n);
  // open every closed disclosure on the way, so hidden lists get built too
  await p.evaluate(()=>document.querySelectorAll('details:not([open]),[aria-expanded=false]').forEach((d,i)=>{if(i<40){try{d.tagName==='DETAILS'?(d.open=true):d.click()}catch(e){}}}));await p.waitForTimeout(400);await scan(n+' (opened)')}
ok('a grinder name with quotes never adds an attribute anywhere it is shown',!hits.length,hits.slice(0,6));
const shown=await p.evaluate(()=>{showTab('dial');return document.body.innerText.includes('Q" data-xss="1 & Co')});
ok('the name shows as typed, quotes and & included',shown);
ok('no page errors',!errs.length,errs.slice(0,4));await b.close()})();
