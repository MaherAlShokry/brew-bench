// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// Brew page, Tune it card with a steeping recipe (Hario Switch hybrids): the Steep row takes a full row under
// Agitation, Grinder scales and Grind settings sit side by side under it, and Steep's -/+ have the knob tiles' height and colours.
// It took the left half and pushed Grinder scales beside it, Grind settings alone a row lower. 320 and 412, light and dark.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const [mode,w] of [['light',320],['dark',412]]){const c=await b.newContext({viewport:{width:w,height:844},reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(m=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',m)},mode);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK);
  const r=await p.evaluate(()=>{goTab('dial');S.brewer='sw';render();for(const x of [...$('i-rec').options]){$('i-rec').value=x.value;$('i-rec').dispatchEvent(new Event('change',{bubbles:true}));if(!$('i-steep').closest('.field').hidden)break}
    const box=e=>{const q=e.getBoundingClientRect();return {l:Math.round(q.left),r:Math.round(q.right),t:Math.round(q.top),b:Math.round(q.bottom)}};
    const card=document.querySelector('#dial .dstep[data-step="tune"]>.dstep-in'),ag=box($('g-agit')),st=box($('i-steep').closest('.field')),
      sc=box(document.querySelector('#dial .dstep[data-step="tune"] [data-gearto="dials"]')),gs=box(document.querySelector('#dial .dstep[data-step="tune"] [data-gearto="set"]')),
      sb=getComputedStyle($('i-steep').closest('.field').querySelector('.rng-b')),kb=getComputedStyle(document.querySelector('#dknobs .kpm button'));
    return {steep:!$('i-steep').closest('.field').hidden,ag,st,sc,gs,sbh:sb.height,kbh:kb.height,sbg:sb.backgroundColor,kbg:kb.backgroundColor,sco:sb.color,kco:kb.color,sw:card.scrollWidth,cw:card.clientWidth}});
  ok(mode+' '+w+': a steeping recipe shows the Steep row',r.steep,r);
  ok(mode+' '+w+': Steep spans the card like Agitation, below it',Math.abs(r.st.l-r.ag.l)<=2&&Math.abs(r.st.r-r.ag.r)<=2&&r.st.t>=r.ag.b,r);
  ok(mode+' '+w+': Grinder scales and Grind settings side by side under Steep',Math.abs(r.sc.t-r.gs.t)<=1&&r.sc.t>=r.st.b&&r.sc.r<=r.gs.l&&Math.abs(r.sc.l-r.ag.l)<=2&&Math.abs(r.gs.r-r.ag.r)<=2,r);
  ok(mode+' '+w+': Steep -/+ match the knob tiles -/+',r.sbh===r.kbh&&r.sbg===r.kbg&&r.sco===r.kco,r);
  ok(mode+' '+w+': nothing runs past the card',r.sw<=r.cw,r);
  ok(mode+' '+w+': no page errors',errs.length===0,errs);await c.close()}
await b.close()})();
