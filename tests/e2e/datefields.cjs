// (A date field laid invisibly over a heading, as the diary's date, isn't a field you see.)
// Every date field reads as one row (its date or "Choose a date" level with its calendar icon), wherever it sits: a
// rule for the text beside it once took the field too (it's a span) and stacked its date over its icon.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-beans',JSON.stringify([{id:'bean1',name:'X',roaster:'The Barn',tried:'2026-11-30',bag:50,shelf:true,diary:[],ts:Date.now()}]))});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
const scan=where=>p.evaluate(where=>[...document.querySelectorAll('.datew')].filter(w=>w.getClientRects().length&&w.offsetParent&&getComputedStyle(w).opacity!=='0').map(w=>{const t=w.querySelector('.dw-t'),i=w.querySelector('svg');if(!t||!i)return null;
  const a=t.getBoundingClientRect(),q=i.getBoundingClientRect(),W=w.getBoundingClientRect(),shown=getComputedStyle(i).display!=='none'&&q.width>0;
  // One row: the icon (where it shows; at its start or end) level with the date, the field one line tall.
  return (!shown||Math.abs((a.top+a.height/2)-(q.top+q.height/2))<4)&&W.height<60&&getComputedStyle(w).flexDirection==='row'?null:where+': '+(w.querySelector('input')||{}).id}).filter(Boolean),where);
const bad=[];
await p.evaluate(()=>{showTab('beans');openBean('bean1')});await p.waitForTimeout(800);bad.push(...await scan('coffee page'));
await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(300);
await p.evaluate(()=>openBeanEditor(null));await p.waitForTimeout(800);bad.push(...await scan('coffee editor'));
await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(300);
await p.evaluate(()=>{showTab('log');openLogForm(false)});await p.waitForTimeout(600);bad.push(...await scan('log form'));
await p.evaluate(()=>{showTab('beans');bvStep(BVIEW,'diary');BVIEW='diary';BDIRTY.add('diary');renderBeanViews()});await p.waitForTimeout(700);bad.push(...await scan('diary'));
ok('every date field is one row: the date level with its calendar icon',!bad.length,bad);
ok('no errors',!errs.length,errs);await b.close()})();
