// The Origins map and the Passport's map show their outlines as one picture, drawn once in the background: a phone's
// graphics chip traced all 31,000 points again on every visit and every frame of a zoom (1.7 s a visit on Android's web
// view). It must look like the drawn map did (world and zoomed in, light and dark, this month's harvest highlighted, a country
// picked), follow the theme, still take taps, never go blank, and leave the drawn map in place where a browser can't
// draw in the background.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');const sharp=require('sharp');(async()=>{const b=await chromium.launch({args:['--disable-lcd-text']});const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const open=async(theme,init)=>{const c=await b.newContext({viewport:{width:412,height:860},deviceScaleFactor:2,hasTouch:true,isMobile:true,serviceWorkers:'block',colorScheme:theme});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(()=>sessionStorage.setItem('bb-splashed','1'));if(init)await p.addInitScript(init);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>typeof showTab==='function'&&window.BEANS_OK);await p.waitForTimeout(1200);return p};
const ready=p=>p.waitForFunction(()=>document.querySelectorAll('#worldmap .land-im').length===1,null,{timeout:15000}).then(()=>p.waitForTimeout(500));
// How much of the map differs between the picture and the drawn shapes: pixels more than a hint apart (an edge's smoothing
// is a little different; a country missing, moved or in the wrong colour isn't a hint).
const cmp=async p=>{const m=p.locator('#worldmap'),A=await m.screenshot();await p.evaluate(()=>{const s=$('worldmap');s.classList.remove('landpic');s.querySelector('.land-im').style.display='none'});await p.waitForTimeout(350);const B=await m.screenshot();
  await p.evaluate(()=>{const s=$('worldmap');s.classList.add('landpic');s.querySelector('.land-im').style.display=''});await p.waitForTimeout(150);
  const [x,y]=await Promise.all([A,B].map(i=>sharp(i).resize(412).raw().toBuffer({resolveWithObject:true})));let n=0;for(let i=0;i<x.data.length;i+=x.info.channels)if(Math.max(...[0,1,2].map(k=>Math.abs(x.data[i+k]-y.data[i+k])))>40)n++;return {pct:+(n/(x.data.length/x.info.channels)*100).toFixed(2),A,B}};
for(const theme of ['light','dark']){const p=await open(theme);await p.evaluate(()=>showTab('map'));await ready(p);
  const st=await p.evaluate(()=>({shapes:document.querySelectorAll('#worldmap .land').length,drawn:[...document.querySelectorAll('#worldmap .land')].filter(e=>getComputedStyle(e).visibility!=='hidden').length}));
  ok(theme+': the outlines are one picture, none drawn as shapes',st.shapes>40&&st.drawn===0,st);
  const at=async n=>{const r=await cmp(p);ok(theme+', '+n+': the picture looks like the drawn map',r.pct<.6,r.pct);if(r.pct>=.6){require('fs').writeFileSync('mappic-'+theme+n.replace(/\W/g,'')+'-pic.png',r.A);require('fs').writeFileSync('mappic-'+theme+n.replace(/\W/g,'')+'-drawn.png',r.B)}};
  await at('the world');await p.click('#mapzoom [data-z="africa"]');await p.waitForTimeout(900);await at('zoomed to Africa');
  await p.click('#mapzoom [data-z="all"]');await p.waitForTimeout(900);
  const k0=await p.evaluate(()=>$('worldmap')._land);await p.evaluate(()=>document.querySelector('#mapseason [data-ss="now"]').click());await p.waitForFunction(k=>$('worldmap')._land!==k&&document.querySelectorAll('#worldmap .land-im').length===1,k0,{timeout:8000});await p.waitForTimeout(400);await at('harvest now highlighted');
  await p.evaluate(()=>document.querySelector('#mapseason [data-ss="now"]').click());await p.evaluate(()=>$('worldmap').scrollIntoView({block:'center',behavior:'instant'}));await p.waitForTimeout(900);
  // A tap on a country itself (Brazil's middle is clear of any dot's circle nearby).
  const pt=await p.evaluate(()=>{const s=$('worldmap'),m=s.getScreenCTM(),b=MAP.bbox.brazil,q=new DOMPoint(b[0][0]+(b[1][0]-b[0][0])*.55,b[0][1]+(b[1][1]-b[0][1])*.3).matrixTransform(m);return [q.x,q.y]});
  await p.touchscreen.tap(...pt);await p.waitForTimeout(900);ok(theme+': a tap on a country still picks it',await p.evaluate(()=>SEL==='brazil'),await p.evaluate(()=>SEL));await ready(p);await at('a country picked');
  if(theme==='light'){const k1=await p.evaluate(()=>$('worldmap')._land);
    // Never blank while the next picture is drawn.
    const blank=await p.evaluate(()=>new Promise(res=>{let n=0;const t0=performance.now();document.documentElement.dataset.theme='dark';const f=()=>{if(!document.querySelector('#worldmap .land-im'))n++;if(performance.now()-t0<1500)requestAnimationFrame(f);else res(n)};f()}));
    ok('changing to dark draws it again in the dark colours',await p.evaluate(k=>$('worldmap')._land!==k,k1));ok('and the map is never blank in between',blank===0,blank);await at('after changing the theme');
    await p.evaluate(()=>showTab('beans'));await p.waitForTimeout(700);await p.evaluate(()=>{bvStep(BVIEW,'passport');BVIEW='passport';renderBeanViews()});
    await p.waitForFunction(()=>document.querySelectorAll('#pp-map .land-im').length===1,null,{timeout:10000}).catch(()=>{});
    const pp=await p.evaluate(()=>[document.querySelectorAll('#pp-map .land').length,[...document.querySelectorAll('#pp-map .land')].filter(e=>getComputedStyle(e).visibility!=='hidden').length,document.querySelectorAll('#pp-map .land-im').length]);ok("the Passport's map is a picture too",pp[0]>40&&pp[1]===0&&pp[2]===1,pp)}
  await p.context().close()}
const o=await open('light',()=>{delete window.OffscreenCanvas});await o.evaluate(()=>showTab('map'));await o.waitForTimeout(2500);
ok('without background drawing the shapes themselves show',await o.evaluate(()=>{const l=[...document.querySelectorAll('#worldmap .land')];return l.length>40&&l.every(e=>getComputedStyle(e).visibility==='visible')&&!document.querySelector('#worldmap .land-im')}));
ok('no errors',!errs.length,errs);await b.close()})();
