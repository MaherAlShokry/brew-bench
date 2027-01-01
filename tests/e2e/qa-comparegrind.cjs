// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// Compare two recipes: the summary's "a finer grind" / "a coarser grind" must agree with the Grind row of the table under
// it. Each recipe's offset is from its own brewer's baseline, so on two different brewers the offsets alone can't say.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
// Tetsu Kasuya 4:6 (V60) against Classic Chemex, as a user opens it from the recipe page.
const r=await p.evaluate(async()=>{const i=RECIPES.findIndex(x=>x.name==='Tetsu Kasuya 4:6'),j=RECIPES.findIndex(x=>x.name==='Classic Chemex');
  goTab('recipes');openCompare(i,j);await new Promise(z=>setTimeout(z,600));const d=$('vd');
  const row=[...d.querySelectorAll('.rc-tab tbody tr')].find(t=>/^Grind/.test(t.querySelector('th').textContent));
  const g=MYG[0],[ga,gb]=row?[...row.querySelectorAll('td')].map(t=>t.textContent):[];
  return{i,j,g,ga,gb,sa:sizeOf(g,parseDial(g,ga)),sb:sizeOf(g,parseDial(g,gb)),sum:[...d.querySelectorAll('.rc-sum li')].map(x=>x.textContent)}});
ok('both recipes found and the grind row shown',r.i>=0&&r.j>=0&&r.ga&&r.gb,r);
const says=r.sum.find(x=>/finer grind|coarser grind/.test(x))||'';
const truth=r.sb>r.sa+1?'coarser':r.sb<r.sa-1?'finer':'same';
ok('the table shows the Chemex coarser',truth==='coarser',r);
ok('the summary agrees with the table ('+r.ga+' vs '+r.gb+')',truth==='same'?!says:says.includes(truth),{says,table:r.ga+' -> '+r.gb});
ok('no page errors',!errs.length,errs);await b.close()})();
