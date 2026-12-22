// Beans has a Roasteries view: every roastery you have coffee from, most coffees first, with how many and your
// average; a tap opens its page and back returns to the list where you were.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>goTab('beans'));await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(400);
ok('the strip has a Roastery view',await p.evaluate(()=>[...document.querySelectorAll('#bg-views button')].some(x=>x.textContent.trim()==='Roastery')));
await p.evaluate(()=>[...document.querySelectorAll('#bg-views button')].find(x=>x.textContent.trim()==='Roastery').click());await p.waitForTimeout(600);
const v=await p.evaluate(()=>{const rows=[...document.querySelectorAll('#bv-roasteries [data-ro]')],grid=[...document.querySelectorAll('#bv-roasteries .rv-card')];return{shown:!$('bv-roasteries').hidden,names:rows.map(r=>r.dataset.ro),n:roasteries().length,counts:grid.map(r=>+r.textContent.match(/(\d+) coffee/)[1]),first:grid[0].dataset.ro}});
ok('it lists every roastery you have',v.shown&&v.names.length===v.n&&v.n>0,v);
ok('most coffees first (after the favourite)',v.counts.every((x,i)=>!i||x<=v.counts[i-1]),v.counts);
await p.evaluate(()=>scrollTo(0,300));await p.waitForTimeout(150);const y=await p.evaluate(()=>Math.round(scrollY));
await p.evaluate(()=>document.querySelector('#bv-roasteries .rv-card').click());await p.waitForTimeout(700);
ok('a tap opens its page',await p.evaluate(n=>$('vd').open&&($('vd-title')||{}).textContent===n,v.first));
await p.evaluate(()=>bbBack());await p.waitForTimeout(700);
ok('back returns to the list where you were',await p.evaluate(y=>!$('vd').open&&!$('bv-roasteries').hidden&&Math.abs(scrollY-y)<4,y));
// Your favourite: the highest rated until you star one at the top of its page.
const auto=await p.evaluate(()=>document.querySelector('.rv-fav .bnc-n').textContent);
const other=await p.evaluate(a=>roasteries().map(r=>r.name).find(n=>n!==a),auto);
await p.evaluate(o=>openRoasterNow(o,true),other);await p.waitForTimeout(700);
ok('a roastery page has its star and Add a coffee in the dock, share at the top',await p.evaluate(()=>!!document.querySelector('.ro-dock #ro-fav')&&!!document.querySelector('.ro-dock #ro-add')&&!!document.querySelector('.vd-tools #ro-share')));
await p.evaluate(()=>$('ro-fav').click());await p.waitForTimeout(200);
// The favourite coffee from them: the star on one of its coffees.
const pick=await p.evaluate(()=>{const s=[...document.querySelectorAll('.ro-bstar')];const t=s.find(x=>x.getAttribute('aria-pressed')!=='true')||s[0];t.click();return t.dataset.rofav});await p.waitForTimeout(600);
ok('starring a coffee makes it your favourite from them',await p.evaluate(id=>document.querySelector('.ro-spot').dataset.bean===id&&document.querySelector('.ro-bstar[data-rofav="'+id+'"]').getAttribute('aria-pressed')==='true',pick));
const card=await p.evaluate(async()=>{const b=await roasteryCardImg($('vd-title').textContent);return b&&b.size});ok('the roastery shares as an image',card>20000,card);
await p.evaluate(()=>$('vd').close());await p.waitForTimeout(800);
ok('the starred roastery leads the view',await p.evaluate(o=>document.querySelector('.rv-fav .bnc-n').textContent===o,other),other);
const card2=await p.evaluate(async()=>{const b=await roasteriesCardImg();return b&&b.size});ok('your roasteries share as an image',card2>20000,card2);
// Add a roastery (from the + button): it's listed, and offered when you type a roastery. The view has no + of its own.
ok('the Roastery view has no + of its own',await p.evaluate(()=>!$('rov-add')));
await p.evaluate(()=>openAddRoastery());await p.waitForTimeout(700);await p.fill('#ra-name','Bonanza Coffee');await p.evaluate(()=>$('ra-save').click());await p.waitForTimeout(900);
ok('an added roastery is listed',await p.evaluate(()=>[...document.querySelectorAll('#bv-roasteries [data-ro]')].some(x=>x.dataset.ro==='Bonanza Coffee')));
ok('and offered in the roastery picklist',await p.evaluate(()=>roasterRows()('bonan').some(x=>x.v==='Bonanza Coffee')));
ok('the stars and added roasteries go to the account',await p.evaluate(()=>['bb-favro','bb-roasteries','bb-rofavbean','bb-rohome'].every(k=>SYNC_KEYS.includes(k))));
// The star on a roastery's card makes it your favourite (it then leads the view); its star there clears it.
{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(()=>{setFavRo('');renderRoasteriesView()});await p.waitForTimeout(300);
  const n=await p.evaluate(()=>document.querySelector('#bv-roasteries .rv-cw [data-rvfav]').dataset.rvfav);
  await p.evaluate(n=>document.querySelector('#bv-roasteries .rv-cw [data-rvfav="'+n+'"]').click(),n);await p.waitForTimeout(400);
  ok('a card\u2019s star makes it your favourite, leading the view',await p.evaluate(n=>favRo()===n&&document.querySelector('.rv-fav .bnc-n').textContent===n&&document.querySelector('.rv-lead .rv-star').getAttribute('aria-pressed')==='true'&&!$('vd').open,n));
  await p.evaluate(()=>document.querySelector('.rv-lead .rv-star').click());await p.waitForTimeout(400);
  ok('and its star on the leading card clears it',await p.evaluate(()=>favRo()===''));}
