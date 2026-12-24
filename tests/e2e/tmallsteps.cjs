// #223: disclosures built at run time (the timer's All steps, the gear lists) are plain boxes built like a <details>:
// building or showing a <details> made the browser re-read the whole stylesheet (about half the timer's style and layout
// time). All steps opens and closes like before, by tap and by keyboard, says whether it's open, takes no room while
// closed, and the steps in it still move the clock; the gear lists are the same boxes and open by keyboard too.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>openTimer(2));await p.waitForTimeout(1200);
const st=()=>p.evaluate(()=>{const a=document.querySelector('#timer .tm-all'),s=a&&a.querySelector(':scope>summary'),box=a&&a.querySelector(':scope>.dxc');
  return {details:document.querySelectorAll('#timer details').length,open:!!a&&a.classList.contains('open'),aria:s&&s.getAttribute('aria-expanded'),
    role:s&&s.getAttribute('role'),tab:s&&s.tabIndex,h:box?Math.round(box.getBoundingClientRect().height):-1,list:!!document.getElementById('tm-list')}});
let s=await st();
ok('no <details> in the timer',s.details===0,s.details);
ok('All steps starts closed, takes no room, and says so',!s.open&&s.aria==='false'&&s.h===0,s);
ok('its header is a focusable button',s.role==='button'&&s.tab===0,s);
await p.evaluate(()=>{const x=document.querySelector('#timer .tm-all>summary');x.scrollIntoView({block:'center'});x.click()});await p.waitForTimeout(700);
s=await st();ok('a tap opens it to its full height',s.open&&s.aria==='true'&&s.h>100,s);
await p.evaluate(()=>{const li=document.querySelector('#tm-list li:nth-child(3)');li.click()});await p.waitForTimeout(300);
ok('a step in it still moves the clock',await p.evaluate(()=>TM.el>0),await p.evaluate(()=>TM.el));
await p.evaluate(()=>document.querySelector('#timer .tm-all>summary').click());await p.waitForTimeout(700);
s=await st();ok('a second tap closes it again',!s.open&&s.aria==='false'&&s.h===0,s);
await p.focus('#timer .tm-all>summary');await p.keyboard.press('Enter');await p.waitForTimeout(700);
s=await st();ok('Enter opens it from the keyboard',s.open&&s.aria==='true',s);
await p.keyboard.press(' ');await p.waitForTimeout(700);
s=await st();ok('Space closes it',!s.open&&s.aria==='false',s);
// The gear lists built at run time are the same plain boxes (Details under each dial, On every other grinder, Each brewer).
await p.evaluate(()=>{$('timer').close();goGear('dials')});await p.waitForTimeout(800);
const g1=await p.evaluate(()=>({det:document.querySelectorAll('#gear-grinders details,#gm-out details').length,dx:document.querySelectorAll('#gear-grinders .gspec.dx,#gm-out .gx-more.dx').length}));
await p.evaluate(()=>goGear('set'));await p.waitForTimeout(800);
const g2=await p.evaluate(()=>({det:document.querySelectorAll('#st-grind details').length,dx:document.querySelectorAll('#st-grind .gs-each.dx').length}));
ok('no <details> in the gear lists built at run time',!g1.det&&g1.dx>=2&&!g2.det&&g2.dx>=1,[g1,g2]);
await p.focus('#st-grind .gs-each>summary');await p.keyboard.press('Enter');await p.waitForTimeout(500);
ok('a gear list opens from the keyboard too',await p.evaluate(()=>{const d=document.querySelector('#st-grind .gs-each');return d.classList.contains('open')&&d.querySelector(':scope>summary').getAttribute('aria-expanded')==='true'}));
ok('no errors',!errs.length,errs);await b.close()})();
