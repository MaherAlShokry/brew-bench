// Which style rules cost the most when a tap restyles the page: the browser's own per-selector timing (selector stats)
// over the taps given, summed. As the app runs on Android, 4x CPU off (the numbers are relative).
// Usage: node tools/selstats.cjs PORT [N]   (prints the N costliest selectors, and the total style time)
const {chromium}=require('playwright');const seed=require(require('path').join(__dirname,'..','tests','e2e','seedbig.cjs'));
const port=process.argv[2]||8099,N=+process.argv[3]||40;
const UA='Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
const TAPS=(process.env.TAPS||"showTab('recipes')|showTab('beans')|showTab('explore')|showTab('settings')|showTab('dial')|openBean(BEANS[0].id)|$('vd').close()|openRecipe(0)|$('vd').close()|showTab('variety')|showTab('map')|showTab('dial')").split('|');
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block',userAgent:UA});
await c.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());const p=await c.newPage();
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{}}});
await p.goto('http://localhost:'+port+'/index.html');await p.evaluate(seed);await p.reload();await p.waitForFunction(()=>window.BEANS_OK);await p.waitForTimeout(9000);
await b.startTracing(p,{categories:['disabled-by-default-blink.debug','blink','devtools.timeline']});
for(const t of TAPS){await p.evaluate(s=>{try{(0,eval)(s)}catch(e){}},t);await p.waitForTimeout(900)}
const ev=JSON.parse((await b.stopTracing()).toString()).traceEvents;
const agg=new Map();let styleUs=0,n=0;
for(const e of ev){if(e.name==='UpdateLayoutTree'&&e.ph==='X')styleUs+=e.dur||0;
  const st=e.args&&(e.args.selector_stats||(e.args.data&&e.args.data.selector_stats));if(!st||!st.selector_timings)continue;n++;
  for(const s of st.selector_timings){const k=s.selector;const a=agg.get(k)||{us:0,att:0,match:0,rej:0};a.us+=s['elapsed (us)']||s.elapsed||0;a.att+=s.match_attempts||0;a.match+=s.match_count||0;a.rej+=s.fast_reject_count||0;agg.set(k,a)}}
const all=[...agg.entries()].sort((a,b)=>b[1].us-a[1].us),tot=all.reduce((s,x)=>s+x[1].us,0);
console.log('style recalcs with stats: '+n+', total UpdateLayoutTree '+Math.round(styleUs/1000)+' ms, selector matching '+Math.round(tot/1000)+' ms over '+all.length+' selectors');
for(const [k,a] of all.slice(0,N))console.log(String(Math.round(a.us/100)/10).padStart(7)+' ms  attempts '+String(a.att).padStart(7)+' match '+String(a.match).padStart(6)+'  '+k.slice(0,170));
if(process.env.OUT)require('fs').writeFileSync(process.env.OUT,JSON.stringify(all.map(([k,a])=>[k,a.us,a.att,a.match])));
await b.close()})();
