// QA: on a word day, the coffee fact notification brings a different word from the word of the day that Explore's
// "Today in coffee" card shows (the card shows no separate fact on those days, so the note should be that word).
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// A word day (day number divisible by 7), counted in UTC with the phone in UTC, so time zones play no part.
let day=Math.floor(Date.UTC(2026,11,12)/864e5);while(day%7)day++;
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,timezoneId:'UTC'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.clock.install({time:new Date(day*864e5+8*36e5)});
// The Android app's notifications plugin, stubbed: what would be scheduled is kept.
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__sched=[];
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{LocalNotifications:{checkPermissions:async()=>({display:'granted'}),requestPermissions:async()=>({display:'granted'}),
    schedule:async o=>{window.__sched.push(JSON.parse(JSON.stringify(o)));return{}},cancel:async()=>{},addListener:()=>({remove(){}})}}}});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
await p.evaluate(()=>goTab('settings'));await p.waitForTimeout(800);
await p.locator('#st-learn').scrollIntoViewIfNeeded();await p.locator('#st-learn').click();await p.waitForTimeout(800);
const notes=await p.evaluate(()=>{const s=window.__sched.at(-1);return s?s.notifications.map(n=>({title:n.title,at:n.schedule.at,extra:n.extra})):[]});
const today=notes.find(n=>new Date(n.at).toISOString().slice(0,10)===new Date(day*864e5).toISOString().slice(0,10));
await p.evaluate(()=>goTab('explore'));await p.waitForTimeout(800);
const word=await p.evaluate(()=>{const w=document.querySelector('#explore .today .xh-word b');return w&&w.textContent});
const fact=await p.evaluate(()=>!!document.querySelector('#explore .today .xh-fact'));
ok('today’s fact notification is scheduled',!!today,notes.slice(0,2));
ok('on a word day Explore shows the word of the day and no other fact',!!word&&!fact,{word,fact});
ok('the fact notification on that day is the word of the day Explore shows',today&&today.title===word,{notification:today&&today.title,explore:word});
ok('no errors',!errs.length,errs);await b.close()})();
