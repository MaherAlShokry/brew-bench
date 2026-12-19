// After a cup, both taste answers count: sour or bitter moves the extraction (the grind, else the water's heat), weak or
// strong moves the ratio, and a cup that was both gets both in one line. (Before, a sour cup that was also weak said
// only "grind finer", and the strength answer was dropped.) With the drawdown answered, it sets the grind and the taste
// moves the water's heat. The drawdown's answers sit in one row, the picked one inside the strip's rounded ends.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:780},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1800);
const r=await p.evaluate(()=>{const T=(taste,body,o)=>tasteNext(Object.assign({taste,body,g:'zp6',v:56,t:93,ra:16,st:0,prev:null},o||{}));
  const a=T('sour','weak'),b2=T('bitter','strong'),c2=T('good','weak'),d=T('sour','ok'),e=T('good','ok'),f=T(null,'strong'),g=T('sour','weak',{dd:-30});
  const pick=x=>({ch:x.ch,ch2:x.ch2||'',set:x.set,temp:x.temp,ra:x.ra,act:x.act||'',why:x.why});return{a:pick(a),b:pick(b2),c:pick(c2),d:pick(d),e:pick(e),f:pick(f),g:pick(g)}});
ok('sour and weak: finer and less water, in one line',r.a.ch==='grind'&&r.a.ch2==='ratio'&&r.a.set<56&&r.a.ra===15&&/finer.* and use a little less water/i.test(r.a.act),r.a);
ok('bitter and strong: coarser and more water',r.b.set>56&&r.b.ra===17&&/coarser.*more water/i.test(r.b.act),r.b);
ok('balanced but weak: the ratio only',r.c.ch==='ratio'&&!r.c.ch2&&r.c.set===56&&r.c.ra===15,r.c);
ok('sour, just right: the grind only',r.d.ch==='grind'&&!r.d.ch2&&r.d.ra===16,r.d);
ok('balanced and just right: the same again',!r.e.ch&&/Balanced and just right: the same again/.test(r.e.why),r.e);
ok('strength alone: the ratio',r.f.ch==='ratio'&&r.f.ra===17,r.f);
ok('drawdown early, sour and weak: grind from the drawdown, hotter water, less water',r.g.set<56&&r.g.temp===95&&r.g.ra===15&&/drawdown finished 30 s early/.test(r.g.why),r.g);
// On the timer: both answered, both in the line.
await p.evaluate(()=>{openTimer(RECIPES.findIndex(r=>r.name==='Rao-style V60'))});await p.waitForTimeout(700);
await p.evaluate(()=>{TM.el=TM.total;done()});await p.waitForTimeout(500);
await p.evaluate(()=>{document.querySelector('[data-tt="sour"]').click();document.querySelector('[data-tb="weak"]').click()});await p.waitForTimeout(300);
const w=await p.evaluate(()=>document.querySelector('.tm-why').textContent);ok('the timer says both changes, one row each, and both reasons',/Grind.+finer.*Ratio1:17 → 1:16stronger.*Sour.*Weak/.test(w),w);
await p.evaluate(()=>document.querySelector('[data-dd="-30"]').click());await p.waitForTimeout(500);
const s=await p.evaluate(()=>{const g=document.querySelector('.tm-dseg'),gr=g.getBoundingClientRect(),bs=[...g.querySelectorAll('button')].map(x=>x.getBoundingClientRect()),pk=g.querySelector('[aria-pressed="true"]'),pr=pk.getBoundingClientRect();
  return{rows:new Set(bs.map(x=>Math.round(x.top))).size,cut:[...g.querySelectorAll('button')].some(x=>x.scrollWidth>x.clientWidth+1),indIn:pk.dataset.dd==='-30'&&pr.left>=gr.left&&pr.right<=gr.right}});
// The drawdown is a time ruler: five stops in one row, none cut, the picked one marked and within the ruler.
ok('drawdown answers in one row, none cut, the picked one marked on the ruler',s.rows===1&&!s.cut&&s.indIn,s);
ok('no errors',!errs.length,errs);await b.close()})();
