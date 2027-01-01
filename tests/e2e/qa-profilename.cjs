// QA: the profile editor's Name field shows an ordinary full name ("Maria Gonzalez", "Alexandra Moreno") without clipping at 320, 360 and 412 px.
// Found in the #225 sweep. At 320/360 the Nickname and Name fields share one row, which leaves the Name field about 76–98 px for text.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:2});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>typeof openProfileEditor==='function');
  await p.evaluate(()=>openProfileEditor());await p.waitForSelector('#pf-name',{state:'visible'});
  for(const name of ['Maria Gonzalez','Alexandra Moreno']){
    await p.fill('#pf-name',name);await p.evaluate(()=>{const e=document.getElementById('pf-name');e.blur();e.scrollLeft=0});await p.waitForTimeout(300);
    const m=await p.evaluate(()=>{const e=document.getElementById('pf-name');return{scrollWidth:e.scrollWidth,clientWidth:e.clientWidth}});
    ok(w+'px: the Name field shows “'+name+'” without clipping',m.scrollWidth<=m.clientWidth,m);
    if(w===320&&name==='Alexandra Moreno'){await p.evaluate(()=>document.getElementById('pf-name').scrollIntoView({block:'center'}));await p.waitForTimeout(400);
      const y=await p.evaluate(()=>document.getElementById('pf-name').getBoundingClientRect().top);await p.screenshot({path:'profilename.png',clip:{x:0,y:Math.max(0,y-90),width:w,height:170}})}
  }
  ok(w+'px: no errors',!errs.length,errs);await c.close()}
await b.close()})();
