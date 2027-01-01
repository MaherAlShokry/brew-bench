// Back closes what you opened before it leaves the page (owner, Jan 1: "If I open a stack, if I swipe back, it closes the stack. It
// doesn't go back to a different page"): your stack and a friends' stack in the Brew log, a fanned-out group, a word, a timeline card,
// a family of processes. The phone's back (bbBack) and the browser's both. Only the next back leaves.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const CASES=[['Champions, a year','champs','#champs .cw-h[aria-expanded="false"]'],['Words, a word','words','#words .wcard[aria-expanded="false"],#words .wcard [aria-expanded="false"]'],
  ['Seed to cup, a branch','flow','#flow .fbr[aria-expanded="false"]'],['Processes, a family','process','#process .p2-all[aria-expanded="false"]'],['Brew log, your stack','log','#l-list [data-lstack]'],['Brew log, a friends’ stack','log','#l-friends [data-fstk]']];
const run=async([name,tab,sel],how)=>{const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});const p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{localStorage.setItem('bb-syncdb','http://localhost:1');localStorage.setItem('bb-group',JSON.stringify({code:'ABCD-EFGH'}));localStorage.setItem('bb-name','Sam');
    const lg=JSON.parse(localStorage.getItem('bb-log')),t=Date.now();lg.forEach(l=>{if(!l.by)l.by='Sam'});
    for(const [i,w] of ['Lina','Omar'].entries())lg.push({id:'fr'+i+'abc',by:w,coffee:'Guji Hambela',stars:4,taste:'good',settings:'15g : 250g',brewer:'v60',ts:t-(i+1)*36e5,date:new Date(t-(i+1)*36e5).toISOString().slice(0,10)});
    lg.sort((a,b)=>b.ts-a.ts);localStorage.setItem('bb-log',JSON.stringify(lg))});
  await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(700);
  const T=name+(how==='app'?', the phone’s back':', the browser’s back')+': ';
  await p.evaluate(()=>showTab('explore'));await p.waitForTimeout(500);await p.evaluate(t=>{NAV_FORCE='push';showTab(t)},tab);await p.waitForTimeout(700);
  if(tab==='log')await p.evaluate(f=>{if(f){logTab('fr');const v=document.querySelector('#l-friends [data-frv="br"]');if(v)v.click();document.querySelector('#l-friends [data-fg="coffee"]').click()}else{logTab('hi');LF.sort='az';saveLF();renderLogList()}},/fstk/.test(sel));
  await p.waitForTimeout(600);
  const key=await p.evaluate(s=>{const e=[...document.querySelectorAll(s)].find(x=>x.checkVisibility());if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});window.qy=scrollY;const k=e.dataset.lstack||e.dataset.fstk||'';window.qe=e;e.click();return k||'x'},sel);
  ok(T+'there is one to open',!!key);if(!key){await c.close();return}await p.waitForTimeout(800);
  // Open: your stack shows its brews in place of the list; everything else says so itself (aria-expanded).
  const st=()=>p.evaluate(k=>{const own=k!=='x'&&document.querySelector('#l-list [data-lstack]')!==null||!!document.querySelector('#l-list>.l-drl'),f=k!=='x'&&!own&&document.querySelector('#l-friends [data-fstk="'+CSS.escape(k)+'"]');
    return{sec:curSec().id,view:bvNow(),open:own?!!document.querySelector('#l-list>.l-drl'):f?f.getAttribute('aria-expanded')==='true':qe.isConnected&&qe.getAttribute('aria-expanded')==='true',y:Math.round(scrollY-qy)}},key);
  const back=async()=>{if(how==='app')await p.evaluate(()=>window.bbBack());else await p.goBack().catch(()=>0);await p.waitForTimeout(900)};
  const a=await st();ok(T+'it opens',a.open,a);await back();const d=await st();
  ok(T+'back closes it and the page stays, where you were',!d.open&&d.sec===a.sec&&d.view===a.view&&Math.abs(d.y)<420,{a,d});
  await back();const e=await st();ok(T+'the next back leaves the page',e.sec!==a.sec||e.view!==a.view,e);
  ok(T+'no page errors',!errs.length,errs);await c.close()};
const J=CASES.flatMap(x=>[[x,'app'],[x,'browser']]);await Promise.all([0,1,2].map(async()=>{while(J.length)await run(...J.shift())}));await b.close()})();
