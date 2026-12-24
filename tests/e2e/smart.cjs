// Smarter brews and Brew log: the Brew page starts a coffee from your best brew of it when the last was worse; a cup's
// taste suggests one change at a time (the grind, then the water, then the steep; the ratio for weak or strong) and says
// why; a brew from a recipe's timer is logged with its settings, the coffee and how long it took; each stack shows its
// best brew and the ratings over time; a brew rated a bean apart from the last of the same coffee says what changed;
// a recipe can be made your own (linked to the original, to compare); skill trophies.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium,devices}=require('playwright');(async()=>{const b=await chromium.launch();const c=await b.newContext({...devices['Pixel 7']});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');
// One coffee, three V60 brews: a 5-bean one four days ago at ZP6 50 and 92°C, then a 3-bean one yesterday at 56 and 94°C.
await p.evaluate(()=>{const now=Date.now(),B=[{id:'sma1234x',name:'Gesha Village',roaster:'Kayan',origin:'ethiopia',process:'washed',rating:4,shelf:true,bag:250}];
  localStorage.setItem('bb-beans',JSON.stringify(B));
  const L=[[1,3,56,94,'sour'],[4,5,50,92,'good'],[6,2,58,93,'bitter']].map(([d,st,c,t,ta],i)=>({id:'sm'+i,ts:now-d*864e5,date:new Date(now-d*864e5).toISOString(),coffee:'Gesha Village',stars:st,taste:ta,brewer:'v60',settings:'',
    snap:{b:'v60',g:'zp6',c,t,dose:15,water:250,ra:16.7,rec:'The Ultimate V60',bean:{id:'sma1234x',name:'Gesha Village'}}}));
  localStorage.setItem('bb-log',JSON.stringify(L));localStorage.setItem('bb-mygrinders',JSON.stringify(['zp6']));localStorage.setItem('bb-dialnext','{}')});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(600);
// 1. Your best brew when the last was worse.
const st=await p.evaluate(()=>{S.brewer='v60';const y=smartStart('sma1234x','v60');useBean(BEANS[0]);renderDBean();return{src:y&&y.src,set:S.setting,temp:S.temp,line:($('d-bean').querySelector('.dbean-from')||{}).textContent||''}});
ok('a coffee starts from your best brew of it when the last was worse',st.src==='best'&&st.set===50&&st.temp===92,st);
ok('…and the Brew page says so',/From your 5★ brew/.test(st.line)&&/92°C/.test(st.line),st.line);
// 2. One change at a time, and why.
const tn=await p.evaluate(()=>{const a=tasteNext({taste:'sour',g:'zp6',v:56,t:93,ra:16,st:0,prev:null});
  const b2=tasteNext({taste:'sour',g:'zp6',v:a.set,t:93,ra:16,st:0,prev:Object.assign({taste:'sour'},a)});
  const c2=tasteNext({taste:'good',g:'zp6',v:a.set,t:95,ra:16,st:0,prev:Object.assign({taste:'sour'},b2)});
  const w=tasteNext({taste:'weak',g:'zp6',v:56,t:93,ra:16,st:0,prev:null}),sp=tasteNext({taste:'bitter',g:'zp6',v:56,t:93,ra:16,st:150,prev:{taste:'bitter',ch:'temp',what:'cooler water'}});
  return{a:[a.ch,a.set<56,a.temp],b:[b2.ch,b2.temp,b2.set===a.set,b2.note],c:[c2.ch,c2.note],w:[w.ch,w.ra],sp:[sp.ch,sp.st]}});
ok('sour: a finer grind first, nothing else',tn.a[0]==='grind'&&tn.a[1]&&tn.a[2]===93,tn.a);
ok('…still sour after that: hotter water, the grind kept, and it says why',tn.b[0]==='temp'&&tn.b[1]===95&&tn.b[2]&&/Still sour after a finer grind/.test(tn.b[3]),tn.b);
ok('…balanced after it: nothing changes, and the change that worked is named',tn.c[0]===''&&/That worked: hotter water/.test(tn.c[1]),tn.c);
ok('weak: a stronger ratio; bitter after cooler water: a shorter steep',tn.w[0]==='ratio'&&tn.w[1]===15&&tn.sp[0]==='steep'&&tn.sp[1]===120,{w:tn.w,sp:tn.sp});
// 3. A recipe's timer: the taste card says what to change, and the quick log keeps the brew's settings and time.
const tq=await p.evaluate(async()=>{const i=RECIPES.findIndex(r=>r.name==='The Ultimate V60');openTimerNow(i);$('tm-go').click();TM.t0-=60000;await new Promise(r=>setTimeout(r,300));finishBrew();
  await new Promise(r=>setTimeout(r,300));document.querySelector('[data-tt="sour"]').click();const why=document.querySelector('.tm-why').textContent;
  document.querySelector('[data-qs="4"]').click();$('tm-skip').click();await new Promise(r=>setTimeout(r,300));const e=LOG[0];
  return{justSaved:JUST_SAVED===e.id,why,coffee:e.coffee,snap:e.snap&&{b:e.snap.b,g:e.snap.g,c:e.snap.c,rec:e.snap.rec,bean:e.snap.bean&&e.snap.bean.id},secs:e.secs,taste:e.taste,dn:DIALNEXT.sma1234x&&DIALNEXT.sma1234x.ch}});
