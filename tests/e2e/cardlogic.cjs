// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
// Share-card text and layout rules (#436–#438): hero sub-lines break between parts, a Story ends at a whole sentence,
// a log card never shows a lone tile, brew and log cards lead with the bag photo, and the season's moon or sun leaves
// the wide scene so the hero can draw it in its top corner.
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
const ok=(n,v,x)=>console.log((v?'ok  ':'FAIL')+' '+n+(v||x===undefined?'':'  ('+JSON.stringify(x)+')'));
const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.addInitScript(()=>{sessionStorage.setItem('bb-splashed','1')});await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));
await p.reload();await p.waitForTimeout(1500);
const r=await p.evaluate(async()=>{const x=new OffscreenCanvas(10,10).getContext('2d');x.font='600 28px sans-serif';const o={};
  // Sub-line: each line is made of whole parts, never a part cut across two lines.
  const sub='Hario V60 · 60 days off roast · Washed Ethiopia Guji';const parts=sub.split(' · ');
  const w=x.measureText('60 days off roast  ·  Washed Ethiopia Guji').width-4;
  const seg=bcWrapSeg(x,sub,w,2);o.seg=seg;o.segWhole=seg.every(l=>l.split(/\s+·\s+/).every(s=>parts.includes(s)));
  // Story: cut at the last whole sentence that fits, not mid-word with "…".
  const story='Coffee came to Yemen from Ethiopia. It was traded through the port of Mocha for two centuries. Monks drank it to stay awake through night prayers, and merchants carried it to Cairo and Istanbul. The word itself was first written down only in 1671.';
  const sw=x.measureText('It was traded through the port of Mocha for').width;
  const sl=bcSentences(x,story,sw,3);o.story=sl;o.storyEnds=/[.!?]$/.test(sl[sl.length-1])&&!sl.some(l=>/…/.test(l));
  // A short text that fits keeps its lines as bcWrap gives them.
  o.shortSame=JSON.stringify(bcSentences(x,'One line.',sw,3))===JSON.stringify(bcWrap(x,'One line.',sw,3));
  // Log cards: no row with a lone tile, and the bean is carried for the bag photo.
  const hand=Object.assign({},LOG.find(l=>!l.snap)||LOG[0],{snap:null,settings:'Hario V60 · 93°C',beanId:BEANS[0].id,coffee:beanTitle(BEANS[0])});
  o.tiles=[...LOG,hand].map(l=>{const m=logModel(l);return m.tiles?m.tiles.length:0});
  const hm=logModel(hand);o.hand=hm.tiles;o.handBean=hm.beanId===BEANS[0].id;
  // A bean without a bag photo gives no photo (the card keeps its brewer art).
  o.noPhoto=(await bcThumb(BEANS.find(b=>!b.img).id))===null&&(await bcThumb(null))===null;
  return o});
console.log(JSON.stringify(r));
ok('hero sub-line breaks between parts',r.segWhole&&r.seg.length===2,r.seg);
ok('origin Story ends at a whole sentence',r.storyEnds,r.story);
ok('text that fits is unchanged',r.shortSame);
ok('no log card has a lone tile',r.tiles.every(n=>n===0||n>=3),r.tiles);
ok('a hand log with only its temperature joins the coffee as one row of tiles',r.hand&&r.hand.length>=3&&r.hand[0][0]==='Temp',r.hand);
ok('hand log keeps its bean for the bag photo',r.handBean);
ok('no bag photo means no photo',r.noPhoto);
// The moon (winter) and sun (summer) leave the wide scene; spring and autumn have none.
for(const season of ['winter','summer','spring','autumn']){
  await p.evaluate(s=>localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s})),season);await p.reload();await p.waitForTimeout(800);
  const d=await p.evaluate(async()=>{const s=await bcSeason();return{k:s.k,disc:s.disc,big:/r="(1[5-9]|2\d)"/.test(SSN_WIDE[s.k]||'')}});
  ok(season+': card scene '+(d.big?'moves its '+(season==='summer'?'sun':'moon')+' to the hero':'has no disc to move'),d.k===season&&(d.big?!!d.disc&&d.disc.rays===(season==='summer'):!d.disc),d)}
ok('no errors',!errs.length,errs);await c.close();await b.close()})();
