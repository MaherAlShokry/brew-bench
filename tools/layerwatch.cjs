// Usage: node tools/layerwatch.cjs PORT   (W1=ms to watch after opening the calendar). Prints every drawing layer added or
// removed, with the time since the last action, through: open the Advent sheet, open door 1's coffee, back, close.
// A layer change while a page sits still (not in the instant its content changes) blanks parts of the screen for a frame
// on a phone: look for lines that come 300 ms or more after an action.
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));const port=process.argv[2]||8099;
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'});const p=await c.newPage();
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');if(!localStorage.getItem('bb-seeded')){eval('('+s+')()');localStorage.setItem('bb-seeded','1');
  const B=JSON.parse(localStorage.getItem('bb-beans')||'[]');B.slice(0,10).forEach((b,i)=>b.cal={id:'cal1',d:i+1});localStorage.setItem('bb-beans',JSON.stringify(B));
  localStorage.setItem('bb-advent',JSON.stringify([{id:'cal1',name:'INSPIRATION COFFEE',roaster:'Inspiration Coffee',year:2026,n:24,g:50,ts:Date.now()}]))}
  window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}},seed.toString());
await p.goto('http://localhost:'+port+'/index.html');await p.waitForTimeout(2500);await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(1200);
const cdp=await c.newCDPSession(p);await cdp.send('DOM.enable');await cdp.send('DOM.getDocument',{depth:-1});await cdp.send('LayerTree.enable');
let cur=new Map(),t0=Date.now(),label='start';const names=new Map();
const nm=async id=>{if(!id)return '-';if(names.has(id))return names.get(id);let s='?';try{const r=await cdp.send('DOM.describeNode',{backendNodeId:id});const n=r.node;s=n.localName+(n.attributes?(()=>{const a={};for(let i=0;i<n.attributes.length;i+=2)a[n.attributes[i]]=n.attributes[i+1];return (a.id?'#'+a.id:'')+(a.class?'.'+a.class.trim().split(/\s+/).slice(0,3).join('.'):'')})():'')}catch(e){}names.set(id,s);return s};
const q=[];cdp.on('LayerTree.layerTreeDidChange',e=>{q.push([Date.now(),e.layers||[]])});
async function drain(){while(q.length){const [t,ls]=q.shift();const now=new Map();for(const l of ls)if(l.drawsContent&&l.width*l.height>2000&&!l.invisible)now.set(l.layerId,l);
  const add=[...now.keys()].filter(k=>!cur.has(k)),rem=[...cur.keys()].filter(k=>!now.has(k));
  if(add.length||rem.length){const f=async l=>Math.round(l.width)+'x'+Math.round(l.height)+' '+(await nm(l.backendNodeId));
    console.log('+'+(t-t0)+'ms after '+label+': '+now.size+' layers'+(add.length?'  ADDED '+(await Promise.all(add.map(k=>f(now.get(k))))).join(', '):'')+(rem.length?'  REMOVED '+(await Promise.all(rem.map(k=>f(cur.get(k))))).join(', '):''))}
  cur=now}}
const act=async(l,fn,w=1600)=>{await drain();label=l;t0=Date.now();await fn();const end=Date.now()+w;while(Date.now()<end){await p.waitForTimeout(50);await drain()}};
await act('settle',async()=>{},800);
await act('open calendar',()=>p.evaluate(()=>openCal('cal1')),+(process.env.W1||1600));
await act('tap door 1',()=>p.tap('.adv-door[data-door="1"]'));
await act('back',()=>p.evaluate(()=>history.back()));
await act('close',()=>p.evaluate(()=>$('vd').close()));
await b.close()})();
