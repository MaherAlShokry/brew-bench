// QA: a backup file can run script in the app. Restore (Settings) takes any bb-* key as text and any photo that starts
// with "data:image/". Two of them reach innerHTML unescaped after the restart:
//  - a custom grinder's name (bb-custom-grinders): gname() in grinderOpts (app.js:756) goes into seg() (app.js:744) as a
//    button's text, and GRINDERS[g].name goes into the calibration table's aria-label (app.js:1316). The same name can
//    also be typed in Gear (Add your grinder, 40 characters), and it syncs to the account's other devices.
//  - a roastery logo (images "logo:<roastery>"): roMark/roPlate put it in src="..." as is (beans.js:1937, 1959), so a
//    quote in it closes the attribute.
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},hasTouch:true,isMobile:true,deviceScaleFactor:2,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();
const errs=[],alerts=[];p.on('pageerror',e=>errs.push(e.message));p.on('dialog',d=>{alerts.push(d.message());d.dismiss()});
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__ran=[];window.__x=t=>{window.__ran.push(t);const d=document.createElement('div');d.textContent='Script from the backup ran: '+t;d.style.cssText='position:fixed;z-index:2147483647;left:8px;right:8px;top:'+(8+40*window.__ran.length)+'px;background:#c00;color:#fff;font:700 16px sans-serif;padding:8px';document.documentElement.append(d)}});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(1500);
// The backup someone sends you ("here are my coffees and my grinder").
const bak=await p.evaluate(()=>{const data={};for(const k of ['bb-beans','bb-log','bb-profile','bb-top3'])data[k]=localStorage.getItem(k);
  data['bb-custom-grinders']=JSON.stringify({cevil1:{custom:true,name:'Mazzer<img src=x onerror=__x("grinder")>',full:'Mazzer',type:'electric',burr:'flat',fmt:'num',sub:1,first:0,unit:'clicks',min:0,max:100,v60:50,k:30,range:'V60 50',body:0,clarity:0}});
  data['bb-mygrinders']=JSON.stringify(['zp6','cevil1']);
  return JSON.stringify({app:'brew-bench',kind:'backup',version:2,exported:new Date().toISOString(),data,images:{'logo:archers':'data:image/png;base64,AAAA" onerror="__x(\'logo\')'}})});
await p.evaluate(b=>{showTab('settings');importData(new File([b],'brew-bench-backup.json',{type:'application/json'}))},bak);
await p.waitForSelector('#ask-ok',{state:'visible'});const ld=p.waitForEvent('load',{timeout:15000});await p.click('#ask-ok');await ld;await p.waitForFunction(()=>typeof showTab==='function');await p.waitForTimeout(2500);
// The grinder shows on the Brew page; the logo on the Beans page's roasteries and the roastery's own page.
await p.evaluate(()=>{showTab('beans');BVIEW='roasteries';renderBeanViews()});await p.waitForTimeout(1500);await p.evaluate(()=>openRoaster('Archers'));await p.waitForTimeout(1500);
const r=await p.evaluate(()=>({ran:[...new Set(window.__ran)],grinderImg:!!document.querySelector('#g-grinder img[src="x"]'),logoAttr:!!document.querySelector('img[onerror]')}));
ok('restoring a backup: a grinder name with markup runs nothing (shown as text)',!r.ran.includes('grinder')&&!r.grinderImg,r);
ok('restoring a backup: a roastery logo with a quote in it runs nothing',!r.ran.includes('logo')&&!r.logoAttr,r);
await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.evaluate(()=>{showTab('gear')});await p.waitForTimeout(1500);await p.screenshot({path:'qa-hostile-backup.png'});

// Typed in by hand: Gear, Add your grinder.
const c2=await b.newContext({viewport:{width:360,height:800},serviceWorkers:'block',reducedMotion:'reduce'});const q=await c2.newPage();await q.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await q.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');window.__ran=[];window.__x=t=>{window.__ran.push(t);const d=document.createElement('div');d.textContent='Script from the backup ran: '+t;d.style.cssText='position:fixed;z-index:2147483647;left:8px;right:8px;top:'+(8+40*window.__ran.length)+'px;background:#c00;color:#fff;font:700 16px sans-serif;padding:8px';document.documentElement.append(d)}});await q.goto('http://localhost:8099/index.html');await q.evaluate(require('./seed2.cjs'));await q.reload();await q.waitForFunction(()=>typeof showTab==='function');await q.waitForTimeout(1500);
await q.evaluate(()=>{CUSTOM_G.ctyped1={custom:true,name:'<img src=x onerror=__x("typed")>',full:'x',fmt:'num',sub:1,first:0,min:0,max:100,v60:50,k:30};localStorage.setItem('bb-custom-grinders',JSON.stringify(CUSTOM_G));localStorage.setItem('bb-mygrinders',JSON.stringify(['zp6','ctyped1']))});
await q.reload();await q.waitForFunction(()=>typeof showTab==='function');await q.waitForTimeout(2000);
ok('a grinder named with markup in Gear runs nothing on the next start',!(await q.evaluate(()=>window.__ran)).length,await q.evaluate(()=>window.__ran));
ok('no alerts or page errors',!alerts.length&&!errs.length,{alerts,errs});await b.close()})();
