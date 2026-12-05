// Best of the box with ties: coffees rated the same go earlier door first, all of those tied with the third are shown,
// the page says how ties are settled, and an arrow puts one above an equal (kept with the calendar).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-x')){localStorage.setItem('bb-x','1');
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'Box',roaster:'R',year:2026,n:24,g:50,ts:Date.now()}]));
  const mk=(d,r,n)=>({id:'adv'+d+'xxxx',name:n,roaster:'R',tried:'2026-12-0'+Math.min(9,d),bag:50,rating:r,cal:{id:'cal1',d},diary:[],ts:Date.now()+d});
  localStorage.setItem('bb-beans',JSON.stringify([mk(1,4,'One'),mk(2,5,'Two'),mk(3,4.5,'Three'),mk(4,4.5,'Four'),mk(5,4,'Five'),mk(6,3,'Six')]))}});
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(800);
const list=()=>p.evaluate(()=>[...document.querySelectorAll('#vd-in .adv-bx')].map(x=>x.querySelector('.adv-pl').textContent+':'+x.textContent.match(/One|Two|Three|Four|Five|Six/)[0]+(x.querySelector('.adv-up')?'^':'')));
let l=await list();ok('ties shown, earlier door first',l.join()==='1:Two,2:Three,3:Four^',l);
ok('the page says how ties are settled',await p.evaluate(()=>/earlier door comes first/.test($('vd-in').textContent)));
await p.tap('[data-advup="adv4xxxx"]');await p.waitForTimeout(700);l=await list();
ok('the arrow puts Four above Three',l.join()==='1:Two,2:Four,3:Three^',l);
await p.reload();await p.waitForTimeout(1500);await p.evaluate(()=>{showTab('beans');openCal('cal1')});await p.waitForTimeout(800);l=await list();
ok('kept with the calendar',l.join()==='1:Two,2:Four,3:Three^',l);
// A tie at the cut-off: two at 4 after the top three are both shown.
await p.evaluate(()=>{beanById('adv3xxxx').rating=5;beanById('adv4xxxx').rating=4;saveBeans();openCal('cal1')});await p.waitForTimeout(700);l=await list();
ok('a tie at the third place shows every tied coffee',l.length===5,l);
ok('no errors',!errs.length,errs);await b.close()})();
