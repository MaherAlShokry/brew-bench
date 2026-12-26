// One design language: no coloured edge stripes on cards anywhere a page shows them; families and types are named by
// a dot pill; card actions are round icon buttons or icon pills; steppers are round icon buttons (#335, #425), but for Tune it's tiles, whose
// − and + are wide pills (#453).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),o={stripes:[]};
  const stripes=tag=>document.querySelectorAll('main section.pgon .card, dialog[open] .vd-head').forEach(e=>{const s=getComputedStyle(e);
    const bw=['Top','Right','Bottom','Left'].map(d=>parseFloat(s['border'+d+'Width'])||0);if(Math.max(...bw)>=3&&Math.max(...bw)-Math.min(...bw)>=2)o.stripes.push(tag+': '+e.className)});
  for(const t of ['variety','process','tech','words','champs','history','gear','flow']){goTab(t);await w(500);stripes(t)}
  goTab('gear');await w(300);const bb=[...document.querySelectorAll('#gear button')].find(b=>b.textContent.trim()==='Brewers');bb&&bb.click();await w(400);stripes('gear brewers');
  openVariety('bourbon');await w(500);stripes('variety sheet');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  goTab('variety');await w(400);const c=document.querySelector('#vgrid .vcard');
  // The family is named once, by the row's heading with its dot; each card keeps its round compare button.
  o.cmp=!!c.querySelector('.ib.addcmp svg,.ib.addcmp .cmpi')&&!!(c.closest('.vfam')&&c.closest('.vfam').querySelector('.vfam-h i'));
  goTab('process');await w(400);o.proc=!!document.querySelector('#pgrid .pcard :is(.pill,.p2-tags span) i')&&!document.querySelector('#pgrid .pcard [data-usep]');
  goTab('words');await w(400);o.wh=getComputedStyle(document.querySelector('.wgroup>h3')).textTransform;
  const st=document.querySelector('#d-recbox .stepper button'),kb=document.querySelector('#dknobs button');openRecipeEditor(null);await w(500);
  o.step=[kb,st,document.querySelector('dialog[open] .re-pm')].map(e=>e?getComputedStyle(e).borderTopLeftRadius:'none').join(' ');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  // A country is told by its flag as the tile's icon (not a globe beside a flag in the text), on the coffee page as on
  // the taste cards; Variety, Process and Brewer tiles share one icon each wherever they show.
  openBean(BEANS.find(x=>x.origin&&x.origin!=='blend').id);await w(600);{const t=[...document.querySelectorAll('dialog[open] .bf')].find(e=>e.querySelector('small')?.textContent==='Origin');
    o.flag=!!t&&!!t.querySelector('.bf-i .bf-flag')&&!/\p{Regional_Indicator}/u.test(t.querySelector('b').textContent)}
  const icon=(root,k)=>{const t=[...root.querySelectorAll('.bf')].find(e=>e.querySelector('small')?.textContent===k);return t&&t.querySelector('.bf-i svg path')?.getAttribute('d')};
  const cp=document.querySelector('dialog[open]');o.coffeeIc=['Variety','Process'].map(k=>icon(cp,k));document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  goTab('beans');await w(500);const yi=document.querySelector('.yic-f');o.tasteIc=yi?['Variety','Process'].map(k=>icon(yi,k)):null;
  return o});
ok('no coloured edge stripes on cards',!r.stripes.length,r.stripes);
ok('varieties: family dot on the row heading and a round compare button',r.cmp);
ok('processes: type dot pill, and no brew button (Explore is for knowledge)',r.proc);
ok('coffee words: group headings match the app’s section labels (sentence case)',r.wh==='none',r.wh);
ok('steppers are round icon buttons (Coffee and water on Brew, Create a recipe); Tune it\u2019s are wide pills (#453)',r.step==='999px 50% 50%',r.step);
ok('origin tiles show the flag as their icon',r.flag);
ok('variety and process icons match across cards',!r.tasteIc||JSON.stringify(r.coffeeIc)===JSON.stringify(r.tasteIc),{c:r.coffeeIc,t:r.tasteIc});
ok('no page errors',!errs.length,errs);
await b.close()})();
