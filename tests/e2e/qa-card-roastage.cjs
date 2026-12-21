// QA: the brew card's "days off roast" pill (brewCard, brewcard.js:637) uses S.age, the dial's age, which beanSync
// clamps to 3–60 (app.js:983). So a coffee roasted 70 days ago shares as "60 days off roast", though the dial itself
// says "60+ days" (ageLbl, app.js:518) and the saved brew keeps the real 70 (brewcard.js:645).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.reload();await p.waitForFunction(()=>typeof brewCard==='function'&&window.BEANS_OK);
const r=await p.evaluate(async()=>{BCW=Promise.resolve(false);const P=CanvasRenderingContext2D.prototype,ft=P.fillText;let txt=[];
  P.fillText=function(t){if(this.canvas===BC_CV)txt.push(String(t));return ft.apply(this,arguments)};
  const pills=async(age,real)=>{S.age=age;S.ageReal=real;txt=[];await brewCard();const m=txt.join(' ').match(/(\S+) days off roast/);return m?m[1]+' days off roast':''};
  const o={old:await pills(60,70),young:await pills(20,0),fresh:await pills(3,2)};P.fillText=ft;S.age=60;S.ageReal=70;o.lbl=ageLbl();return o});
ok('a 20-day coffee: "20 days off roast"',r.young==='20 days off roast',r.young);
ok('a 70-day coffee: the card does not say "60 days off roast"',r.old&&r.old!=='60 days off roast',{card:r.old,dial:r.lbl});
ok('a 2-day coffee (the dial\'s floor is 3): the card says "2 days off roast"',r.fresh==='2 days off roast',r.fresh);
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
