// A coffee you haven't brewed on a brewer yet starts from your best cup on that brewer (any coffee), and the Brew
// page says so; with no coffee picked, switching brewer does the same with a toast. A coffee you have brewed on it
// still starts from its own brews.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:392,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');
await p.evaluate(()=>{const now=Date.now();localStorage.setItem('bb-beans',JSON.stringify([{id:'bma1234',name:'Gesha Lot',origin:'panama',process:'washed',bag:250,shelf:true},{id:'bmb1234',name:'Kenya AA',origin:'kenya',process:'washed',bag:250,shelf:true}]));
  localStorage.setItem('bb-log',JSON.stringify([{id:'bm1',ts:now-864e5,coffee:'Kenya AA',stars:5,snap:{b:'sw',g:'zp6',c:52,t:95,ra:15,dose:15,water:225,bean:{id:'bmb1234'}}},
    {id:'bm2',ts:now-2*864e5,coffee:'Kenya AA',stars:3,snap:{b:'sw',g:'zp6',c:40,t:90,ra:16,dose:15,water:240,bean:{id:'bmb1234'}}},
    {id:'bm3',ts:now-3*864e5,coffee:'Gesha Lot',stars:4,snap:{b:'v60',g:'zp6',c:48,t:93,ra:16,dose:15,water:240,bean:{id:'bma1234'}}}]))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(500);
let s=await p.evaluate(()=>{S.brewer='sw';useBean(BEANS.find(x=>x.id==='bma1234'));return {set:S.setting,temp:S.temp,src:S.memFrom&&S.memFrom.src,line:startLine(S.memFrom)}});
ok('a coffee new to the Switch starts from your best Switch cup',s.src==='brewer'&&Math.abs(s.set-52)<1.5&&s.temp===95&&/best .*Switch/.test(s.line),s);
s=await p.evaluate(()=>{S.brewer='v60';useBean(BEANS.find(x=>x.id==='bma1234'));return {set:S.setting,src:S.memFrom&&S.memFrom.src}});
ok('…on a brewer it was brewed on, from its own brews',s.src!=='brewer'&&Math.abs(s.set-48)<1.5,s);
s=await p.evaluate(async()=>{S.bean=null;showTab('dial');const el=$('i-brewer');el.value='v60';el.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,50));el.value=[...el.options].find(o=>o.value==='sw')?'sw':el.value;el.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,300));return {set:S.setting,toast:$('toast').textContent}});
ok('no coffee picked: switching to the Switch starts from your best Switch cup, and says so',Math.abs(s.set-52)<1.5&&/best .*Switch/.test(s.toast),s);
ok('no errors',!errs.length,errs);await b.close()})();
