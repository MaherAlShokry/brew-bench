// Best of the box with ties: coffees rated the same go earlier door first, all of those tied with the third are shown,
// the page says how ties are settled, and a button puts one above an equal (kept with the calendar).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'Box',roaster:'R',year:2026,n:24,g:50,ts:Date.now()}]));
  const mk=(d,r,n)=>({id:'adv'+d+'xxxx',name:n,roaster:'R',tried:'2026-12-0'+Math.min(9,d),bag:50,rating:r,cal:{id:'cal1',d},diary:[],ts:Date.now()+d});
  localStorage.setItem('bb-beans',JSON.stringify([mk(1,4,'One'),mk(2,5,'Two'),mk(3,4.5,'Three'),mk(4,4.5,'Four'),mk(5,4,'Five'),mk(6,3,'Six')]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(800);
// The order shown: the podium's first, second and third, then the honourable mentions; ^ marks one that can move up.
const list=()=>p.evaluate(()=>{const nm=id=>beanTitle(beanById(id)),up=id=>document.querySelector('#vd-in .ab-tie[data-advup="'+id+'"]')?'^':'';
  const pod=[1,2,3].map(r=>document.querySelector('#vd-in .ab-t5 .t5-c'+r+'[data-bean]')).filter(Boolean).map(e=>e.dataset.bean),hm=[...document.querySelectorAll('#vd-in .ab-hml [data-bean]')].map(e=>e.dataset.bean);
  return [...pod,...hm].map((id,i)=>(i+1)+':'+nm(id)+up(id))});
let l=await list();ok('ties shown, earlier door first',l.join()==='1:Two,2:Three,3:Four^,4:One,5:Five^,6:Six',l);
ok('the page says how ties are settled',await p.evaluate(()=>/earlier door comes first/.test($('vd-in').textContent)));
await p.tap('[data-advup="adv4xxxx"]');await p.waitForTimeout(700);l=await list();
ok('the button puts Four above Three',l.join()==='1:Two,2:Four,3:Three^,4:One,5:Five^,6:Six',l);
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(800);l=await list();
ok('kept with the calendar',l.join()==='1:Two,2:Four,3:Three^,4:One,5:Five^,6:Six',l);
// A tie at the cut-off: the coffee tied with the third leads the honourable mentions, and can be put above it.
await p.evaluate(()=>{beanById('adv3xxxx').rating=5;beanById('adv4xxxx').rating=4;saveBeans();openCal('cal1')});await p.waitForTimeout(700);l=await list();
ok('a tie at the third place: the other leads the honourable mentions',/^1:Two,2:Three\^,3:Four,4:One\^/.test(l.join()),l);
ok('no errors',!errs.length,errs);await b.close()})();
