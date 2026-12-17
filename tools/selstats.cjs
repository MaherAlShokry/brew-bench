// Which CSS selectors one action pays for: Chrome's selector stats (time, match attempts, matches) during the action,
// 4x CPU, after two warm-up runs, with the big seed. Usage:
//   node tools/selstats.cjs PORT "<setup js>" "<action js>" [top N] [ms]   e.g. node tools/selstats.cjs 8099 "showTab('recipes')" "openTimer(2)" 25
const {chromium}=require('playwright');const fs=require('fs'),os=require('os'),path=require('path');
const seed=require(path.join(__dirname,'..','tests','e2e','seedbig.cjs'));const [port,setup,act,top,ms]=process.argv.slice(2);
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(8000);
const reset=()=>p.evaluate(()=>{try{openDialogs(1).forEach(d=>d.close())}catch(e){}try{$('timer').close()}catch(e){}});
for(let i=0;i<2;i++){await p.evaluate(setup);await p.waitForTimeout(800);await p.evaluate(act);await p.waitForTimeout(1500);await reset();await p.waitForTimeout(1500)}
await p.evaluate(setup);await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
const file=path.join(os.tmpdir(),'selstats-'+process.pid+'.json');await b.startTracing(p,{path:file,categories:['disabled-by-default-blink.debug','devtools.timeline','blink']});
await p.evaluate(act);await p.waitForTimeout(+(ms||1500));await b.stopTracing();await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});
const ev=JSON.parse(fs.readFileSync(file,'utf8'));const evs=ev.traceEvents||ev;fs.unlinkSync(file);
const agg=new Map();let recalc=0,n=0;
for(const e of evs){if(e.name==='UpdateLayoutTree'||e.name==='RecalculateStyles'){if(e.dur){recalc+=e.dur;n++}}
 const st=e.args&&e.args.selector_stats;if(!st)continue;for(const t of st.selector_timings||[]){const k=t.selector;const a=agg.get(k)||{us:0,att:0,m:0,fr:0};a.us+=t['elapsed (us)']||0;a.att+=t.match_attempts||0;a.m+=t.match_count||0;a.fr+=t.fast_reject_count||0;agg.set(k,a)}}
const all=[...agg.entries()].sort((x,y)=>y[1].us-x[1].us);const tot=all.reduce((s,[,a])=>s+a.us,0);
console.log('style recalc events',n,'total',(recalc/1000).toFixed(1)+'ms;','selector match time',(tot/1000).toFixed(1)+'ms over',all.length,'selectors');
for(const [k,a] of all.slice(0,+(top||25)))console.log(String((a.us/1000).toFixed(2)).padStart(7)+'ms',String(a.att).padStart(7),'tries',String(a.m).padStart(5),'hits ',k.replace(/(:root)+/g,':R').slice(0,170));
await b.close()})();
