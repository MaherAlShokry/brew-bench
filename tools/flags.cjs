// Ready-drawn copies of the country flags (vendor/flags/*.svg, flag-icons, MIT): <code>.webp (192x144, every flag up to
// ~48 px across) and <code>@l.webp (420x315, the Origins cards). A flag drawn from its SVG is a small document the phone
// parses, styles and lays out on the main thread the first time it shows (2,500 elements on a first Origins visit); a
// picture is decoded off it. The SVGs stay for the share cards, which draw flags large on a canvas.
// Run after adding or changing a flag: node tools/flags.cjs
const sharp=require('sharp'),fs=require('fs'),path=require('path');const D=path.join(__dirname,'..','vendor','flags');
(async()=>{for(const f of fs.readdirSync(D).filter(x=>x.endsWith('.svg'))){const c=f.slice(0,-4),svg=fs.readFileSync(path.join(D,f));
  await sharp(svg,{density:300}).resize(192,144,{fit:'fill'}).webp({quality:92,effort:6}).toFile(path.join(D,c+'.webp'));
  await sharp(svg,{density:600}).resize(420,315,{fit:'fill'}).webp({quality:90,effort:6}).toFile(path.join(D,c+'@l.webp'))}
  console.log('flags drawn')})();
