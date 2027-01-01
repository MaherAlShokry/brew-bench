// Origins map, In season: "Harvest now" and "New crop" each stay on one line at 320, 360 and 412px (at 320 "Harvest
// now" broke onto two lines, Dec 22), and the label size is untouched from 353px up.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){const c=await b.newContext({viewport:{width:w,height:844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.evaluate(()=>showTab('map'));await p.waitForTimeout(1200);
  const r=await p.evaluate(()=>[...document.querySelectorAll('#mapseason .ms-seg button>span')].map(s=>{const cs=getComputedStyle(s);return {t:s.textContent,lines:Math.round(s.getBoundingClientRect().height/parseFloat(cs.lineHeight)),fs:parseFloat(cs.fontSize),cut:s.scrollWidth>s.clientWidth+1}}));
  ok(w+'px: the In season labels sit on one line, uncut',r.length===2&&r.every(x=>x.lines===1&&!x.cut),r);
  if(w>=353)ok(w+'px: the label size is as before',r.every(x=>Math.abs(x.fs-13.76)<.1),r.map(x=>x.fs));
  await c.close()}
ok('no page errors',errs.length===0,errs);await b.close()})();
