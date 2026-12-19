// QA: screen readers. Some drawings are exposed as images with no name, so TalkBack stops on them and says only
// "image": the ring on each Recipes card (svg.rc-ring), the bean-size row and the score rings on a variety page
// (Geisha), the share donut on a roastery page (Archers) and the timer's dial (svg.tm-ring). Each either needs a name
// (role="img" + aria-label) or, where the same thing is written beside it, aria-hidden="true".
// Output (screenshots) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:360,height:800},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof openVariety==='function');await p.waitForTimeout(1200);
const cdp=await c.newCDPSession(p);await cdp.send('Accessibility.enable');
// Nameless images in the accessibility tree, inside the given part of the page.
const nameless=async sel=>{const {nodes}=await cdp.send('Accessibility.getFullAXTree');const out=[];
  for(const n of nodes){if(n.ignored||!n.role||!['image','img'].includes(n.role.value)||(n.name&&n.name.value.trim())||!n.backendDOMNodeId)continue;
    const {object}=await cdp.send('DOM.resolveNode',{backendNodeId:n.backendDOMNodeId});
    const r=await cdp.send('Runtime.callFunctionOn',{objectId:object.objectId,functionDeclaration:'function(s){const r=this.getBoundingClientRect();return this.closest&&this.closest(s)&&r.width?(this.tagName+"."+(this.getAttribute("class")||"")):null}',arguments:[{value:sel}],returnByValue:true});
    if(r.result.value)out.push(r.result.value)}
  return [...new Set(out)]};
await p.evaluate(()=>goTab('recipes'));await p.waitForTimeout(1200);let r=await nameless('#recipes');ok('Recipes page: no nameless images',!r.length,r);
for(const [n,f] of [['variety page (Geisha)',"openVariety('geisha')"],['roastery page (Archers)',"openRoaster('Archers')"],['timer','openTimerNow(0)']]){
  await p.evaluate(f=>(0,eval)(f),f);await p.waitForTimeout(1300);r=await nameless('dialog[open]');ok(n+': no nameless images',!r.length,r);
  await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(600)}
ok('no errors',!errs.length,errs);await b.close()})();
