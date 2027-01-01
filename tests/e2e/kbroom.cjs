// Android's keyboard slides over the page (MainActivity tells it how high it will stand: bbKb(share, ms)) instead of cutting the page
// short: the sheet rises with it or its field scrolls clear, the page keeps its size, and all of it is undone when the keyboard goes.
// Two recordings from the owner (Jan 1): "when you open a section and it activates a keyboard, it just looks bad the way it transitions".
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const CASES=[['A question with a number','askSheet({title:"How often have you bought it?",input:{value:2,unit:"times"}})','#ask-v'],['Log a brew, the coffee','showTab("beans");openLogForm(false)','#l-coffee'],['Log a brew, anything else','openLogForm(false)','#ls-x'],
  ['Edit coffee, its name','openBeanEditor(BEANS[0])','#be-name'],['Your profile, where you brew','openProfileEditor()','#pf-city'],['Search','openSearch()','#gs-q'],['Words, its search','showTab("words")','#wsearch']];
const run=async([name,js,sel])=>{const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(700);
  await p.evaluate(j=>{(0,eval)(j)},js);await p.waitForTimeout(900);
  const st=()=>p.evaluate(s=>{const e=document.querySelector(s),q=e.getBoundingClientRect(),d=e.closest('dialog'),r=d&&d.getBoundingClientRect();return{top:Math.round(q.top),bottom:Math.round(q.bottom),free:Math.round(innerHeight*.6),H:innerHeight,dt:r?Math.round(r.top):0,dh:r?Math.round(r.height):0,room:document.querySelectorAll('.kb-room').length,tf:d?d.style.transform:''}},sel);
  await p.evaluate(s=>{const e=document.querySelector(s),x=e.closest('details');if(x)x.open=true;e.scrollIntoView({block:'end',behavior:'instant'});e.focus({preventScroll:true})},sel);await p.waitForTimeout(300);
  const a=await st();await p.evaluate(()=>bbKb(.4,285));await p.waitForTimeout(900);await p.waitForFunction(s=>document.querySelector(s).getBoundingClientRect().bottom<=innerHeight*.6,sel,{timeout:5000}).catch(()=>{});const u=await st();
  ok(name+': the field stands clear of the keyboard, the page as tall as before',u.top>=20&&u.bottom<=u.free&&u.H===a.H&&Math.abs(u.dh-a.dh)<=1,{a,u});
  await p.evaluate(()=>{document.activeElement.blur();bbKb(0,285)});await p.waitForTimeout(1100);const d=await st();
  ok(name+': the keyboard gone, the sheet is back in its place with no room left under it',d.dt===a.dt&&!d.room&&!d.tf,{a,d});
  ok(name+': no page errors',!errs.length,errs);await c.close()};
const J=[...CASES];await Promise.all([0,1,2].map(async()=>{while(J.length)await run(J.shift())}));await b.close()})();
