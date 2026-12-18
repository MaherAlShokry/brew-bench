// QA: Restore a backup made by an older version (version 1, from before photos travelled in the file; same app,
// kind and data, no "images"). applyBackup (app.js:7152) always empties the photo store (BIMG.clear) and then puts back
// only the file's photos, which a version-1 file has none of. Restoring your own older backup on the same phone wipes
// every bag photo, and the restored coffees still say they have one (img:true), so they show the empty placeholder.
// The confirm sheet only warns that recipes, log, scans and settings are replaced.
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1200);
// A bag photo on Guji Hambela.
await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=300;cv.height=400;const x=cv.getContext('2d');x.fillStyle='#c33';x.fillRect(0,0,300,400);x.fillStyle='#33c';x.fillRect(0,0,300,200);
  const b=beanById('guj1x2345');await BIMG.put(b.id,cv.toDataURL('image/png'));b.img=true;saveBeans()});
// The backup an older version made of this phone: the same data, version 1, no photos in it.
const file=await p.evaluate(()=>{const data={};for(const k of dataKeys())data[k]=localStorage.getItem(k);return JSON.stringify({app:'brew-bench',kind:'backup',version:1,exported:new Date(Date.now()-864e5).toISOString(),data},null,1)});
fs.writeFileSync('qa-old-backup.json',file);
// Wait out the app's start-up work, then restore it from Settings.
await p.waitForTimeout(3500);await p.evaluate(()=>showTab('settings'));await p.waitForTimeout(800);
await p.setInputFiles('#st-file','qa-old-backup.json');await p.waitForTimeout(900);
const ask=await p.evaluate(()=>{const d=document.querySelector('dialog[open]');return d?d.innerText.replace(/\s+/g,' '):''});
await p.evaluate(()=>{const d=document.querySelector('dialog[open]');const bt=d&&[...d.querySelectorAll('button')].find(x=>/restore/i.test(x.textContent));if(bt)bt.click()});
await p.waitForTimeout(2500);await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
const after=await p.evaluate(async()=>{const b=beanById('guj1x2345');return{bean:!!b,img:b&&b.img,photo:!!(await BIMG.get('guj1x2345'))}});
await p.evaluate(()=>openBean('guj1x2345'));await p.waitForTimeout(1500);await p.screenshot({path:'qa-restore-old-backup.png'});
ok('the older backup is offered for restore',/Restore/.test(ask),ask);
ok('after restoring it the coffee is back',after.bean,after);
ok('restoring a backup without photos keeps the photos already on the phone (Guji Hambela\'s bag photo)',after.photo,after);
ok('no page errors',!errs.length,errs);
await b.close()})();
