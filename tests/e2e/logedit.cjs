// Editing a logged brew's settings line (dose, water, grind, temperature) carries through to its snapshot: the numbers
// row under the brew and its share card show the edit (they kept the brew as first logged), and the line's ratio follows.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(500);
await p.evaluate(()=>{$('tolog').click()});await p.waitForTimeout(700);
await p.evaluate(()=>{$('l-coffee').value='Test brew';STAR=3;$('l-save').click()});await p.waitForTimeout(700);
const show=()=>p.evaluate(()=>{const l=LOG[0],m=logModel(l);return{settings:l.settings,tiles:m.tiles.map(t=>t[1]).join('|'),grind:m.grind&&dial(m.grind.g,m.grind.c),glance:brewGlance(l).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim(),
  page:(document.querySelector('#log .logentry .gl')||{}).textContent||''}});
const a=await show();
await p.evaluate(()=>editBrew(LOG[0]));await p.waitForTimeout(400);
const g=await p.evaluate(()=>{const l=LOG[0],G=GRINDERS[l.snap.g],to=dial(l.snap.g,l.snap.c+6);
  $('l-settings').value=l.settings.replace(/(\d+(?:\.\d+)?)g : (\d+)g/,'18g : 300g').replace(G.name+' '+dial(l.snap.g,l.snap.c),G.name+' '+to).replace(/(\d+)°C/,'94°C');$('l-save').click();return to});
await p.waitForTimeout(700);const s=await show();
ok('card numbers follow the edit',s.tiles==='18 g|300 g|94°C|1:16.7'&&s.grind===g,{a,s});
ok('the numbers row under the brew follows it too',/18 g/.test(s.glance)&&/300 g/.test(s.glance)&&s.glance.includes(g)&&/94°C/.test(s.glance),s.glance);
ok('the line\'s ratio follows the new dose and water',/1:16\.7/.test(s.settings),s.settings);
ok('the card still draws',await p.evaluate(async()=>{const bl=await logCard(LOG[0]);return !!bl&&bl.size>1000}));
// Editing only the notes leaves the brew's numbers alone.
await p.evaluate(()=>{editBrew(LOG[0]);$('l-notes').value='Juicy';$('l-save').click()});await p.waitForTimeout(600);
const n=await show();ok('a notes-only edit changes no numbers',n.tiles===s.tiles&&n.grind===s.grind,n);
ok('no errors',!errs.length,errs);await b.close()})();
