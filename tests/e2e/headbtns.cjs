// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Sheet header buttons and the profile (owner, Dec 22):
// 1. In a season, every sheet's round top buttons are a dark glass disc with a cream icon (Advent, What did you taste?,
//    Trophies, Search kept a dark icon on the dark disc: contrast about 1.1).
// 2. Advent with its photo: the season pill sits on the buttons' line, below the status bar like them (it sat 32px higher).
// 3. Your profile: Edit is a round pencil right beside the close button, the same disc; its figures' icons are all solid;
//    the taste origin tile is back to 150px.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const lum=c=>{const m=c.match(/[\d.]+/g).map(Number);const v=c.startsWith('color(')?m.slice(0,3).map(x=>x*255):m.slice(0,3);const f=x=>{x/=255;return x<=.03928?x/12.92:Math.pow((x+.055)/1.055,2.4)};return .2126*f(v[0])+.7152*f(v[1])+.0722*f(v[2])};
const cr=(a,c)=>{const A=lum(a),C=lum(c);return (Math.max(A,C)+.05)/(Math.min(A,C)+.05)};
const errs=[];
for(const [mode,ui] of [['light',{vibe:'seasons',season:'winter'}],['dark',{vibe:'seasons',season:'autumn'}],['light',{vibe:'plain'}]]){const tag=mode+' '+(ui.season||ui.vibe);
  const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(([m,u])=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',m);localStorage.setItem('bb-ui',JSON.stringify(u))},[mode,ui]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
  await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));localStorage.setItem('bb-advent',JSON.stringify([{id:'cfcal1',name:'Inspiration coffee',roaster:'Roaster',year:2026,n:24,g:50}]));B.forEach((x,i)=>{x.cal={id:'cfcal1',d:i+1}});localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.evaluate(()=>document.documentElement.style.setProperty('--cut-top','32px'));
  const btns=()=>p.evaluate(()=>[...document.querySelectorAll('#vd .vd-head :is(.vd-close,.vd-tool)')].filter(e=>e.getClientRects().length).map(e=>{const cs=getComputedStyle(e),q=e.getBoundingClientRect();return {bg:cs.backgroundColor,col:cs.color,cy:Math.round(q.top+q.height/2)}}));
  const shut=async()=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(400)};
  for(const [name,open] of [['Advent',"openCal('cfcal1')"],['What did you taste?',"openNotesPicker(null,{pre:[],done:()=>{}})"],['Trophies','openTrophies()'],['Search','openSearch()']]){
    await p.evaluate(open);await p.waitForTimeout(800);const r=await btns();const low=r.filter(x=>cr(x.bg,x.col)<4.5);
    ok(tag+': '+name+' top buttons have a clear icon on their disc',r.length>0&&!low.length,low);await shut()}
  await p.evaluate(async()=>{const cv=document.createElement('canvas');cv.width=800;cv.height=600;const x=cv.getContext('2d');x.fillStyle='#5f7684';x.fillRect(0,0,800,600);await BIMG.put('cfcal1',cv.toDataURL('image/jpeg'));CALS[0].img=true;saveCals();openCal('cfcal1')});await p.waitForTimeout(900);
  const pill=await p.evaluate(()=>{const q=document.querySelector('#vd .ab-ssn').getBoundingClientRect();return Math.round(q.top+q.height/2)}),bb=await btns();
  ok(tag+': Advent season pill on the buttons\u2019 line, below the status bar',bb.length&&bb.every(x=>Math.abs(x.cy-pill)<=1)&&pill>32,{pill,bb:bb.map(x=>x.cy)});await shut();
  await p.evaluate(()=>{document.documentElement.style.removeProperty('--cut-top');openMe()});await p.waitForTimeout(1100);
  const me=await p.evaluate(()=>{const e=document.querySelector('#vd .mx-edit'),x=document.querySelector('#vd .me-x'),a=e.getBoundingClientRect(),q=x.getBoundingClientRect(),ce=getComputedStyle(e),cx=getComputedStyle(x);
    return {round:Math.round(a.width)===40&&Math.round(a.height)===40&&ce.borderRadius==='50%',row:Math.abs(a.top-q.top)<1,gap:Math.round(q.left-a.right),same:ce.backgroundColor===cx.backgroundColor&&ce.color===cx.color,pencil:!!e.querySelector('svg.sxi'),name:e.textContent.trim(),
      icons:[...document.querySelectorAll('#vd .me-nums i svg')].map(s=>s.classList.contains('sxi'))}});
  ok(tag+': profile Edit is a round pencil beside close, the same disc, named "Edit profile"',me.round&&me.row&&me.gap>=4&&me.gap<=12&&me.same&&me.pencil&&me.name==='Edit profile',me);
  ok(tag+': profile figures all use solid icons',me.icons.length===4&&me.icons.every(Boolean),me.icons);
  const tb=await p.evaluate(async()=>{const t=document.querySelector('#vd [data-mxt="taste"]');if(t)t.click();await new Promise(r=>setTimeout(r,400));const o=document.querySelector('#vd .tb-o');return o&&Math.round(o.getBoundingClientRect().height)});
  ok(tag+': taste origin tile back to 150px',tb===150,tb);
  await c.close()}
ok('no page errors',errs.length===0,errs);
await b.close()})();
