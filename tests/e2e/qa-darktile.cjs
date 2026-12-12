// Settings > Appearance, dark theme, Seasons look: the chosen "Dark" tile is the same fixed cream in every season
// (rgba(243,228,204,.92)), while the chosen tab and the other chosen pills take the season's colour.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;const ok=(name,c,extra)=>{console.log((c?'ok   ':'FAIL ')+name+(extra?'  '+extra:''));if(!c)fails++};const open=async(season,theme,w)=>{const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2});await c.addInitScript(([s,t])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},[season,theme]);const p=await c.newPage();await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);return {c,p}};
const seen={};for(const season of ['spring','summer','autumn','winter'])for(const w of [320,360,412]){const {c,p}=await open(season,'dark',w);
await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const t=[...document.querySelectorAll('#settings-in .st-modes>button')].find(x=>x.getAttribute('aria-pressed')==='true');return t&&{txt:t.textContent.trim(),bg:getComputedStyle(t).backgroundColor}});
ok(season+' '+w+'px: chosen theme tile is "Dark"',r&&r.txt==='Dark',r&&r.txt);
if(w===360){seen[season]=r&&r.bg;if(season==='winter'){await p.evaluate(()=>document.querySelector('#settings-in .st-modes').scrollIntoView({block:'center'}));await p.waitForTimeout(400);await p.screenshot({path:'darktile.png'})}}
ok(season+' '+w+'px: chosen "Dark" tile is not the fixed house cream',r&&!/^rgba\(243, 228, 204/.test(r.bg),r&&r.bg);await c.close()}
ok('chosen "Dark" tile changes colour with the season',new Set(Object.values(seen)).size>=3,JSON.stringify(seen));
await b.close();process.exit(fails?1:0)})();
