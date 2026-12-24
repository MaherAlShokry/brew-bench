// #223: two costs that were paid on every frame of every animation and on every background check, app-wide:
//  - Varieties pictures stayed watched (IntersectionObserver) after they were drawn: 167 cards checked each frame;
//  - the sheets, pages and tabs were live getElementsBy… lists, rebuilt by walking the whole page after any change,
//    and "is a sheet open?" is asked many times a second.
// Once the app has settled, the Varieties picture watcher holds nothing that is already drawn, the whole app watches
// fewer than 100 elements, and the three lists are plain lists that hold every sheet, page and tab.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,serviceWorkers:'block'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
// Count what each IntersectionObserver watches, and remember which function made it.
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');const IO=window.IntersectionObserver;window.__io=[];
  window.IntersectionObserver=function(cb,o){const io=new IO(cb,o);const rec={set:new Set(),by:(new Error().stack||'').split('\n').slice(2,3).join('')};window.__io.push(rec);
    const ob=io.observe.bind(io),un=io.unobserve.bind(io),dc=io.disconnect.bind(io);
    io.observe=t=>{rec.set.add(t);ob(t)};io.unobserve=t=>{rec.set.delete(t);un(t)};io.disconnect=()=>{rec.set.clear();dc()};return io};
  window.IntersectionObserver.prototype=IO.prototype});
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
await p.evaluate(()=>showTab('variety'));await p.waitForTimeout(1200);await p.evaluate(()=>showTab('recipes'));
// Quiet time for the background queue to draw every picture.
await p.waitForFunction(()=>{const g=document.getElementById('vgrid');return g&&g.querySelectorAll('img').length&&!g.querySelectorAll('img[data-vp]').length},null,{timeout:30000}).catch(()=>{});
await p.waitForTimeout(800);
const r=await p.evaluate(()=>{const g=document.getElementById('vgrid');const vp=window.__io.filter(x=>/vHydrate/.test(x.by));
  return {pics:g?g.querySelectorAll('img').length:0,waiting:g?g.querySelectorAll('img[data-vp]').length:-1,
    drawnWatched:vp.reduce((s,x)=>s+[...x.set].filter(t=>!t.dataset.vp).length,0),total:window.__io.reduce((s,x)=>s+x.set.size,0),
    lists:[Array.isArray(DIALOGS),Array.isArray(SECS),Array.isArray(TABS)],
    dialogs:[DIALOGS.length,document.getElementsByTagName('dialog').length],secs:[SECS.length,document.querySelector('main').getElementsByTagName('section').length],
    tabs:[TABS.length,document.getElementsByClassName('tab').length]}});
ok('Varieties pictures are all drawn in quiet time',r.pics>0&&r.waiting===0,r);
ok('no drawn Varieties picture is still watched',r.drawnWatched===0,r.drawnWatched);
ok('the whole app watches fewer than 100 elements',r.total<100,r.total);
ok('sheets, pages and tabs are plain lists',r.lists.every(Boolean),r.lists);
ok('the lists hold every sheet, page and tab',r.dialogs[0]===r.dialogs[1]&&r.secs[0]===r.secs[1]&&r.tabs[0]===r.tabs[1],r);
// "Is a sheet open?" still answers right through an open and a close.
const st=await p.evaluate(async()=>{const a=anyOpen();openTimer(0);await new Promise(r=>setTimeout(r,600));const b=anyOpen()&&openDialogs().some(d=>d.id==='timer');$('timer').close();await new Promise(r=>setTimeout(r,600));return [a,b,anyOpen()]});
ok('anyOpen follows a sheet opening and closing',!st[0]&&st[1]&&!st[2],st);
ok('no errors',!errs.length,errs);await b.close()})();
