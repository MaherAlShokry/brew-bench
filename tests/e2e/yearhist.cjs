// Year in coffee keeps every year: a button for each year with coffees or cups, the card switching to it; a year that's
// over is saved (bb-yearly), so deleting its coffees later leaves its card as it was; and in early January, before the
// new year has anything in it, the card opens on last year rather than vanishing.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
// Two coffees and three brews moved to the year before; anything dated after `upTo` moved back into this year.
const prep=upTo=>{const cy=new Date().getFullYear(),py=cy-1,lim=Date.parse(upTo||'9999-01-01'),back=t=>t>=lim?Date.parse((cy-1)+'-11-20T09:00'):t;
  const B=JSON.parse(localStorage.getItem('bb-beans'));B.forEach(x=>{x.ts=back(x.ts);if(x.tried&&Date.parse(x.tried)>=lim)x.tried=(cy-1)+'-11-20';(x.cups||[]).forEach(c=>c.ts=back(c.ts))});
  B.slice(-2).forEach((x,i)=>{x.tried=(upTo?py-1:py)+'-0'+(i+3)+'-12';x.ts=Date.parse(x.tried)});localStorage.setItem('bb-beans',JSON.stringify(B));
  const L=JSON.parse(localStorage.getItem('bb-log'));L.forEach(l=>{if(l.ts&&l.ts>=lim){l.ts=back(l.ts);l.date=''}});L.slice(-3).forEach((l,i)=>{l.ts=Date.parse((upTo?py-1:py)+'-04-1'+i+'T09:00');l.date=''});localStorage.setItem('bb-log',JSON.stringify(L))};
const open=async(p,tick)=>{await p.evaluate(()=>{location.hash='#beans'});await tick(2500);const y=p.locator('#bg-yic .yic');await y.waitFor({timeout:8000});return y};
{const p=await b.newPage({viewport:{width:390,height:844}});const errs=[];p.on('pageerror',e=>errs.push(e.message));const tick=t=>p.waitForTimeout(t);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.evaluate(prep);await p.reload();await tick(1500);
await open(p,tick);const cy=await p.evaluate(()=>new Date().getFullYear()),py=cy-1;
const yrs=await p.locator('#bg-yic [data-yy]').allTextContents();
ok('a button for this year and last year, this year shown',yrs.join()===cy+','+py&&(await p.locator('#bg-yic .yc-cup>i').textContent())===String(cy),yrs);
await p.locator('#bg-yic [data-yy="'+py+'"]').click();await tick(400);
const last=await p.evaluate(()=>({h:document.querySelector('#bg-yic .yc-cup>i').textContent,n:document.querySelector('#bg-yic .yc-n').textContent,strip:document.querySelector('#bg-yic .yc-strip').innerText.replace(/\s+/g,' '),
  pressed:document.querySelector('#bg-yic [aria-pressed="true"]').textContent,line:(document.querySelector('#bg-yic .yic-line small')||{}).textContent||''}));
ok('last year’s card: its cups, coffees and taste',last.h===String(py)&&last.n==='3'&&/^2 coffees/.test(last.strip)&&last.pressed===String(py)&&last.line==='Your taste in '+py,last);
const snap=await p.evaluate(()=>JSON.parse(localStorage.getItem('bb-yearly')||'{}'));
ok('the year that is over is saved',!!snap[py]&&snap[py].n===2&&snap[py].cups===3&&!snap[cy],Object.keys(snap));
// Delete last year's coffees: its card stays as it was, its best coffee shown but no longer opening.
await p.evaluate(py=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-beans',JSON.stringify(B.filter(x=>!(x.tried||'').startsWith(py+''))))},py);
await p.reload();await tick(1500);await open(p,tick);
const has=await p.locator('#bg-yic [data-yy="'+py+'"]').count();if(has){await p.locator('#bg-yic [data-yy="'+py+'"]').click();await tick(400)}
const kept=await p.evaluate(()=>({h:document.querySelector('#bg-yic .yc-cup>i').textContent,strip:document.querySelector('#bg-yic .yc-strip').innerText.replace(/\s+/g,' '),fav:(document.querySelector('#bg-yic .yfav')||{}).tagName||''}));
ok('deleting its coffees leaves last year’s card as saved',has&&kept.h===String(py)&&/^2 coffees/.test(kept.strip)&&kept.fav==='DIV',kept);
ok('no page errors',!errs.length,errs);await p.close()}
// Early January: the new year has nothing yet, so the card opens on the year just gone, with every year still there.
{const ctx=await b.newContext({viewport:{width:390,height:844}});const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const ny=new Date().getFullYear()+1,at=ny+'-01-05T10:00:00';await p.clock.install({time:new Date(at)});const tick=t=>p.clock.runFor(t);
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.evaluate(prep,ny+'-01-01T00:00:00');await p.reload();await tick(1500);
await open(p,tick);
const j=await p.evaluate(()=>({h:document.querySelector('#bg-yic .yc-cup>i').textContent,yrs:[...document.querySelectorAll('#bg-yic [data-yy]')].map(x=>x.textContent),snap:Object.keys(JSON.parse(localStorage.getItem('bb-yearly')||'{}'))}));
ok('on 5 January the card shows last year, and both past years are saved',j.h===String(ny-1)&&j.yrs.join()===(ny-1)+','+(ny-2)&&j.snap.includes(String(ny-1))&&j.snap.includes(String(ny-2)),j);
ok('no page errors (January)',!errs.length,errs);await ctx.close()}
await b.close()})();
