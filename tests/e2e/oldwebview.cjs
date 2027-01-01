// The app has to start on Android 12's WebView (Chrome 91): Object.hasOwn (Chrome 93) stopped it from loading there for
// two days and nothing else noticed. This lists script features newer than Chrome 91 that have no fallback, and fails
// if the built page uses one. Add to the list when the app needs to run on a phone that lacks something.
const fs=require('fs'),path=require('path');
const ok=(c,m,x)=>console.log((c?'  ok  ':'  FAIL')+' '+m+(x!==undefined?'  ('+x+')':''));
const html=fs.readFileSync(path.join(__dirname,'..','..','index.html'),'utf8');
const js=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
const BAD=[[/Object\.hasOwn\s*\(/,'Object.hasOwn (Chrome 93)'],[/\.at\(\s*-/,'Array/String .at() (Chrome 92)'],[/\.findLast(Index)?\s*\(/,'findLast (Chrome 97)'],
 [/\bstructuredClone\s*\(/,'structuredClone (Chrome 98)'],[/\.to(Sorted|Reversed|Spliced)\s*\(/,'toSorted/toReversed/toSpliced (Chrome 110)'],[/Object\.groupBy|Map\.groupBy/,'groupBy (Chrome 117)']];
for(const [re,name] of BAD){const m=js.match(re);ok(!m,'no '+name+' in the app\'s scripts',m?js.slice(Math.max(0,m.index-60),m.index+40).replace(/\s+/g,' '):undefined)}
