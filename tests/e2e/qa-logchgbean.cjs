// QA: "Log this brew" on the Brew tab with Guji Hambela picked, then change the coffee in the log form (the pencil on
// the coffee card) to Karimukui AA and save. The form showed Karimukui AA, but the saved brew still belongs to Guji
// Hambela: its card in the log says "Archers · Ethiopia" (Guji's roastery and origin), it counts in Guji's stack and
// not Karimukui's, and its snapshot keeps Guji. The new entry keeps the Brew tab's snapshot as it was (LSNAP) while the
// coffee picked is only written to beanId, and logBean reads the snapshot first.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:1,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof loadRecipe==='function'&&window.BEANS_OK);await p.waitForTimeout(800);
const count=id=>p.evaluate(id=>LOG.filter(l=>{const b=logBean(l);return b&&b.id===id}).length,id);
const kar0=await count('kar1x2345'),guj0=await count('guj1x2345');
await p.evaluate(()=>{useBean(BEANS[0]);loadRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'));showTab('dial')});await p.waitForTimeout(600);
await p.evaluate(()=>$('tolog').click());await p.waitForTimeout(900);
ok('the log form opens on Guji Hambela',await p.evaluate(()=>$('l-coffee').value==='Guji Hambela'));
await p.click('#l-beanchg');await p.waitForSelector('#vd [data-usebean="kar1x2345"]',{state:'visible'});await p.click('#vd [data-usebean="kar1x2345"]');await p.waitForTimeout(900);
const form=await p.evaluate(()=>$('l-bean').innerText.replace(/\s+/g,' '));
ok('the form now shows Karimukui AA (Spirit Hub · Kenya)',/Karimukui AA/.test(form)&&/Kenya/.test(form),form);
await p.click('#l-stars [data-s="4"]');await p.click('#l-save');await p.waitForTimeout(800);
const e=await p.evaluate(()=>{const e=LOG[0],b=logBean(e);return {coffee:e.coffee,bean:b&&b.name,snapBean:e.snap&&e.snap.bean&&e.snap.bean.name}});
ok('the saved brew is Karimukui AA',e.coffee==='Karimukui AA',e);
ok('the saved brew belongs to Karimukui AA (its bag, its stack)',e.bean==='Karimukui AA',e);
ok('its snapshot names Karimukui AA, not Guji Hambela',e.snapBean==='Karimukui AA',e);
const kar1=await count('kar1x2345'),guj1=await count('guj1x2345');
ok('Karimukui’s brews go up by one, Guji’s stay the same',kar1===kar0+1&&guj1===guj0,{kar:[kar0,kar1],guj:[guj0,guj1]});
const card=await p.evaluate(()=>{const r=document.querySelector('#l-list .lg-e');return r?r.innerText.replace(/\s+/g,' '):''});
ok('its card in the log says Spirit Hub · Kenya, not Archers · Ethiopia',!/Archers|Ethiopia/.test(card)&&/Kenya/.test(card),card);
// Screenshot: the brew's card in the log.
const c2=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block',storageState:await c.storageState()});await c2.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p2=await c2.newPage();await p2.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p2.goto('http://localhost:8099/index.html');await p2.waitForFunction(()=>typeof renderLog==='function'&&window.BEANS_OK&&LOG.length);await p2.waitForTimeout(800);
await p2.evaluate(()=>{showTab('log')});await p2.waitForTimeout(1200);const row=p2.locator('#l-list .lg-e').first();await row.scrollIntoViewIfNeeded();await p2.waitForTimeout(400);await row.screenshot({path:'logchgbean.png'});await c2.close();
ok('no page errors',!errs.length,errs);await b.close()})();
