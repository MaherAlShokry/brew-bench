// QA (#503): a page opened from a sheet forgets the sheet. Back from it goes straight to the page that was under the
// sheet, as if the sheet had never been open, so Back is no longer "one step at a time".
//  - Explore › Varieties › Geisha (sheet) › Ethiopia (sheet) › "See it on the map" › Back: lands on Varieties, both
//    sheets gone (beans.js:2225, `d.close();showTab('map')`).
//  - Beans › Search everything (sheet) › Varieties › Back: lands on Beans, the search gone (app.js:7826, `d.close();showTab(...)`).
// Checked with the browser's Back (page.goBack) and with the app's own Android back (window.bbBack, as MainActivity calls it).
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const errs=[];
for(const how of ['page.goBack','Android back']){
const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
await c.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openBean==='function');await p.waitForTimeout(1500);
const settle=async()=>{await p.waitForTimeout(300);await p.waitForFunction(()=>!document.querySelector('dialog.closing,dialog.dlg-pre,.sliding,.going'),null,{timeout:4000}).catch(()=>{});await p.waitForTimeout(700)};
const where=()=>p.evaluate(()=>({page:curSec().id,sheets:openDialogs().map(d=>(d.querySelector('[id$=title]')||{}).textContent.trim())}));
// a real finger tap on the first visible match (in the open sheet if there is one)
const tap=async(sel,re)=>{const xy=await p.evaluate(([sel,re])=>{const d=openDialogs().pop();const l=[...(d||document).querySelectorAll(sel)].filter(e=>e.getClientRects().length&&new RegExp(re).test((e.getAttribute('aria-label')||e.textContent).trim()));const e=l[0];if(!e)return null;
  e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},[sel,re||'']);if(!xy)throw new Error('not found: '+sel+' '+re);await p.waitForTimeout(250);await p.touchscreen.tap(xy[0],xy[1]);await settle()};
const back=async()=>{if(how==='page.goBack')await p.goBack();else{const r=await p.evaluate(()=>window.bbBack());if(r!==true)await p.goBack()}await settle()};
// 1: origin sheet › See it on the map
await tap('[data-bn=explore]');await tap('button','Varieties');await tap('.vopen','^Geisha');await tap('.vx-gt','^Ethiopia$');
const before=await where();await tap('#og-map');const onMap=await where();
await back();const b1=await where();if(how==='Android back')await p.screenshot({path:'sheetpage-back-map.png'});
ok(how+': origin sheet › map › Back returns to the origin sheet ('+before.sheets.join(' › ')+')',onMap.page==='map'&&b1.sheets.length===before.sheets.length&&b1.sheets.at(-1)===before.sheets.at(-1),{before,onMap,afterBack:b1});
// 2: search sheet › a page
await p.evaluate(()=>{for(let i=0;i<3;i++)openDialogs(true).forEach(d=>d.close())});await settle();
await tap('[data-bn=beans]');const xy=await p.evaluate(()=>{const r=document.querySelector('.ab-search').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]});await p.touchscreen.tap(xy[0],xy[1]);await settle();
const s0=await where();await tap('#vd [data-gt]','^Varieties');const s1=await where();await back();const s2=await where();
ok(how+': Search everything › Varieties › Back returns to the search',s1.page==='variety'&&s2.sheets.includes('Search everything'),{before:s0,onPage:s1,afterBack:s2});
await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
