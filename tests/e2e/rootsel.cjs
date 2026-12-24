// Output (screenshots, downloads) goes to tests/e2e/out, wherever this is run from.
{const o=require('path').join(__dirname,'out');require('fs').mkdirSync(o,{recursive:true});process.chdir(o)}
// No style rule ties a class or attribute the app switches on <html> or <body> to a bare element type.
// A rule like ".deco-rest .me-steam path" makes the browser restyle every <path> in the app when that class changes,
// hidden pages included (they pay for it on their next visit): that one cost 1,700 elements on opening the Brew log.
// The fix is a class on the target (".deco-rest .me-steam .ms"). Reads the source; no browser needed.
const fs=require('fs'),path=require('path');const SRC=path.join(__dirname,'..','..','src');
const ok=(n,c,x)=>console.log((c?'ok  ':'FAIL')+' '+n+(x!==undefined?'  ('+JSON.stringify(x)+')':''));
const js=fs.readdirSync(SRC).filter(f=>f.endsWith('.js')).map(f=>fs.readFileSync(path.join(SRC,f),'utf8')).join('\n');
const tpl=fs.readFileSync(path.join(SRC,'template.html'),'utf8');const code=js+'\n'+tpl;
// What the app switches on <html> and <body>: classes and data attributes, set directly or through a short name for
// the element (const h=document.documentElement).
const cls=new Set(),attrs=new Set();
const take=(recv,text)=>{const r=new RegExp('\\b'+recv+'\\.(?:classList\\.(?:add|toggle|remove)\\(\\s*[\'"]([\\w-]+)[\'"]|dataset\\.(\\w+)\\s*=|setAttribute\\(\\s*[\'"](data-[\\w-]+)[\'"]|removeAttribute\\(\\s*[\'"](data-[\\w-]+)[\'"])','g');
  let m;while((m=r.exec(text))){if(m[1])cls.add(m[1]);if(m[2])attrs.add('data-'+m[2].replace(/[A-Z]/g,c=>'-'+c.toLowerCase()));if(m[3])attrs.add(m[3]);if(m[4])attrs.add(m[4])}};
take('document\\.documentElement',code);take('document\\.body',code);
{const r=/(?:const|let|var|,)\s*(\w+)\s*=\s*document\.(documentElement|body)\b/g;let m;while((m=r.exec(code))){take(m[1],code.slice(m.index,m.index+4000))}}
// Settings that change the whole look restyle everything through the colour and size variables anyway.
for(const a of ['data-theme','data-vibe','data-accent','data-text','data-motion'])attrs.delete(a);
// Rules allowed on purpose, with why.
// Classes that never change once anything is drawn: app and droid are set in <head>. And thx is on only while the
// theme changes, which restyles everything anyway.
for(const c of ['app','droid','thx'])cls.delete(c);
const ALLOW={};
ok('found the switches on <html> and <body>',cls.size>3&&attrs.has('data-tab'),{classes:[...cls].sort(),attrs:[...attrs].sort()});
// Every selector in the app's styles, split at the top-level commas.
const css=[...tpl.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n').replace(/\/\*[\s\S]*?\*\//g,'');
const sels=[];{const r=/([^{}@;]+)\{/g;let m;while((m=r.exec(css))){const t=m[1].trim();if(!t||/^(from|to|\d+%)/.test(t))continue;
  let depth=0,cur='';for(const ch of t){if(ch==='('||ch==='[')depth++;if(ch===')'||ch===']')depth--;if(ch===','&&!depth){sels.push(cur.trim());cur=''}else cur+=ch}if(cur.trim())sels.push(cur.trim())}}
// The subject: the last compound (after the last combinator outside brackets), its pseudo-elements dropped.
const subject=s=>{let depth=0,last=0;for(let i=0;i<s.length;i++){const ch=s[i];if(ch==='('||ch==='[')depth++;else if(ch===')'||ch===']')depth--;else if(!depth&&/[\s>+~]/.test(ch))last=i+1}
  return [s.slice(0,last),s.slice(last).replace(/::?(before|after|placeholder|marker|selection|first-line|first-letter|backdrop|-webkit-[\w-]+)\b/g,'')]};
// What :not() and :has() name doesn't narrow the subject; what :is() and :where() name does.
const plain=c=>c.replace(/:(not|has)\([^)]*\)/g,'');
const tok=new RegExp('(\\.('+[...cls].map(c=>c.replace(/[-]/g,'\\-')).join('|')+')(?![\\w-]))|(\\[('+[...attrs].join('|')+')\\b)');
const bad=[];for(const s of sels){const [anc,subj]=subject(s);if(!anc.trim()||!tok.test(anc))continue;
  // Inside :is()/:where() every argument must name a class or id too: html.x :is(.a,.a *) restyles every element.
  const isArgs=[...plain(subj).matchAll(/:(?:is|where)\(([^()]*)\)/g)].flatMap(m=>m[1].split(','));
  if(!/[.#]/.test(plain(subj).replace(/:(?:is|where)\([^()]*\)/g,''))&&isArgs.some(a=>!/[.#]/.test(subject(a.trim())[1]))){if(!ALLOW[s])bad.push(s);continue}
  if(/[.#]/.test(plain(subj))||/^(html|body)$/.test(plain(subj).replace(/:[\w-]+(\([^)]*\))?/g,'').trim()))continue;if(ALLOW[s])continue;bad.push(s)}
ok('no rule restyles every element of a type when a page-wide switch changes',!bad.length,bad.slice(0,20));
ok('checked a real stylesheet',sels.length>2000,sels.length);
// A :has() on a page or a sheet (dialog#vd:has(.me-hero)) makes every change inside it, a photo loading, a row added,
// check the whole page or sheet again: 572 elements restyled on opening the Top 5 picker. A class set by the code does
// the same job.
const hasBig=sels.filter(s=>/(^|[\s>+~])(html|body|main|dialog|section)(#[\w-]+|\.[\w-]+)*:has\(/.test(s)||/^#(vd|timer|selsheet)(\.[\w-]+)*:has\(/.test(s));
ok('no :has() on a page, a sheet or the whole app',!hasBig.length,hasBig.slice(0,10));
