// Which CSS selectors one action pays for: Chrome's selector stats (time, match attempts, matches) during the action,
// 4x CPU, after two warm-up runs, with the big seed. Usage:
//   env INJ=css adds a stylesheet before the measured run (A/B a suspect).
//   node tools/selstats.cjs PORT "<setup js>" "<action js>" [top N] [ms]   e.g. node tools/selstats.cjs 8099 "showTab('recipes')" "openTimer(2)" 25
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));const [port,setup,act,top,ms]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(8000);
const reset=()=>p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}try{$('timer').close()}catch(e){}});
for(let i=0;i<2;i++){await p.evaluate(setup);await p.waitForTimeout(800);await p.evaluate(act);await p.waitForTimeout(1500);await reset();await p.waitForTimeout(1500)}
if(process.env.INJ)await p.evaluate(css=>{const st=document.createElement('style');st.textContent=css;document.head.append(st)},process.env.INJ);
await p.evaluate(setup);await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
const file=path.join(os.tmpdir(),'selstats-'+process.pid+'.json');await b.startTracing(p,{path:file,categories:(process.env.CATS||'disabled-by-default-blink.debug,devtools.timeline,blink').split(',')});
await p.evaluate(act);await p.waitForTimeout(+(ms||1500));await b.stopTracing();await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
const ev=JSON.parse(fs.readFileSync(file,'utf8'));const evs=ev.traceEvents||ev;fs.unlinkSync(file);
const agg=new Map();let recalc=0,n=0;
const passes=[];
for(const e of evs){if(e.name==='UpdateLayoutTree'||e.name==='RecalculateStyles'){if(e.dur){recalc+=e.dur;n++;passes.push([e.dur,(e.args&&(e.args.elementCount||(e.args.endData||{}).elementCount))||'?'])}}
 const st=e.args&&e.args.selector_stats;if(!st)continue;for(const t of st.selector_timings||[]){const k=t.selector;const a=agg.get(k)||{us:0,att:0,m:0,fr:0};a.us+=t['elapsed (us)']||0;a.att+=t.match_attempts||0;a.m+=t.match_count||0;a.fr+=t.fast_reject_count||0;agg.set(k,a)}}
if(process.env.INSIDE){const big=evs.filter(e=>(e.name===(process.env.INSIDE==='1'?'UpdateLayoutTree':process.env.INSIDE))&&e.dur).sort((a,b)=>b.dur-a.dur)[0];if(big){const inn=new Map();for(const e of evs){if(e.tid!==big.tid||e===big||!e.dur||e.ts<big.ts||e.ts+e.dur>big.ts+big.dur)continue;const k=e.cat+' :: '+e.name;const a=inn.get(k)||[0,0];a[0]+=e.dur;a[1]++;inn.set(k,a)}
 console.log('inside the biggest style pass ('+(big.dur/1000).toFixed(1)+'ms):');for(const [k,[d,c]] of [...inn].sort((x,y)=>y[1][0]-x[1][0]).slice(0,20))console.log('  '+(d/1000).toFixed(1).padStart(7)+'ms x'+c+'  '+k)}}
if(process.env.INVAL){const inv=new Map();for(const e of evs){if(!/InvalidationTracking$/.test(e.name))continue;const d=(e.args&&e.args.data)||{};const k=e.name.replace('InvalidationTracking','')+' | '+(d.nodeName||'?')+' :: '+(d.reason||d.invalidatedSelectorId||d.changedAttribute||d.changedClass||d.changedPseudo||e.name);inv.set(k,(inv.get(k)||0)+1)}
 console.log('invalidations (count, node, reason):');for(const [k,c] of [...inv].sort((x,y)=>y[1]-x[1]).slice(0,25))console.log('  '+String(c).padStart(4)+'  '+k.slice(0,160))}
if(process.env.EVENTS){const want=process.env.EVENTS.split(',');const t0=Math.min(...evs.filter(e=>e.ts>0).map(e=>e.ts));for(const w of want){const l=evs.filter(e=>e.name===w&&e.dur);console.log(w.padEnd(18),'x'+String(l.length).padEnd(4),'total',(l.reduce((s,e)=>s+e.dur,0)/1000).toFixed(1).padStart(7)+'ms  each:',l.slice(0,24).map(e=>(e.dur/1000).toFixed(1)).join(' '))}}
if(process.env.ANIM){const seen=new Map();for(const e of evs){if(e.name!=='Animation'||!e.args||!e.args.data)continue;const d=e.args.data;if(d.compositeFailed!==undefined||d.unsupportedProperties){const k=(d.name||d.id||'?')+' failed='+d.compositeFailed+' props='+JSON.stringify(d.unsupportedProperties||[]);seen.set(k,(seen.get(k)||0)+1)}else if(d.nodeName||d.state){const k=(d.name||'?')+' '+(d.nodeName||'')+' '+(d.state||'');seen.set(k,(seen.get(k)||0)+1)}}
 console.log('animations (trace):');if(process.env.ANIM==='raw')for(const e of evs.filter(e=>e.name==='Animation').slice(0,30))console.log('  RAW',e.ph,JSON.stringify(e.args).slice(0,260));for(const [k,c] of seen)console.log('  x'+c+'  '+k)}
if(process.env.PAINTS){const m=new Map();for(const e of evs){if(e.name!=='Paint'||!e.args||!e.args.data)continue;const d=e.args.data;const k=(d.nodeName||('node '+d.nodeId))+' layer '+d.layerId+' clip '+(d.clip?d.clip.map(Math.round).slice(0,8).join(','):'');m.set(k,(m.get(k)||0)+1)}console.log('paints:');for(const [k,c] of [...m].sort((x,y)=>y[1]-x[1]).slice(0,12))console.log('  x'+c+'  '+k)}
console.log('style passes (ms/elements):',passes.map(([d,c])=>(d/1000).toFixed(1)+'/'+c).join(' '));
const all=[...agg.entries()].sort((x,y)=>y[1].us-x[1].us);const tot=all.reduce((s,[,a])=>s+a.us,0);
console.log('style recalc events',n,'total',(recalc/1000).toFixed(1)+'ms;','selector match time',(tot/1000).toFixed(1)+'ms over',all.length,'selectors');
for(const [k,a] of all.slice(0,+(top||25)))console.log(String((a.us/1000).toFixed(2)).padStart(7)+'ms',String(a.att).padStart(7),'tries',String(a.m).padStart(5),'hits ',k.replace(/(:root)+/g,':R').slice(0,170));
await b.close()})();
