// QA (#503): Back up and Restore through Settings, as a person would. A backup saved, the data wiped and the file restored
// brings back every coffee, brew, recipe, setting and photo; restoring over other data replaces it; a broken file is
// refused with a clear message and changes nothing.
// Output (screenshots, the backup file) goes to out/, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const fs=require('fs');const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce',acceptDownloads:true});let p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__toasts=[];addEventListener('DOMContentLoaded',()=>{const t=document.getElementById('toast');if(t)new MutationObserver(()=>{if(t.textContent.trim())__toasts.push(t.textContent.trim())}).observe(t,{childList:true,subtree:true,characterData:true})})});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// Photos for two coffees and a diary entry, like ones taken in the app.
await p.evaluate(async()=>{const pic=col=>{const c=document.createElement('canvas');c.width=c.height=120;const x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,120,120);return c.toDataURL('image/jpeg',.8)};
  await BIMG.put(BEANS[0].id,pic('#7a4524'));BEANS[0].img=true;await BIMG.put(BEANS[2].id,pic('#2f5d3a'));BEANS[2].img=true;await BIMG.put('dy:dya1',pic('#aa3355'));saveBeans()});
await p.waitForTimeout(500);
const snap=()=>p.evaluate(async()=>{const d={};for(const k of dataKeys())d[k]=localStorage.getItem(k);const im=await BIMG.all();const i={};for(const k in im)if(!/^stamp:|#/.test(k))i[k]=im[k].length+':'+im[k].slice(-40);return{d,i,beans:BEANS.length,log:LOG.length}});
// The app notes each new photo's colours for the scanner (bb-romem) a moment after it is saved: the file is made once it has.
await p.evaluate(()=>roLearnGallery());await p.waitForFunction(()=>BEANS.filter(b=>b.img&&b.roaster).every(b=>RMEM.v[b.id])&&JSON.stringify(RMEM)===localStorage.getItem('bb-romem'),null,{timeout:20000});
const S0=await snap();
const openSettings=async()=>{await p.evaluate(()=>showTab('settings'));await p.waitForSelector('#st-export',{state:'attached'});await p.evaluate(()=>document.getElementById('st-export').scrollIntoView({block:'center'}));await p.waitForTimeout(500)};
// 1. Back up.
await openSettings();
const [dl]=await Promise.all([p.waitForEvent('download',{timeout:15000}),p.click('#st-export')]);
const file='qa-backup.json';await dl.saveAs(file);const J=JSON.parse(fs.readFileSync(file,'utf8'));
// What a restore must bring back is what the file holds (the app may still have been saving, e.g. the scanner's memory, when S0 was read).
S0.d=Object.assign({},J.data);
ok('Back up saves a file with the data and the photos',J.app==='brew-bench'&&Object.keys(J.images||{}).filter(k=>!/^stamp:|#/.test(k)).length===Object.keys(S0.i).length,{images:Object.keys(J.images||{})});
const restore=async(f)=>{await openSettings();const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('#st-import')]);await fc.setFiles(f);
  const asked=await p.waitForSelector('#selsheet[open] #ask-ok',{timeout:5000}).then(()=>true,()=>false);if(!asked)return false;
  await p.screenshot({path:'qa-restore-ask.png'});await Promise.all([p.waitForEvent('load',{timeout:15000}),p.click('#selsheet[open] #ask-ok')]);await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);return true};
// 2. A new phone (nothing saved), then restore there. (Clearing storage under the running app isn't a fair wipe: it
// writes its lists back as the page unloads.)
const p0=p;p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p0.close();
await c.clearCookies();await p.goto('http://localhost:8099/index.html');await p.evaluate(async()=>{localStorage.clear();await BIMG.clear()});await p.close();
p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1000);
const W=await p.evaluate(()=>({beans:BEANS.length,log:LOG.length}));
ok('wiped: the app is empty',W.beans===0&&W.log===0,W);
ok('restore after a wipe: asks first',await restore(file));
const S1=await snap();
// (bb-logname is a one-time migration flag the app sets 3 s after it opens, so it can land on either side.)
const diff=(a,b)=>Object.keys({...a,...b}).filter(k=>k!=='bb-logname'&&a[k]!==b[k]);
ok('restore after a wipe: every coffee and brew is back',S1.beans===S0.beans&&S1.log===S0.log,{before:[S0.beans,S0.log],after:[S1.beans,S1.log]});
ok('restore after a wipe: every saved list and setting is back as it was',!diff(S0.d,S1.d).length,diff(S0.d,S1.d));
ok('restore after a wipe: every photo is back',!diff(S0.i,S1.i).length,diff(S0.i,S1.i));
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(1500);
ok('restore after a wipe: the coffee page shows its photo again',await p.evaluate(()=>!!document.querySelector('dialog[open] img[src^="data:"],dialog[open] img[src^="blob:"]')));
await p.screenshot({path:'qa-restore-photo.png'});await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(400);
// 3. Restore over other data: a coffee and a photo added since are replaced by the backup.
await p.evaluate(async()=>{BEANS.unshift(Object.assign({},BEANS[1],{id:'tmp1x2345',name:'Made Up Lot 7',img:true}));saveBeans();const c=document.createElement('canvas');c.width=c.height=40;await BIMG.put('tmp1x2345',c.toDataURL())});
ok('restore over other data: asks first',await restore(file));
const S2=await snap();
ok('restore over other data: the data is the backup\'s, nothing more, nothing less',!diff(S0.d,S2.d).length&&!diff(S0.i,S2.i).length,{lists:diff(S0.d,S2.d),photos:diff(S0.i,S2.i)});
// 4. Broken files: a cut-off file, someone else's JSON, and a backup whose coffee list is damaged.
const bad=[['qa-bad-cut.json',fs.readFileSync(file,'utf8').slice(0,5000)],['qa-bad-other.json',JSON.stringify({hello:1})],
  ['qa-bad-inner.json',JSON.stringify(Object.assign({},J,{data:Object.assign({},J.data,{'bb-beans':J.data['bb-beans'].slice(0,300)})}))]];
for(const [f,t] of bad){fs.writeFileSync(f,t);await p.evaluate(()=>{__toasts.length=0});
  const asked=await restore(f);
  const msg=asked?'':await p.evaluate(()=>__toasts.join(' | '));
  if(f==='qa-bad-cut.json')await p.screenshot({path:'qa-restore-bad.png'});
  if(asked&&f==='qa-bad-inner.json'){await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(800);await p.screenshot({path:'qa-restore-badinner.png'})}
  const S=await snap();
  ok('broken file ('+f+'): refused with a clear message, before asking to replace anything',!asked&&/isn.t a Brew Bench backup|damaged|broken|can.t be read/i.test(msg),{asked,msg});
  ok('broken file ('+f+'): every coffee, brew and photo is still there',S.beans===S0.beans&&S.log===S0.log&&!diff(S0.i,S.i).length,{beans:S.beans,log:S.log});
  if(asked){await restore(file)}}
ok('no page errors',!errs.length,errs);
await b.close()})();