// Where a roastery is based: picked on its page, its flag on the page and in the view.
{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));const n=await p.evaluate(()=>roasteries()[0].name);
  await p.evaluate(n=>openRoasterNow(n),n);await p.waitForTimeout(500);await p.evaluate(()=>$('ro-home').click());await p.waitForTimeout(400);
  await p.fill('#rh-q','oma');await p.waitForTimeout(200);await p.evaluate(()=>document.querySelector('[data-cc="om"]').click());await p.waitForTimeout(600);
  ok('a roastery can be set to where it is based',await p.evaluate(n=>roHome(n)==='om'&&/Oman/.test($('ro-home').textContent)&&!!$('ro-home').querySelector('img.flg[src*="flags/om."]'),n));
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(()=>{BDIRTY.add('roasteries');renderRoasteriesView()});await p.waitForTimeout(300);
  ok('and its flag shows in the view',await p.evaluate(n=>!!document.querySelector('#bv-roasteries [data-ro="'+n+'"] img.flg[src*="flags/om."]'),n));}
// A roastery's logo shows (it once came out 0×0 inside its padded square): in the view, its hero and on its page.
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
await p.evaluate(async()=>{for(const r of roasteries()){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#c33';g.fillRect(0,0,64,64);await setRoLogo(r.name,c.toDataURL('image/png'))}renderRoasteriesView()});await p.waitForTimeout(400);
const lg=await p.evaluate(()=>[...document.querySelectorAll('#bv-roasteries .ro-plate img')].map(i=>{const R=i.getBoundingClientRect();return Math.min(R.width,R.height)}));
ok('roastery logos show in the view',lg.length>0&&lg.every(v=>v>20),lg);
await p.evaluate(()=>openRoasterNow(roasteries()[0].name));await p.waitForTimeout(500);
const lg2=await p.evaluate(()=>{const i=document.querySelector('#vd-in .ro-plate img');const R=i&&i.getBoundingClientRect();return R?Math.min(R.width,R.height):0});
ok('and on its page',lg2>20,lg2);
ok('no errors',!errs.length,errs);await b.close()})();
