// QA: share cards, hero sub-line. e3abe30 (#437 V4) breaks the sub-line only between its " · " parts (bcWrapSeg,
// brewcard.js:19), but bcBody joins the pills into it with the same separator (brewcard.js:418) and a Top 5 pill has a
// " · " of its own ('#2 · Silver of 2026', beanCardImg brewcard.js:795). So the rank pill is cut in two: a coffee's card
// for #2 Aroma Nativo Ají reads "Spirit Hub · Ají (Bourbon Ají) · Hydro honey · #2" / "Silver of 2026": the phrase
// break V4 was meant to stop ("Natural / (dry)"). Each drawn line of the sub is checked for a lone "#N" at its end.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.reload();await p.waitForFunction(()=>typeof beanCardImg==='function'&&window.BEANS_OK);
const r=await p.evaluate(async()=>{BCW=Promise.resolve(false);const P=CanvasRenderingContext2D.prototype,ft=P.fillText,out={};
  P.fillText=function(t){if(this.canvas===BC_CV&&/^600 30px/.test(this.font))(out.cur=out.cur||[]).push(String(t));return ft.apply(this,arguments)};
  const res=[];for(const b of BEANS){const rk=beanRank(b);if(!rk||rk>3)continue;out.cur=[];const bl=await beanCardImg(b);
    res.push({name:beanTitle(b),rank:rk,lines:out.cur,blob:bl?bl.size:0,url:bl?await new Promise(z=>{const f=new FileReader();f.onload=()=>z(f.result);f.readAsDataURL(bl)}):''})}
  P.fillText=ft;return res});
for(const x of r){ok(x.name+' (#'+x.rank+'): the rank pill stays on one line of the sub-line',x.lines.length&&!x.lines.some(l=>/(^|·\s+)#\d\s*$/.test(l)),x.lines);
  if(x.rank===2&&x.url)require('fs').writeFileSync('card-rankpill.jpg',Buffer.from(x.url.split(',')[1],'base64'))}
ok('three ranked coffees checked',r.length===3,r.map(x=>x.name));
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
