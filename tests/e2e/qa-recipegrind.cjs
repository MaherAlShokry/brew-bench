// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// Save as my recipe from the Brew page keeps the grind you brewed at, and saving the recipe editor without touching the
// grind keeps it too. Recipes keep grind offsets up to 4 steps (sanRec), so the editor's slider must not cut them to 3.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
const w=ms=>p.waitForTimeout(ms);
// A V60 recipe on the Brew page, the ZP6 set well finer than the recipe (about 3.5 recipe steps).
const set=await p.evaluate(()=>{goTab('dial');S.brewer='v60';S.grinder='zp6';loadRecipe(RECIPES.findIndex(r=>r.b==='v60'&&r.kind!=='46'));render();
  const b0=baseX('zp6','v60');let s=Math.round(b0);while(stepsBetween('zp6',b0,s)<3.5&&s>GRINDERS.zp6.min)s--;S.setting=s;render();
  return{s,dial:dial('zp6',s),off:Math.round(stepsBetween('zp6',b0,s)*10)/10}});
ok('the Brew page is at a grind 3 to 4 steps finer',set.off>3&&set.off<=4,set);
await p.evaluate(()=>$('tosave').click());await w(900);
const ed=await p.evaluate(()=>$('re-gs').textContent);
ok('the editor shows the grind you brewed at ('+set.dial+')',ed.includes('ZP6 Special '+set.dial),ed);
await p.evaluate(()=>{$('re-name').value='Fine V60';$('re-save').click()});await w(600);
const sv=await p.evaluate(()=>{const r=CREC.find(x=>x.name==='Fine V60');return r&&{off:r.off,set:settingFor('zp6',r.b,r.off)}});
ok('the saved recipe grinds where you brewed',sv&&sv.set===set.s,{brewed:set,saved:sv});
// Opening that recipe's editor and saving it unchanged leaves the grind alone.
const again=await p.evaluate(async()=>{const r=CREC.find(x=>x.name==='Fine V60');r.off=3.6;save('bb-myrecipes',CREC);syncRecipes();
  openRecipeEditor(r);await new Promise(z=>setTimeout(z,600));$('re-save').click();await new Promise(z=>setTimeout(z,500));return CREC.find(x=>x.name==='Fine V60').off});
ok('saving the editor unchanged keeps a 3.6-step grind',again===3.6,again);
ok('no page errors',!errs.length,errs);await b.close()})();
