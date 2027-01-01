// The sample coffees are dated October of this year. From January to October that is still to come, so until November the tests
// run as if it were 15 December last year, in Node and in the page (only the date moves: clocks tick as they do).
// tests/run.sh loads this before each test: node -r tests/e2e/seed-clock.cjs tests/e2e/NAME.cjs. A test that sets its own clock keeps it.
const n=new Date();
if(n.getMonth()<10){
  const back=n-new Date(n.getFullYear()-1,11,15,n.getHours(),n.getMinutes(),n.getSeconds(),n.getMilliseconds());
  const shift=back=>{const D=Date,now=()=>D.now()-back;globalThis.Date=new Proxy(D,{construct:(t,a,k)=>Reflect.construct(t,a.length?a:[now()],k),apply:()=>new D(now()).toString(),get:(t,k)=>k==='now'?now:Reflect.get(t,k)})};
  const {chromium}=require('playwright'),launch=chromium.launch;
  chromium.launch=async function(...a){const b=await launch.apply(this,a),context=b.newContext;b.newContext=async function(...o){const c=await context.apply(this,o);await c.addInitScript(shift,back);return c};return b};
  shift(back);
}