// (Stopped a minute in, the drawdown counts as early, and that sets the grind: the surest grind signal.)
// (Sour too: with the grind set by the drawdown, the taste moves the water's heat: one row each, the reasons under them.)
ok('the taste card says what to change next time and why',/^Next timeGrind.+ → .+finer.+Heat.+ → .+°Chotter.+Your next brew.+Grind.+°CHeat.+1:.+Ratio.*Why: Drawdown 30 s early · Sour: too little extractedSaved for .+: the Brew page starts here next time$/.test(tq.why),tq.why);
ok('a brew just saved is marked to settle into place in the log',tq.justSaved,tq);
ok('a recipe brew is logged with its brewer, grind, recipe, coffee and how long it took',tq.snap&&tq.snap.b==='v60'&&tq.snap.g==='zp6'&&tq.snap.c!=null&&tq.snap.rec==='The Ultimate V60'&&tq.snap.bean==='sma1234x'&&tq.coffee==='Gesha Village'&&tq.secs>=60,tq);
ok('…with how it tasted, and the suggestion kept for the coffee',tq.taste==='sour'&&tq.dn==='grind',tq);
// 4. Stacks: a rating trend on each; an opened stack starts with your best brew, and that brew's card says so.
await p.evaluate(()=>{LF.sort='az';LF.coffee=[];saveLF();showTab('log');renderLogList(1)});await p.waitForTimeout(900);
const sk=await p.evaluate(async()=>{const s=document.querySelector('#l-list [data-lstack]');const trend=!!s.querySelector('.lst-trend path'),line=!!s.querySelector('.lst-best');lstOpen(s.dataset.lstack);await new Promise(r=>setTimeout(r,500));
  const c=document.querySelector('#l-list .lst-bestc');const dh=document.querySelector('#l-list .dhist');const out={trend,line,card:c&&c.textContent,dh:dh&&{k:dh.querySelector('.dh-k').textContent,paths:dh.querySelectorAll('path').length}};c.click();await new Promise(r=>setTimeout(r,800));
  out.badge=[...document.querySelectorAll('#l-list .lg-e')].filter(x=>x.querySelector('.lg-chbest')).map(x=>+x.dataset.k);out.k=+c.dataset.lbest;
  {const li=document.querySelector('#l-list .lg-e[data-k="'+out.k+'"]');out.at=li&&!li.querySelector('.lg-det').hidden?out.k:-1}history.back();await new Promise(r=>setTimeout(r,500));return out});
ok('a stack shows a rating trend, no settings line',sk.trend&&!sk.line,sk);
ok('an opened stack starts with your best brew and its settings',/^Your best brew · .*Grind5\.0Heat92°CRatio1:16\.7/.test(sk.card||''),sk.card);
ok('…with how its brews went: rating, grind and temperature',sk.dh&&sk.dh.paths===3&&/Rating/.test(sk.dh.k)&&/Grind 5\.0–5\.8/.test(sk.dh.k)&&/92–\d\d°C/.test(sk.dh.k),sk.dh);
ok('…a tap goes to that brew, whose card carries the trophy',sk.badge.length===1&&sk.badge[0]===sk.k&&sk.at===sk.k,sk);
// 5. What changed: the newest seeded brew (3 beans) after the 5-bean one.
const ch=await p.evaluate(()=>{const l=LOG.find(x=>x.id==='sm0');const c=whatChanged(l);return{c,html:chgLine(l)}});
ok('a brew rated apart from the last of its coffee says what changed',ch.c&&!ch.c.up&&ch.c.d.some(x=>/coarser \(5\.0 → 5\.6\)/.test(x))&&ch.c.d.some(x=>/92 → 94°C/.test(x))&&/2 beans lower than last time/.test(ch.html),ch);
// 6. Make a recipe yours: a linked copy, compared with the original.
const mine=await p.evaluate(async()=>{const i=RECIPES.findIndex(r=>r.name==='The Ultimate V60');openRecipe(i);await new Promise(r=>setTimeout(r,400));
  const btn=document.querySelector('#vd [data-rmine]');if(!btn)return{btn:false};btn.click();await new Promise(r=>setTimeout(r,300));const name=$('re-name').value;$('re-save').click();await new Promise(r=>setTimeout(r,300));
  const r=CREC.find(x=>x.name===name),j=RECIPES.indexOf(RECIPES.find(x=>x.id===(r&&r.id)));openRecipe(j);await new Promise(r=>setTimeout(r,400));
  return{btn:true,name,base:r&&r.base,orig:!!document.querySelector('#vd [data-rorig="'+i+'"]')}});
