// "Make sure the animations are including everything. I don't want those sudden appears... make sure it is including every section in the app" (the
// owner, Dec 31). After a tap, each movement is held on its first frame, the first thing the eye gets: whatever was on the screen before must still
// be where it was, and whatever is new must be part of something that is moving. Then let go: nothing is left moved or cut off.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const open=async(rm,W=412)=>{const c=await b.newContext({viewport:{width:W,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(2500);
  await p.evaluate(()=>{const an=Element.prototype.animate;window.HELD=[];
    Element.prototype.animate=function(k,o){const a=an.call(this,k,o);if(window.HOLD&&k&&!Array.isArray(k)&&(k.transform||k.clipPath)){a.go=a.play.bind(a);a.play=()=>{};a.pause();a.el=this;HELD.push(a)}return a};
    // (The page scrolling to what you picked is its own smooth movement: held still here.)
    for(const [o,k] of [[Element.prototype,'scrollIntoView'],[window,'scrollTo'],[window,'scrollBy']]){const f=o[k];o[k]=function(...x){if(!window.HOLD)f.apply(this,x)}}
    // Headings, words and names in what you see: what they say and where they are.
    window.SPOTS=()=>{const r=[...document.querySelectorAll('dialog[open]')].pop()||document.querySelector('main>section.pgon');
      return [...r.querySelectorAll('h2,h3,b,p')].filter(e=>e.textContent.trim().length>2&&e.checkVisibility()&&!e.closest('.seg,.ntab,.chips,#toast,.vd-head')).map(e=>({e,t:e.textContent.trim(),q:e.getBoundingClientRect()})).filter(({q})=>q.height&&q.top>=70&&q.bottom<innerHeight-90&&q.left>=0&&q.right<=innerWidth)};
    window.SAME=(l,s)=>l.find(o=>o.e===s.e&&o.t===s.t)||l.find(o=>o.t===s.t)});return {c,p}};
// Where, what sets it up, and what is tapped.
const T=[['Gear, the other grinder\'s dial',"showTab('gear');gearTab('dials')",'#gear-dialpick button[aria-pressed=false]'],['Gear, another section',"showTab('gear');gearTab('dials')",'#gear .ntab button[aria-pressed=false],#gear-tabs button[aria-pressed=false]'],
  ['Beans, only the open ones',"showTab('beans')",'#beans [data-bqf=open]'],['Brew log, a brew opened',"showTab('beans');BVIEW='log';renderBeanViews()",'#beans .lg-row[aria-expanded=false]'],
  ['Coffee words, a word',"showTab('words')",'#words [aria-expanded=false]'],['Coffee words, a word, pressed for longer',"showTab('explore');showTab('words')",'#words [aria-expanded=false]',1],['Championships, a year',"showTab('champs')",'#champs [aria-expanded=false]'],
  ['Profile, another part','openMe()','#vd-in .seg button[aria-pressed=false]'],
  ['Origins map, a country',"showTab('map')",'#map [data-o]'],['Origins map, in harvest now',"showTab('map')",'#map [data-ss]'],
  ['Log a brew, how it tasted','openLogForm()','#lsheet .tm-tseg button']];
// (430: wide enough for the taste tip to fit on one line, where it simply appeared.)
for(const [W,l] of [[412,T],[430,T.slice(-1)]]){const {c,p}=await open(false,W);
for(const [t,set,sel,slow] of l){const n=W===412?t:t+' ('+W+' wide)';await p.evaluate(s=>{document.querySelectorAll('dialog[open]').forEach(d=>d.close());(0,eval)(s)},set);await p.waitForTimeout(1100);
  const at=await p.evaluate(async sel=>{const e=[...document.querySelectorAll(sel)].find(x=>x.checkVisibility()&&x.getBoundingClientRect().height);if(!e)return null;e.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,500));HELD.length=0;window.HOLD=1;window.WAS=SPOTS();const q=e.getBoundingClientRect();return [q.left+q.width/2,q.top+q.height/2]},sel);
  if(!at){ok(n+': found',false);continue}
  if(!slow)await p.touchscreen.tap(...at);else{const s=await p.context().newCDPSession(p),f=(type,touchPoints)=>s.send('Input.dispatchTouchEvent',{type,touchPoints});await f('touchStart',[{x:at[0],y:at[1]}]);await p.waitForTimeout(160);await f('touchEnd',[])}await p.waitForTimeout(350);
  const r=await p.evaluate(()=>{const now=SPOTS(),in_=e=>HELD.some(a=>a.el.contains(e));
    const jumped=now.filter(s=>{const o=SAME(WAS,s);return o&&(Math.abs(o.q.top-s.q.top)>4||Math.abs(o.q.left-s.q.left)>4)&&!in_(s.e)}).map(s=>s.t.slice(0,24)),popped=now.filter(s=>!SAME(WAS,s)&&!in_(s.e)&&s.q.width*s.q.height>5000).map(s=>s.t.slice(0,24));
    const card=document.querySelector('#words .wcard.open'),o={moves:HELD.length,jumped,popped,cut:!card||HELD.some(a=>a.el===card&&a.effect.getKeyframes().every(k=>k.clipPath&&!k.transform))};window.HOLD=0;HELD.forEach(a=>a.go());return o});
  ok(n+': something moves',r.moves>0,r);if(/^Coffee words, a word/.test(t))ok(n+': under a finger, the card is uncovered where it stands',r.cut,r);ok(n+': nothing jumps to a new place, nothing just appears',!r.jumped.length&&!r.popped.length,r);
  await p.waitForTimeout(600);const left=await p.evaluate(()=>HELD.filter(a=>a.playState!=='finished'||getComputedStyle(a.el).clipPath!=='none'&&getComputedStyle(a.el).clipPath.startsWith('inset')).length);ok(n+': it ends where it stays',!left,left)}
await c.close()}
{const {c,p}=await open(true);await p.evaluate(()=>{window.HOLD=1;showTab('gear');gearTab('dials')});await p.waitForTimeout(600);await p.evaluate(()=>{HELD.length=0});await p.tap('#gear-dialpick button[aria-pressed=false]');await p.waitForTimeout(300);
  ok('reduced motion: nothing moves',!(await p.evaluate(()=>HELD.length)));await c.close()}
ok('no errors',!errs.length,errs);await b.close()})();
