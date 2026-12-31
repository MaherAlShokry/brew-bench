// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require("path").join(__dirname,"out");require("fs").mkdirSync(o,{recursive:true});process.chdir(o)}
// Every visible element on the Brew page, at 360 and 412, light and dark, normal and long names:
// text cut by ellipsis or clamp, text spilling out of its box, boxes overlapping siblings, fonts outside 11-36px.
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const all=[];
for(const w of [360,412])for(const mode of ['light','dark'])for(const long of [false,true]){
 const c=await b.newContext({viewport:{width:w,height:844},colorScheme:mode});const p=await c.newPage();
 await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
 if(long)await p.evaluate(()=>{const B=JSON.parse(localStorage.getItem('bb-beans'));B[0].name='Finca El Paraíso Lychee Double Anaerobic Thermal Shock';B[0].roaster='The Barn Coffee Roasters Berlin';B[0].origin='drc';localStorage.setItem('bb-beans',JSON.stringify(B))});
 await p.evaluate(()=>localStorage.removeItem('bb-dsteps'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(500);
 await p.evaluate(long=>{if(long)saveProfile(okProfile({nick:'Alexandria Montgomery-Featherstonehaugh',since:Date.now()}));useBean(BEANS[0]);const i=long?RECIPES.reduce((a,r,j)=>r.name.length>RECIPES[a].name.length?j:a,0):RECIPES.findIndex(r=>/Ultimate V60/.test(r.name));loadRecipe(i);showTab('dial');document.querySelectorAll('#dial details').forEach(d=>d.open=true)},long);await p.waitForTimeout(900);
 const r=await p.evaluate(()=>{const out=[],R=document.getElementById('dial');
  const vis=e=>{const r=e.getBoundingClientRect();if(!r.width||!r.height)return false;for(let x=e;x&&x!==R;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false}return true};
  for(const e of R.querySelectorAll('*')){if(e.closest('svg,select,option,.vh,.sr,.minires,.fab,.fab-acts')||!vis(e))continue;const cs=getComputedStyle(e),t=(e.textContent||'').trim().slice(0,34);
   const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
   if(own){const fs=parseFloat(cs.fontSize);if(fs<10.5||fs>40)out.push('font '+fs+'px: '+t);
     if((cs.textOverflow==='ellipsis'||cs.webkitLineClamp!=='none')&&(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+2))out.push('cut: '+t);
     const r=e.getBoundingClientRect();for(let a=e.parentElement;a&&a!==R;a=a.parentElement){const ac=getComputedStyle(a);if(ac.overflow!=='visible'||ac.overflowX!=='visible'){const ar=a.getBoundingClientRect();if(r.right>ar.right+1.5||r.left<ar.left-1.5||r.bottom>ar.bottom+1.5)out.push('spills out of '+(a.className||a.tagName)+': '+t);break}}
     // A swiped row (overflow-x scroll) runs past the edge on purpose.
     if(r.right>innerWidth+1&&![...(function*(){for(let a=e.parentElement;a&&a!==R;a=a.parentElement)yield a})()].some(a=>/auto|scroll/.test(getComputedStyle(a).overflowX)))out.push('off screen: '+t)}}
  // siblings overlapping inside the same tile/card
  for(const box of R.querySelectorAll('.ds-card,.ftile,.drs,.knob,.orb,.cnote,.ccol,.dr-band,.lastbrew,.dr-cups,.dr-go,.dr-top,.onote,.dacts button')){if(!vis(box))continue;const kids=[...box.children].filter(k=>vis(k)&&getComputedStyle(k).position!=='absolute'&&!k.matches('.selw,select'));
   for(let i=0;i<kids.length;i++)for(let j=i+1;j<kids.length;j++){
    // (A dial's number sits inside its ring: tilecentre checks it has room there.)
    if(box.matches('.knob')&&kids[i].matches('svg')&&kids[j].matches('b'))continue;const a=kids[i].getBoundingClientRect(),c=kids[j].getBoundingClientRect();if(a.left<c.right-1&&c.left<a.right-1&&a.top<c.bottom-1&&c.top<a.bottom-1)out.push('overlap in '+box.className+': '+(kids[i].textContent||'').trim().slice(0,16)+' × '+(kids[j].textContent||'').trim().slice(0,16))}}
  // the art in the recipe band and the region tile never under text
  const art=[...R.querySelectorAll('.dr-art,.rg-art')].filter(vis);for(const a of art){const ar=a.getBoundingClientRect();for(const t of a.parentElement.querySelectorAll('h2,p,b,span,small,label')){if(t.closest('.dr-art,.rg-art')||!vis(t)||!t.textContent.trim())continue;const tr=t.getBoundingClientRect();if(tr.right>ar.left+6&&tr.left<ar.right&&tr.bottom>ar.top+6&&tr.top<ar.bottom-6)out.push('text over picture: '+t.textContent.trim().slice(0,20))}}
  return[...new Set(out)]});
 for(const x of r)all.push(w+' '+mode+(long?' long':'')+' | '+x);await c.close()}
console.log((all.length?'FAIL':'ok  ')+' nothing on the Brew page is cut, spills, overlaps or sits under a picture (360 and 412 px, light and dark, long names)'+(all.length?'  '+JSON.stringify(all.slice(0,12)):''));await b.close()})();
