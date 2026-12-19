// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// The log's CSV export: a coffee name or note that starts with = + - @ must not open as a live formula in Excel or
// Sheets (=HYPERLINK(...) would become a clickable link); quotes, commas and newlines stay inside their cell.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:390,height:844},acceptDownloads:true});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.waitForTimeout(1500);
await p.evaluate(()=>{const now=Date.now();
  LOG.unshift({id:'cf1',ts:now,date:'1 Dec',coffee:'=HYPERLINK("http://evil.example","Ethiopia")',settings:'15g : 250g',stars:4,notes:'+cmd|"/c calc"!A1'},
              {id:'cf2',ts:now-1000,date:'2 Dec',coffee:'Kenya, "AA"',settings:'15g : 250g',stars:3,notes:'line one\nline two, with "quotes"'});
  save('bb-log',LOG);goTab('log');renderLog()});await p.waitForTimeout(800);
const [dl]=await Promise.all([p.waitForEvent('download'),p.evaluate(()=>$('l-csv').click())]);
const file=require('path').join(process.cwd(),'csvformula.csv');await dl.saveAs(file);const txt=require('fs').readFileSync(file,'utf8').replace(/^﻿/,'');
// A small CSV reader: quoted cells, doubled quotes, newlines inside quotes.
const rows=[];{let row=[],cell='',q=false;for(let i=0;i<txt.length;i++){const c=txt[i];
  if(q){if(c==='"'){if(txt[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
  else if(c==='"')q=true;else if(c===','){row.push(cell);cell=''}else if(c==='\r'){}else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=''}else cell+=c}
  row.push(cell);rows.push(row)}
const cells=rows.slice(1).flat();
ok('two brews plus a header',rows.length===3,rows.length);
ok('commas, quotes and newlines stay in one cell',cells.includes('Kenya, "AA"')&&cells.includes('line one\nline two, with "quotes"'),rows[2]);
const live=cells.filter(c=>/^[=+\-@\t\r]/.test(c));
ok('no cell opens as a formula in a spreadsheet',!live.length,live);
ok('the coffee name is still readable',cells.some(c=>c.includes('HYPERLINK("http://evil.example","Ethiopia")')),rows[1]);
ok('no page errors',!errs.length,errs);await b.close()})();
