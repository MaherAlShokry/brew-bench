// Web views from before Chrome 111 don't know color-mix(), and before 119 no shade made from another colour: every panel
// coloured that way went see-through, and the cream text on it couldn't be read (#500). There the page puts plain colours in
// their place as it starts. This runs the page's own rewrite as such a browser would, and checks a current one is left alone.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const NEW=/color-mix\(|oklch\(from/;
for(const [name,no] of [['Chrome 91',/color-mix|oklch/],['Chrome 115',/oklch/],['a current browser',null]]){
  const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',colorScheme:'light',reducedMotion:'reduce'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
  await p.addInitScript(no=>{if(!no)return;const re=new RegExp(no),was=CSS.supports.bind(CSS);CSS.supports=(...a)=>!re.test(a.join())&&was(...a)},no&&no.source);
  await p.goto('http://localhost:8099/index.html');await p.waitForFunction('window.BEANS_OK');await p.waitForTimeout(800);
  const left=await p.evaluate(()=>{const t=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');return [(t.match(/color-mix\(/g)||[]).length,(t.match(/oklch\(from/g)||[]).length]});
  if(name==='Chrome 91')ok(name+': nothing it doesn\u2019t know is left in the styles',!left[0]&&!left[1],left);
  else if(name==='Chrome 115')ok(name+': only the shades are swapped, the mixes stay',left[0]>1000&&!left[1],left);
  else ok(name+': the styles are left as they were',left[0]>1000&&left[1]>0,left);
  const mix=await p.evaluate(()=>['background:color-mix(in srgb,var(--c) 20%,transparent)','background:color-mix(in srgb,var(--ink) 16%,var(--surface))','box-shadow:0 1px 4px color-mix(in srgb,var(--c) 20%,transparent)','background:color-mix(in srgb,var(--crm) 88%,var(--esp))','color:color-mix(in srgb,var(--c) 35%,transparent)','color:color-mix(in srgb,var(--c) 75%,var(--ink))',
    'background:color-mix(in srgb,var(--cherry) calc(var(--rc,40%) - 6%),#110A08)','background:color-mix(in srgb,color-mix(in srgb,var(--c,var(--x)) 58%,#2A1A12) 50%,color-mix(in srgb,var(--c) 24%,#140C0A))'].map(x=>bbMix(x)));
  if(no&&no.test('color-mix'))ok(name+': each mix is the colour there\u2019s most of; texts can be read',JSON.stringify(mix)===JSON.stringify(['background:rgba(134,116,98,0.30)','background:rgba(134,116,98,0.24)','box-shadow:0 1px 4px transparent','background:var(--crm)','color:var(--c)','color:var(--ink)','background:#110A08','background:var(--c,var(--x))']),mix);
  else ok(name+': mixes made in the code are left alone',mix.every(x=>NEW.test(x)),mix);
  // The panels that went see-through: dark, with cream text on them. (The grind dial's number lies on a drawing.)
  const pan=await p.evaluate(async()=>{const lum=s=>{const x=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d');x.fillStyle=s;x.fillRect(0,0,1,1);const d=x.getImageData(0,0,1,1).data;return d[3]<250?-1:(d[0]*.2126+d[1]*.7152+d[2]*.0722)|0};
    const o={};for(const t of ['beans','explore','settings','gear']){goTab(t);await new Promise(r=>setTimeout(r,500));let n=0,bad=[];
      for(const e of document.querySelectorAll('#'+t+' *')){if(![...e.childNodes].some(x=>x.nodeType===3&&x.data.trim())||!e.getClientRects().length||e.closest('.gx-kv')||lum(getComputedStyle(e).color)<220)continue;let y=e,l=-1;while(y&&(l=lum(getComputedStyle(y).backgroundColor))<0)y=y.parentElement;n++;if(l>235||l<0)bad.push(e.textContent.trim().slice(0,24))}
      o[t]=[n,bad.slice(0,4)]}return o});
  ok(name+': light text always sits on a dark panel (Beans, Explore, Settings, Gear)',Object.values(pan).every(x=>x[0]&&!x[1].length),pan);
  ok(name+': no page errors',!errs.length,errs);await c.close()}
await b.close()})();
