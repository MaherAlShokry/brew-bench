// QA: text spacing (WCAG 1.4.12). With the standard text-spacing override (line height 1.5, letter spacing .12em,
// word spacing .16em), the Brew page's result band buttons cut their labels to "Log this b…" and "Save as re…", and the
// recipe page's credit line ("Tetsu Kasuya, 2016 World Brewers Cup champion · Hario V60") runs off both sides of the
// screen. Without the override all three fit.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openRecipe==='function');await p.waitForTimeout(1200);
await p.addStyleTag({content:'*:not(svg *){line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}'});
await p.evaluate(()=>goTab('dial'));await p.waitForTimeout(1000);
const cut=await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/^(Log this brew|Save as recipe)/.test(b.textContent.trim())&&b.getClientRects().length).map(b=>{const l=[...b.querySelectorAll('*')].concat(b).find(x=>x.childNodes.length&&[...x.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()));return [b.textContent.trim(),l.scrollWidth,l.clientWidth]}));
await p.screenshot({path:'qa-a11y-textspacing-brew.png'});
ok('Brew page: "Log this brew" and "Save as recipe" show in full',cut.length===2&&cut.every(x=>x[1]<=x[2]+1),cut);
await p.evaluate(()=>openRecipe(0));await p.waitForTimeout(1300);
const cr=await p.evaluate(()=>{const e=[...document.querySelectorAll('#vd *')].find(x=>[...x.childNodes].some(n=>n.nodeType===3&&/World Brewers Cup champion/.test(n.textContent)));const r=e.getBoundingClientRect();return {left:Math.round(r.left),right:Math.round(r.right),vw:innerWidth}});
await p.screenshot({path:'qa-a11y-textspacing-recipe.png',clip:{x:0,y:0,width:360,height:420}});
ok('Recipe page: the credit line stays on screen',cr.left>=0&&cr.right<=cr.vw,cr);
ok('no errors',!errs.length,errs);await b.close()})();
