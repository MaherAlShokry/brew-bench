// QA (side effect of #350, 1fb4d5f): the Brew log is redrawn once a minute after midnight so "Today" moves on
// (app.js:7717-7722, newDay → renderLogList()). The redraw starts the timeline again from its first batch, so someone
// reading far down the log (more brews loaded as they scrolled) is thrown ~2,000 px back up when the date changes.
// Expected: the headings move on and the list keeps your place. Uses seedbig (90+ brews).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [w,theme] of [[360,'light'],[412,'dark']]){
  const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block'});
  await c.addInitScript(t=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',t)},theme);
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  const t0=new Date();t0.setHours(23,50,0,0);await p.clock.install({time:t0});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));
  // One brew tonight, so the log starts with "Today".
  await p.evaluate(()=>{const L=JSON.parse(localStorage.getItem('bb-log'));L.unshift({id:'tonight1',ts:Date.now()-60000,date:new Date().toISOString(),coffee:'Late cup',settings:'15g : 240g',stars:4,notes:''});localStorage.setItem('bb-log',JSON.stringify(L))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.clock.runFor(3000);
  await p.evaluate(()=>showTab('log'));await p.clock.runFor(2000);
  for(let i=0;i<12;i++){await p.mouse.wheel(0,600);await p.clock.runFor(400)}
  const st=()=>p.evaluate(()=>{const ls=[...document.querySelectorAll('#l-track>li')];const top=ls.find(l=>l.getBoundingClientRect().bottom>120);window.__a=window.__a||top;const at=Math.round(window.__a.getBoundingClientRect().top);
    return {at,y:Math.round(scrollY),first:(l=>l&&l.classList.contains('lg-day')?l.textContent:(document.querySelector('#l-today h3')||{}).textContent)(document.querySelector('#l-track>li')),atTop:top?top.innerText.split('\n').slice(0,2).join(' / '):''}});
  const a=await st();const tag=theme+' '+w+'px';if(w===360)await p.screenshot({path:'qa-midnight-before.png'});
  await p.clock.runFor(11*60000);await p.clock.runFor(1500);
  const z=await st();if(w===360)await p.screenshot({path:'qa-midnight-after.png'});
  ok(tag+': (the log was scrolled far down, its first heading Today)',a.y>3000&&a.first==='Today',a);
  ok(tag+': after midnight the first heading has moved on from Today',z.first!=='Today',z.first);
  ok(tag+': after midnight the log keeps your place (scroll within 100 px)',Math.abs(z.y-a.y)<100,{before:a.y,after:z.y});
  ok(tag+': after midnight the same brew is still at the top of the screen',z.atTop===a.atTop,{before:a.atTop,after:z.atTop});
  // Not just the same brew: it doesn't move at all (a merged heading above used to pull everything up 44 px).
  ok(tag+': after midnight that brew stays where it was on screen (within 2 px)',Math.abs(z.at-a.at)<=2,{before:a.at,after:z.at});
  // The headings moved on in place match the brews under them: one per day group, in order, none repeated or missing.
  const hd=await p.evaluate(()=>{const ls=[...document.querySelectorAll('#l-track>li')],got=ls[0].classList.contains('lg-day')?[]:[document.querySelector('#l-today h3').textContent],want=[];let prev=null;for(const li of ls){if(li.classList.contains('lg-day'))got.push(li.textContent.trim());else if(li.dataset.i!=null){const g=logGroup(LOG[+li.dataset.i]);if(g!==prev)want.push(g);prev=g}}return{got,want}});
  ok(tag+': after midnight each day heading matches the brews under it',JSON.stringify(hd.got)===JSON.stringify(hd.want),hd);
  ok(tag+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
