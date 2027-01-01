// QA: screen readers (same kind as #341, other sliders). The Ratio calculator's sliders (Settings > Guide > Ratio
// calculator) have no aria-valuetext, so moving them announces "15.5" for the ratio (the screen says 1:15.5) and "18"
// for the coffee (18 g). The Brew page's "Days since roast" slider (#i-age) reads a bare "14" too.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce',deviceScaleFactor:2});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof goTab==='function');await p.waitForTimeout(1200);
await p.evaluate(()=>goTab('guide'));await p.waitForTimeout(1000);
await p.locator('#c-ratio').focus();await p.keyboard.press('ArrowRight');await p.waitForTimeout(200);
// What a screen reader says for the slider: its aria-valuetext, else its bare value. (Playwright's ariaSnapshot prints a
// native range input's raw value whatever its aria-valuetext says, so it can't show this.)
const snap=s=>p.evaluate(s=>{const e=document.querySelector(s);return '- slider: "'+(e.getAttribute('aria-valuetext')||e.value)+'"'},s);
let a=await snap('#c-ratio');ok('Ratio calculator, ratio slider: announces the ratio (1:…), not a bare number',/: "1:/.test(a),a);
a=await snap('#c-dose');ok('Ratio calculator, coffee slider: announces grams, not a bare number',/: "[\d.]+ ?g/.test(a),a);
await p.evaluate(()=>document.getElementById('c-ratio').scrollIntoView({block:'center'}));await p.screenshot({path:'qa-a11y-sliders.png'});
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(1000);
a=await snap('#i-age');ok('Brew page, days since roast: announces days, not a bare number',/: "\d+ days?/.test(a),a);
// #341: Create a recipe's grind slider says what the screen shows ("Brewer baseline", "1.5 steps finer").
await p.evaluate(()=>openRecipeEditor());await p.waitForTimeout(1200);await p.locator('#re-off').focus();await p.keyboard.press('ArrowLeft');await p.waitForTimeout(200);
a=await snap('#re-off');const shown=await p.evaluate(()=>$('re-offv').textContent);ok('Create a recipe, grind slider: announces what the screen shows ('+shown+')',a.includes('"'+shown+'"')&&/steps|baseline/.test(shown),a);
ok('no errors',!errs.length,errs);await b.close()})();
