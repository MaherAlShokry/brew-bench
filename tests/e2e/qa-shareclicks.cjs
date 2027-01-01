// QA: Brew tab > Share > Copy text (or PDF / text file): the "Grinder" line always adds "(N clicks)" with the raw step
// count. On numbered dials that's a different number from the setting (Baratza Encore "16 (15 clicks)"), on stepped
// dials it isn't clicks at all (Fellow Ode "5 (12 clicks)", EK43 "8.0 (80 clicks)"), and on click grinders it says it
// twice ("Comandante C40 25 clicks (25 clicks)"). The Brew tab itself shows just the dial ("16", "5", "25 clicks").
// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const w of [320,360,412]){
  const shot=w===360;
  const c=await b.newContext({viewport:{width:w,height:800},isMobile:true,hasTouch:true,deviceScaleFactor:shot?2:1,serviceWorkers:'block'});
  await c.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-mygrinders',JSON.stringify(['encore','ode2','comandante','ek43']))});
  const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof render==='function');await p.waitForTimeout(800);
  for(const g of ['encore','ode2','comandante','ek43']){
    await p.evaluate(g=>{S.grinder=g;S.brewer='v60';S.rec=null;S.setting=base(g,'v60');render();showTab('dial')},g);await p.waitForTimeout(400);
    const shown=(await p.locator('#v-grind').textContent()).trim();
    await p.waitForSelector('#ab-share:not([hidden])');await p.click('#ab-share');await p.waitForSelector('#sh-in .sh-eb',{state:'visible'});await p.waitForTimeout(300);
    const txt=await p.evaluate(()=>docText(SHDOC));const line=(txt.match(/^- Grinder: .*$/m)||[''])[0];
    const r=await p.evaluate(g=>({unit:GRINDERS[g].unit||'',name:GRINDERS[g].name}),g);
    ok(w+'px '+g+': shared "Grinder" line uses the dial the Brew tab shows ('+shown+')',line.includes(r.name+' '+shown),line);
    ok(w+'px '+g+': no "(N clicks)" that disagrees with the dial or repeats it',!/\(\d+ clicks\)/.test(line),line);
    if(shot&&g==='encore'){const q=await c.newPage();await q.setViewportSize({width:w,height:230});
      await q.setContent('<body style="margin:0;padding:16px;font:14px/1.45 sans-serif;background:#fff"><p style="margin:0 0 8px;color:#666">Brew tab shows: <b>Grind '+shown+'</b> on the Baratza Encore. Text the share sheet copies:</p><pre style="white-space:pre-wrap;margin:0">'+txt.split('\n').slice(0,12).join('\n').replace(/</g,'&lt;')+'</pre></body>');
      await q.screenshot({path:'shareclicks.png'});await q.close()}
    await p.keyboard.press('Escape');await p.evaluate(()=>{const d=document.getElementById('sharesheet');if(d&&d.open)d.close()});await p.waitForTimeout(300)}
  ok(w+'px: no page errors',!errs.length,errs);await c.close()}
await b.close()})();
