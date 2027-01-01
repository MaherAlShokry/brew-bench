// QA: #449 follow-up. Three controls axe-core 4.14 still flags for WCAG 2.5.3 (Label in Name) after 48e1d7e, which
// qa-labelname (axe 4.10.3's version of the rule) lets pass: the profile button shows "Good evening Sam" but is named
// "Your profile: Sam"; the flavour wheel's Spices petal shows "Spice" but is named "Spices"; an empty Top 5 slot shows
// "5th Crown a coffee" but is named "5th place: crown a coffee of 2026". Checked by words, as axe 4.14 does: the
// visible words must appear, in order and together, in the spoken name.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
const W=s=>' '+String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()+' ';
const chk=async(name,sel)=>{const loc=p.locator(sel).first();await loc.waitFor({state:'attached'});
  const spoken=(await p.locator(sel).first().evaluate(e=>e.getAttribute('aria-label')))??(await loc.textContent());
  const shown=await loc.evaluate(e=>e.innerText!=null&&e.innerText!==undefined&&!(e instanceof SVGElement)?e.innerText:e.textContent);
  ok(name+': the spoken name contains the visible words',W(spoken).includes(W(shown)),{shown:shown.replace(/\s+/g,' ').trim(),spoken})};
await chk('profile button in the top bar','#ab-me');
await p.evaluate(()=>goTab('wheel'));await p.waitForTimeout(600);await chk('flavour wheel, Spices petal','g[data-fz="spices"]');
await p.evaluate(()=>goTab('beans'));await p.evaluate(()=>document.querySelector('#bg-views [data-v="top3"]').click());await p.waitForTimeout(600);
await chk('Top 5, an empty 5th place','button[data-slot="4"]');
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
