// On a wide screen sheets open light: while one slides in, its sections past the first screen wait (vd-lite), and once it is
// in, everything is drawn and the fact tiles are fitted, as before. The brew settings reader is cached but answers
// exactly as before, and the diary dates read the same.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:900,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(1200);
const a=await p.evaluate(()=>{const d=$('vd');openBean(BEANS[0].id);const kids=[...d.querySelectorAll('.vd-body>*')];
  // Past the first four, a section is drawn at once if it starts on the first screen, and otherwise waits hidden
  // (content-visibility:auto drew each near one a frame later, moving the page under it: a repaint of the whole sheet).
  const cv=k=>getComputedStyle(k).contentVisibility,on=k=>k.getBoundingClientRect().top<innerHeight,rest=kids.slice(4).filter(k=>!k.matches('.bd-dock,.ro-h,.og-list'));
  return{lite:d.classList.contains('vd-lite'),first:cv(kids[0]),fourth:cv(kids[3]),later:rest.filter(k=>!on(k)).every(k=>cv(k)==='hidden'),heldOnScreen:rest.filter(k=>on(k)&&cv(k)!=='visible').length,n:kids.length}});
ok('a coffee slides in with only its first screen drawn: what starts below it waits, hidden, and nothing on it is held',a.lite&&a.first==='visible'&&a.fourth==='visible'&&a.later&&!a.heldOnScreen&&a.n>5,a);
// A page whose first sections are short has a fifth that starts on the first screen: it is drawn at once, the far ones wait.
const s5=await p.evaluate(()=>{const d=$('vd'),k=[...d.querySelectorAll('.vd-body>*')].filter(x=>!x.matches('.bd-dock'));k.slice(0,4).forEach(x=>{x.style.height='60px';x.style.overflow='hidden'});
  k.slice(4).forEach(x=>x.classList.add('vdh'));d._held=k.slice(4);vdTrim(d);const r={fifthTop:Math.round(k[4].getBoundingClientRect().top),fifth:k[4].classList.contains('vdh'),last:k[k.length-1].classList.contains('vdh')};
  k.forEach(x=>{x.style.height='';x.style.overflow='';x.classList.remove('vdh')});return r});
ok('a section that starts on the first screen is drawn at once; one far below still waits',s5.fifthTop<844&&!s5.fifth&&s5.last,s5);
await p.waitForTimeout(1000);
await p.waitForTimeout(1000);
const c=await p.evaluate(()=>{const d=$('vd');const kids=[...d.querySelectorAll('.vd-body>*')];const f=d.querySelector('.bfacts');
  const fitted=f?(!f.querySelector('b.nw')||f.style.getPropertyValue('--bfs')!==''):true;return{lite:d.classList.contains('vd-lite'),all:kids.every(k=>getComputedStyle(k).contentVisibility==='visible'),fitted}});
ok('once it is in, every section is drawn and the fact tiles are fitted',!c.lite&&c.all&&c.fitted,c);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
// A held section is left as it was: with an empty class on it, a section title came out grey and smaller than the one before it.
await p.evaluate(()=>openVariety('geisha'));await p.waitForTimeout(1500);const h3=await p.evaluate(()=>[...document.querySelectorAll('#vd .vd-body>h3')].map(h=>[h.textContent.trim().slice(0,20),getComputedStyle(h).color,getComputedStyle(h).fontSize,h.hasAttribute('class')]));
ok('the section titles of a page all look the same, held or not',h3.length>2&&h3.every(x=>x[1]===h3[0][1]&&x[2]===h3[0][2]),h3);
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
// Letting go at the end of the slide restyles only what was held: keyed on the sheet's own class over a bare
// :nth-child, it restyled every element of the sheet (~300 for a recipe page, which holds nothing).
await p.evaluate(()=>showTab('recipes'));await p.waitForTimeout(1000);
const all=await p.evaluate(()=>{openRecipe(0);return $('vd').querySelectorAll('*').length});await p.waitForTimeout(150);
await b.startTracing(p,{categories:['devtools.timeline']});await p.waitForTimeout(900);const tev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
const late=Math.max(0,...tev.filter(e=>e.name==='UpdateLayoutTree'&&e.args&&e.args.elementCount).map(e=>e.args.elementCount));
ok('a recipe page is not restyled whole as it finishes sliding in',late<all/3,{late,all});
await p.evaluate(()=>history.back());await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const lines=['Tetsu Kasuya 4:6, 20g : 320g, 92°C','Hoffmann 1 cup (V60), 15 g : 250 g, 1:16.7, 94 °C, Comandante C40 24 clicks','18g/300g Kalita Wave',''];
  const same=lines.every(t=>JSON.stringify(parseSettings(t))===JSON.stringify(parseSettings0(t)));
  const x=parseSettings(lines[0]);x.dose=999;const own=parseSettings(lines[0]).dose!==999;
  const before=parseSettings('My test brew 12g : 200g').rec;RECIPES.push(Object.assign({},RECIPES[0],{name:'My test brew',custom:true}));const after=parseSettings('My test brew 12g : 200g').rec;RECIPES.pop();
  let dates;try{dates=dfmt('2026-10-12')===new Date('2026-10-12').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})&&dfmt('nope')==='Invalid Date'}catch(e){dates='threw '+e.message}
  return{same,own,fresh:!before||before.name!=='My test brew',after:after&&after.name,dates}});
ok('the settings reader answers as before, each caller gets its own copy, and a new recipe is seen',r.same&&r.own&&r.fresh&&r.after==='My test brew',r);
ok('diary dates read the same (and a bad one still reads "Invalid Date")',r.dates===true,r.dates);
ok('no page errors',!errs.length,errs);await b.close()})();
