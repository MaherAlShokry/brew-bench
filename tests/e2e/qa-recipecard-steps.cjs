// QA (#503): the recipe share card cuts each step to one line. bcBody draws a step with bcWrap(x,r.d,bx-tx-30,1)[0]
// (brewcard.js:519), so a longer step ends in "…" and the instruction is lost on the picture you send: Moka pot, done
// right reads "Fill the base with just-boiled…", "When the coffee turns pale an…". The header's line under the title is
// cut the same way (Turbo shot: "…Espresso and stovetop · Don…"). The log's brew card draws its pours with the same code.
// Output (screenshots) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const fs=require('fs');const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.CARD_OK);await p.waitForTimeout(800);
const r=await p.evaluate(async()=>{BCW=Promise.resolve(false);const P=CanvasRenderingContext2D.prototype,ft=P.fillText;let T=[];P.fillText=function(t){if(this.canvas===BC_CV)T.push(String(t));return ft.apply(this,arguments)};
  const out={all:RECIPES.length,cut:[],png:''};
  for(let i=0;i<RECIPES.length;i++){T=[];const bl=await recipeCard(i);const steps=RECIPES[i].steps||[];
    const cut=T.filter(t=>/…$/.test(t)&&steps.some(s=>s.replace(/^\d+:\d\d\s*/,'').toLowerCase().startsWith(t.replace(/…$/,'').toLowerCase().trim())));
    if(cut.length)out.cut.push([RECIPES[i].name,cut.length+' of '+steps.length,cut[0]]);
    if(RECIPES[i].name==='Moka pot, done right')out.png=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(bl)})}
  const head=[];for(const n of ['Turbo shot']){T=[];await recipeCard(RECIPES.findIndex(r=>r.name===n));head.push(...T.filter(t=>/·.*…$/.test(t)))}out.head=head;return out});
fs.writeFileSync('qa-recipecard-moka.jpg',Buffer.from(r.png.split(',')[1],'base64'));
ok('recipe cards: every step is shown in full (no step cut off with "…")',!r.cut.length,{recipes:r.cut.length+' of '+r.all,first:r.cut.slice(0,4)});
ok('Moka pot, done right: its five steps can be read on the card',!r.cut.some(x=>x[0]==='Moka pot, done right'),r.cut.find(x=>x[0]==='Moka pot, done right'));
ok('Turbo shot: the line under the title is not cut off',!r.head.length,r.head);
ok('no page errors',!errs.length,errs);await b.close()})();
