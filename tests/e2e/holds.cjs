// Four fixes: (1) going back from a page never zooms the app out (the page sliding off the edge made the browser fit
// a wider page, the whole app shrank for half a second and the scroll jumped); (2) Surprise me picks from every recipe
// for a brewer before repeating; (3) the finish card's flavours are the bag's own, matched to the wheel; (4) the timer
// holds at steps that need you (the valve, the kettle to a new temperature, a stir) and carries on when you tap Next.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));const errs=[];
const c=await b.newContext({...devices['Pixel 7']});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(1500);
// 1. Back from a page inside Settings: the viewport never changes size and the scroll stays put.
await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(700);await p.evaluate(()=>scrollTo(0,200));await p.waitForTimeout(300);
await p.evaluate(()=>document.querySelector('#settings [data-go="log"]').click());await p.waitForTimeout(900);
const z=await p.evaluate(()=>new Promise(r=>{const h=[],y=[];let t0;const f=()=>{h.push(innerHeight);y.push(Math.round(scrollY));if(performance.now()-t0<900)requestAnimationFrame(f);else r({h:[...new Set(h)],y:[...new Set(y)]})};
  // Sampled from the moment back has happened (before that the log is still showing, at its top).
  addEventListener('popstate',()=>{t0=performance.now();requestAnimationFrame(f)},{once:true});history.back()}));
ok('going back never zooms the app out',z.h.length===1,z);ok('…and the page stays where you were',z.y.length===1&&Math.abs(z.y[0]-200)<=2,z);
// 2. Surprise me with the Switch: the real Switch recipes, all of them before any repeats.
await p.evaluate(()=>{showTab('recipes')});await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('#rhome [data-q="surprise"]').click());await p.waitForTimeout(700);
await p.evaluate(()=>{const o=document.querySelector('#vd-in [data-reel="b"]');if(o)o.click()});await p.waitForTimeout(100);
await p.evaluate(()=>{const c=document.querySelector('#vd-in [data-mk="b"][data-v="sw"]');if(c)c.click();const l=document.querySelector('#vd-in [data-lock="b"]');if(l)l.click()});await p.waitForTimeout(200);
const sw=await p.evaluate(async()=>{const n=RECIPES.filter(r=>RFAM(r.b)==='sw'&&!ICED(r)).length,seen=[];for(let i=0;i<n;i++){seen.push($('vd-in').querySelector('.mk-ht b').textContent);$('mk-again').click();await new Promise(r=>setTimeout(r,60))}
  return{n,distinct:new Set(seen).size,lib:seen.every(t=>RECIPES.some(r=>rTitle(r)===t)),btn:$('mk-save').textContent}});
