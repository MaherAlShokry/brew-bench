// The nine design changes of the UX audit (#541-#549), one pass through each on a bench lived in for a year: one Start
// brewing on the Brew page and the recipe sheet, one save at the end of a brew, a brewer switch that keeps the recipe or
// says so with an Undo, search that answers first, the share sheet's foot, the Brew log's months, Yours with nothing in
// it, and a first brew that asks what you brew with. (New bag, #543, is in beanrate.cjs; the finished timer in tmfix.cjs.)
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const seed=require('./seedbig.cjs');
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
(async()=>{const b=await chromium.launch(),errs=[];const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>localStorage.setItem('bb-yicmoment',String(new Date().getFullYear()-1)));
await p.goto('http://localhost:8099/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.touchscreen.tap(180,300);await p.waitForFunction(()=>!document.getElementById('splash'));
const w=t=>p.waitForTimeout(t),tab=()=>p.evaluate(()=>document.querySelector('main section.pgon').id);
const toast=()=>p.evaluate(()=>$('toast').classList.contains('show')?$('toast').textContent:'');

// #541 Start brewing, with no recipe picked: pick one, and the timer opens on it. Save as recipe sits with the dials.
await p.evaluate(()=>{showTab('dial');S.bean=null;S.brewer='v60';S.rec=null;render()});await w(500);
ok('Save as a recipe is at the top of Tune it, beside Grind settings',await p.evaluate(()=>{const s=document.querySelector('#dial .dtop>[data-dact=save]');return !!s&&s.nextElementSibling.dataset.gearto==='set'&&document.querySelectorAll('#dial [data-dact=save]').length===1}));
await p.locator('#dacts [data-dact=start]').scrollIntoViewIfNeeded();await p.locator('#dacts [data-dact=start]').tap();await p.waitForFunction(()=>$('selsheet').open);await w(500);
await p.evaluate(()=>[...document.querySelectorAll('#selsheet .selopt')].find(x=>/Kasuya 4:6/.test(x.textContent)).click());
await p.waitForFunction(()=>$('timer').open,null,{timeout:4000}).catch(()=>{});
ok('Start brewing with no recipe asks for one, then opens the timer on it',await p.evaluate(()=>$('timer').open&&/Kasuya 4:6/.test($('tm-title').textContent)));
await p.evaluate(()=>$('timer').close());await w(500);

// #545 A brewer switch keeps a recipe that fits, and otherwise says so with an Undo. Recipes opens on your brewer.
const br=async k=>{await p.evaluate(k=>{$('i-brewer').value=k;$('i-brewer').dispatchEvent(new Event('change'))},k);await w(400)},rec=()=>p.evaluate(()=>[S.brewer,S.rec!=null&&RECIPES[S.rec].name,S.dose]);
await p.evaluate(()=>{S.rec=RECIPES.findIndex(r=>/4:6/.test(r.name));S.tuned=null;tune()});const r0=await rec();await br('sw');const r1=await rec();
ok('to a brewer the recipe fits: the recipe stays',r1[0]==='sw'&&r1[1]===r0[1],[r0,r1]);
await br('aeropress');const r2=await rec(),t2=await toast();ok('to one it doesn’t: a recipe for it, and it says so',r2[1]&&r2[1]!==r1[1]&&/Undo/.test(t2),[r2,t2]);
await p.locator('#toast .tact').tap();await w(400);const r3=await rec();ok('Undo brings back the brewer, the recipe and the dose',r3.join()===r1.join(),[r3,r1]);
await br('aeropress');await p.evaluate(()=>showTab('recipes'));await w(900);ok('Recipes opens on the brewer you use',await p.evaluate(()=>RF.join()==='b:aeropress'),await p.evaluate(()=>RF));

// #547 Search: what you typed by name comes first, and only the two newest brews, with a way to the rest.
const q=async s=>{await p.evaluate(()=>{if(!$('vd').open)openSearch()});await w(400);await p.fill('#gs-q',s);await w(200);return p.evaluate(()=>{const o=[];let h='';for(const e of document.querySelectorAll('#gs-res .gx-h,#gs-res .gx-row'))if(e.classList.contains('gx-h'))h=e.textContent;else o.push([h,(e.querySelector('b')||e).textContent]);return o})};
const s1=await q('kenya');ok('Kenya: the origin first',s1[0]&&s1[0][0]==='Best match'&&s1[0][1]==='Kenya',s1.slice(0,4));
const s2=await q('bloom');ok('bloom: the coffee word first',s2[0]&&s2[0][0]==='Best match'&&/^Bloom$/.test(s2[0][1]),s2.slice(0,3));
const nb=await p.evaluate(()=>LOG.filter(l=>lfHit(l,'kenya')).length);const s3=(await q('Kenya')).filter(x=>x[0]==='Your brews');
ok('two brews, then All N brews',nb>2&&s3.length===3&&s3[2][1]==='All '+nb+' brews',[nb,s3]);
await p.locator('#gs-res .gx-all').tap();await w(1000);ok('which opens the log on them',await p.evaluate(()=>!$('vd').open&&logOn()&&/kenya/i.test(LF.q))&&new RegExp('\\b'+nb+' of ').test(await p.evaluate(()=>(document.querySelector('.le-count')||{}).textContent||'')),nb);

// #549 The Brew log's months: a tap goes there.
await p.evaluate(()=>{lfReset();renderLogList();openLogFilter()});await w(600);
const mo=await p.evaluate(()=>{const m=[...document.querySelectorAll('#selsheet [data-ck=month]')];const t=m[3].firstChild.textContent;m[3].click();return[m.length,t]});await w(900);
const at=await p.evaluate(()=>{const top=$('appbar').getBoundingClientRect().bottom,h=[...document.querySelectorAll('#l-track .lg-day')].map(x=>[x.textContent,x.getBoundingClientRect().top]).filter(x=>x[1]>=top-4)[0];return h&&[h[0],Math.round(h[1]),innerHeight]});
ok('Go to a month: the month you tapped is at the top, under the bar',mo[0]>3&&at&&at[0].slice(0,3)===mo[1].slice(0,3)&&at[1]<300,[mo,at]);

// #548 The share sheet: Share image stays at the foot; the colours are one row that scrolls.
await p.evaluate(()=>openShare(logEntryDoc(LOG.find(l=>l.coffee))));await p.waitForSelector('#sharesheet .sh-acts');await w(900);
const sh=await p.evaluate(()=>{const d=$('sharesheet'),a=d.querySelector('.sh-acts').getBoundingClientRect(),D=d.getBoundingClientRect(),k=[...d.querySelector('.shcols').children];return{foot:Math.round(D.bottom-a.bottom),row:new Set(k.map(x=>Math.round(x.getBoundingClientRect().top))).size,cols:k.length,other:d.querySelector('[data-sh=native]').textContent.trim()}});
ok('Share image is pinned to the foot of the sheet',sh.foot>=-1&&sh.foot<=2,sh);ok('the colours sit in one row; the phone’s own list is called Other apps',sh.row===1&&sh.cols>5&&sh.other==='Other apps',sh);
await p.evaluate(()=>$('sharesheet').close());await w(400);

// #549 The recipe sheet: Start brewing, and the rest in its menu. Yours with no recipes says what to do.
await p.evaluate(()=>{showTab('recipes');openRecipe(RECIPES.findIndex(r=>r.name==='Tetsu Kasuya 4:6'))});await w(800);
ok('the recipe sheet has one main button, Start brewing',await p.evaluate(()=>[...document.querySelectorAll('#vd .sheet-acts .pbtn.main')].map(x=>x.textContent.trim()).join()==='Start brewing'));
await p.locator('#vd [data-rmore]').tap();await w(250);ok('its menu holds the other three',await p.evaluate(()=>{const m=document.querySelector('.rp-menu');return !m.hidden&&[...m.querySelectorAll('button')].map(x=>x.textContent.trim()).join('|')}) === 'Brew on the Brew page|Compare with another recipe|Make it yours');
await p.locator('.rp-menu [data-load]').tap();await w(700);ok('Brew on the Brew page goes there with it',await tab()==='dial'&&(await rec())[1]==='Tetsu Kasuya 4:6');
await p.evaluate(()=>{CREC.length=0;showTab('recipes');document.querySelector('#rhome [data-q=mine]').click()});await w(700);
ok('Yours with none: says so, with New recipe',await p.evaluate(()=>/No recipes of your own yet/.test($('recipes').textContent)&&!!document.querySelector('#recipes [data-newrec]')));

// #549 The first brew, on an app with no gear picked: it asks, and Recipes opens on that brewer.
await p.evaluate(()=>{for(const k of ['bb-mygrinders','bb-mybrewers','bb-gearask'])localStorage.removeItem(k);LOG.length=0;showTab('dial');renderLastBrew()});await w(600);
await p.evaluate(()=>$('lb-open').click());await w(600);
const pick=async(id,v)=>{await p.evaluate(i=>$(i).closest('.selw').click(),id);await p.waitForFunction(()=>$('selsheet').open);await w(400);await p.evaluate(v=>document.querySelector('#selsheet .selopt[data-v="'+v+'"]').click(),v);await w(500)};
await pick('fg-b','aeropress');await pick('fg-g','comandante');await p.locator('#fg-ok').tap();await w(900);
const fb=await p.evaluate(()=>({b:S.brewer,g:S.grinder,RF:RF.join(),open:$('sharesheet').open}));ok('the first brew asks for your gear, keeps it, and shows recipes for it',await tab()==='recipes'&&fb.b==='aeropress'&&fb.g==='comandante'&&fb.RF==='b:aeropress'&&!fb.open,fb);
await p.evaluate(()=>{showTab('dial')});await w(400);await p.evaluate(()=>$('lb-open').click());await w(600);ok('and asks only once',await p.evaluate(()=>!$('sharesheet').open)&&await tab()==='recipes');

// A coffee whose photo isn't on this phone keeps its drawing (it opened with an empty top).
await p.evaluate(()=>{BEANS[0].img=true;showTab('beans');openBean(BEANS[0].id)});await p.waitForFunction(()=>document.querySelector('#vd .bp-ph .bph').getBoundingClientRect().height>200,null,{timeout:8000}).catch(()=>{});
ok('a coffee with its photo missing shows its drawing',await p.evaluate(()=>document.querySelector('#vd .bp-ph .bph').getBoundingClientRect().height>200));
await p.evaluate(()=>$('vd').close());await w(600);
// The scanned bag's facts: no line down the card's left edge (one showed beside Altitude).
await p.evaluate(()=>{showTab('scan');const t=$('scan-text')||document.querySelector('#scan textarea');t.value='FINCA PRUEBA\nColombia Huila\nWashed Caturra\n1750 masl\nLight roast\n250g';$('scan-text-go').click()});await p.waitForFunction(()=>document.querySelector('.sx-gc .sc-facts'));
const sf=await p.evaluate(()=>{const f=document.querySelector('.sx-gc .sc-facts'),L=f.getBoundingClientRect().left;return{n:f.children.length,clip:getComputedStyle(f).overflowX,in:[...f.children].filter(c=>{const x=c.getBoundingClientRect().left;return x>L-.5&&x<L+20}).length}});ok('the scanned facts have lines only between them',sf.n>3&&sf.clip==='clip'&&!sf.in,sf);

// The solid icon set everywhere: a scanned bag, the Brew page's recipe tiles, the log's figures, search (outline icons had been left there).
const bare=q=>p.evaluate(q=>{const l=[...document.querySelectorAll(q)];return[l.length,l.filter(e=>!e.querySelector(':scope>svg.sxi')).length]},q),sc=await bare('#scan :is(.tp-ic,.eq-ic)');
await p.evaluate(()=>{showTab('dial');loadRecipe(0)});await w(600);const dr=await bare('#dial .drs-g>i');
await p.evaluate(()=>openSearch());await w(500);await p.fill('#gs-q','washed');await w(300);const gs=await bare('#gs-res [data-gs] .gx-ic:not(:has(.fl,img,[class*=flag]))');
ok('solid icons on the scanned bag, the recipe tiles and in search',sc[0]>4&&!sc[1]&&dr[0]===6&&!dr[1]&&gs[0]>4&&!gs[1],{sc,dr,gs});

ok('no page errors',!errs.length,errs);await b.close()})();
