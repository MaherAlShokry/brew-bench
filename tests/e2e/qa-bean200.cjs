// QA: coffee page, lower half, with the phone's large text (root font 200%, a 360 px phone, as qa-text200.cjs). With
// Albert Sans: "Your best brew"'s Ratio "1:16.7" runs out of its cell and past the strip's edge (#vd .bb3-c>b,
// template.html:18373, can't break and has no room); its grinder label breaks mid-word ("ZP6 Speci" / "al", overflow-wrap:
// anywhere, template.html:18372) and so does a flavour card ("Jasmin" / "e"); and the dock at the foot ("Brew it",
// "Hario V60 · your best brew") spills above and below its pill, which has a fixed height (template.html:5166/5432) —
// the origin page's dock was fixed for this in #401, the coffee page's wasn't.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__tipsTest=1e9;document.addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='html{font-size:32px!important}';document.head.appendChild(s)})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
// One coffee with one 5-bean brew that has a grind, heat and ratio to go back to.
await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));bs.push({id:'qab200x1',name:'Test Hill',roaster:'Test Roasters',origin:'kenya',process:'washed',variety:'sl28',rating:4,shelf:true,flavours:'peach, jasmine, honey',tried:'2026-12-01',roastDate:'2026-12-10',bag:250,ts:Date.now()-20*864e5});localStorage.setItem('bb-beans',JSON.stringify(bs));
  const L=JSON.parse(localStorage.getItem('bb-log'));L.push({id:'qab200l1',ts:Date.now()-3600e3,date:new Date(Date.now()-3600e3).toISOString(),coffee:'Test Hill',rating:5,stars:5,snap:{b:'v60',dose:15,water:250,g:'zp6',c:57,t:93,ra:16.7,rec:'The Ultimate V60',bean:{id:'qab200x1'}}});localStorage.setItem('bb-log',JSON.stringify(L))});
await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>openBean('qab200x1'));await p.waitForFunction(()=>document.querySelector('#vd .bb3'));await p.waitForTimeout(1200);
const centre=s=>p.evaluate(s=>{const d=document.getElementById('vd'),e=d.querySelector(s);d.scrollTop+=e.getBoundingClientRect().top-160},s).then(()=>p.waitForTimeout(500));
await centre('#vd .bb3');
// A word split over two lines: its letters' boxes sit on more than one line.
await p.evaluate(()=>{window.QSPLIT=root=>{const out=[];const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(!n.parentElement.checkVisibility())continue;const re=/\S+/g;let m;
  while((m=re.exec(n.textContent))){const r=document.createRange();r.setStart(n,m.index);r.setEnd(n,m.index+m[0].length);const tops=new Set([...r.getClientRects()].filter(q=>q.width>0).map(q=>Math.round(q.top/4)));if(tops.size>1)out.push(m[0])}}return out}});
const cells=await p.evaluate(()=>[...document.querySelectorAll('#vd .bb3-c')].map(c=>{const v=c.querySelector(':scope>b'),q=v.getBoundingClientRect(),k=c.getBoundingClientRect();return [v.textContent,Math.round(q.left+v.scrollWidth),Math.round(k.right)]}));
ok('200% text, Your best brew: each number (grind, heat, ratio) fits inside its cell',cells.length===3&&cells.every(x=>x[1]<=x[2]+1),cells);
const split=await p.evaluate(()=>QSPLIT(document.querySelector('#vd .bb3-g')));
ok('200% text, Your best brew: no label is broken mid-word ("ZP6 Speci" / "al")',!split.length,split);
await p.screenshot({path:'qa-bean200-best.png'});
await centre('#vd .bd-nc');
const sn=await p.evaluate(()=>QSPLIT(document.querySelector('#vd .bd-nc')));
ok('200% text, tasting notes: no flavour name is broken mid-word ("Jasmin" / "e")',!sn.length,sn);
await p.screenshot({path:'qa-bean200-notes.png'});
const dk=await p.evaluate(()=>{const bt=document.querySelector('#vd .bd-dock .bd-dk-b'),k=bt.getBoundingClientRect();return [...bt.querySelectorAll('.dk-tx b,.dk-tx small')].map(e=>{const q=e.getBoundingClientRect();return [e.textContent,Math.round(q.top),Math.round(q.bottom),Math.round(k.top),Math.round(k.bottom)]})});
ok('200% text, coffee page dock: "Brew it" and its line stay inside the pill',dk.length===2&&dk.every(x=>x[1]>=x[3]-1&&x[2]<=x[4]+1),dk);
ok('no page errors',!errs.length,errs);await b.close()})();
