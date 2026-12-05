// A coffee's diary reads as one clean list: every row's date sits at the same right edge, every brew's rating at the
// same right edge under it, the moment's icon at the same left; nothing runs out of its row; no shadows on the rows.
// The writing box: the moments named in full in one sideways row, and the date, photo and Add on one line in the card.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const W of [360,412]){const c=await b.newContext({viewport:{width:W,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
  await p.evaluate(()=>{const b=BEANS.slice().sort((x,y)=>(y.diary||[]).length-(x.diary||[]).length)[0];showTab('beans');openBeanDiary(b.id)});await p.waitForTimeout(900);
  const s=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#bd-tl .tl-e')],R=x=>Math.round(x.getBoundingClientRect().right),L=x=>Math.round(x.getBoundingClientRect().left);
    const times=rows.map(r=>R(r.querySelector('time'))),rates=rows.map(r=>r.querySelector('.tl-rt')).filter(Boolean).map(R),icons=rows.map(r=>L(r.querySelector('.tl-ic')));
    const out=rows.filter(r=>{const q=r.getBoundingClientRect();return [...r.querySelectorAll('*')].some(e=>{const x=e.getBoundingClientRect();return x.width&&(x.right>q.right+1||x.left<q.left-1)})}).length;
    const sh=rows.filter(r=>{const a=getComputedStyle(r.querySelector('.tl-b')).boxShadow,i=getComputedStyle(r).boxShadow;return a!=='none'||i!=='none'}).length;
    const w=$('bd-write'),bar=w.querySelector('.dw-bar'),bt=[...bar.children].filter(x=>x.getClientRects().length).map(x=>Math.round(x.getBoundingClientRect().top+x.getBoundingClientRect().height/2));
    return{n:rows.length,times:new Set(times).size,rates:new Set(rates).size,nr:rates.length,icons:new Set(icons).size,out,sh,bar:Math.max(...bt)-Math.min(...bt),moms:[...w.querySelectorAll('.dw-moms button')].map(x=>x.textContent.trim())}});
  ok(W+'px: dates, ratings and icons each line up down the list',s.n>3&&s.nr>1&&s.times===1&&s.rates===1&&s.icons===1,s);
  ok(W+'px: nothing runs out of its row, no shadows',!s.out&&!s.sh,s);
  ok(W+'px: date, photo and Add on one line; the moments named in full',s.bar<=2&&s.moms.length===6&&s.moms.includes('Opened the bag')&&s.moms.includes('Last cup'),s);
  await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
