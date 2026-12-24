// QA: Back up then Restore on another phone loses the logo of any roastery whose name has a full stop ("St. Ali",
// "Proud Mary Coffee Co."): the file holds it, but the restore drops it without a word.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const fs=require('fs');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const phone=async()=>{const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,acceptDownloads:true});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));return{p,errs}};
const A=await phone();
await A.p.goto('http://localhost:8099/index.html');await A.p.evaluate(require('./seed2.cjs'));await A.p.reload();
await A.p.evaluate(()=>goTab('beans'));await A.p.waitForFunction(()=>window.BEANS_OK&&typeof setRoLogo==='function');
await A.p.evaluate(async()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d');g.fillStyle='#a33';g.fillRect(0,0,32,32);const u=c.toDataURL('image/png');
  await BIMG.put('guj1x2345',u);await setRoLogo('Archers',u);await setRoLogo('St. Ali',u);await setRoLogo('Proud Mary Coffee Co.',u)});
await A.p.evaluate(()=>goTab('settings'));await A.p.waitForTimeout(800);
const [dl]=await Promise.all([A.p.waitForEvent('download'),A.p.locator('#st-export').click()]);const f=require('path').resolve('qa-bakdotlogo.json');await dl.saveAs(f);
const file=JSON.parse(fs.readFileSync(f,'utf8')),inFile=Object.keys(file.images||{});
ok('the backup file holds every photo and logo',['guj1x2345','logo:archers','logo:st. ali','logo:proud mary coffee co.'].every(k=>inFile.includes(k)),inFile);
// A fresh phone restores it through Settings, Restore.
const B=await phone();await B.p.goto('http://localhost:8099/index.html');await B.p.evaluate(()=>goTab('settings'));await B.p.waitForTimeout(1000);
await B.p.locator('#st-file').setInputFiles(f);await B.p.locator('dialog[open] button',{hasText:'Restore'}).last().click();
await B.p.waitForEvent('load');await B.p.waitForTimeout(1500);await B.p.evaluate(()=>goTab('beans'));await B.p.waitForFunction(()=>window.BEANS_OK);
const back=await B.p.evaluate(async()=>Object.keys(await BIMG.all()).sort());
ok('the restore brings back the coffee photo and a plain roastery logo',back.includes('guj1x2345')&&back.includes('logo:archers'),back);
ok('and the logos of roasteries with a full stop in the name',back.includes('logo:st. ali')&&back.includes('logo:proud mary coffee co.'),back);
ok('no errors',!A.errs.length&&!B.errs.length,A.errs.concat(B.errs));await b.close()})();
