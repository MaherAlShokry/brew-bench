// Coffee page (coffee without a photo), Seasons look, light theme: the name strip turns the season's deep colour but
// the coffee name, roastery and big rating stay dark ink, so they almost vanish. Every season, every width.
{const o=require('path').join(__dirname,'out');for(const d of ['','bt','ed','nav','shots'])require('fs').mkdirSync(require('path').join(o,d),{recursive:true});process.chdir(o)}
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();let fails=0;const ok=(name,c,extra)=>{console.log((c?'ok   ':'FAIL ')+name+(extra?'  '+extra:''));if(!c)fails++};
for(const season of ['spring','summer','autumn','winter'])for(const w of [320,360,412]){const c=await b.newContext({viewport:{width:w,height:780},isMobile:true,hasTouch:true,deviceScaleFactor:2});
await c.addInitScript(s=>{sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-theme','light');localStorage.setItem('bb-ui',JSON.stringify({vibe:'seasons',season:s}))},season);
const p=await c.newPage();await p.route(u=>!u.href.startsWith('http://localhost'),r=>r.abort());
await p.goto('http://localhost:8099/index.html');await p.evaluate(require('./seed2.cjs'));await p.reload();await p.waitForTimeout(1200);
await p.evaluate(()=>openBean(BEANS[0].id));await p.waitForTimeout(900);
const r=await p.evaluate(()=>{const P=c=>{let v=c.match(/[\d.]+/g).map(Number);if(/^color\(/.test(c))v=[v[0]*255,v[1]*255,v[2]*255,v[3]];return [v[0],v[1],v[2],v[3]==null?1:v[3]]};
 const L=([r,g,b])=>{const f=x=>{x/=255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4};return .2126*f(r)+.7152*f(g)+.0722*f(b)};
 const bgOf=e=>{const st=[];for(let x=e;x;x=x.parentElement){const c=P(getComputedStyle(x).backgroundColor);if(c[3]>0){st.push(c);if(c[3]>=1)break}}let bg=[255,255,255,1];for(let i=st.length-1;i>=0;i--){const a=st[i][3];bg=[0,1,2].map(k=>st[i][k]*a+bg[k]*(1-a))}return bg};
 const cr=e=>{const bg=bgOf(e),f=P(getComputedStyle(e).color),fc=[0,1,2].map(k=>f[k]*f[3]+bg[k]*(1-f[3])),a=L(fc),b=L(bg);return +((Math.max(a,b)+.05)/(Math.min(a,b)+.05)).toFixed(2)};
 const name=document.querySelector('#vd .bp-hero .bd-capt>b'),rate=document.querySelector('#vd .bp-hon .hon-rt b');return {name:name&&cr(name),rate:rate&&cr(rate)}});
ok(season+' '+w+'px: coffee name readable on the name strip (>=3:1, large text)',r.name>=3,'contrast '+r.name+':1');
ok(season+' '+w+'px: rating "4½" readable on the honours card (>=3:1, large text)',r.rate>=3,'contrast '+r.rate+':1');
if(season==='winter'&&w===360)await p.screenshot({path:'namestrip.png'});await c.close()}
await b.close();process.exit(fails?1:0)})();