ok('Surprise me goes through every Switch recipe before repeating',sw.n>=4&&sw.distinct===sw.n&&sw.lib,sw);ok('…and its button brews that recipe',/Brew it/.test(sw.btn),sw.btn);
await p.evaluate(()=>$('vd').close());
// 3. The bag's notes, as written, each matched to a wheel note.
const bn=await p.evaluate(()=>['Plum jam, cranberry & dark chocolate','Mixed berries / cacao nibs','Peach and Honey'].map(x=>bagNotes(x).map(w=>w+'='+((noteLeaf(w)||{}).n||'none'))));
ok('bag notes split on , & / and, kept as written, matched to the wheel',JSON.stringify(bn)===JSON.stringify([['Plum jam=Plum','cranberry=Cranberry','dark chocolate=Dark chocolate'],['Mixed berries=Raspberry','cacao nibs=Cacao'],['Peach=Peach','Honey=Honey']]),bn);
// 4. The timer holds at the valve and the kettle, and carries on with Next.
const i=await p.evaluate(()=>RECIPES.findIndex(r=>r.name==='New Hybrid (2025)'));await p.evaluate(i=>openTimerNow(i),i);await p.waitForTimeout(400);
const hs=await p.evaluate(()=>TM.ev.filter(e=>e.h).map(e=>mmss(e.t)+' '+stepTxt(e.s)));
ok('only the valve and the kettle are holds, never a pour',JSON.stringify(hs)===JSON.stringify(['0:45 Open the valve.','2:10 Cool the kettle to about 70°C.','2:10 Close the valve.','2:52 Open the valve.']),hs);
// A waiting step shows a hand in place of a time; the others their time.
const tl=await p.evaluate(()=>[...document.querySelectorAll('#tm-list li')].map(l=>(l.dataset.h?'W ':'  ')+l.querySelector('b').textContent));
ok('waiting steps show no time in the list',tl.filter(x=>x[0]==='W').every(x=>!/\d/.test(x))&&tl.filter(x=>x[0]==='W').length===4&&tl.filter(x=>x[0]!=='W').every(x=>/\d:\d\d/.test(x)),tl);
await p.evaluate(()=>$('tm-go').click());await p.evaluate(()=>{TM.t0-=46000});await p.waitForTimeout(900);
const h1=await p.evaluate(()=>({el:Math.round(TM.el),run:TM.run,step:$('tm-step').textContent}));
ok('the clock stops at a hold and waits',h1.el===45&&!h1.run&&h1.step==='Your move',h1);
await p.evaluate(()=>$('tm-skip').click());await p.waitForTimeout(500);
const h2=await p.evaluate(()=>({el:TM.el,run:TM.run,now:$('tm-now').textContent}));
ok('Next carries on from there, into the pour',h2.run&&h2.el>=45&&h2.el<46.5&&/Pour to 120g/.test(h2.now),h2);
// The valve: a chip with the brew's details (closed until you've opened it), and the valve turning in the card at a hold.
const v=await p.evaluate(()=>{TM.held.clear();$('tm-skip').click;TM.hold=null;TM.el=0;TM.t0=performance.now();TM.run=true;TM.t0-=46000;tick();return{chip:$('tm-valve').textContent,flip:(document.querySelector('#tm-card .tm-vflip')||{}).className,pill:!!document.querySelector('.tm-center .tm-valve'),inCard:!!document.querySelector('#tm-card .tm-cardtop #tm-valve')}});
ok('the valve: in the step card it says closed, the card shows it turning open, no pill in the ring',v.chip==='Valve closed'&&v.inCard&&/tm-vflip open/.test(v.flip||'')&&!v.pill,v);
await p.evaluate(()=>$('timer').close());
// The + menu on Beans: the top bar stays where it is while the menu is open.
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(700);await p.evaluate(()=>scrollTo(0,150));await p.waitForTimeout(300);
const ab0=await p.evaluate(()=>Math.round($('appbar').getBoundingClientRect().top));await p.evaluate(()=>$('b-fab-add').click());await p.waitForTimeout(500);
const ab1=await p.evaluate(()=>({top:Math.round($('appbar').getBoundingClientRect().top),lock:document.documentElement.classList.contains('fab-lock')}));
ok('the + menu keeps the top bar in place',ab1.lock&&ab1.top===ab0,{ab0,ab1});await p.evaluate(()=>FAB_OPEN&&FAB_OPEN());
// 5. A stir or a swirl waits, in the timer and on the recipe page alike. The plunger, the heat off, a flip, a pour with a
// swirl, a step that gives its own length and the last step keep the clock.
const ho=await p.evaluate(()=>{const H=n=>{const r=RECIPES.find(x=>x.name===n),h=holdSteps(r.steps,r.temp);return h.steps.filter((s,i)=>h.holds.has(i))};
  const i=RECIPES.findIndex(x=>x.name==='The Ultimate V60');openRecipe(i);const page=[...document.querySelectorAll('#vd .steps.tl li.hold')].map(l=>l.textContent);
  return{v60:H('The Ultimate V60'),clever:H('Clever steep'),siphon:H('Siphon with a double stir'),orig:H('Original AeroPress'),onecup:H('A Better 1-Cup V60'),single:H('Single continuous pour'),page,
    bad:RECIPES.flatMap(r=>H(r.name)).filter(s=>!/^\s*0:00/.test(s)).filter(s=>!/valve|kettle|water at|stir|swirl|spin|agitate|crust/i.test(s)||/\b(?:plunger|flip|press)\b/i.test(s)||POURS.test(s.replace(/^\s*\d+:\d\d\s*/,'')))}});
ok('a stir and a swirl wait for Next',ho.v60.some(s=>/^1:45 Stir once each way/.test(s))&&ho.clever.length===2&&ho.siphon.some(s=>/^0:30 Stir again/.test(s)),ho);
ok('…only the valve, the kettle (or a new water temperature) and a stir or swirl ever wait',!ho.bad.length,ho.bad);
ok('…a pour with a swirl, "stir for 10 seconds" and the last step keep the clock',!ho.onecup.length&&!ho.orig.length&&!ho.single.length,ho);
ok('the recipe page marks the same steps, with no time on them',ho.page.length===1&&/Stir once each way/.test(ho.page[0])&&!/\d:\d\d/.test(ho.page[0]),ho.page);
// 6. Pours keep the clock and move on by themselves. Cooling the kettle waits once the pour before it has had its time
// (at the next step), and a pour into a steep gets time for its water (6 g a second), the steep its full length after.
const pk=await p.evaluate(()=>{const H=n=>{const r=RECIPES.find(x=>x.name===n),h=holdSteps(withTotals(r.steps),r.temp);return h.steps.map((s,i)=>(h.holds.has(i)?'W ':'  ')+s)};return{nh:H('New Hybrid (2025)'),sh:H('Standard hybrid'),v60:H('The Ultimate V60')}});
ok('the kettle waits after the pour has had its time, not at the same moment',pk.nh.includes('  1:30 Pour to 200g.')&&pk.nh.indexOf('W 2:10 Cool the kettle to about 70°C.')===pk.nh.indexOf('  1:30 Pour to 200g.')+1,pk.nh);
ok('…a pour into a steep is timed, long enough for 100g, and the steep keeps its 25 s',pk.nh.includes('  2:10 Pour to 300g with the 70°C water.')&&pk.nh.includes('  2:27 let it steep.')&&pk.nh.includes('W 2:52 Open the valve.')&&pk.sh.some(s=>/^  0:47 pour to 300g/.test(s)),{nh:pk.nh,sh:pk.sh});
ok('…a pour-over keeps the recipe\'s pace',pk.v60.some(s=>/^  0:45 pour to 300g/.test(s))&&pk.v60.some(s=>/^  1:15 pour more gently/.test(s))&&pk.v60.some(s=>/^W 1:45 Stir/.test(s)),pk.v60);
ok('no page errors',!errs.length,errs);await b.close()})();
