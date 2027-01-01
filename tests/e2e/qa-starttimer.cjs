// Recipe page at 320 px: the "Start timer" pill in the bottom action bar is squeezed by the three round buttons; its
// label runs past the pill's right padding to the very edge (text right 165.5 px, pill right 164 px).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;const ok=(name,c,extra)=>{console.log((c?'ok   ':'FAIL ')+name+(extra?'  '+extra:''));if(!c)fails++};const open=async(season,theme,w)=>{const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2});await c.addInitScript(([s,t])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},[season,theme]);const p=await c.newPage();await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);return {c,p}};
for(const season of ['spring','summer','autumn','winter'])for(const theme of ['light','dark'])for(const w of [320,360,412]){const {c,p}=await open(season,theme,w);
await p.evaluate(()=>openRecipe(1));await p.waitForTimeout(1200);
const r=await p.evaluate(()=>{const b=document.querySelector('#vd .sheet-acts .main'),s=b&&b.querySelector('span');if(!s)return null;const br=b.getBoundingClientRect(),sr=s.getBoundingClientRect();return {gap:+(br.right-sr.right).toFixed(1),txt:s.textContent.trim()}});
ok(season+' '+theme+' '+w+'px: "Start timer" label keeps at least 8 px inside its pill',r&&r.gap>=8,r&&('right gap '+r.gap+' px'));
if(season==='winter'&&theme==='light'&&w===320)await p.locator('#vd .sheet-acts').screenshot({path:'starttimer.png'});await c.close()}
await b.close();process.exit(fails?1:0)})();
