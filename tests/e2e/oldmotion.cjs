// "When I tell you to add a new animation, you bring back the same old animation that we removed. Don't do that." (the owner, Dec 23)
// Between Nov 14 and Dec 23, 36 animations were taken out of the app. They were only five ideas under 36 names: fade in, rise, slide
// sideways, zoom a little, drop. So this looks at what an animation does, not what it's called: a removed name can't return, and
// a new animation can't be one of the five again. The ones in use on Dec 23 are listed below and stay as they are.
// The g- names are the small drawings that tipped, swung and turned as their page opened (Dec 24, taken out the same day: "Remove the shaking
// animation, I did not like it").
// sp-drift is the season's own drift behind the opening scene, going on until the app is ready ("Let it play"), not something arriving.
// bb-page and bb-page-out are the old app's own slide of a full page: "I love this animation and transition from the old app. Can we use these
// instead of the ones that are here now?" (the owner, Dec 31).
// If the owner asks for one of the five by name, add it to KEPT with their words.
const fs=require('fs'),path=require('path'),src=path.join(__dirname,'..','..','src');
const ok=(n,v,x)=>{console.log((v?'ok   ':'FAIL ')+n+(v||x===undefined?'':'  '+JSON.stringify(x)));if(!v)process.exitCode=1};
const GONE='adv-bwd adv-fwd bb-pop bb-push bb-tab bdpane bdzoom bf-scene-in bin bvin imgin page-back pmfly sec-in-l sec-in-r sec-rise sec-surface tab-in-l tab-in-r vt-drop vt-fade vt-in-l vt-in-r vt-out-l vt-out-r vt-pop-new vt-push-old vt-rise vt-show vt-sink vt-surface vt-t-in-l vt-t-in-r vt-t-out-l vt-t-out-r zoom-fade g-turn g-roll g-stir g-tip g-sway g-swing g-fan g-page'.split(' ');
const KEPT='ap-press bNew bb-dim bb-page bb-page-out bb-sheet bb-sheet-out bb-undim bd-in bd-mini bd-mt bd-out bd-pillout bfade bg-drop bn-land bn-legs bn-plank bn-top bp-grow chipon cx-drip cx-fill dlg-in dlg-out dn-in fabDrop fabDropOut fabIn fabMi fabPanel fabPanelOut fabScrim fabScrimOut fr-fade fr-up gmRipple item-in l-unfold lfpop lp-in mkpulse mx-in numpop og-out page-in page-out photoflash photoin phout pmPop pop-in pop-out ppBar rngpop scanline sfx-down sfx-up sheen sheet-down sheet-in2 sheet-up sp-bail sp-bloom sp-cup sp-drift sp-drop sp-dropsoff sp-fade sp-fill sp-flick sp-glow sp-gone sp-ground sp-leave sp-lift sp-out sp-plate sp-puff sp-shadow sp-svfill sp-up sp-v60 sp-vdrip spreel t5beam t5bob t5drop t5rise title-in tm-breathe tm-sum-in tmHoldP tmPulse tnIn tnIn2 tnPop tpPop upd-in upd-out vxtIn wOpen ym-in ym-out'.split(' ');
// Which of the five a motion is, or '' when it's something else: more than two steps, or anything besides opacity, a move and a scale
// (a turn, a drawn line, a fill, a shape, a colour).
function kind(body){body=body.replace(/var\([^()]*\)/g,'1px').replace(/calc\(([^()]*)\)/g,(m,x)=>x.split(/[*+]/)[0].trim());const steps=[...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(m=>[m[1].trim(),m[2].trim()]);if(steps.length>2)return '';
  const all=steps.map(s=>s[1]).join(';'),props=[...all.matchAll(/(?:^|;)\s*([\w-]+)\s*:/g)].map(m=>m[1]);if(props.some(p=>!/^(opacity|transform|translate|scale|visibility)$/.test(p)))return '';
  if(/rotate|skew|matrix|perspective/.test(all))return '';
  const num=v=>{const m=/-?\d*\.?\d+/.exec(v||'');return m?+m[0]:0};let x=0,y=0;
  for(const m of all.matchAll(/translate(X|Y|3d)?\(((?:[^()]|\([^()]*\))*)\)/g)){const a=m[2].split(/,(?![^(]*\))/);if(m[1]==='X')x=x||num(a[0]);else if(m[1]==='Y')y=y||num(a[0]);else{x=x||num(a[0]);y=y||num(a[1])}}
  for(const m of all.matchAll(/(?:^|;)\s*translate\s*:\s*([^;]+)/g)){const a=m[1].trim().split(/\s+/);x=x||num(a[0]);y=y||num(a[1])}
  return x?'slide sideways':y>0?'rise':y<0?'drop':/scale/.test(all)?'zoom':/opacity/.test(all)?'fade':''}
const css=fs.readFileSync(path.join(src,'template.html'),'utf8'),now={};
for(const m of css.matchAll(/@keyframes\s+([\w-]+)\s*\{/g)){let i=m.index+m[0].length,d=1;const a=i;while(d&&i<css.length){if(css[i]==='{')d++;else if(css[i]==='}')d--;i++}now[m[1]]=css.slice(a,i-1)}
const five=Object.keys(now).filter(n=>kind(now[n])).sort();
if(process.argv[2]==='list'){for(const n of five)console.log(kind(now[n]).padEnd(15),n.padEnd(14),now[n].replace(/\s+/g,' ').slice(0,90));console.log(five.length,'of',Object.keys(now).length);console.log(JSON.stringify(five))}
else{
  ok('the check itself knows the five ideas, and a new one',[['from{opacity:0}','fade'],['from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}','rise'],['0%{transform:translate3d(calc(var(--tx,24px)*.75),0,0)}100%{transform:none}','slide sideways'],
    ['from{transform:scale(1.08)}to{transform:none}','zoom'],['0%{transform:translate3d(0,-8px,0)}100%{transform:none}','drop'],['from{stroke-dashoffset:1}to{stroke-dashoffset:0}',''],['0%{transform:none}40%{transform:translateY(-6px)}100%{transform:none}',''],['from{transform:rotate(-8deg)}','']].every(([b,k])=>kind(b)===k));
  ok('no removed animation is back',!GONE.some(n=>now[n]),GONE.filter(n=>now[n]));
  const again=five.filter(n=>!KEPT.includes(n));ok('no new animation is one of the five old ideas again (think of another one)',!again.length,again.map(n=>n+': '+kind(now[n])));
  // The same for motion started from the code (element.animate with a start and an end).
  const js=fs.readdirSync(src).filter(f=>f.endsWith('.js')).flatMap(f=>[...fs.readFileSync(path.join(src,f),'utf8').matchAll(/\.animate\(\[\{([^{}]*)\},\{([^{}]*)\}\]/g)].map(m=>{const t=s=>s.replace(/'|"/g,'').replace(/,(?=\s*\w+\s*:)/g,';');return [f,m[0],kind('from{'+t(m[1])+'}to{'+t(m[2])+'}')]})).filter(x=>x[2]);
  const MAX=9;ok('nor is one started from the code ('+js.length+', '+MAX+' on Dec 23)',js.length<=MAX,js.map(x=>x[0]+' '+x[2]+' '+x[1].slice(0,80)));
}
