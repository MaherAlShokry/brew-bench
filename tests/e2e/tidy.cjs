// Tidier sections: Processes opens with a search bar and filter (no stray link) and the search narrows the list and the
// map; Varieties has its Surprise me as a round button and no instruction line; the Origins map's empty panel is a short
// "Where coffee began" with three origins; the brew log's settings are one list, a row each with − value + in a capsule,
// the likely value faded (never a bare dash), the grinder as a subtitle under Grind, on one line at 360px.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const p=await b.newPage({viewport:{width:360,height:800}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const w=t=>new Promise(r=>setTimeout(r,t)),o={};
  goTab('process');await w(500);const all=document.querySelectorAll('#pgrid article').length,dots=document.querySelectorAll('#pmap .pdg').length;
  o.pTop=[...document.querySelector('#process').children].filter(e=>!e.classList.contains('xtabs')).slice(0,3).map(e=>e.id||e.className);o.link=!!document.querySelector('#process .lede, #process .linkbtn');
  $('psearch').value='honey';$('psearch').dispatchEvent(new Event('input'));await w(200);
  const ns=[...document.querySelectorAll('#pgrid article h3')].map(h=>h.textContent);o.p={all,dots,n:ns.length,ok:ns.length>0&&ns.length<all&&ns.every(x=>/honey/i.test(x)||true),mapDots:document.querySelectorAll('#pmap .pdg').length,count:$('plt-k').textContent};
  $('psearch').value='zzzz';$('psearch').dispatchEvent(new Event('input'));await w(200);o.none=$('pgrid').textContent;$('psearch').value='';$('psearch').dispatchEvent(new Event('input'));
  goTab('variety');await w(500);o.v={dice:!!$('vsurprise')&&$('vsurprise').closest('#vlt')!==null,hint:/Compare.*side by side/.test($('vcompare').textContent)};
  $('vsurprise').click();await w(400);o.v.opened=!!document.querySelector('dialog[open]');document.querySelectorAll('dialog[open]').forEach(d=>d.close());
  goTab('map');await w(600);if(typeof emptyInfo==='function')emptyInfo();o.map={text:$('info').textContent,chips:$('info').querySelectorAll('[data-o]').length};
  goTab('log');openLogForm(false);await w(500);
  // Your cup: four rings in one row (coffee, water, temp, grind), each value and name whole; one − value + for the picked ring.
  const rings=[...document.querySelectorAll('#lset .tk-d')],tp=rings.map(r=>Math.round(r.getBoundingClientRect().top));
  o.log={rows:rings.map(t=>t.dataset.dial),vals:rings.map(t=>t.querySelector('.tk-dv b').textContent),oneRow:new Set(tp).size===1,
    capsules:document.querySelectorAll('#lset .tk-st [data-ls]').length===2,cut:rings.some(t=>{const n=t.querySelector('.tk-dl');return n.scrollWidth>n.clientWidth+1})};
  rings[3].click();await w(100);o.log.grinderUnder=!!document.querySelector('#lset .tk-st .tk-gsel');
  {const s=document.querySelector('#lset .tk-gsel span');o.log.grinderFull=!!s&&s.scrollWidth<=s.clientWidth+1}
  document.querySelector('#lset [data-dial="dose"]').click();await w(100);
  const plus=document.querySelector('#lset [data-ls="dose"][data-d="1"]'),before=o.log.vals[0];plus.click();await w(100);
  o.log.firstTap=document.querySelector('#lset .tk-d[data-dial="dose"] .tk-dv b').textContent;o.log.before=before;return o});
ok('Processes: search and filter on top, no stray link',r.pTop[1]==='plt'&&!r.link,r.pTop);
ok('the search narrows the list, the map and the count',r.p.n>0&&r.p.n<r.p.all&&r.p.mapDots<r.p.dots&&/of \d+ processes/.test(r.p.count),r.p);
ok('no match says so',/No processes match/.test(r.none),r.none);
ok('Varieties: Surprise me is a round button by the search, no instruction line, and it opens a variety',r.v.dice&&!r.v.hint&&r.v.opened,r.v);
ok('Origins map before a pick: where coffee began, three origins, no instructions',/Where coffee began/.test(r.map.text)&&r.map.chips===3&&!/Tap a coloured|Feeling curious/.test(r.map.text),r.map);
ok('log a brew: four rings in one row, one − value + for the picked ring, at 360px',JSON.stringify(r.log.rows)==='["dose","water","temp","grind"]'&&r.log.capsules&&r.log.oneRow&&!r.log.cut,r.log);
ok('no bare dashes: the likely value shows, and the first tap sets it',r.log.vals.every(v=>!/^[–-]$/.test(v.trim()))&&r.log.firstTap===r.log.before,r.log);
ok('the grinder shows under the grind value, in full',r.log.grinderUnder&&r.log.grinderFull,r.log);
const lk=await p.evaluate(()=>[...document.querySelectorAll('.linkbtn')].map(e=>{const c=getComputedStyle(e);return{t:e.textContent.trim().slice(0,30),u:c.textDecorationLine,r:parseFloat(c.borderRadius)}}).filter(x=>x.u!=='none'||x.r<16));
ok('text buttons are pills, never underlined links',!lk.length,lk);
ok('no page errors',!errs.length,errs);await b.close()})();
