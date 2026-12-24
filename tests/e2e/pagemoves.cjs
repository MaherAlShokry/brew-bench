// "Now the animations are gone in some sections. I need simple animations to be included" (the owner, Dec 24). A page still opens at
// once (pagesnow.cjs); then one small drawing at its top does what the real thing does (GEST in app.js). Checked with real taps
// where there's a button to tap: something in view moves on every page and sheet, it's small, nothing keeps moving or is left
// marked, back brings the page as you left it, and with reduced motion nothing moves.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));if(!v)process.exitCode=1};
const open=async rm=>{const c=await b.newContext({viewport:{width:412,height:915},hasTouch:true,isMobile:true,serviceWorkers:'block',reducedMotion:rm?'reduce':'no-preference'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99')});
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seedbig.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(3000);
  // Every move that starts, with its size and whether it's on screen as it does.
  await p.evaluate(()=>{window.MV=[];addEventListener('animationstart',e=>{if(!/^g-/.test(e.animationName))return;const r=e.target.getBoundingClientRect();MV.push([e.animationName,Math.round(r.width),Math.round(r.height),r.bottom>60&&r.top<innerHeight-60&&r.right>0&&r.left<innerWidth])},true)});return p};
const p=await open(false),close=()=>p.evaluate(()=>openDialogs(1).reverse().forEach(d=>d.close()));
const nav=t=>()=>p.tap('.bottomnav [data-bn="'+t+'"]'),ev=s=>()=>p.evaluate(s=>{(0,eval)(s)},s),view=i=>()=>p.locator('#bg-views button').nth(i).tap(),none=[],big=[];
for(const [n,f] of [['Recipes',nav('recipes')],['a recipe',()=>p.locator('.rsh-open').first().tap()],['Beans',nav('beans')],['a coffee',()=>p.locator('#beans .crow').first().tap({position:{x:60,y:30}})],['Brew log',view(1)],['Roastery',view(2)],['Passport',view(3)],['Top 5',view(4)],['Coffees',view(0)],
  ['Explore',nav('explore')],['Varieties',()=>p.tap('#explore [data-go=variety]')],['a variety',ev("openVariety(V[0].id)")],['Settings',nav('settings')],['Brew',nav('dial')],['Origins map',ev("showTab('map')")],['a country',ev("selectOrigin('ethiopia',true)")],
  ['Processes',ev("showTab('process')")],['Championships',ev("showTab('champs')")],['a champion',ev("openChamp(CHAMPS[0])")],['The story of coffee',ev("showTab('history')")],['From seed to cup',ev("showTab('flow')")],['Flavour wheel',ev("showTab('wheel')")],['Coffee words',ev("showTab('words')")],['Techniques',ev("showTab('tech')")],['Gear and dials',ev("showTab('gear')")],
  ['the timer',ev("openTimer(2)")],['Log a brew',ev("openLogForm(false)")],['your profile',ev("openMe()")],['Trophies',ev("openTrophies()")],['an origin',ev("openOrigin('ethiopia')")],['a roastery',ev("openRoaster(BEANS[1].roaster)")]]){
  await p.evaluate(()=>{MV=[]});await f();await p.waitForTimeout(n==='a country'?900:550);const m=await p.evaluate(()=>MV);if(!m.some(x=>x[3]))none.push([n,m.length]);for(const x of m)if(x[1]*x[2]>412*915*.45)big.push([n,...x]);
  if(/^(a|an|the|your) |^Log a|^Trophies/.test(n)){await close();await p.waitForTimeout(450)}}
ok('a drawing in view moves on every page and sheet as it opens',!none.length,none);ok('and only small ones: never a page or a screenful',!big.length,big);
await p.waitForTimeout(900);ok('it plays once and leaves nothing behind',await p.evaluate(()=>document.querySelectorAll('main>.pgon [data-g^=t],main>.pgon [data-g=roll],main>.pgon [data-g=sway]').length===0&&!document.getAnimations().some(a=>/^g-/.test(a.animationName)&&a.playState==='running')));
await nav('explore')();await p.waitForTimeout(900);await p.tap('#explore [data-go=variety]');await p.waitForTimeout(900);await p.evaluate(()=>{MV=[];history.back()});await p.waitForTimeout(700);ok('going back shows the page as you left it',await p.evaluate(()=>$('explore').classList.contains('pgon')&&!MV.length),await p.evaluate(()=>MV));
const q=await open(true);for(const t of ['recipes','beans','explore','settings','dial']){await q.tap('.bottomnav [data-bn="'+t+'"]');await q.waitForTimeout(300)}ok('with reduced motion nothing moves',await q.evaluate(()=>!MV.length&&!document.querySelector('[data-g=tip],[data-g=fan],[data-g=roll]')),await q.evaluate(()=>MV));
ok('no errors',!errs.length,errs);await b.close()})();
