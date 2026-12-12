// After a brew: once the drawdown and both taste rows are answered they fold into one line of your answers (a tap opens
// them again); the suggestion is a small card, one row per change. In the Seasons look the finished card carries the
// season's scene and a share card's footer names the season. In Beans › Diary the + steps aside while the diary's Add
// bar sits where it floats.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons'}))});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(600);
await p.evaluate(()=>{openTimer(RECIPES.findIndex(r=>r.name==='Rao-style V60'))});await p.waitForTimeout(600);await p.evaluate(()=>{TM.el=TM.total;done()});await p.waitForTimeout(500);
ok('the head: the time in the closed ring, on time against the recipe, the brew at a glance',await p.evaluate(()=>$('tm-big').textContent===mmss(TM.el)&&$('tm-of').textContent==='Brew complete'&&/^(On time|.+ (early|over))Recipe \d+:\d\d$/.test(document.querySelector('.tm-onp').textContent)&&[...document.querySelectorAll('#timer .tm-meta .tm-mf small')].length>=3));
// The season's scene is the timer's horizon (full width along the foot of the stage), not a second scene on the card.
ok('Seasons: the timer carries the season’s scene as its horizon',await p.evaluate(()=>!!document.querySelector('#timer .tm-stage>.sfx .sfx-wide')&&!document.querySelector('#tm-card>.sfx')));
await p.evaluate(()=>{document.querySelector('[data-dd="-15"]').click();document.querySelector('[data-tt="sour"]').click()});await p.waitForTimeout(1200);
ok('not folded while a question is open',await p.evaluate(()=>!$('tm-next').classList.contains('tm-folded')));
await p.evaluate(()=>document.querySelector('[data-tb="weak"]').click());await p.waitForTimeout(1300);
let s=await p.evaluate(()=>({f:$('tm-next').classList.contains('tm-folded'),sum:[...document.querySelectorAll('.tm-sr')].map(x=>x.querySelector('.tm-st small').textContent+' '+x.querySelector('.tm-st b').textContent+' '+(x.classList.contains('ok')?'ok':'off')),q:!!document.querySelector('[data-tt]').offsetParent,
  rows:[...document.querySelectorAll('.tm-chg')].map(r=>r.querySelector('.tm-cl').textContent+' '+r.querySelector('b').textContent+' '+r.querySelector('em').textContent),yb:[...document.querySelectorAll('.tm-yb .tm-nbc small')].map(x=>x.textContent).join('|'),why:(document.querySelector('.tm-nxw')||{}).textContent}));
ok('answered: folded into your answers, one row each, the questions hidden',s.f&&!s.q&&s.sum.join('|')==='Drawdown 15 s early off|Taste Sour off|Strength Weak off',s);
ok('the suggestion: one row per change, reasons under them',s.rows.length===3&&/^Grind .+ → .+ finer$/.test(s.rows[0])&&/^Heat .+°C hotter$/.test(s.rows[1])&&/^Ratio 1:17 → 1:16 stronger$/.test(s.rows[2])&&/Drawdown 15 s early · Sour.* · Weak/.test(s.why),s);
await p.click('.tm-sum');await p.waitForTimeout(300);
ok('a tap on the line opens the questions again',await p.evaluate(()=>!$('tm-next').classList.contains('tm-folded')&&!!document.querySelector('[data-tt]').offsetParent&&!document.querySelector('.tm-sum')));
ok('Seasons: a share card’s footer names the season',await p.evaluate(()=>/ · (Winter|Spring|Summer|Autumn) \d{4}$/.test(bcSsn('Brewed with The Brew Bench'))));
await p.evaluate(()=>$('timer').close());await p.waitForTimeout(400);
await p.evaluate(()=>{showTab('beans');bvStep(BVIEW,'diary');BVIEW='diary';BDIRTY.add('diary');renderBeanViews()});await p.waitForTimeout(900);
const at=async y=>{await p.evaluate(y=>{const r=document.querySelector('#dy-write .dw-bar').getBoundingClientRect();scrollBy(0,r.top-y)},y);await p.waitForTimeout(500);
  return p.evaluate(()=>{const f=document.querySelector('#beans>.fab'),a=$('dy-dadd').getBoundingClientRect(),fr=f.getBoundingClientRect();return{shy:f.classList.contains('shy'),over:+getComputedStyle(f).opacity>.5&&!(fr.bottom<a.top||fr.top>a.bottom||fr.right<a.left||fr.left>a.right)}})};
const lo=await at(700),hi=await at(300);ok('the + steps aside over the diary’s Add, and comes back when it moves up',lo.shy&&!lo.over&&!hi.shy,{lo,hi});
ok('no errors',!errs.length,errs);await b.close()})();
