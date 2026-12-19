// Motion stays calm: no transition or animation in the styles bounces past where it's going by more than a quarter
// (springy curves read as dated and busy; the app's own --spring settles with a slight overshoot). Reads the source.
const fs=require('fs'),path=require('path');const ok=(n,c,x)=>console.log((c?'ok   ':'FAIL ')+n+(c?'':' '+JSON.stringify(x)));
const css=fs.readFileSync(path.join(__dirname,'..','..','src','template.html'),'utf8');
const bad=[];for(const m of css.matchAll(/(?:transition|animation)(?:-timing-function)?\s*:([^;}{"]*)/g))
  for(const c of m[1].matchAll(/cubic-bezier\(\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*,\s*([-\d.]+)\s*\)/g))if(+c[2]>1.25||+c[4]>1.25||+c[2]<-.25||+c[4]<-.25)bad.push(c[0]);
ok('no curve overshoots by more than a quarter',!bad.length,[...new Set(bad)]);
const sp=(css.match(/--spring:linear\(([^)]*)\)/)||[])[1]||'';const peak=Math.max(...sp.split(',').map(x=>parseFloat(x)).filter(x=>!isNaN(x)));
ok('the app\'s spring settles gently (peak under 5% over)',peak>=1&&peak<1.05,peak);
