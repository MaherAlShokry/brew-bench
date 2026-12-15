// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// The test app (tools/build.py --app --test): it opens on the demo bench with a word on what it is, keeps nothing in the
// cloud, and takes in a backup made in the real app (Settings, Back up) so you can test with your own coffees.
const {chromium}=require('playwright');const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
(async()=>{const root=path.resolve(__dirname,'../..'),site=path.join(__dirname,'out','testapp-www');
execFileSync('python3',[path.join(root,'tools/build.py'),'--app','--test','--site',site],{cwd:root,stdio:'ignore'});
// The build left the website's index.html as it was.
ok('the website build is not the test app',!fs.readFileSync(path.join(root,'index.html'),'utf8').includes('window.BB_TEST=true'));
const b=await chromium.launch();
// 1. The real app with your coffees: a backup.
const ca=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const a=await ca.newPage();
await a.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await a.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await a.goto('http://localhost:8099/index.html');await a.evaluate(require('./seed2.cjs'));
await a.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));B[0].name='My Real Coffee';localStorage.setItem('bb-beans',JSON.stringify(B))});await a.reload();await a.waitForTimeout(1500);
const [dl]=await Promise.all([a.waitForEvent('download'),a.evaluate(()=>exportData())]);const file=path.join(__dirname,'out','testapp-backup.json');await dl.saveAs(file);
ok('a backup from the real app',fs.statSync(file).size>1000);
// 2. The test app, served from its own build.
const cb=await b.newContext({viewport:{width:390,height:844}});const T={html:'text/html',js:'text/javascript',css:'text/css',json:'application/json',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webp:'image/webp',jpg:'image/jpeg'};
const net=[];await cb.route('**/*',r=>{const u=new URL(r.request().url());if(u.host!=='test.local'){net.push(u.host);return r.abort()}
  const f=path.join(site,u.pathname==='/'?'index.html':decodeURIComponent(u.pathname));if(!fs.existsSync(f))return r.fulfill({status:404,body:''});
  return r.fulfill({body:fs.readFileSync(f),contentType:T[f.split('.').pop()]||'application/octet-stream'})});
const t=await cb.newPage();const errs=[];t.on('pageerror',e=>errs.push(e.message));await t.goto('http://test.local/index.html');await t.waitForTimeout(3500);
ok('first open: it says it is the test app',await t.evaluate(()=>document.querySelector('#selsheet[open] #sel-title')?.textContent)==='This is Brew Bench Test');
ok('first open: the demo bench',await t.evaluate(()=>BEANS.some(b=>b.name==='Guji Hambela')&&LOG.length>0));
ok('no cloud database',await t.evaluate(()=>SYNC_DB===''));
const [fc]=await Promise.all([t.waitForEvent('filechooser'),t.click('#ask-ok')]);await fc.setFiles(file);await t.waitForTimeout(800);
ok('it asks before replacing the demo',/Restore this backup/.test(await t.evaluate(()=>document.querySelector('#sel-title')?.textContent||'')));
await Promise.all([t.waitForNavigation(),t.click('#ask-ok')]);await t.waitForFunction(()=>window.BEANS_OK&&BEANS.some(b=>b.name==='My Real Coffee'),null,{timeout:15000}).catch(()=>{});await t.waitForTimeout(300);
ok('your coffees are in the test app',await t.evaluate(()=>BEANS.some(b=>b.name==='My Real Coffee')));
ok('the welcome is not shown again',await t.evaluate(()=>!document.querySelector('#selsheet[open]')));
ok('nothing sent outside the app',!net.length,[...new Set(net)]);
ok('no page errors',!errs.length,errs);await b.close()})();
