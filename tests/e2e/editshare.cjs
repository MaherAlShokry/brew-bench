// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Edit brew has Share this brew beside the close button (a brew saved from the timer's tick opens straight into Edit brew
// and had no way to share it). Log a brew (a new brew, nothing saved yet) has none. Light and dark.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const mode of ['light','dark']){const c=await b.newContext({viewport:{width:360,height:780},deviceScaleFactor:2,reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(m=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',m)},mode);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  await p.evaluate(()=>{showTab('log');editBrew(LOG[0])});await p.waitForSelector('#lsheet[open]');await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const s=$('lsh-share'),x=$('lsh-x'),a=s.getBoundingClientRect(),q=x.getBoundingClientRect(),cs=getComputedStyle(s),cx=getComputedStyle(x);
    return {shown:!s.hidden&&a.width>0,solid:!!s.querySelector('svg.sxi'),row:Math.abs(a.top-q.top)<1,before:a.right<=q.left,gap:Math.round(q.left-a.right),same:cs.backgroundColor===cx.backgroundColor&&cs.width===cx.width&&cs.color===cx.color,title:$('lsh-title').textContent}});
  ok(mode+': Edit brew shows Share beside the close button, same round button',r.shown&&r.solid&&r.row&&r.before&&r.gap>=4&&r.gap<=16&&r.same&&r.title==='Edit brew',r);
  await p.screenshot({path:'editshare-'+mode+'.png',clip:{x:0,y:0,width:360,height:120}});
  await p.click('#lsh-share');await p.waitForSelector('#sharesheet[open]',{timeout:5000}).catch(()=>{});
  ok(mode+': Share opens the share sheet for this brew',await p.evaluate(()=>!!document.querySelector('#sharesheet[open]')));
  await p.evaluate(()=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());endEdit();openLogForm(false)});await p.waitForTimeout(400);
  ok(mode+': Log a brew (new) has no Share',await p.evaluate(()=>$('lsh-share').hidden&&$('lsh-title').textContent==='Log a brew'));
  ok(mode+': no page errors',errs.length===0,errs);await c.close()}
await b.close()})();
