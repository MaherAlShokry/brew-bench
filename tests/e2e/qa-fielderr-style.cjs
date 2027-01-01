// QA: form errors beside their field have no style at all (side effect of the #361 fix in 5269204). fieldErr
// (app.js:30) puts a <p class="field-err"> right after the field, but no rule for .field-err exists in the stylesheet,
// so it is plain 16 px body text with no error colour, dropped inside whatever holds the field. In Create a recipe the
// Coffee box is a row (input, then "g"): "Add how much coffee it takes" lands between the number and its unit, squeezed
// to one word a line, and the row of Coffee, Water and Water temp tiles grows to nearly twice its height.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>{showTab('recipes');openRecipeEditor(null,true)});await p.waitForTimeout(1500);
const h0=await p.evaluate(()=>Math.round(document.getElementById('re-dose').closest('.re-tile').getBoundingClientRect().height));
await p.fill('#re-name','Test');await p.fill('#re-dose','');await p.click('#re-save');await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const m=document.getElementById('re-dose-err');if(!m)return null;const cs=getComputedStyle(m),lh=parseFloat(cs.lineHeight)||parseFloat(cs.fontSize)*1.2,
  th=id=>Math.round(document.getElementById(id).closest('.re-tile').getBoundingClientRect().height);
  return{text:m.textContent,lines:Math.round(m.getBoundingClientRect().height/lh),inRow:m.parentElement.classList.contains('re-num'),color:cs.color,ink:getComputedStyle(document.body).color,coffeeTile:th('re-dose'),waterTile:th('re-water'),styled:[...document.styleSheets].some(s=>{try{return [...s.cssRules].some(x=>x.selectorText&&x.selectorText.includes('field-err'))}catch(e){return false}})}});
await p.evaluate(()=>document.getElementById('re-dose').closest('.re-tile').scrollIntoView({block:'center'}));await p.waitForTimeout(400);
await p.screenshot({path:'qa-fielderr-style.png'});
ok('(the error is shown beside Coffee)',!!r,r);
ok('the error has a style of its own (a .field-err rule)',r&&r.styled,r);
ok('the error isn\'t put between the number and its unit "g"',r&&!r.inRow,r);
ok('the error reads on one or two lines, not a word a line',r&&r.lines<=2,r);
ok('the Coffee, Water and Water temp tiles keep about their height ('+h0+' px)',r&&r.coffeeTile<=h0*1.25,Object.assign({before:h0},r));
ok('no page errors',!errs.length,errs);
await b.close()})();
