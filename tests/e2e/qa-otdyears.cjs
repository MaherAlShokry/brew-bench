// On this day (Diary view): the "N years ago" label must match the entry it shows. With a blank "Opened the bag" entry
// a year ago and a written note two years ago on the same date, the card shows the note but called it "a year ago".
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)fails++};
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.clock.setFixedTime(new Date('2026-12-10T12:00'));
await p.goto('http://localhost:8099/index.html');
await p.evaluate(()=>{const bean=(id,name,diary)=>({id,name,roaster:'Archers',origin:'ethiopia',process:'washed',tried:'2024-11-01',roastDate:'2024-10-20',rating:4,shelf:false,bag:250,ts:Date.parse('2024-11-01T12:00'),diary});
  localStorage.setItem('bb-beans',JSON.stringify([
    bean('otda1234','Guji Hambela',[{id:'e1abcd',k:'opened',d:'2025-12-10',t:''}]),
    bean('otdb1234','Karimukui AA',[{id:'e2abcd',k:'note',d:'2024-12-10',t:'Blackcurrant for days'}])]))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
await p.evaluate(()=>{showTab('beans');BVIEW='diary';renderBeanViews()});await p.waitForTimeout(900);
const s=await p.evaluate(()=>{const e=document.querySelector('#bv-diary .otd');return e?{k:e.querySelector('.otd-k').textContent,t:e.querySelector('.otd-tx').textContent}:null});
ok('on this day card shows',!!s,s);
ok('it shows the written note from 2024',!!s&&/Blackcurrant/.test(s.t),s);
ok('and calls it "2 years ago", the note’s own age',!!s&&s.k==='On this day · 2 years ago',s);
ok('no page errors',!errs.length,errs);
await b.close();process.exit(fails?1:0)})();