ok('Make it yours: a copy named as yours, linked to the original',mine.btn&&mine.name==='The Ultimate V60 — mine'&&mine.base==='r:the-ultimate-v60',mine);
ok('…and your copy offers to compare with the original',mine.orig,mine);
await p.evaluate(()=>$('vd').close());
// 7. Skill trophies: the 2-bean brew then the 5-bean one is a big step up; a sour cup then a balanced one is put right.
const sk2=await p.evaluate(()=>{const s=skillStats(MYLOG());return{s,t:['climb','fixer','cup5'].map(id=>TROPHIES.some(t=>t[0]===id))}});
ok('skill trophies count from your brews',sk2.s.climb>=1&&sk2.s.fixed>=1&&sk2.s.cup5&&sk2.t.every(Boolean),sk2);
// 8. A recipe's timer, with the coffee picked: it offers your best for it, and one tap brews with it.
const ub=await p.evaluate(async()=>{const i=RECIPES.findIndex(r=>r.name==='The Ultimate V60');openTimerNow(i);await new Promise(r=>setTimeout(r,300));const b=$('tm-usebest');const t=b&&b.textContent;
  if(b)b.click();await new Promise(r=>setTimeout(r,300));const o={t,set:TM.p&&TM.p.set&&TM.p.set.zp6,temp:TM.p&&TM.p.temp,meta:document.querySelector('.tm-meta').getAttribute('aria-label'),gone:!$('tm-usebest')};$('timer').close();return o});
ok('a recipe\'s timer offers your best for the coffee you picked',/Your best for Gesha Village/.test(ub.t||'')&&/5\.0/.test(ub.t),ub);
ok('…and one tap brews with it',ub.set===50&&ub.temp===92&&/5\.0/.test(ub.meta)&&ub.gone,ub);
// 8b. A brew shared from the log carries a link that loads it on another phone, one tap from its timer.
const sh=await p.evaluate(async()=>{const l=LOG.find(x=>x.id==='sm1');const d=logEntryDoc(l);const code=d.link.split('#brew=')[1];S.rec=null;S.setting=40;openBrewLink(code);await new Promise(r=>setTimeout(r,300));
  const t=$('toast'),btn=t&&t.querySelector('button');const o={link:/#brew=/.test(d.link),rec:S.rec!=null&&RECIPES[S.rec].name,set:S.setting,temp:S.temp,btn:btn&&btn.textContent};if(btn)btn.click();await new Promise(r=>setTimeout(r,500));
  o.timer=$('timer').open&&TM.p&&TM.p.set&&TM.p.set.zp6;if($('timer').open)$('timer').close();return o});
ok('a shared brew links to itself, and opens in the dial-in with its recipe and settings',sh.link&&sh.rec==='The Ultimate V60'&&sh.set===50&&sh.temp===92,sh);
ok('…one tap from its timer',sh.btn==='Start the timer'&&sh.timer===50,sh);
// 9. Patterns across coffees: washed coffees on a V60 (5 beans) and on a Switch (3), with recipes and temperatures to match.
await p.evaluate(()=>{const now=Date.now(),B=JSON.parse(localStorage.getItem('bb-beans'));B.push({id:'pata1234',name:'Washed One',origin:'ethiopia',process:'washed',bag:250},{id:'patb1234',name:'Washed Two',origin:'kenya',process:'washed',bag:250});localStorage.setItem('bb-beans',JSON.stringify(B));
  const L=[];for(let i=0;i<8;i++){const v=i%2===0;L.push({id:'pp'+i,ts:now-(i+10)*864e5,coffee:i<4?'Washed One':'Washed Two',stars:v?5:3,snap:{b:v?'v60':'sw',g:'zp6',c:50,t:v?92:95,dose:15,water:250,rec:v?'Tetsu Kasuya 4:6':'Standard hybrid',bean:{id:i<4?'pata1234':'patb1234'}}})}
  localStorage.setItem('bb-log',JSON.stringify(L))});
await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(600);
const pat=await p.evaluate(()=>{showTab('log');logTab('ov');const el=$('l-patterns');return{hidden:el.hidden,items:[...el.querySelectorAll('.bf')].map(x=>x.textContent)}});
ok('the Brew log says what works for you across coffees',!pat.hidden&&pat.items.some(x=>/^Washed coffees: best brewerHario V60\+2\.0★ over the Hario Switch \(5\.0★ vs 3\.0★\)$/.test(x))&&pat.items.some(x=>/^Washed coffees: best water91–93°C\+2\.0★ over 94°C or hotter/.test(x))&&pat.items.some(x=>/^Your best recipeTetsu Kasuya 4:6\+1\.0★ over your average/.test(x)),pat);
ok('no page errors',!errs.length,errs);await b.close()})();
