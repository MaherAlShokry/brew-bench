// QA: coffee page, "Your cups vs the bag". A note on the bag that the flavour wheel doesn't name word for word
// ("Mandarin orange": the wheel has Mandarin and Orange) is marked "Not yet" for ever, even when every brew tasted
// mandarin: cupsVsBag (src/beans.js:2236) gives it 'miss' because tnLeaf (src/beans.js:274) only finds exact names, so
// "1 of 2 on the bag" never reaches 2 and the card says to grind finer or hotter. (The card's picture already treats it
// as citrus: tnColor finds it by its words.)
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.evaluate(()=>{const bs=JSON.parse(localStorage.getItem('bb-beans'));bs.push({id:'qacvbx1',name:'Test Grove',roaster:'Test Roasters',origin:'colombia',process:'washed',variety:'caturra',rating:4,shelf:true,flavours:'Mandarin orange, peach',tried:'2026-12-01',roastDate:'2026-12-10',bag:250,ts:Date.now()-20*864e5});localStorage.setItem('bb-beans',JSON.stringify(bs));
  const L=JSON.parse(localStorage.getItem('bb-log'));for(let i=0;i<3;i++)L.push({id:'qacvbl'+i,ts:Date.now()-(i+1)*3600e3,date:new Date(Date.now()-(i+1)*3600e3).toISOString(),coffee:'Test Grove',rating:4,stars:4,fl:[['fruity.citrus-fruit.mandarin',3],['fruity.stone-fruit.peach',2]],snap:{b:'v60',dose:15,water:250,g:'zp6',c:57,t:93,ra:16.7,bean:{id:'qacvbx1'}}});localStorage.setItem('bb-log',JSON.stringify(L))});
await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>openBean('qacvbx1'));await p.waitForFunction(()=>document.querySelector('#vd .cv3'));await p.waitForTimeout(1000);
await p.evaluate(()=>{const d=document.getElementById('vd');d.scrollTop+=d.querySelector('.cv3').getBoundingClientRect().top-140});await p.waitForTimeout(500);
const r=await p.evaluate(()=>({head:document.querySelector('#vd .cv3-h b').textContent,cards:[...document.querySelectorAll('#vd .cv3~.bd-nc .oi-nt,#vd .cv3~.bd-nc>*')].map(e=>e.innerText.replace(/\n/g,' / '))}));
ok('cups vs bag: three brews tasting mandarin count "Mandarin orange" on the bag (2 of 2)',/^2 of 2/.test(r.head),r);
ok('cups vs bag: the "Mandarin orange" card isn\'t "Not yet"',r.cards.some(x=>/Mandarin orange/.test(x))&&!r.cards.some(x=>/Mandarin orange.*Not yet/.test(x)),r.cards);
await p.screenshot({path:'qa-cupsbag-unknown.png'});
ok('no page errors',!errs.length,errs);await b.close()})();
