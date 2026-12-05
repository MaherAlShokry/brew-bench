// Brew it again in one tap from the Brew page's "Your last brew": the timer opens at that brew's settings, with the
// last taste's advice applied (grind, heat and now the ratio too), and says what changed.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage();p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{goTab('dial');loadRecipe(RECIPES.findIndex(r=>r.b==='v60'));render();$('tolog').click();$('l-coffee').value='Test';STAR=3;$('l-save').click()});await p.waitForTimeout(800);
await p.evaluate(()=>{const l=LOG[0],s=l.snap,id='agbean1234';s.bean={id,name:'Test'};save('bb-log',LOG);
  DIALNEXT[id]={g:s.g,set:s.c+3,temp:s.t+1,ra:+(s.ra+1).toFixed(1),taste:'sour',brewer:s.b,at:Date.now(),ts:Date.now()};goTab('log');goTab('dial')});await p.waitForTimeout(800);
ok('the last brew card has Brew it again',await p.evaluate(()=>!!$('lb-again')));
const r=await p.evaluate(async()=>{const l=LOG[0],a=againPlan(l);$('lb-again').click();await new Promise(r=>setTimeout(r,900));return{why:a.why,water:a.p.water,was:l.snap.water,open:$('timer').open}});
ok('the timer opens with the grind, heat and ratio the taste asked for',r.open&&/°C/.test(r.why)&&/1:/.test(r.why)&&r.water>r.was,r);
ok('no errors',!errs.length,errs);await b.close()})();
