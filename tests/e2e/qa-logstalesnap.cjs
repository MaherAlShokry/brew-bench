// QA: tap "Log this brew" on the Brew tab (Guji Hambela, New Hybrid on the Switch), close the sheet without saving, edit
// and update an older brew, then log a new brew by hand from the Log tab ("Log a brew", type "Shop espresso blend").
// The form is empty, but the saved brew carries the first brew's hidden snapshot: it belongs to Guji Hambela (its card,
// its stack, its bag), says New Hybrid at 20 g on the Switch, and teaches the next Guji brew. The snapshot (LSNAP) is
// only cleared by a new save; closing the form, endEdit and the recipe timer's "Log this brew" leave it in place.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
await p.evaluate(()=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='New Hybrid (2025)'));showTab('dial')});await p.waitForTimeout(600);
// Log this brew, then change your mind: close the sheet.
await p.evaluate(()=>$('tolog').click());await p.waitForTimeout(900);await p.click('#lsh-x');await p.waitForTimeout(700);
// Edit an older brew and update it.
await p.evaluate(()=>{NAV_FORCE='push';showTab('log');editBrew(LOG[3])});await p.waitForTimeout(900);await p.click('#l-save');await p.waitForTimeout(800);
// A new brew, by hand.
await p.click('#l-new');await p.waitForTimeout(900);
const f=await p.evaluate(()=>({coffee:$('l-coffee').value,settings:$('l-settings').value,bean:$('l-bean').innerText.replace(/\s+/g,' ')}));
ok('the new form is empty (no coffee, no settings)',!f.coffee&&!f.settings&&/Pick a coffee/.test(f.bean),f);
await p.fill('#l-coffee','Shop espresso blend');await p.click('#l-stars [data-s="3"]');await p.fill('#l-notes','From the café round the corner');await p.click('#l-save');await p.waitForTimeout(800);
const e=await p.evaluate(()=>{const e=LOG[0],b=logBean(e);return {coffee:e.coffee,bean:b&&b.name,snap:e.snap?{bean:e.snap.bean&&e.snap.bean.name,rec:e.snap.rec,b:e.snap.b,dose:e.snap.dose}:null}});
ok('the brew saved is the one typed (Shop espresso blend)',e.coffee==='Shop espresso blend',e);
ok('it isn’t tied to Guji Hambela',e.bean!=='Guji Hambela',e);
ok('it carries no Brew-tab snapshot (none was on screen)',!e.snap,e.snap);
ok('no page errors',!errs.length,errs);await b.close()})();
