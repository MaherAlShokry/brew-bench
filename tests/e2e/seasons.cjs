// The Seasons look (Settings → Appearance → Vibe): the whole app takes the season's palette, the one the calendar is
// in (northern hemisphere, December to February is winter) or the one picked, from the first frame after a restart;
// the Beans header names it; picking another vibe leaves it.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(month,ui)=>{const c=await b.newContext({viewport:{width:392,height:800},isMobile:true,hasTouch:true});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(([m,ui])=>{sessionStorage.setItem('bb-splashed','1');const T=new Date(2026,m,15,10).getTime(),D=Date;
    window.Date=class extends D{constructor(...a){super(...(a.length?a:[T]))}static now(){return T}};if(ui)localStorage.setItem('bb-ui',JSON.stringify(ui))},[month,ui]);
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction(()=>window.BEANS_OK,null,{timeout:20000});await p.waitForTimeout(500);return [c,p]};
let [c,p]=await open(6,null);
await p.evaluate(()=>{showTab('settings')});await p.waitForTimeout(600);
await p.evaluate(()=>document.querySelector('#settings .vibe[data-vibe="seasons"]').click());await p.waitForTimeout(900);
let s=await p.evaluate(()=>({vibe:document.documentElement.dataset.vibe,ui:UI.vibe,seg:!!$('st-season'),paper:getComputedStyle(document.documentElement).getPropertyValue('--paper').trim()}));
ok('Seasons in July: the summer palette, and the season choice shows',s.vibe==='summer'&&s.ui==='seasons'&&s.seg&&s.paper.toUpperCase()==='#FBF8EF',s);
await p.evaluate(()=>[...$('st-season').querySelectorAll('button')].find(x=>x.dataset.v==='winter').click());await p.waitForTimeout(700);
s=await p.evaluate(()=>{showTab('beans');return {vibe:document.documentElement.dataset.vibe,tag:($('bg-hero').querySelector('.bgh-k')||{}).textContent||''}});
ok('picking Winter: the winter palette, and the Beans header says Winter',s.vibe==='winter'&&/Winter/.test(s.tag),s);
await c.close();
[c,p]=await open(6,{vibe:'seasons',season:'winter'});
s=await p.evaluate(()=>document.documentElement.dataset.vibe);ok('after a restart, the picked season is back',s==='winter',s);await c.close();
[c,p]=await open(11,{vibe:'seasons',season:'auto'});
await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(600);
s=await p.evaluate(()=>[document.documentElement.dataset.vibe,($('bg-hero').querySelector('.bgh-k')||{}).textContent]);ok('Auto in December: winter, and the header says so',s[0]==='winter'&&/Winter/.test(s[1]),s);
await p.evaluate(()=>{showTab('settings')});await p.waitForTimeout(600);await p.evaluate(()=>document.querySelector('#settings .vibe[data-vibe="nordic"]').click());await p.waitForTimeout(800);
s=await p.evaluate(()=>[document.documentElement.dataset.vibe,!!$('st-season')]);ok('another vibe leaves the seasons (and the season choice goes)',s[0]==='nordic'&&!s[1],s);await c.close();
ok('no errors',!errs.length,errs);await b.close()})();
