// QA: five small labels sit just under 4.5:1 in the Seasons look (measured as drawn, 360 px):
//  - roastery page, the rank medal's "of 6 roasteries" (muted on the page): spring light about 4.0;
//  - recipe page, the "Heat" label under the numbers (muted on the tile): spring light about 4.0 (Coffee, Water, Ratio
//    and Time are 4.2-4.3 there too);
//  - Explore, the coffee card's day pill "63 days" (cream on the freshness colour): Seasons dark 4.2-4.4;
//  - coffee page dock, "Hario V60" under "Brew it" (.dk-tx small, 62% of the text colour): Seasons dark 4.1-4.3;
//  - coffee page, "off the bag" under "Brewed a cup" (espresso at 66%): Seasons winter and spring dark 4.3-4.4.
// All are 9.6-12.5 px and need 4.5:1. Not included: the Passport and advent cards (#259) and the sweet-spot labels (#276).
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Contrast of an element's text as drawn: its box shot as is and with its text hidden; the pixels that change are the letters.
const contrast=async(p,el)=>{const A=(await el.screenshot()).toString('base64');await el.evaluate(e=>{e.dataset.qaC=e.style.cssText;e.style.setProperty('color','transparent','important');e.querySelectorAll('*').forEach(x=>x.style.setProperty('color','transparent','important'))});
  const B=(await el.screenshot()).toString('base64');await el.evaluate(e=>{e.style.cssText=e.dataset.qaC;e.querySelectorAll('*').forEach(x=>x.style.removeProperty('color'))});
  return p.evaluate(async([A,B])=>{const ld=s=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.drawImage(i,0,0);r(x.getImageData(0,0,i.width,i.height).data)};i.src='data:image/png;base64,'+s});
    const a=await ld(A),b=await ld(B),px=[];for(let i=0;i<a.length;i+=4){const d=Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]);if(d>24)px.push([d,i])}
    if(px.length<6)return null;px.sort((u,v)=>v[0]-u[0]);const t=px.slice(0,Math.max(3,Math.ceil(px.length*.12)));const f=[0,0,0],g=[0,0,0];for(const[,i]of t)for(let k=0;k<3;k++){f[k]+=a[i+k]/t.length;g[k]+=b[i+k]/t.length}
    const L=c=>{const q=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*q(c[0])+.7152*q(c[1])+.0722*q(c[2])};const l1=L(f),l2=L(g);return +((Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05)).toFixed(2)},[A,B])};
const open=async(season,theme,dsf)=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:dsf,serviceWorkers:'block'});
  await c.addInitScript(([s,t])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme',t);localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},[season,theme]);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.addStyleTag({content:'#toast{display:none!important}'});
  await p.waitForFunction(()=>typeof openBean==='function'&&window.BEANS_OK);await p.waitForTimeout(700);return {c,p}};
// [key, what, looks, how to get there, the label]
const checks=[
  ['roasteries','roastery page "of 6 roasteries"',[['spring','light']],async p=>{await p.evaluate(()=>{showTab('beans');openRoaster('Archers')})},
    p=>p.evaluateHandle(()=>[...document.querySelectorAll('#vd .bp-hon .hon small')].find(e=>/of \d+ roaster/.test(e.textContent)))],
  ['heat','recipe page "Heat" label',[['spring','light']],async p=>{await p.evaluate(()=>{showTab('recipes');openRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'))})},
    p=>p.evaluateHandle(()=>[...document.querySelectorAll('#vd-in .rps>small')].find(e=>e.textContent.trim()==='Heat'))],
  ['daypill','Explore coffee card day pill',[['spring','dark'],['summer','dark'],['autumn','dark'],['winter','dark']],async p=>{await p.evaluate(()=>showTab('explore'))},
    p=>p.evaluateHandle(()=>document.querySelector('#explore .cday2 .cd-day'))],
  ['dock','coffee page dock "Hario V60"',[['spring','dark'],['summer','dark'],['autumn','dark'],['winter','dark']],async p=>{await p.evaluate(()=>openBean('guj1x2345'))},
    p=>p.evaluateHandle(()=>document.querySelector('#vd-in .bd-dock .dk-tx small'))],
  ['offbag','coffee page "off the bag"',[['spring','dark'],['summer','dark'],['autumn','dark'],['winter','dark']],async p=>{await p.evaluate(()=>openBean('guj1x2345'))},
    p=>p.evaluateHandle(()=>document.querySelector('#vd-in .bm-tx>small .bm-x'))]];
for(const [key,what,looks,go,find] of checks)for(const [k,[s,t]] of looks.entries()){const shot=k===looks.length-1;const {c,p}=await open(s,t,shot?2:1);
  await go(p);await p.waitForTimeout(1400);const h=await find(p),el=h.asElement();const name='Seasons '+s+' '+t+': '+what;
  ok(name+' is shown',!!el);if(!el){await c.close();continue}
  await el.evaluate(e=>e.scrollIntoView({block:'center',inline:'center'}));await p.waitForTimeout(400);
  const tx=(await el.textContent()).trim(),cr=await contrast(p,el);
  ok(name+' (“'+tx+'”) is at least 4.5:1',cr>=4.5,{contrast:cr});
  if(shot){const box=await el.evaluateHandle(e=>e.closest('.hon-rk,.rps-grid,.cday2,.bd-dock,.bm-dock,.bd-more')||e);await box.asElement().screenshot({path:'borderline-'+key+'.png'})}
  ok(name+': no page errors',!p.errs.length,p.errs);await c.close()}
await b.close()})();
