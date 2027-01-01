// The design issues handed over on Dec 31 (#512, #513, #515-#519): each section as its mock-up shows it.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const errs=[];
const ok=(n,v,x)=>console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const page=async(theme,w,native)=>{const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,serviceWorkers:'block',reducedMotion:'reduce'});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
  await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());await p.addInitScript(a=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-theme',a[0]);if(a[1])window.Capacitor={isNativePlatform:()=>true,getPlatform:()=>'android',Plugins:{LocalNotifications:{}}}},[theme,native]);
  await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForFunction(()=>window.BEANS_OK&&typeof openBean==='function');await p.waitForTimeout(700);return [p,c]};
const on=async(p,js,t=1000)=>{await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.waitForTimeout(150);await p.evaluate(s=>{(0,eval)(s)},js);await p.waitForTimeout(t)};
const LOGP="goTab('beans');BVIEW='log';renderBeans();logTab('hi');renderLogList(true)";
for(const [th,w] of [['light',360],['dark',320]]){const [p,c]=await page(th,w);const t=th+' '+w+', ';
  // #512: one row of controls, then the timeline with Log a brew at its head under Today.
  await on(p,LOGP);
  const L=await p.evaluate(()=>{const R=e=>e.getBoundingClientRect(),mid=e=>Math.round(R(e).top+R(e).height/2),T=$('l-tabs'),F=$('lf-f'),S=$('lf-s'),N=$('l-new'),H=$('l-today').querySelector('h3'),vis=e=>!!e.getClientRects().length;
    return{row:[T,F,S].map(mid),wide:R(S).right-innerWidth*1,tabs:R(T).right<=R(F).left,round:[F,S].map(e=>[Math.round(R(e).width),Math.round(R(e).height)]),off:['l-csv','l-sharebtn','l-share'].filter(i=>vis($(i))),
      h:H.textContent,after:R(N).top>R(H).bottom-1,tall:Math.round(R(N).height),first:R(document.querySelector('#l-track .lg-e')).top>R(N).bottom,days:[...document.querySelectorAll('#log .lg-day h3')].map(e=>e.textContent),
      search:!!$('lf-q'),cut:[...N.querySelectorAll('b,small')].some(e=>e.scrollWidth>e.clientWidth+1)}});
  ok(t+'Brew log: the tabs, Filter and Sort share one row',Math.max(...L.row)-Math.min(...L.row)<=2&&L.tabs&&L.wide<=0&&L.round.every(r=>r[0]>=44&&r[0]===r[1]),L);
  ok(t+'Brew log: "Log a brew" heads the timeline under one "Today"',L.h==='Today'&&L.after&&L.first&&L.tall>=72&&!L.cut&&L.days.filter(d=>d==='Today').length===1,L);
  ok(t+'Brew log: search, download and the shared log are off History',!L.search&&!L.off.length,L);
  const o=await p.evaluate(()=>{const vis=i=>!!$(i).getClientRects().length;$('l-sharebtn').hidden=false;const r={};for(const k of ['ov','fr','hi']){logTab(k);r[k]=['lf-f','lf-s','l-csv','l-sharebtn'].filter(vis)}return r});
  ok(t+'Brew log: each tab brings its own buttons',o.ov.join()==='l-csv'&&o.fr.join()==='l-sharebtn'&&o.hi.join()==='lf-f,lf-s',o);
  // Search lives in the Filter sheet: the button counts as you type, nothing changes behind it until you apply, and the list says so.
  await on(p,'openLogFilter()',700);const all=await p.evaluate(()=>LOG.length);
  const foc=await p.evaluate(()=>document.activeElement.id);await p.fill('#lf-q','Guji');await p.waitForTimeout(200);
  const m=await p.evaluate(()=>({say:$('rs-done').textContent,behind:LF.q,rows:LLN}));await p.press('#lf-q','Enter');await p.waitForTimeout(700);
  const s=await p.evaluate(()=>({q:LF.q,n:LLN,open:$('selsheet').open,on:$('lf-f').getAttribute('aria-pressed'),name:$('lf-f').getAttribute('aria-label')}));
  ok(t+'Filter brews: search is on top, not focused, and waits for Show',foc!=='lf-q'&&m.behind===''&&m.rows===all&&new RegExp('Show '+s.n+' brew').test(m.say),{foc,m,s});
  ok(t+'Filter brews: Enter applies the search, and the Filter button says it is on',s.q==='Guji'&&s.n>0&&s.n<all&&!s.open&&s.on==='true'&&/Guji/.test(s.name),s);
  await on(p,'openLogFilter()',700);await p.click('#rs-clear');const cl=await p.evaluate(()=>$('lf-q').value);await p.click('#rs-done');await p.waitForTimeout(500);
  ok(t+'Filter brews: Clear empties the search too',cl===''&&(await p.evaluate(()=>LF.q===''&&LLN===LOG.length)),cl);
  // A new day: today's brews get their own day heading, and none is doubled.
  const nd=await p.evaluate(()=>{const same=(LOG_DAYS(),[...document.querySelectorAll('#log .lg-day h3')].map(e=>e.textContent));return same});
  ok(t+'Brew log: checking the day again adds no second "Today"',nd.filter(d=>d==='Today').length===1,nd);
  // #515: one strip of numbers on Beans, and Top 5's figures under its title.
  await on(p,"goTab('beans');BVIEW='top3';renderBeans()");
  const T5=await p.evaluate(()=>({strips:document.querySelectorAll('#beans :is(.rv-tix,.t5-tix)').length,sub:(document.querySelector('.crown-h>b>small')||{}).textContent}));
  ok(t+'Top 5: its figures are one line under the title',!T5.strips&&/\d+ origins? · \d+ roaster(y|ies) · [\d.]+ average/.test(T5.sub||''),T5);
  // #518: every passport stamp sits on the cream disc, light and dark.
  await on(p,"goTab('beans');BVIEW='passport';renderBeans()");
  const S=await p.evaluate(()=>[...new Set([...document.querySelectorAll('.pp-st img')].map(e=>getComputedStyle(e).backgroundColor))]);
  ok(t+'Passport: the stamps all sit on the same cream disc',S.length===1&&S[0]==='rgb(239, 228, 210)',S);
  // #513: the brewers come after the brews, before the collections, under their own heading.
  await on(p,"goTab('recipes')");
  const Q=await p.evaluate(()=>{const y=e=>e?e.getBoundingClientRect().top:-1,h=n=>[...document.querySelectorAll('#rhome h3')].find(e=>e.textContent.trim().startsWith(n));return[y(h('Brew by kind')),y(h('By brewer')),y(document.querySelector('.bshelf')),y(h('Collections'))]});
  ok(t+'Recipes: Brew by kind, then By brewer, then Collections',Q.every((v,i)=>v!==-1&&(!i||v>Q[i-1])),Q);
  // #516: Good to know is a list you read down, with nothing to swipe.
  await on(p,'openTips()');
  const G=await p.evaluate(()=>{const g=document.querySelector('.gk2'),r=[...g.children].map(e=>e.getBoundingClientRect()),d=$('tips-ok').getBoundingClientRect();return{side:g.scrollWidth-g.clientWidth,down:r.every((x,i)=>!i||x.top>=r[i-1].bottom),dots:document.querySelectorAll('.gk-dots').length,left:Math.round(r[0].left-d.left),right:Math.round(r[0].right-d.right)}});
  ok(t+'Good to know: the tips are one list in line with "Got it"',G.side<=0&&G.down&&!G.dots&&Math.abs(G.left)<=1&&Math.abs(G.right)<=1,G);
  // #517: each choice under the cup says what it does.
  await on(p,"goTab('dial');S.setting=baseX(S.grinder,S.brewer)+6;render()");
  const O=await p.evaluate(()=>[...document.querySelectorAll('#o-plan .oplan-o,.oplan-o')].filter(e=>e.getClientRects().length).map(e=>(e.querySelector('.oplan-t')||{}).textContent));
  ok(t+'Brew: each way to correct the cup has a name',O.length>0&&O.every(x=>x&&x.trim()),O);
  await c.close()}
// #519: Reminders are rows like the rest of Settings, each with its time and its switch (Android app).
{const [p,c]=await page('light',360,true);await on(p,"goTab('settings')");
  const R=await p.evaluate(()=>{const h=[...document.querySelectorAll('#settings h3.rh')].find(e=>/Reminders/.test(e.textContent)),l=h&&h.nextElementSibling;return l&&{list:l.className,rows:[...l.querySelectorAll('.setrow')].map(r=>({time:!!r.querySelector('.st-time'),tg:!!r.querySelector('[role="switch"],.tg,input[type="checkbox"]')})),old:document.querySelectorAll('.st-rem,.st-duo').length}});
  ok('Settings: Reminders are two rows, each with a switch',R&&/st-list/.test(R.list)&&R.rows.length===2&&R.rows.every(r=>r.tg)&&!R.old,R);await c.close()}
ok('no page errors',!errs.length,errs);await b.close()})();
