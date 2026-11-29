// Dark mode stays as cheap to draw as light on the long lists: no card in Beans, the Brew log or Recipes carries a
// blurred shadow or a gradient there. (Blurred shadows and gradients on every card in dark mode made Beans and the
// Brew log stutter on phones: the extra drawing was only in dark mode.) A 1px edge (no blur) is fine.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
for(const how of ['system','chosen']){
  const c=await b.newContext({viewport:{width:392,height:800},isMobile:true,hasTouch:true,colorScheme:how==='system'?'dark':'light'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));
  if(how==='chosen')await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('bb-settings')||'{}');s.theme='dark';localStorage.setItem('bb-settings',JSON.stringify(s))});
  await p.reload();await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});
  if(how==='chosen')await p.evaluate(()=>document.documentElement.setAttribute('data-theme','dark'));
  await p.waitForTimeout(600);
  const bad=[];
  for(const [tab,setup] of [['beans',()=>showTab('beans')],['log',()=>{LF.sort='new';showTab('log');renderLogList(1)}],['log stacks',()=>{LF.sort='az';LF.coffee=[];saveLF();showTab('log');renderLogList(1)}],['recipes',()=>showTab('recipes')]]){
    await p.evaluate(`(${setup})()`);await p.waitForTimeout(700);
    bad.push(...await p.evaluate(tab=>{const out=[];const sec=curSec();
      // A shadow with a blur: its third length is over 0 (inset shadows count too).
      const blurred=v=>v&&v!=='none'&&v.split(/,(?![^(]*\))/).some(s=>{const n=(s.replace(/rgba?\([^)]*\)|color\([^)]*\)|inset/g,'').match(/-?[\d.]+px/g)||[]);return n.length>=3&&parseFloat(n[2])>0});
      for(const el of sec.querySelectorAll('.card,.panel,.clist,.lst-card,.logentry,.rgrp,.crow,.rrow,.lastbrew,.today,.qlinks,.setgroup,.hubgrid,.re-card,.welcome')){
        if(!el.getClientRects().length)continue;const cs=getComputedStyle(el);
        if(blurred(cs.boxShadow))out.push(tab+': '+el.className+' shadow '+cs.boxShadow);
        if(/gradient/.test(cs.backgroundImage)&&!el.closest('.bg-hero,.season,.passport,.t3hero'))out.push(tab+': '+el.className+' gradient')}
      return out.slice(0,6)},tab))}
  ok('dark mode ('+how+'): list cards have no blurred shadow or gradient',!bad.length,bad.slice(0,6));
  await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
