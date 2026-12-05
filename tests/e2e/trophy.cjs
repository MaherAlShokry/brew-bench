// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));const D='';
 const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,serviceWorkers:'block'});await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  // Pinned to an autumn day: the seasonal trophies below run only in their own months.
 await p.clock.setFixedTime(new Date('2026-11-03T12:00'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(800);
 ok('permanent trophies',await p.evaluate(()=>TROPHIES.length),29);
 const at=async iso=>p.evaluate(iso=>seasonNow(new Date(iso+'T12:00')).map(t=>t.id+'('+t.left+'d)').join(' '),iso);
 for(const d of ['2026-11-03','2027-01-15','2027-04-10','2027-07-20','2027-10-01','2026-12-06'])console.log('  running on',d,':',await at(d));
 ok('today: autumn and Brazilian new crop running',/autumn/.test(await at('2026-11-03'))&&/brcrop/.test(await at('2026-11-03')));
 ok('in December: winter and the AeroPress final',/winter/.test(await at('2026-12-06'))&&/finals/.test(await at('2026-12-06')));
 ok('next one to start',await p.evaluate(()=>{const n=seasonNext();return n&&n.n+' in '+n.days+' days'}));
 // earn autumn: coffees from 3 origins added this autumn
 const r=await p.evaluate(()=>{const t=todayISO();const base=BEANS[0];for(const [i,o] of [['a','kenya'],['b','colombia'],['c','brazil']])BEANS.push(Object.assign(JSON.parse(JSON.stringify(base)),{id:'ssn'+i+'1234',name:'Test '+o,origin:o,tried:t,diary:[]}));saveBeans();checkTrophies();return Object.keys(TGOT).filter(k=>/-\d{4}$/.test(k))});
 ok('Harvest moon and Brazilian new crop earned, kept with the year',r.includes('autumn-2026')&&r.includes('brcrop-2026'),r);
 // log brews to get Ten brews
 await p.evaluate(()=>{for(let i=0;i<10;i++)LOG.unshift({id:'tl'+i,ts:Date.now()-i*864e5,date:new Date(Date.now()-i*864e5).toISOString(),coffee:'x',snap:{b:i%3?'v60':'aeropress',rec:i===0?'Pan Wei (Barista 2026)':'The Ultimate V60'}});save('bb-log',LOG);checkTrophies()});
 ok('brew trophies earned',await p.evaluate(()=>['brew10','streak','champ'].filter(k=>TGOT[k])),['brew10','streak','champ']);
 await p.evaluate(()=>{showTab('beans');BVIEW='coffees';renderBeans()});await p.waitForTimeout(600);
 ok('This season card on Coffees',await p.evaluate(()=>!!document.querySelector('#bv-coffees .season')));
 await p.evaluate(()=>document.querySelector('#bv-coffees .season').scrollIntoView({block:'center'}));await p.waitForTimeout(300);await p.screenshot({path:D+'season-card.png'});
 await p.evaluate(()=>[...document.querySelectorAll('#bg-views button')].find(b=>b.textContent.startsWith('Passport')).click());await p.waitForTimeout(500);
 console.log('PP:',await p.evaluate(()=>{const e=document.getElementById('bv-passport');return e.hidden+' '+e.innerText.slice(0,200).replace(/\n/g,' | ')}));await p.evaluate(()=>openTrophies());await p.waitForTimeout(600);ok('Trophies page shows the season, seasonal trophies and all trophies',await p.evaluate(()=>{const t=document.querySelector('#vd-in').innerText;return /This season/i.test(t)&&/Seasonal trophies/i.test(t)&&/Trophies/i.test(t)}));
 await p.evaluate(()=>document.querySelector('#vd .season').scrollIntoView({block:'start'}));await p.waitForTimeout(300);await p.screenshot({path:D+'season-passport.png'});
 // The app saves a brew's date in the phone's own format (12/4/2026, 4.12.2026): winter brews still count, and the
 // day-in-a-row count still reads them.
 const wr=await p.evaluate(()=>{const w=seasonNow(new Date('2026-12-06T12:00')).find(t=>t.id==='winter');const keep=LOG.slice();
   LOG.length=0;for(let i=0;i<4;i++){const t=new Date(2026,11,5-i,9).getTime();LOG.push({id:'wl'+i,ts:t,date:new Date(t).toLocaleDateString('en-US'),coffee:'x'})}
   LOG.push({id:'wl9',date:'2026-12-02',coffee:'x'});LOG.push({id:'wlo',ts:new Date(2026,10,28,9).getTime(),date:'11/28/2026',coffee:'x'});
   const h=brewsIn(w.w).length,st=brewStreak();LOG.length=0;LOG.push(...keep);return h===5&&st===4?true:[h,st]});ok('winter counts brews dated in the phone format',wr===true,wr);
 ok('no errors',!errs.length,errs);await b.close()})();
