// Back from a coffee's stack in the Brew log (the gesture or the browser's back) returns to the stacks, scrolled to
// where you were, instead of leaving the log; back again leaves it as usual. Each stack shows its coffee's photo when
// any of its brews is linked to a coffee in the gallery, or its name matches one loosely.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:392,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(800);
// A coffee's brews typed a little differently from its name in the gallery, with no link to it: still its photo.
const loose=await p.evaluate(()=>{const b=BEANS.find(x=>x.img)||BEANS[0];const l={coffee:'  '+beanTitle(b).toUpperCase()+'!  ',ts:Date.now()};return logBean(l)===b});
ok('a brew finds its coffee by a loosely matching name',loose);
await p.evaluate(()=>{LF.sort='az';LF.coffee=[];saveLF();LOGL_STALE=true;BDIRTY.add('log');showTab('beans')});await p.waitForTimeout(700);
await p.tap('#bg-views [data-v="log"]');await p.waitForTimeout(1000);
// On a busy machine the stacks can take longer than a second to arrive: wait for them (up to 8 s) rather than guess.
await p.waitForFunction(()=>document.querySelectorAll('#l-list .l-stk:not(.parked) [data-lstack]').length>3,null,{timeout:8000}).catch(()=>{});
const st=()=>p.evaluate(()=>({bv:BVIEW,y:Math.round(scrollY),drill:LF.coffee.length,on:curSec().id,stacks:document.querySelectorAll('#l-list .l-stk:not(.parked) [data-lstack]').length,drl:document.querySelectorAll('#l-list .l-drl').length}));
const n=(await st()).stacks;ok('sorted by coffee, the log shows stacks',n>3,n);
await p.evaluate(()=>{const l=[...document.querySelectorAll('#l-list [data-lstack]')];l[Math.min(5,l.length-1)].scrollIntoView({block:'center'})});await p.waitForTimeout(400);
const before=await st();
await p.evaluate(()=>{document.querySelector('#l-list .lst').dataset.mark='1'});
await p.evaluate(()=>{const l=[...document.querySelectorAll('#l-list [data-lstack]')];l[Math.min(5,l.length-1)].click()});await p.waitForTimeout(800);
const inside=await st();ok('a stack opens its coffee\'s brews',inside.drill===1&&inside.stacks===0,inside);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
const back=await st();ok('back returns to the stacks, in the Brew log',back.bv==='log'&&back.drill===0&&back.stacks===n,back);
ok('…the same stacks shown again, not rebuilt, and the brews gone',await p.evaluate(()=>!!document.querySelector('#l-list .lst[data-mark]'))&&back.drl===0,back);
ok('…scrolled to where you were',Math.abs(back.y-before.y)<4,{before:before.y,after:back.y});
// A brew rated while a stack is open: back draws the stacks again (with the new rating).
await p.evaluate(()=>{const l=[...document.querySelectorAll('#l-list [data-lstack]')];l[0].click()});await p.waitForTimeout(700);
await p.evaluate(()=>{document.querySelector('#l-list .lst').dataset.mark='1';LOG[0].stars=1;save('bb-log',LOG);renderLogList()});await p.waitForTimeout(300);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
ok('after a change inside, back draws the stacks afresh',await p.evaluate(()=>!document.querySelector('#l-list .lst[data-mark]')&&document.querySelectorAll('#l-list .l-stk:not(.parked) [data-lstack]').length>0&&!document.querySelector('#l-list .l-drl')));
await p.evaluate(()=>history.back());await p.waitForTimeout(900);
ok('back again leaves the Brew log',(await st()).bv==='coffees',await st());
ok('no errors',!errs.length,errs);await b.close()})();
