// Sheet headers never draw one thing over another, at the top and scrolled down: the close and tool buttons, the back
// button, the status pill, the title and the small photo pinned once the big one has scrolled away (it sat on the close
// button on a coffee with a photo). Every kind of sheet with a header, at 360 and 412 wide.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const W of [360,412]){const c=await b.newContext({viewport:{width:W,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));
  // A photo on the first coffees, one of them a calendar door's.
  await p.evaluate(async()=>{const B=JSON.parse(localStorage.getItem('bb-beans')||'[]');const db=await new Promise(ok=>{const r=indexedDB.open('bb-images',1);r.onupgradeneeded=()=>r.result.createObjectStore('img');r.onsuccess=()=>ok(r.result)});
    const cv=document.createElement('canvas');cv.width=600;cv.height=800;const g=cv.getContext('2d');g.fillStyle='#c86';g.fillRect(0,0,600,800);const u=cv.toDataURL('image/jpeg',.8);
    for(const x of B.slice(0,3)){await new Promise(ok=>{const t=db.transaction('img','readwrite');t.objectStore('img').put(u,x.id);t.oncomplete=ok});x.img=true}
    B[1].cal={id:'calx',d:3};localStorage.setItem('bb-advent',JSON.stringify([{id:'calx',name:'INSPIRATION COFFEE',roaster:'Inspiration',year:2026,n:24,g:50,ts:Date.now()}]));
    localStorage.setItem('bb-beans',JSON.stringify(B))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(800);
  const sheets=[['coffee with photo',()=>{showTab('beans');openBean(BEANS.find(b=>b.img&&!b.cal).id)}],['calendar coffee with photo',()=>{showTab('beans');const b=BEANS.find(b=>b.cal);ADVFROM=b.cal.id;openBean(b.id);VD_BACK=()=>openCal(b.cal.id)}],
    ['coffee without photo',()=>{showTab('beans');openBean(BEANS.find(b=>!b.img).id)}],['roastery',()=>{showTab('beans');openRoaster(BEANS.find(b=>b.roaster).roaster)}],
    ['roasteries',()=>{showTab('beans');openRoasters()}],['origin',()=>{showTab('beans');openOrigin(BEANS.find(b=>b.origin).origin)}],['recipe',()=>openRecipe(2)],['profile',()=>openMe()],['calendar',()=>{showTab('beans');openCal('calx')}]];
  for(const [name,fn] of sheets){try{await p.evaluate(`(${fn})()`);await p.waitForTimeout(900)}catch(e){errs.push(name+': '+e.message.slice(0,80));continue}
    const bad=new Set();
    for(const y of [0,120,260,600]){await p.evaluate(y=>{$('vd').scrollTop=y},y);await p.waitForTimeout(250);
      for(const x of await p.evaluate(()=>{const h=document.querySelector('#vd-in .vd-head');if(!h)return[];
        const els=[...h.querySelectorAll(':scope>.vd-close,:scope>.vd-back,:scope>.pill,.vd-tools>button,.bd-mini,:scope>h2,:scope>.vd-sub')].filter(e=>{const cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||+cs.opacity<.3)return false;const r=e.getBoundingClientRect();return r.width>8&&r.height>8&&!(h.classList.contains('has-photo')&&e.tagName==='H2')});
        const out=[];for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){const a=els[i].getBoundingClientRect(),q=els[j].getBoundingClientRect();
          const ox=Math.min(a.right,q.right)-Math.max(a.left,q.left),oy=Math.min(a.bottom,q.bottom)-Math.max(a.top,q.top);if(ox>2&&oy>2)out.push((els[i].className||els[i].tagName)+' × '+(els[j].className||els[j].tagName))}return out}))bad.add(x+' @'+y)}
    ok(W+'px '+name+': nothing in the header drawn over anything else',!bad.size,[...bad].slice(0,4));
    await p.evaluate(()=>openDialogs(1).forEach(d=>d.close()));await p.waitForTimeout(400)}
  await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
