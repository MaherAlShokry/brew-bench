/* ================= UTIL ================= */
const $=id=>document.getElementById(id);
// The pages, the section tabs and the sheets, kept as lists the browser keeps up to date: searching the whole document
// for them (20,000 elements with a big gallery and log) cost a phone a few ms each time, several times on every tap.
const SECS=(document.querySelector('main')||document).getElementsByTagName('section'),TABS=document.getElementsByClassName('tab'),DIALOGS=document.getElementsByTagName('dialog');
const curSec=()=>{for(const s of SECS)if(s.classList.contains('on'))return s;return null};
const anyOpen=()=>{for(const d of DIALOGS)if(d.open)return true;return false};
const openDialogs=all=>[...DIALOGS].filter(d=>d.open&&(all||!d.classList.contains('closing')));
// Coalesce redraws from sliders and typing into one per frame, so dragging stays smooth.
const SOON=new Map();function soon(fn){if(!SOON.has(fn))SOON.set(fn,requestAnimationFrame(()=>{SOON.delete(fn);fn()}))}
const clamp=(v,a=0,b=10)=>Math.max(a,Math.min(b,v));
// Width of a string in a given CSS font, for sizing SVG labels.
const textW=(()=>{const c=document.createElement('canvas').getContext('2d');return(t,font)=>{c.font=font+' '+getComputedStyle(document.body).fontFamily;return c.measureText(t).width}})();
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// Saved data can be from an older version or damaged, so only accept the shape we expect.
function load(k,d){let v;try{const t=localStorage.getItem(k);v=t?JSON.parse(t):d}catch(e){return d}
  if(Array.isArray(d))return Array.isArray(v)?v.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):d;
  if(d===null||typeof d==='object')return v&&typeof v==='object'&&!Array.isArray(v)?v:d;return v}
const num=(v,d,a=-Infinity,b=Infinity)=>{v=+v;return Number.isFinite(v)?Math.min(b,Math.max(a,v)):d};
const oneOf=(v,list,d)=>list.includes(v)?v:d;
// LOGV counts changes to the brew log, so summaries built from it know when to work it out again.
var LOGV=0;function save(k,v){if(k==='bb-log'){LOGV++;if(typeof meSoon==='function')meSoon()}try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
// Sorts and filters you pick are kept for next time (Settings: "Sorts and filters"), all in one saved object. Set to
// reset, every list opens in its default order with nothing filtered; what you pick still applies while the app is open.
const VW_KEEP=(()=>{try{return (JSON.parse(localStorage.getItem('bb-ui')||'{}')||{}).views!=='reset'}catch(e){return true}})();
const VW=VW_KEEP?load('bb-views',{}):{};
// A saved pick, if it's still the right kind of value; otherwise the default.
const vwGet=(k,d,ok)=>{const v=VW[k];return v!==undefined&&(ok?ok(v):true)?v:d};
const vwStrs=v=>Array.isArray(v)&&v.every(x=>typeof x==='string'||typeof x==='number');
// Called whenever a list is drawn, so every way of changing a pick (a sheet, a shelf chip, a cleared filter) is kept.
// Explore's filters (varieties, championships) are never kept: each visit to the app starts them clear.
const VW_FRESH=new Set(['vf','chf','chb']);
function vwSet(k,v){if(VW_FRESH.has(k)){if(k in VW){delete VW[k];save('bb-views',VW)}return}const j=JSON.stringify(v);if(JSON.stringify(VW[k])===j)return;VW[k]=JSON.parse(j);save('bb-views',VW)}
// Run once the tap has been answered on screen: the next frame is drawn (the pressed row, the moved highlight), then fn.
// Building a sheet or a page inside the tap itself kept the screen still until all of it was ready.
const afterPaint=fn=>requestAnimationFrame(()=>setTimeout(fn,0));
// Show a pick at once (the tapped option pressed, the others not); the change it makes follows with afterPaint.
// Called from a tap: the tapped button shows pressed and is drawn, then fn runs (opening a sheet lays a lot out, which
// held the press back). Called from code, there's no tap to answer, so the caller runs it straight away (false).
// A tap is never lost to a redraw: when the thing under your finger is rebuilt between pressing and lifting (a list
// refreshing as a page settles), the browser drops the click. Then the tap goes to whatever is under your finger now.
{let P=null,clicked=0;
  addEventListener('pointerdown',e=>{if(!e.isPrimary||e.button)return;P={t:e.target,x:e.clientX,y:e.clientY,at:performance.now()}},{capture:true,passive:true});
  addEventListener('click',()=>{clicked=performance.now()},{capture:true,passive:true});
  addEventListener('pointerup',e=>{const p=P;P=null;if(!p||!e.isPrimary||p.t.isConnected||performance.now()-p.at>700)return;
    if(Math.abs(e.clientX-p.x)>10||Math.abs(e.clientY-p.y)>10)return;const at=performance.now();
    setTimeout(()=>{if(clicked>=at)return;const u=document.elementFromPoint(e.clientX,e.clientY);const b=u&&u.closest&&u.closest('button,a,[role=button],summary,label,[data-bean],[data-ro],[tabindex]');if(b&&!b.disabled)b.click()},40)},{capture:true,passive:true})}
function fromTap(fn){const ev=window.event;if(!ev||ev.type!=='click'||!ev.isTrusted)return false;
  const b=ev.target&&ev.target.closest&&ev.target.closest('button,a,[role=button],.tile,.qtool,.hubtile');if(b){b.classList.add('tapped-b');setTimeout(()=>b.classList.remove('tapped-b'),450)}
  afterPaint(fn);return true}
const pickNow=(sel,el)=>{document.querySelectorAll(sel).forEach(x=>x.setAttribute('aria-pressed',String(x===el)))};
// A tapped row stays lit (a tap ends before its click, so :active is already gone) until its sheet is up.
// From code (a click() with no person behind it) there's nothing to answer first, so it opens at once.
const tapOpen=(el,fn)=>{const ev=window.event;if(!ev||!ev.isTrusted){fn();return}el.classList.add('tapped');afterPaint(()=>{try{fn()}finally{setTimeout(()=>el.classList.remove('tapped'),350)}})};
const MQ=q=>!!(window.matchMedia&&window.matchMedia(q).matches);const RM=()=>MQ('(prefers-reduced-motion: reduce)')||document.documentElement.getAttribute('data-motion')==='reduced';
// A redraw that settles in: what it replaced (the outermost parts it rewrote, outside the sheets) fades up and drops a
// few pixels into place, so a list that changes in place (a filter, a sort, a brew deleted or brought back) is seen to
// change rather than jump. Only opacity and a small move: the compositor draws it; none with reduced motion.
function settleIn(fn){if(RM()||!Element.prototype.animate)return fn();const mo=new MutationObserver(()=>{});mo.observe(document.body,{childList:true,subtree:true});let r;
  try{r=fn()}finally{const ts=new Set();for(const m of mo.takeRecords()){const t=m.target;if(t.nodeType===1&&t.isConnected&&!t.closest('dialog:not(#vd),#toast,nav'))ts.add(t)}mo.disconnect();
    const outer=[];for(const t of ts){let p=t.parentElement,inner=false;while(p){if(ts.has(p)){inner=true;break}p=p.parentElement}if(!inner)outer.push(t)}
    for(const t of outer.slice(0,4))t.animate([{opacity:.3,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:240,easing:'cubic-bezier(.2,.8,.2,1)'})}
  return r}
/* Drawn icons in place of emoji: one line style (24-grid, round strokes in the text colour) across stats, trophies,
   seasons, moments and greetings. emoIc() swaps every known emoji in a bit of HTML for its icon; anything unknown
   (country flags, for one) is left as it is. */
const EMO_P={
 '☕':'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16 M8.5 3.5c-1 1 1 2 0 3 M12 3.5c-1 1 1 2 0 3',
 '🗺':'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z M9 4v14 M15 6v14',
 '🌱':'M12 21v-8 M12 13c0-4-3-6.5-7-6.5 0 4 3 6.5 7 6.5z M12 15c0-4 3-6.5 7-6.5 0 4-3 6.5-7 6.5z',
 '🧪':'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3 M7.3 15h9.4',
 '🔥':'M12 3c.8 3.6 5.5 5.6 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.6 1.4-3.9 2-6 1.6 1 2.6 2.6 2.6 4.6 1.2-1.8 1.3-5.4.9-9.1z',
 '🏷':'M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0z M8 8h.01',
 '🔁':'M4 12V9.5A3.5 3.5 0 0 1 7.5 6H19 M16 3l3 3-3 3 M20 12v2.5a3.5 3.5 0 0 1-3.5 3.5H5 M8 21l-3-3 3-3',
 '🏆':'M8 4h8v5a4 4 0 0 1-8 0z M8 5.5H5.5a2.5 2.5 0 0 0 2.6 4 M16 5.5h2.5a2.5 2.5 0 0 1-2.6 4 M12 13v4 M8.5 20.5h7 M9.5 17h5l1 3.5h-7z',
 '🛍':'M5 8h14l-1 12.5a1 1 0 0 1-1 .9H7a1 1 0 0 1-1-.9z M9 10V6.5a3 3 0 0 1 6 0V10',
 '🏁':'M5 21V4 M5 4.5c4-2 7 2 12 0v8c-5 2-8-2-12 0',
 '📍':'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
 '🌸':'M12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z M12 9.5C10 6 11 3.5 12 3c1 .5 2 3 0 6.5z M14.4 11.2c2.3-3.2 5-3.2 5.7-2.4.2 1.1-1.6 3.2-5.7 3.3z M13.4 14.2c3.6 1.5 4.2 4.2 3.5 5-1.1.4-3.5-1-3.9-5z M10.6 14.2c-.4 4-2.8 5.4-3.9 5-.7-.8-.1-3.5 3.5-5z M9.6 11.2c-4.1-.1-5.9-2.2-5.7-3.3.7-.8 3.4-.8 5.7 2.4z',
 '❄':'M12 3v18 M4.2 7.5l15.6 9 M4.2 16.5l15.6-9 M9.5 4.5 12 7l2.5-2.5 M9.5 19.5 12 17l2.5 2.5',
 '🍂':'M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15z M5 19l7.5-7.5',
 '☀':'M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z M12 2.5v2 M12 19.5v2 M2.5 12h2 M19.5 12h2 M5.3 5.3l1.4 1.4 M17.3 17.3l1.4 1.4 M5.3 18.7l1.4-1.4 M17.3 6.7l1.4-1.4',
 '🌙':'M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z',
 '✨':'M11 3l1.7 5.1L18 10l-5.3 1.9L11 17l-1.7-5.1L4 10l5.3-1.9z M18.5 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z',
 '🤝':'M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.7 5c2 0 3.3 1.2 4.3 2.6C12 6.2 13.3 5 15.3 5c3.3 0 5.1 3.4 3.7 6.4C19 15.6 12 20 12 20z M9 12l2 2 4-4',
 '💛':'M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.7 5c2 0 3.3 1.2 4.3 2.6C12 6.2 13.3 5 15.3 5c3.3 0 5.1 3.4 3.7 6.4C19 15.6 12 20 12 20z',
 '🐐':'M8 13.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M16.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M8 13.5c0-5 3-8.5 8-10 M16.5 11c-.5-3 0-5.5 1-7.5 M13 6c1.5-.2 3 .3 4.5 1.5',
 '🍒':'M8 13.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M16.5 11a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M8 13.5c0-5 3-8.5 8-10 M16.5 11c-.5-3 0-5.5 1-7.5',
 '🦁':'M12 3l7 3v5c0 5-3 8.5-7 10-4-1.5-7-5-7-10V6z M9 11.5h.01 M15 11.5h.01 M10 15.5c1.2.8 2.8.8 4 0',
 '📦':'M3.5 7.5 12 3.5l8.5 4L12 11.5z M3.5 7.5v9l8.5 4 8.5-4v-9 M12 11.5v9',
 '✍':'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',
 '🎯':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2z',
 '🏛':'M3 9.5 12 4l9 5.5 M5 10v8 M9.5 10v8 M14.5 10v8 M19 10v8 M3 20.5h18',
 '⛵':'M12 3v14 M12 4.5l6.5 11.5H12 M10 7.5 5 16h5 M3 18.5h18l-2 2.5H5z',
 '🛂':'M6 3h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M12 7.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6z M9 17h6',
 '🌍':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
 '🧭':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M15.5 8.5l-2 5-5 2 2-5z',
 '🍷':'M7 3h10l-.8 6.2a4.2 4.2 0 0 1-8.4 0z M12 13.5V21 M8.5 21h7',
 '📖':'M3.5 5.5A1.5 1.5 0 0 1 5 4h5a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H3.5z M20.5 5.5A1.5 1.5 0 0 0 19 4h-5a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6.5z',
 '👑':'M3.5 8l4.5 4 4-7 4 7 4.5-4-2 11h-13z',
 '☯':'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 3a4.5 4.5 0 0 0 0 9 4.5 4.5 0 0 1 0 9 M12 7h.01 M12 16.5h.01',
 '🦉':'M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10z M16 4l.6 1.4L18 6l-1.4.6L16 8l-.6-1.4L14 6l1.4-.6z',
 '⏱':'M12 8a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M12 11v3.5l2.2 1.5 M10 3h4 M12 3v5 M18.5 6.5l-1.3 1.3',
 '🧐':'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z M15.5 15.5 20.5 20.5',
 '👃':'M6 19c2-2 2-4 0-6s-2-4 0-6 M12 19c2-2 2-4 0-6s-2-4 0-6 M18 19c2-2 2-4 0-6s-2-4 0-6',
 '🏡':'M3.5 11 12 4l8.5 7 M5.5 9.5V20h13V9.5 M10 20v-5.5h4V20',
 '📝':'M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M15 3v4h4 M8.5 12h7 M8.5 16h5',
 '💯':'M12 9.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11z M8.5 10.5 6.5 3.5h3.5l2 4 2-4h3.5l-2 7 M12 13l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z',
 '📅':'M4.5 6h15a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z M3.5 10.5h17 M8 3.5v5 M16 3.5v5',
 '🧰':'M3.5 9h17v10.5a1 1 0 0 1-1 1h-15a1 1 0 0 1-1-1z M8.5 9V6.5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2V9 M3.5 13.5h17 M10.5 13.5v2h3v-2',
 '🧊':'M4 8l8-4 8 4v8l-8 4-8-4z M4 8l8 4 8-4 M12 12v8',
 '🎉':'M4 20l4.5-12 7.5 7.5z M14 3.5l.7 2 M20.5 10l-2 .7 M17.5 3l-1.2 3 M21 6.5l-3 1.2',
 '🌋':'M3 20.5l6-11 3.5 5 2.5-3.5 6 9.5z M10 5.5c.5-1 1.5-1.5 2.5-1.2 M14 4.5c1-.7 2.2-.6 3 .3',
 '⛰':'M3 20.5l6-11 3.5 5 2.5-3.5 6 9.5z',
 '📺':'M3.5 7.5h17a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1z M8 3.5l4 4 4-4',
 '🫘':'M12 3c4 0 7 4 7 9s-3 9-7 9-7-4-7-9 3-9 7-9z M12 3.5c-2 3 2 5.5 0 8.5s2 5.5 0 8.5',
 '🍋':'M5 19c-2-2-1.2-7.2 3-11.4S17 2.6 19 4.6s1.2 7.2-3 11.4S7 21 5 19z M8.5 15.5l7-7',
 '🍫':'M6 3h12v18H6z M6 9h12 M6 15h12 M12 3v18',
 '🫖':'M5 10h11v4.5a5.5 5.5 0 0 1-5.5 5.5h0A5.5 5.5 0 0 1 5 14.5z M16 11h1.5a2 2 0 0 1 0 4H16 M5 12.5H3 M8.5 10V8.5h4V10 M10.5 6v2.5',
 '🐦':'M4 15c3 0 5.5-2 6.5-5.2C11.6 6.6 14 5 16.5 5.5L21 7l-3 1.8c0 6.3-5 10.7-11.5 10 2-1 3-2.3 3-3.8',
 '📜':'M7 3h10.5A1.5 1.5 0 0 1 19 4.5V18a3 3 0 0 1-3 3H7 M7 3a2 2 0 0 0-2 2v2h4V5a2 2 0 0 0-2-2z M7 21a2 2 0 0 1-2-2V7 M11 8.5h5 M11 12.5h5',
 '📊':'M4 20.5h16 M6.5 20V13 M11 20V8 M15.5 20v-5 M20 20V5',
 '🧳':'M5 8h14a1.5 1.5 0 0 1 1.5 1.5v9A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-9A1.5 1.5 0 0 1 5 8z M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8 M8 8v12 M16 8v12',
 '🌉':'M2.5 18h19 M5 18V8 M19 18V8 M5 9.5c3 5 11 5 14 0 M9 12.7V18 M12 13.4V18 M15 12.7V18',
 '🎛':'M6 4v16 M12 4v16 M18 4v16 M4 9h4 M10 15h4 M16 7h4',
 '🔧':'M14.5 4.5a4.5 4.5 0 0 0-4.3 5.8L4 16.5 7.5 20l6.2-6.2a4.5 4.5 0 0 0 5.8-4.3l-2.7 2.7-3-3 2.7-2.7z',
 '🤲':'M4 13l3.5 5.5h9L20 13 M4 13V8.5 M20 13V8.5 M7.5 12.5c1.5-1 3-1 4.5 0 1.5-1 3-1 4.5 0',
 '📈':'M4 20.5h16 M4.5 16l5-5 3.5 3.5 6.5-7 M15.5 7.5h4v4',
 '🌟':'M12 3.5l2.5 5.3 5.8.7-4.3 4 1.1 5.7L12 16.4l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z M19 3v3 M17.5 4.5h3'
};
const EMO_RE=new RegExp('('+Object.keys(EMO_P).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')\uFE0F?','gu');
// Where the solid set has the same thing, the emoji draws as that (lit side, cut-out details); otherwise the line drawing.
const EMO_SX={'☕':'cup','🗺':'globe','🌍':'globe','🌱':'sprout','🧪':'flask','🔥':'flame','🏆':'trophy','🛍':'bag','🏁':'flag','📍':'pin','🌸':'flower','❄':'snow','🍂':'leaf','☀':'sun','🌙':'moon','✨':'acid','🧭':'compass','📖':'book','🫘':'bean','🎯':'target','🍒':'cherry','⛵':'ship','🌟':'star','📅':'calendar','📝':'pencil','✍':'pencil','💯':'medal','📦':'bag','🫖':'drop','🍋':'acid','🛂':'globe','📜':'book','🤝':'people','👑':'crown','🏛':'columns','🐐':'goat','🍷':'bitt','🧳':'suitcase','🏷':'tag','🌉':'bridge','🎛':'sliders','☯':'yinyang','🦁':'lion','🦉':'owl','⏱':'stopwatch','🧐':'lens','👃':'flower','💛':'heart','🔁':'repeat','🏡':'house','🧰':'toolbox','🔧':'wrench','🤲':'heart','📈':'bars','🧊':'cube','🎉':'party','🌋':'volcano','📺':'tv'};
const emoSVG=ch=>{if(!EMO_P[ch])return ch;try{const k=EMO_SX[ch]||EMO_SX[String(ch).replace(/\uFE0F/g,'')];if(k&&SXI[k])return SXI[k].replace('class="sxi"','class="sxi di"')}catch(e){}return '<svg class="di" viewBox="0 0 24 24" aria-hidden="true"><path d="'+EMO_P[ch]+'"/></svg>'};
// Text inside tags (attributes) and inside <option>, <textarea> and <title> stays as it is: those can't hold a drawing.
const EMO_TEST=new RegExp(EMO_RE.source,'u');
// Country flags are drawn, not the phone's emoji (which differ from phone to phone and look flat or cartoonish):
// a flag emoji becomes its flat flag (flag-icons, MIT, bundled in vendor/flags for the coffee origins).
const FLAG_RE=/([\u{1F1E6}-\u{1F1FF}])([\u{1F1E6}-\u{1F1FF}])/gu,FLAG_TEST=/[\u{1F1E6}-\u{1F1FF}]{2}/u;
const FLAG_SET=new Set('et ye ke rw bi tz ug cd mw co br pe bo ec pa cr gt sv hn ni mx jm id tl cn in vn pg th mm ss sa om ph la lk np tw cu do ht pr ve zm zw cm ci sl mg re ao bj cf km cg gq ga gh gn lr mu mz ng st sh za tg ae au bd bt kh fj jp my nc ws sb to vu bz gp mq tt ar gf gy py sr no dk gb ie us pl kr gr ch cl at be sk nl fi ro kw qa bh jo lb eg tr iq il ma tn dz ca de fr it es pt se is ee lv lt cz hu si hr rs ua ru ge am az kz sg hk mo nz lu bg cy mt al mk ba me by md li mc'.split(' '));
const flagImg=(a,b)=>{const c=String.fromCharCode(a.codePointAt(0)-0x1F1E6+97,b.codePointAt(0)-0x1F1E6+97);return FLAG_SET.has(c)?'<img class="flg" src="vendor/flags/'+c+'.svg" alt="" aria-hidden="true" decoding="async">':a+b};
function emoIc(s){s=String(s??'');const fl=FLAG_TEST.test(s);if(!fl&&!EMO_TEST.test(s))return s;let skip=0;
  return s.replace(/(<[^>]*>)|([^<]+)/g,(m,tag,txt)=>{if(tag){if(/^<(option|textarea|title)\b/i.test(tag))skip++;else if(/^<\/(option|textarea|title)\b/i.test(tag))skip=Math.max(0,skip-1);return tag}
    if(skip)return txt;if(fl)txt=txt.replace(FLAG_RE,(x,a,b)=>flagImg(a,b));return txt.replace(EMO_RE,(x,ch)=>emoSVG(ch))})}
// Every bit of HTML the app draws goes through emoIc, so a new screen can't bring emoji back by accident.
(()=>{const d=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');if(!d||!d.set)return;
  Object.defineProperty(Element.prototype,'innerHTML',{configurable:true,enumerable:d.enumerable,get(){return d.get.call(this)},
    set(v){d.set.call(this,typeof v==='string'&&this.namespaceURI==='http://www.w3.org/1999/xhtml'&&this.localName!=='textarea'&&this.localName!=='option'&&this.localName!=='select'?emoIc(v):v)}})
  const ia=Element.prototype.insertAdjacentHTML;Element.prototype.insertAdjacentHTML=function(w,h){return ia.call(this,w,typeof h==='string'?emoIc(h):h)}})();
// Restart a CSS animation without forcing a layout: if the class is already on, take it off and put it back two
// frames later (one frame for the browser to see it gone); if it isn't, just add it.
function replay(el,cls){if(!el)return;if(!el.classList.contains(cls)){el.classList.add(cls);return}el.classList.remove(cls);requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.add(cls)))}
// Ratings are drawn as coffee beans, filled to the rating (half a bean for a half), here and in the bean gallery.
const RB_G='<g transform="rotate(30 12 12)"><path class="bo" d="M12 2.6c4.1 0 6.6 4.3 6.6 9.4s-2.5 9.4-6.6 9.4-6.6-4.3-6.6-9.4 2.5-9.4 6.6-9.4z"/><path class="bc" d="M12.7 3.2c-2.4 2.6-.4 5.6-1.3 8.8s1.3 5.9-.6 8.8"/></g>';
const RB_SVG='<svg viewBox="0 0 24 24" aria-hidden="true">'+RB_G+'</svg>';
const beanRate=(r,cls)=>{let h='';for(let i=1;i<=5;i++){const f=r>=i?100:r>=i-0.5?50:0;h+='<span class="rb">'+RB_SVG+'<span class="rbf" style="width:'+f+'%">'+RB_SVG+'</span></span>'}return '<span class="brate'+(cls?' '+cls:'')+'" aria-hidden="true">'+h+'</span>'};
// A note with a button (Undo, Open) isn't covered by a plain one that comes while it's up (a trophy unlocked by the
// same save took Open away): the plain one waits and shows once the other has gone.
// A trophy's message leads with a small gold medal, like the ones in the cabinet.
let toastT,toastQ=null;function toast(m,kind){const t=$('toast');if(t.classList.contains('act')&&t.classList.contains('show')){toastQ=[m,kind];return}t.classList.remove('act');t.classList.toggle('tmed',kind==='tro');t.innerHTML=(kind==='tro'?'<i class="t-medal" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+ICO.trophy+'"/></svg></i>':'<i class="t-ic" aria-hidden="true">'+lIc('ok')+'</i>')+'<span>'+emoIc(esc(m))+'</span>';t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2600)}
// Good to know: a short sheet on what's easy to miss (Undo, backups, sharing, the widgets, offline use), shown once,
// a few seconds into a later visit (never on the very first one, and never over an open sheet), and again from
// Settings. TIPS_V goes up when there's something new to tell.
const TIPS_V=1;
function tipsList(){const sync=bbReady(()=>syncOn)&&syncOn();return[
  ['pencil','#8A5A3B','Changed your mind? Tap Undo','Deleting happens at once, with Undo at the bottom for a few seconds.'],
  ['download','#4F8A74',sync?'Your coffees follow your account':'Keep a backup',sync?'Signed in, everything you save syncs to your account.':'Everything stays on this phone. Save a backup in Settings, Your data.'],
  ['share','#C9964A','Share as an image or a PDF','Every Share makes a designed image in the look you pick, or a PDF.'],
  NATIVE?['phone','#9A7390','Brew Bench on your home screen','Touch and hold your home screen, then Widgets, Brew Bench.']
    :['phone','#9A7390','Works offline','Once opened, the app works without a connection.'],
  ['leaf','#6B8E4E','Freshness that fits the bag','Each coffee\u2019s freshness follows its roast, its origin and how you brew it.']].filter(Boolean)}
function openTips(){const d=$('vd');try{localStorage.setItem('bb-tips',String(TIPS_V))}catch(e){}
  // One tip to a card, side by side to swipe through: its icon on a plate in its own colour, the title and one line.
  const T=tipsList();
  $('vd-in').innerHTML='<div class="vd-head gk2-h" style="--c:#C9964A"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#C9964A"></i>Good to know</span><h2 id="vd-title">A few things worth knowing</h2></div>'+
    '<div class="vd-body"><div class="gk-tips gk2" tabindex="0" aria-label="Tips">'+T.map(([ic,c,t,x])=>'<div class="gk-tip" style="--gc:'+c+'"><span class="gk-pl">'+ico(ic,c)+'</span><span class="gk-tx"><b>'+esc(t)+'</b><small>'+esc(x)+'</small></span></div>').join('')+'</div>'+
    '<div class="gk-dots" aria-hidden="true">'+T.map((_,i)=>'<i'+(i?'':' class="on"')+'></i>').join('')+'</div>'+
    '<div class="actions"><button type="button" class="btn" id="tips-ok">Got it</button></div></div>';
  const row=d.querySelector('.gk2'),dots=[...d.querySelectorAll('.gk-dots i')];
  row.addEventListener('scroll',()=>{const c=row.firstElementChild;if(!c)return;const k=Math.round(row.scrollLeft/(c.offsetWidth+12));dots.forEach((x,i)=>x.classList.toggle('on',i===k))},{passive:true});
  $('vd-x').onclick=()=>d.close();$('tips-ok').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// Once: on a visit after the first (the first is for brewing), a few seconds after it opens (not minutes into what you're doing), when nothing else is open.
(()=>{let seen=0,first=false;try{seen=+localStorage.getItem('bb-tips')||0;first=!localStorage.getItem('bb-visits');localStorage.setItem('bb-visits',String((+localStorage.getItem('bb-visits')||0)+1))}catch(e){return}
  // Not under automated testing (navigator.webdriver), where a sheet appearing on its own would get in the way.
  if(seen>=TIPS_V||first||(navigator.webdriver&&!window.__tipsTest))return;
  setTimeout(()=>{const t=setInterval(()=>{if(document.hidden||anyOpen()||document.documentElement.classList.contains('splashing'))return;clearInterval(t);openTips()},1500)},window.__tipsTest||6000)})();
// The website opens from its saved copy; when a newer version has been saved in the background, offer to switch.
// The page carries a build stamp (BUILD_ID) and compares it with the saved copy's: on start, when the worker says it
// saved a new copy, and when the app comes back to the screen. Offered once per new version.
let UPD_SEEN='';const chkNewBuild=()=>{try{if(typeof BUILD_ID==='undefined'||!window.caches)return;caches.match('./index.html').then(r=>r&&r.text()).then(t=>{const m=t&&t.match(/const BUILD_ID="(\w+)"/);
  if(m&&m[1]!==BUILD_ID&&m[1]!==UPD_SEEN){UPD_SEEN=m[1];toastAct('A new version is ready','Reload',()=>location.reload())}}).catch(()=>{})}catch(e){}};
try{if(navigator.serviceWorker&&typeof BUILD_ID!=='undefined'){navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.type==='bb-updated')setTimeout(chkNewBuild,800)});
  addEventListener('load',()=>setTimeout(chkNewBuild,4000));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(chkNewBuild,1500)})}}catch(e){}
// Share and Edit are the same round icon button everywhere (with its name for screen readers and on hover).
function icoBtn(kind,attrs,label){return ib(kind==='edit'?'edit':'share',attrs,label)}
// A toast with a button, kept up a little longer so there is time to tap it.
function toastAct(m,label,fn){const t=$('toast');t.textContent='';t.classList.remove('tmed');t.classList.add('act');const sp=document.createElement('span');sp.textContent=m;const ti=document.createElement('i');ti.className='t-ic';ti.setAttribute('aria-hidden','true');ti.innerHTML=lIc(/undo/i.test(label)?'del':'ok');t.append(ti);const b=document.createElement('button');b.type='button';b.className='tact';b.textContent=label;
  const hide=()=>{t.classList.remove('show');if(toastQ){const q=toastQ;toastQ=null;setTimeout(()=>toast(...[].concat(q)),300)}};
  b.onclick=()=>{hide();fn()};t.append(sp,b);t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(hide,6000)}
// Deleting doesn't ask first; it offers Undo instead. What can't be taken back (photos removed from storage, a delete
// sent to a shared log) waits until the chance to undo has passed, or the page is closed.
const UNDO_PEND=new Set();
function undoToast(msg,undo,commit){const job={done:false,commit};const fin=()=>{if(job.done)return;job.done=true;UNDO_PEND.delete(job);try{commit&&commit()}catch(e){}};
  UNDO_PEND.add(job);const t=setTimeout(fin,6500);
  toastAct(msg,'Undo',()=>{if(job.done)return;job.done=true;clearTimeout(t);UNDO_PEND.delete(job);undo()})}
// Leaving finishes them too: the page closing, or (in the Android app, which can be stopped while in the background
// without the page ever closing) the app going to the background, so a delete always reaches a shared log.
const undoFlush=()=>{for(const j of [...UNDO_PEND]){j.done=true;try{j.commit&&j.commit()}catch(e){}}UNDO_PEND.clear()};
addEventListener('pagehide',undoFlush);document.addEventListener('visibilitychange',()=>{if(document.hidden)undoFlush()});
// A small, quick burst of beans from the button that was tapped (a celebration, not a curtain over the content).
function beans(n=10){if(RM())return;const el=document.activeElement,r=el&&el!==document.body?el.getBoundingClientRect():null;
  const x0=r?r.left+r.width/2:innerWidth/2,y0=r?r.top+r.height/2:innerHeight*.6;
  for(let i=0;i<n;i++){const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','-12 -8 24 16');s.setAttribute('width',12+Math.random()*6);s.classList.add('bean-fx');
    s.innerHTML='<ellipse rx="11" ry="7" fill="'+(['#8A5A3B','#6B4028','#A0714F','#6B8E4E'][i%4])+'"/><path d="M-9 0 Q0 -3 9 0" stroke="#F3EADC" stroke-width="1.6" fill="none"/>';
    s.style.left=x0+'px';s.style.top=y0+'px';document.body.appendChild(s);
    const a=-Math.PI/2+(Math.random()-.5)*2.2,d=60+Math.random()*70,dx=Math.cos(a)*d,dy=Math.sin(a)*d;
    s.animate([{transform:'translate(-50%,-50%) scale(.6)',opacity:1},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) rotate(${Math.random()*360-180}deg) scale(1)`,opacity:1,offset:.6},
      {transform:`translate(calc(-50% + ${dx*1.15}px),calc(-50% + ${dy+40}px)) rotate(${Math.random()*360-180}deg) scale(.9)`,opacity:0}],{duration:800+Math.random()*200,easing:'cubic-bezier(.2,.7,.3,1)',fill:'forwards'}).onfinish=()=>s.remove()}}
const ns='http://www.w3.org/2000/svg';

/* ================= GRINDERS ================= */
/* Every grinder maps its dial to one shared "effective size" scale, anchored on a V60:
   size = 1232 + (steps - v60) * k, where v60 is the grinder's typical V60 setting (in steps) and k is
   the effective size per step. Brewers sit on the same scale (from the calibrated ZP6 / K-Ultra table),
   so any grinder can be placed for any brewer, and one grinder's setting can be matched on another.
   fmt 'rot': 1Zpresso-style rotation.number.click ring (per clicks per rotation, 10 clicks per number).
   fmt 'num': a plain dial: shown as first + steps/sub (sub 3 = thirds, like 4, 4.1, 4.2); unit 'clicks' counts from closed. */
const V60_SIZE=56*22;
const GRINDER_LIB={
  zp6:{name:'ZP6 Special',full:'1Zpresso ZP6 Special',type:'manual',brand:'1Zpresso',fmt:'rot',per:90,um:22,min:20,max:90,v60:56,k:160/7.3,body:-0.4,clarity:1.2,espresso:false,
    burr:'48 mm hexagonal (six-sided) conical steel burrs, designed only for filter',adjust:'External ring: 9 numbers per turn, 10 clicks per number, 90 clicks per rotation, about 22 microns per click',
    range:'Filter roughly 4.5 to 7.0 (45 to 70 clicks). Below about 2.0 the burrs rub, so no espresso or Turkish.',cup:'The fewest fines in the 1Zpresso range: very clean, separated, high-clarity cups.',use:'Washed coffees, Geisha and Ethiopian landraces, V60, NEO, Origami, Chemex.'},
  kultra:{name:'K-Ultra',full:'1Zpresso K-Ultra',type:'manual',brand:'1Zpresso',fmt:'rot',per:100,um:20,min:5,max:130,v60:72,k:20,body:0.7,clarity:-0.2,espresso:true,
    burr:'48 mm heptagonal (seven-sided) "K burr" conical steel burrs, an all-rounder',adjust:'External ring: 10 numbers per turn, 10 clicks per number, 100 clicks per rotation, 20 microns per click. Can go past one full turn.',
    range:'Filter roughly 7.0 to 9.5 (70 to 95 clicks). Espresso around 2.5 to 4.5; French press and cold brew past one full turn.',cup:'More body and a rounder, more blended cup than the ZP6.',use:'Naturals and honeys, immersion, espresso, AeroPress, anything that tastes thin.'},
  jxpro:{name:'JX-Pro',full:'1Zpresso JX-Pro',type:'manual',brand:'1Zpresso',fmt:'rot',per:40,um:12.5,min:20,max:160,v60:92,k:13,body:0.4,clarity:0,espresso:true,
    burr:'48 mm conical steel burrs',adjust:'External ring: 4 numbers per turn, 10 clicks per number, 40 clicks per rotation, about 12.5 microns per click',
    range:'Espresso about 1.0.0 to 1.2.0; filter about 2.0.0 to 2.8.0.',cup:'Balanced with medium body.',use:'Espresso at home plus everyday filter.'},
  comandante:{name:'Comandante C40',full:'Comandante C40 MK4',type:'manual',brand:'Comandante',fmt:'num',unit:'clicks',sub:1,first:0,um:30,min:5,max:45,v60:25,k:55,body:0.3,clarity:0.4,espresso:false,
    burr:'39 mm "Nitro Blade" high-nitrogen steel conical burrs',adjust:'No numbers: count clicks from fully closed, about 30 microns per click',
    range:'AeroPress about 15 to 20 clicks, V60 about 22 to 28, French press about 30 to 35. Espresso needs a finer-step axle.',cup:'Clear yet sweet, very consistent.',use:'Pour-over and AeroPress; a classic travel grinder.'},
  c3:{name:'Timemore C3',full:'Timemore Chestnut C3',type:'manual',brand:'Timemore',fmt:'num',unit:'clicks',sub:1,first:0,min:6,max:32,v60:18,k:75,body:0.4,clarity:-0.3,espresso:false,
    burr:'38 mm S2C stainless steel conical burrs',adjust:'Count clicks from fully closed',
    range:'AeroPress about 13 to 17 clicks, V60 about 16 to 22, French press about 22 to 26. Stay above 6 clicks: finer can dull the burrs.',cup:'Sweet with fuller body; a little muddier than premium grinders.',use:'Budget pour-over and immersion.'},
  k6:{name:'Kingrinder K6',full:'Kingrinder K6',type:'manual',brand:'Kingrinder',fmt:'num',unit:'clicks',sub:1,first:0,um:16,min:15,max:200,v60:95,k:11,body:0.1,clarity:0.4,espresso:true,
    burr:'48 mm heptagonal conical steel burrs',adjust:'External dial, 60 clicks per turn, about 16 microns per click; count clicks from closed',
    range:'Espresso about 30 to 50 clicks, V60 about 85 to 105, French press about 130 to 150.',cup:'Clean and bright for the price.',use:'All-round value: espresso to French press.'},
  ode2:{name:'Fellow Ode Gen 2',full:'Fellow Ode Brew Grinder Gen 2',type:'electric',brand:'Fellow',fmt:'num',sub:3,first:1,min:0,max:30,v60:12,k:45,body:-0.2,clarity:0.8,espresso:false,
    burr:'64 mm flat stainless steel "Gen 2" brew burrs',adjust:'Dial 1 to 11 with two steps between numbers (31 settings)',
    range:'AeroPress about 3 to 5, V60 about 4 to 6, French press about 7 to 9. Not for espresso.',cup:'Very clear and separated: flat-burr filter clarity.',use:'Pour-over and batch brew.'},
  encore:{name:'Baratza Encore',full:'Baratza Encore',type:'electric',brand:'Baratza',fmt:'num',sub:1,first:1,min:0,max:39,v60:15,k:40,body:0.3,clarity:-0.5,espresso:false,
    burr:'40 mm conical steel burrs (M3)',adjust:'40 numbered settings',
    range:'AeroPress about 8 to 12, V60 about 14 to 18, French press about 28 to 32.',cup:'Fuller body, more fines; forgiving.',use:'Everyday drip, Chemex and French press.'},
  virtuoso:{name:'Baratza Virtuoso+',full:'Baratza Virtuoso+',type:'electric',brand:'Baratza',fmt:'num',sub:1,first:1,min:0,max:39,v60:15,k:40,body:0.2,clarity:-0.2,espresso:false,
    burr:'40 mm conical steel burrs (M2)',adjust:'40 numbered settings with a digital timer',
    range:'AeroPress about 8 to 12, V60 about 14 to 18, French press about 28 to 32.',cup:'Balanced, a step cleaner than the Encore.',use:'Pour-over, drip and immersion.'},
  wilfa:{name:'Wilfa Uniform',full:'Wilfa Svart Uniform',type:'electric',brand:'Wilfa',fmt:'num',sub:1,first:1,min:0,max:40,v60:19,k:30,body:0,clarity:0.4,espresso:false,
    burr:'58 mm flat steel burrs',adjust:'41 numbered settings, weight-based dosing',
    range:'AeroPress about 10 to 14, V60 about 18 to 22, French press about 34 to 38.',cup:'Even grind with good clarity.',use:'Filter coffee in a home kitchen.'},
  niche:{name:'Niche Zero',full:'Niche Zero',type:'electric',brand:'Niche',fmt:'num',sub:1,first:0,min:0,max:50,v60:40,k:25,pts:[[0,300],[14,573],[40,1232],[50,1716]],body:0.8,clarity:-0.3,espresso:true,
    burr:'63 mm conical steel burrs, single dosing',adjust:'Stepless dial numbered 0 to 50',
    range:'Espresso about 10 to 20, AeroPress about 20 to 30, V60 about 35 to 45, French press 45 to 50.',cup:'Rich, syrupy body; classic conical sweetness.',use:'Espresso first, filter too.'},
  df64:{name:'DF64',full:'Turin DF64 Gen 2',type:'electric',brand:'Turin',fmt:'num',sub:1,first:0,min:0,max:90,v60:52,k:18.8,body:0,clarity:0.6,espresso:true,
    burr:'64 mm flat steel burrs (stock Italmill); popular to upgrade',adjust:'Stepless dial numbered 0 to 90',
    range:'Espresso about 15 to 20, V60 about 45 to 65, French press about 75 to 90. Every DF64 is zeroed differently, so check yours.',cup:'Clear, flat-burr profile; depends on the burrs fitted.',use:'Single-dose espresso and filter.'},
  jmax:{name:'J-Max',full:'1Zpresso J-Max',type:'manual',brand:'1Zpresso',fmt:'rot',per:90,um:8.8,min:40,max:260,v60:164,k:8,body:0.6,clarity:0,espresso:true,
    burr:'48 mm conical steel burrs, espresso-focused',adjust:'External ring: 9 numbers per turn, 10 clicks per number, 90 clicks per rotation, about 8.8 microns per click',
    range:'Espresso roughly 0.7.0 to 1.0.0; filter roughly 1.6.0 to 2.2.0 (past one full turn).',cup:'Rich and textured; very fine steps for dialing espresso.',use:'Espresso first, filter too.'},
  jultra:{name:'J-Ultra',full:'1Zpresso J-Ultra',type:'manual',brand:'1Zpresso',fmt:'rot',per:100,um:8,min:40,max:280,v60:180,k:7.3,body:0.5,clarity:0.2,espresso:true,
    burr:'48 mm heptagonal conical steel burrs (the K-Ultra shape, tuned for espresso)',adjust:'External ring: 10 numbers per turn, 10 clicks per number, 100 clicks per rotation, 8 microns per click',
    range:'Espresso roughly 0.8.0 to 1.1.0; filter roughly 1.7.0 to 2.3.0.',cup:'Syrupy espresso, cleaner filter than the J-Max.',use:'Espresso and precise filter dialing.'},
  jx:{name:'JX',full:'1Zpresso JX',type:'manual',brand:'1Zpresso',fmt:'rot',per:30,um:25,min:10,max:90,v60:50,k:26,body:0.4,clarity:0,espresso:false,
    burr:'48 mm conical steel burrs',adjust:'Internal dial: 3 numbers per turn, 10 clicks per number, 30 clicks per rotation, about 25 microns per click',
    range:'AeroPress roughly 1.1.0 to 1.2.0; V60 roughly 1.1.5 to 1.2.5; French press 2.0.0 and up.',cup:'Balanced with medium body.',use:'Everyday filter and AeroPress on a budget.'},
  xpro:{name:'X-Pro',full:'1Zpresso X-Pro',type:'manual',brand:'1Zpresso',fmt:'rot',per:40,um:12.5,min:20,max:160,v60:92,k:13,body:0.4,clarity:0.1,espresso:true,
    burr:'48 mm conical steel burrs',adjust:'External ring: 4 numbers per turn, 10 clicks per number, 40 clicks per rotation, about 12.5 microns per click',
    range:'Espresso about 1.0.0 to 1.2.0; filter about 2.0.0 to 2.8.0.',cup:'Balanced with medium body; like the JX-Pro with a folding handle.',use:'Travel espresso and filter.'},
  xultra:{name:'X-Ultra',full:'1Zpresso X-Ultra',type:'manual',brand:'1Zpresso',fmt:'rot',per:60,um:12.5,min:20,max:170,v60:95,k:12.4,body:0.5,clarity:0.2,espresso:true,
    burr:'48 mm heptagonal conical steel burrs',adjust:'External ring: 6 numbers per turn, 10 clicks per number, 60 clicks per rotation, about 12.5 microns per click',
    range:'Espresso roughly 0.4.0 to 1.0.0; filter roughly 1.3.0 to 1.5.0.',cup:'Sweet and full; the compact version of the K burr.',use:'All-rounder for travel.'},
  kmax:{name:'K-Max / K-Plus',full:'1Zpresso K-Max, K-Plus and K-Pro',type:'manual',brand:'1Zpresso',fmt:'rot',per:90,um:22,min:10,max:120,v60:65,k:20,body:0.6,clarity:0,espresso:true,
    burr:'48 mm "K burr" conical steel burrs',adjust:'External ring: 9 numbers per turn, 10 clicks per number, 90 clicks per rotation, about 22 microns per click',
    range:'Espresso roughly 2.5 to 3.5; filter roughly 6.0 to 8.0; French press about 9.0 and up.',cup:'Full and sweet; the K-Ultra\'s older siblings.',use:'Filter with body, AeroPress, occasional espresso.'},
  q2:{name:'Q2 / Q Air',full:'1Zpresso Q2 S and Q Air',type:'manual',brand:'1Zpresso',fmt:'rot',per:30,um:25,min:8,max:90,v60:48,k:26,body:0.5,clarity:-0.1,espresso:false,
    burr:'38 mm heptagonal conical steel burrs',adjust:'Internal dial: 3 numbers per turn, 10 clicks per number, 30 clicks per rotation, about 25 microns per click',
    range:'AeroPress roughly 1.0.0 to 1.2.0; V60 roughly 1.1.5 to 1.2.5; French press 2.0.0 and up.',cup:'Sweet and a little heavier than bigger burrs.',use:'Small travel grinder for filter.'},
  cmdred:{name:'C40 + Red Clix',full:'Comandante C40 with Red Clix',type:'manual',brand:'Comandante',fmt:'num',unit:'clicks',sub:1,first:0,um:15,min:8,max:90,v60:50,k:27.5,pts:[[8,450],[16,573],[36,968],[50,1232],[66,1716],[90,2400]],body:0.3,clarity:0.4,espresso:true,
    burr:'39 mm "Nitro Blade" conical burrs',adjust:'Red Clix axle doubles the clicks: about 15 microns per click, counted from fully closed',
    range:'Espresso about 12 to 20 clicks, AeroPress about 30 to 40, V60 about 44 to 56, French press about 60 to 70.',cup:'The C40 cup with finer steps.',use:'When you want espresso and filter from a Comandante.'},
  c2:{name:'Timemore C2',full:'Timemore Chestnut C2',type:'manual',brand:'Timemore',fmt:'num',unit:'clicks',sub:1,first:0,min:3,max:36,v60:19,k:50,body:0.4,clarity:-0.4,espresso:false,
    burr:'38 mm stainless steel conical burrs',adjust:'Count clicks from fully closed. Stay above 3 clicks: finer can dull the burrs.',
    range:'AeroPress about 14 to 18 clicks, V60 about 18 to 22, French press about 26 to 30.',cup:'Sweet and full, with more fines.',use:'Entry-level pour-over.'},
  c3esp:{name:'C3 ESP Pro',full:'Timemore Chestnut C3 ESP Pro',type:'manual',brand:'Timemore',fmt:'rot',per:30,um:23.3,min:10,max:110,v60:56,k:21.3,body:0.4,clarity:-0.2,espresso:true,
    burr:'38 mm S2C conical steel burrs',adjust:'External dial: 3 numbers per turn, 10 clicks per number, 30 clicks per rotation, about 23 microns per click; read as rotation.number.click',
    range:'Espresso about 0.8 to 1.1 turns from zero (24 to 33 clicks, shown as 2.4 to 1.0.3); pour-over roughly 1.1.5 to 2.0.0.',cup:'Sweet and full.',use:'Budget espresso and filter.'},
  s3:{name:'Timemore S3',full:'Timemore Chestnut S3',type:'manual',brand:'Timemore',fmt:'num',sub:10,first:0,um:15,min:1,max:90,v60:58,k:21,body:0.1,clarity:0.6,espresso:false,
    burr:'42 mm stainless steel "S2C" conical burrs, tuned for filter',adjust:'External dial: 9 numbers with 10 clicks each (90 settings), about 15 microns per click',
    range:'AeroPress about 4.3 to 4.8, V60 about 5.0 to 6.5, Chemex about 6.2 to 7.0, French press about 8.0 to 9.0. Not for espresso (Timemore makes an S3 ESP for that).',cup:'Clean and sweet with good separation; a pour-over specialist.',use:'V60, Origami, Chemex, AeroPress.'},
  c3spro:{name:'C3S Pro',full:'Timemore Chestnut C3S Pro',type:'manual',brand:'Timemore',fmt:'num',sub:1,first:0,min:3,max:36,v60:18,k:66,body:0.4,clarity:-0.2,espresso:true,
    burr:'38 mm S2C stainless steel conical burrs',adjust:'External numbered dial; steps are smaller in the espresso zone than in the filter zone',
    range:'Espresso roughly 5 to 9, AeroPress about 14, V60 about 16 to 21, French press about 25. Stay above 3 to protect the burrs.',cup:'Sweet with medium body, a little cleaner than the C3.',use:'Budget all-rounder with an easy-to-read dial.'},
  k4:{name:'Kingrinder K4',full:'Kingrinder K4',type:'manual',brand:'Kingrinder',fmt:'num',unit:'clicks',sub:1,first:0,um:16,min:15,max:200,v60:95,k:11,body:0.3,clarity:0.2,espresso:true,
    burr:'48 mm conical steel burrs',adjust:'External dial, 60 clicks per turn, about 16 microns per click; count clicks from closed',
    range:'Espresso about 30 to 50 clicks, V60 about 85 to 105, French press about 130 to 150.',cup:'Balanced, a little more body than the K6.',use:'All-round value.'},
  k2:{name:'Kingrinder K0 / K1 / K2',full:'Kingrinder K0, K1 and K2',type:'manual',brand:'Kingrinder',fmt:'num',unit:'clicks',sub:1,first:0,um:18,min:10,max:160,v60:75,k:16.4,body:0.3,clarity:0.1,espresso:true,
    burr:'38 mm conical steel burrs (K0 and K1) and 48 mm (K2)',adjust:'Internal dial under the burr: 40 clicks per turn, about 18 microns per click; count clicks from closed',
    range:'Espresso about 20 to 35 clicks (K1 and K2), AeroPress about 50 to 70, V60 about 55 to 95, French press about 100 to 120.',cup:'Balanced with medium body; good value.',use:'Budget all-round hand grinding. The K0 is the pour-over model.'},
  c5esp:{name:'Timemore C5 ESP Pro',full:'Timemore Chestnut C5 ESP Pro',type:'manual',brand:'Timemore',fmt:'num',unit:'clicks',sub:1,first:0,um:15,min:8,max:130,v60:66,k:18.7,body:0.3,clarity:0.2,espresso:true,
    burr:'Conical steel burrs, tuned for espresso and filter',adjust:'External dial: 50 clicks per turn, about 15 microns per click; count clicks from closed',
    range:'Espresso about 20 to 35 clicks, V60 about 48 to 84 (66 is a good start: finer for light roasts, coarser for dark), French press about 90 and up.',cup:'Sweet and clean for the price.',use:'Espresso and pour-over from one hand grinder.'},
  c5pro:{name:'Timemore C5 Pro',full:'Timemore Chestnut C5 Pro',type:'manual',brand:'Timemore',fmt:'num',unit:'clicks',sub:1,first:0,um:31,min:3,max:30,v60:12,k:60,body:0.4,clarity:0,espresso:false,
    burr:'Conical steel burrs, tuned for filter',adjust:'External dial: 48 clicks per turn, about 31 microns per click; count clicks from closed',
    range:'AeroPress about 8 to 11 clicks, pour-over about 10 to 14, French press about 18 to 22. Not for espresso (the C5 ESP Pro is).',cup:'Sweet with medium body.',use:'Everyday pour-over with big, easy steps.'},
  x25:{name:'Comandante X25',full:'Comandante X25 Trailmaster',type:'manual',brand:'Comandante',fmt:'num',unit:'clicks',sub:1,first:0,um:28,min:3,max:38,v60:20,k:62,body:0.3,clarity:0.3,espresso:false,
    burr:'Compact conical "Nitro Blade" steel burrs',adjust:'No numbers: count clicks from fully closed, about 25 to 30 microns per click',
    range:'AeroPress about 12 to 16 clicks, V60 about 15 to 25, French press about 27 to 33.',cup:'The Comandante cup in a smaller, lighter body.',use:'Travel and camping pour-over.'},
  skerton:{name:'Hario Skerton Pro',full:'Hario Skerton Pro',type:'manual',brand:'Hario',fmt:'num',unit:'clicks',sub:1,first:0,min:1,max:18,v60:9,k:120,body:0.5,clarity:-0.8,espresso:false,
    burr:'38 mm ceramic conical burrs',adjust:'Count clicks from fully closed; large steps',
    range:'AeroPress about 6 to 7 clicks, V60 about 8 to 10, French press about 12 to 14.',cup:'Heavy body, muddier than steel burrs.',use:'Immersion and camping.'},
  minimill:{name:'Hario Mini Mill Plus',full:'Hario Mini Mill Slim Plus',type:'manual',brand:'Hario',fmt:'num',unit:'clicks',sub:1,first:0,min:1,max:16,v60:9,k:110,body:0.5,clarity:-0.9,espresso:false,
    burr:'ceramic conical burrs',adjust:'Count clicks from fully closed; large steps',
    range:'AeroPress about 6 to 7 clicks, V60 about 8 to 10, French press about 12 to 14.',cup:'Full body with lots of fines.',use:'Travel and immersion.'},
  porlex:{name:'Porlex Mini II',full:'Porlex Mini II',type:'manual',brand:'Porlex',fmt:'num',unit:'clicks',sub:1,first:0,min:1,max:18,v60:9,k:120,body:0.5,clarity:-0.7,espresso:false,
    burr:'ceramic conical burrs',adjust:'Count clicks from fully closed',
    range:'AeroPress about 6 to 8 clicks, V60 about 8 to 10, French press about 12 to 14.',cup:'Full body with fines.',use:'Travel; fits inside an AeroPress.'},
  opus:{name:'Fellow Opus',full:'Fellow Opus Conical Burr Grinder',type:'electric',brand:'Fellow',fmt:'num',sub:4,first:1,min:0,max:40,v60:18,k:36,body:0.6,clarity:-0.3,espresso:true,
    burr:'40 mm conical steel burrs',adjust:'Dial 1 to 11 with three marks between numbers (41 settings), plus an inner ring for finer espresso steps',
    range:'Espresso about 1 to 2 (use the inner ring), AeroPress about 3.2 to 4.2, V60 about 4.3 to 6, French press about 8 to 10.',cup:'Balanced with some body.',use:'Espresso to cold brew on one grinder.'},
  sgp:{name:'Breville Smart Grinder Pro',full:'Breville (Sage) Smart Grinder Pro',type:'electric',brand:'Breville',fmt:'num',sub:1,first:1,min:0,max:59,v60:23,k:24,pts:[[0,380],[11,573],[23,1232],[29,1408],[53,1716],[59,1810]],body:0.4,clarity:-0.5,espresso:true,
    burr:'40 mm conical steel burrs',adjust:'60 numbered settings with a timer; the espresso settings are packed into the low numbers, so steps are not even',
    range:'Espresso about 8 to 15, pour-over about 18 to 30 (V60 near 24, Chemex near 30), French press about 50 to 60.',cup:'Fuller body, some fines.',use:'Espresso machines and everyday brewing.'},
  oxo:{name:'OXO Conical Burr',full:'OXO Brew Conical Burr Grinder',type:'electric',brand:'OXO',fmt:'num',sub:1,first:1,min:0,max:14,v60:7,k:80,body:0.4,clarity:-0.6,espresso:false,
    burr:'40 mm conical steel burrs',adjust:'15 numbered settings',
    range:'AeroPress about 4 to 6, V60 about 7 to 9, French press about 12 to 15.',cup:'Full body, forgiving.',use:'Drip and French press.'},
  ek43:{name:'Mahlkönig EK43',full:'Mahlkönig EK43',type:'electric',brand:'Mahlkönig',fmt:'num',sub:10,first:0,min:0,max:160,v60:80,k:8.8,body:-0.2,clarity:0.9,espresso:true,
    burr:'98 mm flat cast steel burrs',adjust:'Stepless dial numbered 0 to 16 (read to one decimal)',
    range:'Dials vary by model and burr alignment. Roughly: espresso 0.3 to 1, AeroPress 5 to 7, V60 7.5 to 9, French press 12 to 14.',cup:'The café standard for clarity and high extraction.',use:'Specialty cafés, competition pour-over.'}
};
// Your own grinders, added in Gear (same fields; values in steps).
let CUSTOM_G=load('bb-custom-grinders',{});
for(const [id,g] of Object.entries(CUSTOM_G))if(!g||typeof g.name!=='string'||!Number.isFinite(g.v60)||!Number.isFinite(g.k)||g.k<=0)delete CUSTOM_G[id];
for(const g of Object.values(CUSTOM_G))delete g.pts;
const GRINDERS=Object.assign({},GRINDER_LIB,CUSTOM_G);
// One recipe "step" is the same change in grind size on every grinder, so offsets carry over exactly.
for(const G of Object.values(GRINDERS)){if(G.fmt==='num'){G.sub=G.sub||1;G.first=G.first||0}G.full=G.full||G.name}
// The grinders you use; the app shows settings for these.
let MYG=(()=>{try{const v=JSON.parse(localStorage.getItem('bb-mygrinders'));return Array.isArray(v)?v.filter(g=>typeof g==='string'&&GRINDERS[g]):[]}catch(e){return[]}})();if(!MYG.length)MYG=['zp6','kultra'];MYG=[...new Set(MYG)];
const gname=g=>GRINDERS[g]?GRINDERS[g].name:g;
function dial(g,c){const G=GRINDERS[g];c=Math.round(c);
  if(G.fmt==='rot'){const r=Math.floor(c/G.per),rem=c%G.per;return (r>0?r+'.':'')+Math.floor(rem/10)+'.'+(rem%10)}
  if(G.sub>1){const n=Math.floor(c/G.sub)+G.first,r=c%G.sub;return G.sub===10?n+'.'+r:(r?n+'.'+r:String(n))}
  return String(c+G.first)}
function dialHint(g,c){const G=GRINDERS[g];c=Math.round(c);
  if(G.fmt==='rot'){const r=Math.floor(c/G.per),rem=c%G.per;return (r?r+' rotation, ':'')+'number '+Math.floor(rem/10)+', click '+(rem%10)+' ('+c+' clicks)'}
  return G.unit==='clicks'?c+' clicks from fully closed':'setting '+dial(g,c)}
// Read a typed setting ("5.6", "1.2.4", "24", "4.1") back into steps.
function parseDial(g,str){const G=GRINDERS[g],p=String(str).trim().split(/[.,]/).map(x=>parseInt(x,10));if(p.some(isNaN)||!p.length)return null;
  if(G.fmt==='rot'){if(p.length===3)return p[0]*G.per+p[1]*10+p[2];if(p.length===2)return p[0]*10+p[1];return p[0]}
  if(G.sub>1)return (p[0]-G.first)*G.sub+(p[1]||0);return p[0]-G.first}
function roundG(g,v){const G=GRINDERS[g];return Math.round(clamp(v,G.min,G.max))}
// Where a brewer sits on the shared scale (from the tuned ZP6 / K-Ultra table).
function brewSize(b){const bb=BREWERS[b].base;return bb.zp6!=null?bb.zp6*22:bb.kultra!=null?sizeOf('kultra',bb.kultra):null}
const needsFine=b=>BREWERS[b].base.zp6==null;
// Grinders with uneven dials list [steps, size] points instead, and are read piecewise.
function interp(P,x,a,b){let i=1;while(i<P.length-1&&x>P[i][a])i++;const p=P[i-1],q=P[i];return p[b]+(x-p[a])*(q[b]-p[b])/(q[a]-p[a])}
const sizeOf=(g,c)=>{const G=GRINDERS[g];return G.pts?interp(G.pts,c,0,1):V60_SIZE+(c-G.v60)*G.k};
const stepsFor=(g,size)=>{const G=GRINDERS[g];return G.pts?interp(G.pts,size,1,0):G.v60+(size-V60_SIZE)/G.k};
// Move a setting by a change in grind size (160 on the shared scale is one recipe step), unrounded.
const shift=(g,c,ds)=>stepsFor(g,sizeOf(g,c)+ds);
// How far a setting sits from another, in recipe steps (positive = finer).
const stepsBetween=(g,from,c)=>(sizeOf(g,from)-sizeOf(g,c))/160;
// The ZP6 and K-Ultra each read their own table, as in the first version; other grinders are matched by grind size.
function defBase(g,b,raw){if((g==='zp6'||g==='kultra')&&BREWERS[b].base[g]!=null)return BREWERS[b].base[g];if(g==='zp6')return null;const G=GRINDERS[g],E=brewSize(b);if(E==null||(needsFine(b)&&!G.espresso))return null;
  const s=stepsFor(g,E);return s<G.min-0.5||s>G.max+0.5?null:raw?clamp(s,G.min,G.max):Math.round(clamp(s,G.min,G.max))}
let BASE=load('bb-base3',null);if(!BASE||typeof BASE!=='object')BASE={};
for(const g in BASE)if(!BASE[g]||typeof BASE[g]!=='object')delete BASE[g];
if(!BASE.zp6){const old=load('bb-base2',null);if(old&&old.zp6)for(const g of['zp6','kultra'])if(old[g]&&typeof old[g]==='object'){BASE[g]={};for(const k in old[g])if(Number.isFinite(old[g][k]))BASE[g][k]=old[g][k]}}
for(const g in BASE)for(const k in BASE[g])if(!BREWERS[k]||BASE[g][k]!==null&&!Number.isFinite(BASE[g][k]))delete BASE[g][k];
// The first version saved its whole default table as soon as you touched calibration, so those old defaults
// looked like your own settings and held back later corrections. A table that is mostly old defaults drops them.
{const OLD={zp6:{v60:56,neo:53,origami:55,kono:55,melitta:56,chemex:64,kalita:54,orea:52,april:54,pulsar:66,tricolate:42,sw:60,swneo:57,swi:66,clever:62,aeropress:44,frenchpress:78,siphon:50,moka:32,phin:36,dallah:60,cold:82,batch:58},
  kultra:{v60:72,neo:69,origami:71,kono:71,melitta:72,chemex:84,kalita:64,orea:68,april:70,pulsar:88,tricolate:58,sw:76,swneo:73,swi:86,clever:80,aeropress:62,frenchpress:102,siphon:66,espresso:36,moka:46,phin:52,cezve:10,dallah:78,cold:106,batch:76}};
  let ch=false;for(const g in OLD){const B=BASE[g];if(!B)continue;const ks=Object.keys(B);if(ks.length>=10&&ks.filter(k=>B[k]===OLD[g][k]||B[k]==null).length>=ks.length*0.7){for(const k of ks)if(B[k]===OLD[g][k]||B[k]==null)delete B[k];ch=true}}
  if(ch)save('bb-base3',BASE)}
// Once, on every device: back to the app's own calibration (asked for in October 2026). Your later changes stay.
try{if(!localStorage.getItem('bb-calreset1')){BASE={};save('bb-base3',BASE);localStorage.setItem('bb-calreset1','1')}}catch(e){}
// Once more for the K-Ultra when its original formula came back (November 2026): settings saved against the old curve
// would hide it. ZP6 calibration stays, as its formula never changed.
try{if(!localStorage.getItem('bb-calreset2')){if(BASE.kultra){delete BASE.kultra;save('bb-base3',BASE)}localStorage.setItem('bb-calreset2','1')}}catch(e){}
// Calibrating a brewer on one grinder says how fine you like that brewer, so your other grinders follow it on that
// brewer (the same grind size; averaged if you calibrated it on several). Cached; cleared when BASE changes.
let BOFF={};
// A brewer's other method (the Switch's full immersion) follows the brewer's calibration.
function boff(b){if(b in BOFF)return BOFF[b];const cb=BREWERS[b].of||b;let t=0,n=0;for(const g in BASE){const v=BASE[g]&&BASE[g][cb];if(v==null||!GRINDERS[g])continue;const d=defBase(g,cb,true);if(d!=null){t+=sizeOf(g,v)-sizeOf(g,d);n++}}return BOFF[b]=n?t/n:0}
function calX(g,b){const d=defBase(g,b,true);if(d==null)return null;const o=boff(b);if(!o)return d;const G=GRINDERS[g];return clamp(stepsFor(g,sizeOf(g,d)+o),G.min,G.max)}
// A nudge for a whole grinder ("my K-Ultra runs 2 clicks finer"), set in Settings > Grind settings: it moves every
// brewer on that grinder, on top of any brewer you've set yourself.
let GOFF=load('bb-goff',{});if(!GOFF||typeof GOFF!=='object')GOFF={};for(const g in GOFF)if(!Number.isFinite(GOFF[g])||!GRINDER_LIB[g]&&!CUSTOM_G[g])delete GOFF[g];
const gOff=g=>GOFF[g]||0;
// Your calibrated setting for a grinder on a brewer, or the estimate from the shared scale.
function base(g,b){const v=BASE[g]&&BASE[g][b];if(v!=null)return roundG(g,v+gOff(g));const x=calX(g,b);return x==null?null:roundG(g,Math.round(x)+gOff(g))}
// The same, unrounded: used when converting between grinders so the result lands on the nearest click.
function baseX(g,b){const v=BASE[g]&&BASE[g][b],x=v==null?calX(g,b):v;return x==null?null:clamp(x+gOff(g),GRINDERS[g].min,GRINDERS[g].max)}
const canGrind=(g,b)=>!!GRINDERS[g]&&base(g,b)!=null;
// First of your grinders that can do this brewer (falls back to any grinder in the library).
const capable=b=>MYG.find(g=>canGrind(g,b))||Object.keys(GRINDERS).find(g=>canGrind(g,b));
// On a pour-over (and the Switch and Clever) the ZP6 never goes past 7.0 (70 clicks, the top of its filter range):
// its burrs make so few fines that coarser drains too fast to taste of much. Only the ZP6 is held; other grinders keep
// their own setting. The coarsest offset, in recipe grind steps (negative is coarser).
const COARSE_CAP_T=['Cone dripper','Flat-bottom dripper','Valve and hybrid'];
function coarseCap(b){const B=BREWERS[b];if(!B||!COARSE_CAP_T.includes(B.type))return -Infinity;const zb=baseX('zp6',b),bs=zb!=null?sizeOf('zp6',zb):brewSize(b);return bs==null?-Infinity:(bs-sizeOf('zp6',70))/160}
function settingFor0(g,b,off){const bb=baseX(g,b);return bb==null?null:roundG(g,shift(g,bb,-Math.max(off,g==='zp6'?coarseCap(b):-Infinity)*160))}
// Kept per grinder, brewer and offset: every recipe card and sheet asks for each of your grinders on each redraw. The
// keys carry what the answer depends on (your calibration, the grinder's offset, the grinder itself), and the whole
// memory is dropped when the calibration's brewer offsets are (BOFF starts afresh on every grind change).
const SF_MEMO=new Map();let SF_OF=null;
function settingFor(g,b,off){if(SF_OF!==BOFF){SF_MEMO.clear();SF_OF=BOFF}
  const k=g+'|'+b+'|'+off+'|'+gOff(g)+'|'+(BASE[g]&&BASE[g][b]),G=GRINDERS[g],m=SF_MEMO.get(k);if(m&&m[0]===G)return m[1];
  const v=settingFor0(g,b,off);SF_MEMO.set(k,[G,v]);return v}
function gLabel(g,v){const G=GRINDERS[g];return G.name+' '+dial(g,v)+(G.unit==='clicks'?' clicks':'')}
/* ================= YOUR RECIPES ================= */
// Recipes you or your team create sit after the built-in ones in RECIPES, so the timer and dial-in work with them.
// World championship recipes join the built-in ones, so the timer and dial-in work with them.
for(const ch of CHAMPS){const r=ch.rec;if(!r)continue;
  if(r.same){const x=RECIPES.find(q=>q.name===r.same);if(x){x.champ=ch;ch.ri=RECIPES.indexOf(x);r.b=x.b;r.off=x.off}continue}
  // The champion's own grinder and setting set the grind when they were published; otherwise the recipe's description does.
  const g=r.grind&&r.grind.g;r.off=g&&GRINDERS[g]&&canGrind(g,r.b)?Math.round(stepsBetween(g,baseX(g,r.b),r.grind.c)*10)/10:(r.off||0);
  if(!r.steps||!r.water)continue;
  RECIPES.push({b:r.b,kind:r.kind||'other',name:ch.who+' ('+COMPS[ch.c].short+' '+ch.y+')',by:ch.who+', '+ch.y+' '+COMPS[ch.c].name+' champion',off:r.off,
    temp:r.temp||BREWERS[r.b].temp.def,temp2:r.temp2,dose:r.dose,water:r.water,why:r.why,steps:r.steps,tip:r.alt||'',champ:ch});ch.ri=RECIPES.length-1}
// Where a champion's full recipe was not published, a similar recipe already in the app is the starting point.
for(const ch of CHAMPS){const s=ch.rec&&ch.rec.start;if(s){const i=RECIPES.findIndex(q=>q.name===s);if(i>=0)ch.si=i}}
const BUILTIN_N=RECIPES.length,RKINDS=['pulse','single','imm','aero','esp','hybrid','46','other'];
const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
// Recipes can arrive from links and other phones, so every field is checked.
// The NEO is an add-on: a recipe saved for the V60 NEO or the NEO Switch moves to the V60 or the Switch, its grind kept
// (the offset moves by the gap between the baselines, in recipe grind steps). A full-immersion Switch recipe keeps its
// own grind baseline behind the scenes; it shows as the Switch everywhere.
const RMOVE={neo:['v60',0.41],swneo:['sw',0.41]};
function sanRec(r){if(!r||typeof r!=='object'||!BREWERS[r.b])return null;const name=str(r.name,60);if(!name)return null;
  const mv=RMOVE[r.b];if(mv)r=Object.assign({},r,{b:mv[0],off:(+r.off||0)+mv[1]});
  const steps=(Array.isArray(r.steps)?r.steps:[]).map(x=>str(x,160)).filter(Boolean).slice(0,20);
  return{id:str(r.id,40)||('r'+Date.now().toString(36)+Math.random().toString(36).slice(2,6)),custom:true,b:r.b,kind:RKINDS.includes(r.kind)?r.kind:'other',name,by:str(r.by,60),author:str(r.author,30),
    dose:num(r.dose,15,1,200),water:num(r.water,250,5,3000),temp:num(r.temp,93,0,100),off:num(r.off,0,-4,4),why:str(r.why,400),tip:str(r.tip,300),steps:steps.length?steps:['0:00 brew.'],ts:num(r.ts,Date.now()),base:typeof r.base==='string'&&/^r:[\w-]{1,64}$/.test(r.base)?r.base:''}}
let CREC=load('bb-myrecipes',[]).map(sanRec).filter(Boolean);
function syncRecipes(){RECIPES.length=BUILTIN_N;CREC.slice().sort((a,b)=>a.ts-b.ts).forEach(r=>RECIPES.push(r))}
syncRecipes();
// The NEO is an add-on, not a brewer: the V60 NEO and NEO Switch are the V60 and the Switch, and the Switch used as a full
// immersion is the Switch too. One name, one choice, their recipes together. Their data stays so old brews and recipes
// still open, but nothing offers them as a brewer of their own.
const TWIN={neo:'v60',swneo:'sw',swi:'sw'},CANONB=b=>TWIN[b]||b;
for(const k in TWIN)if(BREWERS[k])BREWERS[k].name=BREWERS[TWIN[k]].name;
const MODEL=Object.keys(BREWERS).filter(k=>BREWERS[k].model&&!TWIN[k]);
// A method of another brewer (the Switch used as a full immersion) isn't listed as a brewer of its own.
const LISTED=k=>!BREWERS[k].of&&!TWIN[k],METHODS=k=>Object.keys(BREWERS).filter(x=>BREWERS[x].of===k&&!TWIN[x]);
function brewerOptions(list){const types=[...new Set(list.map(k=>BREWERS[k].type))];return types.map(t=>'<optgroup label="'+t+'">'+list.filter(k=>BREWERS[k].type===t).map(k=>'<option value="'+k+'">'+esc(BREWERS[k].name)+'</option>').join('')+'</optgroup>').join('')}

/* ================= VARIETY HELPERS ================= */
const SUBM={panama:{},costarica:{sweet:0.2,acid:-0.2,clarity:-0.1},colombia:{body:0.3,clarity:-0.1,sweet:0.1},ethiopia:{body:-0.2,acid:0.2},other:{clarity:-0.2,body:0.1}};
function vById(id){return VBY[String(id).split(':')[0]]}
function vParams(id){const [b,s]=String(id).split(':');const v=VBY[b];const m=Object.assign({},FAM[v.fam].d,v.m||{});if(s&&SUBM[s])for(const k in SUBM[s])m[k]=(m[k]||0)+SUBM[s][k];return m}
function vName(id){const [b,s]=String(id).split(':');const v=VBY[b];if(s&&v.subs){const x=v.subs.find(q=>q.k===s);if(x)return x.name}return v.name}
// The lists show each variety once, by its short name (no brackets), A to Z within its family. Where a variety tastes
// different by region (Geisha), the Region field picks that profile; see effVariety.
const shortName=n=>String(n).replace(/\s*\([^)]*\)/g,'').replace(/\s+/g,' ').trim();
const byShort=(a,b)=>shortName(a).localeCompare(shortName(b));
function varietyOptions(){let h='';for(const f in FAM){const list=V.filter(v=>v.fam===f&&v.id!=='arabica').sort((a,b)=>byShort(a.name,b.name));if(!list.length)continue;
  h+='<optgroup label="'+FAM[f].name+'">'+list.map(v=>'<option value="'+v.id+'">'+esc(shortName(v.name))+'</option>').join('')+'</optgroup>'}return h}
// A variety with regional profiles takes the one for the region (or "other origins"); without a region, the variety itself.
function effVariety(base,region){const v=VBY[base];if(!v||!v.subs||!region)return base;const x=v.subs.find(q=>q.k===region)||v.subs.find(q=>q.k==='other');return x?base+':'+x.k:base}
function regionOptions(){const O=ALLO();return '<option value="">Not sure</option>'+Object.keys(O).sort((a,b)=>O[a].name.localeCompare(O[b].name)).map(k=>'<option value="'+k+'">'+esc((O[k].flag?O[k].flag+' ':'')+O[k].name)+'</option>').join('')}
function processOptions(){return Object.entries(PCAT).map(([c,n])=>'<optgroup label="'+n+'">'+Object.entries(PROCESSES).filter(([,p])=>p.cat===c).sort(([,a],[,b])=>byShort(a.name,b.name)).map(([k,p])=>'<option value="'+k+'">'+esc(shortName(p.name))+'</option>').join('')+'</optgroup>').join('')}
const ALLO=()=>({...O,...PTS});
// Any origin, on the map (ALLO) or off it (XO). A stored origin that is neither becomes '' ("not sure").
// A blend is a coffee of several origins: its origin is 'blend' and its parts are in b.blend. It isn't a country, so it
// stays out of ALLO and XO (the map, the origin lists and the label reader's countries).
const BLEND_O={name:'Blend',flag:'\u{1F30D}',reg:'blend',subs:['Many origins']};
const oInfo=k=>ALLO()[k]||XO[k]||(k==='blend'?BLEND_O:null);
// A coffee's country, for counting origins: a blend has several, so it counts as none (it has its own stamp).
const realO=b=>b&&b.origin&&b.origin!=='blend'?b.origin:'';
const okOrigin=k=>typeof k==='string'&&oInfo(k)?k:'';
// A blend's parts: up to four, each an origin (not another blend) and an optional region, no repeats.
const okBlend=l=>{const out=[],seen=new Set();for(const p of Array.isArray(l)?l:[]){const o=p&&okOrigin(p.o);if(!o||o==='blend')continue;const r=String(p.r==null?'':p.r).replace(/[\u0000-\u001f]/g,' ').trim().slice(0,40),k=o+'|'+r.toLowerCase();if(seen.has(k))continue;seen.add(k);const pc=Math.round(+(p&&p.p)||0),x=r?{o,r}:{o};if(pc>=1&&pc<=99)x.p=pc;out.push(x);if(out.length>=4)break}return out};
const originName=k=>(oInfo(k)||{}).name||k;
// The origin key for a country as written ("Oman", "oman", "Côte d'Ivoire"), or ''.
const originByName=n=>{const f=fold(String(n||'')).replace(/\(.*$/,'').trim();if(!f)return '';const all={...ALLO(),...XO};
  return Object.keys(all).find(k=>k===f||fold(all[k].name).replace(/\(.*$/,'').trim()===f)||''};
// The origin dropdown: each region's countries, on the map or not, in name order.
const originOptions=()=>{const all={...ALLO(),...XO};return Object.entries(REG).map(([rk,r])=>'<optgroup label="'+r.name+'">'+Object.keys(all).filter(k=>all[k].reg===rk)
  .sort((a,b)=>all[a].name.localeCompare(all[b].name)).map(k=>'<option value="'+k+'">'+esc(all[k].name)+'</option>').join('')+'</optgroup>').join('')};

/* ================= STATE ================= */
let S=Object.assign({grinder:'zp6',setting:56,brewer:'v60',temp:93,ratio:15,bloom:45,agit:'med',roast:'light',process:'washed',variety:'caturra',rec:null,dose:15,goal:'balance',amt:'mid',age:14,tuned:null},load('bb-state',{}));
S.agit=oneOf(S.agit,['low','med','high'],'med');S.roast=oneOf(S.roast,['light','medium','dark'],'light');
// The beans you're brewing: a coffee from your gallery or a scan, so shared cards can say which coffee it was.
const okSBean=b=>{if(!b||typeof b!=='object')return null;const id=/^[a-z0-9]{4,24}$/,o={name:str(b.name,60),roaster:str(b.roaster,50),origin:okOrigin(b.origin),id:id.test(b.id)?b.id:'',scan:id.test(b.scan)?b.scan:''};return o.name?o:null};
S.bean=okSBean(S.bean);
S.setting=num(S.setting,56);S.temp=num(S.temp,93);S.ratio=num(S.ratio,15);S.bloom=num(S.bloom,45);if(S.rec!=null&&!RECIPES[S.rec])S.rec=null;
S.dose=num(S.dose,15,3,120);if(!(S.wfix>=30&&S.wfix<=2000))S.wfix=null;S.age=Math.round(num(S.age,14,0,90));if(!S.tuned||typeof S.tuned!=='object')S.tuned=null;
if(typeof S.variety!=='string'||!vById(S.variety))S.variety='caturra';S.region=(S.region!=='blend'&&okOrigin(S.region))||(S.variety.includes(':')?okOrigin(S.variety.split(':')[1]):'');S.brewer=CANONB(S.brewer);if(!BREWERS[S.brewer]||!BREWERS[S.brewer].model)S.brewer='v60';if(!PROCESSES[S.process])S.process='washed';
if(S.grinder==='kultra'&&S.setting<30&&S.setting>5&&S.setting%1)S.setting=Math.round(S.setting*10);
// If the saved grinder is gone or can't do this brewer, move to one of yours and carry the grind across, never the raw click number.
if(!MYG.includes(S.grinder)||!canGrind(S.grinder,S.brewer)){const g=MYG.find(x=>canGrind(x,S.brewer))||capable(S.brewer);
  S.setting=GRINDERS[S.grinder]&&canGrind(S.grinder,S.brewer)&&canGrind(g,S.brewer)?convertSetting(S,g,S.brewer):base(g,S.brewer);S.grinder=g}
S.setting=roundG(S.grinder,S.setting);
let LOG=load('bb-log',[]),LFL=[];

/* ================= MODEL ================= */
// The recipe's own settings sit at its brewer's sweet spot; a cold or out-of-range temperature counts as the brewer's nearest one.
/* How much each lever moves extraction (D = 0 is the sweet spot's centre, ±0.45 its edges).
   KG: one recipe step of grind (160 on the shared size scale, about 7 ZP6 clicks or 160 microns).
   KT: one degree of water. Grind is the bigger lever: in brewing studies a 5 °C change moves extraction about as much as
   a few clicks, so 1 °C is worth roughly one ZP6 click. Temperatures count from the brewer's own default. */
// Back to the first version's weights (asked for in November 2026): temperature moves the grind 0.35 of a step per 3°C.
const KG=0.45,KT=0.35/3;
function rBias(r){const B=BREWERS[r.b];return -(KG*r.off+(clamp(r.temp||B.temp.def,B.temp.min,B.temp.max)-B.temp.def)*KT+(r.water/r.dose-B.ratio.ref)*B.ratio.k)}
// A longer bloom extracts a little more, with diminishing returns past 75 s (a 3-minute bloom is not four times a 45 s one).
const bloomE=(b,B)=>(b-B.bloom.def)/15*0.12;
// A steep longer than the recipe's extracts more, shorter less. Immersion slows as it goes, so it counts on a log
// scale: twice the recipe's steep moves the cup about one grind step finer (+0.42), half of it one step coarser. The
// recipe's own steep (or no steep set) counts nothing, so a recipe reads as before until you move the slider.
const KS=0.6;var STEEP_OWN=null;
function steepE(st,rec){if(!rec||!(st.steep>0)||st.steepRec!==st.rec)return 0;const w=+gfmt(st.dose*st.ratio),k=rec.name+'|'+st.dose+'|'+w+'|'+st.goal;
  if(!STEEP_OWN||STEEP_OWN.k!==k){let own=0;try{const at=steepAt(planSteps(rec,st.dose,w,st.goal).steps);own=at?at.end-at.start:0}catch(e){}STEEP_OWN={k,own}}
  const own=STEEP_OWN.own;return own>0?clamp(KS*Math.log(Math.max(10,st.steep)/own),-1.2,1.2):0}
function compute(st){
  const G=GRINDERS[st.grinder],B=BREWERS[st.brewer],P=PROCESSES[st.process],Vp=vParams(st.variety);
  const step=stepsBetween(st.grinder,baseX(st.grinder,st.brewer),st.setting);
  const agit={low:-0.25,med:0,high:0.25}[st.agit], roastE={light:0,medium:0.25,dark:0.6}[st.roast];
  const rec=st.rec!=null&&RECIPES[st.rec]&&(sameFam(RECIPES[st.rec].b,st.brewer)||swV60(RECIPES[st.rec].b,st.brewer))?RECIPES[st.rec]:null;
  // A smaller dose than the recipe's drains faster through a dripper, so the same grind extracts a little less.
  const dadj=0;
  const E=KG*(step-dadj)+(st.temp-B.temp.def)*KT+bloomE(st.bloom,B)+agit+(st.ratio-B.ratio.ref)*B.ratio.k+roastE+(rec?rBias(rec):0)+steepE(st,rec);
  const D=E-(P.t+Vp.t);
  const roastAcid={light:1,medium:0,dark:-2}[st.roast], roastBit={light:0,medium:0.6,dark:2}[st.roast];
  const strengthTerm=B.ratio.ref>10?(B.ratio.ref-st.ratio)*0.5:(B.ratio.ref-st.ratio)*1.2;
  return {D,step,
    sweet:clamp(7.8-2.3*Math.pow(Math.abs(D),1.15)+P.sweet+Vp.sweet),
    acid:clamp(4.8-1.5*D+P.acid+Vp.acid+roastAcid),
    body:clamp(4.4+0.8*step+B.body+G.body+P.body+Vp.body+strengthTerm+(st.roast==='dark'?0.8:0)),
    clarity:clamp(5.4-0.7*step+G.clarity+B.clarity-P.funk+Vp.clarity-Math.max(0,D)*0.9),
    bitter:clamp(0.8+Math.max(0,D)*2.4+roastBit+Math.max(0,st.temp-96)*0.3)};
}
// What the cup is likely to taste of: flavours only, most likely first (the bars and the verdict above already say how
// bright, sweet or heavy it is). The bag's own tasting notes count most, then what you tasted in this coffee's brews
// (more from the ones you rated well), then the variety and the process; only notes the flavour wheel knows are kept.
// The roast adds caramel and chocolate only when it's medium or dark, and a light roast plays down roasty notes. The
// extraction leans the order: underdone brings the fruity, floral notes forward, heavier the sweet and chocolate ones.
// The tasting-note helpers live in beans.js, which loads after the first render: until then the list is empty.
const tnReady=()=>{try{return bbReady(()=>tnLeaf)&&bbReady(()=>tnSplit)&&bbReady(()=>tnColor)}catch(e){return false}};
const CUP_LEAN={Fruity:'bright','Sour/Fermented':'bright',Floral:'bright','Green/Vegetative':'bright',Sweet:'sweet','Nutty/Cocoa':'sweet',Roasted:'sweet',Spices:'sweet'};
// Variety and process notes the wheel names differently; the rest (earthy, woody, clean, complex…) are left out.
const CUP_ALIAS={'tea-like':'black tea',berry:'raspberry',berries:'raspberry','red berries':'raspberry','dark fruit':'plum','white grape':'grape',malty:'malt',whisky:'whiskey',spice:'brown spice','earthy spice':'brown spice',buttery:'butter',honeyed:'honey',jammy:'jam',tropical:'tropical fruit',candied:'candied fruit','candy-like':'candied fruit'};
function cupNotes(st,r){if(!tnReady())return[];const P=PROCESSES[st.process]||{},Vv=vById(st.variety)||{},sc=new Map();
  const gb=window.BEANS_OK&&st.bean&&st.bean.id&&bbReady(()=>beanById)?beanById(st.bean.id):null;
  const catOf=w=>{const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n);return f&&f.cat?f.cat.n:null};
  const add=(w,v,any)=>{w=String(w||'').trim();w=CUP_ALIAS[fold(w)]||w;const k=fold(w);if(!k)return;const c=catOf(w);if(!c&&!any)return;const o=sc.get(k);sc.set(k,{w:o?o.w:w,c:o?o.c:c,v:(o?o.v:0)+v})};
  if(gb&&gb.flavours)tnSplit(gb.flavours).forEach((w,i)=>add(w,6-i*0.3,1));
  if(gb&&typeof flOf==='function')for(const l of LOG){if(!l||!l.snap||!l.snap.bean||l.snap.bean.id!==gb.id)continue;const good=(+l.stars||3)>=4;
    for(const [id,v] of flOf(l)){const n=FW.byId[id];if(n)add(n.n,1+v*0.6+(good?0.6:0),1)}}
  const own=sc.size>0;(Vv.notes||[]).slice(0,4).forEach((w,i)=>add(w,(own?1.2:2.5)-i*0.3));(P.notes||[]).forEach((w,i)=>add(w,(own?1:2)-i*0.3));
  if(st.roast==='dark'){add('dark chocolate',own?1.5:3)}else if(st.roast==='medium'){add('caramel',own?1:2);add('milk chocolate',own?0.8:1.6)}
  // A darker roast mutes the bright notes and deepens the sweet ones; so does brewing heavier, and lighter does the opposite.
  const D=r?r.D:0,light=st.roast!=='medium'&&st.roast!=='dark',rb=st.roast==='dark'?0.7:st.roast==='medium'?0.9:1,rs=st.roast==='dark'?1.2:1,
    mul={bright:(D<-0.45?1.4:D>0.45?0.75:1)*rb,sweet:(D<-0.45?0.8:D>0.45?1.4:1)*rs};
  return[...sc.values()].map(x=>({w:x.w,v:x.v*(mul[CUP_LEAN[x.c]]||1)*(light&&x.c==='Roasted'?0.5:1)})).sort((a,b)=>b.v-a.v).map(x=>x.w).slice(0,5)}
// The cup's notes need the tasting-note helpers, so beans.js paints them again once it has loaded.
function paintCup(r){r=r||LASTR;const cn=r?cupNotes(S,r):[];$('o-cup').hidden=!cn.length;
  // The likely notes as swatches, strongest first: each a tile tinted in its own colour with a round swatch of it (a
  // small highlight, like a drop) and its name; the first one, the most likely, across the whole row.
  // Each a card in its own colour with a small flat scene of its flavour family in the corner (as the region tiles
  // have), its name and family above; the most likely first, across the row and marked.
  const fam=w=>{try{const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n);return f&&f.cat?f.cat.n:''}catch(e){return ''}};
  // As small square note tiles (the coffee page's and the log's) in one swiped row, the most likely first and marked.
  setHTML($('o-chips'),'<div class="ntrow cupnt" tabindex="0" aria-label="Likely in the cup">'+cn.map((c,i)=>{const fm=fam(c),k=(fm.split('/')[0]||'').toLowerCase(),nm=c[0].toUpperCase()+c.slice(1);
    return '<span class="vx-nt'+(i===0?' lead':'')+(nm.split(' ').some(x=>x.length>11)?' lw':'')+'" style="--nc:'+tnColor(c)+'"><i class="vx-ns" aria-hidden="true"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+(CUP_SCENE[k]||CUP_SCENE.other)+'</svg></i>'+
      (i===0?'<em class="nt-most">Most likely</em>':'')+'<b>'+esc(typeof noteShy==='function'?noteShy(nm):nm)+'</b>'+(fm&&fm.split('/')[0].toLowerCase()!==c.toLowerCase()?'<small>'+esc(fm.split('/')[0])+'</small>':'')+'</span>'}).join('')+'</div>');LASTR=r}
// The flavour families as small flat scenes, like the region tiles: drawn in currentColor at a few strengths, cut
// through with the card's own colour (--tile), sitting on the card's bottom right.
const CUP_SCENE=(()=>{const C='currentColor',T='var(--tile)';
  // A few large, smooth shapes each: a gentle hill, one or two simple objects; one stronger tone and one softer.
  const hill='<path d="M-600 90V72C-420 64 -220 76 -60 70S50 58 90 66s26 -6 40 -10V90z" fill="'+C+'" opacity=".45"/>';
  const flower=(x,y,r,o)=>'<g opacity="'+o+'">'+[0,72,144,216,288].map(a=>{const t=(a-90)*Math.PI/180;return '<circle cx="'+(x+Math.cos(t)*r*.62).toFixed(1)+'" cy="'+(y+Math.sin(t)*r*.62).toFixed(1)+'" r="'+(r*.55).toFixed(1)+'" fill="'+C+'"/>'}).join('')+'<circle cx="'+x+'" cy="'+y+'" r="'+(r*.3).toFixed(1)+'" fill="'+T+'" opacity=".6"/></g>';
  const bean=(x,y,a,o)=>'<g transform="translate('+x+' '+y+') rotate('+a+')" opacity="'+o+'"><ellipse rx="10" ry="14" fill="'+C+'"/><path d="M1 -12C-4 -4 5 4 0 12" stroke="'+T+'" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".55"/></g>';
  return{
  floral:hill+'<path d="M70 70C70 56 74 46 80 38M98 66c0-12 2-20 6-26" stroke="'+C+'" stroke-width="3" fill="none" stroke-linecap="round" opacity=".45"/>'+flower(80,30,16,1)+flower(104,36,11,.75),
  fruity:'<path d="M98 26c-2-12 6-20 18-20 0 12-8 19-18 20z" fill="'+C+'" opacity=".55"/><circle cx="84" cy="52" r="13" fill="'+C+'"/><circle cx="104" cy="48" r="11" fill="'+C+'" opacity=".8"/><circle cx="98" cy="68" r="11" fill="'+C+'" opacity=".65"/>',
  sour:'<path d="M60 80a40 40 0 0 1 80 0z" fill="'+C+'"/><path d="M68 80a32 32 0 0 1 64 0z" fill="'+T+'" opacity=".4"/><path d="M100 80V50M100 80L79 59M100 80l21-21" stroke="'+C+'" stroke-width="3" stroke-linecap="round"/>',
  green:'<path d="M92 80C72 64 72 36 98 18c18 22 14 48-6 62z" fill="'+C+'"/><path d="M74 80C58 72 52 56 58 42c16 6 22 22 16 38z" fill="'+C+'" opacity=".55"/>',
  roasted:hill+bean(74,58,-28,.7)+bean(96,52,18,1)+bean(112,66,-12,.8),
  spices:'<g transform="translate(92 46)">'+[0,45,90,135,180,225,270,315].map(a=>'<ellipse rx="5.5" ry="14" transform="rotate('+a+') translate(0 -12)" fill="'+C+'" opacity="'+(a%90?'.6':'1')+'"/>').join('')+'<circle r="5" fill="'+T+'" opacity=".6"/></g>',
  nutty:hill+'<g transform="rotate(-16 92 48)"><ellipse cx="92" cy="48" rx="28" ry="16" fill="'+C+'"/><path d="M68 44c16-4 32-4 48 0M68 52c16 4 32 4 48 0" stroke="'+T+'" stroke-width="2.4" fill="none" opacity=".45" stroke-linecap="round"/></g><circle cx="58" cy="64" r="10" fill="'+C+'" opacity=".75"/>',
  sweet:hill+'<path d="M92 14c11 14 17 24 17 31a17 17 0 0 1-34 0c0-7 6-17 17-31z" fill="'+C+'"/><path d="M66 38c5 6 8 10 8 13a8 8 0 0 1-16 0c0-3 3-7 8-13z" fill="'+C+'" opacity=".6"/>',
  other:'<path d="M66 44h40v12a20 20 0 0 1-40 0z" fill="'+C+'"/><path d="M106 48h4a8 8 0 0 1 0 16h-6" stroke="'+C+'" stroke-width="4.5" fill="none"/><ellipse cx="86" cy="77" rx="32" ry="5" fill="'+C+'" opacity=".5"/><path d="M80 36c-5-6 5-9 0-16M92 36c-5-6 5-9 0-16" stroke="'+C+'" stroke-width="3" fill="none" stroke-linecap="round" opacity=".5"/>'}})();
let LASTR=null;
function verdict(D){
  if(D<-1.2)return['Under-extracted','Sour, thin and hollow. The flavours feel unfinished.'];
  if(D<-0.45)return['Bright and light','Lively and clear, a touch lean. Some sweetness left in the bean.'];
  if(D<=0.45)return['In the sweet spot','Balanced sweetness, acidity and body for this coffee.'];
  if(D<=1.2)return['Heavy and sweet','Syrupy and deep, acidity muted, starting to edge toward dry.'];
  return['Over-extracted','Drying, bitter, papery finish. Aromatics buried.'];
}
function strength(st){const B=BREWERS[st.brewer];if(B.ratio.ref<5)return st.ratio<1.6?'Very concentrated':st.ratio<=2.5?'Classic espresso strength':'Long and light';if(B.ratio.ref<10)return'Strong, made for milk and ice';return st.ratio<14.5?'Strong':st.ratio<=16?'Medium strength':'Light strength'}

/* ================= CUP + DIAL ================= */
function mix(a,b,t){const p=x=>[1,3,5].map(i=>parseInt(x.slice(i,i+2),16));const A=p(a),B=p(b);return'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'}
function liquid(D){const x=clamp(D,-2,2);const st=['#D9B35A','#C98A3E','#7A4524','#4A2A18','#1E120B'];const pos=x+2;const i=Math.min(3,Math.floor(pos));return mix(st[i],st[i+1],pos-i)}
function drawCup(r){
  // The same cup as a scanned coffee's profile: seen from above, its coffee coloured by the extraction (pale when under,
  // dark when over), the predicted cup drawn as crema on top, one dot per trait in its own colour. The scores sit below.
  const ax=[['Sweetness',r.sweet,'sweet'],['Acidity',r.acid,'acid'],['Body',r.body,'body'],['Clarity',r.clarity,'clar'],['Bitterness',r.bitter,'bitt']];
  const c=60,R=40,n=ax.length,pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n,rr=R*(.12+.88*clamp(v,0,10)/10);return [c+Math.cos(a)*rr,c+Math.sin(a)*rr]};
  const ring=f=>ax.map((_,i)=>{const a=-Math.PI/2+i*2*Math.PI/n;return (c+Math.cos(a)*R*f).toFixed(1)+','+(c+Math.sin(a)*R*f).toFixed(1)}).join(' ');
  const poly=ax.map((a,i)=>pt(i,a[1]).map(x=>x.toFixed(1)).join(',')).join(' ');
  $('cup').setAttribute('viewBox','0 0 132 120');
  $('cup').setAttribute('aria-label','Estimated cup: '+ax.map(a=>a[0].toLowerCase()+' '+a[1].toFixed(1)+' of 10').join(', '));
  $('cup').innerHTML='<ellipse class="cs-saucer" cx="60" cy="60" rx="58" ry="58"/><path class="cs-handle" d="M112 50c14 0 14 20 0 20"/><circle class="cs-rim" cx="60" cy="60" r="50"/>'+
    '<circle cx="60" cy="60" r="45" fill="'+liquid(r.D)+'" style="transition:fill .4s ease"/>'+[.5,1].map(f=>'<polygon class="cs-g" points="'+ring(f)+'"/>').join('')+
    '<polygon class="cs-crema" points="'+poly+'"/>'+ax.map((a,i)=>{const [x,y]=pt(i,a[1]);return '<circle class="cs-dot t-'+a[2]+'" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.6"/>'}).join('');
}
function drawDial(id,g,c){
  const G=GRINDERS[g],svg=$(id);if(!svg)return;c=Math.round(c);
  if(G.fmt!=='rot'){// A 270-degree gauge from the grinder's finest to coarsest setting.
    const t=(c-G.min)/Math.max(1,G.max-G.min),A=i=>(135+i*270)*Math.PI/180,P=(r,i)=>(80+Math.cos(A(i))*r).toFixed(1)+' '+(80+Math.sin(A(i))*r).toFixed(1);
    let h='<circle cx="80" cy="80" r="74" fill="var(--surface2)"/><path d="M'+P(60,0)+' A60 60 0 1 1 '+P(60,1)+'" fill="none" stroke="var(--line)" stroke-width="8" stroke-linecap="round"/>';
    h+='<path d="M'+P(60,0)+' A60 60 0 '+(t>2/3?1:0)+' 1 '+P(60,clamp(t,0.001,1))+'" fill="none" stroke="var(--cherry)" stroke-width="8" stroke-linecap="round"/>';
    h+='<text x="80" y="78" text-anchor="middle" font-size="24" font-weight="800" fill="var(--ink)">'+dial(g,c)+'</text><text x="80" y="98" text-anchor="middle" font-size="10" fill="var(--muted)">'+(G.unit==='clicks'?'clicks':'setting')+'</text>'+
      '<text x="'+(80+Math.cos(A(0))*60).toFixed(1)+'" y="'+(80+Math.sin(A(0))*60+18).toFixed(1)+'" text-anchor="middle" font-size="9" fill="var(--muted)">fine</text><text x="'+(80+Math.cos(A(1))*60).toFixed(1)+'" y="'+(80+Math.sin(A(1))*60+18).toFixed(1)+'" text-anchor="middle" font-size="9" fill="var(--muted)">coarse</text>';
    svg.innerHTML=h;return}const nums=G.per/10,rem=c%G.per,rot=Math.floor(c/G.per);
  let h='<circle cx="80" cy="80" r="74" fill="var(--surface2)"/><circle cx="80" cy="80" r="52" fill="var(--paper)" stroke="var(--line)"/>';
  for(let i=0;i<G.per;i++){const a=-Math.PI/2+i/G.per*2*Math.PI,big=i%10===0,r1=big?60:65;const rub=g==='zp6'&&rot===0&&i<20;
    h+='<line x1="'+(80+Math.cos(a)*r1).toFixed(1)+'" y1="'+(80+Math.sin(a)*r1).toFixed(1)+'" x2="'+(80+Math.cos(a)*72).toFixed(1)+'" y2="'+(80+Math.sin(a)*72).toFixed(1)+'" stroke="'+(rub?'#C0503A':'var(--muted)')+'" stroke-width="'+(big?1.6:.7)+'" opacity="'+(big?1:.6)+'"/>'}
  for(let n=0;n<nums;n++){const a=-Math.PI/2+n/nums*2*Math.PI;h+='<text x="'+(80+Math.cos(a)*45).toFixed(1)+'" y="'+(84+Math.sin(a)*45).toFixed(1)+'" text-anchor="middle" font-size="11" font-weight="600" fill="var(--ink)">'+n+'</text>'}
  const a=-Math.PI/2+rem/G.per*2*Math.PI;
  h+='<line x1="80" y1="80" x2="'+(80+Math.cos(a)*70).toFixed(1)+'" y2="'+(80+Math.sin(a)*70).toFixed(1)+'" stroke="var(--cherry)" stroke-width="3" stroke-linecap="round"/><circle cx="80" cy="80" r="17" fill="var(--cherry)"/>'+
     '<text x="80" y="84" text-anchor="middle" font-size="11" font-weight="800" fill="var(--surface)">'+dial(g,c)+'</text>';
  svg.innerHTML=h;
}

/* ================= SEGMENTS ================= */
// A row of options. When the same options are drawn again, only which one is picked (and which are disabled)
// changes, so the buttons stay put and the picked highlight can glide instead of being redrawn.
/* ---------- One way to search, filter and sort every list ----------
   A search (where the list has one), then round filter and sort buttons that open the same sheet of choices. A dot on
   the filter button says a filter is on; each button's label names what it's set to. Lists without a search say what
   they're showing in its place. */
const IC_FILT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg>',
  IC_SORT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h11M4 12h8M4 17h5M18 6v12M15 15l3 3 3-3"/></svg>',
  IC_FIND='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M20 20l-4-4"/></svg>';
function ltHTML(id,o){return '<div class="lf-top lt" id="'+id+'">'+(o.q?'<label class="lf-q">'+IC_FIND+'<input type="search" id="'+o.q.id+'" placeholder="'+esc(o.q.ph)+'" aria-label="'+esc(o.q.label)+'" value="'+esc(o.q.value||'')+'"></label>':'<p class="lt-k" id="'+id+'-k"></p>')+
  (o.filter?'<button type="button" class="rsortw" id="'+id+'-f" aria-pressed="false" aria-label="Filter">'+SXI.sliders+'</button>':'')+(o.sort?'<button type="button" class="rsortw" id="'+id+'-s" aria-label="Sort">'+SXI.sortd+'</button>':'')+'</div>'}
function ltSync(id,o){const f=$(id+'-f'),s=$(id+'-s'),k=$(id+'-k');
  if(f){const on=String(!!o.on);if(f.getAttribute('aria-pressed')!==on)f.setAttribute('aria-pressed',on);f.setAttribute('aria-label','Filter: '+o.filter);f.title='Filter: '+o.filter}
  if(s){s.setAttribute('aria-label','Sort: '+o.sort);s.title='Sort: '+o.sort}
  if(k&&o.k!=null&&k.textContent!==o.k)k.textContent=o.k}
// The sheet: sections of choices, each a list (with a line under each choice) or chips. Filter sections take several
// picks (none means all); sort takes one. Nothing changes behind the sheet until the button at the bottom, which says
// how many will show; closing with ✕ leaves the list as it was. "Clear" empties the filters in one tap.
// o: {title, secs:()=>[{h,key,multi,chips,opts:[[v,name,hint]]}], get:k=>value (an array for multi), set:(k,v)=>void
// (state only, no drawing), render:()=>void, count:()=>n, one:'recipe', many}
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openChoices(o){if(fromTap(()=>openChoicesNow(o)))return;openChoicesNow(o)}
function openChoicesNow(o){const d=$('selsheet'),secs=o.secs().filter(x=>x&&x.opts.length),dr={};
  for(const x of secs){const v=o.get(x.key);dr[x.key]=x.multi?[...(v||[])]:v}
  const cnt=()=>{const old={};for(const k in dr){const v=o.get(k);old[k]=Array.isArray(v)?[...v]:v;o.set(k,dr[k])}const n=o.count();for(const k in old)o.set(k,old[k]);return n};
  const isOn=(x,v)=>x.multi?(v==='all'?!dr[x.key].length:dr[x.key].includes(v)):String(dr[x.key])===v;
  const anyOn=()=>secs.some(x=>x.multi&&dr[x.key].length);
  // The sheet as the app's others: its icon in a disc by the title; each part under a heading with its own icon; the
  // choices as chips (a tick when on, a flag, dot or drawing where one says it best, how many as a small count), or as
  // rows with a ring for one-of lists; then the dark pill that shows the result.
  const CS_I=p=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>',CS_TICK='M5 12.5l4.5 4.5L19 7.5',
    hic=o.ic||(/^Sort/.test(o.title)?'M8 5v14 M8 19l-3-3 M8 19l3-3 M16 19V5 M16 5l-3 3 M16 5l3 3':'M4 6h16 M7 12h10 M10 18h4');
  const nm=n=>{const m=/^(.*) · (\d+)$/.exec(String(n));return m?[m[1],m[2]]:[String(n),'']};
  const draw=()=>{$('selsheet').classList.remove('is-ask');$('sel-in').innerHTML='<div class="cs2"><div class="selhead cs-head"><div class="grab"></div><span class="cs-hi">'+CS_I(hic)+'</span><h3 id="sel-title">'+esc(o.title)+'</h3><button type="button" class="vd-close" id="sel-x" aria-label="Close without applying">'+XI+'</button></div>'+
    secs.map(x=>{const lab=esc(x.h||o.title),role=x.multi?'group':'radiogroup',r=x.multi?'checkbox':'radio';
      // Chips may come in groups (brewers by kind): each group under a small label of its own.
      const chip=([v,n])=>{const [t,c]=nm(n),ic=x.icon?x.icon(v):'';return '<button type="button" role="'+r+'" class="chip rs-chip" data-ck="'+x.key+'" data-v="'+esc(String(v))+'" aria-checked="'+isOn(x,String(v))+'"><i class="cs-ck" aria-hidden="true">'+CS_I(CS_TICK)+'</i>'+(ic?'<span class="cs-oi" aria-hidden="true">'+ic+'</span>':'')+'<span class="cs-t">'+esc(t)+'</span>'+(c?'<em class="cs-n">'+c+'</em>':'')+'</button>'};
      const grouped=x.chips&&x.opts.some(q=>q[3]);let chipsH='';
      if(grouped){const gs=[];for(const q of x.opts){const g=q[3]||'';let G=gs.find(z=>z[0]===g);if(!G)gs.push(G=[g,[]]);G[1].push(q)}chipsH=gs.map(([g,l])=>'<div class="rs-grp">'+(g?'<span class="rs-sub">'+esc(g)+'</span>':'')+'<div class="rs-chips">'+l.map(chip).join('')+'</div></div>').join('')}
      return '<div class="rs-sec">'+(x.h?'<h4>'+(x.ic?'<span class="cs-si">'+CS_I(x.ic)+'</span>':'')+esc(x.h)+'</h4>':'')+(x.chips
        ?(grouped?'<div class="rs-groups" role="'+role+'" aria-label="'+lab+'">'+chipsH+'</div>':'<div class="rs-chips" role="'+role+'" aria-label="'+lab+'">'+x.opts.map(chip).join('')+'</div>')
        :'<div class="sellist" role="'+role+'" aria-label="'+lab+'">'+x.opts.map(([v,n,h])=>{const on=isOn(x,String(v)),ic=x.icon?x.icon(v):'';return '<button type="button" role="'+r+'" class="selopt'+(x.multi?' multi':'')+'" data-ck="'+x.key+'" data-v="'+esc(String(v))+'" aria-checked="'+on+'">'+(ic?'<span class="cs-oi" aria-hidden="true">'+ic+'</span>':'')+'<span>'+esc(n)+(h?'<small>'+esc(h)+'</small>':'')+'</span><i class="cs-rd" aria-hidden="true">'+CS_I(CS_TICK)+'</i></button>'}).join('')+'</div>')+'</div>'}).join('')+
    '<div class="rs-done">'+(secs.some(x=>x.multi)?ib('reset','id="rs-clear"'+(anyOn()?'':' disabled'),'Clear the choices'):'')+'<button type="button" class="btn cs-go" id="rs-done"><i aria-hidden="true">'+CS_I(CS_TICK)+'</i><span>Show '+nOf(cnt(),o.one,o.many)+'</span></button></div></div>'};
  draw();
  $('sel-in').onclick=e=>{if(e.target.closest('#sel-x')){d.close();return}
    if(e.target.closest('#rs-clear')){for(const x of secs)if(x.multi)dr[x.key]=[];draw();return}
    if(e.target.closest('#rs-done')){for(const k in dr)o.set(k,dr[k]);settleIn(()=>o.render());d.close();return}
    const b=e.target.closest('[data-ck]');if(!b)return;const x=secs.find(q=>q.key===b.dataset.ck),v=b.dataset.v;
    if(x.multi){const a=dr[x.key];if(v==='all')dr[x.key]=[];else{const i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v)}}else dr[x.key]=v;
    const y=d.scrollTop;draw();d.scrollTop=y};
  showDlg(d)}
// A question in the app's own sheet, in place of the browser's prompt and confirm boxes. With `input`, it asks for a
// number (− and + step it) and resolves to it, or null when cancelled; without, it resolves to true or false.
// o: {title, text, ok, cancel, danger, input:{value, unit, step, min, max, label}}
function askSheet(o){return new Promise(res=>{const d=$('selsheet'),I=o.input;let done=false;
  const pm=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(k<0?'M6 12h12':'M12 6v12M6 12h12')+'"/></svg>';
  const fin=v=>{if(done)return;done=true;res(v);if(d.open)d.close()};
  // A floating frosted card: the question's icon on a small plate, the title and a short line centred, then the
  // number (if it asks for one) and the two answers side by side.
  const aic=o.icon||(o.danger?'del':I?'edit':o.solo?'info':'ok');
  // Marked on the sheet itself (a :has() on the sheet was checked against everything in it on every change).
  {const sh=$('selsheet');sh.classList.add('is-ask');sh.addEventListener('close',()=>sh.classList.remove('is-ask'),{once:true})}
  $('sel-in').innerHTML='<div class="selhead ask2-h"><div class="grab"></div><button type="button" class="vd-close" id="sel-x" aria-label="Cancel">'+XI+'</button></div>'+
    '<div class="ask ask2'+(o.danger?' dz':'')+'"><span class="ask-ic" aria-hidden="true">'+lIc(aic)+'</span><h3 id="sel-title">'+esc(o.title)+'</h3>'+(o.text?'<p class="ask-t">'+esc(o.text)+'</p>':'')+
    (I?'<div class="ask-in"><button type="button" class="ask-b" data-d="-1" aria-label="Less">'+pm(-1)+'</button><label class="ask-f"><input id="ask-v" type="number" inputmode="decimal" min="'+(I.min??0)+'"'+(I.max!=null?' max="'+I.max+'"':'')+' step="any" value="'+esc(I.value==null?'':String(I.value))+'" aria-label="'+esc(I.label||o.title)+'">'+(I.unit?'<span>'+esc(I.unit)+'</span>':'')+'</label><button type="button" class="ask-b" data-d="1" aria-label="More">'+pm(1)+'</button></div>':'')+'</div>'+
    '<div class="rs-done ask2-b">'+(o.solo?'':'<button type="button" class="btn ghost" id="ask-no">'+esc(o.cancel||'Cancel')+'</button>')+'<button type="button" class="btn'+(o.danger?' danger':'')+'" id="ask-ok">'+esc(o.ok||'OK')+'</button></div>';
  const val=()=>{const n=parseFloat($('ask-v').value);return isFinite(n)?n:null};
  $('sel-in').onclick=e=>{if(e.target.closest('#sel-x,#ask-no')){fin(I?null:false);return}
    if(e.target.closest('#ask-ok')){if(!I){fin(true);return}const n=val();if(n==null||n<(I.min??0)||(I.max!=null&&n>I.max)){toast('Enter a number'+(I.unit?' of '+I.unit.trim():''));$('ask-v').focus();return}fin(n);return}
    const b=e.target.closest('.ask-b');if(b){const st=I.step||1,n=val()??0;$('ask-v').value=String(Math.max(I.min??0,Math.min(I.max??1e9,Math.round((n+st*+b.dataset.d)/st)*st)))}};
  if(I)$('ask-v').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();$('ask-ok').click()}};
  d.addEventListener('close',()=>fin(I?null:false),{once:true});showDlg(d);if(I)setTimeout(()=>{const v=$('ask-v');if(v){v.focus();v.select()}},380)})}
const askConfirm=(text,ok,danger,title)=>askSheet({title:title||'Are you sure?',text,ok:ok||'OK',danger:danger!==false});

// Several picks: kept when the list is empty (nothing picked shows everything).
const inSel=(a,v)=>!a||!a.length||a.includes(v);
const selName=(a,name,all)=>!a.length?all:a.length<3?a.map(name).join(', '):name(a[0])+' and '+(a.length-1)+' more';
const nOf=(n,one,many)=>n+' '+(n===1?one:(many||one+'s'));
// A list with one kind of filter (a category): the same sheet with a single section.
function pickOne(title,one,opts,get,set,render,count,many){openChoices({title,one,many,get,set:(k,v)=>set(v),render,count,secs:()=>[{key:'c',multi:true,opts}]})}
function seg(el,opts,get,set){const box=$(el),cur=get(),html=opts.map(([v,l,dis])=>'<button type="button" data-v="'+v+'" aria-pressed="'+(cur===v)+'"'+(dis?' disabled title="'+esc(dis)+'"':'')+'>'+l+'</button>').join('');
  const key=opts.map(([v,l,dis])=>v+'\u0001'+l+'\u0001'+(dis||'')).join('\u0002');
  if(box._segk===key&&box.children.length){box.querySelectorAll(':scope>button[data-v]').forEach(b=>{const on=String(b.dataset.v===String(cur));if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)})}
  else{box.innerHTML=html;box._segk=key}
  // The pick shows at once (and its highlight glides); what it changes follows in the next frame, so a strip that
  // redraws a page still answers the tap straight away. Tapping the option already picked acts at once.
  $(el).onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const v=b.dataset.v;if(b.getAttribute('aria-pressed')==='true'){set(v);return}
    box.querySelectorAll(':scope>button[data-v]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));
    // The highlight sets off for the new option in this very frame, with the press: left to the next frame, the view had
    // already changed under it and it seemed to trail behind.
    if(typeof segBatch==='function'&&box.matches(SEG_SEL))segBatch([box]);afterPaint(()=>set(v))}}
// Your grinders as a picker. With more than three they wrap as chips instead of a segmented control.
const grinderOpts=b=>MYG.map(g=>[g,gname(g),canGrind(g,b)?'':'Can\u2019t grind for this brewer']);
function grinderSeg(id,b,get,set){const el=$(id);el.classList.toggle('filters',MYG.length>3);seg(id,grinderOpts(b),get,set)}

/* ================= DIAL-IN ================= */
function convertSetting(st,g2,b2){if(!canGrind(g2,b2)||!canGrind(st.grinder,st.brewer))return null;const step=stepsBetween(st.grinder,baseX(st.grinder,st.brewer),st.setting);return roundG(g2,shift(g2,baseX(g2,b2),-step*160))}
// Switching grinders back and forth converts from the setting you started on, so rounding never drifts.
let SWAP=null;
function swapGrinder(v){if(!SWAP||SWAP.b!==S.brewer||SWAP.out[S.grinder]!==S.setting)SWAP={b:S.brewer,src:{grinder:S.grinder,setting:S.setting,brewer:S.brewer},out:{[S.grinder]:S.setting}};
  if(SWAP.out[v]==null)SWAP.out[v]=convertSetting(SWAP.src,v,S.brewer);return SWAP.out[v]}
function fitRanges(){const B=BREWERS[S.brewer];S.ratio=clamp(S.ratio,B.ratio.min,B.ratio.max);S.temp=clamp(S.temp,B.temp.min,B.temp.max);S.bloom=clamp(S.bloom,B.bloom.min,B.bloom.max)}
/* ---------- Dial-in with a recipe ----------
   Pick a recipe, your dose and the cup you're after: the brew plan tunes grind, water, ratio, bloom and agitation
   for the coffee in front of you, and the steps are rebuilt for your dose and target. Move any slider yourself and the
   dial-in keeps your setting (with a Re-tune button to go back to the tuned one). */
const dialRec=()=>S.rec!=null&&RECIPES[S.rec]&&recFits(RECIPES[S.rec].b,S.brewer)?RECIPES[S.rec]:null;
const dialCtx=()=>({brewer:S.brewer,grinder:S.grinder,tech:S.rec,process:S.process,variety:S.variety,roast:S.roast,age:S.age,goal:S.goal,amt:S.amt,dose:S.dose});
const TUNED_KEYS=['grinder','setting','temp','ratio','bloom','agit'];
const isTuned=()=>!!S.tuned&&TUNED_KEYS.every(k=>S.tuned[k]===S[k]);
// How true the current settings are to the chosen target cup. Each target is planned for this coffee, recipe and dose;
// the target whose planned cup sits nearest the cup the current settings make is what you're actually brewing.
// share: how much closer the chosen target is than the next nearest (1 = right on it, under 0.5 = another is closer).
// FIT_R: how far your settings can move from the target's own cup and still make it; FIT_OFF: past this, and nearer
// another target's cup, you are brewing that other cup.
// On target: up to about a grind step (7 ZP6 clicks), 3°C or a ratio step from the plan. Another cup: about two steps out.
// The ink for an icon on a colour that changes with the theme and the cup: dark or light, whichever reads better.
// The colour is resolved where it's used (it can be a mix of theme colours), so a pale accent gets dark ink.
let INK_CV=null;
// Remembered per colour and look: working it out restyles the page, and the fit badge asks on every change.
const INK_MEMO=new Map();let INK_DARK=null;
function inkOn(host,col){const h=document.documentElement;if(!INK_DARK)try{INK_DARK=matchMedia('(prefers-color-scheme: dark)')}catch(e){INK_DARK={matches:false}}
  const key=col+'|'+(h.dataset.theme||'')+'|'+(h.dataset.vibe||'')+'|'+(h.dataset.accent||'')+'|'+INK_DARK.matches;if(INK_MEMO.has(key))return INK_MEMO.get(key);
  const v=inkCalc(host,col);if(INK_MEMO.size>80)INK_MEMO.clear();INK_MEMO.set(key,v);return v}
function inkCalc(host,col){const pr=document.createElement('i');pr.style.cssText='position:absolute;width:0;height:0;transition:none;background:'+col;host.appendChild(pr);const bg=getComputedStyle(pr).backgroundColor;pr.remove();
  const x=INK_CV||(INK_CV=Object.assign(document.createElement('canvas'),{width:1,height:1}).getContext('2d',{willReadFrequently:true}));x.clearRect(0,0,1,1);x.fillStyle='#000';x.fillStyle=bg;x.fillRect(0,0,1,1);
  const [r,g,b]=x.getImageData(0,0,1,1).data,f=v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4},L=.2126*f(r)+.7152*f(g)+.0722*f(b);
  return 1.05/(L+.05)>=(L+.05)/0.0589?'#FFFDF9':'#1E1611'}
const FIT_R=5.2,FIT_OFF=9,FIT_HONEY='#C9964A',FIT_ROAST='#A8432F';
function cupFit(){if(!dialRec())return null;const B=BREWERS[S.brewer];
  const feats=st=>{const c=compute(st);return [c.D/0.15,c.acid/0.4,c.body/0.4,c.clarity/0.4,-st.ratio/B.ratio.step*0.6,c.sweet/0.4]};
  const cur=feats(S),d={},F={};
  for(const [g] of GOALS){const p=plan(Object.assign(dialCtx(),{goal:g,amt:g===S.goal?S.amt:'mid'}));F[g]=feats(Object.assign({},S,p.st));d[g]=Math.hypot(...F[g].map((x,i)=>x-cur[i]))}
  // Going further the target's own way (a tighter ratio on Stronger, hotter on Sweeter) is more of that cup, not a
  // drift away from it: that part of the change is forgiven, up to half as far again as the target itself moves.
  if(S.goal!=='balance'&&F.balance){const v=F[S.goal].map((x,i)=>x-F.balance[i]),vv=v.reduce((a,x)=>a+x*x,0);
    if(vv>1e-6){const e=cur.map((x,i)=>x-F[S.goal][i]),along=e.reduce((a,x,i)=>a+x*v[i],0)/vv;if(along>0){const k=Math.min(along,1.5);d[S.goal]=Math.hypot(...e.map((x,i)=>x-k*v[i]))}}}
  const near=GOALS.map(x=>x[0]).filter(g=>g!==S.goal).sort((a,b)=>d[a]-d[b])[0],share=d[near]/((d[S.goal]+d[near])||1);
  const ds=d[S.goal],state=ds<=FIT_R?'on':share<0.5&&ds>FIT_OFF?'off':'drift';
  // One score for the colour, the marker and the percentage: 1 at the target's own settings, 0.56 at the edge of
  // "on target", 0.5 at the point where another cup takes over.
  const score=state==='on'?0.56+0.44*(1-ds/FIT_R):state==='drift'?0.5+0.06*clamp((FIT_OFF-ds)/(FIT_OFF-FIT_R),0,1):Math.min(share,0.499);
  return {state,share,score,near,dSel:ds}}
function renderFit(){const el=$('g-fit'),f=cupFit();
  document.querySelectorAll('#g-goal button').forEach(b=>{b.classList.remove('fit-near','fit-lean');b.style.removeProperty('--fitc')});
  if(!el)return f;el.hidden=!f;if(!f)return f;
  // How each target's cup is described in a sentence.
  const CUPW={balance:'balanced',sweet:'sweeter',bright:'brighter',clean:'clearer',tea:'tea-like',body:'fuller-bodied',strong:'stronger'};
  const me=CUPW[S.goal],nw=CUPW[f.near],nn=GOALN[f.near],cur=document.querySelector('#g-goal button[data-v="'+S.goal+'"]'),nb=document.querySelector('#g-goal button[data-v="'+f.near+'"]');
  // The chosen pebble keeps its fill and gets a border that follows the fit, in coffee tones: the theme colour on target, through caramel as the
  // cup drifts, to roast red once another target is closer. It blends smoothly as the settings move.
  const t=f.score,col=t>=0.56?'color-mix(in srgb,var(--cherry) '+Math.round(Math.min(1,(t-0.56)/0.3)*100)+'%,'+FIT_HONEY+')'
    :t>=0.5?'color-mix(in srgb,'+FIT_HONEY+' '+Math.round((t-0.5)/0.06*100)+'%,'+FIT_ROAST+')':FIT_ROAST;
  if(cur&&f.state!=='on')cur.style.setProperty('--fitc',col);if(nb&&f.state!=='on')nb.classList.add(f.state==='off'?'fit-near':'fit-lean')
  el.style.setProperty('--fc',col);el.style.setProperty('--fi',inkOn(el,col));
  // The match reads on the same three zones as the gauge under it: on target from about 67%, another cup below 33%.
  const pos=Math.max(2,Math.min(98,t<0.5?(t-0.35)/0.15*33:t<0.56?33+(t-0.5)/0.06*33:66+(t-0.56)/0.44*34)),pct=Math.round(pos);
  const title=f.state==='on'?'On target':f.state==='drift'?'Drifting':'Closer to '+nn;
  const txt=f.state==='on'?'Your settings still make a '+me+' cup.'
    :f.state==='drift'?'Your changes are pulling away from a '+me+' cup. A little further and it turns '+nw+'.'
    :'Your settings now make a '+nw+' cup, not a '+me+' one.';
  el.className='fit fit-'+f.state;
  const icon=f.state==='on'?'M5 9h12v4a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z M17 10h1.5a2.5 2.5 0 0 1 0 5H17 M9 3c-1 1.5 1 2.5 0 4 M13 3c-1 1.5 1 2.5 0 4'
    :f.state==='drift'?'M12 3v10 M12 17v.5 M4.5 20h15L12 4z':'M4 8h14 M15 5l3 3-3 3 M20 16H6 M9 13l-3 3 3 3';
  el.innerHTML='<div class="fit-head"><span class="fit-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icon+'"/></svg></span><b>'+esc(title)+'</b>'+
    duoHTML(pct+'%','match',f.state==='on','fit-pct')+'</div><p>'+esc(txt)+'</p>'+
    '<div class="gauge fit-g" role="meter" aria-label="How close to '+esc(GOALN[S.goal])+'" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><i style="left:'+pos.toFixed(1)+'%"></i></div>'+
    '<div class="gscale"><span>Another cup</span><span>Drifting</span><span>On target</span></div>'+
    // The card keeps one size whatever the state, so the page under your finger doesn't jump while you drag a slider.
    (f.state==='on'?'<div class="fit-act fit-ok"><p>Adjust by taste: this card tells you if the cup starts to change.</p></div>':'<div class="fit-act"><button type="button" class="btn ghost" data-retune>Re-tune for '+esc(GOALN[S.goal])+'</button>'+(f.state==='off'?'<button type="button" class="btn ghost" data-fitgo="'+f.near+'">Switch to '+esc(nn)+'</button>':'')+'</div>');return f}
function tune(msg){if(!dialRec())return;const p=plan(dialCtx());Object.assign(S,p.st);{const B=BREWERS[S.brewer];S.temp=clamp(S.temp,B.temp.min,B.temp.max);S.bloom=clamp(S.bloom,B.bloom.min,B.bloom.max)}S.tuned=Object.fromEntries(TUNED_KEYS.map(k=>[k,S[k]]));render();if(msg)toast(msg)}
// Inputs that change the plan re-tune while you haven't moved the sliders yourself.
function retuneIfAuto(msg){if(dialRec()&&(isTuned()||!S.tuned))tune(msg);else render()}
// Water you typed in stays exactly that (the coffee is rounded to 0.1 g, so coffee × ratio can be a gram off).
const dialWater=()=>S.wfix&&Math.abs(S.wfix-S.dose*S.ratio)<=S.ratio*0.06+0.5?S.wfix:+gfmt(S.dose*S.ratio);
function dialPlan(){const r=dialRec();if(!r)return null;const p=plan(dialCtx()),water=dialWater(),ps=planSteps(r,S.dose,water,S.goal),bl=BREWERS[S.brewer].bloom.label==='Bloom'?bloomShift(ps.steps,S.bloom):{steps:ps.steps},sp=steepShift(bl.steps,steepFor(r));
  const st=stepsAtTemp(sp.steps,r.temp,S.temp);return{r,p,water,steps:st,changes:[...ps.changes,...(bl.note?[bl.note]:[]),...(sp.note?[sp.note]:[])]}}
// The water temperature written into a recipe's steps ("pour 30 g at 96°C") follows the temperature you brew at, so the
// steps, the timer and the brew card agree with the settings. A second temperature (a recipe that cools part way) stays.
function stepsAtTemp(steps,rt,t){if(!rt||!t||rt===t)return steps;const re=new RegExp('\\b'+rt+'(\\s*°\\s*C)','g');return steps.map(x=>String(x).replace(re,t+'$1'))}
// Your bloom sets the pour that ends it: the recipe's own bloom is the time from its first pour (at 0:00) to the next
// pour, add or valve opening 25 to 90 s in, and that step and every one after it move by the difference, so the steps,
// the timer and the brew card follow what you set. Setup steps before 0:00 (rinse the paper, ice in the server) and
// waits inside the bloom (a swirl, a stir, "let it bloom") don't count; a recipe whose first step pours all the water,
// or whose next step is a press or the end of a steep, has no bloom.
const tOf=s=>{const m=/^\s*(\d+):(\d\d)\b/.exec(s||'');return m?+m[1]*60+ +m[2]:null};
function bloomAt(steps){steps=steps||[];const i0=steps.findIndex(s=>tOf(s)===0);if(i0<0)return null;let mid=0;
  for(let j=i0+1;j<steps.length;j++){const v=tOf(steps[j]);if(v==null)return null;
    if(/^\s*\d+:\d\d\s+(pour|add|open the valve)/i.test(steps[j]))return v>=25&&v<=90?{i:j,t:v,mid}:null;
    if(!['bloom','steep','swirl','stir'].includes(stepKind(steps[j])))return null;mid=v}
  return null}
// A recipe's own bloom (the time to the pour that ends it), else null.
function recBloom(r){const b=bloomAt(r&&r.steps);return b?b.t:null}
function bloomShift(steps,bloom){const at=bloomAt(steps),fmt=v=>Math.floor(v/60)+':'+String(v%60).padStart(2,'0');if(!(bloom>0)||!at)return{steps};
  // A wait inside the bloom ("0:10 let it bloom") stays where it is, so the bloom ends at least 10 s after it.
  const d=Math.max(Math.round(bloom),at.mid+10)-at.t;if(!d)return{steps};
  return{steps:steps.map((s,i)=>{const v=tOf(s);return i>=at.i&&v!=null?s.replace(/^(\s*)\d+:\d\d/,'$1'+fmt(Math.max(0,v+d))):s}),
    note:'Bloom '+(at.t+d)+' s (the recipe says '+at.t+' s): the next pours move '+Math.abs(d)+' s '+(d>0?'later':'earlier')+'.'}}
// A steep: from a recipe's "let it steep" step to the next timed step, the one that ends it (open the valve, press,
// stir the crust, set it on the cup). Your steep sets that step and moves every one after it by the difference, as the
// bloom moves the pours; the recipe's own steep is the default. Waits that aren't the steep ("wait for the fines") don't
// count. Null for a recipe without one.
// On a dripper with a valve, the steep is the whole time the valve is shut: from the step that closes it (just before
// "let it steep") to the step that opens it, a pour while it's shut included. cue is when "let it steep" itself comes,
// so a short steep never opens the valve before it.
const VALVE_SHUT=/\bclose\b[^.]*\bvalve\b|\bvalve\s+closed\b/i,VALVE_OPEN=/\bopen\b[^.]*\bvalve\b|\bvalve\s+open/i;
// Where a step leaves the valve: the last thing it says about it ("bloom with the valve closed", "OPEN the valve"), or null.
function valveOf(s){const re=/\bclose\b[^.]*?\bvalve\b|\bvalve\s+closed\b|\bopen\b[^.]*?\bvalve\b|\bvalve\s+open/gi;let m,st=null;while((m=re.exec(String(s))))st=/\bclose|closed\b/i.test(m[0])?'closed':'open';return st}
function steepAt(steps){steps=steps||[];for(let i=0;i<steps.length;i++){const a=tOf(steps[i]);if(a==null||stepKind(steps[i])!=='steep'||!/steep/i.test(steps[i]))continue;
    const pa=i>0?tOf(steps[i-1]):null;if(pa!=null&&pa<=a&&VALVE_SHUT.test(steps[i-1])){
      for(let j=i+1;j<steps.length;j++){const b=tOf(steps[j]);if(b!=null&&b>a&&VALVE_OPEN.test(steps[j]))return{i:j,start:pa,end:b,cue:a}}}
    for(let j=i+1;j<steps.length;j++){const b=tOf(steps[j]);if(b==null)return null;if(b>a)return{i:j,start:a,end:b,cue:a}}return null}return null}
// The steep you set, for the recipe it was set for (a new recipe starts from its own).
const steepFor=r=>S.steep>0&&S.steepRec===S.rec?S.steep:0;
function steepShift(steps,sec){const at=steepAt(steps),fmt=v=>Math.floor(v/60)+':'+String(v%60).padStart(2,'0');if(!(sec>0)||!at)return{steps};
  const own=at.end-at.start,d=Math.max(Math.round(sec),10,at.cue-at.start+5)-own;if(!d)return{steps};
  return{steps:steps.map((s,i)=>{const v=tOf(s);return i>=at.i&&v!=null?s.replace(/^(\s*)\d+:\d\d/,'$1'+fmt(Math.max(0,v+d))):s}),
    note:'Steep '+fmt(own+d)+' (the recipe says '+fmt(own)+'): the steps after it move '+Math.abs(d)+' s '+(d>0?'later':'earlier')+'.'}}
function renderDialRecipe(){const tl=techList(S.brewer),r=dialRec();
  const opts='<option value="">No recipe: dial in freely</option>'+tl.map(([x,i])=>'<option value="'+i+'">'+esc(x.name)+(x.b!==S.brewer&&sameFam(x.b,S.brewer)&&!TWIN[x.b]&&!TWIN[S.brewer]?' (for the '+BSHORT[x.b]+')':'')+(swV60(x.b,S.brewer)?' (V60 recipe, valve open)':'')+(x.champ?' (champion)':'')+'</option>').join('');
  if($('i-rec').dataset.k!==S.brewer+'|'+tl.length){$('i-rec').innerHTML=opts;$('i-rec').dataset.k=S.brewer+'|'+tl.length}
  $('i-rec').value=r?String(S.rec):'';$('v-rec').textContent=r?(r.by||''):tl.length+' for this brewer';
  $('d-recbox').hidden=!r;$('mr-play').hidden=!r;
  if(!r){$('d-recipe').hidden=true;$('d-recipe').innerHTML='';return}
  const dp=dialPlan(),p=dp.p,tuned=isTuned();
  if(document.activeElement!==$('i-dose'))$('i-dose').value=S.dose;if(document.activeElement!==$('i-water'))$('i-water').value=dp.water;
  seg('g-goal',GOALS,()=>S.goal,v=>{S.goal=v;tune()});
  $('g-amtrow').hidden=S.goal==='balance';$('g-gdesc').textContent=GSPEC[S.goal].d;
  seg('g-amt',Object.keys(AMTS).map(k=>[k,AMTS[k].n]),()=>S.amt,v=>{S.amt=v;tune()});
  renderFit()
  $('d-tuned').innerHTML=tuned?'Grind, water, ratio, '+BREWERS[S.brewer].bloom.label.toLowerCase()+' and agitation are tuned for this coffee and target.':'You’ve adjusted the settings yourself. <button type="button" class="linkbtn" data-retune>Re-tune</button>';
  const notes=[...dp.changes,...p.tw,...p.why];
  $('d-recipe').hidden=false;
  // The recipe: a band with its brewer drawn large, what it is and the cup you're after, its name, who wrote it and
  // its shape (brewer, pours, time); then its six numbers as even tiles, two full rows of three.
  const G=GRINDERS[S.grinder],B=BREWERS[S.brewer],di=d=>'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></i>',
    tsec=dp.steps.map(x=>{const m=/^(\d+):(\d\d)/.exec(String(x));return m?+m[1]*60+ +m[2]:null}).filter(x=>x!=null),tend=tsec.length?Math.max(...tsec):0,
    npour=dp.steps.filter(x=>/\b(pour|top up|fill)/i.test(String(x))).length,
    // Each number with where it sits in its usual range (a ring round its mark), as the knobs above show theirs.
    fr=(v,lo,hi)=>clamp((v-lo)/Math.max(1e-9,hi-lo),0,1),
    st=[[di('M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16'),gfmt(S.dose)+' g','Coffee',fr(S.dose,5,45)],
      [di('M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z'),dp.water+' g','Water',fr(dp.water,100,750)],
      [di('M12 5v14 M8.5 19h7 M5 8h14 M5 8l-2.5 5.5h5z M19 8l-2.5 5.5h5z'),'1:'+rr1(S.ratio),'Ratio',fr(S.ratio,12,20)],
      [di('M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z M12 17v-5'),S.temp+'°'+(r.temp2?'→'+r.temp2+'°':''),'Heat',fr(S.temp,85,100)],
      [di('M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 12l3.5-3.5'),String(dial(S.grinder,S.setting)),'Grind',fr(S.setting,G.min,G.max)],
      [di('M12 6v6l4 2 M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z'),S.bloom+'s',B.bloom.label,fr(S.bloom,B.bloom.min,B.bloom.max)]];
  $('d-recipe').innerHTML='<div class="dr-band"><span class="dr-art" aria-hidden="true">'+brewArt(S.brewer)+'</span>'+
      '<div class="dr-top"><p class="dr-eye">'+(r.champ?'Champion recipe':'Your recipe')+' · '+esc(goalLabel(S.goal,S.amt))+'</p></div>'+
      '<h2>'+esc(r.name)+'</h2>'+(r.by?'<p class="dr-by">'+esc(r.by)+'</p>':'')+
      '<div class="dr-tags"><span>'+esc(B.name)+'</span>'+(npour?'<span>'+npour+(npour===1?' pour':' pours')+'</span>':'')+(tend?'<span>'+mmssS(tend)+'</span>':'')+'</div></div>'+
    '<div class="dr-stats">'+st.map(([ic,v,k,f])=>'<div class="drs"><small>'+esc(k)+'</small><span class="drs-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+Math.max(4,Math.round(f*100))+' 100" transform="rotate(-90 20 20)"/></svg>'+ic+'</span><b>'+esc(v)+'</b></div>').join('')+'</div>'+
    '<div class="dr-cols"><div><h3 style="margin-top:0">Steps</h3>'+(pourBars(dp.steps,dp.water)||pourGraph(dp.steps,dp.water))+stepList(dp.steps,dp.temp)+(r.kind!=='46'?tipBox(r.tip):'')+'</div>'+
    '<div class="dr-why"><h3 style="margin-top:0">Tuned for this coffee</h3><ul class="why">'+(notes.length?notes.map(w=>'<li>'+w+'</li>').join(''):'<li>The recipe as written suits this coffee.</li>')+'</ul></div></div>'+
    dockHTML(dp)}
// The foot of the recipe: how long it takes, how many pours, the cup you're after, then the timer.
function dockHTML(dp){const ts=dp.steps.map(x=>{const m=/^(\d+):(\d\d)/.exec(String(x));return m?+m[1]*60+ +m[2]:null}).filter(x=>x!=null),end=ts.length?Math.max(...ts):0,
    pours=dp.steps.filter(x=>/\b(pour|top up|fill)/i.test(String(x))).length,cells=[end?[mmssS(end),'Total time']:null,pours?[String(pours),pours===1?'Pour':'Pours']:null,[GOALN[S.goal]||'Balanced','The cup']].filter(Boolean);
  // One line saying what you're brewing, then how many cups beside Start (cups scale the recipe's coffee and water).
  const r=dialRec(),n=r?Math.max(1,Math.round(S.dose/r.dose)):1,sb=S.bean;
  return '<div class="dr-dock"><p class="drd-line">'+(sb?'With <b>'+esc(sb.name)+'</b><br>':'')+cells.filter(c=>c[1]!=='The cup').map(([v,k])=>k==='Total time'?esc(v):esc(v)+' '+k.toLowerCase()).join(' · ')+'</p>'+
    '<div class="drd-row"><div class="drd-cups" role="group" aria-label="Cups"><button type="button" data-dcups="-1" aria-label="One cup fewer"'+(n<=1?' disabled':'')+'>−</button><b>'+n+'×</b><button type="button" data-dcups="1" aria-label="One cup more"'+(r&&r.dose*(n+1)>120?' disabled':'')+'>+</button></div>'+
    '<button type="button" class="drd-go" data-dtimer><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg>Start brewing</button></div></div>'}
function mmssS(x){return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')}
function dialTimer(){const dp=dialPlan();if(!dp)return;openTimer(S.rec,{brewer:S.brewer,grinder:S.grinder,set:{[S.grinder]:S.setting},r:{dose:S.dose},water:dp.water,temp:S.temp,steps:dp.steps,bean:S.bean&&S.bean.id||null})}
// The Beans row under Your coffee: the coffee you picked, or a way to pick one from the gallery.
// The coffee you picked from your gallery drives the dial-in: its process, variety, roast and region follow the coffee
// (edit the coffee and they follow), and the days since roast count up from its roast date each day. Anything you change
// here yourself stays until the coffee's details change (or, for the days, until the next day).
function beanSync(){const b=S.bean,gb=b&&b.id&&window.BEANS_OK&&beanById(b.id);if(!gb)return false;let ch=false;
  const sig=[gb.process,gb.variety,gb.roast,gb.origin,gb.roastDate].join('|'),day=todayISO();
  if(S.bsig!==sig){S.bsig=sig;ch=true;S.bday='';
    if(PROCESSES[gb.process])S.process=gb.process;if(ROASTS.includes(gb.roast))S.roast=gb.roast;
    if(okOrigin(gb.origin))S.region=gb.origin==='blend'?'':gb.origin;if(gb.variety&&vById(gb.variety))S.variety=effVariety(String(gb.variety).split(':')[0],S.region);
    S.bean=okSBean({name:beanTitle(gb),roaster:gb.roaster,origin:gb.origin,id:gb.id})||S.bean}
  if(gb.roastDate&&S.bday!==day){S.bday=day;const a=clamp(ISO_D.test(gb.roastDate)?daysAgo(gb.roastDate):daysSince(gb.roastDate),3,60);if(a!==S.age){S.age=a;ch=true}}
  return ch}
/* Numbers that count up (a passport's origins, the Beans page's totals), once each per visit of the app: the first
   time one comes into view it climbs from zero to its value (and its bars and ring fill), later it simply shows. */
const ROLLED=new Set();
const ROLL_IO='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;ROLL_IO.unobserve(e.target);rollNow(e.target)}),{threshold:.5}):null;
function rollNow(el){const v=el.dataset.roll,to=parseFloat(v),dp=(v.split('.')[1]||'').length;if(!(to>0)){el.textContent=v;return}
  // A page still sliding in waits for the slide to finish: each step of the count lays the numbers out again, which
  // in every frame of the slide made it stutter on a phone.
  // A page sliding in shows its numbers as they are: counted up after the slide, it slid in showing zeros.
  const sec=el.closest('main section');if(sec&&(sec.classList.contains('nav-in')||performance.now()-NAV_AT<700)){el.textContent=v;return}
  const box=el.closest('.pp-cover,.bg-hero');if(box)replay(box,'filling');const t0=performance.now(),D=Math.min(900,420+to*40);
  el.textContent=(0).toFixed(dp);const f=n=>{const k=Math.max(0,Math.min(1,(n-t0)/D)),e=1-Math.pow(1-k,3);el.textContent=(to*e).toFixed(dp);if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function rollIn(root){if(!root||!ROLL_IO||RM())return;root.querySelectorAll('[data-roll]').forEach((el,i)=>{const k=root.id+':'+i;
  if(ROLLED.has(k))return;ROLLED.add(k);ROLL_IO.observe(el)})}
// An empty list's picture, on a round plate with a dashed honey ring: a place waiting to be filled.
const epl=a=>'<span class="ep-pl" aria-hidden="true">'+a+'</span>';
// An empty list's one action (see .bg-empty): add a coffee, scan a bag, or go and brew.
document.addEventListener('click',e=>{const b=e.target.closest('[data-empty]');if(!b)return;const k=b.dataset.empty;
  if(k==='bean')openBeanEditor();else if(k==='scan'){showTab('scan');newScan();scrollTo(0,0)}else if(k==='dial')goTab('dial')});
/* Stat tiles with character: each one takes a colour and a small drawn icon from what it holds (coffee in brown with a
   bean, water in blue with a drop, the ratio in gold, temperature in terracotta, time in green, pours in violet, and on a
   coffee's page origin, process, variety, roast and dates), so a row of figures reads at a glance. */
const TILE_K=[[/^(coffee|dose|shot weight|bag)/i,'#D2793A','M12 3.2c3.5 0 6 3.9 6 8.8s-2.5 8.8-6 8.8-6-3.9-6-8.8 2.5-8.8 6-8.8z M12.9 3.6C10.4 6.3 14.3 9 12 12s1.6 5.9-.9 8.4'],
  [/water|in the cup|bloom water/i,'#3B82F6','M12 3.5s5.8 6.3 5.8 10.6a5.8 5.8 0 0 1-11.6 0C6.2 9.8 12 3.5 12 3.5z'],
  [/ratio/i,'#F59E0B','M12 4.5v15 M8 19.5h8 M5 7.5h14 M12 4.5v3 M5 7.5l-2.5 5.5a2.5 2.5 0 0 0 5 0z M19 7.5l-2.5 5.5a2.5 2.5 0 0 0 5 0z'],
  [/°c|temp/i,'#F05A3C','M10 13.5V5.5a2 2 0 0 1 4 0v8a4 4 0 1 1-4 0z M12 9v6.5'],
  [/time|steep/i,'#10B981','M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z M12 7.5V12l3 2'],
  [/pour/i,'#8B5CF6','M3.5 9c2.8-2.6 5.7 2.6 8.5 0s5.7 2.6 8.5 0 M3.5 15c2.8-2.6 5.7 2.6 8.5 0s5.7 2.6 8.5 0'],
  [/origin|blend/i,'#14B8A6','M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z M3.5 12h17 M12 3.5c2.6 2.4 3.9 5.2 3.9 8.5s-1.3 6.1-3.9 8.5c-2.6-2.4-3.9-5.2-3.9-8.5S9.4 5.9 12 3.5z'],
  [/altitude/i,'#6366F1','M3 19l6.5-11 4 6.5 2.5-3.5L21 19z'],
  [/harvest/i,'#F43F5E','M9 14a3.5 3.5 0 1 0 0 .01z M15.5 15a3 3 0 1 0 0 .01z M10 10.5c0-3 1.5-5.5 4-6.5 M14 4c-.5 2 .5 4.5 2 7'],
  [/process/i,'#F59E0B',EMO_P['🧪']],
  [/variet/i,'#22C55E',EMO_P['🌱']],
  [/^roast$/i,'#F43F5E',EMO_P['🔥']],
  [/roasted|tried|advent|since/i,'#6366F1','M4.5 6.5h15v13h-15z M4.5 10.5h15 M8.5 4v4 M15.5 4v4'],
  [/brewed|brews|cup/i,'#D2793A','M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16'],
  [/rating|rated|average/i,'#F59E0B','M12 3.2c3.5 0 6 3.9 6 8.8s-2.5 8.8-6 8.8-6-3.9-6-8.8 2.5-8.8 6-8.8z M12.9 3.6C10.4 6.3 14.3 9 12 12s1.6 5.9-.9 8.4'],
  [/brewer/i,'#6366F1','M5 6h14l-5 8h-4z M10 14v3h4v-3 M7.5 20h9'],
  [/top coffee|favourite/i,'#F43F5E','M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z'],
  // A recipe's level (Easy, Medium, Advanced): one gauge whatever the level.
  [/^level$/i,'#8B5CF6','M4.5 17a7.5 7.5 0 1 1 15 0 M12 17l3.5-4.5 M7 17h.01 M17 17h.01']];
// The attributes and icon for a tile from its label (and, for the strength row, its value).
const tileKey=(label,val)=>TILE_K.find(([re])=>re.test(String(label||'')))||(/light|medium|strong|gentle|vigorous/i.test(String(val||''))?TILE_K[5]:null);
// Sets a block's HTML only when it differs from what it last set: drawing the same thing again on each visit made the
// browser restyle and lay it out again, part of what a tab change cost.
function setHTML(el,h){if(el._h===h)return false;el._h=h;el.innerHTML=h;return true}
const setTxt=(el,t)=>{if(el&&el.textContent!==t)el.textContent=t};
function renderDBean(){const el=$('d-bean');if(!el||!window.BEANS_OK)return;const b=S.bean,gb=b&&b.id&&beanById(b.id);
  if(b){setHTML(el,'<div class="dbean">'+(gb?beanPic(gb,'xs'):'<span class="bpic xs" style="--rc:'+regCol(b.origin)+'"><span class="bph">'+beanSVG+'</span></span>')+
      '<button type="button" class="dbean-tx" data-dbpick><b>'+esc(b.name)+'</b><small>'+esc([b.roaster,b.origin?originName(b.origin):''].filter(Boolean).join(' · ')||'Tap to change')+'</small></button>'+
      '<button type="button" class="dbean-x" data-dbclear aria-label="Clear the beans">'+XI+'</button></div>'+(S.memFrom&&S.memFrom.id===b.id?'<p class="dbean-from">'+esc(startLine(S.memFrom))+'</p>':''))&&hydrateImgs(el)}
  else setHTML(el,BEANS.length?'<button type="button" class="btn ghost dbean-pick" data-dbpick>'+beanSVG+'Pick from your bean gallery</button>':'<p class="hint" style="margin:0">Add coffees under Beans (or scan a bag) and they show here and on your shared brew cards.</p>')}
// The setup: your coffee, your brewer and grinder, and the recipe, each a card in a strip that says what's set; a card
// opens that part's settings under the strip (one at a time). The fine-tune sliders fold under the knobs. Which are
// open is remembered.
let DSTEPS=load('bb-dsteps',null);
const DS_SETUP=['coffee','gear','recipe'];
function dialSteps(){const r=dialRec(),sb=S.bean,B=BREWERS[S.brewer],gb=sb&&sb.id&&window.BEANS_OK?beanById(sb.id):null;
  const cap=x=>x[0].toUpperCase()+x.slice(1);
  const sum={gear:gname(S.grinder)+' · '+B.name,
    coffee:[sb?sb.name:'',cap(S.roast),shortName(PROCESSES[S.process].name),vName(S.variety)!=='Arabica'?shortName(vName(S.variety)):'',S.age+' days'].filter(Boolean).join(' · '),
    recipe:r?r.name+' · '+(GOALN[S.goal]||'')+' · '+gfmt(S.dose)+'g':'No recipe: brewing freely',
    tune:gLabel(S.grinder,S.setting)+' · '+S.temp+'°C · 1:'+(Math.round(S.ratio*10)/10)};
  for(const k in sum){const el=$('ds-'+k);if(el&&el.textContent!==sum[k])el.textContent=sum[k]}
  // The strip's cards: a picture, what kind of thing it is, and what's set.
  const pours=r?(planSteps(r,S.dose,dialWater(),S.goal).steps||[]).filter(x=>/\b(pour|top up|fill)/i.test(String(x))).length:0;
  // (Both icon sets are defined further on in the script; the first render can come before them.)
  const tz=f=>{try{return f()}catch(e){return ''}};
  const card={coffee:[gb?beanPic(gb,'xs'):'<span class="ds-ic">'+DS_ART.bean+'</span>',sb?'Coffee · day '+S.age:'Coffee',sb?sb.name:cap(S.roast)+' · '+shortName(PROCESSES[S.process].name)],
    gear:['<span class="ds-ic">'+brewArt(S.brewer)+'</span>','Brewer',B.name],
    grinder:['<span class="ds-ic">'+DS_ART.grinder+'</span>','Grinder · '+dial(S.grinder,S.setting),gname(S.grinder)],
    recipe:['<span class="ds-ic">'+DS_ART.recipe+'</span>',r?'Recipe'+(pours?' · '+pours+(pours===1?' pour':' pours'):''):'Recipe',r?rTitle(r):'Brew freely']};
  for(const k of [...DS_SETUP,'grinder']){const [pic,kk,vv]=card[k];if(setHTML($('dsp-'+k),pic)&&gb&&k==='coffee'&&typeof hydrateImgs==='function')hydrateImgs($('dsp-'+k));
    if($('dsk-'+k).textContent!==kk)$('dsk-'+k).textContent=kk;if($('dsv-'+k).textContent!==vv)$('dsv-'+k).textContent=vv}
  document.body.classList.toggle('dial-ready',!!r)}
function syncStrip(){document.querySelectorAll('#dstrip [data-dsopen]').forEach(b=>{const d=document.querySelector('#dial .dstep[data-step="'+b.dataset.dsopen+'"]');b.setAttribute('aria-expanded',String(!!(d&&d.open)))})}
function initSteps(){const def={gear:false,coffee:!S.bean,recipe:false,tune:true},st=Object.assign(def,DSTEPS||{});
  // The tune part is no longer a fold: what's left in it (agitation, the grinder links) sits under the knobs, always open.
  st.tune=true;
  // Only one part of the setup open at a time.
  let one=false;for(const k of DS_SETUP){if(st[k]&&one)st[k]=false;if(st[k])one=true}
  document.querySelectorAll('#dial .dstep').forEach(d=>{d.open=!!st[d.dataset.step];d.addEventListener('toggle',()=>{
    if(d.open&&DS_SETUP.includes(d.dataset.step))document.querySelectorAll('#dial .dsetup .dstep[open]').forEach(o=>{if(o!==d)o.open=false});
    DSTEPS=Object.assign({},def,DSTEPS||{},{[d.dataset.step]:d.open});save('bb-dsteps',DSTEPS);syncStrip()})});
  syncStrip();
  $('dstrip').closest('.dsetgrid').onclick=e=>{const b=e.target.closest('[data-dsopen]');if(!b)return;const d=document.querySelector('#dial .dstep[data-step="'+b.dataset.dsopen+'"]');if(!d)return;
    d.open=!d.open;if(d.open)requestAnimationFrame(()=>{const y=d.getBoundingClientRect().top;if(y>innerHeight*.7||y<60)scrollBy({top:y-150,behavior:RM()?'auto':'smooth'})})};
  // An orbiting setting takes you to its knob.
  // A number on the cup is edited where it is: a tap opens a small − / + pill on it (the same steps as its knob under
  // Tune it); tap it again, or anywhere else, to close.
  const nudgeOff=()=>{const n=$('dnudge');if(n){n.remove();document.querySelectorAll('#dcup .orb.on').forEach(x=>x.classList.remove('on'))}};
  $('dcup').onclick=e=>{const st=e.target.closest('#dnudge [data-nstep]');if(st){const k=document.querySelector('#dknobs [data-k="'+st.closest('#dnudge').dataset.k+'"] [data-kstep="'+st.dataset.nstep+'"]');if(k&&!k.disabled)k.click();
      const nd=$('dnudge');if(nd)nd.querySelectorAll('[data-nstep]').forEach(x=>{const kk=document.querySelector('#dknobs [data-k="'+nd.dataset.k+'"] [data-kstep="'+x.dataset.nstep+'"]');x.disabled=!kk||kk.disabled});return}
    const o=e.target.closest('[data-knob]');if(!o)return;const was=$('dnudge')&&$('dnudge').dataset.k===o.dataset.knob;nudgeOff();if(was)return;
    const k=document.querySelector('#dknobs [data-k="'+o.dataset.knob+'"]');if(!k)return;const [m,p]=k.querySelectorAll('[data-kstep]'),cup=$('dcup');
    const n=document.createElement('div');n.id='dnudge';n.className='dnudge';n.dataset.k=o.dataset.knob;n.setAttribute('role','group');n.setAttribute('aria-label',k.querySelector('small').textContent);
    n.innerHTML='<button type="button" data-nstep="-1" aria-label="'+esc(m.getAttribute('aria-label')||'Less')+'"'+(m.disabled?' disabled':'')+'>−</button><button type="button" data-nstep="1" aria-label="'+esc(p.getAttribute('aria-label')||'More')+'"'+(p.disabled?' disabled':'')+'>+</button>';
    cup.appendChild(n);o.classList.add('on');const top=o.offsetTop<cup.clientHeight/2;
    n.style.left=Math.round(Math.max(6,Math.min(cup.clientWidth-n.offsetWidth-6,o.offsetLeft+o.offsetWidth/2-n.offsetWidth/2)))+'px';
    n.style.top=Math.round(top?o.offsetTop+o.offsetHeight+6:o.offsetTop-n.offsetHeight-6)+'px';tapBuzz()};
  document.addEventListener('pointerdown',e=>{if($('dnudge')&&!e.target.closest('#dnudge,#dcup [data-knob]'))nudgeOff()},true);
  addEventListener('hashchange',nudgeOff);
  $('dknobs').onclick=e=>{const b=e.target.closest('[data-kstep]');if(!b)return;const inp=$(b.dataset.inp);if(!inp)return;
    const st=+inp.step||1,v=clamp(+inp.value+st*(+b.dataset.kstep),+inp.min,+inp.max);if(v===+inp.value)return;inp.value=v;inp.dispatchEvent(new Event('input',{bubbles:true}));tapBuzz()}}
// The cup from above: its coffee's colour from the roast and the prediction (paler when it's under, deeper when
// over), a crema ring, a light streak; the four settings sit around it.
function heroCup(r){const art=$('dc-art');if(!art)return;const D=clamp(r.D,-2.5,2.5),base={light:[176,106,52],medium:[122,63,28],dark:[74,35,15]}[S.roast]||[122,63,28],
    k=D<0?1-D*.09:1-D*.12,c=base.map(x=>Math.round(clamp(x*k,0,255))),hex=a=>'#'+a.map(x=>x.toString(16).padStart(2,'0')).join(''),mid=hex(c),deep=hex(c.map(x=>Math.round(x*.45))),hi=hex(c.map(x=>Math.round(Math.min(255,x*1.5+20)))),
    key=mid+'|'+S.roast;
  if(art._k===key)return;art._k=key;
  art.innerHTML='<ellipse cx="199" cy="298" rx="122" ry="13" class="dc-sh"/><circle cx="195" cy="160" r="126" class="dc-saucer"/><path d="M314 130a40 40 0 0 1 0 60" class="dc-hdl"/>'+
    '<circle cx="195" cy="160" r="104" class="dc-rim"/><circle cx="195" cy="160" r="96" fill="'+mid+'"/><circle cx="195" cy="160" r="90" fill="none" stroke="'+hi+'" stroke-opacity=".7" stroke-width="10"/>'+
    '<path d="M152 136c30-30 74-28 90 6" class="dc-lit"/><path d="M170 190c20 14 46 12 60-6" class="dc-lit sm"/>'}
// The four knobs: the setting as a ring round its range, its value, and steps either way (they move the sliders below).
// The region tile's picture: each coffee region as a small flat scene in its own colour, two tones of it and the paper.
const RG_ART={
  africa:'<circle cx="84" cy="16" r="10" fill="currentColor" opacity=".35"/><path d="M0 80V62c20-8 40-10 60-6s40 2 60-6v30z" fill="currentColor" opacity=".55"/><path d="M58 60V40" stroke="currentColor" stroke-width="3.5" stroke-linecap="round"/><path d="M58 46l-12-8M58 44l11-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/><path d="M28 36c6-8 24-11 30-9 8-4 26-2 32 6-10 5-52 6-62 3z" fill="currentColor"/><path d="M0 80V70c30-4 70-4 120-8v18z" fill="currentColor"/>',
  arabia:'<path d="M0 80V44l22-14 20 10 24-22 26 18 28-8v52z" fill="currentColor" opacity=".35"/><path d="M0 80V60h30v-6h26v-6h28v-6h36v38z" fill="currentColor" opacity=".6"/><rect x="62" y="22" width="18" height="26" fill="currentColor"/><path d="M62 22l9-6 9 6z" fill="currentColor"/><path d="M66 28h4v4h-4zM73 28h4v4h-4zM66 36h4v4h-4zM73 36h4v4h-4z" fill="var(--tile)"/><path d="M0 80V68h120v12z" fill="currentColor"/>',
  central:'<path d="M14 80l40-54h14l42 54z" fill="currentColor" opacity=".6"/><path d="M54 26h14l6 8-6 4-7-4-6 5-7-5z" fill="var(--tile)" opacity=".9"/><path d="M58 22c-4-6 0-12 6-11 2-6 12-6 13 1 6-1 8 7 3 9-6 3-16 4-22 1z" fill="currentColor" opacity=".3"/><path d="M0 80V66c30-6 60-2 120-8v22z" fill="currentColor"/>',
  south:'<path d="M0 80l26-46 16 20 22-38 24 40 14-16 18 26v14z" fill="currentColor" opacity=".55"/><path d="M64 16l-8 14 6-3 4 4 4-5 5 3z" fill="var(--tile)"/><path d="M26 34l-6 10 5-2 3 3 4-4z" fill="var(--tile)" opacity=".8"/><path d="M0 80V68c40-6 80-2 120-6v18z" fill="currentColor"/>',
  asia:'<path d="M0 80V58c20-2 34-10 52-10s30 6 68 4v28z" fill="currentColor" opacity=".35"/><path d="M0 80V66h40v-4h34v-4h46v22z" fill="currentColor" opacity=".6"/><g transform="translate(-18 4)"><path d="M92 58c-2-14 0-28 4-36" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M96 22c-8-6-20-4-24 2 8-1 16 0 24-2zM96 22c6-8 18-8 22-2-8 0-15 0-22 2zM96 22c-2-9 4-16 10-16-2 6-5 11-10 16zM96 22c-10 2-14 10-12 16 4-6 7-11 12-16z" fill="currentColor"/></g><path d="M0 80V72h120v8z" fill="currentColor"/>',
  none:'<path d="M20 70c20-10 44-30 70-56" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="currentColor"><circle cx="52" cy="46" r="7"/><circle cx="62" cy="40" r="7" opacity=".7"/><circle cx="74" cy="30" r="6"/></g><path d="M40 56c-4-10 2-18 12-18-2 9-6 14-12 18zM84 24c2-10 10-14 18-10-6 6-11 9-18 10z" fill="currentColor" opacity=".55"/>'};
// The same regions across a whole banner (the coffee page's top, an origin's page): a landscape from edge to edge,
// layered hills, the sky and what grows and stands there, in the banner's light colour (currentColor).
const RG_WIDE={africa:'<g opacity=".55"><circle cx="300" cy="44" r="22"/></g><g opacity=".5"><path transform="translate(120 36) scale(1)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path transform="translate(140 28) scale(0.8)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path transform="translate(250 22) scale(0.7)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></g><path d="M0 150V104l30-12 40 6 60-30 30 14 40-8 30-28 12 6 10-4 32 24 40-4 36 14 40-8V150z" opacity=".2"/><path d="M222 70l12 6 10-4-8-6-6 2z" opacity=".5"/><path d="M0 150V118c50-12 110-14 170-6s150 6 230-6V150z" opacity=".32"/><g opacity=".55"><g transform="translate(46 126) scale(1.2)"><path d="M-1.6 0V-22l-9-9 2-1.5 8 7V-36h3.2v11l8-8 2 1.5-10 10V0z"/><path d="M-34-36c6-9 22-13 34-11 12-3 30 1 36 10-12 5-58 6-70 1z"/></g><g transform="translate(352 124) scale(0.95)"><path d="M-1.6 0V-22l-9-9 2-1.5 8 7V-36h3.2v11l8-8 2 1.5-10 10V0z"/><path d="M-34-36c6-9 22-13 34-11 12-3 30 1 36 10-12 5-58 6-70 1z"/></g><g transform="translate(98 122) scale(0.55)"><path d="M-1.6 0V-22l-9-9 2-1.5 8 7V-36h3.2v11l8-8 2 1.5-10 10V0z"/><path d="M-34-36c6-9 22-13 34-11 12-3 30 1 36 10-12 5-58 6-70 1z"/></g><g transform="translate(300 121) scale(0.45)"><path d="M-1.6 0V-22l-9-9 2-1.5 8 7V-36h3.2v11l8-8 2 1.5-10 10V0z"/><path d="M-34-36c6-9 22-13 34-11 12-3 30 1 36 10-12 5-58 6-70 1z"/></g></g><g opacity=".5"><path d="M12 132l-2-8M15 132v-9M18 132l2-8" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M150 132l-2-8M153 132v-9M156 132l2-8" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M252 132l-2-8M255 132v-9M258 132l2-8" stroke="currentColor" stroke-width="1.4" fill="none"/><path d="M384 132l-2-8M387 132v-9M390 132l2-8" stroke="currentColor" stroke-width="1.4" fill="none"/></g><path d="M0 150V132c120-8 280-8 400-2V150z" opacity=".6"/>',
  arabia:'<g opacity=".6"><path d="M70 30a14 14 0 1 0 12 22 11 11 0 1 1-12-22z"/></g><g opacity=".55"><circle cx="130" cy="20" r="1.2"/><circle cx="170" cy="40" r="1.2"/><circle cx="230" cy="16" r="1.2"/><circle cx="280" cy="34" r="1.2"/><circle cx="330" cy="18" r="1.2"/><circle cx="372" cy="44" r="1.2"/><circle cx="30" cy="50" r="1.2"/></g><path d="M0 150V92l40-26 30 14 44-34 42 30 34-20 40 28 40-34 44 30 34-16 52 20V150z" opacity=".2"/><g opacity=".28"><path d="M10 108q40 -6 80 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M30 98q40 -6 80 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M250 104q40 -6 80 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M290 96q40 -6 80 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M270 114q40 -6 80 0" fill="none" stroke="currentColor" stroke-width="2"/></g><path d="M0 150V112c40-6 80-18 120-14s70 18 120 12 100-14 160-6V150z" opacity=".32"/><g opacity=".55"><path d="M28 112V82h14V112z"/><path d="M27 82h16v-2.5h-16z"/><rect x="31.0" y="87" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="31.0" y="94" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="31.0" y="101" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="33.7" y="87" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="33.7" y="94" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="33.7" y="101" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="36.3" y="87" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="36.3" y="94" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="36.3" y="101" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M44 114V92h12V114z"/><path d="M43 92h14v-2.5h-14z"/><rect x="47.0" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="47.0" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="49.0" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="49.0" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="51.0" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="51.0" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M58 112V76h15V112z"/><path d="M57 76h17v-2.5h-17z"/><rect x="61.0" y="81" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="61.0" y="88" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="61.0" y="95" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="61.0" y="102" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="64.0" y="81" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="64.0" y="88" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="64.0" y="95" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="64.0" y="102" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="67.0" y="81" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="67.0" y="88" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="67.0" y="95" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="67.0" y="102" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M75 114V94h11V114z"/><path d="M74 94h13v-2.5h-13z"/><rect x="78.0" y="99" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="79.7" y="99" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="81.3" y="99" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M330 114V88h13V114z"/><path d="M329 88h15v-2.5h-15z"/><rect x="333.0" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="333.0" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="335.3" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="335.3" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="337.7" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="337.7" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M346 112V74h15V112z"/><path d="M345 74h17v-2.5h-17z"/><rect x="349.0" y="79" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="349.0" y="86" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="349.0" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="349.0" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="352.0" y="79" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="352.0" y="86" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="352.0" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="352.0" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="355.0" y="79" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="355.0" y="86" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="355.0" y="93" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="355.0" y="100" width="2.6" height="3.4" fill="#000" opacity=".25"/><path d="M363 114V92h11V114z"/><path d="M362 92h13v-2.5h-13z"/><rect x="366.0" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="366.0" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="367.7" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="367.7" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="369.3" y="97" width="2.6" height="3.4" fill="#000" opacity=".25"/><rect x="369.3" y="104" width="2.6" height="3.4" fill="#000" opacity=".25"/></g><path d="M0 150V130c120-10 280-10 400-2V150z" opacity=".6"/>',
  central:'<g opacity=".4"><path transform="translate(220 18) scale(1)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/><path transform="translate(320 40) scale(0.8)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/></g><path d="M0 150V108l50-16 30-38h20l34 44 60 10 40-24 50 18 40-14 76 20V150z" opacity=".22"/><g opacity=".35"><path d="M86 50c-6-10 2-20 12-16 4-10 18-8 18 2 8-2 12 8 4 12-10 4-24 6-34 2z"/></g><path d="M80 54h20l6 8-6 4-6-4-5 5-6-5z" opacity=".4"/><path d="M0 150V118c60-14 130-12 200-4s140 2 200-10V150z" opacity=".32"/><g opacity=".55"><g transform="translate(28 128) scale(1 1)"><path d="M0 0c1-16 4-30 10-40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M10-40c-10-6-22-4-28 3 10-1 18-1 28-3zM10-40c6-10 20-12 27-6-10 1-18 3-27 6zM10-40c-2-11 4-20 12-22-1 8-5 15-12 22zM10-40c-12 1-18 9-18 17 5-7 11-12 18-17zM10-40c10-1 18 5 19 14-5-6-11-11-19-14z"/></g><g transform="translate(372 128) scale(-1.05 1.05)"><path d="M0 0c1-16 4-30 10-40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M10-40c-10-6-22-4-28 3 10-1 18-1 28-3zM10-40c6-10 20-12 27-6-10 1-18 3-27 6zM10-40c-2-11 4-20 12-22-1 8-5 15-12 22zM10-40c-12 1-18 9-18 17 5-7 11-12 18-17zM10-40c10-1 18 5 19 14-5-6-11-11-19-14z"/></g><g transform="translate(330 124) scale(0.9)"><path d="M0 0V-30" fill="none" stroke="currentColor" stroke-width="2"/><path d="M0-26c-8-2-12-8-10-12 6 1 10 6 10 12zM0-20c8-2 12-8 10-12-6 1-10 6-10 12zM0-14c-8-2-12-8-10-12 6 1 10 6 10 12zM0-30c-3-6 0-11 3-11 1 5 0 8-3 11z"/><circle cx="-4" cy="-17" r="1.8" fill="#D8433A"/><circle cx="4" cy="-23" r="1.8" fill="#D8433A"/><circle cx="-3" cy="-28" r="1.6" fill="#D8433A"/></g><g transform="translate(66 124) scale(0.8)"><path d="M0 0V-30" fill="none" stroke="currentColor" stroke-width="2"/><path d="M0-26c-8-2-12-8-10-12 6 1 10 6 10 12zM0-20c8-2 12-8 10-12-6 1-10 6-10 12zM0-14c-8-2-12-8-10-12 6 1 10 6 10 12zM0-30c-3-6 0-11 3-11 1 5 0 8-3 11z"/><circle cx="-4" cy="-17" r="1.8" fill="#D8433A"/><circle cx="4" cy="-23" r="1.8" fill="#D8433A"/><circle cx="-3" cy="-28" r="1.6" fill="#D8433A"/></g></g><path d="M0 150V132c120-8 280-8 400-2V150z" opacity=".6"/>',
  south:'<g opacity=".55"><circle cx="68" cy="34" r="16"/></g><g opacity=".5"><path transform="translate(260 26) scale(1.3)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path transform="translate(290 36) scale(1)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></g><path d="M0 150V100l30-30 20 16 34-50 30 40 24-18 36 34 30-26 40 30 36-44 30 34 24-16 46 30V150z" opacity=".22"/><g opacity=".5"><path d="M74 44l10-18 10 14-5-2-5 4-4-3zM270 54l10-14 9 12-4-2-5 3-4-2zM196 70l8-10 8 9-4-1-4 3z"/></g><path d="M0 150V114c70-14 140-12 210-2s130 4 190-8V150z" opacity=".32"/><g opacity=".35"><path d="M10 124c20-4 40-4 60 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 118c20-4 40-4 60 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M300 120c20-4 40-4 60 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M320 114c20-4 40-4 60 0" fill="none" stroke="currentColor" stroke-width="2"/><path d="M310 126c20-4 40-4 60 0" fill="none" stroke="currentColor" stroke-width="2"/></g><g opacity=".55"><g transform="translate(40 128) scale(0.9)"><path d="M0 0V-30" fill="none" stroke="currentColor" stroke-width="2"/><path d="M0-26c-8-2-12-8-10-12 6 1 10 6 10 12zM0-20c8-2 12-8 10-12-6 1-10 6-10 12zM0-14c-8-2-12-8-10-12 6 1 10 6 10 12zM0-30c-3-6 0-11 3-11 1 5 0 8-3 11z"/><circle cx="-4" cy="-17" r="1.8" fill="#D8433A"/><circle cx="4" cy="-23" r="1.8" fill="#D8433A"/><circle cx="-3" cy="-28" r="1.6" fill="#D8433A"/></g><g transform="translate(362 128) scale(0.9)"><path d="M0 0V-30" fill="none" stroke="currentColor" stroke-width="2"/><path d="M0-26c-8-2-12-8-10-12 6 1 10 6 10 12zM0-20c8-2 12-8 10-12-6 1-10 6-10 12zM0-14c-8-2-12-8-10-12 6 1 10 6 10 12zM0-30c-3-6 0-11 3-11 1 5 0 8-3 11z"/><circle cx="-4" cy="-17" r="1.8" fill="#D8433A"/><circle cx="4" cy="-23" r="1.8" fill="#D8433A"/><circle cx="-3" cy="-28" r="1.6" fill="#D8433A"/></g></g><path d="M0 150V132c120-8 280-8 400-2V150z" opacity=".6"/>',
  asia:'<g opacity=".55"><circle cx="320" cy="40" r="18"/></g><g opacity=".45"><path transform="translate(150 30) scale(1)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path transform="translate(170 24) scale(0.8)" d="M-6 0q3-4 6 0q3-4 6 0" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></g><path d="M0 150V96c40-16 80-22 120-12s60 8 100-6 90-20 180 0V150z" opacity=".2"/><g opacity=".3"><path d="M0 108q50 -10 100 0" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M10 100q50 -10 100 0" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M260 106q50 -10 100 0" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M280 98q50 -10 100 0" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M290 114q50 -10 100 0" fill="none" stroke="currentColor" stroke-width="2.2"/></g><path d="M0 150V116c60-10 120-12 200-4s140 0 200-10V150z" opacity=".32"/><g opacity=".55"><g transform="translate(352 120) scale(1)"><path d="M-15.0 -8q15.0 -6 30 0l-3 3h-24z"/><path d="M-10.0 -5h20v9h-20z"/><path d="M-12.0 -22q12.0 -6 24 0l-3 3h-18z"/><path d="M-7.0 -19h14v9h-14z"/><path d="M-9.0 -36q9.0 -6 18 0l-3 3h-12z"/><path d="M-4.0 -33h8v9h-8z"/><path d="M0-44v-8" stroke="currentColor" stroke-width="1.6"/></g><g transform="translate(34 128) scale(0.95 0.95)"><path d="M0 0c1-16 4-30 10-40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M10-40c-10-6-22-4-28 3 10-1 18-1 28-3zM10-40c6-10 20-12 27-6-10 1-18 3-27 6zM10-40c-2-11 4-20 12-22-1 8-5 15-12 22zM10-40c-12 1-18 9-18 17 5-7 11-12 18-17zM10-40c10-1 18 5 19 14-5-6-11-11-19-14z"/></g><g transform="translate(62 128) scale(-0.7 0.7)"><path d="M0 0c1-16 4-30 10-40" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/><path d="M10-40c-10-6-22-4-28 3 10-1 18-1 28-3zM10-40c6-10 20-12 27-6-10 1-18 3-27 6zM10-40c-2-11 4-20 12-22-1 8-5 15-12 22zM10-40c-12 1-18 9-18 17 5-7 11-12 18-17zM10-40c10-1 18 5 19 14-5-6-11-11-19-14z"/></g></g><path d="M0 150V132c120-8 280-8 400-2V150z" opacity=".6"/>',
  none:'<g opacity=".5"><circle cx="330" cy="40" r="16"/></g><path d="M0 150V102c60-20 120-18 190-6s140-12 210-2V150z" opacity=".2"/><path d="M0 150V118c80-14 160-12 230-4s110-6 170-4V150z" opacity=".32"/><path d="M-4 30C40 34 74 52 104 86" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".5"/><g opacity=".5"><path d="M30 36c4-12 14-14 20-10-4 8-12 12-20 10zM58 48c-10-6-12-16-6-20 6 6 8 12 6 20zM82 64c4-12 14-14 20-10-4 8-12 12-20 10z"/></g><g opacity=".9"><circle cx="44" cy="44" r="4" fill="#D8433A"/><circle cx="51" cy="47" r="4" fill="#C2362E"/><circle cx="72" cy="58" r="4" fill="#D8433A"/><circle cx="92" cy="76" r="3.6" fill="#C2362E"/></g><g opacity=".5"><g transform="translate(330 110) rotate(30) scale(1)"><ellipse rx="7" ry="10"/><path d="M-0.5-8c-3 5 2 10-1 16" stroke="#000" stroke-opacity=".25" stroke-width="1.6" fill="none"/></g><g transform="translate(356 118) rotate(-20) scale(0.8)"><ellipse rx="7" ry="10"/><path d="M-0.5-8c-3 5 2 10-1 16" stroke="#000" stroke-opacity=".25" stroke-width="1.6" fill="none"/></g><g transform="translate(372 100) rotate(60) scale(0.7)"><ellipse rx="7" ry="10"/><path d="M-0.5-8c-3 5 2 10-1 16" stroke="#000" stroke-opacity=".25" stroke-width="1.6" fill="none"/></g></g><path d="M0 150V132c120-8 280-8 400-2V150z" opacity=".6"/>'};
// The setup cards' pictures: each kind of brewer drawn in two tones (a soft fill of the accent under a firm line),
// the recipe as a card with its pour curve, a coffee bean when there's no bag.
// The setup cards' pictures, solid with a lit side like the brewers: each kind of brewer, the recipe as a card with its
// pour curve, a hand grinder, a coffee bean when there's no bag.
const DS_ART=(()=>{const w=x=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+x+'</svg>',F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
  Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.2)+'"/>',
  X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||2.4)+'" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="'+(o==null?.65:o)+'"/>',
  Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)" fill-opacity="'+(o==null?.6:o)+'"/>',
  S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||3)+'" stroke-linecap="round" stroke-linejoin="round"/>',
  mug=F('M20 44h24v4a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z',.85)+Lt('M20 44h12v12h-4a8 8 0 0 1-8-8z',.18)+S('M44 46h2.5a3.5 3.5 0 0 1 0 7H44');
  return{'Cone dripper':w(F('M12 12h40L38 34H26z')+Lt('M12 12h20v22h-6z')+X('M18 18h28 M24 24h16')+F('M29 34h6v5h-6z',.8)+mug),
  'Flat-bottom dripper':w(F('M12 12h40l-7 22H19z')+Lt('M12 12h20v22H19z')+X('M15 19h34 M17 26h30')+F('M28 34h8v5h-8z',.8)+mug),
  'Valve and hybrid':w(F('M12 10h40L38 30H26z')+Lt('M12 10h20v20h-6z')+X('M18 16h28')+F('M25 30h14v7H25z',.8)+S('M39 33.5h5')+mug),
  'Immersion and pressure':w(F('M22 14h20v32H22z')+Lt('M22 14h10v32H22z')+S('M20 10h24 M32 4v6')+X('M22 24h20')+S('M16 50h32 M24 46l-2 4 M40 46l2 4')),
  'Espresso and stovetop':w(F('M20 30h24l-4 24H24z')+F('M22 10h20l-2 18H24z',.85)+Lt('M22 10h10v44h-8l-4-24h4z',.18)+S('M18 29h28')+S('M42 14l8 4v8l-8 2')+F('M30 5h4v5h-4z',.8)),
  'Boiled':w(F('M16 26c0-6 4-10 10-10h4c6 0 10 4 10 10v18a8 8 0 0 1-8 8h-8a8 8 0 0 1-8-8z')+Lt('M16 26c0-6 4-10 10-10h2v36h-4a8 8 0 0 1-8-8z')+S('M12 16h8')+S('M40 30l14-6',3.6)),
  'Cold':w(F('M18 14h28v38a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z')+Lt('M18 14h14v42H22a4 4 0 0 1-4-4z')+F('M16 9h32v5H16z',.8)+Xf('M24 26l4-2 4 4-4 2z M34 22l4-2 4 4-4 2z M26 40l4-2 4 4-4 2z',.45)),
  'Machine':w(F('M14 10h36v12H14z')+F('M14 22h36v32H14z',.6)+Lt('M14 10h18v44H14z',.16)+F('M22 30h20l-4 18H26z')+X('M20 16h6',2.6,.8)),
  recipe:w(F('M14 8h28l8 8v40H14z')+Lt('M14 8h18v48H14z',.16)+Xf('M42 8v8h8z',.55)+X('M20 46l7-8 6 4 11-14',2.6,.85)+Xf('M20 43.6a2.4 2.4 0 1 0 .01 0z M44 25.6a2.4 2.4 0 1 0 .01 0z',.95)+X('M20 20h14',2.6,.7)),
  grinder:w('<g transform="translate(4.5 0)">'+F('M14 17h14v36a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z',.62)+F('M14 23h14v14H14z')+Lt('M14 17h5v41a5 5 0 0 1-5-5z',.3)+X('M16 44l3-4 M20.5 44l3-4 M25 44l2-2.7',1.8,.55)+F('M13 11h16v6H13z')+X('M16.5 14h.01 M21 14h.01 M25.5 14h.01',2.4,.9)+F('M18 11V7h6v4z')+S('M24 8h11c3 0 5 1.5 6 4l1 3v14a2 2 0 0 1-2 2h-2',3.2)+F('M40 28.5v5.4c-3.6 2.6-8.4 2.4-9.2-1.6S36 26 40 28.5z',.85)+'</g>'),
  bean:w('<ellipse cx="32" cy="32" rx="15" ry="21" transform="rotate(30 32 32)" fill="currentColor"/>'+Lt('M21.5 13.8A15 21 30 0 0 14.4 41L32 32z',.18)+X('M38 14c-8 7-2 15-8 22-4 5-1 10-4 14',3,.7))}})();
// The processes and the variety, solid like the rest: washed a drop of water, natural the sun, honey a drop with its
// dipper, anaerobic a sealed tank, anything else a flask, the variety a coffee leaf.
const PROC_ART=(()=>{const w=x=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+x+'</svg>',F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
  Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.2)+'"/>',
  X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||2.4)+'" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="'+(o==null?.65:o)+'"/>',
  Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)" fill-opacity="'+(o==null?.6:o)+'"/>',
  S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||3)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  return{washed:w(F('M32 8c10 13 16 22 16 30a16 16 0 0 1-32 0c0-8 6-17 16-30z')+Lt('M32 8c-10 13-16 22-16 30a16 16 0 0 0 16 16z',.16)+X('M24 40a8 8 0 0 0 8 8',3,.8)),
  natural:w(F('M32 21a11 11 0 1 0 .01 0z')+Lt('M32 21a11 11 0 0 0 0 22z',.2)+S('M32 8v6M32 50v6M8 32h6M50 32h6M15 15l4 4M45 45l4 4M49 15l-4 4M19 45l-4 4',3.2)),
  honey:w(F('M32 12c9 12 14 20 14 27a14 14 0 0 1-28 0c0-7 5-15 14-27z')+Lt('M32 12c-9 12-14 20-14 27a14 14 0 0 0 14 14z',.16)+S('M14 12h12 M20 6v6')+X('M26 40h12 M28 46h8',2.4,.7)),
  anaerobic:w(F('M20 18h24v34a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z')+Lt('M20 18h12v38h-8a4 4 0 0 1-4-4z')+S('M16 18h32')+F('M26 10h12v8H26z',.8)+Xf('M32 30a4 4 0 1 0 .01 0z M36.5 41.5a2.5 2.5 0 1 0 .01 0z',.6)),
  other:w(F('M28 8h8v16l12 26a4 4 0 0 1-4 6H20a4 4 0 0 1-4-6l12-26z',.55)+F('M20 42h24l4 8a4 4 0 0 1-4 6H20a4 4 0 0 1-4-6z')+Lt('M28 8h4v48H20a4 4 0 0 1-4-6l12-26z',.18)+S('M26 8h12')),
  leaf:w(F('M14 50C12 28 26 12 52 12c0 26-16 40-38 38z')+Lt('M14 50C12 28 26 12 52 12z',.16)+X('M14 50l26-26 M28 36h10 M34 30v-8',2.4,.7))}})();
// Each list tile's picked option as plain text (it wraps; a list's own box would cut a long name), with its picture:
// the process by its method (washed a drop of water, natural the sun, honey a drop of honey, anaerobic a sealed
// tank, experimental a flask), the variety a coffee leaf, the brewer and recipe their drawings.
function procArt(k){const n=String((PROCESSES[k]||{}).name||k).toLowerCase();return /anaerob|carbonic|thermal|ferment|co-?ferm|yeast|lactic/.test(n)?PROC_ART.anaerobic:/honey/.test(n)?PROC_ART.honey:/natural|dry/.test(n)?PROC_ART.natural:/wash|wet|pulp/.test(n)?PROC_ART.washed:PROC_ART.other}
function tileVals(){document.querySelectorAll('#dial .ftile:not(.freg):not(.fage)').forEach(t=>{const sel=t.querySelector('select'),v=t.querySelector('.ft-val');if(!sel||!v)return;
  const o=sel.options[sel.selectedIndex],x=o?o.textContent.trim():'';if(v.textContent!==x)v.textContent=x;
  const ic=t.querySelector('.ft-ic');if(!ic)return;const id=sel.id,B=BREWERS[S.brewer]||{},h=id==='i-process'?procArt(S.process):id==='i-variety'?PROC_ART.leaf:id==='i-brewer'?brewArt(S.brewer):id==='i-rec'?DS_ART.recipe:'';
  if(ic._h!==h){ic.innerHTML=h;ic._h=h}})}
document.addEventListener('change',e=>{if(e.target.closest&&e.target.closest('#dial .ftile'))tileVals()});
// Each brewer drawn as itself, solid with a lit side like the gear (no outlines): the V60's spiral-ribbed cone, the
// Origami's pleats, the Chemex's hourglass and wooden collar, the Kalita's waved walls, the Switch on its valve base,
// the AeroPress's plunger… Details are cut out in the colour behind (--icx). A brewer without one uses its kind's.
const BREW_ART=(()=>{const w=x=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+x+'</svg>',
  F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.2)+'"/>',
  X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||2.2)+'" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="'+(o==null?.6:o)+'"/>',
  Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)" fill-opacity="'+(o==null?.5:o)+'"/>',
  S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||3)+'" stroke-linecap="round" stroke-linejoin="round"/>',
  // One piece: the brewer's neck runs down into a base ring (y 40 to 44) that sits right on the cup's rim, so the
  // brewer and the cup read as one object, not two drawings stacked with a gap.
  cupOnly=F('M18 44h28v5a9 9 0 0 1-9 9H27a9 9 0 0 1-9-9z',.85)+Lt('M18 44h14v14h-5a9 9 0 0 1-9-9z',.18)+S('M46 47h2.5a3.5 3.5 0 0 1 0 7H46'),
  ring=F('M16 40h32a2 2 0 0 1 0 4H16a2 2 0 0 1 0-4z',.95),
  mug=ring+cupOnly,
  neck=(x,y,wd)=>y<40?F('M'+x+' '+y+'h'+wd+'V40h-'+wd+'z',.9):'',
  cone=F('M12 10h40L35 36h-6z')+Lt('M12 10h20v26h-3z');
  const v60=w(cone+X('M20 14l9 18 M28 13l5 17 M38 13l-2 14')+S('M52 13h4a3 3 0 0 1 0 6h-5')+neck(29,36,6)+mug),
    wedge=w(F('M12 10h40l-8 26H20z')+Lt('M12 10h20v26H20z')+X('M24 18h16')+neck(28,36,8)+mug),
    sw=w(F('M12 8h40L35 30h-6z')+Lt('M12 8h20v22h-3z')+X('M20 12l8 14 M36 12l-4 14')+F('M29 30h6v4h-6z',.9)+F('M22 34h20a3 3 0 0 1 3 3v9a8 8 0 0 1-8 8H27a8 8 0 0 1-8-8v-9a3 3 0 0 1 3-3z',.85)+Lt('M22 34h10v20h-5a8 8 0 0 1-8-8v-9a3 3 0 0 1 3-3z',.18)+S('M45 39h7',3.4));
  const fine='M16 12l13 22 M21 12l9.5 22 M26.5 12l5 22 M32 12v22 M37.5 12l-5 22 M43 12l-9.5 22 M48 12l-13 22',hdl=S('M52 13h4a3 3 0 0 1 0 6h-5');
  return{v60,sw,swi:sw,
  // NEO: the V60 cone with dozens of fine ribs and a wide silicone foot.
  neo:w(cone+X(fine,1.3,.55)+hdl+F('M24 36h16v4H24z',.8)+mug),
  // MUGEN: one continuous spiral ridge, drawn as rings down the cone.
  mugen:w(cone+X('M17 15q15 5 30 0 M21 21q11 4 22 0 M25 27q7 3 14 0',2.2,.7)+hdl+neck(29,36,6)+mug),
  // NEO Switch: the fine-ribbed cone on the round valve base.
  swneo:w(F('M12 8h40L35 30h-6z')+Lt('M12 8h20v22h-3z')+X('M17 10l12 18 M22 10l8.5 18 M27 10l4.5 18 M32 10v18 M37 10l-4.5 18 M42 10l-8.5 18 M47 10l-12 18',1.3,.55)+F('M29 30h6v4h-6z',.9)+F('M22 34h20a3 3 0 0 1 3 3v9a8 8 0 0 1-8 8H27a8 8 0 0 1-8-8v-9a3 3 0 0 1 3-3z',.85)+Lt('M22 34h10v20h-5a8 8 0 0 1-8-8v-9a3 3 0 0 1 3-3z',.18)+S('M45 39h7',3.4)),

  origami:w(F('M10 9l4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4 4 4 4-4L36 36h-8z')+Lt('M10 9l4 4 4-4 4 4 4-4 4 4 4-4V36h-4z')+X('M19 12l10 22 M27 12l3 22 M37 12l-3 22 M45 12l-10 22')+neck(29,36,6)+mug),
  // Kono: ribs only on the lower part of the cone, under a smooth upper wall.
  kono:w(cone+X('M14 13h36',2.4,.5)+X('M23 23l6 10 M28.5 23l2.5 10 M35.5 23l-2.5 10 M41 23l-6 10',2,.65)+neck(29,36,6)+mug),
  cafec:w(F('M12 10q3.3-4.5 6.7 0q3.3-4.5 6.6 0q3.3-4.5 6.7 0q3.3-4.5 6.7 0q3.3-4.5 6.6 0q3.3-4.5 6.7 0L35 36h-6z')+Lt('M12 10q3.3-4.5 6.7 0q3.3-4.5 6.6 0q3.3-4.5 6.7 0V36h-3z')+X('M18 13c3 6 3 10 0 14 M46 13c-3 6-3 10 0 14 M25 12c3 8 3 14 2 20 M39 12c-3 8-3 14-2 20')+neck(29,36,6)+mug),
  deep27:w(F('M16 6h32L35 38h-6z')+Lt('M16 6h16v32h-3z')+X('M22 14h20 M25 22h14')+neck(29,38,6)+mug),
  // Melitta: the wedge with a handle, straight ribs and a single small hole.
  melitta:w(F('M12 10h40l-8 26H20z')+Lt('M12 10h20v26H20z')+X('M21 14l3 17 M32 14v17 M43 14l-3 17',2,.6)+S('M50 13h5a3 3 0 0 1 0 6h-6')+neck(30,36,4)+mug),
  // Bee House: a rounder ceramic wedge, two holes, and a base with a window to see the cup.
  beehouse:w(F('M12 10h40c0 10-4 19-9 26H21c-5-7-9-16-9-26z')+Lt('M12 10h20v26H21c-5-7-9-16-9-26z')+X('M20 16h24',2,.5)+Xf('M26 30.5a2.2 2.2 0 1 0 .01 0z M38 30.5a2.2 2.2 0 1 0 .01 0z',.9)+S('M51 13h4a3 3 0 0 1 0 6h-6')+F('M21 36h6v4h-6z M37 36h6v4h-6z',.9)+mug),

  chemex:w(F('M18 6h28L36 28l12 26H16l12-26z')+Lt('M18 6h14v48H16l12-26z')+Xf('M26 23h12l-1.5 9h-9z',.45)+X('M30 32l-4 6 M34 32l4 6',2,.7)+Xf('M32 27.5a2.2 2.2 0 1 0 .01 0z',.9)),
  kalita:w(F('M10 12h44l-8 22H18z')+Lt('M10 12h22v22H18z')+X('M15 14c2 4 2 8 3.5 12 M22.5 14c2 4 2 8 3 12 M32 14v14 M41.5 14c-2 4-2 8-3 12 M49 14c-2 4-2 8-3.5 12')+neck(24,34,16)+mug),
  orea:w(F('M6 16h52l-10 16H16z')+Lt('M6 16h26v16H16z')+X('M14 20l6 9 M24 20l3 9 M40 20l-3 9 M50 20l-6 9')+F('M24 32h16v8H24z',.9)+mug),
  april:w(F('M8 16h48l-8 18H16z')+Lt('M8 16h24v18H16z')+X('M14 22h36')+neck(24,34,16)+mug),
  pulsar:w(F('M18 12h28v26H18z')+Lt('M18 12h14v26H18z')+F('M15 10h34v4H15z',.85)+F('M24 5h16v5H24z',.7)+X('M22 20h20 M22 28h20')+neck(29,38,6)+mug),
  // Stagg XF: a tall, double-walled flat-bottom column; Binocular: two narrow cones over one server.
  staggxf:w(F('M16 6h32l-3 30H19z')+Lt('M16 6h16v30H19z')+X('M21 10l2.4 22 M43 10l-2.4 22',2,.5)+X('M27 18h10',2.2,.6)+neck(24,36,16)+mug),
  binocular:w(F('M6 8h22L22 31h-4z')+F('M36 8h22L46 31h-4z')+Lt('M6 8h11v23h-1z')+Lt('M36 8h11v23h-5z')+X('M12 12l6 14 M42 12l4 14',2,.55)+F('M10 31h44v4H10z',.8)+F('M17 35h30l-3.5 19a3 3 0 0 1-3 2.5H23.5a3 3 0 0 1-3-2.5z',.85)+Lt('M17 35h15v21.5h-8.5a3 3 0 0 1-3-2.5z',.18)),
  tricolate:w(F('M20 6h24l-2 34H22z')+Lt('M20 6h12v34H22z')+X('M24 16h16 M26 26h12')+neck(30,40,4)+mug),
  clever:w(F('M12 8h40l-6 26H18z')+Lt('M12 8h20v26H18z')+X('M20 16h24 M22 24h20')+F('M24 34h16v6H24z',.9)+mug),
  aeropress:w(F('M22 4h20v8H22z',.7)+F('M20 12h24v28H20z')+Lt('M20 12h12v28H20z')+X('M24 20h16 M24 26h16 M24 32h16')+mug),
  frenchpress:w(F('M16 14h28v40a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2z')+Lt('M16 14h14v42H18a2 2 0 0 1-2-2z')+S('M14 14h32')+S('M30 4v10 M26 4h8')+S('M44 22h6v20h-6',3.4)+X('M16 30h28',2.2,.5)),
  siphon:w(F('M20 6h24v20a12 12 0 0 1-24 0z')+Lt('M20 6h12v32a12 12 0 0 1-12-12z')+F('M32 32a10 10 0 1 1-.01 0z',.85)+S('M14 58h36 M20 58l4-8 M44 58l-4-8',2.8)),
  espresso:w(F('M10 8h44v14H10z')+F('M10 22h44v30H10z',.6)+Lt('M10 8h22v44H10z',.16)+S('M20 30h24 M32 30v6')+F('M25 41h14v6a3 3 0 0 1-3 3h-8a3 3 0 0 1-3-3z')+X('M16 15h6',2.6,.8)),
  moka:w(F('M20 30h24l-4 24H24z')+F('M22 8h20l-2 20H24z',.85)+Lt('M22 8h10v46h-8l-4-24h4z',.18)+S('M18 29h28')+S('M42 12l8 4v8l-8 2',3.2)+F('M29 3h6v5h-6z',.8)),
  phin:w(F('M24 16h16v6H24z',.7)+F('M30 11h4v5h-4z',.7)+F('M18 22h28v10H18z')+Lt('M18 22h14v10H18z')+F('M13 32h38a2 2 0 0 1 0 4H13a2 2 0 0 1 0-4z',.95)+F('M22 36h20l-2 20H24z',.85)+Lt('M22 36h10v20h-8z',.18)),
  cezve:w(F('M18 24h22l-2 28a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z')+Lt('M18 24h11v32h-5a4 4 0 0 1-4-4z')+S('M16 24h26')+S('M40 28l18-8',3.6)),
  dallah:w(F('M22 22h18l4 30H18z')+Lt('M22 22h9v30H18z')+F('M26 22c0-8 10-8 10 0z',.8)+S('M31 14v-5')+S('M40 30c8-2 12-10 16-16')+S('M20 30c-6 2-8 10-4 14')+S('M16 52h32')),
  cold:w(F('M18 10h28v44a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z')+Lt('M18 10h14v48H22a4 4 0 0 1-4-4z')+F('M16 5h32v5H16z',.8)+Xf('M24 22l4-2 4 4-4 2z M33 30l4-2 4 4-4 2z M26 40l4-2 4 4-4 2z',.45)),
  batch:w(F('M12 8h40v12H12z')+F('M12 20h40v34H12z',.6)+Lt('M12 8h20v46H12z',.16)+F('M20 28h24l-4 16H24z')+X('M18 14h8',2.6,.8))}})();
const brewArt=k=>BREW_ART[k]||DS_ART[(BREWERS[k]||{}).type]||DS_ART['Cone dripper'];
const RG_GLOBE='<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8a24 24 0 1 0 .01 0z" fill="currentColor"/><path d="M32 8a24 24 0 0 0 0 48z" style="fill:var(--icl,#fff)" fill-opacity=".18"/><path d="M8 32h48 M32 8c-8 7-10 17-10 24s2 17 10 24 M32 8c8 7 10 17 10 24s-2 17-10 24 M12 20h40 M12 44h40" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="2.2" stroke-opacity=".6" stroke-linecap="round"/></svg>';
function regionTile(){const k=S.region,o=k?oInfo(k):null,reg=o&&RG_ART[o.reg]?o.reg:'none',v=$('rg-val'),a=$('rg-art');if(!v||!a)return;
  // As the coffee page's Origin tile: the flag on a disc (a solid globe when you're not sure), the name, and the
  // region's scene at the right over its ground rolling across the tile, fading in from the left; no strip at the foot.
  const h=esc(o?o.name:'Not sure'),fh=o&&o.flag?esc(o.flag):RG_GLOBE,fl=$('rg-flag');if(v._h!==h){v.innerHTML=h;v._h=h}
  if(fl&&fl._h!==fh){fl.innerHTML=fh;fl._h=fh;v.closest('.freg').classList.add('has-flag');fl.classList.toggle('globe',fh===RG_GLOBE)}
  if(a.dataset.r!==reg){a.dataset.r=reg;a.innerHTML=reg==='none'?'':'<span class="rg-ground"><svg viewBox="0 0 400 60" preserveAspectRatio="none"><path d="M0 60V40c70-12 140-6 210-14s130-8 190-2v36z" fill="currentColor" opacity=".35"/><path d="M0 60V50c90-8 170-4 250-10s110-4 150 0v20z" fill="currentColor" opacity=".55"/></svg></span><span class="rg-scene"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+RG_ART[reg]+'</svg></span>'}
  const col=o&&typeof REG!=='undefined'&&REG[o.reg]?REG[o.reg].color:'';a.closest('.freg').style.setProperty('--rc',col||'var(--accent)')}
function renderKnobs(){const el=$('dknobs');if(!el)return;const B=BREWERS[S.brewer],G=GRINDERS[S.grinder],bl=B.bloom.label,showB=!$('i-bloom').closest('.field').hidden,showS=!$('i-steep').closest('.field').hidden;
  const ks=[['grind','i-grind','Grind',G.name,String(dial(S.grinder,S.setting)),'finer','coarser'],['temp','i-temp','Water','°C',S.temp+'°','cooler','hotter'],['ratio','i-ratio','Ratio','coffee : water','1:'+rr1(S.ratio),'stronger','lighter'],
    showS&&!showB?['bloom','i-steep','Steep','minutes',$('v-steep').textContent,'shorter','longer']:['bloom','i-bloom',bl,'seconds',S.bloom+'s','shorter','longer']];
  if(!el.firstChild)el.innerHTML=ks.map(([k])=>'<div class="knob" data-k="'+k+'"><svg viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="22" class="kt"/><circle cx="27" cy="27" r="22" class="ka" pathLength="100" transform="rotate(-90 27 27)"/></svg>'+
    '<small></small><b></b><div class="kpm"><button type="button" data-kstep="-1"><span aria-hidden="true">−</span></button><button type="button" data-kstep="1"><span aria-hidden="true">+</span></button></div></div>').join('');
  ks.forEach(([k,id,n,u,v,lo,hi])=>{const box=el.querySelector('[data-k="'+k+'"]'),inp=$(id),f=clamp((+inp.value-+inp.min)/Math.max(1e-9,+inp.max-+inp.min),0,1);
    box.querySelector('.ka').style.strokeDasharray=Math.max(3,Math.round(f*100))+' 100';const sm=n;if(box.querySelector('small').textContent!==sm)box.querySelector('small').textContent=sm;if(box.querySelector('b').textContent!==v)box.querySelector('b').textContent=v;
    const [m,p]=box.querySelectorAll('[data-kstep]');m.dataset.inp=p.dataset.inp=id;m.setAttribute('aria-label',n+': '+lo);p.setAttribute('aria-label',n+': '+hi);m.disabled=+inp.value<=+inp.min;p.disabled=+inp.value>=+inp.max});
  // The same four, around the cup.
  const o=ks.map(x=>x[4]);$('dc-g').textContent=o[0];$('dc-gl').textContent=shortName(G.name);$('dc-t').textContent=o[1];$('dc-r').textContent=o[2];$('dc-b').textContent=o[3];$('dc-bl').textContent=ks[3][2].toLowerCase()}
let PLAN=null;
// Which sweet-spot option works for you: when you apply one and then log the brew (within half a day), its rating
// counts for that kind of change. The one with the better average comes first next time, once both have been tried.
const planLearn=()=>{const v=load('bb-planlearn',{});return v&&typeof v==='object'&&!Array.isArray(v)?v:{}};
function planWins(){const m=planLearn(),a=x=>Array.isArray(m[x])&&m[x][0]>0?m[x][1]/m[x][0]:null,g=a('grind'),w=a('water');if(g==null||w==null||Math.abs(g-w)<0.25)return '';return w>g?'water':'grind'}
function planRated(stars){const p=load('bb-planpend',null);if(!p||!p.k||!stars||Date.now()-p.t>12*3600e3)return;const m=planLearn(),c=Array.isArray(m[p.k])?m[p.k]:[0,0];m[p.k]=[c[0]+1,c[1]+stars];save('bb-planlearn',m);localStorage.removeItem('bb-planpend')}
function render(){schedulePreCard();
  const G=GRINDERS[S.grinder],B=BREWERS[S.brewer];
  grinderSeg('g-grinder',(S.brewer),()=>S.grinder,v=>{if(v!==S.grinder){const was=isTuned();S.setting=swapGrinder(v);S.grinder=v;
    // Same grind on another grinder is not a change of yours, so a tuned brew stays tuned.
    if(was)S.tuned=Object.assign({},S.tuned,{grinder:S.grinder,setting:S.setting})}render()});
  seg('g-agit',[['low','Gentle'],['med','Normal'],['high','Vigorous']],()=>S.agit,v=>{S.agit=v;render()});
  seg('g-roast',[['light','Light'],['medium','Medium'],['dark','Dark']],()=>S.roast,v=>{S.roast=v;retuneIfAuto()});
  const gi=$('i-grind');gi.min=G.min;gi.max=G.max;gi.step=1;gi.value=S.setting;
  $('v-grind').textContent=dial(S.grinder,S.setting);drawDial('dialsvg',S.grinder,S.setting);
  const r=compute(S);
  const ti=$('i-temp');ti.min=B.temp.min;ti.max=B.temp.max;ti.value=S.temp;$('v-temp').textContent=S.temp+'°C';
  const ri=$('i-ratio');ri.min=Math.min(B.ratio.min,S.ratio);ri.max=Math.max(B.ratio.max,S.ratio);ri.step=B.ratio.step;ri.value=S.ratio;$('v-ratio').textContent='1:'+rr1(S.ratio);
  {const r=dialRec();$('i-bloom').closest('.field').hidden=!!(r&&B.bloom.label==='Bloom'&&recBloom(r)==null)}{// The steep slider: for a recipe with a steep, from half its own to twice it (fifteen-second steps for long ones).
    const r=dialRec(),at=r&&steepAt(planSteps(r,S.dose,dialWater(),S.goal).steps),f=$('i-steep').closest('.field');f.hidden=!at;
    if(at){const own=at.end-at.start,st=own>=180?15:5,si=$('i-steep'),v=steepFor(r)||own,mm=x=>Math.floor(x/60)+':'+String(x%60).padStart(2,'0');
      si.min=Math.max(10,Math.ceil((at.cue-at.start+5)/st)*st,Math.round(own*.5/st)*st);si.max=Math.max(+si.min+st,Math.round(own*2/st)*st);si.step=st;si.value=v;$('v-steep').textContent=mm(Math.round(v))}}
  const bi=$('i-bloom');bi.min=B.bloom.min;bi.max=B.bloom.max;bi.step=B.bloom.max<=20?1:5;bi.value=S.bloom;$('v-bloom').textContent=S.bloom+'s';
  document.querySelector('label[for="i-bloom"]').firstChild.textContent=B.bloom.label+' ';
  renderDialRecipe();renderDBean();
  $('i-brewer').value=S.brewer;$('i-process').value=S.process;$('i-variety').value=S.variety.split(':')[0];$('i-region').value=S.region;regionTile();tileVals();$('i-age').value=S.age;$('v-age').textContent=S.age+' days';
  const [vt,vs]=verdict(r.D);$('o-verdict').textContent=vt;$('mr-v').textContent=vt;$('mr-g').textContent=gLabel(S.grinder,S.setting)+', '+S.temp+'°C, 1:'+rr1(S.ratio);$('mr-m').style.left=((clamp(r.D,-2.5,2.5)+2.5)/5*100)+'%';$('o-summary').textContent=vs+' '+strength(S)+'.';
  $('o-marker').style.left=((clamp(r.D,-2.5,2.5)+2.5)/5*100)+'%';heroCup(r);renderKnobs();
  // In the cup: a row for each measure, its icon on a round tile in its own colour, the name, the value and a slim
  // track filled to it (the same rows as a scanned coffee's profile).
  {const CI={sweet:['#D27A3A','M12 3.5c3.2 4 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 2.3-6 5.5-10z'],acid:['#D4A72C','M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z'],body:['#9A6240','M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z'],clar:['#2E9C9A','M12 3l7 9-7 9-7-9z M12 8l3.4 4-3.4 4-3.4-4z'],bitt:['#9C4A36','M7 4h10l-1.2 8.5a3.8 3.8 0 0 1-7.6 0z M12 16v4 M8.5 20h7']};
    const h=[['Sweetness','Sweet',r.sweet,'sweet'],['Acidity','Acid',r.acid,'acid'],['Body','Body',r.body,'body'],['Clarity','Clear',r.clarity,'clar'],['Bitterness','Bitter',r.bitter,'bitt']]
    .map(([n,sn,v,c])=>'<div class="ccol cupr t-'+c+'" role="img" aria-label="'+n+' '+v.toFixed(1)+' of 10" style="--v:'+clamp(v/10,0,1).toFixed(3)+';--tc:'+CI[c][0]+'"><span class="cr-ic" aria-hidden="true">'+(SXI[c]||'<svg viewBox="0 0 24 24"><path d="'+CI[c][1]+'"/></svg>')+'</span><small>'+n+'</small><b>'+v.toFixed(1)+'</b><span class="cc-t"><i aria-hidden="true"></i></span></div>').join('');
    if($('o-bars')._h!==h){$('o-bars').innerHTML=h;$('o-bars')._h=h}}
  drawCup(r);
  const P=PROCESSES[S.process];
  paintCup(r);
  const tips=[];PLAN=null;
  {const bx=baseX(S.grinder,S.brewer),off=bx==null?0:stepsBetween(S.grinder,bx,S.setting);
    if(Math.abs(off)>2.5)tips.push('<b>'+esc(gLabel(S.grinder,S.setting))+' is much '+(off>0?'finer':'coarser')+' than '+art(brewName(B.name))+' '+esc(brewName(B.name))+' usually needs.</b> Most brews start around '+esc(dial(S.grinder,Math.round(bx)))+'. <button type="button" class="linkbtn" data-reset-grind>Reset to '+esc(dial(S.grinder,Math.round(bx)))+'</button>')}
  if(Math.abs(r.D)>0.45){const bx0=baseX(S.grinder,S.brewer);let t=roundG(S.grinder,shift(S.grinder,S.setting,r.D/KG*160));
    // Stay inside the brewer's usual window (about 1.5 recipe steps either side of its baseline); the water temperature does the rest.
    if(bx0!=null){const lo=roundG(S.grinder,shift(S.grinder,bx0,-240)),hi=roundG(S.grinder,shift(S.grinder,bx0,240));t=r.D>0?Math.min(t,Math.max(hi,S.setting)):Math.max(t,Math.min(lo,S.setting))}const diff=Math.abs(t-S.setting);// Water alone is offered only when a few degrees will do it; past that the grind is the right lever.
    // Water is a small lever: a few degrees at most, and never past 96 °C going up (hotter than that mostly adds
    // bitterness, which the model itself scores). When a few degrees can't get there alone, pair them with a smaller grind change.
    const tHi=Math.min(B.temp.max,96,S.temp+3),tLo=Math.max(B.temp.min,S.temp-3);
    const ta=r.D<0?(S.temp<tHi?clamp(Math.round(S.temp-r.D/KT),S.temp,tHi):S.temp):(S.temp>tLo?clamp(Math.round(S.temp-r.D/KT),tLo,S.temp):S.temp);
    const rest=r.D+(ta-S.temp)*KT,waterOnly=ta!==S.temp&&Math.abs(rest)<=0.2;
    let t2=S.setting;if(ta!==S.temp&&!waterOnly){t2=roundG(S.grinder,shift(S.grinder,S.setting,rest/KG*160));if(bx0!=null){const lo=roundG(S.grinder,shift(S.grinder,bx0,-240)),hi=roundG(S.grinder,shift(S.grinder,bx0,240));t2=rest>0?Math.min(t2,Math.max(hi,S.setting)):Math.max(t2,Math.min(lo,S.setting))}}
    const units=n=>(G.fmt==='rot'||G.unit==='clicks'?'click':'step')+(n===1?'':'s'),way=r.D>0?'coarser':'finer',d2=Math.abs(t2-S.setting);
    // Each option is checked against the model, so what's offered really lands in the sweet spot.
    const lands=(set,temp)=>Math.abs(compute(Object.assign({},S,{setting:set,temp})).D)<=0.45;
    const gOk=diff&&lands(t,S.temp),cOk=ta!==S.temp&&lands(waterOnly?S.setting:t2,ta);
    // The way to the sweet spot as options you can tap: each shows the settings it changes and how far, and applies them.
    // Every option has the same two rows, grind and water, so they line up: the setting, then how far it moves (or "same").
    const gOpt=(set,temp)=>({set,temp,rows:[['Grind',dial(S.grinder,set),set!==S.setting?Math.abs(set-S.setting)+' '+units(Math.abs(set-S.setting))+' '+way:'same'],
      ['Water',temp+'°C',temp!==S.temp?(temp>S.temp?'+':'−')+Math.abs(temp-S.temp)+'°C':'same']]});
    const cOpt=()=>Object.assign(gOpt(waterOnly?S.setting:t2,ta),{k:'water'});
    if(gOk){PLAN={title:'Reach the sweet spot',opts:[Object.assign(gOpt(t,S.temp),{k:'grind'})].concat(cOk&&(waterOnly||d2<diff)?[cOpt()]:[])};
      // What worked for you before comes first: the kind of change (grind or water) your brews after it rated higher.
      const w=planWins();if(PLAN.opts.length>1&&w==='water'){PLAN.opts.reverse()}if(PLAN.opts.length>1&&w)PLAN.opts[0].best=1}
    else if(cOk)PLAN={title:'Reach the sweet spot',opts:[cOpt()]};
    else if(diff){PLAN={title:'Get closer to the sweet spot',opts:[gOpt(t,ta)]};tips.push('This coffee may suit '+(r.D<0?'a hotter, longer':'a cooler, shorter')+' recipe better.')}
    else tips.push('The '+esc(G.name)+' is at the '+(r.D>0?'coarse':'fine')+' end of its range here'+(ta!==S.temp?', so move the water to <b>'+ta+'°C</b> instead.':'. Try another grinder or brewer.'))}
  if(r.clarity<4&&r.body>6.5&&B.ratio.ref>10)tips.push('Body is crowding out detail. The ZP6 Special, V60 or Chemex will separate the flavours more.');
  if(r.body<3.5&&r.D>-0.45&&B.ratio.ref>10)tips.push('Balanced but light. The K-Ultra, an immersion brewer or a tighter ratio will add weight.');
  if(P.funk>=1.2&&S.temp>92)tips.push(P.name+' coffees get harsh with hot water. Try 88 to 91°C.');
  if(vParams(S.variety).clarity>=0.8&&S.agit==='high')tips.push('Vigorous agitation flattens delicate aromatics. Go gentle.');
  if(S.roast==='dark'&&S.temp>92)tips.push('Dark roasts extract fast. 88 to 90°C keeps bitterness down.');
  if(P.cat==='decaf')tips.push('Decaf extracts faster than regular coffee. Start a few clicks coarser.');
  if(!tips.length&&!PLAN)tips.push('Nothing to change on paper. Brew it, then adjust by taste.');
  // The ways to the sweet spot as tiles side by side, the first in espresso: tap one to dial it in.
  $('o-tips').innerHTML=(PLAN?'<div class="oplan"><h3 class="o-k">'+PLAN.title+'</h3><div class="oplan-row">'+
      PLAN.opts.map((o,k)=>'<button type="button" class="oplan-o'+(k?'':' first')+'" data-plan="'+k+'" aria-label="Use '+esc(o.rows.map(c=>c[0]+' '+c[1]).join(', '))+' on your '+esc(G.full||G.name)+'">'+
        (o.best?'<span class="oplan-best">Best for you</span>':'')+o.rows.map(c=>'<span class="oplan-m"><small>'+c[0]+'</small><b>'+esc(c[1])+'</b><em'+(c[2]==='same'?' class="same">Same':'>'+esc(c[2]))+'</em></span>').join('')+'<span class="oplan-go" aria-hidden="true">Dial it in<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></button>').join('')+'</div></div>':'')+
    (tips.length?'<div class="onotes">'+tips.map(t=>'<div class="onote"><i aria-hidden="true">'+lIc('info')+'</i><span>'+t+'</span></div>').join('')+'</div>':'');
  $('o-tips').onclick=e=>{const pl=e.target.closest('[data-plan]');if(pl&&PLAN){const o=PLAN.opts[+pl.dataset.plan];S.setting=o.set;S.temp=o.temp;if(o.k)save('bb-planpend',{k:o.k,t:Date.now()});render();toast('Set to '+[gLabel(S.grinder,S.setting),S.temp+'°C'].join(', '));return}
    if(e.target.closest('[data-reset-grind]')){S.setting=roundG(S.grinder,baseX(S.grinder,S.brewer));render();toast('Grind reset to '+dial(S.grinder,S.setting))}};
  // The recipe is kept by its key too: its place in the list moves when recipes are added or folded together.
  S.reck=S.rec!=null&&RECIPES[S.rec]?rkey(RECIPES[S.rec]):null;save('bb-state',S);
  try{dialSteps()}catch(e){}
}
function renderCal(){
  $('caltbody').innerHTML=MODEL.filter(LISTED).map(k=>{const b=BREWERS[k];const cell=g=>!canGrind(g,k)?'<td class="hint">n/a</td>':'<td><input type="number" step="1" data-g="'+g+'" data-b="'+k+'" value="'+base(g,k)+'" aria-label="'+GRINDERS[g].name+' clicks, '+esc(b.name)+'"> <span class="hint">'+dial(g,base(g,k))+'</span></td>';return'<tr><td>'+esc(b.name)+'</td>'+MYG.map(cell).join('')+'</tr>'}).join('');
  $('calhead').innerHTML='<th>Brewer</th>'+MYG.map(g=>'<th>'+esc(gname(g))+'</th>').join('');
}
function initDial(){
  // A fresh start puts the grind back on this brewer's usual setting for your grinder.
  if(S.fresh){const bx=baseX(S.grinder,S.brewer);if(bx!=null)S.setting=roundG(S.grinder,bx);const B=BREWERS[S.brewer];if(B){S.temp=B.temp.def;S.ratio=B.ratio.ref;S.bloom=B.bloom.def}delete S.fresh}
  $('i-brewer').innerHTML=brewerOptions(MODEL);
  for(const id of['i-process','s-process'])$(id).innerHTML=processOptions();
  $('i-variety').innerHTML=varietyOptions();
  // A scan that names no variety reads as plain Arabica: the picker shows it as Not sure rather than blank.
  $('s-variety').innerHTML='<option value="arabica">Not sure</option>'+varietyOptions();
  $('i-region').innerHTML=regionOptions();
  $('i-grind').oninput=e=>{S.setting=+e.target.value;soon(render)};
  $('i-temp').oninput=e=>{S.temp=+e.target.value;soon(render)};
  $('i-ratio').oninput=e=>{S.ratio=+e.target.value;if(S.wfix)S.dose=Math.round(clamp(S.wfix/S.ratio,3,120)*10)/10;soon(render)};
  $('i-bloom').oninput=e=>{S.bloom=+e.target.value;soon(render)};
  $('i-steep').oninput=e=>{S.steep=+e.target.value;S.steepRec=S.rec;soon(render)};
  $('i-brewer').onchange=e=>{const nb=e.target.value;let g=S.grinder;if(!canGrind(g,nb)){g=capable(nb);toast(gname(S.grinder)+' can\u2019t grind for this brewer, switched to '+gname(g))}
    S.setting=canGrind(S.grinder,S.brewer)&&canGrind(g,nb)?convertSetting(S,g,nb):base(g,nb);S.grinder=g;S.brewer=nb;S.rec=null;S.tuned=null;
    if(S.bean&&S.bean.id)memApplyBrewer(S.bean.id,nb);
    else{const y=brewerStart(nb);if(y&&GRINDERS[y.g]&&MYG.includes(y.g)&&canGrind(y.g,nb)){S.grinder=y.g;S.setting=roundG(y.g,y.set);const T=BREWERS[nb].temp;if(y.temp)S.temp=clamp(y.temp,T.min,T.max);if(y.ra&&y.ra>=8&&y.ra<=20)S.ratio=+(+y.ra).toFixed(1);toast('From your best '+famName(nb)+' cup: '+gLabel(S.grinder,S.setting)+(y.temp?' · '+S.temp+'°C':''))}}
    const B=BREWERS[nb];if(S.ratio<B.ratio.min||S.ratio>B.ratio.max)S.ratio=B.ratio.def;if(S.bloom<B.bloom.min||S.bloom>B.bloom.max)S.bloom=B.bloom.def;fitRanges();render()};
  $('i-rec').onchange=e=>{const v=e.target.value;if(v===''){S.rec=null;S.tuned=null;render();return}const r=RECIPES[+v];S.rec=+v;S.dose=r.dose;S.wfix=null;tune('Tuned '+r.name+' for your coffee')};
  // Coffee and water: set either and the other follows the ratio. The amount you set last stays put when the ratio
  // changes (water you chose keeps its grams and the coffee follows; otherwise the coffee stays and the water follows),
  // also when re-tuning for a recipe or target moves the ratio.
  const fitWater=()=>{if(!S.wfix)return;const d=Math.round(clamp(S.wfix/S.ratio,3,120)*10)/10;if(d!==S.dose){S.dose=d;render()}};
  const setDose=v=>{v=Math.round(clamp(v,3,120)*2)/2;S.wfix=null;if(v===S.dose){$('i-dose').value=v;return}S.dose=v;retuneIfAuto()};
  const setWater=v=>{v=Math.round(clamp(v,30,2000));S.wfix=v;const d=Math.round(clamp(v/S.ratio,3,120)*10)/10;if(d===S.dose){render();return}S.dose=d;retuneIfAuto();fitWater()};
  {const W=()=>dialWater(),ws=w=>w<100?5:10;
    $('d-wminus').onclick=()=>{const w=W();setWater(Math.ceil(w/ws(w))*ws(w)-ws(w))};$('d-wplus').onclick=()=>{const w=W();setWater(Math.floor(w/ws(w))*ws(w)+ws(w))};
    $('i-water').onchange=e=>{const v=parseFloat(e.target.value);if(v>0)setWater(v);else e.target.value=W()};}
  $('d-dminus').onclick=()=>setDose(S.dose-(S.dose<=10?0.5:1));$('d-dplus').onclick=()=>setDose(S.dose+(S.dose<10?0.5:1));
  $('i-dose').onchange=e=>{const v=parseFloat(e.target.value);if(v>0)setDose(v);else e.target.value=S.dose};
  $('d-recbox').onclick=e=>{if(e.target.closest('[data-retune]'))tune('Re-tuned for this coffee and target');const g=e.target.closest('[data-fitgo]');if(g){S.goal=g.dataset.fitgo;tune()}};
  $('d-recipe').onclick=e=>{const cu=e.target.closest('[data-dcups]');if(cu){const r=dialRec();if(!r)return;const n=Math.max(1,Math.round(S.dose/r.dose))+(+cu.dataset.dcups);if(n<1||r.dose*n>120)return;S.dose=r.dose*n;S.wfix=null;retuneIfAuto();tapBuzz();return}
    if(e.target.closest('[data-dtimer]'))dialTimer();else if(e.target.closest('[data-dshare]'))openShare(dialDoc())};
  $('mr-play').onclick=dialTimer;
  $('i-age').oninput=e=>{S.age=+e.target.value;$('v-age').textContent=S.age+' days';clearTimeout($('i-age')._t);$('i-age')._t=setTimeout(()=>retuneIfAuto(),250)};
  $('i-process').onchange=e=>{S.process=e.target.value;retuneIfAuto()};
  $('i-variety').onchange=e=>{S.variety=effVariety(e.target.value,S.region);retuneIfAuto()};
  $('i-region').onchange=e=>{S.region=e.target.value;S.variety=effVariety(S.variety.split(':')[0],S.region);retuneIfAuto()};
  $('v-about').onclick=()=>openVariety(S.variety.split(':')[0]);
  renderCal();initSteps();
  $('caltbody').oninput=e=>{const i=e.target;if(!i.dataset.g)return;const v=parseFloat(i.value);if(isNaN(v))return;(BASE[i.dataset.g]=BASE[i.dataset.g]||{})[i.dataset.b]=Math.round(v)-gOff(i.dataset.g);(BOFF={},save('bb-base3',BASE));i.nextElementSibling.textContent=dial(i.dataset.g,v);render();renderRecipes();renderGrindMap()};
  $('calreset').onclick=()=>{BASE={};GOFF={};save('bb-goff',GOFF);(BOFF={},save('bb-base3',BASE));renderCal();render();renderRecipes();renderGrindMap();if(BUILT.gear)renderMatch();toast('Calibration reset')};
}

/* ================= BREW PLAN (used by the dial-in and Scan) ================= */
const PBREWERS=MODEL.filter(k=>k!=='swi'&&RECIPES.some(r=>r.b===k||((k==='sw'||k==='swneo')&&r.b==='swi')));
// The V60 NEO is the V60 cone reshaped inside, so their recipes are one family: either brews the other's recipes.
// Same cup model, different dripper: a recipe moves between these freely.
const BFAM=b=>b==='neo'?'v60':b==='swneo'?'sw':b;
const sameFam=(a,b)=>BFAM(a)===BFAM(b);
// The Recipes tab also shelves full-immersion Switch recipes with the Switch.
let LASTSURP=-1;
const RFAM=b=>b==='swi'?'sw':BFAM(b);
const BTAG={swi:'Immersion'};
const BSHORT={v60:'V60',neo:'NEO',sw:'Switch',swneo:'NEO Switch'};
// The Switch with its valve open is a V60: every V60 recipe brews on it as written, so they're on its list too (after its own).
function SWB(b){return b==='sw'||b==='swneo'}
function swV60(rb,b){return SWB(b)&&(rb==='v60'||rb==='neo')}
function recFits(rb,b){return sameFam(rb,b)||(SWB(b)&&(rb==='swi'||rb==='v60'||rb==='neo'))}
function techList(b){const all=RECIPES.map((r,i)=>[r,i]);return all.filter(([r])=>r.b===b).concat(all.filter(([r])=>r.b!==b&&sameFam(r.b,b)),all.filter(([r])=>SWB(b)&&r.b==='swi'),all.filter(([r])=>swV60(r.b,b)))}
/* Target cup profiles. Each moves the predicted extraction (Dt), the ratio (in brewer steps), the agitation and, for
   Brighter, the water a degree cooler. Recipes that publish their own levers (Kasuya's 4:6) are rebuilt with them. */
// Each target nudges extraction (Dt), ratio (steps on the brewer's scale), water temperature (dT, °C), bloom or steep
// time (dB, seconds on the usual 20 to 180s bloom; scaled for brewers with a shorter one) and agitation.
// lt: which way the technique tweaks lean (a lighter, b heavier). f46/n46: how the 4:6 splits its pours.
const GSPEC={
 balance:{n:'Balanced',d:'The recipe as written, tuned only for this coffee.',Dt:0,dr:0,dT:0,dB:0},
 sweet:{n:'Sweeter',d:'Fuller extraction for caramel sweetness: a little hotter and a longer bloom.',Dt:0.15,dr:0,dT:1,dB:10,lt:'b',f46:'sweet',n46:3,why:'Sweeter: slightly fuller extraction, enough to reach the caramelised sugars without bitterness: a little hotter, a longer bloom.'},
 bright:{n:'Brighter',d:'Livelier acidity: cooler water, a shorter bloom and gentle pours.',Dt:-0.15,dr:0,dT:-2,dB:-10,ag:'low',lt:'a',f46:'bright',n46:3,why:'Brighter: slightly lighter extraction keeps the acidity lively: cooler water, a shorter bloom and gentle pours.'},
 clean:{n:'Clearer',d:'Each flavour distinct: a longer ratio, a degree cooler and gentle pours.',Dt:-0.3,dr:1,dT:-1,dB:5,ag:'low',lt:'a',n46:2,why:'Clearer: a longer ratio, a degree cooler and gentle pours, with an even bloom, for a lighter, more separated cup.'},
 tea:{n:'Tea-like',d:'Light, silky and delicate, like a good tea: longer ratio, cooler, short bloom, very gentle.',Dt:-0.25,dr:2,dT:-2,dB:-5,ag:'low',lt:'a',n46:2,why:'Tea-like: a longer ratio, cooler water, a shorter bloom and very gentle pours for a light, silky, delicate cup.'},
 body:{n:'More body',d:'Heavier, syrupy texture: hotter, a longer bloom, a tighter ratio and more agitation.',Dt:0.3,dr:-1,dT:1,dB:15,ag:'up',lt:'b',n46:4,why:'More body: a tighter ratio, a little hotter, a longer bloom and more agitation for weight and texture.'},
 strong:{n:'Stronger',d:'More coffee in every sip: a tighter ratio, a little hotter, same balance of flavour.',Dt:0.05,dr:-2,dT:1,dB:5,lt:'b',n46:3,why:'Stronger: a tighter ratio for more concentration, a degree hotter and a slightly longer bloom so the stronger brew still extracts fully.'}};
const GOALS=Object.keys(GSPEC).map(k=>[k,GSPEC[k].n]);
const GOALN=Object.fromEntries(GOALS);
const goalOf=g=>g==='clarity'?'clean':GOALN[g]?g:'balance';
// How strongly a target is applied.
const AMTS={low:{n:'A touch',m:0.5},mid:{n:'Clearly',m:1},high:{n:'A lot',m:1.4}};
const amtOf=a=>AMTS[a]?a:'mid';
const goalLabel=(g,a)=>GOALN[g]+(g!=='balance'&&a!=='mid'?' ('+AMTS[a].n.toLowerCase()+')':'');
S.goal=goalOf(S.goal);S.amt=amtOf(S.amt);
// Kasuya's 4:6: the first 40% of the water sets sweetness against acidity (a smaller first pour is sweeter, a bigger
// one brighter); the last 60% sets strength (fewer pours lighter, more pours fuller).
function steps46(dose,water,goal){const G=GSPEC[goal]||{},f=water*0.4,a=G.f46==='sweet'?f/3:G.f46==='bright'?f*2/3:f/2,n=G.n46||3,gap={2:60,3:45,4:35}[n],rest=water*0.6/n;
  const out=[],pours=[a,f-a,...Array(n).fill(rest)];let t=0,tot=0,was=0;
  // Each pour is the step between rounded totals, so the pours add up to what the scale reads.
  pours.forEach((w,k)=>{tot+=w;const to=+gfmt(tot);out.push(mmss(t)+' pour '+gfmt(to-was)+'g'+(k?' (to '+gfmt(tot)+'g)':'')+'.');was=to;t+=k<1?45:k<2?45:gap});
  out.push(mmss(t-gap+(n===3?30:gap))+' remove the dripper.');return out}
function planSteps(r,dose,water,goal){
  goal=goalOf(goal);
  if(r.kind==='46'&&goal!=='balance'){const G=GSPEC[goal],st=steps46(dose,water,goal),f=water*0.4,n=G.n46||3,ch=[];
    if(G.f46){const a=G.f46==='sweet'?f/3:f*2/3;ch.push('First two pours '+gfmt(a)+'g then '+gfmt(f-a)+'g (instead of equal): '+(G.f46==='sweet'?'a smaller first pour is sweeter.':'a bigger first pour is brighter.'))}
    if(n!==3)ch.push('The last 60% in '+n+' pours instead of 3: '+(n<3?'lighter and cleaner.':'stronger, with more body.'));
    return{steps:st,changes:ch}}
  return{steps:scaleSteps(r,dose,water),changes:[]}}
// How far, in recipe grind steps (160 µm each), the coffee and the target may move a recipe's grind.
// The first version let the coffee move the grind as far as it needed (no cap, no swapping grind for water temperature).
const GRIND_SWAY=Infinity;
function plan(c){
  const tl=techList(c.brewer);if(!tl.find(([,i])=>i===c.tech))c.tech=tl[0][1];c.goal=goalOf(c.goal);c.amt=amtOf(c.amt);
  const r=RECIPES[c.tech],bb=sameFam(r.b,c.brewer)||swV60(r.b,c.brewer)?c.brewer:r.b,B=BREWERS[bb],P=PROCESSES[c.process],Vp=vParams(c.variety),Vv=vById(c.variety);
  let grinder=GRINDERS[c.grinder]?c.grinder:MYG[0];if(!canGrind(grinder,bb))grinder=capable(bb);
  const why=[];let temp=r.temp;
  if(c.roast==='medium'&&temp>93){temp=93;why.push('Medium roast: water capped at 93°C so roasty notes don\u2019t turn bitter.')}
  if(c.roast==='dark'&&temp>90){temp=Math.max(B.temp.min,90);why.push('Dark roast: 90°C or below, because dark beans extract fast.')}
  // Recipes built on their own water temperature (Kasuya's hybrids, pulse and AeroPress recipes) are never warmed up.
  const ownT=['pulse','kh1','kh2','aero'].includes(r.kind);
  if(c.roast==='light'&&temp<93&&!ownT){temp=93;why.push('Light roast: at least 93°C to get enough out of dense beans.')}
  if(P.funk>=1.2&&temp>91){temp=91;why.push(P.name+': 91°C keeps the ferment fruity instead of harsh.')}
  else if(P.funk>=0.6&&temp>93){temp=93;why.push(P.name+': 93°C holds the fruit together without muddiness.')}
  if(Vp.clarity>=0.8&&temp>93&&P.funk<1.2){temp=93;why.push(Vv.name+' is aromatic; hotter water would flatten the florals.')}
  if(Vp.t>=0.25&&c.process==='washed'&&c.roast==='light'&&temp<95&&B.ratio.ref>10&&!ownT){temp=95;why.push('Dense washed '+Vv.name+' rewards hotter water, 95°C, to build sweetness.')}
  if(P.cat==='decaf'){temp=Math.min(temp,92);why.push('Decaf extracts fast: a little cooler and coarser.')}
  temp=clamp(temp,B.temp.min,B.temp.max);
  // The bloom starts from the recipe's own (the time to its second pour), so picking a recipe keeps its timings; the
  // brewer's usual bloom is only for a recipe that doesn't time one. The coffee then lengthens or shortens it.
  const rb=recBloom(r);let bloom=rb!=null?clamp(rb,B.bloom.min,B.bloom.max):B.bloom.def;
  if(B.bloom.label==='Bloom'){
    if(c.age<=7&&c.roast!=='dark'){bloom=clamp(bloom+10,B.bloom.min,B.bloom.max);why.push('Very fresh beans ('+c.age+' days): a longer '+bloom+'s bloom to let the CO\u2082 out.')}
    else if(c.age>=30&&bloom>30){bloom=Math.max(30,bloom-10);why.push('Older beans ('+c.age+' days): little gas left, so a shorter '+bloom+'s bloom.')}
    if(P.funk>=1.2&&bloom>35){bloom=35;why.push('Loud processes get a shorter bloom to avoid early over-extraction.')}
    if(c.roast==='dark'&&bloom>30){bloom=30;why.push('Dark roast: a 30s bloom is enough; dark beans release their gas quickly.')}}
  else if(c.age<=7)why.push('Very fresh beans: expect more crema and gushing; let them rest a few more days if shots are erratic.');
  let agit='med';if(Vp.clarity>=0.8||P.funk>=1.2){agit='low';why.push('Gentle pours: agitation mutes delicate aromatics and exaggerates ferment.')}
  let ratio=r.water/r.dose;const st_=B.ratio.step,G=GSPEC[c.goal],m=c.goal==='balance'?0:AMTS[c.amt].m;
  const dr=G.dr?Math.sign(G.dr)*Math.max(1,Math.round(Math.abs(G.dr)*m+(m>1?0.4:0))):0,dT=G.dT?Math.sign(G.dT)*Math.max(1,Math.round(Math.abs(G.dT)*m+(m>1?0.4:0))):0;
  const span=B.bloom.max-B.bloom.min,bs=span>=60?5:1,dB=G.dB?Math.sign(G.dB)*Math.max(bs,Math.round(Math.abs(G.dB)*m*Math.min(1,span/160)/bs)*bs):0;
  const t0=temp,b0=bloom;ratio+=dr*st_;temp=clamp(temp+dT,B.temp.min,B.temp.max);bloom=clamp(bloom+dB,B.bloom.min,B.bloom.max);
  if(G.ag==='low')agit='low';else if(G.ag==='up')agit=agit==='low'||m<1?'med':'high';
  // Say exactly what the target moved, on top of what the coffee itself called for.
  const sg=v=>(v>0?'+':'\u2212')+Math.abs(v),moved=[temp!==t0&&'water '+sg(temp-t0)+'°C ('+temp+'°C)',bloom!==b0&&B.bloom.label.toLowerCase()+' '+sg(bloom-b0)+'s ('+bloom+'s)',dr&&'ratio '+(dr>0?'longer':'tighter')].filter(Boolean);
  if(G.why)why.push(G.why+(c.amt==='low'?' Applied lightly.':c.amt==='high'?' Pushed further.':'')+(moved.length?' For this target: '+moved.join(', ')+'.':''));
  const lo_=Math.min(B.ratio.min,r.water/r.dose),hi_=Math.max(B.ratio.max,r.water/r.dose);
  // As written, the recipe's own ratio is kept exactly; a target that moves it lands on the brewer's steps.
  // Kept exact (not rounded to two places), so the water for any dose is the recipe page's to the gram.
  ratio=dr?clamp(Math.round(ratio/st_)*st_,lo_,hi_):clamp(ratio,lo_,hi_);ratio=+ratio.toFixed(10);
  if(r.kind==='hedrick'&&c.roast!=='light')why.unshift('<b>Heads up:</b> this technique is built for light roasts.');
  if(r.temp2)why.unshift('Two temperatures: '+temp+'°C for the first stage, then about '+r.temp2+'°C as the steps say.');
  if(grinder!==c.grinder)why.unshift(gname(c.grinder)+' can\u2019t grind for this brewer, so settings are for '+gname(grinder)+'.');
  // Extraction stays inside the sweet spot; going further leans on ratio and agitation.
  const Dt=clamp(G.Dt*m,-0.33,0.33);
  // Your dose: a smaller bed in a dripper drains faster, so grind finer for it (coarser for a bigger one).
  const dose=c.dose>0?Math.round(c.dose*2)/2:r.dose,f_=dose/r.dose,perc=['Cone dripper','Flat-bottom dripper'].includes(B.type);
  // A different dose than the recipe's moves the grind a little in a dripper (see doseOff).
  const dadj=doseOff(r,dose);void perc;void f_;
  if(dadj)why.push((dadj>0?'Less':'More')+' coffee than the recipe\u2019s '+r.dose+'g: grind a little '+(dadj>0?'finer':'coarser')+', because '+(dadj>0?'a shallower bed drains faster':'a deeper bed drains slower')+(timeK(r,dose*r.water/r.dose)!==1?', and the pours '+(dadj>0?'come a little sooner':'spread out a little')+'.':'.'));
  const agv={low:-0.25,med:0,high:0.25}[agit], roastE={light:0,medium:0.25,dark:0.6}[c.roast];
  const rest=(temp-clamp(r.temp||B.temp.def,B.temp.min,B.temp.max))*KT+bloomE(bloom,B)+agv+(ratio-r.water/r.dose)*B.ratio.k+roastE-(P.t+Vp.t);
  let step=r.off+(Dt-rest)/KG;
  // The coffee and the target move the grind only so far from the recipe (about 7 ZP6 clicks either way): a dark,
  // fermented coffee brewed for clarity would otherwise stack its way to the coarsest setting. What's left is taken
  // up by the water, up to 4°C cooler or warmer within the brewer's range, the way a barista would; anything beyond
  // shows in the predicted cup.
  const extra=step-r.off,lim=GRIND_SWAY;let held=false;
  if(Math.abs(extra)>lim){const want=Math.sign(extra)*(Math.abs(extra)-lim),t1=clamp(Math.round(temp+want*KG/KT),Math.max(B.temp.min,temp-4),Math.min(B.temp.max,temp+4)),dt=t1-temp;
    step=r.off+clamp(extra-dt*KT/KG,-lim,lim);held=true;
    if(dt||Math.abs(extra)-lim>0.25)why.push('The grind stays within a few clicks of the recipe rather than going much '+(extra<0?'coarser':'finer')+(dt?'; the water is '+Math.abs(dt)+'°C '+(dt<0?'cooler':'warmer')+' ('+t1+'°C) instead.':'.'));temp=t1}
  // An outer limit: the grind stays within about a step and a half of what this brewer normally takes (wider for a
  // recipe that is fine or coarse by design: a step past its own offset), so no coffee and target push it to an extreme.
  // When the coffee asks for more, up to 3°C of water does some of it (never past 96°C going up).
  {const lo=Math.min(-1.5,r.off-1),hi=Math.max(1.5,r.off+1);if(step>hi||step<lo){const tgt=clamp(step,lo,hi),want=step-tgt;
    const up=Math.max(temp,Math.min(B.temp.max,96,temp+3)),down=Math.max(B.temp.min,temp-3),t1=clamp(Math.round(temp+want*KG/KT),down,up),dt=t1-temp;
    step=tgt;held=true;why.push('The grind stays within the usual range for '+art(brewName(B.name))+' '+esc(brewName(B.name))+' rather than going '+(want>0?'finer':'coarser')+(dt?'; the water is '+Math.abs(dt)+'°C '+(dt<0?'cooler':'warmer')+' ('+t1+'°C) instead.':'. Taste and adjust from here.'));temp=t1}}
  // The dose comes last: the limits above are about the coffee and target, and a different dose moves the whole window.
  step+=dadj;
  // The ZP6 stops at 7.0 on a pour-over (see coarseCap); every other grinder keeps the grind the recipe and coffee ask
  // for. When you brew on the ZP6 and it is held finer than asked, the water is up to 2°C cooler to make up for it.
  const set={};for(const g of new Set([...MYG,grinder]))set[g]=canGrind(g,bb)?roundG(g,shift(g,baseX(g,bb),-Math.max(step,g==='zp6'?coarseCap(bb):-Infinity)*160)):null;
  {const cap=coarseCap(bb);if(grinder==='zp6'&&step<cap){const want=cap-step,t1=Math.max(B.temp.min,temp-2,Math.round(temp-want*KG/KT)),dt=t1-temp;
    held=true;why.push('The ZP6 stays at 7.0, the top of its range for '+art(brewName(B.name))+' '+esc(brewName(B.name))+', rather than going coarser'+(dt?'; the water is '+Math.abs(dt)+'°C cooler ('+t1+'°C) instead.':'.'));temp=t1}}
  const water=+gfmt(dose*ratio);
  const st={grinder,setting:set[grinder],brewer:bb,temp,ratio,bloom,agit,roast:c.roast,process:c.process,variety:c.variety,rec:c.tech};
  const ps=planSteps(r,dose,water,c.goal);
  const tw=[],k=r.kind,gl=c.goal;
  const pick=(a,b,d)=>G.lt==='a'?a:G.lt==='b'?b:d;
  if(k==='hybrid')tw.push(pick('Open the valve about 15s earlier.','Open the valve about 15s later.','Open the valve on time.'));
  if(k==='hoff')tw.push(pick('Skip the stir and just swirl.','Keep the stir and swirl.','Follow as written.'));
  if(k==='imm')tw.push(pick('Shorten the steep by 30s.','Add 30s to the steep.','Steep as written.'));
  if(k==='pulse')tw.push(pick('Use fewer, larger pours.','Use smaller, more frequent pours.','Keep the level steady.'));
  if(k==='kh1'||k==='kh2')tw.push(pick('Keep the immersion water at the cool end (70°C).','Use warmer water (75 to 80°C) for the last pour.','Follow the timings as written.'));
  if(k==='neo'||k==='swneo')tw.push(pick('Pour a little gentler in the middle stage.','Stir with the stream in the second pour.','Keep strong, steady pours.'));
  if(k==='aero')tw.push(pick('Use a paper filter and press gently.','Try a metal filter or a longer steep.','Press slowly and stop at the hiss.'));
  if(k==='esp')tw.push(pick('Stretch the ratio a little longer.','Pull a touch shorter and hotter.','Aim for 25 to 30 seconds.'));
  if(k==='single'||k==='hoff1'||k==='flash'||k==='pulsar')tw.push(pick('Pour a little faster and gentler.','Pour slower for more contact time.','Follow as written.'));
  return {r,grinder,temp,bloom,agit,ratio,water,dose,set,st,why,held,tw:k==='46'?[]:tw.filter(t=>gl!=='balance'),steps:ps.steps,changes:ps.changes,goal:c.goal,amt:c.amt};
}
/* ================= BREW TIMER ================= */
let TM=null;
// Each step's moment on the clock: its own time, or for a pour without one the recipe page's estimate, so the timer and
// the steps list agree. Steps before the first time (rinse the paper) aren't on the clock.
// How long a brew takes, the same in the recipe list and the timer: the last step's moment, plus 30 seconds for a
// last step that is still going (a press, a top-up) rather than the brew finishing.
function clockTotal(steps,ev){ev=ev||parseSteps(steps);const ts=ev.map(e=>e.t).filter(t=>t>=0);if(!ts.length)return 0;
  return Math.max(...ts)+(/finish|drain|finished|serve|stop at/i.test(steps[steps.length-1])?0:30)}
function parseSteps(steps){let last=-1;const c=pourCurve(steps);return steps.map((s,i)=>{const m=s.match(/(\d+):(\d\d)/);let t=m?(+m[1]*60+ +m[2]):null;
  const e=t==null&&last>=0&&!!(c&&c.dots[i]&&c.dots[i].e);if(t==null)t=e?Math.max(last,Math.round(c.dots[i].t)):last;last=t;return{t,s,e}})}
const capS=t=>t.charAt(0).toUpperCase()+t.slice(1),stepTxt=s=>capS(s.replace(/^\s*\d+:\d\d\s*/,''));
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
// The pour in a step, for the big target: "pour 60g (to 120g)" → to 120 g, +60 g; "pour to 250g" → to 250 g.
// Also "until 374g", "add 210g", "pour the last 70g", "pour all 250g", "bloom with 50g"; a range ("dilute with 100 to 150g") isn't a pour to its end.
function pourOf(txt){const to=/(?<!\d\s?)\b(?:to|until)\s+(\d{2,4})\s?g\b/i.exec(txt),add=/\b(?:pour(?:ing)?|add|bloom with)\s+(?:(?:the|another|all)\s+)?(?:(?:last|remaining|rest of the|final|first)\s+)?(\d{2,4})\s?g\b/i.exec(txt);return to?{to:+to[1],add:add?+add[1]:null}:add?{to:null,add:+add[1]}:null}
// Steps that ask you to do something that takes as long as it takes: open or close the valve, get the kettle to a new
// temperature, stir. In the timer such a step is split off as a hold: the clock stops there and goes on when you tap
// Next. It shows no time of its own. Pours are never holds: they keep the clock and move on by themselves, and each
// gets time enough for its water (see stretchPours). Steps at 0:00 are done before Start.
// A stir (or swirl, or breaking the crust) holds unless the step gives its own length ("stir for 10 seconds",
// "until 0:35") or is a pour (a swirl straight after a pour is part of the pour), and never on the brew's last step.
const ACT=/^(?:then\s+)?(?:(?:very\s+)?gently\s+|give\s+(?:the\s+\w+\s+|it\s+)?(?:a\s+|one\s+)?(?:gentle\s+|quick\s+|good\s+)?|one\s+|a\s+)?(?:gentle\s+)?(?:stir|swirl|spin|agitate|break the crust|(?:cool|lower|reduce|drop|heat|raise)\s+the\s+(?:kettle|water|temperature))\b/i;
const OWN_TIME=/\bfor (?:about )?\d+\s*(?:to \d+\s*)?(?:s|secs?|seconds)\b|\buntil \d+:\d\d|\bin \d+ seconds/i;
const POURS=/\b(?:pour|add|fill)\b[^;.]*\d+\s?g\b|\bpour (?:to|through|slowly|the rest|in)\b/i;
function handsOn(body){const cl=body.split(/;\s*|\.\s+/).map(x=>x.trim()).filter(Boolean);
  return cl.some(x=>ACT.test(x))&&!POURS.test(body)&&!OWN_TIME.test(body)&&!/\b(?:finish|serve|decant)/i.test(body)}
const tOfStep=x=>{const q=/^\s*(\d+):(\d\d)/.exec(x);return q?+q[1]*60+ +q[2]:null};
function holdSteps(steps,temp0){let tc=+temp0||0;const out=[],holds=new Set(),cap=t=>t.charAt(0).toUpperCase()+t.slice(1);
  const lastT=steps.reduce((a,x,i)=>/^\s*\d+:\d\d/.test(x)?i:a,-1);let si=-1,kettleNext=null;
  const nextT=i=>{for(let j=i+1;j<steps.length;j++){const t=tOfStep(steps[j]);if(t!=null)return t}return null};
  // The temperature the water goes in at ("at 90°C", "with the 70°C water", "of 85°C water"), not one to get the kettle to.
  for(const raw of steps){si++;const m=/^(\s*(\d+):(\d\d)\s+)(.*)$/.exec(raw);const tm=raw.match(/(?:\b(?:with|at)\s+(?:the\s+)?|\bof\s+)(\d{2,3})\s?°C|(\d{2,3})\s?°C\s+water/i);const t=+(tm&&(tm[1]||tm[2]))||0;
    if(!m||(+m[2]*60+ +m[3])===0){if(t)tc=t;out.push(raw);continue}
    // The kettle from the step before waits at the start of this one, once that step's pour has had its time.
    if(kettleNext){holds.add(out.length);out.push(m[1]+cap(kettleNext.txt)+'.');if(kettleNext.t)tc=kettleNext.t;kettleNext=null}
    let body=m[4].trim(),acts=[],rest=body,x;
    // "Pour to 160g. Then cool the kettle to about 70°C.": the kettle is its own step, one that waits for you, when the
    // pour is done (at the next step's time), not at the same moment as the pour.
    {const k=body.search(/(?:\.\s+|,\s*|;\s*)(?:then\s+)?(?:cool|lower|reduce|drop|heat|raise|bring)\s+the\s+(?:kettle|water)\b/i);
      if(k>0&&POURS.test(body.slice(0,k))){const kt=body.slice(k).replace(/^[.,;]\s*/,'').replace(/^then\s+/i,'').replace(/\.$/,''),deg=/(\d{2,3})\s?°C/.exec(kt);
        body=rest=body.slice(0,k)+'.';if(nextT(si)!=null)kettleNext={txt:kt,t:deg?+deg[1]:0};else{acts=[];out.push(m[1]+cap(body));holds.add(out.length);out.push(m[1]+cap(kt)+'.');continue}}}
    if((x=/^(?:then\s+)?(open|close)\s+the\s+valve\b[\s,.:;]*(?:and\s+|then\s+)?(.*)$/i.exec(body))){acts.push(x[1].toLowerCase()+' the valve');rest=x[2]}
    else if(/\b(?:open|close)\s+the\s+valve\b/i.test(body)){acts.push(body.replace(/\.$/,''));rest=''}
    // A new water temperature mid-brew means a second kettle, or waiting for this one to cool or heat.
    else if(si!==lastT&&handsOn(body)){const k=body.search(/(?:,\s*|\s+)(?:and|then)\s+let it\b/i);if(k>0){acts.push(body.slice(0,k));rest=body.slice(k).replace(/^(?:,\s*|\s+)(?:and|then)\s+/i,'')}else{acts.push(body.replace(/\.$/,''));rest=''}}
    if(t&&tc&&t!==tc)acts.push('water at '+t+'°C');if(t)tc=t;
    if(!acts.length)out.push(body!==m[4].trim()?m[1]+cap(body):raw);
    else{holds.add(out.length);out.push(m[1]+cap(acts.map(x=>x.replace(/[\s,.;:]+$/,'')).join(', '))+'.');if(rest.trim())out.push(m[1]+cap(rest.trim()))}}
  return{steps:stretchPours(out,holds),holds}}
// A pour that leads into a steep (after the first, or not all the water) gets time enough for its water, at about 6 g a second (most of a minute at most): a
// recipe giving 10 seconds to pour 100g before a steep left no time to pour it. When it's short, everything after it
// moves later by the difference, so the steep keeps its full length. Other pours keep the recipe's pace (a pour-over's
// timing is the recipe).
const POUR_RATE=6,POUR_MAX=30;
function stretchPours(out,holds){const T=out.map(tOfStep);let lvl=0;
  // A fill of all the water at once (a French press, a water-first Clever) is poured as fast as it goes: left as written.
  const all=out.reduce((m,x)=>{const po=pourOf(x.replace(/^\s*\d+:\d\d\s*/,''));return po&&po.to!=null?Math.max(m,po.to):m},0);
  for(let i=0;i<out.length;i++){if(T[i]==null||holds.has(i))continue;const body=out[i].replace(/^\s*\d+:\d\d\s*/,''),po=pourOf(body);if(!po||stepKind(out[i])==='ice')continue;
    const g=po.to!=null?po.to-lvl:po.add,first=lvl===0;lvl=po.to!=null?po.to:lvl+po.add;if(!(g>0)||first&&lvl>=all)continue;
    let j=i+1;while(j<out.length&&T[j]==null)j++;if(j>=out.length)continue;
    let k=j;while(k<out.length&&(T[k]==null||holds.has(k)))k++;if(k>=out.length||stepKind(out[k])!=='steep')continue;
    const need=Math.min(POUR_MAX,Math.ceil(g/POUR_RATE)),gap=T[j]-T[i];if(gap>=need)continue;
    for(let q=j;q<out.length;q++)if(T[q]!=null)T[q]+=need-gap}
  return out.map((x,i)=>T[i]==null?x:x.replace(/^(\s*)\d+:\d\d/,'$1'+mmss(T[i])))}
// In place of a time, a waiting step shows a hand: it lasts until you tap Next.
const HOLD_ICO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11m0-1.5a1.5 1.5 0 0 1 3 0V11m0-.5a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.9-2.6L4.6 15a1.5 1.5 0 0 1 2.4-1.8L9 15"/></svg><span class="sr">Your move</span>';
function openTimer(idx,p){if(fromTap(()=>openTimerNow(idx,p)))return;openTimerNow(idx,p)}
function openTimerNow(idx,p){noteRecent(RECIPES[idx]);
  // The steps follow the dose and water being brewed (the dial-in and Scan pass their own).
  const r0=RECIPES[idx],sc=scaled(r0),dose=p&&p.r&&p.r.dose||sc.dose,water=p&&p.water||sc.water;
  const hs=holdSteps(withTotals(p&&p.steps||(p?scaleSteps(r0,dose,water):sc.steps)),p&&p.temp||r0.temp);
  const r=Object.assign({},r0,{dose,water,steps:hs.steps,off:sc.off});const ev=parseSteps(r.steps);ev.forEach((e,i)=>{if(hs.holds.has(i)&&e.t>0)e.h=true});
  // The valve's state through the brew (Switch, Pulsar, Clever): each step carries where the last one left it.
  {let v=null;ev.forEach(e=>{const x=valveOf(e.s);if(x)v=x;e.v=v})}const timed=ev.filter(e=>e.t>=0);
  const total=clockTotal(r.steps,ev);
  if(TM&&TM.iv)clearInterval(TM.iv);
  TM={idx,r,p,ev,total,el:0,run:false,iv:null,lastIdx:-1,lastWarn:-1,ctx:null,cup:null,hold:null,held:new Set()};
  const g=p?p.grinder:(MYG.find(x=>settingFor(x,r.b,r.off)!=null)),gv=p?p.set[p.grinder]:g?settingFor(g,r.b,r.off):null;
  // The brew's details as pills in one straight row under the name and buttons, each with its icon.
  const meta=[['dose',(p?p.r.dose:r.dose)+'g : '+(p?p.water:r.water)+'g'],['temp',(p?p.temp:r.temp)?(p?p.temp:r.temp)+'°C':''],['grind',gv!=null?gLabel(g,gv):'']].filter(m=>m[1]);
  // Tick marks on the ring where each timed step starts.
  const C=2*Math.PI*96,hT=new Set(timed.filter(e=>e.h).map(e=>e.t)),ticks=total?timed.filter(e=>e.t>0&&e.t<total&&(e.h||!hT.has(e.t))).filter((e,k,a)=>!e.h||a.findIndex(x=>x.h&&x.t===e.t)===k).map(e=>{const a=e.t/total*2*Math.PI-Math.PI/2;
    // A step that waits for you: a round mark on the ring, not a line.
    if(e.h)return '<circle cx="'+(110+96*Math.cos(a)).toFixed(1)+'" cy="'+(110+96*Math.sin(a)).toFixed(1)+'" r="6" class="tm-tickh"/>';return '<line x1="'+(110+86*Math.cos(a)).toFixed(1)+'" y1="'+(110+86*Math.sin(a)).toFixed(1)+'" x2="'+(110+106*Math.cos(a)).toFixed(1)+'" y2="'+(110+106*Math.sin(a)).toFixed(1)+'" class="tm-tick"/>'}).join(''):'';
  const I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
  // The brew's figures as a machine shows them, on one frosted strip: each number large with its unit raised, its label
  // under it (the grinder's name under its setting). The strip reads as one line to screen readers.
  const dz=p?p.r.dose:r.dose,wt=p?p.water:r.water,tp=p?p.temp:r.temp,figs=[[dz,'g','Coffee'],[wt,'g','Water'],tp?[tp,'°C','Heat']:null,gv!=null?[dial(g,gv),'',(GRINDERS[g]||{}).name||'Grind']:null].filter(Boolean);
  $('tm-in').innerHTML='<div class="tm2"><div class="tm-stage ssn-light"><div class="tm-top"><button class="tm-ic" id="tm-x" aria-label="Close timer">'+I('M6 6l12 12M18 6L6 18')+'</button><div class="tm-head"><h2 id="tm-title">'+esc(rTitle(r))+'</h2>'+(BREWERS[r.b]?'<small class="tm-hb">'+esc(BREWERS[r.b].name)+'</small>':'')+'</div>'+cueBtns()+'</div>'+
    '<div class="tm-meta" role="group" aria-label="'+esc(meta.map(m=>m[1]).join(' · '))+'">'+figs.map(([v,u,l])=>'<span class="tm-mf"><b>'+esc(String(v))+(u?'<sup>'+u+'</sup>':'')+'</b><small>'+esc(l)+'</small></span>').join('')+'</div>'+tmBestOffer(r0,p)+
   (total?'<div class="tm-ringwrap"><svg class="tm-ring" viewBox="0 0 220 220"><defs><linearGradient id="tmg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--cherry)"/><stop offset="1" stop-color="var(--cherry)"/></linearGradient></defs><mask id="tmm" maskUnits="userSpaceOnUse" x="0" y="0" width="220" height="220"><circle id="tm-arc" cx="110" cy="110" r="96" class="tm-arcm" fill="none" stroke="#fff" stroke-width="40" transform="rotate(-90 110 110)" stroke-dasharray="'+C.toFixed(1)+'" stroke-dashoffset="'+C.toFixed(1)+'"/></mask><circle cx="110" cy="110" r="96" class="tm-track"/><circle cx="110" cy="110" r="96" class="tm-lit" mask="url(#tmm)"/>'+ticks+'</svg>'+
      '<div class="tm-center"><div id="tm-big">0:00</div><div class="tm-of" id="tm-of">of '+mmss(total)+'</div></div></div></div><div class="tm-sheet">'+
      '<div class="tm-now" id="tm-card"><div class="tm-cardtop"><div class="tm-step" id="tm-step">Ready when you are</div>'+(ev.some(e=>e.v)?'<span class="tm-vchip" id="tm-valve" aria-live="polite"></span>':'')+'</div><div class="tm-target" id="tm-target"></div><div class="tm-text" id="tm-now">Get your gear ready, then press start.</div><div class="tm-bar"><i id="tm-barfill"></i></div><div class="tm-next" id="tm-next"></div></div>'+
      '<div class="tm-ctl"><button class="tm-ic big" id="tm-reset" aria-label="Reset">'+I('M4 12a8 8 0 1 0 2.3-5.6M4 4v5h5')+'</button><button class="tm-play" id="tm-go" aria-label="Start">'+I('M8 5v14l11-7z')+'</button><button class="tm-ic big" id="tm-skip" aria-label="Next step">'+I('M6 5l9 7-9 7z M18 5v14')+'</button></div>'
    :'</div><div class="tm-sheet"><p class="tm-text" style="text-align:center">This one is by eye rather than the clock.</p>')+
   '<details class="tm-all"'+(total?'':' open')+'><summary>All steps</summary><ol id="tm-list" class="steps tl">'+ev.map((e,i)=>{const k=stepKind(e.s);return '<li data-i="'+i+'"'+(e.h?' data-h="1"':'')+' data-k="'+SKNAME(k)+'" class="k-'+k+(e.h?' hold':'')+'">'+(e.h?'<b class="t you" title="Waits until you tap Next">'+HOLD_ICO+'</b>':e.t>=0?'<b class="t'+(e.e?' est':'')+'"'+(e.e?' title="Estimated from the recipe\'s pace"':'')+'>'+(e.e?'~':'')+mmss(e.t)+'</b>':'<b class="t prep">Prep</b>')+'<i class="tk" title="'+SKNAME(k)+'">'+SKICO(k)+'</i><span class="sx">'+esc(capS(stepTxt(e.s)))+'</span></li>'}).join('')+'</ol></details></div></div>';
  // With Seasons the dark body carries the season: its scene in light lines and its things drifting past the dial.
  try{const st=$('tm-in').querySelector('.tm-stage');if(st&&typeof seasonFX==='function'&&ssnKey())seasonFX(st)}catch(e){}
  const d=$('timer');showDlg(d);d.scrollTop=0;
  $('tm-x').onclick=()=>d.close();
  {const ub=$('tm-usebest');if(ub)ub.onclick=()=>{const y=TM_BEST;if(!y||TM.run||TM.el>0)return;const dz=r0.dose,w=y.ra?Math.round(dz*y.ra):r0.water;openTimerNow(idx,{grinder:y.g,set:{[y.g]:y.set},temp:y.temp||r0.temp,r:{dose:dz},water:w,best:1})}}
  // However the timer is closed (X, back, Escape, backdrop), stop it and let the screen sleep again.
  d.onclose=()=>{if(TM&&TM.iv)clearInterval(TM.iv);if(TM){TM.run=false;TM.closed=true;tmWidget()}wake(false)};
  if(total){$('tm-go').onclick=()=>{if(TM.hold!=null){tmGoOn();return}if(TM.el>=TM.total||TM.fin){TM.el=0;TM.lastIdx=-1;TM.lastWarn=-1;tmUnfinish()}if(!TM.ctx){try{TM.ctx=new (window.AudioContext||window.webkitAudioContext)()}catch(e){}}TM.run=!TM.run;setPlay();wake(TM.run);if(TM.run)tmNotePerm();
      if(TM.run){TM.t0=performance.now()-TM.el*1000;TM.iv=setInterval(tick,200);tick()}else clearInterval(TM.iv);tmWidget()};
    $('tm-reset').onclick=()=>{clearInterval(TM.iv);TM.run=false;wake(false);if(TM.fin)tmUnfinish();TM.el=0;TM.hold=null;TM.held=new Set();$('tm-card').classList.remove('hold');TM.lastIdx=-1;TM.lastWarn=-1;setPlay();paint();tmWidget()};
    // Skip jumps to the next step's time (handy when you pour faster than the recipe).
    // Once the brew is finished the tick logs it (and closes the timer).
    $('tm-skip').onclick=()=>{if(TM.hold!=null){tmGoOn();return}if(TM.fin){if(tmQuickSave())return;if(TM.log)TM.log();else $('timer').close();return}const n=TM.ev.find(e=>e.t>TM.el+0.5);if(!n){if(TM.el>0||TM.run)finishBrew();return}TM.el=n.t;tmPassed();if(TM.run){TM.t0=performance.now()-TM.el*1000;tick()}else paint()};
    // A step in the list jumps the clock to it (running or not), like Next step does for the next one.
    $('tm-list').onclick=e=>{const li=e.target.closest('li[data-i]');if(!li||TM.fin)return;const ev=TM.ev[+li.dataset.i];if(!ev||ev.t<0)return;
      if(TM.hold!=null){TM.hold=null;$('tm-card').classList.remove('hold')}TM.el=ev.t;tmPassed();TM.lastIdx=-1;TM.lastWarn=-1;if(TM.run){TM.t0=performance.now()-TM.el*1000;TM.iv=TM.iv||setInterval(tick,200);tick()}else paint();tmWidget()};paint()}
}
// Out of the finished screen (Start again, Reset or Brew again): the card goes back to the steps. The cup taken off the
// bag stays taken (that brew happened); the next finish takes the next one.
function tmUnfinish(){TM.fin=false;{const o=$('tm-of');if(o&&TM.total)o.textContent='of '+mmss(TM.total)}TM.cup=null;TM.qget=null;TM.dd=null;TM.tasteDraw=null;const c=$('tm-card');if(c){c.classList.remove('fin');const fx=c.querySelector(':scope>.sfx');if(fx)fx.remove()}const nx=$('tm-next');if(nx){nx.innerHTML='';nx.classList.remove('tm-folded')}
  const l=$('tm-list');if(l)l.querySelectorAll('li').forEach(li=>li.classList.remove('done','cur'))}
function setPlay(){const b=$('tm-go');b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(TM.run?'M7 5h4v14H7z M13 5h4v14h-4z':'M8 5v14l11-7z')+'"/></svg>';b.setAttribute('aria-label',TM.run?'Pause':TM.fin?'Start again':TM.el>0?'Resume':'Start');b.classList.toggle('on',TM.run);
  // The recipe's name on the line under it, on the sheet's dock (as the coffee page's Brew it).
  const rc=TM.r||RECIPES[TM.idx];b.dataset.sub=rc&&rc.name||''}
// Keep the screen on while a brew timer runs (where the browser supports it).
let WL=null;function wake(on){try{if(on&&!WL&&navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>{WL=l;l.addEventListener('release',()=>{WL=null})}).catch(()=>{});else if(!on&&WL){WL.release();WL=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&TM&&TM.run)wake(true)});
/* Cues: each step read aloud and a buzz, so the recipe can be followed without looking. Off until you turn them on in
   the timer (the speaker and the phone buttons at the top); kept on this device. On Android the phone's own voice
   reads (the Cues plugin); in a browser, its speech and vibration. */
let CUES=(()=>{try{const o=JSON.parse(localStorage.getItem('bb-cues')||'{}');return{voice:o.voice===true,buzz:o.buzz===true}}catch(e){return{voice:false,buzz:false}}})();
const saveCues=()=>{try{localStorage.setItem('bb-cues',JSON.stringify(CUES))}catch(e){}};
const CUE_SVG={voice:'M4 9v6h4l5 4V5L8 9H4z M16 9a4 4 0 0 1 0 6 M18.5 6.5a8 8 0 0 1 0 11',buzz:'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M3 8v8 M21 8v8 M11 18h2'};
function cueBtns(){return '<div class="tm-cues" role="group" aria-label="Cues">'+['voice','buzz'].map(k=>'<button type="button" class="tm-ic tm-cue" data-cue="'+k+'" aria-pressed="'+CUES[k]+'" aria-label="'+(k==='voice'?'Read each step aloud':'Vibrate at each step')+'" title="'+(k==='voice'?'Voice':'Vibrate')+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+CUE_SVG[k]+'"/></svg></button>').join('')+'</div>'}
document.addEventListener('click',e=>{const b=e.target.closest('.tm-cue');if(!b)return;const k=b.dataset.cue;CUES[k]=!CUES[k];saveCues();b.setAttribute('aria-pressed',CUES[k]);
  if(CUES[k]){if(k==='voice')cueSay('Voice on. I will read each step.');else cueBuzz([60])}toast(k==='voice'?(CUES.voice?'Each step will be read aloud':'Voice off'):(CUES.buzz?'The phone will buzz at each step':'Vibrate off'))});
function cueSay(t){if(!CUES.voice||!t)return;const c=plugin('Cues');if(c&&c.speak){c.speak({text:t}).catch(()=>{});return}
  try{const s=window.speechSynthesis;if(!s||!window.SpeechSynthesisUtterance)return;s.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=1.05;s.speak(u)}catch(e){}}
// A light tap under the finger for a choice made (a rating), whatever the timer's own cue settings.
// A short success feel (two light taps) for things done: a brew saved, a bag finished, a trophy earned.
// The web's vibration only after a first tap (before that the browser refuses and logs a warning).
const webBuzz=p=>{try{if(navigator.vibrate&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))navigator.vibrate(p)}catch(e){}};
function okBuzz(p){try{if(RM())return;p=p||[10,45,16];const c=plugin('Cues');if(c&&c.vibrate){c.vibrate({pattern:p}).catch(()=>{});return}webBuzz(p)}catch(e){}}
function tapBuzz(){try{if(RM())return;const c=plugin('Cues');if(c&&c.vibrate){c.vibrate({pattern:[12]}).catch(()=>{});return}webBuzz(12)}catch(e){}}
function cueBuzz(p){if(!CUES.buzz)return;const c=plugin('Cues');if(c&&c.vibrate){c.vibrate({pattern:p}).catch(()=>{});return}try{webBuzz(p)}catch(e){}}
// A step as it's said: "pour 60g (to 120g)" → "Pour 60 grams, to 120 grams."
function cueText(s){let t=String(s||'').replace(/^\s*\d+:\d\d\s*/,'').replace(/\((to|until)\s+(\d+)\s?g\)/gi,', $1 $2 grams').replace(/(\d+)\s?g\b/g,'$1 grams').replace(/(\d+)\s?°C/g,'$1 degrees').replace(/\s+/g,' ').replace(/ ,/g,',').trim();
  return t?t.charAt(0).toUpperCase()+t.slice(1).replace(/[.;]?$/,'.'):''}
function cueStep(e,next){if(!e)return;cueBuzz([120,70,120]);cueSay(cueText(e.s))}
function beep(soft){if(!TM.ctx)return;try{const o=TM.ctx.createOscillator(),g=TM.ctx.createGain();o.frequency.value=soft?660:880;g.gain.setValueAtTime(.001,TM.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.25,TM.ctx.currentTime+.02);g.gain.exponentialRampToValueAtTime(.001,TM.ctx.currentTime+.35);o.connect(g).connect(TM.ctx.destination);o.start();o.stop(TM.ctx.currentTime+.4)}catch(e){}if(navigator.vibrate)navigator.vibrate(120)}
// Holds the clock has moved past (Next, a tap in the list) count as done; one exactly where it stops still holds.
function tmPassed(){TM.ev.forEach((e,i)=>{if(e.h&&e.t<TM.el-0.01)TM.held.add(i);else if(e.h&&e.t>TM.el)TM.held.delete(i)})}
function tmHold(i){const e=TM.ev[i];if(valveOf(e.s))okBuzz([70,60,70,60,70]);clearInterval(TM.iv);TM.iv=null;TM.run=false;TM.hold=i;TM.el=e.t;TM.lastIdx=i;$('tm-card').classList.add('hold');setPlay();
  replay(document.querySelector('#timer .tm-ringwrap'),'tm-pulse');beep();cueBuzz([120,70,120]);cueSay(cueText(e.s)+' Tap next when it\u2019s done.');paint();tmWidget()}
function tmGoOn(){if(TM.hold==null)return;TM.held.add(TM.hold);TM.hold=null;$('tm-card').classList.remove('hold');TM.run=true;TM.t0=performance.now()-TM.el*1000;clearInterval(TM.iv);TM.iv=setInterval(tick,200);setPlay();wake(true);tick();tmWidget()}
function tick(){TM.el=(performance.now()-TM.t0)/1000;{const hi=TM.ev.findIndex((e,i)=>e.h&&!TM.held.has(i)&&e.t<=TM.el);if(hi>=0){tmHold(hi);return}}if(TM.el>=TM.total){TM.el=TM.total;finishBrew();return}paint()}
// The end of a brew, on time or early: the clock stops where you are and the cup is yours.
const TMI=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
// The Quick brew widget, the lock-screen notification and the status-bar chip follow a running brew (Android; see
// BrewTimer.java): the recipe, a clock the phone keeps itself, the step now and the next, and every step's time, so the
// phone can carry on (and run its pause and next-step buttons) while the app is closed. Sent when the timer starts,
// pauses, moves to a new step, finishes or closes.
let TM_QUIET=false;
const tmSteps=ev=>ev.filter(e=>e.t>=0).map(e=>[Math.round(e.t*1000),capS(stepTxt(e.s))]);
// What the timer was opened with (dose, water, steps, grind), so a brew left running can be reopened the same way.
function tmPlan(){const p=TM&&TM.p;if(!p)return'';try{return JSON.stringify({r:{dose:p.r&&p.r.dose},water:p.water,steps:p.steps,grinder:p.grinder,set:p.set,temp:p.temp,brewer:p.brewer||p.st&&p.st.brewer,bean:p.bean})}catch(e){return''}}
function tmWidget(){const w=plugin('Widget');if(!w||!w.timer||!TM||TM_QUIET)return;try{
  const r=TM.r||RECIPES[TM.idx]||{},el=TM.run?(performance.now()-TM.t0)/1000:TM.el;let cur=-1;TM.ev.forEach((e,i)=>{if(e.t>=0&&e.t<=el)cur=i});
  const nx=TM.ev.find(e=>e.t>el),txt=e=>capS(stepTxt(e.s));
  const state=TM.closed?'stop':TM.fin?'done':TM.run?'run':el>0?'pause':'stop';
  w.timer({state,name:r.name||'Brew',key:RECIPES[TM.idx]?rkey(RECIPES[TM.idx]):'',elapsed:Math.round(el*1000),total:Math.round(TM.total*1000),
    live:TLIVE,step:cur>=0?txt(TM.ev[cur]):'Get ready',next:nx?'Next at '+mmss(nx.t)+': '+txt(nx):'Last step',steps:tmSteps(TM.ev),plan:tmPlan()}).catch(()=>{})}catch(e){}}
// A button on the notification or the widget changed the brew while the timer is open: the timer follows.
function tmSync(n){if(!n||!TM||TM.closed||!$('timer').open||!TM.total)return;const el=clamp((+n.elapsed||0)/1000,0,TM.total);
  if(n.state==='done'){if(!TM.fin){TM.el=el;if(TM.run)TM.t0=performance.now()-el*1000;finishBrew()}return}
  if(n.state==='stop'){clearInterval(TM.iv);TM.run=false;wake(false);if(TM.fin&&TM.again){TM.cup=null;$('tm-card').classList.remove('fin')}TM.fin=false;TM.el=0;TM.hold=null;TM.held=new Set();$('tm-card').classList.remove('hold');TM.lastIdx=-1;TM.lastWarn=-1;setPlay();paint();return}
  if(n.state==='run'&&TM.fin&&TM.again){TM.again();return}
  TM.fin=false;TM.el=el;
  // The phone's own clock doesn't stop at a hold: play there carries on, and holds it ran past count as done.
  if(TM.hold!=null&&n.state==='run'){TM.held.add(TM.hold);TM.hold=null;$('tm-card').classList.remove('hold')}tmPassed();
  if(n.state==='run'){TM.t0=performance.now()-el*1000;if(!TM.run){TM.run=true;clearInterval(TM.iv);TM.iv=setInterval(tick,200);wake(true)}setPlay();tick();return}
  if(n.state==='pause'){if(TM.run){clearInterval(TM.iv);TM.run=false;wake(false)}setPlay();paint()}}
// A brew running on the phone with no timer open (the app was closed, or it was started from the widget): the timer
// opens on it, where it is. Tapping the notification or the widget lands here.
async function tmResume(cold){const w=plugin('Widget');if(!w||!w.timerState)return false;if(TM&&!TM.closed&&$('timer').open)return true;
  let n;try{n=await w.timerState()}catch(e){return false}if(!n||!(cold?['run','pause']:['run','pause','done']).includes(n.state))return false;
  const i=n.key?rByKey(n.key):-1;if(i<0)return false;let p;try{p=n.plan?JSON.parse(n.plan):undefined}catch(e){}if(p&&!(p.r&&p.r.dose))p=undefined;
  showTab('recipes');TM_QUIET=true;try{openTimerNow(i,p);tmSync(n)}finally{TM_QUIET=false}return true}
// The first brew timer you start asks once for notifications, so the brew can show on the lock screen and status bar.
async function tmNotePerm(){const ln=plugin('LocalNotifications');if(!ln||!plugin('Widget'))return;try{if(localStorage.getItem('bb-tmperm'))return;const p=await ln.checkPermissions();
  if(p.display==='granted')return;localStorage.setItem('bb-tmperm','1');if(String(p.display).startsWith('prompt')){const r=await ln.requestPermissions();if(r.display==='granted')tmWidget()}}catch(e){}}
setTimeout(()=>{const w=plugin('Widget');if(w&&w.addListener)try{w.addListener('timer',n=>tmSync(n))}catch(e){}},0);
function finishBrew(){if(TM.fin)return;if(TM.run){cueSay('Brew complete. Enjoy your coffee.');cueBuzz([220,120,220])}if(TM.run)TM.el=Math.min(TM.total,(performance.now()-TM.t0)/1000);clearInterval(TM.iv);TM.run=false;TM.fin=true;wake(false);tmWidget();
  setPlay();paint();$('tm-arc').setAttribute('stroke-dashoffset','0');$('tm-big').textContent=mmss(TM.el);$('tm-card').classList.remove('warn');
  $('tm-list').querySelectorAll('li').forEach(li=>{li.classList.remove('cur');li.classList.add('done')});done();beep();beans(26)}
/* Quick log, at the end of a brew: how many beans and a flavour or two, saved in one tap. The full form (Log this
   brew) stays for everything else, and opens on this entry once it's kept. */
// The notes to tap after a brew are the coffee's own, as on its bag and in that order; only when the bag names fewer
// than three are they topped up with what the cup is likely to taste of (variety, process, roast, past brews).
// The flavours on the finish card are the coffee's own, as the bag puts them ("Plum jam", "Dark chocolate"), not
// guesses: the app's likely notes for the origin and process only show when the bag has none. Each is saved as its
// nearest note on the flavour wheel (noteLeaf).
function bagNotes(s){const seen=new Set();return String(s||'').split(/\s*(?:[,;·\/&+|]|\band\b|\bwith\b)\s*/i).map(x=>x.replace(/^[\s.\-–]+|[\s.\-–]+$/g,'')).filter(x=>x&&x.length<40&&!seen.has(fold(x))&&seen.add(fold(x)))}
// A bag's note on the wheel: the whole phrase, else its longest part that is one (the first word winning a tie, so
// "Plum jam" is plum and "Strawberry jam" strawberry), trying plurals and the usual stand-ins (berries, cacao…).
function noteLeaf(w){if(!bbReady(()=>tnLeaf))return null;const one=x=>{const k=fold(x);const a=CUP_ALIAS[k];return tnLeaf(a||x)||(/ies$/.test(k)?tnLeaf(x.slice(0,-3)+'y'):/s$/.test(k)?tnLeaf(x.slice(0,-1)):null)||(/y$/.test(k)&&k.length>4?tnLeaf(x.slice(0,-1)):null)};
  const ws=String(w).trim().split(/\s+/);for(let n=ws.length;n>=1;n--)for(let i=0;i+n<=ws.length;i++){const l=one(ws.slice(i,i+n).join(' '));if(l)return l}return null}
function quickNotes(){const p=TM.p;let own=[];try{
    const id=(p&&p.bean)||(S.bean&&S.bean.id),gb=id&&window.BEANS_OK?beanById(id):null;
    if(gb&&gb.flavours)own=bagNotes(gb.flavours).filter(w=>noteLeaf(w));
    if(!own.length&&p&&'bean' in p)own=cupNotes(S,compute(S)).filter(w=>noteLeaf(w))}catch(e){}
  const seen=new Set(),out=[];for(const w of own){const l=noteLeaf(w),k=l?l.id:fold(w);if(!seen.has(k)){seen.add(k);out.push(w)}}return out.slice(0,6)}
const capW=w=>w?w.charAt(0).toUpperCase()+w.slice(1):w;
function quickLogBox(){const box=document.createElement('div');box.className='tm-quick';let st=0;const fl=new Set(),notes=quickNotes();let more=[];
  box.innerHTML='<p class="tm-dq">Rate this cup</p><div class="tm-qstars" role="radiogroup" aria-label="Rating">'+[1,2,3,4,5].map(n=>'<button type="button" data-qs="'+n+'" role="radio" aria-checked="false" aria-label="'+n+' bean'+(n>1?'s':'')+', '+STARW[n]+'">'+RB_SVG+'</button>').join('')+'</div>'+
    // The coffee's likely notes to tap, and More for anything else, from the flavour wheel.
    '<div class="tm-qfl" role="group" aria-label="What you taste">'+notes.map(w=>{const l=noteLeaf(w);return '<button type="button" class="chip npill" data-qf="'+esc(w)+'" aria-pressed="false">'+npD(l&&l.c||tnColor(w))+esc(capW(w))+'</button>'}).join('')+
      '<span class="tm-qmore"></span><button type="button" class="chip npill tm-qadd" id="tm-qadd" style="--nc:#A8662A"><i class="np-d" aria-hidden="true">'+lIc('plus')+'</i>More</button></div>';
  // No save button of its own: the tick under the card saves what's picked here (see tmQuickSave).
  TM.qget=()=>({st,fl:[...fl],more});
  box.onclick=e=>{const q=e.target.closest('[data-qs]');if(q){st=+q.dataset.qs;box.querySelectorAll('[data-qs]').forEach(b=>{b.classList.toggle('lit',+b.dataset.qs<=st);b.setAttribute('aria-checked',b===q)});tapBuzz();return}
    if(e.target.closest('#tm-qadd')){openNotesPicker(null,{pre:more,done:fl2=>{more=fl2;box.querySelector('.tm-qmore').innerHTML=more.map(([id])=>{const n=FW.byId[id];return n?'<span class="chip npill on" style="--fc:'+n.c+'">'+npD(n.c)+esc(npCap(n.n))+'</span>':''}).join('')}});return}
    const f=e.target.closest('[data-qf]');if(f){const w=f.dataset.qf;fl.has(w)?fl.delete(w):fl.add(w);f.setAttribute('aria-pressed',fl.has(w));tapBuzz();return}
  };
  $('tm-next').appendChild(box)}
// The tick after a brew: a rating or flavours picked on the card are saved to the log straight away (the timer closes,
// and Open shows the entry to add more). With nothing picked it opens the log form instead (false).
function tmQuickSave(){const q=TM.qget&&TM.qget();if(!q||TM.qlog||(!q.st&&!q.fl.length&&!q.more.length))return false;
  const en=quickLog(q.st,q.fl,q.more);if(!en)return false;TM.qlog=en;$('timer').close();
  toastAct('Saved to your brew log','Open',()=>{NAV_FORCE='push';showTab('log');editBrew(en)});return true}
function quickLog(stars,notes,more){const r=TM.r||RECIPES[TM.idx],p=TM.p,fromDial=p&&'bean' in p;if(!r)return null;
  const e={id:uid(),ts:Date.now(),date:new Date().toLocaleDateString(),coffee:'',settings:'',stars,pred:'',notes:'',brewer:''};
  if(fromDial){const dp=dialPlan();e.settings=dialLine(dp);e.brewer=S.brewer;e.pred=verdict(compute(S).D)[0];e.snap=brewSnap();if(S.bean){const cb0=S.bean.id&&window.BEANS_OK&&beanById(S.bean.id);e.coffee=cb0?beanTitle(cb0):S.bean.name||''}}
  else{const dz=p?p.r.dose:r.dose,w=p?p.water:r.water,t=p?p.temp:r.temp;e.settings=r.name+', '+dz+'g : '+w+'g'+(t?', '+t+'°C':'');e.brewer=r.b;
    // A recipe brewed from its page keeps what it was brewed with too (the grinder you'd use for it, at its setting), and
    // the coffee picked on the Brew page, so its stack, its best brew and the next suggestion know about it.
    const b=(p&&p.brewer)||r.b,g=p&&p.grinder||MYG.find(x=>canGrind(x,b)),v=g?(p&&p.set&&p.set[g]!=null?p.set[g]:settingFor(g,b,r.off||0)):null,sa=steepAt(r.steps),ev=parseSteps(r.steps),bi=ev.findIndex(x=>x.t>=0&&stepKind(x.s)==='bloom'),nb=bi>=0?ev.slice(bi+1).find(x=>x.t>ev[bi].t):null;
    e.snap={b,bl:nb?nb.t-ev[bi].t:0,g:g||'',c:v,t:t||0,ra:dz&&w?+(w/dz).toFixed(1):0,dose:dz,water:w,rec:r.name,rk:rkey(r),st:sa?sa.end-sa.start:0,steps:r.steps.slice(0,14),bean:S.bean?Object.assign({},S.bean):null};
    if(S.bean){const cb0=S.bean.id&&window.BEANS_OK&&beanById(S.bean.id);e.coffee=cb0?beanTitle(cb0):S.bean.name||''}}
  // How long it really took, from Start to the end (waiting steps included).
  if(TM.el>0)e.secs=Math.round(TM.el);
  // How it tasted (Sour, Balanced, Bitter), answered on the finish card, stays with the brew.
  if(TM.tasteRec&&TM.tasteRec.taste)e.taste=TM.tasteRec.taste;
  const fl=notes.map(w=>{const n=noteLeaf(w);return n&&[n.id,3]}).filter(Boolean);for(const [id,v] of more||[])if(!fl.some(x=>x[0]===id))fl.push([id,v]);if(fl.length)e.fl=fl;
  const cb=e.snap&&e.snap.bean&&e.snap.bean.id,cid=cb&&lastCupFor(cb);if(cid){e.cup=cid;LAST_CUP=null}
  if(GROUP)e.by=ME;LOG.unshift(e);justSaved(e.id);save('bb-log',LOG);wRefresh();if(window.BEANS_OK)try{reschedule()}catch(x){}okBuzz();planRated(stars);
  if(window.BEANS_OK){const gb=cb&&beanById(cb);if(gb&&!gb.tried){gb.tried=todayISO();saveBeans()}checkTrophies()}queue('put',e.id,e);renderLog();return e}
// A thank-you to end on: the brew time against the recipe's, and a line to go with the cup.
const TM_THANKS=['Enjoy it while it’s warm.','Take the first sip slowly: it changes as it cools.','Smell it before you sip. That’s half the flavour.','Good coffee, made by you.','Sit down with it. You earned this one.'];
function done(){const r=TM.r||RECIPES[TM.idx],d=Math.floor(TM.el)-Math.floor(TM.total),bean=S.bean&&S.bean.name;
  const when=Math.abs(d)<5?'Right on the recipe’s time':d<0?mmss(-d)+' ahead of the recipe’s '+mmss(TM.total):mmss(d)+' over the recipe’s '+mmss(TM.total),onTime=Math.abs(d)<5;
  // A brew that ends on a waiting step (Open the valve, then it drains) drops that step's look: no flip icon, no wait.
  TM.hold=null;{const c=$('tm-card');c.classList.remove('hold');const v=c.querySelector('.tm-vflip');if(v)v.remove()}
  $('tm-card').classList.add('fin');$('tm-step').textContent='Brew complete';tmGauge(null);
  // The finished card's head: a "Brew complete" pill, the timer's ring closed with your time in it, the thank-you, and
  // how the time compared to the recipe's as a pill (green when on it).
  // The finished card's head: the dial above has your time; here a "Brew complete" pill, the recipe and coffee, and
  // how the time compared to the recipe's.
  {const o=$('tm-of');if(o)o.textContent='Brew complete';const g=$('tm-big');if(g)g.textContent=mmss(TM.el)}
  $('tm-now').innerHTML='<b class="tm-thank">'+esc(bean||rTitle(r))+'</b>'+(bean?'<span class="tm-thsub">'+esc(rTitle(r))+'</span>':'')+
    // Your time against the recipe's, as one two-part chip: the verdict (on time, early, over) and the recipe's time.
    '<span class="tm-onp'+(onTime?' ok':'')+'" role="note" aria-label="'+esc(when)+'"><span class="tm-onl">'+TMI(onTime?'M5 12.5l4.5 4.5L19 7.5':'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2')+(onTime?'On time':d<0?mmss(-d)+' early':mmss(d)+' over')+'</span><span class="tm-onr">Recipe '+mmss(TM.total)+'</span></span>'+
    (()=>{const p=TM.p,b=(p&&(p.brewer||p.st&&p.st.brewer))||r.b,g=p&&p.grinder||MYG.find(x=>canGrind(x,b)),v=g&&(p&&p.set&&p.set[g]!=null?p.set[g]:settingFor(g,b,r.off||0)),
      dz=p&&p.r?p.r.dose:r.dose,wt=p?p.water:r.water,tp=+(p?p.temp:r.temp)||0;
      const cells=[dz?['Coffee',gfmt(dz)+' g']:null,wt?['Water',gfmt(wt)+' g']:null,g&&v!=null?['Grind',dial(g,v)]:null,tp?['Heat',tp+'°C']:null].filter(Boolean);
      // Each figure as a machine shows it: the number large with its unit small and raised, the label under it.
      const fig=x=>{const m=/^([\d.,:]+)\s*(.*)$/.exec(String(x));return m?esc(m[1])+(m[2]?'<sup>'+esc(m[2])+'</sup>':''):esc(String(x))};
      return '<span class="tm-nb tm-yb" hidden><span class="tm-nbg">'+cells.map(([l,x])=>'<span class="tm-nbc"><small>'+l+'</small><b>'+fig(x)+'</b></span>').join('')+'</span></span>'})();
  $('tm-barfill').style.transform='none';
  // No buttons of its own: the tick under it logs the brew and the play button brews again (two more round buttons here
  // said the same thing twice).
  $('tm-next').innerHTML='';TM.qlog=null;quickLogBox();
  // Brewed from the dial-in with a coffee from the gallery: this cup comes off its bag (once, however the brew ends).
  const gb=TM.p&&TM.p.bean&&window.BEANS_OK?beanById(TM.p.bean):null,dz=TM.p&&TM.p.r&&+TM.p.r.dose;
  // A brew ended in its first 20 seconds was most likely started by mistake, so it isn't counted.
  if(gb&&dz>0&&!TM.cup&&TM.el>=20&&gramsLeft(gb)!=null){TM.cup={bean:gb.id,id:takeCup(gb,dz)};LAST_CUP=Object.assign({ts:Date.now()},TM.cup)}
  if(gb&&TM.cup){const bag=document.createElement('div');bag.className='tm-bag';const draw=()=>{const g=gramsLeft(gb);// The bag as a row: its icon on a disc, the coffee and what came off it, Undo on the right.
      bag.innerHTML='<i class="tm-bgi" aria-hidden="true">'+svgI('M6 8.5h12l-1 11.5H7L6 8.5z M9.2 8.5V7a2.8 2.8 0 0 1 5.6 0v1.5')+'</i><span class="tm-bgt"><b>'+esc(beanTitle(gb))+'</b><small>'+(TM.cup?gfmt(dz)+'&nbsp;g off your bag · '+(g?g+'&nbsp;g left':'bag empty'):'Not taken off the bag')+'</small></span>'+(TM.cup?'<button type="button" class="linkbtn" id="tm-bagundo">Undo</button>':'');
      const u=bag.querySelector('#tm-bagundo');if(u)u.onclick=()=>{untakeCup(gb,TM.cup.id);if(LAST_CUP&&LAST_CUP.id===TM.cup.id)LAST_CUP=null;TM.cup=null;draw();if(window.BEANS_OK)renderBeans()}};draw();($('tm-now')||$('tm-next')).append(bag);if(window.BEANS_OK)renderBeans()}
  // From the dial-in, the log is filled in from the dial-in itself: the coffee, the full settings and the cup.
  TM.log=()=>{const p=TM.p,B=BREWERS[r.b];LTASTE=TM.tasteRec&&TM.tasteRec.taste||null;$('timer').close();
    // Already kept with the quick rating: the log opens on that entry, to add the rest.
    if(TM.qlog){const q=TM.qlog;setTimeout(()=>{NAV_FORCE='push';showTab('log');editBrew(q)},250);return}if(p&&'bean' in p){setTimeout(()=>$('tolog').click(),250);return}setTimeout(()=>{NAV_FORCE='push';showTab('log');openLogForm(false);$('l-settings').value=r.name+', '+(p?p.r.dose:r.dose)+'g : '+(p?p.water:r.water)+'g'+((p?p.temp:r.temp)?', '+(p?p.temp:r.temp)+'°C':'');$('l-settings').dataset.brewer=r.b;renderLSet();if(!MQ('(pointer: coarse)'))setTimeout(()=>$('l-coffee').focus({preventScroll:true}),480)},250)};
  TM.again=()=>{TM.el=0;TM.lastIdx=-1;TM.lastWarn=-1;tmUnfinish();paint();$('tm-go').click()};TM.dd=null;TM.tasteDraw=null;drawCheck();tasteCheck();tmOrganize();
  // Finished early by a tap: that tap is when the drawdown ended, so the nearest answer is already picked.
  if(d<=-8){const opt=[-30,-15].reduce((a,b)=>Math.abs(b-d)<Math.abs(a-d)?b:a),bt=document.querySelector('.tm-dseg [data-dd="'+opt+'"]');if(bt)bt.click()}}
// How long the drawdown took is the most reliable grind signal there is: a dripper that finishes early wants a finer
// grind, one that runs long a coarser one. About 35 s of drawdown is one recipe step of grind size (about 7 ZP6 clicks),
// so the answer becomes an exact setting on your grinder, and you can keep it as your setting for this brewer.
const DRAW_S=35;
/* The dial-in helper: after a brew, how it tasted. Sour is under-extracted (a finer grind and hotter water pull out
   more), bitter is over-extracted (coarser and cooler); with the drawdown answer above, the grind follows the drawdown
   and the taste sets the water. The suggestion is an exact setting on your grinder, and it can be kept with the coffee:
   its page and the dial-in show it the next time you brew it. Balanced keeps what you did as what worked. */
const TASTE_DS=40;
// The timer's answer on its way to the log form (Log this brew), saved with the entry.
var LTASTE=null;
const TASTEW={sour:'Sour',good:'Balanced',bitter:'Bitter',weak:'Weak',strong:'Strong'};
let DIALNEXT=(()=>{const o=load('bb-dialnext',{});return o&&typeof o==='object'&&!Array.isArray(o)?o:{}})();
// Grind memory: what a coffee was last brewed at (its newest logged brew with a grind), so the Brew page can offer it.
// A reset on the coffee's page ({reset:time} in its place) forgets the brews before it.
// With a brewer, only the brews on that brewer count: a Switch and a V60 want different grinds for the same bag.
function lastBrewFor(id,brewer){if(!id)return null;const x=DIALNEXT[id],r=x&&x.reset||0,cb=brewer&&CANONB(brewer);
  const l=LOG.find(l=>l&&l.snap&&l.snap.bean&&l.snap.bean.id===id&&l.snap.g&&l.snap.c!=null&&(+l.ts||0)>r&&(!cb||CANONB(l.snap.b)===cb));
  return l?{g:l.snap.g,set:l.snap.c,temp:l.snap.t,brewer:l.snap.b,at:l.ts}:null}
// Picking a coffee on the Brew page sets what you saved for it after its last brew (from how it tasted), else what you
// last brewed it at: the grinder and setting and the water, on the brewer you have chosen (a coffee never changes the
// brewer: only its brews on that brewer count). Quietly: nothing is shown.
function memApply(id){return memApplyBrewer(id,S.brewer)}
function dialNextFor(id,brewer){const x=id&&DIALNEXT[id];if(!(x&&typeof x==='object'))return null;if(!brewer)return x.g?x:null;
  const cb=CANONB(brewer),y=x.by&&x.by[cb];return y&&y.g?y:x.g&&(!x.brewer||CANONB(x.brewer)===cb)?x:null}
// Changing the brewer with a coffee picked (or picking a coffee): where to start for this coffee on that brewer, your
// best brew of it when the last was worse, else the last cup's suggestion, else the last brew (smartStart). The grind,
// the water, and the ratio and steep when they were part of it; the Brew page says where they came from (S.memFrom).
function memApplyBrewer(id,b){const y=smartStart(id,b)||brewerStart(b);if(!y||!y.g||!GRINDERS[y.g]||!MYG.includes(y.g)||y.set==null||!canGrind(y.g,b))return false;
  S.grinder=y.g;S.setting=roundG(y.g,y.set);const B=BREWERS[b];if(y.temp&&B){const T=B.temp;S.temp=clamp(y.temp,T.min,T.max)}
  if(y.ra&&y.ra>=8&&y.ra<=20)S.ratio=+(+y.ra).toFixed(1);if(y.st&&y.recipe&&S.rec!=null&&RECIPES[S.rec]&&RECIPES[S.rec].name===y.recipe){S.steep=y.st;S.steepRec=S.rec}
  S.memFrom={id,src:y.src,stars:y.stars||0,at:y.at||0,g:S.grinder,set:S.setting,temp:S.temp,ra:y.ra?S.ratio:0,why:y.why||'',taste:y.taste||'',what:y.what||'',b,coffee:y.coffee||''};return true}
const grindMem=id=>!!(dialNextFor(id)||lastBrewFor(id));
function tasteCheck(){const p=TM.p,r=TM.r||RECIPES[TM.idx],b=(p&&(p.brewer||p.st&&p.st.brewer))||r.b,B=BREWERS[b];if(!B)return;
  const g=p&&p.grinder||MYG.find(x=>canGrind(x,b)),v=g&&(p&&p.set&&p.set[g]!=null?p.set[g]:settingFor(g,b,r.off||0)),t0=+(p?p.temp:r.temp)||0;
  const dz=p?p.r.dose:r.dose,wt=p?p.water:r.water,ra0=dz&&wt?+(wt/dz).toFixed(1):0,sa=steepAt(r.steps),st0=sa?sa.end-sa.start:0;
  const beanId=p&&p.bean||S.bean&&S.bean.id||'',gb=beanId&&window.BEANS_OK?beanById(beanId):null;let taste=null,body=null;
  // What was suggested before this cup (to try the next thing if the same problem comes back).
  const prev=gb?dialNextFor(gb.id,b):null;
  const box=document.createElement('div');box.className='tm-taste';
  box.innerHTML='<p class="tm-dq">How did it taste?</p><div class="seg tm-tseg" role="group" aria-label="How it tasted"><button type="button" data-tt="sour" aria-pressed="false">Sour</button><button type="button" data-tt="good" aria-pressed="false">Balanced</button><button type="button" data-tt="bitter" aria-pressed="false">Bitter</button></div>'+
    '<div class="seg tm-tseg tm-bseg" role="group" aria-label="How strong"><button type="button" data-tb="weak" aria-pressed="false">Weak</button><button type="button" data-tb="ok" aria-pressed="false">Just right</button><button type="button" data-tb="strong" aria-pressed="false">Strong</button></div>'+
    '<p class="tm-why" aria-live="polite"></p>';
  // The two rows as one map, as a coffee machine's taste pad: sour to bitter across, weak to strong up; tap or drag the
  // dot and it answers both rows (they stay for screen readers and keyboards).
  {const pad=document.createElement('div');pad.className='tm-pad';pad.setAttribute('aria-hidden','true');
    pad.innerHTML='<svg class="tm-bub" viewBox="0 0 118 100" aria-hidden="true"><path/></svg><i class="tm-pl t">Strong</i><i class="tm-pl b">Weak</i><i class="tm-pl l">Sour</i><i class="tm-pl r">Bitter</i><span class="tm-pg"><span class="tm-pd"></span></span>';
    box.querySelector('.tm-tseg').before(pad);const dot=pad.querySelector('.tm-pd'),TT=['sour','good','bitter'],TB=['strong','ok','weak'];
    // The puck is a bubble: its edge leans out toward the dot and gives a little on the far side, so the dot always sits
    // inside it, and it eases into each new shape (follows the finger while dragging). Fourteen points round an oval,
    // joined as a smooth closed curve; the path keeps the same pieces so the browser can ease between shapes.
    const bp=pad.querySelector('.tm-bub path'),WOB=[1,.97,1.02,.99,1.03,.98,1,1.02,.97,1.01,.99,1.03,.98,1],N=WOB.length;
    const bub=(fx,fy)=>{const cx=59,cy=50,dx=(.31+.38*fx)*118-cx,dy=(.27+.46*fy)*100-cy,D=Math.hypot(dx,dy),ph=Math.atan2(dy,dx),pts=[];
      for(let i=0;i<N;i++){const a=i/N*2*Math.PI-Math.PI/2,da=Math.atan2(Math.sin(a-ph),Math.cos(a-ph)),near=Math.exp(-da*da/.4),far=Math.exp(-((Math.PI-Math.abs(da))**2)/.8);
        let r=WOB[i]/Math.hypot(Math.cos(a)/42,Math.sin(a)/39);r+=(Math.max(0,D+11-r)+D*.42)*near-D*.2*far;
        // Kept clear of the four words round the edge.
        const c=Math.cos(a),sn=Math.sin(a);r=Math.min(r,c?Math.abs(50/c):r,sn?Math.abs(43/sn):r);pts.push([cx+r*c,cy+r*sn])}
      const f=n=>n.toFixed(1);let d='M'+f(pts[0][0])+' '+f(pts[0][1]);
      for(let i=0;i<N;i++){const p0=pts[(i+N-1)%N],p1=pts[i],p2=pts[(i+1)%N],p3=pts[(i+2)%N];d+='C'+[p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6,p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6,p2[0],p2[1]].map(f).join(' ')}
      d+='Z';bp.setAttribute('d',d);bp.style.d='path("'+d+'")'};
    const sync=()=>{const a=box.querySelector('[data-tt][aria-pressed="true"]'),c=box.querySelector('[data-tb][aria-pressed="true"]');pad.classList.toggle('set',!!(a||c));
      if(!pad.classList.contains('drag')){const x=a?TT.indexOf(a.dataset.tt)/2:.5,y=c?TB.indexOf(c.dataset.tb)/2:.5;dot.style.cssText='left:'+x*100+'%;top:'+y*100+'%';bub(x,y)}};
    const at=e=>{const r=pad.querySelector('.tm-pg').getBoundingClientRect();return[clamp((e.clientX-r.left)/r.width,0,1),clamp((e.clientY-r.top)/r.height,0,1)]};
    const pick=(x,y)=>{const tt=TT[Math.round(x*2)],tb=TB[Math.round(y*2)];for(const[k,v]of[['tt',tt],['tb',tb]]){const b=box.querySelector('[data-'+k+'="'+v+'"]');if(b&&b.getAttribute('aria-pressed')!=='true')b.click()}};
    // A finger on the dot drags it; anywhere else on the pad the page scrolls as usual, and a plain tap (no slide) moves
    // the dot there. A mouse drags from anywhere.
    const end=()=>{pad.onpointermove=pad.onpointerup=pad.onpointercancel=null};
    pad.onpointerdown=e=>{if(e.button)return;const grab=e.pointerType==='mouse'||!!e.target.closest('.tm-pd');
      if(!grab){const x0=e.clientX,y0=e.clientY,t0=performance.now();let moved=false;
        pad.onpointermove=ev=>{if(Math.hypot(ev.clientX-x0,ev.clientY-y0)>10)moved=true};pad.onpointercancel=end;
        pad.onpointerup=ev=>{end();if(moved||performance.now()-t0>600)return;const[x,y]=at(ev);pick(x,y);tapBuzz();sync()};return}
      e.preventDefault();try{pad.setPointerCapture(e.pointerId)}catch(_){}pad.classList.add('drag');const mv=ev=>{const[x,y]=at(ev);dot.style.cssText='left:'+x*100+'%;top:'+y*100+'%';bub(x,y)};mv(e);
      pad.onpointermove=mv;pad.onpointerup=ev=>{end();pad.classList.remove('drag');const[x,y]=at(ev);pick(x,y);tapBuzz();sync()};pad.onpointercancel=()=>{end();pad.classList.remove('drag');sync()}};
    box.addEventListener('click',()=>setTimeout(sync,0));sync()}
  $('tm-next').appendChild(box);const whyEl=box.querySelector('.tm-why');
  // One change for next time (tasteNext), kept with the coffee under this brewer and used when you next pick it on the
  // Brew page; the card says what and why. The drawdown answer, when given, is the change (it's the surest signal).
  // Both answers count (see tasteNext): sour or bitter and weak or strong are each a change, together one line.
  const draw=()=>{const dd=TM.dd!=null&&TM.dd!==0;if(!taste&&!body&&!dd){whyEl.textContent='';return}
    const nx=tasteNext({taste:taste||(body?null:'good'),body,g,v,t:t0,ra:ra0,st:st0,prev,dd:dd?TM.dd:0});
    const t=taste&&taste!=='good'?taste:body&&body!=='ok'?body:taste;
    const rec={brewer:b,recipe:r.name,g:g||'',set:nx.set!=null?nx.set:v,temp:nx.temp||t0||0,ra:nx.ra||0,st:nx.st||0,taste:t||'',body:body||'',ch:nx.ch,ch2:nx.ch2||'',what:nx.what||'',why:nx.why,at:todayISO(),ts:Date.now()};TM.tasteRec=rec;
    // Next time, as a card: each change on its own line (what, from → to, which way) with what it does to the cup; then
    // your whole next brew with the changes marked; the reasons; and where it's kept. A cup that needs nothing gets the
    // same card: the settings to brew again.
    {const chg=new Set((nx.items||[]).map(i=>i.k)),cells=[g?['grind','Grind',dial(g,rec.set)]:null,rec.temp?['temp','Heat',rec.temp+'°C']:null,(rec.ra||ra0)?['ratio','Ratio','1:'+(+(rec.ra||ra0).toFixed(1))]:null,st0?['steep','Steep',mmss(rec.st||st0)]:null].filter(Boolean);
      // Your next brew as tiles: each setting's icon on a disc (honey where it changed), the figure large with its unit
      // small and raised, what it is under it.
      const fg=x=>{const m=/^([\d.,:]+)\s*(.*)$/.exec(String(x));return m?esc(m[1])+(m[2]?'<sup>'+esc(m[2])+'</sup>':''):esc(String(x))};
      // Each tile also says what it was and which way it moves (a honey pill), or "same".
      const itm={};(nx.items||[]).forEach(i=>{itm[i.k]=i});
      const grid=cells.length?'<span class="tm-nb"><span class="tm-nbh">Your next brew</span><span class="tm-nbg">'+cells.map(([k,l,v])=>{const it=itm[k],was=it&&String(it.v).split(' → ')[0];
        return '<span class="tm-nbc k-'+k+(chg.has(k)?' on':'')+'"><i aria-hidden="true">'+svgI(NX_ICO[k]||NX_ICO.grind)+'</i><b>'+fg(v)+'</b><small>'+l+'</small>'+(was&&was!==String(it.v)?'<span class="tm-nbw">was '+esc(was)+'</span>':'')+(it?'<em>'+esc(it.note)+'</em>':'<em class="same">same</em>')+'</span>'}).join('')+'</span></span>':'';
      const keep=gb&&rec.g?'<span class="tm-nk">Saved for '+esc(beanTitle(gb))+': the Brew page starts here next time</span>':'';
      const good=!nx.ch&&(taste==='good'||body==='ok')&&!(taste&&taste!=='good')&&!(body&&body!=='ok');
      whyEl.innerHTML=(nx.note?'<span class="tm-nxn">'+esc(nx.note)+'</span>':'')+(nx.ch&&nx.items&&nx.items.length?
        '<span class="tm-nx"><span class="tm-nxh">Next time</span><span class="tm-chgs">'+nx.items.map(i=>'<span class="tm-chg k-'+i.k+'"><span class="tm-ci">'+svgI(NX_ICO[i.k]||ICO.drop)+'</span><span class="tm-cr"><span class="tm-cl">'+esc(i.lab)+'</span><b>'+esc(i.v)+'</b><em>'+esc(i.note)+'</em></span>'+(i.tip?'<span class="tm-ct">'+esc(i.tip)+'</span>':'')+'</span>').join('')+'</span>'+
        grid+(nx.why2&&nx.why2.length?'<span class="tm-nxw">Why: '+nx.why2.map(esc).join(' · ')+'</span>':'')+keep+'</span>'
        :good?'<span class="tm-nx tm-nx-ok"><span class="tm-nxh">Next time</span><span class="tm-nxok">'+esc(nx.why)+'.</span>'+grid+keep+'</span>'
        :nx.ch&&nx.act?'<b>Next time: '+esc(nx.act.charAt(0).toLowerCase()+nx.act.slice(1))+'.</b> '+esc(nx.why):nx.why&&!nx.ch?'<span class="tm-nxok">'+esc(nx.why)+'.</span>':'')}
    if(gb&&rec.g){const o=DIALNEXT[gb.id]||{},by=Object.assign({},o.by||{});by[CANONB(b)]=rec;DIALNEXT[gb.id]=Object.assign({},rec,{by});save('bb-dialnext',DIALNEXT)}
    foldSoon()};
  // Once every question here is answered (the drawdown, when asked, and both taste rows), they fold into one line of
  // your answers, a moment after the last tap, so the card is short again; the suggestion stays. A tap on the line opens
  // them to change one, and they fold again after the next answer.
  const nxt=$('tm-next');let ft=0;
  const foldSoon=()=>{clearTimeout(ft);const dq=nxt.querySelector('.tm-draw');if(!(taste&&body&&(!dq||TM.dd!=null)))return;
    ft=setTimeout(()=>{if(!nxt.isConnected||!box.isConnected)return;let sm=nxt.querySelector('.tm-sum');
      // Your answers as rows, like the Next time card: what, your answer, and what it means; Change on the panel's head.
      const dl=dq&&dq.querySelector('[aria-pressed="true"]'),dd=dl?+dl.dataset.dd:null;
      // Each answer: an icon, what was asked and your answer, and a small scale with where it sat (green in the middle).
      const SV=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
      const rows=[dl?['dd','Drawdown',dd===0?'On time':(dl.getAttribute('aria-label')||dl.textContent),(dd+30)/60,'Early','Late',dd===0,SV('M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M12 9v4l2.5 2 M10 2h4')]:null,
        ['tt','Taste',TASTEW[taste],{sour:0,good:.5,bitter:1}[taste],'Sour','Bitter',taste==='good',SV('M12 3c3.5 4.5 6 7.6 6 10.5a6 6 0 0 1-12 0C6 10.6 8.5 7.5 12 3z')],
        ['tb','Strength',{weak:'Weak',ok:'Just right',strong:'Strong'}[body],{weak:0,ok:.5,strong:1}[body],'Weak','Strong',body==='ok',SV('M5 19v-5 M12 19V9 M19 19V5')]].filter(Boolean);
      if(!sm){sm=document.createElement('button');sm.type='button';sm.className='tm-sum';(dq||box).before(sm);sm.onclick=()=>{nxt.classList.remove('tm-folded');sm.remove()}}
      sm.setAttribute('aria-label','Your answers: '+rows.map(x=>x[1]+' '+x[2]).join(', ')+'. Change them');
      sm.innerHTML='<span class="tm-sum-ed">Change</span>'+rows.map(([k,l,v,x,a,b2,good,ic])=>'<span class="tm-sr k-'+k+(good?' ok':' off')+'"><span class="tm-si">'+ic+'</span><span class="tm-st"><small>'+l+'</small><b>'+esc(v)+'</b></span>'+
        '<span class="tm-sc"><span class="tm-scb"><i style="left:'+(Math.round(x*100))+'%"></i></span><span class="tm-scl"><span>'+a+'</span><span>'+b2+'</span></span></span></span>').join('');
      nxt.classList.add('tm-folded')},900)};
  TM.tasteDraw=draw;
  box.onclick=e=>{const bt=e.target.closest('[data-tt],[data-tb]');if(!bt)return;
    if(bt.dataset.tt){taste=bt.dataset.tt;box.querySelectorAll('[data-tt]').forEach(x=>x.setAttribute('aria-pressed',x===bt))}
    else{body=bt.dataset.tb;box.querySelectorAll('[data-tb]').forEach(x=>x.setAttribute('aria-pressed',x===bt))}draw()}}
// The finished card in three parts: your cup (the rating), "How did it go?" (the drawdown and taste questions in one
// panel, folding to your answers once they're in), then Next time (the suggestion) on its own; the bag line last.
function tmOrganize(){const nx=$('tm-next');if(!nx)return;const d=nx.querySelector(':scope>.tm-draw'),t=nx.querySelector(':scope>.tm-taste');
  if(d||t){const g=document.createElement('section');g.className='tm-how';g.setAttribute('aria-label','How did it go?');g.innerHTML='<p class="tm-sh">How did it go?</p>';(d||t).before(g);if(d)g.append(d);if(t)g.append(t);
    const w=t&&t.querySelector('.tm-why');if(w)g.after(w)}
  const bag=nx.querySelector(':scope>.tm-bag');if(bag)nx.append(bag)}
function drawCheck(){const p=TM.p,r=TM.r||RECIPES[TM.idx],b=(p&&(p.brewer||p.st&&p.st.brewer))||r.b,B=BREWERS[b];
  if(!B||!['Cone dripper','Flat-bottom dripper'].includes(B.type))return;
  const g=p&&p.grinder||MYG.find(x=>canGrind(x,b)),v=p&&p.set&&p.set[g]!=null?p.set[g]:g?settingFor(g,b,r.off||0):null;if(g==null||v==null)return;
  const opts=[[-30,'−30s','30 s early'],[-15,'−15s','15 s early'],[0,'On time','On time'],[15,'+15s','15 s late'],[30,'+30s','30 s late']];
  const box=document.createElement('div');box.className='tm-draw';
  box.innerHTML='<p class="tm-dq">When did the drawdown finish? <small>The recipe aims for <b>'+mmss(TM.total)+'</b></small></p><div class="seg tm-dseg" role="group" aria-label="Drawdown timing">'+opts.map(([d,t,l])=>'<button type="button" data-dd="'+d+'" aria-pressed="false" aria-label="'+l+'"><i aria-hidden="true"></i><b>'+t+'</b><small aria-hidden="true">'+mmss(Math.max(0,TM.total+d))+'</small></button>').join('')+'</div><div class="tm-dleg" aria-hidden="true"><span>Early</span><span>Late</span></div>';
  $('tm-next').appendChild(box);
  box.querySelector('.tm-dseg').onclick=e=>{const bt=e.target.closest('[data-dd]');if(!bt)return;TM.dd=+bt.dataset.dd;if(TM.tasteDraw)TM.tasteDraw();
    box.querySelectorAll('[data-dd]').forEach(x=>x.setAttribute('aria-pressed',x===bt))}}
// The step track: a segment per timed step, the ones done filled, the current one filling with its time (the bar's
// fill moves into it).
function tmSegs(n,k){const bar=document.querySelector('#tm-card .tm-bar'),f=$('tm-barfill');if(!bar||!f||!(n>0))return;
  if(+bar.dataset.n!==n){bar.dataset.n=n;bar.textContent='';for(let i=0;i<n;i++){const s=document.createElement('span');s.className='tm-sg';bar.appendChild(s)}}
  const sg=bar.children;for(let i=0;i<sg.length;i++){sg[i].classList.toggle('done',i<k-1);sg[i].classList.toggle('cur',i===k-1)}
  const host=sg[Math.max(0,k-1)];if(host&&f.parentElement!==host)host.appendChild(f)}
// What the scale should read, as a pour gauge: the reading large, then a rule from empty to the brew's water with what
// is already in (espresso), this pour (honey) and a pin where to stop. Drawn only when it changes.
function tmGauge(pr,cur){let h='';
  if(pr&&pr.to){TM.lv=TM.lv||pourLevels(TM.ev.map(e=>e.s));let prev=pr.add?pr.to-pr.add:0;if(!pr.add)for(let i=cur-1;i>=0;i--){const v=TM.lv[i];if(v&&v.to){prev=v.to;break}}
    const W=Math.max(+((TM.p&&TM.p.water)||(TM.r&&TM.r.water))||0,pr.to,...TM.lv.map(v=>v&&v.to||0)),pc=x=>(Math.max(0,Math.min(1,x/W))*100).toFixed(1)+'%';
    const ad=pr.add||pr.to-prev;
    h='<span class="tm-gv"><b>'+pr.to+'<sup>g</sup></b><small>on the scale</small>'+(ad>0&&ad!==pr.to?'<em>+'+ad+' g</em>':'')+'</span><span class="tm-gauge" style="--a:'+pc(prev)+';--b:'+pc(pr.to)+'"><span class="tm-gr"><i class="tm-gin"></i><i class="tm-gp"></i><i class="tm-gm"></i></span><span class="tm-gl"><span>0</span><span>'+W+' g</span></span></span>'}
  else if(pr&&pr.add)h='<span class="tm-gv"><b>+'+pr.add+'<sup>g</sup></b><small>this pour</small></span>';
  const tg=$('tm-target');if(tg.dataset.k!==h){tg.dataset.k=h;tg.innerHTML=h}}
function paint(){const el=TM.el,C=2*Math.PI*96;$('tm-big').textContent=mmss(el);paintValve(el);
  $('tm-arc').setAttribute('stroke-dashoffset',(C*(1-el/TM.total)).toFixed(1));
  let cur=-1;TM.ev.forEach((e,i)=>{if(e.t>=0&&e.t<=el&&!(e.h&&!TM.held.has(i)&&i!==TM.hold))cur=i});if(TM.hold!=null)cur=TM.hold;
  if(cur!==TM.lastIdx&&TM.run&&cur>=0){replay(document.querySelector('#timer .tm-ringwrap'),'tm-pulse');beep();cueStep(TM.ev[cur],TM.ev[TM.ev.findIndex(e=>e.t>TM.ev[cur].t)]);TM.lastIdx=cur}
  if(TM.wIdx!==cur+':'+TM.run){TM.wIdx=cur+':'+TM.run;tmWidget()}
  const ni=TM.hold!=null?TM.hold+1:TM.ev.findIndex((e,i)=>e.t>el||e.t===el&&i>cur&&e.t>0),next=ni>=0&&ni<TM.ev.length?TM.ev[ni]:null,left=next?next.t-el:TM.total-el;
  // Three soft beeps before the next step, so you can get the kettle ready.
  if(TM.run&&next&&left<=3&&left>0){const w=Math.ceil(left);if(TM.lastWarn!==ni*10+w){TM.lastWarn=ni*10+w;beep(true);cueBuzz([35])}}
  $('tm-list').querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('done',i<cur);li.classList.toggle('cur',i===cur)});
  const sk=$('tm-skip'),last=el>0&&!TM.ev.some(e=>e.t>el+0.5);if(sk&&sk.dataset.last!==String(last)){sk.dataset.last=last;sk.innerHTML=TMI(last?'M5 12.5l4.5 4.5L19 7':'M6 5l9 7-9 7z M18 5v14');sk.setAttribute('aria-label',TM.fin?'Log this brew':last?'Finish brew':'Next step')}if(sk)sk.setAttribute('aria-label',TM.fin?'Log this brew':last?'Finish brew':'Next step');
  const nTimed=TM.ev.filter(e=>e.t>=0).length,stepNo=cur>=0?TM.ev.slice(0,cur+1).filter(e=>e.t>=0).length:0;
  if(TM.hold!=null){const e=TM.ev[TM.hold];$('tm-step').textContent='Your move';$('tm-now').textContent=stepTxt(e.s);tmGauge(null);tmSegs(nTimed,stepNo);$('tm-barfill').style.transform='translateX(-100%)';
    $('tm-next').innerHTML='<span>Tap <b>Next</b> when it\u2019s done</span>'+(next?'<span class="tm-nx">Then: '+esc(stepTxt(next.s))+'</span>':'');$('tm-card').classList.remove('warn');
    $('tm-list').querySelectorAll('li').forEach((li,i)=>{li.classList.toggle('done',i<cur);li.classList.toggle('cur',i===cur)});const sk=$('tm-skip');if(sk){sk.dataset.last='hold';sk.innerHTML=TMI('M5 12.5l4.5 4.5L19 7');sk.setAttribute('aria-label','Done, carry on')}return}
  if(el>0&&el<TM.total||TM.run){const txt=cur>=0?TM.ev[cur].s.replace(/^\s*\d+:\d\d\s*/,''):'Get ready.';let pr=cur>=0?pourOf(TM.ev[cur].s):null;
    // A pour that gives only its amount (the first one) still shows what the scale should read.
    if(pr&&!pr.to&&pr.add&&(TM.ev[cur].s.match(/\d\s?g\b/gi)||[]).length===1){TM.lv=TM.lv||pourLevels(TM.ev.map(e=>e.s));const v=TM.lv[cur];if(v&&v.to)pr={to:v.to,add:v.to===pr.add?null:pr.add}}
    $('tm-step').textContent=cur>=0?'Step '+stepNo+' of '+nTimed:'Starting';$('tm-now').textContent=txt.charAt(0).toUpperCase()+txt.slice(1);
    tmGauge(pr,cur);tmSegs(nTimed,stepNo);
    const from=cur>=0?TM.ev[cur].t:0,span=(next?next.t:TM.total)-from;$('tm-barfill').style.transform='translateX('+((span>0?Math.min(100,(el-from)/span*100):100)-100)+'%)';
    $('tm-next').innerHTML=next?'<span>Next in <b>'+Math.ceil(left)+'s</b></span><span class="tm-nx">'+esc(stepTxt(next.s))+'</span>':'<div class="tm-last"><span>Finishing in <b>'+Math.ceil(left)+'s</b></span><button type="button" class="btn" id="tm-fin">Finish brew</button></div>';
    if(!next)$('tm-fin').onclick=finishBrew;
    $('tm-card').classList.toggle('warn',!!(TM.run&&next&&left<=3))}
  else if(el===0){$('tm-step').textContent='Ready when you are';tmGauge(null);tmSegs(nTimed,0);$('tm-now').textContent='Get your gear ready, then press start.';$('tm-barfill').style.transform='';$('tm-next').innerHTML=TM.ev[0]?'<span class="tm-nx">First: '+esc(stepTxt(TM.ev[0].s))+'</span>':''}}

// The valve, for brewers that have one: in the step card, opposite the step count, Valve closed / Valve open as the
// brew goes. At the moment to flip it, the card shows the valve with its lever turning to where it should go.
// The lever along the pipe is open, across it closed (in the card, CSS turns it there: see .tm-vflip).
const VALVE_SVG=(open,flip)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7.5"/><path class="lv" d="M12 6.5v11"'+(open||flip?'':' transform="rotate(90 12 12)"')+'/></svg>';
function paintValve(el){const b=$('tm-valve');if(!b)return;let i=-1;TM.ev.forEach((e,k)=>{if(e.t>=0&&e.t<=el&&!(e.h&&!TM.held.has(k))&&(TM.hold==null||k<TM.hold))i=k});
  const st=i>=0?TM.ev[i].v:(TM.ev.find(e=>e.v)||{}).v;if(b.dataset.k!==(st||'')){b.dataset.k=st||'';b.hidden=!st;if(st)b.innerHTML=VALVE_SVG(st==='open')+'Valve '+st;b.className='tm-vchip '+st}
  const fl=TM.hold!=null&&valveOf(TM.ev[TM.hold].s),now=$('tm-card');let v=now.querySelector('.tm-vflip');
  if(!fl){if(v)v.remove();return}if(v&&v.dataset.to===fl)return;if(v)v.remove();
  v=document.createElement('span');v.className='tm-vflip '+fl;v.dataset.to=fl;v.innerHTML=VALVE_SVG(fl==='open',true);now.prepend(v)}
/* ================= TABS ================= */
// Heavy tabs are built the first time they are opened, which keeps startup quick.
const LAZY={champs:renderChamps,words:renderWords,wheel:renderWheelTab,flow:renderFlow,gear:buildGear,recipes:renderRecipes,tech:renderTech,process:renderProcesses,variety:renderVarieties,map:buildMap,history:()=>{buildTree()}},BUILT={};
// Explore and More re-render each visit: the word of the day, your counts and the theme can change.
const ALWAYS={explore:()=>renderExplore(),settings:()=>renderSettings(),beans:()=>{if(window.BEANS_OK){renderBeansIfChanged();requestAnimationFrame(()=>setTimeout(()=>loadNear($('beans')),30))}},
  // The Beans row on the dial-in follows the gallery: a coffee added, renamed or removed shows on the next visit.
  dial:()=>{if(window.BEANS_OK){if(beanSync())retuneIfAuto();renderDBean()}renderLastBrew()},
  // The log's coffee card and the bag's notes follow the gallery too.
  // The form's parts are brought up to date as it opens (openLogForm), not on every visit while it's folded away.
  log:()=>{if(LOGL_STALE)renderLogList(1);if(!$('l-form').hidden)logFormFresh()},
  // The countdown stops ticking when you leave the page; coming back starts it again.
  champs:()=>{if(BUILT.champs)renderCountdown()}};
// Pages are built the first time they're opened. So that first tap isn't slow, the rest are built ahead, one per
// idle moment, a few seconds after the app opens (never while it's in the background).
// The last time you touched, typed or scrolled: work done ahead waits for a quiet moment.
// A page is sliding in for this long after a tab change: work that can wait, waits until it's done (a task in the middle
// of the slide is what shows as a stutter).
const SLIDE_MS=450,sliding=()=>performance.now()-NAV_AT<SLIDE_MS;
function afterSlide(fn){const left=SLIDE_MS-(performance.now()-NAV_AT);if(left>0)setTimeout(()=>afterSlide(fn),left+30);else fn()}
let USER_AT=0;for(const ev of ['pointerdown','click','keydown','wheel','touchmove'])addEventListener(ev,()=>{USER_AT=performance.now()},{capture:true,passive:true});
// The page's scroll as of the last scroll event: reading scrollY itself lays out the page if anything changed since.
// Nothing is read here: reading scrollY in a scroll event laid the whole app out whenever the page had just changed
// (going back restores the page's scroll, and its scroll event landed mid-swap: about 80 ms on a phone with a big
// gallery). What needs the scroll reads it when it needs it.
addEventListener('scroll',()=>{USER_AT=performance.now()},{capture:true,passive:true});
// The first coffee or recipe sheet of a visit took about twice as long to open as later ones: the browser laying its
// parts out for the first time. Right after the Beans page is built, one of each is drawn off screen in a quiet moment
// (never shown, nothing saved) and cleared, so the first real one opens like the rest.
let SHEETS_WARM=0;
// One sheet per idle moment (a coffee's page, then a recipe's): both at once was one long stretch a tap could land in.
function warmSheets(){if(SHEETS_WARM>=2)return;const step=SHEETS_WARM++;const d=$('vd');if(!d||d.open)return;const keep=showDlg;
  // Warmed like a real open (vdLite): the first screen is laid out, the rest isn't, so this quiet-moment step stays
  // short and a tap that lands during it isn't held up.
  try{showDlg=()=>{};d.classList.add('warm','vd-lite');
    if(step===0&&window.BEANS_OK&&BEANS.length){openBean(BEANS[0].id);d.offsetHeight}
    if(step===1&&RECIPES.length){openRecipe(0);d.offsetHeight}}catch(e){}
  finally{showDlg=keep;d.classList.remove('warm');if(!d.open)d.classList.remove('vd-lite');if(!d.open){$('vd-in').innerHTML='';delete d.dataset.bean}}}
let EXPLORE_PRE=0;
// A page built while hidden was never styled or laid out (a hidden page skips both), so the first visit did all of it
// on the tap: the stall on a section's first visit. Warming lays a hidden page out once in a quiet moment, still
// unseen (it keeps no height), and a hidden page keeps that layout, so the first visit costs what a later one does.
// A change of look restyles every page, so each is warmed again after one.
const WARM=new Set(),WARMED=new Set();
function warmPage(id){const s=$(id);if(!s||s.classList.contains('on')||WARM.has(id))return false;WARM.add(id);
  // The first photos go in now too (from their small copies already read): put in as the page appeared, they laid it out a second time.
  if(typeof loadImg==='function'&&window.BIMG)[...s.querySelectorAll('[data-bimg]')].slice(0,10).forEach(el=>{if((SMALLPIC(el)?BIMG.peekSmall:BIMG.peekThumb)(el.dataset.bimg)&&!el.closest('dialog'))loadImg(el)});
  // The strips' highlights are placed while it's laid out, so showing the page later moves none of them.
  s.classList.add('warm');try{s.getBoundingClientRect();const l=s.lastElementChild;if(l)l.getBoundingClientRect();if(typeof segBatch==='function'){const g=[...s.querySelectorAll(SEG_SEL)];if(g.length){segBatch(g,true);
    // A strip it couldn't place is in a part drawn only when scrolled near (below the first screen): the first visit
    // leaves it to the check after the slide instead of measuring it in the tap.
    g.forEach(x=>{x._later=!x.classList.contains('has-ind')})}}}finally{s.classList.remove('warm')}return true}
// An intro animation that finished on a hidden page (the flavour wheel's spin-in, built in the background) kept the
// browser drawing 60 frames a second with nothing moving, for as long as the page stayed hidden: on a phone, every
// tap, scroll and slide in the first minute after opening the app competed with it. Animations on hidden pages are
// put at their end and let go, but only where that changes nothing on screen: one whose end look isn't the element's
// own look is kept as it ended.
var SETTLE_T=0;
// One look is pending at a time and asking again doesn't put it off (the background building asks after every step).
function settleSoon(ms){if(SETTLE_T)return;SETTLE_T=setTimeout(()=>{SETTLE_T=0;if(sliding()||performance.now()-USER_AT<600){settleSoon(400);return}settleHidden()},ms||1500)}
// A looping one (an empty page's floating picture) is paused while its page is hidden and goes on when it's shown.
var SETTLE_PAUSED=new Set();
function settleWake(){for(const a of SETTLE_PAUSED){const el=a.effect&&a.effect.target,s=el&&el.closest&&el.closest('main>section');if(!el||!el.isConnected){SETTLE_PAUSED.delete(a);continue}
  if(s&&s.classList.contains('on')){SETTLE_PAUSED.delete(a);try{a.play()}catch(e){}}}}
function settleHidden(){let l;try{l=document.getAnimations()}catch(e){return}const keep=[];let more=false,did=0;
  for(const a of l){if(!a.effect)continue;const el=a.effect.target,s=el&&el.closest&&el.closest('main>section');
    if(!s||s.classList.contains('on')||s.classList.contains('nav-out'))continue;
    // One still playing (an intro on a page built out of sight) is put at its end: it's over before you could open the page.
    if(a.playState==='running'){if(a.effect.getComputedTiming().iterations===Infinity){try{a.pause();SETTLE_PAUSED.add(a);did++}catch(e){}continue}try{a.finish()}catch(e){more=true;continue}}
    if(a.playState!=='finished')continue;const t=a.effect.getComputedTiming().fill;
    if(t==='forwards'||t==='both'){const kf=a.effect.getKeyframes(),f=kf[kf.length-1]||{};keep.push([a,el,a.effect.pseudoElement||null,Object.entries(f).filter(([k])=>!['offset','easing','composite','computedOffset'].includes(k))])}
    a.cancel();did++}
  const same=(k,v,c)=>c===v||(k==='transform'&&v==='none'&&c==='matrix(1, 0, 0, 1, 0, 0)')||(k==='opacity'&&parseFloat(c)===parseFloat(v));
  for(const [a,el,pe,props] of keep){const cs=getComputedStyle(el,pe);if(!props.every(([k,v])=>same(k,v,cs[k])))a.finish()}
  // A pass that found something looks again a little later (a page built out of sight can start a transition after its
  // intro, and a hidden page doesn't say when one ends), until a pass finds nothing. (Listening for every animation and
  // transition event instead made the browser send one for each element when the look changed: light/dark twice as slow.)
  if(more||did)settleSoon(2500)}
function prebuildTabs(){const ids=['recipes','gear','variety','process','map','words','history','flow','wheel','champs','tech'].filter(k=>LAZY[k]);
  // A step only starts in a real idle moment (not one the timeout forced). (The wait has an end: after 6 s a step goes
  // ahead in whatever idle time there is, or the rest would never be built.)
  const idle=window.requestIdleCallback?(f,t0=performance.now())=>requestIdleCallback(d=>{if(!d.didTimeout&&d.timeRemaining()<12&&performance.now()-t0<6000)setTimeout(()=>idle(f,t0),120);else{f();settleSoon()}},{timeout:6000}):f=>setTimeout(f,200);
  // Beans comes first (it's opened most and has the most to draw). Each step waits while you're moving between tabs,
  // so building ahead never competes with the page you just opened.
  let beans=false;
  // Every page is built soon after the app opens, even while you're already tapping around, so no first visit has to
  // build its page on the tap: a step only waits for a slide to finish and for a moment with no touch (0.8 s).
  // It also waits while a sheet is open: laying out a hidden page then landed in the sheet's opening frames.
  const busy=()=>sliding()||anyOpen()||performance.now()-USER_AT<1200||performance.now()-NAV_AT<1200||(navigator.scheduling&&navigator.scheduling.isInputPending&&navigator.scheduling.isInputPending());
  const next=()=>{if(document.hidden){setTimeout(()=>idle(next),2000);return}if(busy()){setTimeout(()=>idle(next),300);return}
    if(!beans&&window.BEANS_OK){beans=true;try{renderBeansIfChanged();warmBeanPhotos();roLearnGallery()}catch(e){}idle(next);return}
    // Then the other bottom-bar sections, then the sheets, then the pages inside sections.
    if(!BUILT.recipes){BUILT.recipes=1;try{renderRecipes()}catch(e){BUILT.recipes=0}idle(next);return}
    if(!EXPLORE_PRE&&!$('explore').classList.contains('on')){EXPLORE_PRE=1;try{renderExplore()}catch(e){}idle(next);return}
    if(!$('st-mode')&&!$('settings').classList.contains('on')){try{renderSettings()}catch(e){}idle(next);return}
    if(LOGL_STALE&&BUILT.recipes){try{renderLogList(1)}catch(e){}idle(next);return}
    // The bottom-bar pages are warmed first (the ones a first visit lands on), then the pages inside sections as they're built.
    const cold=['recipes','beans','explore','settings','dial','log'].find(k=>(BUILT[k]||!LAZY[k])&&!WARM.has(k)&&$(k)&&!$(k).classList.contains('on'));
    // A page's first warming comes soon (you may tap it any moment after the app opens); warming it again (after it
    // changed, or the look did) waits for 3 s without a touch, so it doesn't land just before your next tap.
    if(cold&&WARMED.has(cold)&&performance.now()-USER_AT<3000){setTimeout(()=>idle(next),600);return}
    if(cold){WARMED.add(cold);warmPage(cold);idle(next);return}
    // Then the sheets are opened once out of sight (so the first real one opens quickly): after the bottom-bar pages,
    // and only after 3 s without a touch, as each costs a phone a few dozen ms.
    if(SHEETS_WARM<2&&window.BEANS_OK){if(performance.now()-USER_AT<3000){setTimeout(()=>idle(next),600);return}warmSheets();idle(next);return}
    const id=ids.find(k=>!BUILT[k]);if(!id){if(SHEETS_WARM<2){warmSheets();idle(next);return}const w=[...ids,'guide','scan'].find(k=>BUILT[k]&&!WARM.has(k)&&$(k)&&!$(k).classList.contains('on'));
      // The pages inside sections are warmed only after 3 s without a touch: each costs a phone a few dozen ms, which
      // landed on the next tap while you were using the app (opening a coffee measured slower for it).
      if(w&&performance.now()-USER_AT<3000){setTimeout(()=>idle(next),600);return}if(w){warmPage(w);idle(next)}return}
    // Building a page inside a section (Gear, Varieties…) waits for the same 3 s: some take a phone 50-100 ms, which
    // landed on the next tap in Beans or Recipes while you were reading them.
    if(performance.now()-USER_AT<3000){setTimeout(()=>idle(next),600);return}BUILT[id]=1;try{LAZY[id]()}catch(e){BUILT[id]=0}idle(next)};
  let againT=0;prebuildTabs.again=all=>{if(all)WARM.clear();clearTimeout(againT);againT=setTimeout(()=>idle(next),1500)};
  // A hidden page drawn again (a saved brew updates the log, a new coffee the gallery) is cold again: warm it later.
  try{new MutationObserver(l=>{let any=false;for(const m of l){const s=m.target.closest&&m.target.closest('main>section');if(s&&!s.classList.contains('on')&&WARM.delete(s.id))any=true}if(any)prebuildTabs.again()})
    .observe(document.querySelector('main'),{childList:true,subtree:true})}catch(e){}
  setTimeout(()=>idle(next),1500)}
function ensureTab(id){[...document.getElementsByClassName('bean-fx')].forEach(b=>b.remove());if(LAZY[id]&&!BUILT[id]){BUILT[id]=1;LAZY[id]()}if(ALWAYS[id])ALWAYS[id]()}
// NAVD counts tab changes you can step back through, so the app bar can offer a back button.
let BACKING=false,PEND_TAB=null,NAVD=0;
// Screens slide in the way you are going: deeper or to a tab on the right from the right, back or left from the left.
const BNORD=['dial','recipes','beans','explore','settings'];
// Moving between pages. Four kinds of move, each with its own motion (see "Navigation motion" in the styles):
// right / left between the bottom-bar sections, push into a page within a section, pop back out of it.
// pure: a plain navigation tap (bottom bar, tabs, Explore tiles, back). Those animate both pages at once with a
// view transition; any other move (an action that then scrolls to a card, say) switches at once, so code that
// runs right after showTab finds the new page in place, and only the new page animates in.
let NAV_READY=false;
let NAV_AT=-1e9;
const PAGE_Y={};
// Explore's pages (not the Explore page itself, which keeps where you were) start fresh each time you come back to one: at the top, strips swiped back to their start, cards
// closed, searches, filters and picks cleared. (The first visit is fresh anyway.) Strips are noted as they're swiped,
// so a return only touches the ones that moved.
const XSEEN=new Set(),XH=new Set();
addEventListener('scroll',e=>{const t=e.target;if(t&&t.nodeType===1&&t.scrollLeft>0)XH.add(t)},{capture:true,passive:true});
// A page's strips of round tabs (Explore's parts, a page's jumps) show the tab you're on whole, never half off the edge.
function stripShow(sec){for(const sc of sec.querySelectorAll(':scope>.xtabs,:scope>.jumpband>.jumpnav')){const b=sc.querySelector('[aria-pressed="true"]');if(!b||sc.scrollWidth<=sc.clientWidth+1)continue;
  const q=sc.getBoundingClientRect(),r=b.getBoundingClientRect(),pad=16;if(r.right>q.right-pad)sc.scrollLeft+=r.right-q.right+pad;else if(r.left<q.left+pad)sc.scrollLeft-=q.left+pad-r.left}}
function xReset(id){const sec=$(id);if(!sec)return;delete PAGE_Y[id];
  for(const el of XH)if(!el.isConnected)XH.delete(el);else if(sec.contains(el)){el.scrollLeft=0;XH.delete(el)}
  sec.querySelectorAll('details[open]').forEach(d=>{d.open=false});
  sec.querySelectorAll('.open[aria-expanded="true"]').forEach(c=>{c.classList.remove('open');c.setAttribute('aria-expanded','false')});
  sec.querySelectorAll('.jumpnav').forEach(n=>n.querySelectorAll('[data-jump]').forEach((b,i)=>{const v=String(i===0);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v)}));
  sec.querySelectorAll('input[type=search]').forEach(i=>{if(i.value)i.value=''});
  const R={variety:()=>{if(VF.length||VQ||CMP.length){VF=[];VQ='';CMP=[];renderVarieties()}},
    process:()=>{if(PC.length||PQ){PC=[];renderProcesses()}},
    tech:()=>{if(TC.length||TQ){TC=[];TQ='';renderTech()}},
    words:()=>{if(WC.length||WQ){WC=[];WQ='';renderWords()}},
    champs:()=>{if(CHF.length||CHB.length){CHF=[];CHB=[];renderChamps()}},
    history:()=>{const t=$('tree');if(t&&t._reset)t._reset()},
    map:()=>{if(SEL){SEL=null;document.querySelectorAll('#worldmap .sel').forEach(p=>p.classList.remove('sel'));emptyInfo();try{updShare()}catch(e){}}
      if(VIEW.join()!==WORLD.join()){VIEW=WORLD.slice();$('worldmap').setAttribute('viewBox',VIEW.join(' '));$('mapzoom').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.z==='all'))}}};
  try{if(R[id])R[id]()}catch(e){}}
let NAV_FORCE='';
// The page being left: drawn where it was, at its full height (cut to a screen's height inside a box that clips it,
// the page beneath jumped from where you were to its top as the slide ended). Opening a page, it eases left under the new one;
// going back, it slides off to the right over the page beneath.
function navOut(L,kind,y){const el=L.el;if(el._out)clearTimeout(el._out);el.style.top=(L.top+y)+'px';el.style.left=L.left+'px';el.style.width=L.w+'px';
  el.style.setProperty('padding-top',L.pt,'important');el.dataset.out=kind;el.classList.add('nav-out');
  const end=el._end=()=>{clearTimeout(el._out);el._out=0;el._end=0;el.removeEventListener('animationend',onEnd);el.classList.remove('nav-out');delete el.dataset.out;for(const k of ['top','left','width','padding-top'])el.style.removeProperty(k)},
    onEnd=e=>{if(e.target===el)end()};el.addEventListener('animationend',onEnd);el._out=setTimeout(end,400)}
// A page sliding out lets taps through to the page coming in. Not with pointer-events:none: it is inherited, so setting
// it restyled every element of the page (1,600 for a full Brew log, most of going back's cost on a phone). A tap that
// lands on it instead ends its slide and goes to what is under it.
addEventListener('click',e=>{const t=e.target,out=t&&t.closest&&t.closest('main section.nav-out');if(!out)return;
  e.preventDefault();e.stopImmediatePropagation();const x=e.clientX,y=e.clientY;if(out._end)out._end();
  const u=document.elementFromPoint(x,y);if(u&&!u.closest('main section.nav-out'))u.click()},true);
// A pinned strip (Beans views, Explore sections, Gear tabs) sits on a solid band of the page's colour reaching up
// behind the top bar, so nothing scrolls into view above it or shows through it. The band is the strip's own
// shadow, clipped to the strip's height and what's above it, and only while it is pinned.
{let q=0;const SEL='#bg-views,.jumpband,#gear-tabs';
  const run=()=>{q=0;for(const el of document.querySelectorAll(SEL)){const sec=el.closest('body>main>section,section');
      if(sec&&!sec.classList.contains('on')){el.classList.remove('pinned');continue}
      const t=parseFloat(getComputedStyle(el).top)||0,r=el.getBoundingClientRect();
      el.classList.toggle('pinned',scrollY>4&&r.height>0&&Math.abs(r.top-t)<1.5)}};
  const go=()=>{if(!q)q=requestAnimationFrame(run)};addEventListener('scroll',go,{passive:true});addEventListener('bb-tab',go);
  window.pinCheck=go}
// The keyboard. While it is up (a text field has focus and the screen got shorter), the bottom bar and the floating
// buttons in sheets step aside, and the field you're typing in is brought into view: clear of the pinned bars at the
// top and above the keyboard, with one smooth move once the keyboard has settled (not a jump on every frame).
{let H=innerHeight,rq=0,tm=0;const TX=/^(range|checkbox|radio|button|submit|file|color|hidden|reset|image)$/;
  const isTxt=e=>!!e&&(e.tagName==='TEXTAREA'||(e.tagName==='INPUT'&&!TX.test(e.type))||e.isContentEditable);
  const vh=()=>window.visualViewport?visualViewport.height:innerHeight;
  const scroller=el=>{for(let x=el.parentElement;x&&x!==document.body;x=x.parentElement){const o=getComputedStyle(x).overflowY;if((o==='auto'||o==='scroll')&&x.scrollHeight>x.clientHeight+2)return x}return null};
  const reveal=el=>{if(rq)cancelAnimationFrame(rq);rq=requestAnimationFrame(()=>{rq=0;if(document.activeElement!==el)return;const r=el.getBoundingClientRect(),inSheet=!!el.closest('dialog'),
      top=inSheet?84:160,bot=vh()-(inSheet?28:24);let d=0;if(r.top<top)d=r.top-top;else if(r.bottom>bot)d=Math.min(r.bottom-bot,r.top-top);if(Math.abs(d)<6)return;
      const s=scroller(el),b=RM()?'auto':'smooth';if(s)s.scrollBy({top:d,behavior:b});else scrollBy({top:d,behavior:b})})};
  const upd=()=>{const a=document.activeElement,t=isTxt(a);if(!t)H=Math.max(H,innerHeight,vh());const kb=t&&vh()<H*.8;
    document.documentElement.classList.toggle('kbup',kb);if(kb){clearTimeout(tm);tm=setTimeout(()=>reveal(a),120)}};
  addEventListener('resize',upd,{passive:true});if(window.visualViewport)visualViewport.addEventListener('resize',upd,{passive:true});
  addEventListener('focusin',e=>{if(isTxt(e.target)){setTimeout(upd,60);setTimeout(upd,380)}});addEventListener('focusout',()=>setTimeout(upd,140))}
function showTab(id,fromHistory,pure){if(window.pinCheck)setTimeout(pinCheck,60);if(id==='recipes'&&BUILT.recipes&&RGRIND&&RGRIND!==S.grinder)try{renderRecipes()}catch(e){}NAV_AT=performance.now();settleSoon();if(window.closeBeansFab)closeBeansFab();
  // The page you leave animates out as the new one comes in (the opposite way), held where it was on the screen: its
  // place is read here, before anything changes, while it is still laid out (no extra layout).
  let LV=null;if(NAV_READY&&!RM()){const lv=curSec();if(lv&&lv.id!==id){const dr=lv.classList.contains('bk-drag');if(dr)lv.classList.remove('bk-drag');const r=lv.getBoundingClientRect(),cs=getComputedStyle(lv);if(dr)lv.classList.add('bk-drag');LV={el:lv,top:r.top,left:r.left+scrollX,w:r.width,pt:cs.paddingTop}}}
  // Each page keeps where you were in it: going back returns to that spot, not the top (a new visit starts at the top).
  // The scroll to the top happens first, while the page you're leaving is still the one laid out: done after the new
  // page was shown, it made the browser lay that page out on the spot, inside the tap (about a third of its cost).
  {const was=curSec();if(was&&was.id!==id&&BNGROUP[id]==='explore'&&id!=='explore'){if(XSEEN.has(id))xReset(id);XSEEN.add(id)}}
  {const was=curSec();if(was&&was.id!==id)PAGE_Y[was.id]=scrollY;if(!(fromHistory&&PAGE_Y[id]!=null)&&scrollY)window.scrollTo({top:0})}
  ensureTab(id);
  // A page with a + keeps room for it at its foot, and the toast sits above it. Marked on the page and the toast, not on
  // <body>: a class on <body> restyled the whole app on every tab change.
  {const sec=$(id),f=!!(sec&&sec.querySelector(':scope>.fab'));if(sec&&sec.classList.contains('fabbed')!==f)sec.classList.toggle('fabbed',f);$('toast').classList.toggle('lift',f);
    // The + pops in each time its page opens (a class on the + itself: one on the page restyled all of its contents).
    FAB_SHOW();if(f)replay(sec.querySelector(':scope>.fab'),'fab-in')}
  // The page on show, for the few styles that depend on it (a class here, not a :has() over the whole page, which
  // made the browser recheck every style on each change while a big page was drawn).
  if(document.documentElement.dataset.tab!==id)document.documentElement.dataset.tab=id;
  const backY=fromHistory&&PAGE_Y[id]!=null?PAGE_Y[id]:null;const cur=curSec();let kind='';
  if(cur&&cur.id!==id){const a=BNORD.indexOf(BNGROUP[cur.id]),b=BNORD.indexOf(BNGROUP[id]);
    kind=a!==b&&a>=0&&b>=0?(b<a?'left':'right'):fromHistory?'pop':'push'}
  // A page opened from a shortcut on another page (the Brew page's "Log this brew") rises over it like a sub-page, not
  // a slide across to its own tab: it belongs to what you were doing there.
  if(kind&&NAV_FORCE&&!fromHistory)kind=NAV_FORCE;NAV_FORCE='';
  // Each tab gets a history entry, so the back button (browser or Android) returns to the last tab.
  if(!fromHistory&&location.hash!=='#'+id){NAVD++;if(BACKING)PEND_TAB=id;else try{history.pushState(null,'','#'+id)}catch(e){}}
  const swap=vt=>{
    // A page inside a section (the map, the log…) lights up that section's tab.
    for(const x of TABS){const v=String(x.dataset.t===(BNGROUP[id]||id));if(x.getAttribute('aria-selected')!==v)x.setAttribute('aria-selected',v)}
    // The page you leave starts sliding out before it stops being the page shown, so it is never hidden in between.
    if((kind==='pop'||kind==='push')&&LV&&NAV_READY)navOut(LV,kind,backY!=null?backY:0);
    for(const s of SECS)if(s.classList.contains('on')!==(s.id===id))s.classList.toggle('on',s.id===id);
    // The page a sub-page opened from (Settings under its Brew log) stays styled underneath, unseen and out of the way, so
    // going back just shows it. Hidden the usual way, a page skips its styles, and showing it again restyled every element
    // of it (about 95 ms for Settings on a phone with a big gallery). Only the one page directly under is kept.
    {const und=kind==='push'&&cur?cur:null;for(const s of SECS)if(s!==und&&s.classList.contains('under'))s.classList.remove('under');if(und)und.classList.add('under')}
    // Every change first, then the scroll (which lays the page out): one layout pass instead of two.
    // Highlights that waited for this page (select.js loads after the first page is shown, so it may not be there yet).
    syncShell(id,backY==null?'done':false);if(backY!=null)window.scrollTo({top:backY});
    // The page's strip highlights are checked just before the next frame, after every other change of the tap, so the
    // page is laid out once (measured inside the tap, it was laid out there and again for the frame).
    // Placed now as well: when the switch itself runs inside a frame (a page transition), the next frame is one later,
    // and the page was drawn once with its highlights where they were last (off by up to the page's padding).
    try{segShown($(id))}catch(e){}if(SETTLE_PAUSED.size)settleWake();
    requestAnimationFrame(()=>{try{if($(id).classList.contains('on')){segShown($(id));stripShow($(id))}}catch(e){}});
    if(kind&&NAV_READY)spSlide(id);
    // Opening a page inside a section slides it over the one you were on, which eases a little to the left; back is the
    // reverse (the page slides off to the right over the one beneath). Not on a bottom-bar tab switch: drawing the page
    // being left there tripled the dropped frames of the slide on a phone, so tabs keep their one-way slide.
    if(kind&&NAV_READY){const sec=$(id);if(!vt){
      // The slide waits, held on its first frame, until the page has been drawn once. Drawing a page (above all the
      // first time it's shown) can take a phone longer than a frame; started at once, the slide's first frames were
      // lost to it and the page jumped part of the way in: the stutter on a section's first visit.
      // While a page moves in it holds its + button (a moving page carries anything fixed inside it along), which put the
      // button at the foot of the whole page, out of sight, until the slide ended: it came in late. For that time the
      // button is shifted back to its usual place on the screen, so it's there from the slide's first frame. The shift
      // is worked out when the page has just been laid out (a ResizeObserver: also each time its size changes while it
      // slides, photos coming in), never by asking for a layout: measuring every frame cost a phone more than the slide.
      const fb=el=>el.matches('main section')&&el.querySelector(':scope>.fab');
      const unpin=el=>{const f=fb(el);if(NAV_RO)NAV_RO.unobserve(el);if(f&&f.style.translate)f.style.translate=''};
      const end=el=>{clearTimeout(el._nav);el.classList.remove('nav-in','nav-hold');unpin(el)};
      const go=el=>{el.classList.add('nav-hold');unpin(el);replay(el,'nav-in');clearTimeout(el._nav);el._nav=setTimeout(()=>end(el),640);
        if(!el._navEnd){el._navEnd=e=>{if(e.target===el&&/^sec-|^tab-in|^page-in|^vt-pop/.test(e.animationName))end(el)};el.addEventListener('animationend',el._navEnd)}
        // (Measured in the next frame, not in the watcher's callback: reading the layout there, as the browser hands out
        // size changes, made Android 12's WebView skip others and report a resize loop.)
        if(fb(el)&&window.ResizeObserver){if(!NAV_RO){const q=new Set();let raf=0;const run=()=>{raf=0;for(const s of q){const f=fb(s);if(!f||!s.isConnected||!s.classList.contains('nav-in'))continue;
            const v=Math.round(document.documentElement.clientWidth-(s.offsetLeft+s.offsetWidth))+'px '+Math.round(innerHeight-(s.offsetTop+s.offsetHeight-scrollY))+'px';if(f.style.translate!==v)f.style.translate=v}q.clear()};
          NAV_RO=new ResizeObserver(es=>{for(const e of es)q.add(e.target);if(!raf)raf=requestAnimationFrame(run)})}
          NAV_RO.observe(el)}
        requestAnimationFrame(()=>requestAnimationFrame(()=>el.classList.remove('nav-hold')))};
      go(sec);
      // The Brew page's hero sits above the page itself: it comes in with it.
      const hw=id==='dial'&&document.querySelector('.herowrap');if(hw)go(hw)
      // Pages slide in as one piece, the same as every other page (no block-by-block cascade on top).
      }}};
  // Set only when it changes: a new value on <html> makes the browser re-check styles across the whole app.
  {const nv=NAV_READY?kind:'';if(document.documentElement.dataset.nav!==nv)document.documentElement.dataset.nav=nv}
  // The bottom-bar highlight answers the tap at once, before the page itself changes.
  if(kind){document.querySelectorAll('.bottomnav [data-bn]').forEach(b=>b.setAttribute('aria-current',BNGROUP[id]===b.dataset.bn));movePill()}
  // Only the new page moves (a view transition, capturing the old page first, held each tap back on phones).
  swap()}
try{history.scrollRestoration='manual'}catch(e){}
// Lock the page behind any open dialog or sheet so it can't scroll underneath.
// The page behind a sheet stops scrolling once the sheet has finished opening, not at the start: locking it straight
// away made the browser lay the page out again mid-animation and the sticky tabs jumped. Blurs behind the page's
// sticky bars are switched off while a sheet is up, so the sliding sheet doesn't make them redraw every frame.
{let lockT=0;const sync=()=>{const open=anyOpen(),h=document.documentElement;clearTimeout(lockT);h.classList.toggle('sheeting',open);
  // No scroll lock: details open as full pages and sheets keep their own scrolling (overscroll-behavior), so the page
  // behind never shifts when one opens or closes.
  h.classList.remove('locked')};
  const mo=new MutationObserver(sync);document.querySelectorAll('dialog').forEach(d=>{mo.observe(d,{attributes:true,attributeFilter:['open']});d.addEventListener('close',sync)})}
// An open dialog also gets a history entry, so back closes it instead of leaving the tab.
// When one sheet closes and another opens straight away (Share inside a sheet, Start timer from a recipe), the step back
// for the closed one is still on its way; it must not close the new sheet, which then gets its own entry.
// Back closes only the sheet on top (the share sheet over a recipe returns to the recipe).
const DSTACK=[];
// A page inside the sheet that back should leave for the page it came from (a calendar's door back to the calendar).
// It belongs to the page showing: opening another page from it keeps it with that page's step in history (and clears
// it), and stepping back to that page brings it back. (Kept, back from a door coffee's roastery skipped the coffee
// and went straight to the calendar.)
let VD_BACK=null;
// The sheet's own pages: opening one page of the sheet from another (a roastery from your roasteries, a coffee from its
// roastery, its origin from a coffee) adds a step to history, so back returns to the page before, where you were on it,
// just as back between screens does. VD_CUR re-draws the page showing now; VD_HIST holds the pages before it and how far
// down each was scrolled.
let VD_CUR=null,VD_KEY='',VD_RESTORING=false;const VD_HIST=[];
// In the sheet, its own Back button steps back the same way when there's a page to go back to.
function vdBack(fallback){if(VD_HIST.length)history.back();else fallback()}
// The page restored becomes the one showing, so the next page opened from it steps back to it (not to the one before).
// A page opened inside the sheet slides in from the right, as the sheet itself does; stepping back, the page before
// returns from the left. Redrawing the page showing now (after an edit) doesn't move.
let VD_TURN=null,VD_TURN_T=0;
function vdTurn(dir){if(RM())return;VD_TURN=dir;clearTimeout(VD_TURN_T);VD_TURN_T=setTimeout(()=>{VD_TURN=null},1500)}
// A sheet header's pill or back button that doesn't fit beside its round buttons moves under them (see .hd-below).
// Read just after the page is put in, before it is drawn (the layout is needed for that frame anyway).
function fitHead(){const h=document.querySelector('#vd-in .vd-head');if(!h||!h.querySelector('.vd-tools'))return;h.classList.remove('hd-below','mini-pill');
  // A coffee's page: its picture runs up under the header, by the header's height.
  if(h.classList.contains('bd-full')){$('vd-in').style.setProperty('--hd-h',h.offsetHeight+'px');bdSolid()}
  if([...h.querySelectorAll(':scope>.pill,:scope>.vd-back')].some(e=>e.scrollWidth>e.clientWidth+1))h.classList.add('hd-below');
  // A coffee with a photo pins a small copy of it in the header once the big one has scrolled away. Its title is in the
  // photo, so the header is one row; the small photo then takes the status pill's place (the pill fades as it comes):
  // in the header's corner it sat on the close button.
  const m=h.querySelector('.bd-mini'),pl=h.querySelector(':scope>.pill');
  if(m&&pl&&h.classList.contains('has-photo')&&!h.classList.contains('hd-below')){
    const bk=h.querySelector(':scope>.vd-back'),bkR=bk&&bk.offsetWidth&&Math.abs((bk.offsetTop+bk.offsetHeight/2)-(pl.offsetTop+pl.offsetHeight/2))<44?bk.offsetLeft+bk.offsetWidth+8:0;
    // Clear of a back button on the same row (‹ Calendar).
    h.style.setProperty('--mini-l',Math.max(pl.offsetLeft,bkR)+'px');h.style.setProperty('--mini-t',Math.round(pl.offsetTop+pl.offsetHeight/2-22)+'px');h.classList.add('mini-pill')}}
new MutationObserver(()=>requestAnimationFrame(fitHead)).observe($('vd-in'),{childList:true});
// Over a coffee's picture the header is clear, its buttons frosted; it turns solid once the picture has scrolled
// under it (read on scroll: one comparison, the class changes only at the crossing).
function bdSolid(){const h=document.querySelector('#vd-in .vd-head.bd-full');if(!h)return;const hero=document.querySelector('#vd-in .bd-hero.full');
  // With a full-width photo the bar turns solid as the photo's foot passes under it.
  const band=hero&&hero.classList.contains('has-ph')&&hero.querySelector('.bp-band'),
    solid=!hero||(band?$('vd').scrollTop>band.offsetTop+band.offsetHeight-h.offsetHeight-24:$('vd').scrollTop>hero.offsetHeight-h.offsetHeight-110);if(h.classList.contains('solid')!==solid)h.classList.toggle('solid',solid);
  // The bar's picture and name come in only once the page's own name has gone under the bar.
  const nm=hero&&hero.querySelector('.bd-capt>b'),named=solid&&(!nm||nm.getBoundingClientRect().bottom<=h.getBoundingClientRect().bottom);if(h.classList.contains('named')!==named)h.classList.toggle('named',named)}
$('vd').addEventListener('scroll',bdSolid,{passive:true});
new MutationObserver(()=>{const dir=VD_TURN;if(!dir)return;VD_TURN=null;const el=$('vd-in');if(!el.animate)return;
  el.animate([{opacity:0,transform:'translateX('+(dir==='back'?'-':'')+'24px)'},{opacity:1,transform:'none'}],{duration:280,easing:'cubic-bezier(.32,.72,0,1)'})}).observe($('vd-in'),{childList:true});
function vdRestore(e){const d=$('vd');vdTurn('back');VD_RESTORING=true;try{e.f()}finally{VD_RESTORING=false}VD_CUR=e.f;VD_KEY=e.k;
  const y=e.y;d.scrollTop=y;requestAnimationFrame(()=>{d.scrollTop=y})}
{const names=['openTips','openComparePickNow','openCompareNow','openRecipe','flowSheet','openSpeed','openMakeRecipe','openDiaryPick','openTrophies',
  'openRoastersNow','openRoasterNow','openOrigin','openBean','openBeanDiary','openBeanEdit','openBeanPick','openCalEditor','openCal','cardViewer','openMe','openNotesPicker','openProfile'];
  for(const n of names){let f;try{f=eval(n)}catch(e){continue}if(typeof f!=='function')continue;
    const w=function(...a){const d=$('vd'),k=n+'|'+(()=>{try{return JSON.stringify(n==='openCal'?a.slice(0,1):a)}catch(e){return String(Math.random())}})();
      // (A calendar is the same page whichever door it opens back at.)
      // Drawn again as it is (after an edit) or while stepping back: no new step.
      if(!VD_RESTORING&&d.open&&!d.classList.contains('closing')&&VD_CUR&&k!==VD_KEY){VD_HIST.push({f:VD_CUR,k:VD_KEY,y:d.scrollTop,vb:VD_BACK});VD_BACK=null;vdTurn('fwd');try{history.pushState({dlg:1,vd:1},'',location.hash||'#dial')}catch(e){}}
      // A sheet's taps are its own: the page before it (a calendar's doors) must not keep catching them.
      $('vd-in').onclick=null;delete d.dataset.bean;delete d.dataset.me;
      if(!VD_RESTORING){VD_CUR=()=>{$('vd-in').onclick=null;return f.apply(this,a)};VD_KEY=k}return f.apply(this,a)};
    eval(n+'=w')}}
// Opening any sheet (as a modal or, see openTop, as a popover): a history step, the stack, and on close the way back.
function dlgOpened(d){if(!d.open)(function(){if(!BACKING)try{history.pushState({dlg:1},'',location.hash||'#dial')}catch(e){}DSTACK.push(this);document.body.classList.add('dlg-open');
  this.addEventListener('close',()=>{const i=DSTACK.indexOf(this);if(i>=0)DSTACK.splice(i,1);if(!anyOpen())document.body.classList.remove('dlg-open');if(this.dataset.popped){delete this.dataset.popped;return}
    const extra=this.id==='vd'?VD_HIST.length:0;if(this.id==='vd'){VD_HIST.length=0;VD_CUR=null}
    if(!BACKING&&history.state&&history.state.dlg){BACKING=true;history.go(-(1+extra))}},{once:true})}).call(d)}
{const sm=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){dlgOpened(this);return sm.call(this)}}
// Sheets slide away before they close (the CSS animates .closing), so nothing vanishes abruptly.
{const cl=HTMLDialogElement.prototype.close;HTMLDialogElement.prototype.close=function(v){if(!this.open||this.classList.contains('closing'))return;
  const shut=()=>{cl.call(this,v);if(this.hasAttribute('popover'))try{this.hidePopover()}catch(e){}};
  // A sheet already swiped away (see the sheet gestures) is shut at once, with no second slide.
  if(this._swiped){this._swiped=false;shut();this.style.transform='';this.style.transition='';return}
  clearTimeout(this._cov);uncover();
  if(RM()||document.hidden)return shut();this._closeAt=performance.now();this.classList.add('closing');
  const done=()=>{clearTimeout(t);this.removeEventListener('animationend',end);if(!this.classList.contains('closing'))return;this.classList.remove('closing');shut()},
    end=e=>{if(e.target===this)done()},t=setTimeout(done,380);this.addEventListener('animationend',end)}}
document.addEventListener('cancel',e=>{if(e.target.tagName==='DIALOG'){e.preventDefault();e.target.close()}},true);
// Sheet gestures on phones, where a sheet fills the screen: from the left edge, swipe right to go back (to the sheet
// before, or closed when there's none), the sheet following your finger. (Pulling a sheet down to close it is gone: it
// caught scrolls back to the top and felt unsteady; back, the left edge and ✕ close a sheet.)
// Let go before a third of the way (and not flicked) and it springs back. Transform only, so nothing is laid out.
{const d=$('vd');let g=null;const W=()=>innerWidth,ph=()=>innerWidth<760&&!d.classList.contains('camdlg');
  const set=(tx,ty,anim)=>{d.style.transition=anim?'transform .24s var(--ease-sheet)':'none';d.style.transform=tx||ty?'translate3d('+tx+'px,'+ty+'px,0)':''};
  d.addEventListener('touchstart',e=>{if(!d.open||!ph()||e.touches.length!==1||d.classList.contains('closing')){g=null;return}const t=e.touches[0];
    const inField=e.target.closest('input,textarea,select,[contenteditable],.scrollrow,.seg,.chips,canvas,.rng-row');
    g={x:t.clientX,y:t.clientY,t:performance.now(),edge:t.clientX<26&&!inField,m:null,dx:0,dy:0}},{passive:true});
  d.addEventListener('touchmove',e=>{if(!g)return;const t=e.touches[0],dx=t.clientX-g.x,dy=t.clientY-g.y;
    if(!g.m){if(g.edge&&dx>10&&Math.abs(dx)>Math.abs(dy)*1.2)g.m='x';else if(Math.abs(dx)>10||Math.abs(dy)>10){g=null;return}else return}
    e.preventDefault();g.dx=Math.max(0,dx);g.dy=Math.max(0,dy);if(g.m==='x')set(g.dx,0);else set(0,g.dy<160?g.dy:160+(g.dy-160)*.5)},{passive:false});
  const end=()=>{if(!g||!g.m){g=null;return}const m=g.m,v=(m==='x'?g.dx:g.dy)/Math.max(1,performance.now()-g.t),far=m==='x'?g.dx>W()*.33:g.dy>140;g=null;
    if(!(far||v>.6)){set(0,0,true);return}
    if(m==='x'){set(W(),0,true);setTimeout(()=>{if(VD_HIST.length){history.back();set(0,0)}else{d._swiped=true;d.close()}},230)}
    else{set(0,innerHeight,true);setTimeout(()=>{d._swiped=true;d.close()},230)}};
  d.addEventListener('touchend',end);d.addEventListener('touchcancel',end)}
// Open a dialog; reopening one that is sliding away just keeps it.
// Opening a sheet: background building waits (NAV_AT), and the slide starts two frames after the sheet is shown, once
// its content is laid out, so the first frames of the slide aren't skipped while the browser catches up.
let KEYNAV=false;addEventListener('keydown',e=>{if(e.key==='Tab')KEYNAV=true},true);addEventListener('pointerdown',()=>{KEYNAV=false},true);
// A sheet opens in the top layer as a popover (with its own backdrop), not as a modal dialog: a modal makes the browser
// mark the whole app inert, restyling every element of every page (some 12,000), the main cost of opening a sheet on a
// phone. The backdrop still takes every tap outside the sheet, Escape and back close it, and keyboard focus moves in.
function openTop(d){if(d.showPopover){try{if(!d.hasAttribute('popover'))d.setAttribute('popover','manual');d.setAttribute('aria-modal','true');dlgOpened(d);d.setAttribute('open','');d.showPopover();return}catch(e){d.removeAttribute('popover')}}
  try{d.showModal()}catch(e){d.setAttribute('open','')}}
// A sheet's backdrop as a popover doesn't take taps: they reached the page under it (opening the bean picker behind
// the Share sheet). So while a sheet is open, every tap outside the top sheet stops here, and a tap outside closes it
// the way a tap on a modal's backdrop did (a sheet's own backdrop handler runs first; any other sheet just closes). While a sheet slides away its taps
// still stop here, so a quick second tap doesn't land on the page.
{const topDlg=()=>{for(let i=DSTACK.length-1;i>=0;i--){const d=DSTACK[i];if(!d.open)continue;if(d.classList.contains('closing')&&performance.now()-(d._closeAt||0)>120)continue;return d}return null};
  // A sheet already sliding away only holds taps for its first moment (a double tap on ✕ mustn't land on the page);
  // after that a tap goes straight through to the page, so the first tap after closing a sheet always counts.
  const outside=e=>{if(!e.isTrusted)return null;const d=topDlg();if(!d||!d.hasAttribute('popover'))return null;const t=e.target;
    if(!(t instanceof Node)||d.contains(t))return null;if(t.closest&&t.closest('#toast,[popover]:not(dialog)'))return null;return d};
  let down=null;
  const stop=e=>{const d=outside(e);if(!d)return;if(e.cancelable&&e.type!=='touchmove')e.preventDefault();e.stopImmediatePropagation();
    if(e.type==='pointerdown')down={d,x:e.clientX,y:e.clientY};
    else if(e.type==='pointerup'){const p=down;down=null;if(p&&p.d===d&&Math.abs(e.clientX-p.x)<12&&Math.abs(e.clientY-p.y)<12&&!d.classList.contains('closing')){const ev=new MouseEvent('click',{bubbles:true,cancelable:true});d.dispatchEvent(ev);if(!ev.defaultPrevented&&d.open&&!d.classList.contains('closing'))d.close()}}};
  for(const t of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','click','dblclick','contextmenu'])addEventListener(t,stop,{capture:true,passive:false})}
addEventListener('keydown',e=>{if(e.key!=='Escape'||e.defaultPrevented)return;const top=DSTACK.filter(d=>d.open&&d.hasAttribute('popover')&&!d.classList.contains('closing')).pop();if(top){e.preventDefault();top.close()}});
function vdLite(d){d.classList.add('vd-lite');clearTimeout(d._lite);const end=()=>{clearTimeout(d._lite);d.removeEventListener('animationend',on);d.removeEventListener('close',end);d.classList.remove('vd-lite');requestAnimationFrame(()=>{try{fitFacts()}catch(x){}})},
  on=e=>{if(e.target===d)end()};d.addEventListener('animationend',on);d.addEventListener('close',end);d._lite=setTimeout(end,700)}
// A full-page sheet (a coffee or recipe page, the timer) opened over another covers it entirely; once it has slid in,
// the sheet beneath is hidden (.covered). On a phone the one beneath's header, drawn on its own layer, could show
// through over the new sheet (the recipe's buttons over the timer). It's shown again as soon as the top sheet starts to
// close or you start a back swipe, so it's there as the top one slides away.
const FULLSHEET=d=>d&&(d.id==='vd'||d.id==='timer');
function coverUnder(d){if(!FULLSHEET(d))return;clearTimeout(d._cov);d._cov=setTimeout(()=>{if(!d.open||d.classList.contains('closing'))return;
  for(const x of openDialogs(1))if(x!==d&&FULLSHEET(x)&&DSTACK.indexOf(x)<DSTACK.indexOf(d))x.classList.add('covered')},450)}
function uncover(){document.querySelectorAll('dialog.covered').forEach(x=>x.classList.remove('covered'))}
function showDlg(d){NAV_AT=performance.now();setTimeout(()=>coverUnder(d),0);if(d.classList.contains('closing')){d.classList.remove('closing');return}
  // A sheet opened afresh starts at its top (a closed sheet kept where it was last scrolled, so a coffee opened after
  // another came up halfway down). Redrawing one already open keeps its place, and back within a sheet restores it.
  // A page sheet opened afresh lays out only what is on screen while it slides in (vd-lite: the sections further down
  // wait, see the CSS); once it is in, everything is laid out as before, so a redraw or a step back keeps its place.
  if(!d.open){d.classList.add('dlg-pre');if(d.id==='vd'&&!RM())vdLite(d);openTop(d);d.scrollTop=0;if(KEYNAV){const f=d.querySelector('button,[href],input,select,textarea');if(f)f.focus()}
    // Opening a sheet focuses its first button (Close), which drew its focus ring before anything was pressed.
    {const f=document.activeElement;if(f&&d.contains(f)&&f.matches('.vd-close,.vd-tool,button')&&!KEYNAV)f.blur()}requestAnimationFrame(()=>requestAnimationFrame(()=>d.classList.remove('dlg-pre')))}}
addEventListener('popstate',()=>{if(FAB_POP())return;const open=openDialogs();
  if(BACKING){BACKING=false;try{if(PEND_TAB&&location.hash!=='#'+PEND_TAB)history.pushState(null,'','#'+PEND_TAB);if(open.length)history.pushState({dlg:1},'',location.hash||'#dial')}catch(e){}PEND_TAB=null;return}
  if(open.length){const top=DSTACK.filter(d=>d.open&&!d.classList.contains('closing')).pop();
    if(top&&top.id==='vd'&&VD_HIST.length){const e=VD_HIST.pop();if(VD_BACK){const f=VD_BACK;VD_BACK=null;vdTurn('back');VD_RESTORING=true;try{f()}finally{VD_RESTORING=false}VD_CUR=e.f;VD_KEY=e.k;const d=$('vd');d.scrollTop=e.y;requestAnimationFrame(()=>{d.scrollTop=e.y})}else vdRestore(e);VD_BACK=e.vb||null;return}
    if(top&&top.id==='vd'&&VD_BACK){const f=VD_BACK;VD_BACK=null;try{history.pushState({dlg:1},'',location.hash||'#dial')}catch(e){}VD_RESTORING=true;try{f()}finally{VD_RESTORING=false}return}
    if(top){top.dataset.popped=1;top.close()}else open.forEach(d=>d.close());return}
  // Inside Beans, back from another view returns to Coffees first.
  if(typeof bvBack==='function'&&location.hash==='#beans'&&bvBack())return;
  if(location.hash==='#log'&&lstBack())return;
  let h=location.hash.slice(1);if(h==='more')h='settings';if(openRoute(h))return;const id=h&&$(h)&&$(h).tagName==='SECTION'?h:'dial';if(!$(id).classList.contains('on')){NAVD=Math.max(0,NAVD-1);showTab(id,true,true)}});
document.querySelector('[role=tablist]').onclick=e=>{const t=e.target.closest('.tab');if(t)showTab(t.dataset.t,false,true)};

/* ================= RECIPES ================= */
// A recipe's details and buttons, used on its card and when it opens from a shared link.
// Trimmed to 6 places first: 15 × 15.8333… is 237.4999… in floating point, which would round down to 237 while
// the recipe page (15 × 190 / 12) says 238.
const gfmt=v=>(v=+(+v).toFixed(6),v>=10?String(Math.round(v)):String(Math.round(v*10)/10));
// Every weight in a recipe's steps scaled to another dose and water: water amounts by the water change, the coffee
// dose by the dose change. Step times stay as written, except in a dripper (see scaleTimes below).
// Amounts in the steps follow your dose and water. A range ("150 to 200g") scales at both ends; an amount of coffee
// ("16g of coffee", or the recipe's dose itself) follows the dose, everything else the water; a rate per litre stays.
/* Brewing a recipe at another size. In a dripper (cone or flat bottom) the bed is what the water runs through: less
   coffee makes a shallower bed that drains faster, more makes a deeper one that drains slower. So for a different dose
   the grind moves a little (finer for less, coarser for more: a ZP6 click or two for 15g instead of 20g, two or
   three for half the coffee, never more than 0.6 of a recipe step), and the pours after the bloom spread out or close up with the water (by its square
   root: three quarters of the water takes about 87% of the time). The bloom keeps its own time, and so does a steep, a
   press, espresso and Kasuya's 4:6, whose timings are the method itself. */
const doseScales=r=>{const B=BREWERS[r.b];return!!B&&['Cone dripper','Flat-bottom dripper'].includes(B.type)&&!['esp','aero','imm'].includes(r.kind)};
const doseOff=(r,dose)=>!doseScales(r)||!(dose>0)||!(r.dose>0)||Math.abs(dose-r.dose)<0.25?0:Math.round(clamp(-Math.log2(dose/r.dose)*0.5,-0.6,0.6)*100)/100;
// More water takes longer to drain through a pour-over, so its times stretch. A steep (the Switch, the Clever, the
// AeroPress, the press, the siphon) lasts as long whatever the dose: its times stay as written.
const STEEPT=['Valve and hybrid','Immersion and pressure'];
const timeK=(r,water)=>!doseScales(r)||r.kind==='46'||STEEPT.includes((BREWERS[r.b]||{}).type)||!(water>0)||!(r.water>0)?1:clamp(Math.sqrt(water/r.water),0.75,1.3);
function scaleTimes(steps,k){if(Math.abs(k-1)<0.01)return steps;const ts=steps.map(x=>{const m=/^\s*(\d+):(\d\d)/.exec(x);return m?+m[1]*60+ +m[2]:null}).filter(t=>t!=null);
  // The bloom ends at the second timed step; everything after it is measured from there.
  const t1=ts.length>1?ts[1]:Infinity,mm=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
  return steps.map(x=>x.replace(/\b(\d{1,2}):([0-5]\d)\b/g,(m,a,b)=>{const t=+a*60+ +b;return t<=t1?m:mm(Math.round((t1+(t-t1)*k)/5)*5)}))}
function scaleSteps(r,dose,water){if(dose===r.dose&&water===r.water)return r.steps;const fd=dose/r.dose,fw=water/r.water;
  return scaleTimes(scaleGrams(r,fd,fw),timeK(r,water))}
function scaleGrams(r,fd,fw){
  return r.steps.map(x=>x.replace(/(\d+(?:\.\d+)?)(?:(\s*(?:to|-|\u2013)\s*)(\d+(?:\.\d+)?))?(\s?)(g|ml)\b/gi,(m,a,mid,b,sp,u,at,str)=>{
    const after=str.slice(at+m.length,at+m.length+30);if(/^\s*(?:of\s+)?(?:\w+\s+)?(?:per|a|\/)\s*(?:litre|liter|l)\b/i.test(after))return m;
    const coffee=/^\s*(?:of\s+)?(?:ground\s+|fresh\s+)?(?:coffee|grounds)\b/i.test(after)||(!b&&Math.abs(+a-r.dose)<1e-6&&r.dose!==r.water&&!/^\s*(?:of\s+)?(?:\w+\s+)?water/i.test(after));
    const f=coffee?fd:fw;return gfmt(+a*f)+(b?mid+gfmt(+b*f):'')+sp+u})).map(pourSums())}
// Rounded on their own, the pours stop adding up ("pour 30g (to 61g)" after 30g). So each "pour Xg (to Yg)" pours
// what takes the scale from the last total to this one; a total stays as rounded, so the last one is still your water.
function pourSums(){let lvl=null;return x=>x.replace(/(\d+(?:\.\d+)?)(\s?g\s*\(to\s+)(\d+(?:\.\d+)?)(\s?g\))|\b(?:to|until)\s+(\d+(?:\.\d+)?)\s?g\b|\bpour\s+(\d+(?:\.\d+)?)\s?g\b(?!\s*\(to)/gi,(m,a,mid,to,end,only,add)=>{
  if(to!=null){const d=lvl!=null?+to-lvl:null;lvl=+to;return d!=null&&d>0&&Math.abs(d-a)<=1.5?gfmt(d)+mid+to+end:m}
  if(only!=null){lvl=+only;return m}if(lvl==null||lvl===0)lvl=+add;else lvl+=+add;return m})}
// A recipe as written (sizing to your dose happens in the dial-in).
const scaled=r=>({dose:r.dose,water:r.water,steps:r.steps,off:r.off,adj:0,ratio:r.water/r.dose,on:false});
const rr1=v=>Math.round(v*10)/10;
// Steps as a timeline: the time each one starts in a badge, the instruction beside it.
// Each step also shows what kind of move it is (pour, swirl, valve…) as a small coloured icon; see steps.js.
// An untimed pour shows the time the chart estimated for it ("~1:00"), so the list and the chart agree.
const tipBox=t=>t?'<div class="rtip"><i aria-hidden="true">'+SXI.bulb+'</i><p><b>Tip</b>'+esc(t)+'</p></div>':'';
const stepList=(steps,temp)=>{const hs=holdSteps(withTotals(steps),temp);steps=hs.steps;const c=pourCurve(steps),t1=steps.findIndex(x=>/^\s*\d+:\d\d/.test(x));return '<ol class="steps tl">'+steps.map((x,i)=>{const m=/^\s*(\d+:\d\d)\s*/.exec(x),k=stepKind(x),d=!m&&c&&c.dots[i];return '<li data-k="'+SKNAME(k)+'" class="k-'+k+(hs.holds.has(i)&&m&&m[1]!=='0:00'?' hold':'')+'"'+(hs.holds.has(i)&&m&&m[1]!=='0:00'?' title="Waits until you tap Next"':'')+'>'+(m&&hs.holds.has(i)&&m[1]!=='0:00'?'<span class="t you">'+HOLD_ICO+'</span>':m?'<span class="t">'+m[1]+'</span>':d&&d.e?'<span class="t est" title="Estimated from the recipe\'s pace">~'+mmss(d.t)+'</span>':i<t1?'<span class="t prep">Prep</span>':'<span class="t dot"></span>')+'<i class="tk" title="'+SKNAME(k)+'">'+SKICO(k)+'</i><span class="sx">'+esc(capS(m?x.slice(m[0].length):x))+'</span></li>'}).join('')+'</ol>'};
// The recipe page's numbers as the Brew page shows them: each in a tile, its mark in a ring showing where the number
// sits in its usual range, the number, then its name.
function rpStats(r,m){const fr=(v,lo,hi)=>clamp((v-lo)/Math.max(1e-9,hi-lo),0,1),q=r.water/r.dose,
    di=d=>'<i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+d+'"/></svg></i>',
    st=[['M6 9h10v5a5 5 0 0 1-5 5h0a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16',r.dose+' g','Coffee',fr(r.dose,5,45)],
      ['M12 3c3 4 5 7 5 10a5 5 0 0 1-10 0c0-3 2-6 5-10z',r.water+' g',r.iced?'Hot water':'Water',fr(r.water,100,750)],
      ['M12 5v14 M8.5 19h7 M5 8h14 M5 8l-2.5 5.5h5z M19 8l-2.5 5.5h5z',r.iced?'1:'+Math.round(r.total/r.dose*10)/10:m.ratio||'–',r.iced?'Ratio, iced':'Ratio',fr(q,12,20)],
      ['M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z M12 17v-5',r.temp?r.temp+'°'+(r.temp2?'→'+r.temp2+'°':''):'–','Heat',fr(r.temp||0,85,100)],
      ['M12 6v6l4 2 M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z',m.time!=null?mmss(m.time):'By eye','Time',m.time!=null?fr(m.time,60,300):0],
      ['M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17z M12 13.5l3.2-4.2 M7.2 13.5h1.3 M15.5 13.5h1.3 M12 7v1.2',m.level,m.pours?m.pours+(m.pours===1?' pour':' pours'):'Level',{Easy:.34,Medium:.67,Advanced:1}[m.level]||.5]];
  return '<div class="rps-grid" role="group" aria-label="The recipe in numbers">'+st.map(([ic,v,k,f],j)=>'<div class="rps"><span class="rps-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+Math.round(f*100)+' 100" transform="rotate(-90 20 20)"/></svg><i aria-hidden="true">'+SXI[['cup','drop','scale','thermo','clock','gauge'][j]]+'</i></span><b>'+esc(String(v))+'</b><small>'+esc(k)+'</small></div>').join('')+'</div>'}
function recipeBody(r,i,compact,inSheet){const B=BREWERS[r.b],sc=compact?{dose:r.dose,water:r.water,steps:r.steps,off:r.off,ratio:r.water/r.dose}:scaled(r);const gs=MYG.map(g=>[g,settingFor(g,r.b,sc.off)]);
  const m=rmeta(r);
  return (compact?'<div class="meta"><span>'+esc(B.name)+'</span><span>'+r.dose+'g : '+r.water+'g</span>'+(r.temp?'<span>'+r.temp+'°C'+(r.temp2?' then '+r.temp2+'°C':'')+'</span>':'')+'</div>'
     :inSheet?rpStats(r,m):('<p class="hint" style="margin:0 0 .2rem">'+esc(B.name)+' · '+esc(B.type)+'</p>')+factCard([[r.dose+'g','Coffee'],[r.water+'g',r.iced?'Hot water':'Water'],[r.iced?'1:'+Math.round(r.total/r.dose*10)/10:m.ratio||'–','Ratio'+(r.iced?' with ice':'')],
       [r.temp?r.temp+'°C':'–','Temperature',r.temp2?'Then '+r.temp2+'°C':''],[m.time!=null?mmss(m.time):'By eye','Total time'],[m.level,'Level',m.pours?m.pours+' pour'+(m.pours===1?'':'s'):'']].map(([v,l,sub])=>{const t=tileKey(l,v);return [tileSV(t),l,esc(String(v))+(sub?'<em class="bf-sub">'+esc(sub)+'</em>':''),t&&t[1]]}),{cls:'rfacts'}))+
   '<div class="meta">'+gs.map(([g,v])=>'<span>'+esc(v!=null?gLabel(g,v):gname(g)+': n/a')+'</span>').join('')+'</div>'+
   (r.why?'<p>'+esc(r.why)+'</p>':'')+(compact?'<details class="rsteps"><summary>Steps ('+r.steps.length+')</summary>':'')+(compact?'':inSheet?'<h3 class="rp-h">Steps</h3>'+pourBars(sc.steps,sc.water):pourGraph(sc.steps,sc.water))+stepList(sc.steps,r.temp)+tipBox(r.tip)+(compact?'</details>':'')+
   // In the recipe sheet the actions ride along at the bottom, always in reach however far down you are.
   '<div class="actions ib-row'+(inSheet?' sheet-acts':'')+'">'+(inSheet?pbtn('timer','data-timer="'+i+'"','Start timer','main'):ib('timer','data-timer="'+i+'"','Start the timer','main'))+(B.model?ib('cup','data-load="'+i+'"','Brew in the dial-in'):'')+(inSheet?'':icoBtn('share','data-rshare="'+i+'"','Share this recipe')+(r.custom?icoBtn('edit','data-redit="'+esc(r.id)+'"','Edit this recipe'):''))+'</div>'}
let RF=vwGet('rf',[],vwStrs).map(String),RQ='',RLIST=[];
// The recipe filter is a set of picks: "fav", "mine", "champ", "b:<brewer>", "cup:<type>", "col:<collection>". Picks of
// one kind widen the list (V60 or Switch); picks of different kinds narrow it (a Switch recipe that's also a champion's).
const rfKind=k=>/^(b|cup|col):/.test(k)?k.split(':')[0]:'show';
function rfOne(r,k){if(k==='mine')return !!r.custom;if(k==='champ')return !!r.champ;if(k==='fav')return FAVS.has(rkey(r));
  const [t,v]=[k.slice(0,k.indexOf(':')),k.slice(k.indexOf(':')+1)];if(t==='cup')return !!CUPBY[v]&&CUPBY[v][4](r);if(t==='col')return !!COLBY[v]&&COLBY[v][4](r);if(t==='b')return RFAM(r.b)===RFAM(v);return true}
function rfKeep(r){if(!RF.length)return true;const g={};for(const k of RF)(g[rfKind(k)]=g[rfKind(k)]||[]).push(k);return Object.values(g).every(ks=>ks.some(k=>rfOne(r,k)))}
// Shared logs (and so team recipes) only exist when a sync server is set up; SYNC_DB is defined further down.
const TEAM=()=>{try{return !!SYNC_DB}catch(e){return false}};
/* Favorites and recent brews, kept on this phone. A recipe's key survives app updates: its name for built-in
   recipes, its id for yours. */
const rkey=r=>r.custom?'c:'+r.id:'r:'+slug(r.name);
// A champion's recipe keeps its full name ("Chad Wang (Brewers Cup 2017)") as its identity, in saved brews and links; where
// the competition shows as a tag beside it (the list, the recipe page, the timer) the name is just the champion's.
// Only a recipe named for its win ("Chad Wang (Brewers Cup 2017)"); one that is a champion's own named method ("Tetsu Kasuya
// 4:6") keeps its name.
const champNamed=r=>!!(r&&r.champ&&COMPS[r.champ.c]&&r.name===r.champ.who+' ('+COMPS[r.champ.c].short+' '+r.champ.y+')');
const rTitle=r=>champNamed(r)?r.champ.who:r?r.name:'',champTag=r=>r&&r.champ&&COMPS[r.champ.c]?COMPS[r.champ.c].short+' '+r.champ.y:'';
// Lists of recipe keys (plain strings), which load() would drop as it only keeps saved objects.
// Recipes that were the same method in another profile, dose or ratio were folded into one (the dial-in sets those);
// their old keys lead to the recipe they joined.
const RALIAS={'r:switch-neo-percolate-then-immerse':'r:percolate-then-immerse','r:neo-split-pour':'r:split-pour','r:yuma-kawano-neo-recipe':'r:yuma-kawano-recipe','r:tetsu-kasuya-10-pour-on-the-neo':'r:tetsu-kasuya-10-pour','r:4-6-sweeter':'r:tetsu-kasuya-4-6','r:4-6-lighter-and-cleaner':'r:tetsu-kasuya-4-6','r:4-6-fuller-body':'r:tetsu-kasuya-4-6','r:mugen-small-cup':'r:mugen-one-pour',
  'r:kalita-for-darker-roasts':'r:kalita-pulse-pour','r:kalita-big-batch':'r:kalita-pulse-pour','r:long-shot-allonge':'r:classic-espresso-1-2',
  'r:two-cup-v60':'r:the-ultimate-v60','r:neo-switch-percolate-then-immerse':'r:percolate-then-immerse','r:kasuya-hybrid-on-the-neo':'r:hybrid-method-devil-recipe','r:neo-switch-immersion':'r:full-immersion','r:chemex-for-one':'r:classic-chemex'};
const loadKeys=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'&&x.length<120).map(x=>RALIAS[x]||x))]:[]}catch(e){return[]}};
let FAVS=new Set(loadKeys('bb-favs'));
let RECENT=loadKeys('bb-recent').slice(0,8);
const rByKey=k=>{k=RALIAS[k]||k;return RECIPES.findIndex(r=>rkey(r)===k)};
const favCount=()=>RECIPES.filter(r=>FAVS.has(rkey(r))).length;
// Saving a recipe: a rounded bookmark drawn like the rest of the app's icons.
const HEART='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3.5h10a1.5 1.5 0 0 1 1.5 1.5v15.2a.6.6 0 0 1-.95.5L12 16.8l-5.55 3.9a.6.6 0 0 1-.95-.5V5A1.5 1.5 0 0 1 7 3.5z"/></svg>';
const favBtn=r=>{const k=rkey(r),on=FAVS.has(k);return '<button type="button" class="favbtn" data-fav="'+esc(k)+'" aria-pressed="'+on+'" aria-label="'+(on?'Remove from saved':'Save this recipe')+'">'+SXI.bookmark+'</button>'};
function toggleFav(k){if(FAVS.has(k))FAVS.delete(k);else FAVS.add(k);save('bb-favs',[...FAVS]);const on=FAVS.has(k);
  document.querySelectorAll('[data-fav]').forEach(b=>{if(b.dataset.fav===k){b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Remove from saved':'Save this recipe')}});
  toast(on?'Saved':'Removed from saved');if(BUILT.recipes)afterPaint(()=>{renderRHome();if(RF.includes('fav'))renderRecipes()})}
// Hearts work anywhere (cards, recipe sheets, champion sheets) without triggering the card underneath.
document.addEventListener('click',e=>{const b=e.target.closest('[data-fav]');if(b){e.stopPropagation();e.preventDefault();toggleFav(b.dataset.fav)}},true);
// The Recipes page's recent row is redrawn after the sheet that was opened (the timer) has slid in and the phone is
// idle, not in the tap: redrawn there, it restyled some 300 elements of the page under the sheet in the opening frame.
let RHOME_T=0;
function noteRecent(r){if(!r)return;const k=rkey(r);RECENT=[k,...RECENT.filter(x=>x!==k)].slice(0,8);save('bb-recent',RECENT);
  if(BUILT.recipes&&!RHOME_T)RHOME_T=setTimeout(()=>{const go=()=>{RHOME_T=0;renderRHome()};window.requestIdleCallback?requestIdleCallback(go,{timeout:1500}):go()},700)}
// Cup types: a quick way into the recipes by the kind of coffee you want.
const ICED=r=>BREWERS[r.b].type==='Cold'||/\b(iced|cold|flash)\b|đá/i.test(r.name);
// Cup-type icons come from the app's own set (the brewer and hub icons): 24-unit paths, round strokes, in a frosted tile.
const CI=p=>'<span class="cuptile"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg></span>';
const CUPS=[
  // Champions first: the recipes that won world titles lead the row. Each kind wears the app's solid art: the
  // brewer drawings the brewer tiles use, and the trophy.
  ['champ','Champions','Recipes that won world titles','color-mix(in srgb,#E2B866,#9A6A1E)',r=>!!r.champ,()=>SXI.trophy],
  ['pour','Pour-over','Clean, bright, layered','color-mix(in srgb,#D8A15A,#8A5A3B)',r=>['Cone dripper','Flat-bottom dripper','Machine'].includes(BREWERS[r.b].type)&&!ICED(r),()=>brewArt('v60')],
  ['imm','Immersion','Presses, switches, siphons','color-mix(in srgb,#9C7A5B,#4F3A2A)',r=>(BREWERS[r.b].type==='Valve and hybrid'||['frenchpress','siphon'].includes(r.b))&&!ICED(r),()=>brewArt('frenchpress')],
  ['aero','AeroPress','Quick, punchy, travel-ready','color-mix(in srgb,#7FA7A0,#3F6E66)',r=>r.b==='aeropress'&&!ICED(r),()=>brewArt('aeropress')],
  ['esp','Espresso-like','Strong and concentrated','color-mix(in srgb,#B0704A,#5B2E1A)',r=>['Espresso and stovetop','Boiled'].includes(BREWERS[r.b].type)&&!ICED(r),()=>brewArt('moka')],
  ['iced','Iced and cold','Flash brews and cold brews','color-mix(in srgb,#8EB6D0,#4C7390)',ICED,()=>brewArt('cold')]];
const CUPBY=Object.fromEntries(CUPS.map(c=>[c[0],c]));
/* What a recipe asks of you, worked out from its steps: how long it takes, how many pours, and how hard it is. */
// A pour adds water: not a press that ends "and pour", the cup poured out at the end, "the pour should end about here"
// or adding the coffee itself.
const isPourStep=s=>{const x=String(s).replace(/^\s*\d+:\d\d\s*/,'');return /\bpour|\badd\b/i.test(x)&&stepKind(x)!=='press'&&!/should end|\bpour (?:everything |it )?out\b|\binto (?:the |your |small )?(?:finjan )?(?:cups?|server|mugs?|carafe|jug)\b|\badd (?:the |fine |crushed |another \d+g of )?(?:cardamom|sugar|milk|coffee)\b/i.test(x)||/^(?:add|pour)\b[^.;]*\b(?:coffee\b[^.;]*\bwater|\d+\s?g)/i.test(x)&&!/\binto\b/i.test(x)}
const RMETA=new Map();
function rmeta(r){let m=RMETA.get(r);if(m)return m;// The time shown is when the brew is done: the last step's own time when that step ends it ("done", "remove the
  // dripper"), as the pour graph shows; otherwise the timer's total, which gives a last step still going its 30 seconds.
  const pe=parseSteps(r.steps),lastT=Math.max(-1,...pe.map(e=>e.t)),endStep=r.steps.length&&stepKind(r.steps[r.steps.length-1])==='end'&&lastT>0,ct=pe.some(e=>e.t>0)?(endStep?lastT:clockTotal(r.steps,pe)):0,time=ct>0?ct:null,
    pours=r.steps.filter(isPourStep).length,k=r.kind,type=BREWERS[r.b].type;
  const level=r.temp2||['hedrick','kh1','kh2','esp'].includes(k)||pours>=7?'Advanced':pours<=2||['single','imm'].includes(k)||['Valve and hybrid','Immersion and pressure'].includes(type)?'Easy':'Medium';
  const ratio=r.dose&&r.water?'1:'+(Math.round(r.water/r.dose*10)/10):'';
  m={time,pours,level,ratio};RMETA.set(r,m);return m}
const POUR=r=>['Cone dripper','Flat-bottom dripper'].includes(BREWERS[r.b].type)&&!ICED(r);
// Collections: ready-made shelves that cut across brewers.
const COLS=[
  ['start','Start here','Forgiving pour-overs with few steps','#5E8B6F',r=>POUR(r)&&rmeta(r).level==='Easy'],
  ['quick','Under 3 minutes','When you need coffee now','#C27A3A',r=>{const t=rmeta(r).time;return t!=null&&t<=180&&!ICED(r)&&!['esp'].includes(r.kind)}],
  ['one','One pour','Bloom, pour once, done','#3F7C93',r=>POUR(r)&&rmeta(r).pours<=2],
  ['small','One small cup','15g of coffee or less','#9C6B8E',r=>r.dose<=15&&r.water>=150],
  ['big','For sharing','450g of water or more','#7A6A3A',r=>r.water>=450],
  ['adv','Advanced','Two temperatures, fine control','#8E4A3A',r=>rmeta(r).level==='Advanced']];
// The season's collection leads (seasons.js fills it in for the season it is).
const SCOL=['season','Seasonal','','#8A5A3B',()=>false];COLS.unshift(SCOL);
const COLBY=Object.fromEntries(COLS.map(c=>[c[0],c]));
// Brewers that have recipes, in the guide's order, for the brewer shelf and the grouped list.
const RBREWERS=()=>Object.keys(BREWERS).filter(k=>RFAM(k)===k&&RECIPES.some(r=>RFAM(r.b)===k));
// A brewer family's name in the recipe library (the V60 and NEO share one shelf and one group).
// One name per brewer family: the V60 NEO's recipes sit under Hario V60, the NEO Switch's under Hario Switch.
const famName=k=>BREWERS[RFAM(k)].name.replace(/\s*\(.*\)$/,'');
// Brewer icons, drawn like the rest of the app: each brewer with its cup, its steam or its ice.
const BT_ICON={'Cone dripper':'M4.5 4.5h15 M6 4.5l4 6.5h4l4-6.5 M9.6 7.6h4.8 M12 12.6v.8 M7.5 15h9v1.8a3.2 3.2 0 0 1-3.2 3.2h-2.6a3.2 3.2 0 0 1-3.2-3.2z M16.5 16h.7a1.4 1.4 0 0 1 0 2.8h-.9','Flat-bottom dripper':'M4.5 4.5h15 M6 4.5l2.2 6.5h7.6L18 4.5 M8 8h8 M12 12.6v.8 M7.5 15h9v1.8a3.2 3.2 0 0 1-3.2 3.2h-2.6a3.2 3.2 0 0 1-3.2-3.2z M16.5 16h.7a1.4 1.4 0 0 1 0 2.8h-.9','Valve and hybrid':'M4.5 4h15 M6 4l3.6 6h4.8L18 4 M10.6 10h2.8v1.6h-2.8z M12 13v.8 M7.5 15h9v1.8a3.2 3.2 0 0 1-3.2 3.2h-2.6a3.2 3.2 0 0 1-3.2-3.2z M16.5 16h.7a1.4 1.4 0 0 1 0 2.8h-.9',
  'Immersion and pressure':'M6.5 7.5h9v10.5a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2z M15.5 9.5h1.3a1.7 1.7 0 0 1 1.7 1.7v3.6a1.7 1.7 0 0 1-1.7 1.7h-1.3 M5.5 7.5h11 M11 3.5v8 M8.5 11.5h5 M8.5 15h5','Espresso and stovetop':'M6 10h10v3a5 5 0 0 1-10 0z M16 11h2a2 2 0 0 1 0 4h-2 M4 20h14 M9 4c-1 1.5 1 2.5 0 4 M13 4c-1 1.5 1 2.5 0 4',
  'Boiled':'M6.5 9.5h9.5l-1 8.6a2 2 0 0 1-2 1.9H9.5a2 2 0 0 1-2-1.9z M16 11.5l4.5-2.5 M6 9.5h10.5 M9.5 3.5c-1 1.2 1 2 0 3.2 M13 3.5c-1 1.2 1 2 0 3.2','Cold':'M6 6.5h12l-1.5 12.2a1.6 1.6 0 0 1-1.6 1.4H9.1a1.6 1.6 0 0 1-1.6-1.4z M9.2 10.5l2.4-.8.8 2.4-2.4.8z M12.4 14.2l2.4.4-.4 2.4-2.4-.4z M14 6.5l1.6-3.5h2.4','Machine':'M5 3.5h14v5H5z M8 8.5v3 M7 12.5h7v5.5a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z M14 14h.8a1.4 1.4 0 0 1 0 2.8H14 M17.5 8.5v11.5 M4.5 20h15 M8 6h2'};
const bIcon=t=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+(BT_ICON[t]||BT_ICON['Cone dripper'])+'"/></svg>';
function renderRHome(){const QI=(c,p)=>'<span class="qi ic t-'+({'#2F80ED':'h','#C8741F':'c','#E0445A':'l'})[c]+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+p+'"/></svg></span>';
  const again=RECENT.map(rByKey).filter(i=>i>=0).slice(0,6);
  // The one to brew now: the recipe you brewed last, or (before any) a champion's recipe for a brewer you have.
  const mineB=RECIPES.map((r,i)=>i).filter(i=>MYB.some(b=>RFAM(b)===RFAM(RECIPES[i].b))),fi=again.length?again[0]:(mineB.find(i=>RECIPES[i].champ)??mineB[0]??RECIPES.findIndex(r=>r.champ)),fr=RECIPES[fi];
  const fm=fr&&rmeta(fr),pours=fr?(fr.steps||[]).filter(x=>/\b(pour|top up|fill)/i.test(String(x))).length:0;
  // The shelf: tall cards to swipe, each with its brewer on a round plate breaking out of the top. The recipe you
  // brewed last leads (then the others you've brewed lately), then champions' recipes for the brewers you have.
  const mineC=mineB.filter(i=>RECIPES[i].champ),shelf=[...new Set([...again,fi,...mineC,...RECIPES.map((r,i)=>i).filter(i=>RECIPES[i].champ)])].filter(i=>i>=0&&RECIPES[i]).slice(0,6);
  const SHC=['#5A3A26','#3D5747','#33506A','#6A3B35','#4D4566','#5E5330'];
  const shCard=(i,n)=>{const r=RECIPES[i],m=rmeta(r),ag=again.includes(i),who=champNamed(r)?champTag(r):r.by?r.by.split(/,\s*/)[0]:famName(r.b);
    return '<article class="rsh" style="--t:'+SHC[n%SHC.length]+'"><span class="rsh-art" aria-hidden="true">'+brewArt(CANONB(r.b))+'</span>'+
      '<span class="rsh-chip'+(r.champ&&!ag?' ch':'')+'">'+(ag?'Brew again':r.champ?ICO_TROPHY()+'Champion':esc(m.level))+'</span>'+
      '<button type="button" class="rsh-open" data-rfopen="'+i+'"><b>'+esc(rTitle(r))+'</b><small>'+esc(who)+'</small></button>'+
      '<div class="rsh-f"><span>'+[r.dose+' g',r.water+' g',m.time!=null?mmss(m.time):''].filter(Boolean).join(' · ')+'</span>'+
      '<button type="button" class="rsh-play" data-ftimer="'+i+'" aria-label="Start the timer for '+esc(r.name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></button></div></article>'};
  // What to show, in the app's round-icon tab strip: all, champions, yours, saved, and a surprise pick.
  const RQB=(q,n,d,on)=>'<button type="button" data-q="'+q+'"'+(on==null?'':' aria-pressed="'+on+'"')+' aria-label="'+n+'"'+(q==='surprise'?' class="rp-sur"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg><span>'+n+'</span></button>',r1=k=>RF.length===1&&RF[0]===k;
  $('rhome').innerHTML='<div class="seg scrollrow ntab filters rpills" role="group" aria-label="Show">'+
    RQB('all','All',ICO.book,!RF.length)+RQB('champ','Champions',ICO.trophy,r1('champ'))+RQB('mine','Yours',ICO.pencil,r1('mine'))+RQB('fav','Saved',LI.mark,r1('fav'))+RQB('surprise','Surprise me',LI.dice,null)+'</div>'+
    // Your brewers as pills, each drawn as itself: the one you pick is the dark pill, like the open tab.
    '<div class="bshelf" role="group" aria-label="By brewer">'+RBREWERS().map(k=>'<button type="button" data-rb="'+k+'" aria-pressed="'+RF.includes('b:'+k)+'"><span class="bi" aria-hidden="true">'+brewArt(k)+'</span><span class="bs-tx"><b>'+esc(famName(k))+'</b></span></button>').join('')+'</div>'+
    (shelf.length?'<div class="rshelf">'+shelf.map(shCard).join('')+'</div>':'')+
    '<h3 class="rh">Brew by kind</h3><div class="cups">'+CUPS.map(([k,n,d,g,f,ic])=>'<button type="button" class="cupcard" data-cup="'+k+'" aria-pressed="'+RF.includes('cup:'+k)+'"><span class="cupart" style="--g:'+g+'">'+ic()+'</span><b>'+esc(n)+'</b></button>').join('')+'</div>'+
    '<h3 class="rh">Collections</h3><div class="colshelf">'+COLS.map(([k,n,d,c,f])=>'<button type="button" data-col="'+k+'" aria-pressed="'+RF.includes('col:'+k)+'" style="--cc:'+c+'"><b>'+esc(n)+'</b><small>'+esc(d)+'</small></button>').join('')+'</div>'}
const ICO_TROPHY=()=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICO.trophy+'"/></svg>';
// A random recipe for the brewers you have (a family counts), never the last pick twice running.
function surpriseRecipe(){const mine=RECIPES.map((r,i)=>i).filter(i=>MYB.some(b=>RFAM(b)===RFAM(RECIPES[i].b)));
    const all=mine.length?mine:RECIPES.map((r,i)=>i),pool=all.length>1?all.filter(i=>i!==LASTSURP):all;LASTSURP=pool[Math.floor(Math.random()*pool.length)];openRecipe(LASTSURP);
    if(!mine.length)toast(MYB.length?'No recipes for your brewers yet, so this is from all of them':'Add your brewers in Gear and Surprise me picks from those');}
// A filter change only moves which shelf card is picked: the home's cards keep their elements.
function markRHome(){const h=$('rhome');if(!h.firstChild){renderRHome();return}
  h.querySelectorAll('.rpills [data-q]').forEach(b=>{const q=b.dataset.q;if(q==='surprise')return;const on=String(q==='all'?!RF.length:RF.length===1&&RF[0]===q);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)});
  h.querySelectorAll('[data-rb],[data-col],[data-cup]').forEach(b=>{const k=b.dataset.rb?'b:'+b.dataset.rb:b.dataset.col?'col:'+b.dataset.col:'cup:'+b.dataset.cup;const on=String(RF.includes(k));if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)})}
function showRecipeList(){renderRecipes();markRHome();requestAnimationFrame(()=>$('rall').scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'}))}
$('rhome').onclick=e=>{const q=e.target.closest('[data-q]'),a=e.target.closest('[data-again]'),c=e.target.closest('[data-cup]'),bb=e.target.closest('[data-rb]'),co=e.target.closest('[data-col]');
  if(a){openRecipe(+a.dataset.again);return}{const fo=e.target.closest('[data-rfopen]');if(fo){openRecipe(+fo.dataset.rfopen);return}}{const ft=e.target.closest('[data-ftimer]');if(ft){openTimer(+ft.dataset.ftimer);return}}
  const pick=k=>{RF=RF.length===1&&RF[0]===k?[]:[k];RQ='';$('rsearch').value='';showRecipeList()};
  if(c){pick('cup:'+c.dataset.cup);return}if(bb){pick('b:'+bb.dataset.rb);return}if(co){pick('col:'+co.dataset.col);return}
  if(!q)return;const k=q.dataset.q;
  // Surprise me draws from recipes for the brewers you have (a family counts: a V60 covers NEO recipes, a Switch its
  // immersion ones), and never repeats the last pick straight away. With no brewers set, it uses every recipe.
  // With coffees in the gallery, Surprise me makes a new recipe for one of them; the maker can still pull a random one from the list.
  if(k==='surprise'){if(window.BEANS_OK&&BEANS.length)openMakeRecipe(null,true);else surpriseRecipe();return}
  if(k==='mine'){if(!CREC.length){openRecipeEditor(null);return}RF=['mine']}
  if(k==='fav'){if(!favCount()){toast('Tap the bookmark on any recipe to save it here');return}RF=['fav']}
  if(k==='all')RF=[];if(k==='champ')RF=RF.length===1&&RF[0]==='champ'?[]:['champ'];
  RQ='';$('rsearch').value='';showRecipeList()};
$('rsearch').oninput=e=>{RQ=e.target.value;if(RQ.trim()&&RF.length){RF=[];markRHome()}soon(renderRecipes)}; // a search looks through every recipe
// Two levels of order: a main one and a second one within it ("Brewer, then Level"). Brewer and Level also group the
// list under headings.
const RSORTS={brewer:'Brewer',level:'Level',quick:'Quickest',az:'A to Z',temp:'Hottest',strong:'Strongest'};
const RS_HINT={brewer:'Grouped by brewer',level:'Easy first, grouped by level',quick:'Shortest brew first',az:'By name',temp:'Hottest water first',strong:'Strongest ratio first'};
const LV_ORDER={Easy:0,Medium:1,Advanced:2};
let RSORT=(()=>{try{const v=VW_KEEP?localStorage.getItem('bb-rsort'):null;return RSORTS[v]?v:'brewer'}catch(e){return'brewer'}})();
let RSORT2=(()=>{try{const v=VW_KEEP?localStorage.getItem('bb-rsort2'):null;return v===''||RSORTS[v]?v:'level'}catch(e){return'level'}})();
const RCMP={brewer:(a,b)=>{const o=Object.keys(BREWERS);return o.indexOf(RFAM(a.b))-o.indexOf(RFAM(b.b))},level:(a,b)=>LV_ORDER[rmeta(a).level]-LV_ORDER[rmeta(b).level],
  quick:(a,b)=>(rmeta(a).time??1e9)-(rmeta(b).time??1e9),az:(a,b)=>a.name.localeCompare(b.name),temp:(a,b)=>(+b.temp||0)-(+a.temp||0),
  strong:(a,b)=>(a.water/a.dose||99)-(b.water/b.dose||99)};
const rsortLabel=()=>RSORTS[RSORT]+(RSORT2&&RSORT2!==RSORT?' · '+RSORTS[RSORT2]:'');
function saveRSort(){try{localStorage.setItem('bb-rsort',RSORT);localStorage.setItem('bb-rsort2',RSORT2)}catch(e){}}
// The sort sheet: the main order as a list, the second order as chips (anything but the main one, or nothing).
function openRSort(){openChoices({title:'Sort recipes',one:'recipe',get:k=>k==='s1'?RSORT:(RSORT2===RSORT?'':RSORT2),
  set:(k,v)=>{if(k==='s1'){RSORT=v;if(RSORT2===RSORT)RSORT2=RSORT==='level'?'quick':'level'}else RSORT2=v},render:()=>{if(RSORT2===RSORT)RSORT2=RSORT==='level'?'quick':'level';saveRSort();renderRecipes()},count:()=>RLIST.length,
  secs:()=>[{h:'Sort by',key:'s1',opts:Object.keys(RSORTS).map(k=>[k,RSORTS[k],RS_HINT[k]])},{h:'Then by',key:'s2',chips:1,opts:['',...Object.keys(RSORTS)].filter(k=>k!==RSORT).map(k=>[k,k?RSORTS[k]:'Nothing'])}]})}
const rfName=k=>k==='fav'?'Saved':k==='mine'?(TEAM()?'Yours and your team’s':'Yours'):k==='champ'?'Champions':k.startsWith('cup:')&&CUPBY[k.slice(4)]?CUPBY[k.slice(4)][1]
  :k.startsWith('b:')&&BREWERS[k.slice(2)]?famName(RFAM(k.slice(2))):k.startsWith('col:')&&COLBY[k.slice(4)]?COLBY[k.slice(4)][1]:k;
const RF_NAME=()=>selName(RF,rfName,'All recipes');
// One recipe as a row: the name and its tags; the level and who it's from on one line; the numbers in one strip.
// The bookmark sits level with the name and the play button level with the numbers.
const rBadge=(k,d,label)=>'<i class="rr-badge '+k+'" role="img" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+(d[0]==='<'?d:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')+'</i>';
const RR_IC={time:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9.5V13l2.5 1.6M10 3h4"/></svg>',
  temp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z"/><path d="M12 17v-5"/></svg>'};
// o.lv false: the level is already the heading. o.brewer: say which brewer (when the list isn't grouped by brewer).
function rrow(r,i,o={}){const m=rmeta(r),lv={Easy:'e',Medium:'i',Advanced:'a'}[m.level],who=champNamed(r)?'':r.by?r.by.split(/,\s*/)[0].replace(/\s*\([^)]*\)\s*$/,''):'';
  // A champion's recipe and your own carry a small round badge beside the name (a trophy, a person), not a word in
  // the line under it; the words are kept for screen readers and the long-press title. The NEO tag stays a word.
  // The line under the name wraps whole items: each carries its "·" in front, and a line never starts or ends on one
  // (the separator of an item that opens a line sits in a strip clipped off at the left).
  const tags=(BTAG[r.b]?'<span class="rr-tag neo">'+BTAG[r.b]+'</span>':'');
  const marks=(r.champ?rBadge('champ',SXI.trophy,champTag(r)+' champion'):'')+(r.custom?rBadge('ours',SXI.person,r.author&&r.author!==ME?'From '+r.author:'Your recipe'):'');
  const st=['<span class="rr-dose">'+r.dose+'<i aria-hidden="true">→</i>'+r.water+'<em>g</em></span>',m.ratio?'<span>'+m.ratio+'</span>':'',
    m.time!=null?'<span>'+RR_IC.time+mmss(m.time)+'</span>':'',r.temp?'<span>'+RR_IC.temp+r.temp+'°</span>':''].filter(Boolean).join('');
  return '<article class="rrow'+(r.custom?' mine':'')+'"><button type="button" class="rr-open" data-open="'+i+'"><span class="rr-ic" aria-hidden="true">'+(r.kind==='46'?'<b>4:6</b>':bIcon((BREWERS[r.b]||{}).type))+'</span><span class="rr-tx">'+
    '<span class="rr-t"><b>'+esc(rTitle(r))+'</b>'+marks+'</span>'+
    '<span class="rr-by"><span class="rr-ln">'+(tags?'<span class="rr-it ns">'+tags+'</span>':'')+[o.lv===false?'':'<span class="lv lv-'+lv+'"><i aria-hidden="true"></i>'+m.level+'</span>',o.brewer?'<span class="rr-bw">'+esc(famName(r.b))+'</span>':'',who?'<span class="rr-who">'+esc(who)+'</span>':''].filter(Boolean).map(x=>'<span class="rr-it">'+x+'</span>').join('')+'</span></span>'+
    '<span class="rr-m" aria-label="'+esc([r.dose+' g coffee, '+r.water+' g water',m.ratio,m.time!=null?mmss(m.time):'',r.temp?r.temp+'°C':''].filter(Boolean).join(', '))+'">'+st+'</span></span></button>'+
    '<div class="rr-side">'+favBtn(r)+'<button type="button" class="rr-play" data-timer="'+i+'" aria-label="Start the timer for '+esc(r.name)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></button></div></article>'}
// One recipe as a card, two to a row: its brewer drawn on a tinted top (a trophy in the corner for a champion's
// recipe, the bookmark opposite), its name and who it's from, then how long it takes and its ratio beside a dark round
// play button. The whole card opens the recipe.
function rcard(r,i,o={}){const m=rmeta(r),who=champNamed(r)?champTag(r):r.by?r.by.split(/,\s*/)[0].replace(/\s*\([^)]*\)\s*$/,''):(o.brewer?famName(r.b):m.level);
  const marks=(r.champ?rBadge('champ',SXI.trophy,champTag(r)+' champion'):'')+(r.custom?rBadge('ours',SXI.person,r.author&&r.author!==ME?'From '+r.author:'Your recipe'):'');
  const ic=d=>'<i aria-hidden="true">'+(SXI[d]||'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>')+'</i>',g=[S.grinder,...MYG].find(q=>GRINDERS[q]&&settingFor(q,r.b,r.off||0)!=null),gv=g!=null?settingFor(g,r.b,r.off||0):null;
  // On the brewer's tile, a glass strip with the water's heat, the ratio and the grind on your grinder (the Brew page's
  // marks); under the name, one dark pill that starts the timer, with the time and the coffee and water it takes.
  const fr=(v,lo,hi)=>clamp((v-lo)/Math.max(1e-9,hi-lo),0,1),G=g!=null?GRINDERS[g]:null;
  const strip=[r.temp?['thermo',r.temp+'°','Water temperature',fr(r.temp,85,100)]:null,m.ratio?['scale',m.ratio,'Ratio',fr(r.water/r.dose,12,20)]:null,
    gv!=null?['gauge',String(dial(g,gv)),'Grind on the '+gname(g),G?fr(gv,G.min,G.max):.5]:null].filter(Boolean);
  return '<article class="rrow rcard'+(r.custom?' mine':'')+'"><button type="button" class="rr-open" data-open="'+i+'"><span class="rc-top"><span class="rc-art" aria-hidden="true">'+brewArt(CANONB(r.b))+'</span>'+
    (strip.length?'<span class="rc-strip">'+strip.map(([d,v,t,f])=>'<em title="'+esc(t)+'"><span class="rc-g"><svg viewBox="0 0 40 40" class="rc-ring"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+Math.round(f*100)+' 100" transform="rotate(-90 20 20)"/></svg>'+ic(d)+'</span><b>'+esc(v)+'</b></em>').join('')+'</span>':'')+'</span>'+
    '<span class="rc-tx"><span class="rr-t"><b>'+esc(rTitle(r))+'</b></span><span class="rc-by">'+esc(who)+'</span></span></button>'+
    '<span class="rc-marks">'+marks+'</span>'+favBtn(r)+
    '<button type="button" class="rr-play rc-go" data-timer="'+i+'" aria-label="Start the timer for '+esc(r.name)+'"><span class="rc-w"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></span>'+
    '<span class="rc-gt"><b>'+(m.time!=null?mmss(m.time):'Brew')+'</b><small><span>'+ic('drop')+r.dose+' → '+r.water+' g</span></small></span></button></article>'}
// The recipe list is long (about 3,000 elements for every recipe): the first dozen rows are drawn at once and the
// rest in blocks of ten as they come within a couple of screens of view, so opening and filtering Recipes stays quick.
const RLZ=new Map();let RLZN=0;
function lzRows(rows,o){let h='';for(let k=0;k<rows.length;k+=10){const blk=rows.slice(k,k+10);
  if(RLZN<12){h+=blk.map(([r,i])=>rcard(r,i,o)).join('');RLZN+=blk.length;continue}
  const id=RLZ.size+1;RLZ.set(id,[blk,o]);h+='<div class="rlz" data-lz="'+id+'" style="height:'+Math.ceil(blk.length/2)*262+'px"></div>'}return '<div class="rcgrid">'+h+'</div>'}
function lzFill(el){const v=RLZ.get(+el.dataset.lz);if(!v){el.remove();return}RLZ.delete(+el.dataset.lz);if(RLZ_IO)RLZ_IO.unobserve(el);el.insertAdjacentHTML('afterend',v[0].map(([r,i])=>rcard(r,i,v[1])).join(''));el.remove()}
const RLZ_IO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)lzFill(e.target)}),{rootMargin:'1600px 0px'}):null;
let RGRIND='';
function renderRecipes(){RGRIND=S.grinder;
  RF=RF.filter(k=>k==='mine'?CREC.length:k==='fav'?favCount():k==='champ'||(k.startsWith('b:')&&BREWERS[k.slice(2)])||(k.startsWith('col:')&&COLBY[k.slice(4)])||(k.startsWith('cup:')&&CUPBY[k.slice(4)]));vwSet('rf',RF);
  const bs=RF.filter(k=>k.startsWith('b:')),rb=bs.length===1?bs[0].slice(2):null;
  {const fb=$('rfiltbtn'),on=RF.length>0;fb.setAttribute('aria-pressed',on);fb.setAttribute('aria-label','Filter recipes: '+RF_NAME());fb.title='Filter: '+RF_NAME()}
  const q=fold(RQ.trim());
  let list=RECIPES.map((r,i)=>[r,i]).filter(([r])=>rfKeep(r)&&(!q||fold([r.name,r.by,r.why,BREWERS[r.b].name,BREWERS[r.b].type].join(' ')).includes(q)));
  // Main order, then the second, then your own recipes first, then the list's own order.
  const c1=RCMP[RSORT],c2=RSORT2&&RSORT2!==RSORT?RCMP[RSORT2]:null;
  list.sort((a,b)=>c1(a[0],b[0])||(c2?c2(a[0],b[0]):0)||((b[0].custom?1:0)-(a[0].custom?1:0))||a[1]-b[1]);
  RLIST=list;updShare();$('rall').textContent=RF_NAME();
  {const sb=$('rsortbtn');sb.setAttribute('aria-label','Sort recipes: '+rsortLabel());sb.title='Sort: '+rsortLabel()}
  let html='';RLZ.clear();RLZN=0;
  if(RSORT==='brewer'&&!rb){const groups=new Map();for(const x of list){const k=RFAM(x[0].b);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
    for(const [k,g] of groups){const B=BREWERS[k];
      html+='<div class="rgrp"><h4><span class="bi">'+brewArt(k)+'</span><span>'+esc(famName(k))+'</span></h4>'+lzRows(g,{})+'</div>'}}
  else if(RSORT==='level'){const groups=new Map();for(const x of list){const k=rmeta(x[0]).level;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x)}
    for(const [k,g] of groups){const lv={Easy:'e',Medium:'i',Advanced:'a'}[k];
      html+='<div class="rgrp"><h4><span class="bi lvbi lv-'+lv+'" aria-hidden="true"><i></i></span><span>'+k+'</span></h4>'+lzRows(g,{lv:false,brewer:!rb})+'</div>'}}
  else html='<div class="rgrp">'+lzRows(list,{brewer:!rb})+'</div>';
  $('rgrid').innerHTML=list.length?html:'<p class="hint">No recipes match. Try a shorter search, or pick All.</p>';
  if(RLZ.size)$('rgrid').querySelectorAll('.rlz').forEach(el=>RLZ_IO?RLZ_IO.observe(el):lzFill(el));
  if(!$('rhome').firstChild)renderRHome();
}
$('rsortbtn').onclick=()=>openRSort();
// The filter sheet: what to show, or one brewer, cup type or collection. One filter at a time, like the shelves above.
const BTYPEN=t=>({'Cone dripper':'Cone drippers','Flat-bottom dripper':'Flat bottoms','Valve and hybrid':'Valve and hybrid','Immersion and pressure':'Immersion and press','Espresso and stovetop':'Espresso and stovetop','Boiled':'Traditional','Cold':'Cold and batch','Machine':'Cold and batch'}[t]||'Other');
function openRFilter(){const cnt=n=>nOf(n,'recipe');
  // Every section edits the one set of picks, each its own kind of pick.
  const part=t=>RF.filter(k=>rfKind(k)===t);
  openChoices({title:'Filter recipes',one:'recipe',get:t=>part(t),set:(t,v)=>{RF=[...RF.filter(k=>rfKind(k)!==t),...v]},render:()=>{RQ='';$('rsearch').value='';renderRecipes();markRHome()},
    count:()=>RECIPES.filter(rfKeep).length,
    secs:()=>[{h:'Show',key:'show',multi:true,chips:1,opts:[['all','All recipes',cnt(RECIPES.length)]].concat(favCount()?[['fav','Saved',cnt(favCount())]]:[],CREC.length?[['mine',TEAM()?'Yours and your team’s':'Yours',cnt(CREC.length)]]:[],[['champ','Champions',cnt(RECIPES.filter(r=>r.champ).length)]])},
      // Brewers by kind (cone drippers, flat bottoms, valves…), each kind under its own small label; Champions is in Show.
      {h:'Brewer',key:'b',multi:true,chips:1,opts:RBREWERS().map(k=>['b:'+k,famName(k),'',BTYPEN((BREWERS[k]||{}).type)])},{h:'Cup type',key:'cup',multi:true,chips:1,opts:CUPS.filter(c=>c[1]!=='Champions').map(c=>['cup:'+c[0],c[1]])},{h:'Collection',key:'col',multi:true,chips:1,opts:COLS.map(c=>['col:'+c[0],c[1]])}]})}
$('rfiltbtn').onclick=()=>openRFilter();
function recipeAct(e){const ed=e.target.closest('[data-redit]');if(ed){openRecipeEditor(CREC.find(r=>r.id===ed.dataset.redit));return true}
  const b=e.target.closest('[data-load],[data-plan],[data-timer],[data-rshare]');if(!b)return false;if(b.dataset.rshare){openShare(recipeDoc(+b.dataset.rshare));return true}
  if(b.dataset.timer){openTimer(+b.dataset.timer);return true}
  if(b.dataset.load)loadRecipe(+b.dataset.load);else planRecipe(+b.dataset.plan);return true}
// Wrapped: a handler property that returns false cancels the tap, which kept "Steps" from opening.
$('rgrid').onclick=e=>{const o=e.target.closest('[data-open]');if(o){const i=+o.dataset.open;tapOpen(o,()=>openRecipe(i));return}recipeAct(e)};
// A recipe opened from a shared link.
/* ---------- Comparing two recipes ----------
   Side by side: the numbers (coffee, water, ratio, temperature, grind on your grinder, pours, time) with the ones
   that differ marked, a plain summary of what changes from the first to the second, and both recipes' steps. */
const stepSecs=s=>{const m=String(s).match(/^(\d+):(\d\d)/);return m?+m[1]*60+ +m[2]:null};
function recipeFacts(r){const st=r.steps||[],ts=st.map(stepSecs).filter(x=>x!=null),g=MYG[0],gv=g?settingFor(g,r.b,r.off):null;
  return{brewer:(BREWERS[r.b]||{}).name||r.b,dose:r.dose,water:r.water,ratio:r.water/r.dose,temp:r.temp||0,temp2:r.temp2||0,off:r.off||0,grind:g&&gv!=null?dial(g,gv):'',gname:g?gname(g):'',
    pours:st.filter(isPourStep).length,time:ts.length?Math.max(...ts):0,steps:st}}
const rcTime=s=>s?mmss(s):'–';
function compareSummary(a,b){const A=recipeFacts(a),B=recipeFacts(b),out=[],n=(v,u)=>Math.round(Math.abs(v)*10)/10+u;
  if(A.brewer!==B.brewer)out.push('a '+B.brewer+' instead of a '+A.brewer);
  if(Math.abs(B.dose-A.dose)>=0.5)out.push(n(B.dose-A.dose,' g')+' '+(B.dose>A.dose?'more':'less')+' coffee');
  if(Math.abs(B.ratio-A.ratio)>=0.3)out.push(B.ratio>A.ratio?'a longer ratio (1:'+B.ratio.toFixed(1)+')':'a tighter ratio (1:'+B.ratio.toFixed(1)+')');
  if(A.temp&&B.temp&&B.temp!==A.temp)out.push(n(B.temp-A.temp,'°C')+' '+(B.temp>A.temp?'hotter':'cooler'));
  if(Math.abs(B.off-A.off)>=0.2)out.push(B.off>A.off?'a finer grind':'a coarser grind');
  if(B.pours!==A.pours&&A.pours&&B.pours)out.push(Math.abs(B.pours-A.pours)+' '+(B.pours>A.pours?'more':'fewer')+' pour'+(Math.abs(B.pours-A.pours)===1?'':'s'));
  if(A.time&&B.time&&Math.abs(B.time-A.time)>=15)out.push('finishes '+rcTime(Math.abs(B.time-A.time))+' '+(B.time>A.time?'later':'sooner'));
  return out}
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openComparePick(i){if(fromTap(()=>openComparePickNow(i)))return;openComparePickNow(i)}
function openComparePickNow(i){const d=$('vd'),r=RECIPES[i];let q='';
  const list=()=>RECIPES.map((x,k)=>[x,k]).filter(([x,k])=>k!==i&&(!q||(x.name+' '+(x.by||'')+' '+((BREWERS[x.b]||{}).name||'')).toLowerCase().includes(q))).sort((a,b)=>(b[0].b===r.b)-(a[0].b===r.b));
  const rows=()=>{const l=list(),same=l.filter(([x])=>x.b===r.b),rest=l.filter(([x])=>x.b!==r.b),row=([x,k])=>'<button type="button" class="rcp-row" data-rcp="'+k+'"><b>'+esc(x.name)+'</b><small>'+esc([(BREWERS[x.b]||{}).name,x.dose+' g : '+x.water+' g',x.temp?x.temp+'°C':''].filter(Boolean).join(' · '))+'</small></button>';
    return(same.length?'<h3 class="rcp-h">Same brewer</h3>'+same.map(row).join(''):'')+(rest.length?'<h3 class="rcp-h">Other brewers</h3>'+rest.map(row).join(''):'')+(!l.length?'<p class="hint">No recipe matches.</p>':'')};
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><button type="button" class="vd-back" id="rcp-back">‹ '+esc(r.name)+'</button><span class="pill"><i style="background:var(--cherry)"></i>Compare</span><h2 id="vd-title">Compare with…</h2>'+
    '<input type="search" id="rcp-q" class="rcp-q" placeholder="Search recipes" aria-label="Search recipes" autocomplete="off"></div><div class="vd-body"><div class="rcp-list" id="rcp-list">'+rows()+'</div></div>';
  $('rcp-q').oninput=e=>{q=e.target.value.trim().toLowerCase();$('rcp-list').innerHTML=rows()};
  $('rcp-list').onclick=e=>{const b=e.target.closest('[data-rcp]');if(b)openCompare(i,+b.dataset.rcp)};
  $('rcp-back').onclick=()=>openRecipe(i);$('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openCompare(i,j){if(fromTap(()=>openCompareNow(i,j)))return;openCompareNow(i,j)}
function openCompareNow(i,j){const d=$('vd'),a=RECIPES[i],b=RECIPES[j],A=recipeFacts(a),B=recipeFacts(b),sum=compareSummary(a,b);
  const rows=[['Brewer',A.brewer,B.brewer],['Coffee',A.dose+' g',B.dose+' g'],['Water',A.water+' g',B.water+' g'],['Ratio','1:'+A.ratio.toFixed(1),'1:'+B.ratio.toFixed(1)],
    ['Water temp',A.temp?A.temp+'°C'+(A.temp2?' → '+A.temp2+'°C':''):'–',B.temp?B.temp+'°C'+(B.temp2?' → '+B.temp2+'°C':''):'–'],
    ...(A.grind||B.grind?[['Grind'+(A.gname?' · '+A.gname:''),A.grind||'–',B.grind||'–']]:[]),['Pours',A.pours?String(A.pours):'–',B.pours?String(B.pours):'–'],['Total time',rcTime(A.time),rcTime(B.time)]];
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><button type="button" class="vd-back" id="rc-back">‹ '+esc(a.name)+'</button><span class="pill"><i style="background:var(--cherry)"></i>Compare</span><h2 id="vd-title" class="rc-title">'+esc(a.name)+' <span>vs</span> '+esc(b.name)+'</h2></div>'+
    '<div class="vd-body">'+(sum.length?'<div class="rc-sum"><b>'+esc(b.name)+' uses</b><ul>'+sum.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul></div>':'<div class="rc-sum"><b>The numbers are the same.</b><ul><li>They differ only in how the water goes in: see the steps.</li></ul></div>')+
      '<table class="rc-tab"><thead><tr><th scope="col"><span class="sr">Detail</span></th><th scope="col"><button type="button" class="rc-open" data-rco="'+i+'">'+esc(a.name)+'</button></th><th scope="col"><button type="button" class="rc-open" data-rco="'+j+'">'+esc(b.name)+'</button></th></tr></thead><tbody>'+
      rows.map(([k,x,y])=>'<tr'+(x!==y?' class="diff"':'')+'><th scope="row">'+esc(k)+'</th><td>'+esc(x)+'</td><td>'+esc(y)+'</td></tr>').join('')+'</tbody></table>'+
      '<h3 class="rcp-h">Steps</h3><div class="rc-steps"><div><b>'+esc(a.name)+'</b><ol>'+withTotals(A.steps).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div><div><b>'+esc(b.name)+'</b><ol>'+withTotals(B.steps).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div></div>'+
      '<div class="actions ib-row sheet-acts">'+ib('swap','id="rc-swap"','Swap sides')+ib('cmp','id="rc-other"','Compare another recipe')+'</div></div>';
  $('vd-in').onclick=e=>{const o=e.target.closest('[data-rco]');if(o){openRecipe(+o.dataset.rco);return}};
  $('rc-back').onclick=()=>openRecipe(i);$('rc-swap').onclick=()=>openCompare(j,i);$('rc-other').onclick=()=>openComparePick(i);$('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
function openRecipe(i){const r=RECIPES[i],B=BREWERS[r.b],d=$('vd'),shared=!!(r.custom&&r.author&&r.author!==ME);
  // Share and Edit sit in the sheet's header with Save, as on a coffee's page.
  const tools='<span class="vd-tools">'+favBtn(r)+'<button type="button" class="vd-tool" data-rshare="'+i+'" aria-label="Share this recipe" title="Share">'+SXI.share+'</button>'+
    (r.custom?'<button type="button" class="vd-tool" data-redit="'+esc(r.id)+'" aria-label="Edit this recipe" title="Edit">'+SXI.pencil+'</button>':'')+'</span>';
  // The recipe's page: a dark top with its brewer on a big round plate breaking out of it, the recipe's shape as chips
  // under it, then its name and who it's from.
  const rm=rmeta(r),rpCh=[r.champ?champTag(r)+' champion':''].filter(Boolean);
  d.querySelector('#vd-in').innerHTML='<div class="vd-head rp-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button>'+tools+'<span class="rp-plate" aria-hidden="true">'+brewArt(CANONB(r.b))+'</span><span class="rp-chips">'+rpCh.map(x=>'<span>'+esc(x)+'</span>').join('')+'</span>'+'<span class="pill'+(r.champ?' pill-champ':'')+'">'+(r.champ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICO.trophy+'"/></svg>':'<i style="background:var(--cherry)"></i>')+(B&&!r.champ?esc(famName(r.b))+' · ':'')+(r.custom?(shared?'Shared recipe':'Your recipe'):r.champ?esc(champTag(r)):'Recipe')+'</span><h2 id="vd-title">'+esc(rTitle(r))+'</h2>'+
     '<p class="hint vd-by">'+[shared?'From '+r.author:champNamed(r)?(r.by||'').replace(/^[^,]*,\s*/,'').replace(/^./,c=>c.toUpperCase()):r.by,B&&B.name].filter(Boolean).map(x=>'<span class="vd-by-p">'+esc(x)+'</span>').join('<span aria-hidden="true"> · </span>')+'</p></div>'+
   '<div class="vd-body rp-body"><div class="rscale rs2" role="group" aria-label="Scale this recipe">'+
     // The coffee as the app's dock: less and more as round buttons either side of a cream pill with the bean and the grams.
     '<div class="rs-dock">'+ib('minus','data-rsd="-1"','Less coffee','sm')+'<span class="rs-v"><i aria-hidden="true">'+SXI.bean+'</i><span class="rs-vt"><span class="rs-k">Your brew</span><b id="rs-d"></b></span></span>'+ib('plus','data-rsd="1"','More coffee','sm')+'</div>'+
     // Under it, three tiles: the water it takes, the ratio, and the iced switch.
     '<span class="rs-wr"><span class="rs-t"><i aria-hidden="true">'+SXI.drop+'</i><small id="rs-w"></small></span><span class="rs-t"><i aria-hidden="true">'+SXI.scale+'</i><span class="rs-r" id="rs-r"></span></span><button type="button" class="ib rs-ice" id="rs-ice" aria-pressed="false" aria-label="Iced: brew over ice" title="Iced: brew over ice">'+bIc('ice')+'<span>Iced</span><i class="rs-sw" aria-hidden="true"></i></button></span></div><div id="rs-body"></div>'+'</div>';
  // Scale it: the coffee in 1 g steps (the water, pours and pour chart follow at the recipe's ratio; in a dripper the
  // grind and the pour times follow too, see doseOff),
  // and Iced brews the same coffee with 60 % of the water hot, straight onto the rest as ice.
  const RS={d:r.dose,iced:false};
  const rs=()=>{const w=Math.round(RS.d*r.water/r.dose),hot=RS.iced?Math.round(w*.6):w,ice=w-hot;let steps=scaleSteps(r,RS.d,hot);
    if(RS.iced)steps=['Put '+ice+' g of ice in the server, then brew onto it'].concat(steps);
    return Object.assign({},r,{dose:RS.d,water:hot,steps,ice,iced:RS.iced,total:w,off:(r.off||0)+doseOff(r,RS.d)})};
  const paintRS=()=>{const x=rs();$('rs-d').innerHTML=x.dose+'<em> g coffee</em>';$('rs-r').textContent='1:'+Math.round((x.iced?x.total:x.water)/x.dose*10)/10;$('rs-w').textContent=x.iced?x.water+' g hot + '+x.ice+' g ice':x.water+' g water';
    $('rs-body').innerHTML=recipeBody(x,i,false,true);{const row=$('rs-body').querySelector('.ib-row');if(row){const bi=x.custom&&x.base?rByKey(x.base):-1;row.insertAdjacentHTML('beforeend',(bi>=0?ib('cmp','data-rorig="'+bi+'"','Compare with the original'):ib('cmp','data-rcmp="'+i+'"','Compare with another recipe'))+(x.custom?'':ib('edit','data-rmine="'+i+'"','Make it yours')))}}$('rs-ice').setAttribute('aria-pressed',RS.iced)};
  paintRS();
  d.querySelector('.rscale').onclick=e=>{const b=e.target.closest('[data-rsd]');if(b){RS.d=Math.max(6,Math.min(80,RS.d+(+b.dataset.rsd)));paintRS();return}if(e.target.closest('#rs-ice')){RS.iced=!RS.iced;paintRS()}};
  // Brewed as scaled: the timer gets the scaled steps, the dial-in the scaled dose.
  const scaledAct=e=>{if(RS.d===r.dose&&!RS.iced)return false;const t=e.target.closest('[data-timer],[data-load]');if(!t)return false;const x=rs();d.close();
    if(t.dataset.load){loadRecipe(i);S.dose=x.dose;S.wfix=null;retuneIfAuto();return true}
    const g=MYG.find(q=>settingFor(q,r.b,x.off)!=null);openTimer(i,{r:{dose:x.dose},water:x.water,steps:x.steps,temp:r.temp,grinder:g,set:g?{[g]:settingFor(g,r.b,x.off)}:{}});return true};
  d.querySelector('.vd-head').onclick=e=>{const t=e.target.closest('[data-rshare],[data-redit]');if(!t)return;if(t.dataset.redit)d.close();recipeAct(e)};
  d.querySelector('.vd-body').onclick=e=>{const cm=e.target.closest('[data-rcmp]');if(cm){openComparePick(+cm.dataset.rcmp);return}
    const og=e.target.closest('[data-rorig]');if(og){openCompare(i,+og.dataset.rorig);return}
    const mn=e.target.closest('[data-rmine]');if(mn){const x=rs();openRecipeEditor({b:r.b,base:rkey(r),name:mineName(r.name),by:'Adapted from '+(r.by||r.name),dose:x.dose,water:x.water,temp:r.temp,off:r.off||0,steps:x.steps.slice(),why:r.why||'',tip:r.tip||''},true);return}if(e.target.closest('.rscale'))return;if(scaledAct(e))return;if(!e.target.closest('[data-load],[data-plan],[data-timer],[data-rshare],[data-redit]'))return;const sh=e.target.closest('[data-rshare]');if(!sh)d.close();recipeAct(e)};
  // With Seasons the band at the top carries the season's scene (it was a plain block of colour).
  {const h=d.querySelector('.rp-head');if(h&&typeof ssnKey==='function'&&ssnKey()&&typeof seasonFX==='function'){const sb=document.createElement('div');sb.className='rp-ssn bn-wide ssn-light';sb.setAttribute('aria-hidden','true');h.prepend(sb);seasonFX(sb,true)}}
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
function loadRecipe(i){const r=RECIPES[i];if(!r||!BREWERS[r.b].model)return;if(!sameFam(r.b,S.brewer)&&!swV60(r.b,S.brewer))S.brewer=CANONB(r.b);S.rec=i;S.dose=r.dose;S.wfix=null;if(!canGrind(S.grinder,r.b))S.grinder=capable(r.b);
  showTab('dial');tune('Tuned '+r.name+' for your coffee')}
const planRecipe=loadRecipe;

/* ---------- Creating, editing and sharing recipes ---------- */
// Team recipes come and go, which moves the ones after them; the dial-in keeps the same recipe by its key.
function recipesChanged(){const k=S.rec!=null&&RECIPES[S.rec]?rkey(RECIPES[S.rec]):null;syncRecipes();S.rec=k?(i=>i>=0?i:null)(rByKey(k)):null;if(S.rec==null)S.tuned=null;if(BUILT.recipes){renderRecipes();renderRHome()}render()}
// Your copy of a recipe: "Kasuya 4:6 — mine" (a second copy "— mine 2"), linked to the original by its key (base).
function mineName(n){const b=String(n).replace(/\s+—\s+mine(?:\s+\d+)?$/,'').slice(0,50);let k=b+' — mine',i=2;while(RECIPES.some(r=>r.name===k))k=b+' — mine '+(i++);return k}
function saveRecipe(r){const i=CREC.findIndex(x=>x.id===r.id);if(i>=0)CREC[i]=r;else CREC.push(r);save('bb-myrecipes',CREC);queue('put',r.id,r,'recipes');recipesChanged()}
function deleteRecipe(r){CREC=CREC.filter(x=>x.id!==r.id);save('bb-myrecipes',CREC);queue('del',r.id,null,'recipes');recipesChanged()}
// The editor: grind is set relative to each brewer's baseline, so it works on every grinder.
/* A recipe checked against itself, the same checks the built-in ones pass (tests/e2e/content.cjs): the steps pour
   the recipe's water, a running total ("to 120g") is right, times run forward, temperatures in the steps are the
   recipe's, and the ratio and temperature are in a sensible range. Notes, not blocks: saving still works. */
function recipeIssues(r){const out=[],st=(r.steps||[]).map(String),iced=/\bice|iced|flash/i.test((r.name||'')+' '+(r.why||'')+' '+st.join(' '));
  let tot=0,run=0,runBad=null;for(const s of st){if(/dilut|bypass|top up|topped up|ice\b|of coffee|coffee per/i.test(s))continue;
    for(const m of s.matchAll(/(?:pour|add)\s+(\d+)\s?g(?! \(to)(?!.*\bto \d)/gi))tot+=+m[1];for(const m of s.matchAll(/(?:to|until)\s+(\d+)\s?g\b/gi))tot=Math.max(tot,+m[1]);
    const m=s.match(/pour (\d+)\s?g(?: \(to (\d+)\s?g\))?/i);if(m){run+=+m[1];if(m[2]&&+m[2]!==run&&!runBad)runBad=[s,run]}}
  if(tot&&r.water&&Math.abs(tot-r.water)>2&&!iced)out.push('The steps pour '+tot+' g, but the recipe uses '+r.water+' g of water.');
  if(runBad)out.push('“'+runBad[0]+'”: the pours so far make '+runBad[1]+' g.');
  const ts=st.map(stepSecs).filter(x=>x!=null);if(ts.some((t,i)=>i&&t<ts[i-1]))out.push('The step times go backwards somewhere.');
  const own=[r.temp,r.temp2].filter(Boolean);for(const m of st.join(' ').matchAll(/(\d{2})\s*°C/g))if(own.length&&!own.some(t=>Math.abs(t-(+m[1]))<=5)){out.push('A step says '+m[1]+'°C, but the recipe’s water is '+own.join(' then ')+'°C.');break}
  if(r.dose>0&&r.water>0){const q=r.water/r.dose;if(q<1.5||q>35)out.push('A ratio of 1:'+q.toFixed(1)+' is unusual. Check the coffee and water.')}
  if(r.temp&&(r.temp<70||r.temp>100))out.push('Water at '+r.temp+'°C is outside the usual 70 to 100°C.');
  return out}
function openRecipeEditor(r,fresh){const isNew=!r||fresh;r=Object.assign({b:'v60',name:'',by:'',dose:15,water:250,temp:93,off:0,steps:['0:00 pour 50g, bloom.','0:45 pour to 150g.','1:30 pour to 250g.','3:00 finished.'],why:'',tip:''},r||{});
  const own=!r.author||r.author===ME,imm=r.b==='swi';
  // A stepper tile: the number is still typed, the buttons nudge it.
  const tile=(id,lab,unit,v,step)=>'<div class="re-tile"><label for="'+id+'">'+lab+'</label><div class="re-num"><input id="'+id+'" type="number" inputmode="decimal" value="'+v+'"><span>'+unit+'</span></div><div class="re-pms"><button type="button" class="re-pm" data-pm="'+id+'" data-d="-'+step+'" aria-label="Less '+lab.toLowerCase()+'">−</button><button type="button" class="re-pm" data-pm="'+id+'" data-d="'+step+'" aria-label="More '+lab.toLowerCase()+'">+</button></div></div>';
  const card=(n,t,body,hint)=>'<div class="re-card"><h3 class="re-h"><i>'+n+'</i>'+t+(hint?'<small>'+hint+'</small>':'')+'</h3>'+body+'</div>';
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>'+(isNew?'New recipe':'Edit recipe')+'</span><h2 id="vd-title">'+(isNew?'Create a recipe':esc(r.name))+'</h2></div>'+
   '<div class="vd-body recform re2">'+
   card(1,'The basics','<div class="field"><label for="re-name">Name</label><input id="re-name" maxlength="60" value="'+esc(r.name)+'"></div>'+
     '<div class="field"><label for="re-b">Brewer</label><select id="re-b">'+brewerOptions(Object.keys(BREWERS).filter(LISTED))+'</select></div>'+
     '<div class="field" id="re-mw" hidden><span class="lab">Method</span><div class="seg" id="re-m" role="group" aria-label="Method"><button type="button" data-m="hy">Hybrid</button><button type="button" data-m="im">Full immersion</button></div></div>')+
   card(2,'Coffee and water','<div class="re-tiles">'+tile('re-dose','Coffee','g',r.dose,0.5)+tile('re-water','Water','g',r.water,10)+tile('re-temp','Water temp','°C',r.temp,1)+'</div><p class="re-ratio" id="re-ratio"></p>')+
   card(3,'Grind','<div class="field"><label for="re-off" class="sr">Grind</label><input id="re-off" type="range" min="-3" max="3" step="0.1" value="'+(-r.off)+'"><div class="rangeends"><span>Finer</span><span id="re-offl">Brewer baseline</span><span>Coarser</span></div><div class="meta" id="re-gs"></div></div>')+
   card(4,'Steps','<div id="re-steps"></div>')+
   card(5,'The story','<div class="field"><label for="re-why">Why it works <span class="hint">optional</span></label><textarea id="re-why" rows="2" placeholder="What this recipe does differently">'+esc(r.why)+'</textarea></div>'+
     '<div class="field"><label for="re-tip">Tip <span class="hint">optional</span></label><input id="re-tip" maxlength="300" value="'+esc(r.tip)+'" placeholder="One thing to try next time"></div>'+
     '<div class="field"><label for="re-by">Credit <span class="hint">optional</span></label><input id="re-by" maxlength="60" value="'+esc(r.by)+'"></div>')+
   '<div class="re-check" id="re-check" hidden role="status"></div><div class="actions"><button class="btn" id="re-save">'+(isNew?'Save recipe':'Save changes')+'</button>'+(!isNew?ib('del','id="re-del"','Delete this recipe','danger'):'')+'</div>'+
   '</div>';
  $('re-b').value=CANONB(BREWERS[r.b].of||r.b);let method=imm?'im':'hy';
  const SE=stepEditor($('re-steps'),r.steps,{water:r.water,dose:r.dose});
  // The Switch brews as a hybrid or as a full immersion: one brewer to choose; an immersion recipe keeps the immersion's
  // own grind baseline behind the scenes.
  const bOf=()=>{const b=$('re-b').value;return method==='im'&&b==='sw'?'swi':b};
  const meth=()=>{const b=$('re-b').value,has=b==='sw';$('re-mw').hidden=!has;$('re-m').querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===method))};
  const gs=()=>{const off=-(+$('re-off').value),b=bOf();$('re-offl').textContent=off===0?'Brewer baseline':(Math.abs(off).toFixed(1)+(off>0?' steps finer':' steps coarser'));
    $('re-gs').innerHTML=MYG.map(g=>{const v=settingFor(g,b,off);return '<span>'+esc(v!=null?gLabel(g,v):gname(g)+': n/a')+'</span>'}).join('')};
  const ratio=()=>{const d=+$('re-dose').value,w=+$('re-water').value;$('re-ratio').innerHTML=d>0&&w>0?'Ratio <b>1:'+rr1(w/d)+'</b>':'';SE.set({water:w>0?w:250,dose:d>0?d:15})};
  $('re-off').oninput=gs;$('re-b').onchange=()=>{meth();gs()};$('re-m').onclick=e=>{const x=e.target.closest('[data-m]');if(!x)return;method=x.dataset.m;meth();gs()};meth();gs();ratio();
  $('re-dose').oninput=$('re-water').oninput=ratio;
  // Each number is as wide as its digits, so its unit sits right beside it.
  {const fit=i=>{i.style.width=Math.max(1,String(i.value).length)+.4+'ch'};['re-dose','re-water','re-temp'].forEach(id=>{const i=$(id);fit(i);i.addEventListener('input',()=>fit(i))})}
  document.querySelectorAll('.re-pm').forEach(x=>x.onclick=()=>{const i=$(x.dataset.pm),v=(+i.value||0)+(+x.dataset.d);i.value=Math.max(0,Math.round(v*10)/10);i.dispatchEvent(new Event('input'))});
  const draft=()=>({b:bOf(),name:$('re-name').value,dose:+$('re-dose').value,water:+$('re-water').value,temp:+$('re-temp').value,temp2:r.temp2,steps:SE.value(),why:$('re-why').value});
  const check=()=>{const l=recipeIssues(draft()),c=$('re-check');c.hidden=!l.length;c.innerHTML=l.length?'<b>Worth a look</b><ul>'+l.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'';return l};
  {let t=0;const soon=()=>{clearTimeout(t);t=setTimeout(check,250)};['re-dose','re-water','re-temp'].forEach(id=>$(id).addEventListener('input',soon));$('re-steps').addEventListener('input',soon);$('re-steps').addEventListener('click',soon);document.querySelectorAll('.re-pm').forEach(x=>x.addEventListener('click',soon));check()}
  $('re-save').onclick=()=>{check();
    const n=sanRec({base:r.base||'',id:isNew?undefined:r.id,b:bOf(),name:$('re-name').value,by:$('re-by').value,author:isNew?(ME||''):r.author,dose:+$('re-dose').value,water:+$('re-water').value,temp:+$('re-temp').value,off:-(+$('re-off').value),
      steps:SE.value(),why:$('re-why').value,tip:$('re-tip').value,ts:isNew?Date.now():r.ts,kind:bOf()==='swi'?'imm':r.kind==='imm'&&bOf()==='sw'?'hybrid':r.kind});
    if(!n){toast('Give the recipe a name');$('re-name').focus();return}saveRecipe(n);$('vd').close();RF=['mine'];if(BUILT.recipes)renderRecipes();showTab('recipes');toast(isNew?'Recipe saved':'Recipe updated')};
  if(!isNew)$('re-del').onclick=()=>{
    // Your own recipe goes at once, with Undo; someone else's in a shared log is gone for everyone, so that still asks.
    if(own){const i=CREC.findIndex(x=>x.id===r.id),keep=CREC[i];if(!keep)return;deleteRecipe(r);$('vd').close();
      undoToast('Recipe deleted',()=>{CREC.splice(Math.min(i,CREC.length),0,keep);save('bb-myrecipes',CREC);queue('put',keep.id,keep,'recipes');recipesChanged()});return}
    askConfirm('This removes '+r.author+'’s recipe for everyone in your shared log.','Delete',true,'Delete for everyone?').then(y=>{if(!y)return;deleteRecipe(r);$('vd').close();toast('Recipe deleted')})};
  const d=$('vd');showDlg(d);d.scrollTop=0;$('vd-x').onclick=()=>d.close()}
// The Brew log and Beans pages' own floating buttons: log a brew (up to the form, ready to type) and add a coffee.

// A page's + is a shortcut menu of what you can do or add there. While it's open the page underneath stays put, and
// back (the gesture or button) only closes it. One menu is open at a time.
let NAV_RO=null,FAB_OPEN=null,FAB_BACKING=false,FAB_AFTER=null,FAB_SHOW=()=>{};
// The + can sit outside its menu's box (Beans: in the top bar, the menu dropping down under it): then it is #<fabId>-add.
function fabMenu(fabId,items){const f=$(fabId),m=f.querySelector('.fab-menu'),b=f.querySelector('.fab-main')||$(fabId+'-add');let scrim=null;
  const lockOn=on=>document.documentElement.classList.toggle('fab-lock',on);
  // Closing plays the opening in reverse (the panel sinks back into the + and the veil fades), then hides it; everything
  // else (the + itself, the scroll lock, back) is settled at once.
  const close=(fromPop,after)=>{if(m.hidden||!f.classList.contains('open'))return;f.classList.remove('open');b.setAttribute('aria-expanded','false');lockOn(false);FAB_OPEN=null;
    const sc=scrim;scrim=null;const gone=()=>{m.hidden=true;m.classList.remove('closing');if(sc)sc.remove()};
    if(RM())gone();else{m.classList.add('closing');if(sc)sc.classList.add('closing');clearTimeout(m._ct);m._ct=setTimeout(gone,190)}
    // Closed by a tap or a pick: take back the step it added, then do the pick once history has settled.
    if(!fromPop&&history.state&&history.state.fab){FAB_BACKING=true;FAB_AFTER=after||null;history.back()}else if(after)after()};
  const open=()=>{if(FAB_OPEN)FAB_OPEN();if(m._ct){clearTimeout(m._ct);m._ct=0;m.classList.remove('closing');document.querySelectorAll('.fab-scrim.closing').forEach(s=>s.remove())}m.innerHTML=items().map(([k,l,ic],i,a)=>'<button type="button" class="fab-mi" role="menuitem" data-fab="'+k+'" style="--k:'+(a.length-1-i)+'"><span>'+l+'</span><i aria-hidden="true">'+lIc(ic)+'</i></button>').join('');
    m.hidden=false;f.classList.add('open');b.setAttribute('aria-expanded','true');lockOn(true);
    scrim=document.createElement('div');scrim.className='fab-scrim';scrim.onclick=()=>close();
    // A finger dragging on the scrim doesn't scroll the page behind it.
    scrim.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});scrim.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
    f.before(scrim);FAB_OPEN=()=>close(true);try{history.pushState({fab:1},'',location.hash||'#dial')}catch(e){}
    const x=m.querySelector('.fab-mi');if(x)x.focus({preventScroll:true})};
  b.onclick=()=>m.hidden?open():close();
  m.onclick=e=>{const it=e.target.closest('[data-fab]');if(!it)return;const go=items().find(x=>x[0]===it.dataset.fab);close(false,go&&go[3])};
  return{close:()=>close()}}
// The menu's part of going back: true when back only closed it (or was its own step being taken back).
function FAB_POP(){if(FAB_BACKING){FAB_BACKING=false;const a=FAB_AFTER;FAB_AFTER=null;if(a)setTimeout(a,0);return true}
  if(FAB_OPEN){FAB_OPEN();return true}return false}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&FAB_OPEN){e.preventDefault();history.state&&history.state.fab?history.back():FAB_OPEN()}});
window.closeBeansFab=()=>{if(FAB_OPEN)FAB_OPEN()};
// Beans: add to your collection.
fabMenu('b-fab',()=>[['scan','Scan a bag','scan',()=>{showTab('scan');newScan();scrollTo(0,0)}],['bean','Add a coffee','bag',()=>openBeanEditor(null)],
  ['advent','Add an advent calendar','gift',()=>openCalEditor(null)],['roastery','Add a roastery','store',()=>openAddRoastery()]].concat(SCANS.length?[['scans','Your scans','timer',()=>{goTab('beans');bvStep(BVIEW,'scans');BVIEW='scans';BDIRTY.add('scans');renderBeanViews()}]]:[]));
// Brew: log or keep this brew, write a recipe, or scan a bag to brew.
fabMenu('d-fab',()=>[['log','Log this brew','log',()=>$('tolog').click()],['save','Save as a recipe','mark',()=>$('tosave').click()],
  ['recipe','Create a recipe','edit',()=>openRecipeEditor(null)],['scan','Scan a bag','scan',()=>{showTab('scan');newScan();scrollTo(0,0)}]]);
// On a phone the same four are a row under the verdict instead of a floating +, which sat on the page's controls.
// (Filled in once the whole script has run: its icons are defined further on.)
function initDacts(){const D={log:['Log this brew','log',()=>$('tolog').click()],save:['Save as recipe','mark',()=>$('tosave').click()],recipe:['New recipe','edit',()=>openRecipeEditor(null)],scan:['Scan a bag','scan',()=>{showTab('scan');newScan();scrollTo(0,0)}]};
  document.querySelectorAll('#dacts [data-dact]').forEach(b=>{const [t,ic]=D[b.dataset.dact];b.innerHTML=lIc(ic)+'<span>'+t+'</span>'});
  $('dacts').onclick=e=>{const b=e.target.closest('[data-dact]');if(b)D[b.dataset.dact][2]()}}
// Save the current dial-in as a starting recipe.
$('tosave').onclick=()=>{const dp=dialPlan();
  if(dp){const off=Math.round(stepsBetween(S.grinder,baseX(S.grinder,S.brewer),S.setting)*10)/10;
    openRecipeEditor({b:S.brewer,base:dp.r.custom?dp.r.base||'':rkey(dp.r),name:mineName(dp.r.name)+(S.goal!=='balance'?' ('+goalLabel(S.goal,S.amt).toLowerCase()+')':''),by:'Adapted from '+(dp.r.by||dp.r.name),dose:S.dose,water:dp.water,temp:S.temp,off,steps:dp.steps.slice(),
      why:goalLabel(S.goal,S.amt)+' cup for '+PROCESSES[S.process].name.toLowerCase()+' '+vName(S.variety)+', '+S.roast+' roast.',tip:dp.r.tip||''},true);return}
  const B=BREWERS[S.brewer],dose=B.ratio.ref<5?18:B.ratio.ref<10?20:15,water=Math.round(dose*S.ratio),bloom=Math.round(dose*2.5);
  const off=Math.round(stepsBetween(S.grinder,baseX(S.grinder,S.brewer),S.setting)*10)/10;
  openRecipeEditor({b:S.brewer,name:'My '+B.name+' recipe',dose,water,temp:S.temp,off,steps:['0:00 pour '+bloom+'g, bloom.',mmss(S.bloom)+' pour to '+Math.round(water*0.6)+'g.',mmss(Math.max(90,S.bloom+45))+' pour to '+water+'g.',mmss(Math.max(180,S.bloom+135))+' finished.'],why:PROCESSES[S.process].name+' '+vName(S.variety)+', '+S.roast+' roast.'},true)};
// Share links carry the recipe itself, so anyone can add it with one tap.
const b64u={enc:o=>btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),dec:s=>JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/')))))};
function recipeLink(r){const {id,custom,ts,...rest}=r;return SITE_URL+'#recipe='+b64u.enc(rest)}
/* Every share carries a link that opens the same thing in the app on the other phone. */
// Kept once worked out (the same names are slugged again and again as lists are drawn).
const SLUGS=new Map(),slug=s=>{s=String(s);let v=SLUGS.get(s);if(v==null){v=s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');if(SLUGS.size>5000)SLUGS.clear();SLUGS.set(s,v)}return v};
const chKey=ch=>ch.c+'-'+ch.y;
// The recipes in view (a brewer, a collection or a search) as one shareable list: the essentials of each, with a link.
const rListed=()=>(RF.length>0||RQ.trim())&&RLIST.length>0;
function recipesDoc(){const max=30,list=RLIST.slice(0,max),title=RQ.trim()?'Recipes: \u201c'+RQ.trim()+'\u201d':RF_NAME();
  const blocks=list.map(([r,i])=>{const B=BREWERS[r.b],kv=[['Brewer',B.name],['Dose : water',r.dose+'g : '+r.water+'g (1:'+rr1(r.water/r.dose)+')']];
    if(r.temp)kv.push(['Water',r.temp+'°C'+(r.temp2?', then about '+r.temp2+'°C':'')]);
    for(const g of MYG){const v=settingFor(g,r.b,r.off);if(v!=null)kv.push([gname(g),dial(g,v)])}
    kv.push(['Steps and details',recipeHref(i)]);return{h:r.name+(r.by?' ('+r.by+')':''),kv}});
  if(RLIST.length>max)blocks.push({p:'And '+(RLIST.length-max)+' more in The Brew Bench.'});
  return{title,sub:RLIST.length+' recipe'+(RLIST.length>1?'s':''),blocks,link:SITE_URL+'#recipes',file:'recipes-'+title}}
function recipeHref(i){const r=RECIPES[i];return r.custom?recipeLink(r):r.champ?SITE_URL+'#c='+chKey(r.champ):SITE_URL+'#r='+slug(r.name)}
// A brew from the dial-in: the grind travels as steps from the brewer's baseline, so it lands right on any grinder.
function brewHref(){const off=Math.round(stepsBetween(S.grinder,baseX(S.grinder,S.brewer),S.setting)*10)/10;
  const rc=dialRec();return SITE_URL+'#brew='+b64u.enc(Object.assign({b:S.brewer,g:S.grinder,c:S.setting,off,t:S.temp,r:S.ratio,bl:S.bloom,a:S.agit,ro:S.roast,p:S.process,v:S.variety},rc&&!rc.custom?{rt:slug(rc.name),d:S.dose,go:S.goal,am:S.amt,age:S.age}:{}))}
function planHref(c){const r=RECIPES[c.tech];if(r&&r.custom)return recipeLink(r);
  return SITE_URL+'#plan='+b64u.enc({b:c.brewer,t:r?slug(r.name):'',p:c.process,v:c.variety,ro:c.roast,age:c.age,goal:c.goal,am:c.amt,d:c.dose})}
const ROASTS=['light','medium','dark'];
function goTab(id){try{history.replaceState(null,'','#'+id)}catch(e){}showTab(id,true)}
function openBrewLink(code){let x;try{x=b64u.dec(code)}catch(e){}goTab('dial');
  if(!x||!BREWERS[x.b]||!BREWERS[x.b].model){toast('That brew link looks broken');return}
  const b=CANONB(x.b),g=MYG.includes(x.g)&&canGrind(x.g,b)?x.g:canGrind(S.grinder,b)?S.grinder:capable(b);
  S.brewer=b;S.grinder=g;S.setting=g===x.g&&Number.isFinite(+x.c)?roundG(g,+x.c):roundG(g,shift(g,baseX(g,b),-num(x.off,0,-6,6)*160));
  S.temp=num(x.t,S.temp);S.ratio=num(x.r,S.ratio);S.bloom=num(x.bl,S.bloom);fitRanges();S.rec=null;
  if(['low','med','high'].includes(x.a))S.agit=x.a;if(ROASTS.includes(x.ro))S.roast=x.ro;if(PROCESSES[x.p])S.process=x.p;if(typeof x.v==='string'&&vById(x.v))S.variety=x.v;
  // A brew shared with its recipe brings the recipe, dose and target too, with the sender's exact settings.
  const t=x.rt&&techList(b).find(([r])=>slug(r.name)===x.rt);S.tuned=null;
  if(t){S.rec=t[1];S.dose=num(x.d,t[0].dose,3,120);S.wfix=null;S.goal=goalOf(x.go);S.amt=amtOf(x.am);S.age=Math.round(num(x.age,S.age,0,90));S.tuned=Object.fromEntries(TUNED_KEYS.map(k=>[k,S[k]]))}
  render();const msg='Opened the shared brew'+(g!==x.g&&GRINDERS[x.g]?', converted to your '+gname(g):'');
  // A brew shared from someone's log: one tap starts the timer with it.
  if(x.tm&&S.rec!=null)toastAct(msg,'Start the timer',()=>dialTimer());else toast(msg)}
// A brew from your log as a link: its brewer, grind (as steps from the brewer's baseline too, so it lands right on any
// grinder), water, ratio, dose and recipe. Opened on another phone it loads in the dial-in, ready to start the timer.
function logBrewHref(l){const s=smSnap(l);if(!s||!BREWERS[s.b]||!BREWERS[s.b].model)return SITE_URL;const b=CANONB(s.b),x={b,t:s.t||undefined,tm:1};
  if(s.g&&s.c!=null){x.g=s.g;x.c=s.c;try{x.off=Math.round(stepsBetween(s.g,baseX(s.g,b),s.c)*10)/10}catch(e){}}
  const ra=s.ra||(s.dose&&s.water?s.water/s.dose:null);if(ra)x.r=+ra.toFixed(1);if(s.dose)x.d=s.dose;
  const rr=s.rec&&RECIPES.find(r=>r.name===s.rec&&!r.custom);if(rr)x.rt=slug(rr.name);return SITE_URL+'#brew='+b64u.enc(x)}
function openPlanLink(code){let x;try{x=b64u.dec(code)}catch(e){}goTab('dial');
  if(!x||!PBREWERS.includes(x.b)){toast('That brew link looks broken');return}
  // The sender's brewer stays, even when the recipe was written for its family twin (a NEO recipe on a V60).
  const t=techList(x.b).find(([r])=>slug(r.name)===x.t)||techList(x.b)[0];S.brewer=CANONB(sameFam(t[0].b,x.b)?x.b:t[0].b);S.rec=t[1];
  if(PROCESSES[x.p])S.process=x.p;if(typeof x.v==='string'&&vById(x.v))S.variety=x.v;if(ROASTS.includes(x.ro))S.roast=x.ro;S.age=Math.round(num(x.age,S.age,0,90));S.goal=goalOf(x.goal);S.amt=amtOf(x.am);S.dose=num(x.d,t[0].dose,3,120);
  if(!canGrind(S.grinder,S.brewer))S.grinder=capable(S.brewer);tune('Opened the shared brew')}
// Opens whatever a link points at. Returns false for plain tab links.
function openRoute(h){let m;try{h=decodeURIComponent(h)}catch(e){}
  if(h==='speed'){goTab('settings');openSpeed();return true}
  const gone=()=>toast('That link points to something that isn\u2019t in this version of the app');
  if((m=/^recipe=([A-Za-z0-9_-]+)$/.exec(h))){goTab('recipes');importRecipe(m[1]);return true}
  if((m=/^r=([a-z0-9-]+)$/.exec(h))){goTab('recipes');const i=RECIPES.findIndex((r,k)=>k<BUILTIN_N&&slug(r.name)===m[1]);if(i>=0)openRecipe(i);else toast('That recipe isn\u2019t in this version of the app');return true}
  if((m=/^c=([a-z]+)-(\d{4})$/.exec(h))){goTab('champs');const ch=CHAMPS.find(x=>x.c===m[1]&&x.y===+m[2]);if(ch&&ch.rec)openChamp(ch);else if(!ch)gone();return true}
  if((m=/^k=([a-z0-9-]+)$/.exec(h))){const g=GLOSSARY.find(x=>slug(x[0])===m[1]);goTab('words');if(g)openWord(g[0]);else gone();return true}
  if((m=/^v=([\w-]+)$/.exec(h))){goTab('variety');if(VBY[m[1]])openVariety(m[1]);else gone();return true}
  if((m=/^o=([\w-]+)$/.exec(h))){goTab('map');if(ALLO()[m[1]])selectOrigin(m[1],true);else gone();return true}
  if((m=/^brew=([A-Za-z0-9_-]+)$/.exec(h))){openBrewLink(m[1]);return true}
  if((m=/^plan=([A-Za-z0-9_-]+)$/.exec(h))){openPlanLink(m[1]);return true}
  if((m=/^join=([A-Za-z0-9-]{8,9})$/.exec(h))){JOIN_CODE=m[1].toUpperCase();goTab('log');if(!SYNC_DB)toast('Shared logs aren\u2019t switched on in this version of the app');else if(!GROUP)toast('Add your name and tap Join');else if(GROUP.code!==JOIN_CODE)toast('You are already in a shared log. Leave it first to join this one.');renderLog();return true}
  // A shared link that got cut off or mangled on the way (chat apps sometimes do this) still says so.
  if(/^(recipe|brew|plan|join|[rcvok])=/.test(h))toast('That link looks broken or incomplete. Ask for it to be sent again.');
  return false}
function importRecipe(code){let r;try{r=sanRec(b64u.dec(code))}catch(e){r=null}if(!r){toast('That recipe link looks broken');return}
  r.id='r'+Date.now().toString(36);r.ts=Date.now();const B=BREWERS[r.b];
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Shared recipe</span><h2 id="vd-title">'+esc(r.name)+'</h2>'+(r.author?'<p class="hint vd-by">From '+esc(r.author)+'</p>':'')+
   '<div class="meta"><span>'+esc(B.name)+'</span><span>'+r.dose+'g : '+r.water+'g</span>'+(r.temp?'<span>'+r.temp+'°C</span>':'')+'</div></div><div class="vd-body">'+(r.why?'<p>'+esc(r.why)+'</p>':'')+stepList(r.steps)+tipBox(r.tip)+
   '<div class="meta">'+MYG.map(g=>{const v=settingFor(g,r.b,r.off);return '<span>'+esc(v!=null?gLabel(g,v):gname(g)+': n/a')+'</span>'}).join('')+'</div>'+
   '<div class="actions ib-row">'+ib('plus','id="imp-add"','Add to my recipes','main')+ib('x','id="imp-no"','Not now')+'</div></div>';
  const d=$('vd');showDlg(d);d.scrollTop=0;$('vd-x').onclick=$('imp-no').onclick=()=>d.close();
  $('imp-add').onclick=()=>{saveRecipe(r);d.close();RF=['mine'];showTab('recipes');toast('Added to your recipes')}}

/* ================= TECHNIQUES ================= */
let TC=[],TQ='';const TCOL={bloom:'#C9964A',pour:'#8A5A3B',bed:'#6B8E4E',structure:'#B5533C',temp:'#4F8A74',cold:'#6E8FA8',espresso:'#7B4F32',taste:'#9A7390'};
function renderTech(){
  ltSync('tlt',{on:TC.length>0,filter:selName(TC,k=>TCAT[k],'All techniques')});
  const q=TQ.toLowerCase();const list=TECH.filter(t=>inSel(TC,t[0])&&(!q||t.join(' ').toLowerCase().includes(q)));
  // Each group a row you swipe, its techniques as square cards: a tile in the group's colour with its icon on a plate and
  // rings spreading behind it, then the name and what it is. A tap opens the card wider to add why and when.
  const TICO={bloom:FICO.flower,pour:ICO.drop,bed:ICO.motion,structure:ICO.flask,temp:FICO.flame,cold:ICO.moon,espresso:FICO.cup,taste:ICO.wheel};
  // Each group under its icon on a disc in the group's colour, its techniques as a numbered list in a soft panel, like
  // the steps from seed to cup: the number, the name and what it is; a tap opens why and when.
  const card=(t,k)=>'<button type="button" class="card tcard tli" aria-expanded="false" style="--c:'+TCOL[t[0]]+'"><span class="tl-n" aria-hidden="true">'+(k+1)+'</span><span class="tl-tx"><h3>'+esc(t[1])+'</h3><p class="tc-w">'+esc(t[2])+'</p><p class="more"><b>Why and when</b>'+esc(t[3])+'</p></span><i class="tl-x" aria-hidden="true"></i></button>';
  const cats=Object.keys(TCAT).filter(c=>list.some(t=>t[0]===c));
  $('tgrid').innerHTML=list.length?cats.map(c=>'<div class="vfam tfam tfam2'+((v=>(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255)(parseInt(TCOL[c].slice(1),16))>.55?' lt':'')+'" style="--c:'+TCOL[c]+'"><h3 class="vfam-h"><span class="tf-ic" aria-hidden="true">'+(SXI[{bloom:'flower',pour:'drop',bed:'swirl',structure:'flask',temp:'flame',cold:'snow',espresso:'cup',taste:'wheel'}[c]]||'<svg viewBox="0 0 24 24"><path d="'+TICO[c]+'"/></svg>')+'</span>'+esc(TCAT[c])+'<svg class="tf-wm" viewBox="0 0 24 24" aria-hidden="true"><path d="'+TICO[c]+'"/></svg><small class="tf-n">'+list.filter(t=>t[0]===c).length+'</small></h3><div class="tlist tswipe" tabindex="0">'+list.filter(t=>t[0]===c).map((t,k)=>'<article class="tsc" style="--c:'+TCOL[t[0]]+'"><span class="tsc-n">'+(k+1)+'</span><h4>'+esc(t[1])+'</h4><p>'+esc(t[2])+'</p>'+(t[3]?'<div class="tsc-w"><b>Why and when</b><p>'+esc(t[3])+'</p></div>':'')+'</article>').join('')+'</div></div>').join(''):'<p class="hint">Nothing matches. Try a broader word.</p>';
}
$('tgrid').onclick=e=>{const c=e.target.closest('.tcard');if(!c)return;const on=c.getAttribute('aria-expanded')!=='true';c.setAttribute('aria-expanded',on);if(on)requestAnimationFrame(()=>c.scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'}))};
$('tsearch').oninput=e=>{TQ=e.target.value;soon(renderTech)};
$('tlt-f').onclick=()=>pickOne('Filter techniques','technique',[['all','All techniques'],...Object.entries(TCAT)],()=>TC,v=>{TC=v},renderTech,()=>TECH.filter(t=>inSel(TC,t[0])&&(!TQ||t.join(' ').toLowerCase().includes(TQ.toLowerCase()))).length);

/* ================= PROCESSES ================= */
let PC=[];const PCOL={classic:'#4F8A74',honey:'#D2A04A',ferment:'#B5533C',regional:'#8A5A3B',decaf:'#6E8FA8'};
const dirTag=d=>'<span class="dir '+(d==='coarser'?'coarse':'')+'">'+(d==='finer'?'Go finer':d==='coarser'?'Go coarser':'Baseline')+'</span>';
$('plt-f').onclick=()=>pickOne('Filter processes','process',[['all','All processes'],...Object.entries(PCAT)],()=>PC,v=>{PC=v},renderProcesses,()=>Object.values(PROCESSES).filter(p=>inSel(PC,p.cat)).length,'processes');
// Search: the name, its group, what it is, how to brew it and its notes. The list and the map's dots both follow it.
// How to brew a process, as the opened card shows it: the water's heat and the grind as two tiles with their solid
// icons, then whatever else the advice says on a line under them.
function pBrewHTML(p){const t=String(p.brew||''),m=t.match(/(\d{2})(?:\s*to\s*(\d{2}))?\s?°C/),first=t.split(/[,.]/)[0].trim();
  let rest=t.replace(first,'');if(m)rest=rest.replace(m[0],'');
  rest=rest.replace(/^[\s,.]+/,'').replace(/\s*,\s*([,.])/g,'$1').replace(/,\s*$/,'').replace(/\s+/g,' ').trim();
  if(rest&&!/[.!?]$/.test(rest))rest+='.';if(rest)rest=rest.charAt(0).toUpperCase()+rest.slice(1);
  const tile=(ic,k,v)=>'<span class="p2-bt"><i aria-hidden="true">'+SXI[ic]+'</i><span><small>'+k+'</small><b>'+esc(v)+'</b></span></span>';
  return '<div class="p2-b p2-bw"><b class="p2-bh">Brewing it well</b><span class="p2-bts">'+tile('gauge','Grind',first)+(m?tile('thermo','Water',m[2]?m[1]+'–'+m[2]+'°C':m[1]+'°C'):'')+'</span>'+(rest?'<p>'+esc(rest)+'</p>':'')+'</div>'}
let PQ='';const pKeep=p=>inSel(PC,p.cat)&&(!PQ||(p.name+' '+PCAT[p.cat]+' '+p.char+' '+p.brew+' '+p.notes.join(' ')).toLowerCase().includes(PQ));
function renderProcesses(){PQ=($('psearch')&&$('psearch').value||'').trim().toLowerCase();
  {const n=Object.values(PROCESSES).filter(pKeep).length;{const nm=selName(PC,k=>PCAT[k],'All processes');ltSync('plt',{on:PC.length>0,filter:nm,k:(PQ||PC.length?n+' of '+Object.keys(PROCESSES).length:n)+' processes'})}}
  const pl=Object.entries(PROCESSES).filter(([,p])=>pKeep(p));
  $('pgrid').innerHTML=pl.length?'':'<p class="hint">No processes match. Try a word like honey, anaerobic or decaf.</p>';if(pl.length){
    // Each family a row you swipe, its processes as square cards: a frosted tile in the family's colour with a drop drawn
    // large and faint and the grind it wants; then the name, what it is in three lines, its notes and Brew with it. A tap
    // opens the card wider to show all of it and how to brew it well.
    const DROP='<svg class="pc-drop" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c3.3 4.3 5.5 7.1 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.1 8.7 7.3 12 3z"/></svg>';
    // A process as a compact frosted card in its family's colour: the flask on a disc beside the name, what it is in a
    // sentence, its notes, and a foot with the grind it wants and an arrow. A tap opens it to the rest and how to brew it.
    const card=([k,p])=>{const parts=String(p.char).split(/(?<=[.!?])\s+/),first=parts.shift(),rest=parts.join(' ');
      return '<article class="card pcard psq psq2" id="pc-'+k+'" style="--c:'+PCOL[p.cat]+'" tabindex="0" aria-expanded="false"><span class="p2-h"><span class="p2-d" aria-hidden="true">'+SXI.flask+'</span><h3>'+esc(p.name)+'</h3></span>'+
      '<p class="p2-c">'+esc(first)+(rest?'<span class="p2-more"> '+esc(rest)+'</span>':'')+'</p><div class="p2-tags">'+p.notes.slice(0,3).map(n=>npill(n,npFam(n)||PCOL[p.cat])).join('')+'</div>'+
      pBrewHTML(p)+'<span class="p2-f"><span class="dir p2-dir'+(p.dir==='coarser'?' coarse':'')+'"><i aria-hidden="true">'+SXI[p.dir==='finer'||p.dir==='coarser'?'gauge':'target']+'</i><span class="p2-dt"><b>'+(p.dir==='finer'?'Go finer':p.dir==='coarser'?'Go coarser':'Baseline grind')+'</b><small>'+(p.dir==='finer'?'Than your washed setting':p.dir==='coarser'?'Than your washed setting':'Your usual setting')+'</small></span></span><span class="p2-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></span></span></article>'};
    const cats=Object.keys(PCAT).filter(c=>pl.some(([,p])=>p.cat===c));
    $('pgrid').innerHTML=cats.map(c=>'<div class="vfam pfam" style="--c:'+PCOL[c]+'"><h3 class="vfam-h"><i aria-hidden="true"></i>'+esc(PCAT[c])+'</h3><div class="vrow prow">'+pl.filter(([,p])=>p.cat===c).map(card).join('')+'</div></div>').join('')}
  // The map: four quarters (bright or soft, clean or wild) and each process a dot in its family's colour, nudged apart
  // until none hides another. The picked one wears a ring and the row under the map says what it is, with a way to its card.
  const L=2,T=2,R=358,B=346,mx=(L+R)/2,my=(T+B)/2,rd=9.5,px=f=>L+22+f/1.7*(R-L-50),py=a=>my-Math.sign(a)*Math.pow(Math.min(1,Math.abs(a)/1.6),.6)*128;
  const pts=pl.map(([k,p],i)=>({k,p,tx:px(p.funk),ty:py(p.acid),x:px(p.funk)+((i*37)%7-3)*.4,y:py(p.acid)+((i*53)%7-3)*.4}));
  for(let it=0;it<200;it++){for(let i=0;i<pts.length;i++)for(let j=i+1;j<pts.length;j++){const a=pts[i],b=pts[j];let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);const m=2*rd+4;
      if(d<m){if(d<.01){dx=1;dy=.3;d=1.04}const s=(m-d)/2/d;a.x-=dx*s;a.y-=dy*s;b.x+=dx*s;b.y+=dy*s}}
    for(const o of pts){o.x+=(o.tx-o.x)*.03;o.y+=(o.ty-o.y)*.03;o.x=Math.max(L+rd+5,Math.min(R-rd-5,o.x));o.y=Math.max(T+36,Math.min(B-36,o.y))}}
  const qw=(mx-L)-2,qh=(my-T)-2,QN=[['Bright and clean','bc'],['Bright and wild','bw'],['Soft and clean','sc'],['Soft and wild','sw']];
  // Each quarter carries a small icon (sun, cherry, leaf, flame) on a disc beside its name, arrows run up and right
  // through the gaps, and each family sits on a soft flat zone of its colour: the hull of its dots, padded and rounded.
  const QI=[ICO.sun,FICO.cherry,ICO.leaf,FICO.flame];
  let h='<defs><marker id="pm-ar" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M1 1l6 4-6 4"/></marker></defs>'+
    QN.map(([,c],i)=>'<rect class="pm-q pm-'+c+'" x="'+(i%2?mx+2:L)+'" y="'+(i<2?T:my+2)+'" width="'+qw+'" height="'+qh+'" rx="18"/>').join('')+
    '<line class="pm-ax" x1="'+(L+14)+'" y1="'+my+'" x2="'+(R-6)+'" y2="'+my+'" marker-end="url(#pm-ar)"/><line class="pm-ax" x1="'+mx+'" y1="'+(B-14)+'" x2="'+mx+'" y2="'+(T+6)+'" marker-end="url(#pm-ar)"/>'+
    QN.map(([n],i)=>{const cx=i%2?R-22:L+22,cy=i<2?T+20:B-20;return '<g class="pm-qg"><circle class="pm-qd" cx="'+cx+'" cy="'+cy+'" r="10"/>'+SXI[['sun','cherry','leaf','flame'][i]].replace('<svg class="sxi"','<svg class="pm-qi sxi" x="'+(cx-6)+'" y="'+(cy-6)+'" width="12" height="12"')+
      '<text class="pm-ql" x="'+(i%2?cx-15:cx+15)+'" y="'+(cy+4.5)+'"'+(i%2?' text-anchor="end"':'')+'>'+n+'</text></g>'}).join('');
  const hull=a=>{a=[...a].sort((p,q)=>p.x-q.x||p.y-q.y);if(a.length<3)return a;const cr=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x),lo=[],up=[];
    for(const p of a){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
    for(const p of a.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))};
  for(const c of Object.keys(PCAT)){const hp=hull(pts.filter(o=>o.p.cat===c));if(!hp.length)continue;
    h+='<path class="pm-z" data-f="'+c+'" style="--c:'+PCOL[c]+'" d="M'+hp.map(o=>o.x.toFixed(1)+' '+o.y.toFixed(1)).join(' L')+(hp.length>1?' Z':' l.01 0')+'"/>'}
  if(!pts.some(o=>o.k===PMK))PMK=pts.length?pts[0].k:null;
  [...pts].sort((a,b)=>a.x-b.x).forEach((o,i)=>o.i=i);
  for(const o of pts)h+='<g class="pdg'+(o.k===PMK?' on':'')+'" data-k="'+o.k+'" data-f="'+o.p.cat+'" style="--c:'+PCOL[o.p.cat]+';--i:'+o.i+'" tabindex="0" role="button" aria-label="'+esc(o.p.name)+'"><circle class="pm-hit" cx="'+o.x.toFixed(1)+'" cy="'+o.y.toFixed(1)+'" r="'+(rd+5)+'"/><circle class="pm-ring" cx="'+o.x.toFixed(1)+'" cy="'+o.y.toFixed(1)+'" r="'+(rd+6)+'"/><circle class="pd" cx="'+o.x.toFixed(1)+'" cy="'+o.y.toFixed(1)+'" r="'+rd+'"><title>'+esc(o.p.name)+'</title></circle></g>';
  h+='<g id="pm-tip" aria-hidden="true"><path class="pm-tp"/><rect class="pm-tr" height="24" rx="12"/><text class="pm-tt" text-anchor="middle"></text></g>';
  $('pmap').innerHTML=h;
  const fams=Object.keys(PCAT).filter(c=>pl.some(([,p])=>p.cat===c));if(!fams.includes(PMF))PMF=null;
  $('pm-leg').innerHTML=fams.map(c=>'<button type="button" data-pf="'+c+'" style="--c:'+PCOL[c]+'" aria-pressed="'+(PMF===c)+'" aria-label="'+esc(PCAT[c])+'"><i aria-hidden="true">'+pl.filter(([,p])=>p.cat===c).length+'</i>'+PMSHORT[c]+'</button>').join('');
  $('pmap').classList.toggle('pm-f',!!PMF);$('pmap').dataset.f=PMF||'';pmSel();pmTip();pmBloom();pmFam();
}
// The picked process under the map, made like its card below: the flask disc and its name, what it is in a sentence,
// its quarter and notes as pills, and a foot that takes you to its card and opens it.
let PMK=null,PMF=null;const PMSHORT={classic:'Classic',honey:'Honey',ferment:'Fermented',regional:'Regional',decaf:'Decaf'};
function pmSel(){const el=$('pm-sel'),p=PMK&&PROCESSES[PMK];el.hidden=!p;if(!p){el.innerHTML='';return}
  const q=(p.acid>=0?'Bright':'Soft')+' and '+(p.funk<.85?'clean':'wild'),first=String(p.char).split(/(?<=[.!?])\s+/)[0];
  el.innerHTML='<button type="button" class="pm-row" data-k="'+PMK+'" style="--c:'+PCOL[p.cat]+'"><span class="pm-h"><span class="pm-d" aria-hidden="true">'+SXI.flask+'</span><b>'+esc(p.name)+'</b></span>'+
    '<span class="pm-c">'+esc(first)+'</span><span class="pm-tags"><span class="pm-q2">'+q+'</span>'+p.notes.slice(0,2).map(n=>npill(n,npFam(n)||PCOL[p.cat])).join('')+'</span>'+
    '<span class="pm-f"><span class="pm-fl"><i aria-hidden="true">'+SXI.book+'</i><span class="p2-dt"><b>Open its card</b><small>How it tastes and how to brew it</small></span></span><span class="pm-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span></span></button>'}
// The picked process's family lights up on the map (its dots glow, its zone brightens, the other families step back),
// so the processes like it are easy to find and pick.
function pmFam(){const m=$('pmap');if(!m)return;const p=PMK&&PROCESSES[PMK],f=p?p.cat:'';m.classList.toggle('pm-hf',!!f&&!PMF);
  for(const g of m.querySelectorAll('.pdg,.pm-z'))g.classList.toggle('fam',!!f&&g.dataset.f===f)}
function pmPick(k){PMK=k;for(const g of document.querySelectorAll('#pmap .pdg'))g.classList.toggle('on',g.dataset.k===k);pmSel();pmTip();pmFam()}
// The picked dot's name on an espresso tag just above it (below it near the top), kept inside the map.
function pmTip(){const tip=$('pm-tip');if(!tip)return;const d=document.querySelector('#pmap .pdg.on .pd');tip.style.display=d?'':'none';if(!d)return;
  const x=+d.getAttribute('cx'),y=+d.getAttribute('cy'),t=tip.querySelector('text'),nm=PROCESSES[PMK].name;t.textContent=nm;
  let w=0;try{w=t.getComputedTextLength()}catch(e){}if(!w)w=nm.length*6.4;w+=22;
  const up=y-44>=44,ty=up?y-44:y+20,tx=Math.max(4+w/2,Math.min(356-w/2,x));
  tip.querySelector('rect').setAttribute('x',(tx-w/2).toFixed(1));tip.querySelector('rect').setAttribute('y',ty.toFixed(1));tip.querySelector('rect').setAttribute('width',w.toFixed(1));
  t.setAttribute('x',tx.toFixed(1));t.setAttribute('y',(ty+16).toFixed(1));
  tip.querySelector('path').setAttribute('d',up?'M'+(x-5)+' '+(ty+23.5)+'l5 5 5-5z':'M'+(x-5)+' '+(ty+.5)+'l5-5 5 5z')}
// The dots pop in, left to right, the first time the map scrolls into view.
let PMIO=null;function pmBloom(){const s=$('pmap');if(PMIO||RM()||!('IntersectionObserver' in window))return;s.classList.add('pm-wait');
  PMIO=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;PMIO.disconnect();s.classList.remove('pm-wait');s.classList.add('pm-in');pmTip();setTimeout(()=>s.classList.remove('pm-in'),1800)},{threshold:.3});PMIO.observe(s)}
$('psearch').oninput=()=>soon(renderProcesses);
$('pmap').onclick=e=>{const g=e.target.closest('.pdg');if(g)pmPick(g.dataset.k)};
$('pmap').onkeydown=e=>{const g=e.target.closest('.pdg');if(g&&(e.key==='Enter'||e.key===' ')){e.preventDefault();pmPick(g.dataset.k)}};
$('pm-leg').onclick=e=>{const b=e.target.closest('[data-pf]');if(!b)return;PMF=PMF===b.dataset.pf?null:b.dataset.pf;
  for(const x of $('pm-leg').children)x.setAttribute('aria-pressed',x.dataset.pf===PMF);$('pmap').classList.toggle('pm-f',!!PMF);$('pmap').dataset.f=PMF||'';
  if(PMF&&PROCESSES[PMK]&&PROCESSES[PMK].cat!==PMF){const g=document.querySelector('#pmap .pdg[data-f="'+PMF+'"]');if(g)pmPick(g.dataset.k)}};
$('pm-sel').onclick=e=>{const b=e.target.closest('.pm-row');if(!b)return;const c=$('pc-'+b.dataset.k);if(!c)return;
  if(!c.classList.contains('open')){c.classList.add('open');c.setAttribute('aria-expanded','true')}
  c.classList.remove('flash');void c.offsetWidth;c.classList.add('flash');c.scrollIntoView({behavior:RM()?'auto':'smooth',block:'center',inline:'center'})};
$('pgrid').onclick=e=>{const b=e.target.closest('[data-usep]');if(b){S.process=b.dataset.usep;render();showTab('dial');toast('Process set to '+PROCESSES[S.process].name);return}
  const c=e.target.closest('.psq');if(c){const on=!c.classList.contains('open');c.classList.toggle('open',on);c.setAttribute('aria-expanded',on);if(on)requestAnimationFrame(()=>c.scrollIntoView({block:'nearest',inline:'nearest',behavior:RM()?'auto':'smooth'}))}};

/* ================= GEAR ================= */
const GEAR_A=[
 ['Kettle','A gooseneck kettle with temperature control. For two-temperature recipes keep a small bottle of room-temperature water beside it.'],
 ['Scale','Weigh coffee and water every time, ideally 0.1 g with a built-in timer.'],
 ['Filters','Cone papers fit the V60, Switch and Origami; Kalita Wave filters fit the Kalita and Origami; the Chemex needs its own thick filters. Rinse papers first.'],
 ['Water','The SCA standard targets about 150 mg/L total dissolved solids, calcium hardness around 68 mg/L (17 to 85) and alkalinity near 40 mg/L. Soft water tastes sour and thin; hard water flat and chalky.'],
 ['Distribution tools','A WDT needle tool breaks clumps; a spritz of water on the beans (RDT) cuts static in the grinder.'],
 ['Freshness','Most filter coffees taste best about one week to one month after roast; espresso often likes two weeks or more.']
];
let GF=vwGet('gf',[],vwStrs);const TYCOL={};Object.values(BREWERS).forEach(b=>{if(!TYCOL[b.type])TYCOL[b.type]=['#8A5A3B','#6B8E4E','#C9964A','#B5533C','#4F8A74','#6E8FA8','#9A7390','#5B5F66'][Object.keys(TYCOL).length%8]});
// Gear and dials is split into tabs: Grind settings, Dials, Brewers, Grinders, More gear.
let GTAB=(()=>{try{return sessionStorage.getItem('bb-gtab')||'set'}catch(e){return 'set'}})();
function gearTab(t){if(!document.querySelector('[data-gpanel="'+t+'"]'))t='set';GTAB=t;try{sessionStorage.setItem('bb-gtab',t)}catch(e){}
  document.querySelectorAll('#gear-tabs [data-gtab]').forEach(b=>{const on=b.dataset.gtab===t;b.setAttribute('aria-pressed',on)});
  document.querySelectorAll('#gear [data-gpanel]').forEach(p=>{p.hidden=p.dataset.gpanel!==t})}
// Open Gear and dials on a tab (and optionally scroll to something on it).
function goGear(t,el){if(!BUILT.gear){BUILT.gear=1;buildGear()}gearTab(t);showTab('gear');if(el)requestAnimationFrame(()=>{const x=$(el);if(x)x.scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})})}
document.addEventListener('click',e=>{const b=e.target.closest('#gear-tabs [data-gtab]');if(b){
    // The tab shows as picked at once; the page under it is drawn in the next frame.
    pickNow('#gear-tabs [data-gtab]',b);const go=()=>{gearTab(b.dataset.gtab);const t=$('gear-tabs');if(t.getBoundingClientRect().top<0||scrollY>t.offsetTop)t.scrollIntoView({block:'start'})};if(!fromTap(go))go();return}
  const g=e.target.closest('[data-gearto]');if(g)goGear(g.dataset.gearto)});

// More gear as a bento of illustrated tiles: water wide with the SCA's three numbers, the rest in pairs.
const GEAR_IC={Kettle:'kettle',Scale:'scale',Filters:'filter',Water:'water','Distribution tools':'tool',Freshness:'bag'};
const GEAR_C={Kettle:'#C9823F',Scale:'#6E8FA8',Filters:'#A8662A',Water:'#4F8A9A','Distribution tools':'#8A6A9A',Freshness:'#6B8E4E'};
function renderGearAcc(){const T=n=>{const d=(GEAR_A.find(x=>x[0]===n)||[])[1]||'';return d};
  // Each tile frosted in its colour: the icon on a disc beside the name, one figure or a few tags, the line, and the
  // drawing large and faint in the corner.
  const fig=(b,s)=>'<span class="gx-bf"><b>'+b+'</b><small>'+s+'</small></span>',tag=a=>'<span class="gx-tags">'+a.map(([ic,t])=>'<i><em aria-hidden="true">'+ic+'</em>'+t+'</i>').join('')+'</span>';
  const tile=(n,cls,extra)=>'<article class="gx-bt'+(cls?' '+cls:'')+'" style="--gc:'+GEAR_C[n]+'"><span class="gx-wm" aria-hidden="true">'+GX[GEAR_IC[n]]+'</span><div class="gx-bh">'+gxD(GX[GEAR_IC[n]])+'<h3>'+esc(n)+'</h3></div>'+(extra||'')+'<p>'+esc(T(n))+'</p></article>';
  $('gear-acc').innerHTML='<div class="gx-bento">'+
    tile('Water','wide','<div class="gx-wn"><span><b>150</b><small>mg/L dissolved</small></span><span><b>68</b><small>hardness</small></span><span><b>40</b><small>alkalinity</small></span></div>')+
    tile('Kettle','',fig('90–96','°C brew water'))+tile('Scale','',fig('0.1','g, with a timer'))+
    tile('Filters','wide',tag([[brewArt('v60'),'Cone'],[brewArt('kalita'),'Flat'],[brewArt('chemex'),'Chemex']]))+
    tile('Distribution tools','',tag([[GX.tool,'WDT'],[GX.water,'RDT']]))+tile('Freshness','',fig('7–30','days after roast'))+'</div>'}
function buildGear(){
  gearTab(GTAB);renderGrindSet();
  renderMyGrinders();renderMyBrewers();renderMatch();renderLibrary();renderCustomForm();
  renderGearAcc();
  renderGearBrewers();renderGrindMap();
}
// Gear's bold two-tone icons (a soft fill under a strong line, as the brewers' drawings): the grind knob, a dial,
// a kettle, scales, a filter, water, a needle tool, a bag, a plus and a swap.
const GX=(()=>{
  // Gear drawn after the real thing (a Stagg-style kettle, an Acaia-style scale, a V60 and its paper, a Normcore-style
  // WDT tool, a flat-bottom bag), no logos, as solid shapes with a lit side: the colour fills them, a soft white facet
  // gives them depth and their details are cut out in the colour behind them (--icx), so there are no outlines.
  const w=x=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+x+'</svg>',F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
    Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.22)+'"/>',
    X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||2.6)+'" stroke-linecap="round" stroke-linejoin="round"'+(o!=null?' stroke-opacity="'+o+'"':'')+'/>',
    Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
    S=(d,wd,o)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||3.2)+'" stroke-linecap="round" stroke-linejoin="round"'+(o!=null?' stroke-opacity="'+o+'"':'')+'/>';
  return{knob:w(F('M32 8a24 24 0 1 0 .01 0z')+Lt('M32 8a24 24 0 0 0-17 41L49 15A24 24 0 0 0 32 8z',.16)+Xf('M32 19a13 13 0 1 0 .01 0z',.45)+F('M32 24a8 8 0 1 0 .01 0z')+X('M32 24v-9',3.2)+X('M14 32h3 M47 32h3 M19.3 19.3l2.1 2.1 M44.7 19.3l-2.1 2.1',2.6,.75)),
  dial:w(F('M5 46a27 27 0 0 1 54 0v3H5z')+Lt('M5 46a27 27 0 0 1 27-27v30H5z',.14)+X('M12 40l3 1.4 M19 28l2.2 2.4 M32 23v3.2 M45 28l-2.2 2.4 M52 40l-3 1.4',2.6,.85)+X('M32 46l12-14',3.4)+Xf('M32 41a5 5 0 1 0 .01 0z')),
  v60:w(F('M9 10h46L37 38H27z')+Lt('M9 10h23v28h-5z',.16)+X('M20 12l9 24 M32 12v24 M44 12l-9 24',2.2,.55)+F('M26 38h12v4H26z',.8)+F('M17 46h30v3a9 9 0 0 1-9 9H26a9 9 0 0 1-9-9z')+Lt('M17 46h15v12h-6a9 9 0 0 1-9-9z',.16)+S('M47 49h3a4 4 0 0 1 0 8h-4')),
  kettle:w(F('M7 50h50v5.5a2.5 2.5 0 0 1-2.5 2.5h-45A2.5 2.5 0 0 1 7 55.5z',.8)+F('M26.5 13h11l9 34a2 2 0 0 1-2 2.5H19.5a2 2 0 0 1-2-2.5z')+Lt('M26.5 13H31v36.5H19.5a2 2 0 0 1-2-2.5z',.2)+F('M28.5 13c0-2 1.6-3.2 3.5-3.2s3.5 1.2 3.5 3.2z',.7)+F('M24.6 19L17.5 18.6 17 14.4 13.6 14.9 14 19 5.6 35.6a2 2 0 0 0 3.5 1.9L17.6 24.4l5.6.3z',.7)+S('M44.8 40.5c4.2 0 6.3-2 6.8-6L53 20c.4-3.2 2.6-5 6-5',2.8)+Xf('M47 50.8a2 2 0 1 0 .01 0z',.8)),
  scale:w(F('M19 9h26a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H19A10 10 0 0 1 9 45V19A10 10 0 0 1 19 9z',.5)+Lt('M19 9h26a10 10 0 0 1 10 10v2H9v-2A10 10 0 0 1 19 9z',.3)+F('M9 38h46v8H9z')+F('M9 46h46a10 10 0 0 1-10 9H19a10 10 0 0 1-10-9z',.75)+X('M17.4 39.8a3 3 0 1 0 3.2 0 M19 38.8v2.2',1.4,.9)+X('M44 40h4 M46 40v4',1.4,.9)),
  filter:w(F('M8 16c0 3.5 10.7 6 24 6s24-2.5 24-6L35 53h-6z')+Lt('M8 16c0 3.5 10.7 6 24 6v31h-3z',.18)+F('M8 16c0-3.5 10.7-6 24-6s24 2.5 24 6-10.7 6-24 6S8 19.5 8 16z',.55)+X('M48.5 21.5L34 53',2.2,.7)+X('M51 20l-3-1.2 M48.6 25.4l-3-1.2 M46.2 30.8l-3-1.2 M43.8 36.2l-3-1.2 M41.4 41.6l-3-1.2',1.8,.6)),
  water:w(F('M32 6c11 13 18 23 18 31a18 18 0 0 1-36 0c0-8 7-18 18-31z')+Lt('M32 6c-11 13-18 23-18 31a18 18 0 0 0 18 18z',.16)+X('M23 39a9 9 0 0 0 9 9',3,.8)+Xf('M38 25a3 3 0 1 0 .01 0z M41.5 34a2 2 0 1 0 .01 0z',.7)),
  tool:w(F('M26 11a6 6 0 0 1 12 0v17H26z')+Lt('M26 11a6 6 0 0 1 6-6v23h-6z',.22)+X('M26 17h12 M26 22h12',2,.55)+F('M23.5 28h17v5h-17z',.8)+S('M27 33l-5 25 M30 33l-2 26 M32 33v26 M34 33l2 26 M37 33l5 25',2.2)),
  bag:w(F('M17 24h30l2.6 31a3 3 0 0 1-3 3.3H17.4a3 3 0 0 1-3-3.3z')+Lt('M17 24h8v34.3h-7.6a3 3 0 0 1-3-3.3z',.18)+F('M17 24l1-12h28l1 12z',.7)+S('M13 15.5h38',3)+Xf('M32 27.6a3.4 3.4 0 1 0 .01 0z',.9)+Xf('M25 40h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H25a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z',.35)),
  plus:w(S('M32 16v32 M16 32h32',3.4)),
  swap:w(S('M18 22h30l-8-8 M46 42H16l8 8',3.4))}})();
const gxD=(ic,c)=>'<span class="gx-d"'+(c?' style="--gc:'+c+'"':'')+' aria-hidden="true">'+ic+'</span>';
const gtype=g=>GRINDERS[g].custom?'Your grinder':GRINDERS[g].type==='electric'?'Electric':'Manual';
const startFor=g=>base(g,'v60')??Math.round((GRINDERS[g].min+GRINDERS[g].max)/2);
function specList(g){const G=GRINDERS[g];return '<details class="gspec"><summary>Details</summary><dl class="spec">'+[['Burrs',G.burr],['Dial',G.adjust],['Range',G.range],['Cup',G.cup],['Reach for it',G.use]].filter(x=>x[1]).map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl></details>'}
let GDIAL=null;
function renderMyGrinders(){if(!MYG.includes(GDIAL))GDIAL=MYG[0];
  seg('gear-dialpick',MYG.length>1?MYG.map(g=>[g,esc(gname(g))]):[],()=>GDIAL,v=>{GDIAL=v;renderMyGrinders()});
  $('gear-grinders').innerHTML=MYG.map(g=>{const G=GRINDERS[g];return '<div class="gx-dial'+(g===GDIAL?' on':'')+'" data-g="'+g+'"><div class="gx-dh"><small>'+gtype(g)+'</small><b>'+esc(G.full)+'</b></div><svg class="dialbig" id="gd-'+g+'" viewBox="0 0 160 160" aria-hidden="true"></svg>'+
   '<input type="range" min="'+G.min+'" max="'+G.max+'" step="1" value="'+startFor(g)+'" data-gd="'+g+'" aria-label="'+esc(G.name)+' dial position"><p class="gx-dhint" id="gh-'+g+'"></p>'+specList(g)+'</div>'}).join('');
  const upd=g=>{const c=+document.querySelector('[data-gd="'+g+'"]').value;drawDial('gd-'+g,g,c);$('gh-'+g).textContent=dialHint(g,c)+nearestBrew(sizeOf(g,c))};
  $('gear-grinders').oninput=e=>{const g=e.target.dataset.gd;if(g)upd(g)};MYG.forEach(upd);
}
// "About a V60 grind": the brewer whose place on the shared scale is closest.
function nearestBrewK(size){let best=null,d=1e9;for(const k of MODEL){const E=brewSize(k);if(E!=null&&Math.abs(E-size)<d){d=Math.abs(E-size);best=k}}return best&&d<140?best:null}
function nearestBrew(size){const k=nearestBrewK(size);return k?' · about a '+BREWERS[k].name+' grind':''}
function grinderSelect(id,val,short){return '<select id="'+id+'">'+[['manual','Manual'],['electric','Electric'],['custom','Your grinders']].map(([t,l])=>{const ks=Object.keys(GRINDERS).filter(g=>t==='custom'?GRINDERS[g].custom:!GRINDERS[g].custom&&GRINDERS[g].type===t);
  return ks.length?'<optgroup label="'+l+'">'+ks.map(g=>'<option value="'+g+'"'+(g===val?' selected':'')+'>'+esc(GRINDERS[g][short?'name':'full'])+'</option>').join('')+'</optgroup>':''}).join('')+'</select>'}
let MATCH={g:null,v:'',to:null};
// A setting on grinder g as steps on grinder h: the same grind size. Calibration is how fine you like a brewer, which
// moves every grinder on it together, so it never changes how two grinders compare.
const matchSteps=(g,c,h)=>stepsFor(h,sizeOf(g,c));
function matchVal(g,c,h){const v=matchSteps(g,c,h),H=GRINDERS[h],size=sizeOf(g,c);return v>=H.min-0.5&&v<=H.max+0.5&&(size>=V60_SIZE*0.6||H.espresso)?roundG(h,v):null}
function renderMatch(){if(!MATCH.g||!GRINDERS[MATCH.g])MATCH={g:MYG[0],v:dial(MYG[0],startFor(MYG[0])),to:null};
  if(!MATCH.to||!GRINDERS[MATCH.to]||MATCH.to===MATCH.g)MATCH.to=MYG.find(h=>h!==MATCH.g)||(MATCH.g==='kultra'?'zp6':'kultra');
  // The converter as two stacked tiles, like a currency converter: the grinder you have on top with its setting large
  // between − and +, the swap on the seam, the grinder you want below with the same grind large in honey. Under them
  // the brewer that grind suits, your other grinders as an espresso strip, and every other grinder folded as tiles.
  const G=GRINDERS[MATCH.g];
  $('gmatch').innerHTML='<div class="gx-ch">'+gxD(GX.swap)+'<span><b>Match a grind size</b><small>Same grind, another grinder</small></span></div>'+
   '<div class="gx-cv"><div class="gx-ct from"><div class="gx-cth"><span class="gx-ci" aria-hidden="true">'+GICO[gkind(MATCH.g)]+'</span><span class="field"><label for="gm-from">From</label>'+grinderSelect('gm-from',MATCH.g,1)+'</span></div>'+
   '<div class="gx-cf"><button type="button" data-gmstep="-1" aria-label="One click finer">−</button><span class="field gx-in"><label for="gm-val" class="sr">Setting on the '+esc(G.name)+'</label><input id="gm-val" inputmode="decimal" value="'+esc(MATCH.v)+'" aria-label="Setting on the '+esc(G.name)+'"></span><button type="button" data-gmstep="1" aria-label="One click coarser">+</button></div>'+
   '<small class="gx-chn" id="gm-fh"></small></div>'+
   '<button type="button" class="mswapbtn" id="gm-swap" aria-label="Swap grinders" title="Swap grinders">'+SWAP_ICON+'</button><div id="gm-out"></div></div>';
  $('gm-from').onchange=e=>{MATCH.g=e.target.value;MATCH.v=dial(MATCH.g,startFor(MATCH.g));renderMatch()};
  $('gmatch').onchange=e=>{if(e.target.id!=='gm-to')return;MATCH.to=e.target.value;if(MATCH.to===MATCH.g){MATCH.g=MYG.find(h=>h!==MATCH.to)||'zp6';MATCH.v=dial(MATCH.g,startFor(MATCH.g))}renderMatch()};
  $('gm-swap').onclick=()=>{const c=parseDial(MATCH.g,MATCH.v),v=c==null?null:matchVal(MATCH.g,c,MATCH.to);[MATCH.g,MATCH.to]=[MATCH.to,MATCH.g];MATCH.v=dial(MATCH.g,v??startFor(MATCH.g));renderMatch()};
  $('gmatch').onclick=e=>{const st=e.target.closest('[data-gmstep]');if(!st)return;const g=MATCH.g,Gg=GRINDERS[g],c=parseDial(g,MATCH.v);
    MATCH.v=dial(g,clamp((c==null?startFor(g):Math.round(c))+(+st.dataset.gmstep),Gg.min,Gg.max));$('gm-val').value=MATCH.v;matchOut()};
  $('gm-val').oninput=e=>{MATCH.v=e.target.value;soon(matchOut)};$('gm-out').addEventListener('toggle',e=>{if(e.target.matches('.gx-more'))MATCH.more=e.target.open},true);matchOut()}
function matchOut(){const g=MATCH.g,c=parseDial(g,MATCH.v),G=GRINDERS[g],to=MATCH.to,T=GRINDERS[to];
  const toTile=(fig,hint)=>'<div class="gx-ct to"><div class="gx-cth"><span class="gx-ci" aria-hidden="true">'+GICO[gkind(to)]+'</span><span class="field"><label for="gm-to">To</label>'+grinderSelect('gm-to',to,1)+'</span></div><div class="gx-cr">'+fig+'</div><small class="gx-chn">'+hint+'</small></div>';
  if(c==null||c<G.min-2||c>G.max+2){$('gm-fh').textContent='';$('gm-out').innerHTML=toTile('<b>–</b>','Type a setting the '+esc(G.name)+' can reach ('+esc(dial(g,G.min))+' to '+esc(dial(g,G.max))+')');return}
  $('gm-fh').textContent=dialHint(g,c);
  const size=sizeOf(g,c),tv=matchVal(g,c,to),nb=nearestBrewK(size),lab=(h,v)=>esc(dial(h,v))+(GRINDERS[h].unit==='clicks'?'<sup>clicks</sup>':'');
  const mine=MYG.filter(h=>h!==g&&h!==to),others=Object.keys(GRINDERS).filter(h=>h!==g&&h!==to&&!MYG.includes(h));
  const tile=h=>{const v=matchVal(g,c,h);return '<span class="mrow"><small>'+esc(GRINDERS[h].name)+'</small><b>'+(v!=null?lab(h,v):'<i>out of range</i>')+'</b></span>'};
  $('gm-out').innerHTML=toTile(tv!=null?'<b>'+lab(to,tv)+'</b>':'<b>–</b>',tv!=null?esc(dialHint(to,tv)):'Out of the '+esc(T.name)+'’s range')+
   (nb?'<span class="gx-nb" style="--c:'+TYCOL[BREWERS[nb].type]+'"><i aria-hidden="true">'+brewArt(nb)+'</i>About a '+esc(BREWERS[nb].name)+' grind</span>':'')+
   (mine.length?'<div class="gx-cs"><small>Your other grinders</small><div>'+mine.map(h=>{const v=matchVal(g,c,h);return '<span><b>'+(v!=null?esc(dial(h,v)):'–')+'</b><small>'+esc(GRINDERS[h].name)+'</small></span>'}).join('')+'</div></div>':'')+
   '<details class="gx-more"'+(MATCH.more?' open':'')+'><summary><i>'+others.length+'</i>On every other grinder</summary>'+
   [['manual','Manual'],['electric','Electric'],['custom','Your own']].map(([t,n])=>{const ks=others.filter(h=>t==='custom'?GRINDERS[h].custom:!GRINDERS[h].custom&&GRINDERS[h].type===t);return ks.length?'<div class="mgroup"><h4>'+n+'</h4><div class="gx-mg">'+ks.map(tile).join('')+'</div></div>':''}).join('')+'</details>'+
   '<p class="gx-fn">Estimates from typical settings. Burr shape changes the taste, so fine-tune by taste.</p>'}

let GLF=vwGet('glf',[],vwStrs),GCMP=[],GLQ='';
// Line icons for grinder types: a hand grinder with its crank, and a plug-in (electric) bolt.
// Grinders drawn like the brewers: a hand grinder with its crank and knob, an electric one with hopper, body and cup.
const GICO=(()=>{const f='fill="currentColor" fill-opacity=".18"',L='fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"',
  w=x=>'<svg viewBox="0 0 64 64" aria-hidden="true">'+x+'</svg>',sh=d=>'<path d="'+d+'" '+f+'/><path d="'+d+'" '+L+'/>',ln=d=>'<path d="'+d+'" '+L+'/>';
  const sd=d=>'<path d="'+d+'" fill="currentColor" fill-opacity=".42"/><path d="'+d+'" '+L+'/>';
  // A hand grinder after the 1Zpresso ZP6 and K-Ultra: a tall slim body with a grip, the numbered ring at the top,
  // the crank arm and its knob, the catch cup under a seam. An electric one after the Fellow Ode: a box with the big
  // dial on its front, the hopper lid on top and the catch cup in its bay. No logos.
  const F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.22)+'"/>',
    X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||2.6)+'" stroke-linecap="round" stroke-linejoin="round"'+(o!=null?' stroke-opacity="'+o+'"':'')+'/>',
    Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||3.2)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  // A hand grinder after the 1Zpresso ZP6 and K-Ultra (slim body, grip band, numbered ring, crank and pear knob) and an
  // electric one after the Fellow Ode (a box, the big dial, the hopper lid, the cup in its bay); solid, lit, no logos.
  return{manual:w('<g transform="translate(4.5 0)">'+F('M14 17h14v36a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5z',.62)+F('M14 23h14v14H14z')+Lt('M14 17h5v41a5 5 0 0 1-5-5z',.3)+X('M16 44l3-4 M20.5 44l3-4 M25 44l2-2.7',1.8,.55)+F('M13 11h16v6H13z')+X('M16.5 14h.01 M21 14h.01 M25.5 14h.01',2.4,.9)+F('M18 11V7h6v4z')+S('M24 8h11c3 0 5 1.5 6 4l1 3v14a2 2 0 0 1-2 2h-2')+F('M40 28.5v5.4c-3.6 2.6-8.4 2.4-9.2-1.6S36 26 40 28.5z',.85)+'</g>'),
  electric:w(F('M15 18a4 4 0 0 1 4-4h26a4 4 0 0 1 4 4v40H15z')+Lt('M15 18a4 4 0 0 1 4-4h8v44H15z',.18)+F('M21 14l1.5-6h19l1.5 6z',.7)+Xf('M32 21a7.5 7.5 0 1 0 .01 0z',.85)+S('M32 22.5v5',2.6)+Xf('M22 38h20v20H22z',.5)+F('M26 44h12v8a3 3 0 0 1-3 3h-6a3 3 0 0 1-3-3z')+S('M11 58h42',3)),
  custom:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z M13 7l4 4"/></svg>'}})();
const gkind=g=>GRINDERS[g].custom?'custom':GRINDERS[g].type==='electric'?'electric':'manual';
const gicon=k=>'<span class="gi '+k+'">'+GICO[k]+'</span>';
// The Gear tabs in the same bold drawings.
{const TAB={set:()=>GX.knob,dials:()=>GX.dial,brew:()=>GX.v60,lib:()=>GICO.manual,acc:()=>GX.kettle};
  document.querySelectorAll('#gear-tabs [data-gtab]').forEach(b=>{const f=TAB[b.dataset.gtab],sv=b.querySelector('svg');if(f&&sv){try{sv.outerHTML=f()}catch(e){}}})}
function renderLibrary(){GLF=GLF.filter(k=>['manual','electric','custom'].includes(k));vwSet('glf',GLF);
  ltSync('glt',{on:GLF.length>0,filter:selName(GLF,k=>({manual:'Manual',electric:'Electric',custom:'Your own'})[k],'All grinders')});
  const q=fold(GLQ.trim()),hit=g=>{const G=GRINDERS[g];return !q||fold([G.full,G.brand,G.burr,G.use].join(' ')).includes(q)};
  const groups=[['manual','Manual grinders'],['electric','Electric grinders'],['custom','Your own grinders']].filter(([t])=>inSel(GLF,t));
  let html='';
  for(const [t,title] of groups){const ks=Object.keys(GRINDERS).filter(g=>gkind(g)===t&&hit(g));if(!ks.length)continue;
    // Brands with the most grinders first, then alphabetical; brands with one or two share a "More brands" row.
    const bOf=g=>GRINDERS[g].brand||'Other',cnt=b=>ks.filter(g=>bOf(g)===b).length;
    const all=[...new Set(ks.map(bOf))],few=all.filter(b=>cnt(b)<3),grp=g=>few.length>1&&few.includes(bOf(g))?'More brands':bOf(g);
    const brands=[...new Set(ks.map(grp))].sort((a,b)=>(a==='More brands')-(b==='More brands')||cnt(b)-cnt(a)||a.localeCompare(b));
    html+='<div class="gtype">'+gicon(t)+'<div><h4>'+title+'</h4><small>'+ks.length+(ks.length===1?' grinder':' grinders')+(all.length>1?' from '+all.length+' brands':'')+'</small></div></div>';
    for(const br of brands){const bk=ks.filter(g=>grp(g)===br),mix=br==='More brands';
      html+=(t==='custom'?'':'<div class="gbrand">'+esc(br)+'<small>'+bk.length+'</small></div>')+'<div class="gx-grid">'+bk.map(g=>{const G=GRINDERS[g],mine=MYG.includes(g),v6=base(g,'v60');
        return '<button type="button" class="gx-tile gx-gt'+(mine?' mine':'')+'" data-glib="'+g+'">'+(mine?'<i class="gx-mine" aria-label="Yours">'+TI+'</i>':'')+(GCMP.includes(g)?'<i class="gx-cmp" aria-label="Comparing">'+GX.swap+'</i>':'')+
          '<span class="gx-ta" aria-hidden="true">'+GICO[gkind(g)]+'</span>'+(mix&&G.brand?'<em>'+esc(G.brand)+'</em>':'')+'<b>'+esc(G.name)+'</b><small>'+(v6!=null?'V60 '+esc(dial(g,v6)):esc(G.brand||gtype(g)))+'</small></button>'}).join('')+'</div>'}}
  $('glib').innerHTML=html||'<p class="hint">No grinders match. Try a brand name, or pick All.</p>';
  renderGCompare()}
$('glib-search').oninput=e=>{GLQ=e.target.value;soon(renderLibrary)};
$('glt-f').onclick=()=>pickOne('Filter grinders','grinder',[['all','All grinders'],['manual','Manual'],['electric','Electric']].concat(Object.values(GRINDERS).some(G=>G.custom)?[['custom','Your own']]:[]),()=>GLF,v=>{GLF=v},renderLibrary,()=>Object.keys(GRINDERS).filter(g=>inSel(GLF,gkind(g))).length);
// A grinder's actions, from its sheet: yours or not, compare, delete (your own).
function gLibAct(e){const m=e.target.closest('[data-gmine]'),c=e.target.closest('[data-gcmp]'),d=e.target.closest('[data-gdel]');
  if(m){setMine(m.dataset.gmine,!MYG.includes(m.dataset.gmine));return true}
  if(c){const g=c.dataset.gcmp;if(GCMP.includes(g))GCMP=GCMP.filter(x=>x!==g);else{if(GCMP.length>=3){toast('Compare up to three at a time');return true}GCMP.push(g)}renderLibrary();return true}
  if(d){const g=d.dataset.gdel;if(!GRINDERS[g])return true;const kc=CUSTOM_G[g],kg=GRINDERS[g],mine=MYG.includes(g),cmp=GCMP.includes(g);
    delete CUSTOM_G[g];save('bb-custom-grinders',CUSTOM_G);setMine(g,false,true);delete GRINDERS[g];GCMP=GCMP.filter(x=>x!==g);grindersChanged();
    undoToast('Grinder deleted',()=>{CUSTOM_G[g]=kc;save('bb-custom-grinders',CUSTOM_G);GRINDERS[g]=kg;if(mine)setMine(g,true,true);if(cmp&&!GCMP.includes(g))GCMP.push(g);grindersChanged()});return true}}
$('glib').onclick=e=>{if(gLibAct(e))return;const t=e.target.closest('[data-glib]');if(!t)return;const go=()=>openGearGrinder(t.dataset.glib);if(!fromTap(go))go()};
// One grinder on its own sheet: its drawing, what it is, its settings for four ways of brewing as figures, its details,
// and yours / compare / delete.
// One grinder on its own sheet, as a brewer's: its drawing on a stage with its brand and kind as a pill, the name;
// where it sits for four brewers as figure tiles with their drawings; the details as a frosted list; the dock (add to
// or remove from yours, compare, and delete for your own).
// One grinder on its own sheet, as a brewer's: its drawing on a stage with its brand and kind as a pill, the name and
// its burrs; four facts as big-figure tiles (burr size, microns a click, clicks a turn or settings, espresso); its
// dial as a ruler from finest to coarsest with the brewers drawn where they sit; how you set it, the cup and what to
// reach for it as frosted cards; the dock (add to or remove from yours, compare, and delete for your own).
function openGearGrinder(g){const G=GRINDERS[g],d=$('vd');if(!G)return;const k=gkind(g),c=k==='electric'?'#4F8A9A':'#C9823F';
  const card=(h,ic,t)=>t?'<div class="gx-card"><i aria-hidden="true">'+GXI[ic]+'</i><span><h4>'+h+'</h4><p>'+esc(t)+'</p></span></div>':'';
  const mm=(String(G.burr||'').match(/(\d+(?:\.\d+)?)\s?mm/)||[])[1],shape=/flat/i.test(G.burr||'')?'flat burrs':/conical/i.test(G.burr||'')?'conical burrs':'burrs';
  const facts=[mm?['burr',mm+'<small>mm</small>',shape]:null,G.um?['dial',G.um+'<small>µm</small>','a click']:null,
    G.fmt==='rot'&&G.per?['range',G.per+'',G.unit==='clicks'||G.fmt==='rot'?'clicks a turn':'a turn']:['range',String(G.max-G.min+1),'settings'],
    ['cupx',G.espresso?'Yes':'No','espresso']].filter(Boolean);
  const draw=()=>{const mine=MYG.includes(g),cmp=GCMP.includes(g);
    const pts=[['espresso','Espresso',G.espresso?base(g,'espresso'):null,G.espresso],['aeropress','AeroPress',base(g,'aeropress'),1],['v60','V60',base(g,'v60'),1],['frenchpress','French press',base(g,'frenchpress'),1]].filter(x=>x[3]&&x[2]!=null);
    const pc=v=>((clamp(v,G.min,G.max)-G.min)/(G.max-G.min)*100);let last=-99,up=false;
    const marks=pts.sort((x,y)=>x[2]-y[2]).map(([bk,n,v])=>{const p=pc(v);up=p-last<24?!up:false;last=p;
      return '<span class="gx-rm'+(up?' up':'')+'" style="left:'+p.toFixed(1)+'%;--fc:'+TYCOL[BREWERS[bk].type]+'"><i aria-hidden="true">'+brewArt(bk)+'</i><b>'+esc(dial(g,v))+'</b><small>'+n+'</small></span>'}).join('');
    $('vd-in').innerHTML='<div class="gx-xw"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div><div class="vd-head gx-sh gx-sh2" style="--gc:'+c+'"><div class="gx-stage"><span class="gx-sa" aria-hidden="true">'+GICO[k]+'</span><span class="gx-kp"><i aria-hidden="true">'+GICO[k]+'</i>'+esc(G.brand||gtype(g))+' · '+esc(gtype(g))+'</span></div><h2 id="vd-title">'+esc(G.full)+'</h2>'+(G.burr?'<p class="gx-lede">'+esc(G.burr)+'</p>':'')+'</div>'+
      '<div class="vd-body gx-sb" style="--gc:'+c+'"><div class="gx-facts">'+facts.map(([ic,v,l])=>'<span class="gx-fact"><i aria-hidden="true">'+GXI[ic]+'</i><b>'+v+'</b><small>'+l+'</small></span>').join('')+'</div>'+
      '<h4 class="gx-h">Where it sits</h4><div class="gx-ruler"><div class="gx-rends"><span><b aria-hidden="true">‹</b>Finer</span><span>Coarser<b aria-hidden="true">›</b></span></div>'+'<div class="gx-rt"><span class="gx-rtrack">'+Array.from({length:41},(_,i)=>'<i'+(i%5?'':' class="M"')+' style="left:'+(i*2.5)+'%"></i>').join('')+'</span>'+
        (pts.length>1?'<span class="gx-rzone" style="left:'+pc(pts[0][2]).toFixed(1)+'%;right:'+(100-pc(pts[pts.length-1][2])).toFixed(1)+'%"></span>':'')+marks+'</div>'+
        ''+(G.range?'<div class="gx-rnote"><i aria-hidden="true">'+GXI.range+'</i><span><b>Its range</b>'+String(G.range).split(/(?<=[.;])\s+/).filter(Boolean).map(x=>'<em>'+esc(x.replace(/[.;]$/,''))+'</em>').join('')+'</span></div>':'')+'</div>'+
      '<div class="gx-swipe">'+[['How you set it','dial',G.adjust,'#C9823F'],['In the cup','cupx',G.cup,'#8A5A3B'],['Reach for it','target',G.use,'#6B8E4E']].filter(x=>x[2]).map(([h,ic,t,cc],i,a)=>'<div class="gx-sc" style="--sc:'+cc+'"><span class="gx-scn">'+(i+1)+' / '+a.length+'</span><i aria-hidden="true">'+GXI[ic]+'</i><h4>'+h+'</h4><p>'+esc(t)+'</p></div>').join('')+'</div>'+
      gxDock({a:'data-gmine="'+g+'"',ic:mine?'ok':'plus',t:mine?'Remove from mine':'Add to my grinders',s:mine?'It is in your kit':'Put it in your kit'},[{a:'data-gcmp="'+g+'" aria-pressed="'+cmp+'"',ic:'cmp',t:cmp?'Comparing':'Compare',on:cmp}].concat(G.custom?[{a:'data-gdel="'+g+'"',ic:'del',t:'Delete this grinder',danger:1}]:[]))+'</div>';
    $('vd-x').onclick=()=>d.close()};
  draw();$('vd-in').onclick=e=>{const del=e.target.closest('[data-gdel]');if(gLibAct(e)){if(del){d.close();return}draw()}};showDlg(d);d.scrollTop=0}
function renderGCompare(){if(!GCMP.length){$('gcmp').innerHTML='';return}
  const rows=[['Type',g=>gtype(g)],['Burrs',g=>GRINDERS[g].burr||'–'],['Dial',g=>GRINDERS[g].adjust||'–'],['Microns per step',g=>GRINDERS[g].um?'about '+GRINDERS[g].um:'–'],['Espresso',g=>GRINDERS[g].espresso?'Yes':'No'],
    ['Espresso setting',g=>{const v=base(g,'espresso');return v!=null?dial(g,v):'n/a'}],['AeroPress',g=>{const v=base(g,'aeropress');return v!=null?dial(g,v):'n/a'}],['V60',g=>{const v=base(g,'v60');return v!=null?dial(g,v):'n/a'}],['French press',g=>{const v=base(g,'frenchpress');return v!=null?dial(g,v):'n/a'}],['In the cup',g=>GRINDERS[g].cup||'–']];
  $('gcmp').innerHTML='<div class="card cmpcard"><div class="ghead"><h3 style="margin:0">Side by side</h3>'+ib('reset','id="gcmp-clear"','Clear the comparison','sm')+'</div><div class="scroll-x"><table class="gtable"><thead><tr><th></th>'+GCMP.map(g=>'<th>'+esc(GRINDERS[g].name)+'</th>').join('')+'</tr></thead><tbody>'+
   rows.map(([n,f])=>'<tr><th>'+n+'</th>'+GCMP.map(g=>'<td>'+esc(f(g))+'</td>').join('')+'</tr>').join('')+'</tbody></table></div></div>';
  $('gcmp-clear').onclick=()=>{GCMP=[];renderLibrary()}}
function setMine(g,on,quiet){if(on&&!MYG.includes(g))MYG.push(g);if(!on){if(MYG.length<=1&&!quiet){toast('Keep at least one grinder');return}MYG=MYG.filter(x=>x!==g)}if(!MYG.length)MYG=['kultra'];save('bb-mygrinders',MYG);
  if(!quiet){grindersChanged();toast(on?gname(g)+' added to your grinders':gname(g)+' removed')}}
// Pick which grinders you own from anywhere a grinder is chosen. The same list as "Your grinders" in Gear.
const SWAP_ICON='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 3l4 4-4 4"/><path d="M3 7h18"/><path d="M7 21l-4-4 4-4"/><path d="M21 17H3"/></svg>';
// The brewers you own. Empty means you haven't said yet, and recipes are shown as the champion brewed them.
let MYB=(()=>{try{const v=JSON.parse(localStorage.getItem('bb-mybrewers'));return Array.isArray(v)?[...new Set(v.filter(b=>typeof b==='string'&&BREWERS[b]).map(b=>CANONB(BREWERS[b].of||b)))]:[]}catch(e){return[]}})();
function setMyBrewer(b,on){MYB=on?[...new Set([...MYB,b])]:MYB.filter(x=>x!==b);save('bb-mybrewers',MYB)}
// A tap shows as pressed first; the sheet opens in the next frame (see fromTap).
function openGearPicker(tab,after){if(fromTap(()=>openGearPickerNow(tab,after)))return;openGearPickerNow(tab,after)}
function openGearPickerNow(tab,after){let q='',T=tab==='brewers'?'brewers':'grinders';const d=$('vd');
  const row=(k,on,title,sub,ic)=>'<button type="button" data-gp="'+k+'" aria-pressed="'+on+'">'+(ic||'')+'<span><b>'+esc(title)+'</b><small>'+esc(sub)+'</small></span><i class="tick" aria-hidden="true">'+(on?TI:'')+'</i></button>';
  const grow=g=>{const G=GRINDERS[g];return row(g,MYG.includes(g),G.full,(G.brand||gtype(g))+(G.espresso?' · espresso capable':''),gicon(gkind(g)))};
  const brow=(b,kit)=>row(b,MYB.includes(b),BREWERS[b].name,kit?BREWERS[b].type:'','<span class="gp-art" aria-hidden="true">'+(()=>{try{return brewArt(b)}catch(e){return ''}})()+'</span>');
  const m=s=>!q||s.toLowerCase().includes(q);
  const list=()=>{let h='';
    if(T==='grinders')h=[['mine','Your grinders'],['manual','Manual'],['electric','Electric'],['custom','Your own']].map(([t,n])=>{
      const ks=(t==='mine'?MYG.slice():Object.keys(GRINDERS).filter(g=>!MYG.includes(g)&&(t==='custom'?GRINDERS[g].custom:!GRINDERS[g].custom&&GRINDERS[g].type===t))).filter(g=>m(GRINDERS[g].full+' '+(GRINDERS[g].brand||'')));
      return ks.length?(t==='mine'?'<div class="gp-kit"><h4>'+n+'</h4><div class="gp-kr">'+ks.map(grow).join('')+'</div></div>':'<h4>'+n+'</h4>'+ks.map(grow).join('')):''}).join('');
    else{const ks=Object.keys(BREWERS).filter(b=>LISTED(b)&&m(BREWERS[b].name+' '+BREWERS[b].type)),types=[...new Set(ks.map(b=>BREWERS[b].type))];
      h=(MYB.filter(b=>ks.includes(b)).length?'<div class="gp-kit"><h4>Your brewers</h4><div class="gp-kr">'+MYB.filter(b=>ks.includes(b)).map(b=>brow(b,1)).join('')+'</div></div>':'')+types.map(ty=>{const r=ks.filter(b=>BREWERS[b].type===ty&&!MYB.includes(b));return r.length?'<h4>'+esc(ty)+'</h4>'+r.map(b=>brow(b)).join(''):''}).join('')}
    return h||'<p class="hint">Nothing matches.</p>'};
  const draw=()=>{$('vd-in').innerHTML=glScene(false)+'<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Your gear</span><h2 id="vd-title">What do you brew with?</h2>'+
     '<div class="seg scrollrow ntab" id="gp-tab" role="group" aria-label="Grinders or brewers"></div></div><div class="vd-body"><input class="gpick-search" id="gp-q" type="search" placeholder="Search '+T+'" aria-label="Search '+T+'"><div class="gpick" id="gp-list">'+list()+'</div>'+
     '</div>';
    seg('gp-tab',[['grinders',GICO.manual+'<span>Grinders</span>'],['brewers',brewArt('v60')+'<span>Brewers</span>']],()=>T,v=>{T=v;q='';draw()});
    $('gp-q').oninput=e=>{q=e.target.value.trim().toLowerCase();$('gp-list').innerHTML=list()};
    $('gp-list').onclick=e=>{const b=e.target.closest('[data-gp]');if(!b)return;const k=b.dataset.gp;let on;
      if(T==='grinders'){on=!MYG.includes(k);if(!on&&MYG.length<=1){toast('Keep at least one grinder');return}setMine(k,on,true)}else{on=!MYB.includes(k);setMyBrewer(k,on)}
      // Applied at once: the list redraws (it joins or leaves Your grinders/brewers) and everything showing your
      // gear follows; nothing to confirm.
      const y=d.scrollTop;$('gp-list').innerHTML=list();d.scrollTop=y;applyGear();
      const n=T==='grinders'?GRINDERS[k].full:BREWERS[k].name;toast(on?n+' added':n+' removed');
      const nb=$('gp-list').querySelector('.gp-kit [data-gp="'+k+'"]');if(nb&&on){nb.classList.add('gp-new');setTimeout(()=>nb.classList.remove('gp-new'),700)}
};
    $('vd-x').onclick=()=>d.close()};
  const applyGear=()=>{try{grindersChanged();if(BUILT.champs)renderChamps();if(BUILT.gear)renderMyBrewers()}catch(e){}};
  draw();
  const finish=()=>{d.removeEventListener('close',finish);applyGear();if(after)setTimeout(after,0)};d.addEventListener('close',finish);
  showDlg(d);d.scrollTop=0}
const openGrinderPicker=()=>openGearPicker('grinders');
// Your kit: the grinders and brewers you own, at the top of Gear, each with a button to change them.
const KIT_IC={g:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h10l-1 5H8z"/><path d="M8 9h8v6a4 4 0 0 1-8 0z"/><path d="M12 19v2"/><path d="M17 6h3"/></svg>',
  b:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 8v4h-4v-4z"/><path d="M8 21h8"/></svg>'};
function renderMyBrewers(){const el=$('gear-kit');if(!el)return;
  // Your kit as a shelf on an espresso panel: each grinder and brewer a tile with its drawing on a disc (tap one to
  // jump to it), then a tile to add more.
  const gt=g=>'<button type="button" class="gx-kt" data-kitg="'+g+'"><span class="gx-ka gx-ka-g" aria-hidden="true">'+GICO[gkind(g)]+'</span><b>'+esc(gname(g))+'</b><small>'+esc(gtype(g))+'</small></button>';
  const bt=b=>'<button type="button" class="gx-kt" data-kitb="'+b+'"><span class="gx-ka" style="--gc:'+TYCOL[BREWERS[b].type]+'" aria-hidden="true">'+brewArt(b)+'</span><b>'+esc(BREWERS[b].name)+'</b><small>'+esc(BREWERS[b].type)+'</small></button>';
  el.innerHTML='<div class="gx-kh"><span><small>Your kit</small><b>'+MYG.length+' grinder'+(MYG.length===1?'':'s')+(MYB.length?' · '+MYB.length+' brewer'+(MYB.length===1?'':'s'):'')+'</b></span><button type="button" class="gx-edit" data-gpick>'+GX.plus+'<span>Edit</span></button></div>'+
    '<div class="gx-shelf">'+MYG.map(gt).join('')+MYB.map(bt).join('')+'<button type="button" class="gx-kt gx-kadd" data-gpick-b><span class="gx-ka" aria-hidden="true">'+GX.plus+'</span><b>'+(MYB.length?'Add a brewer':'Your brewers')+'</b><small>'+(MYB.length?'Or change them':'Pick what you use')+'</small></button></div>';
  el.onclick=e=>{const g=e.target.closest('[data-kitg]'),b=e.target.closest('[data-kitb]');
    if(g){const go=()=>{GDIAL=g.dataset.kitg;renderMyGrinders();gearTab('dials');$('g-dials').scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})};if(!fromTap(go))go()}
    if(b){const k=b.dataset.kitb;const go=()=>openGearBrewer(k);if(!fromTap(go))go()}}}
document.addEventListener('click',e=>{if(e.target.closest('[data-gpick-b]'))openGearPicker('brewers')});
document.addEventListener('click',e=>{if(e.target.closest('[data-gpick]'))openGrinderPicker()});
// Everything that shows grinder settings follows your grinders.
function grindersChanged(){if(!MYG.includes(S.grinder)||!canGrind(S.grinder,S.brewer)){const g=MYG.find(x=>canGrind(x,S.brewer))||capable(S.brewer);S.setting=canGrind(S.grinder,S.brewer)?convertSetting(S,g,S.brewer):base(g,S.brewer);S.grinder=g}
  if(!MYG.includes(SC.grinder))SC.grinder=MYG.find(x=>canGrind(x,SC.brewer))||capable(SC.brewer);
  render();renderScan();renderCal();if(BUILT.recipes)renderRecipes();if(BUILT.gear){renderMyGrinders();renderMyBrewers();renderMatch();renderLibrary();renderGearBrewers();renderGrindMap()}}
function renderCustomForm(){
  $('gcustom-in').innerHTML='<div class="cform"><div class="field"><label for="cg-name">Name</label><input id="cg-name" maxlength="40"></div>'+
   '<div class="two"><div class="field"><label for="cg-type">Type</label><select id="cg-type"><option value="manual">Manual</option><option value="electric">Electric</option></select></div>'+
   '<div class="field"><label for="cg-fmt">How is it set?</label><select id="cg-fmt"><option value="clicks">Clicks from fully closed</option><option value="num1">Numbered dial (1, 2, 3)</option><option value="num10">Numbered dial with 10 steps (5.6)</option><option value="num3">Numbered dial with thirds (4, 4.1, 4.2)</option><option value="rot">1Zpresso-style ring (rotation.number.click)</option></select></div></div>'+
   '<div class="two"><div class="field"><label for="cg-min">Finest setting</label><input id="cg-min" inputmode="decimal" value="0"></div><div class="field"><label for="cg-max">Coarsest setting</label><input id="cg-max" inputmode="decimal" value="40"></div></div>'+
   '<div class="two stackm"><div class="field"><label for="cg-v60">Your V60 setting</label><input id="cg-v60" inputmode="decimal"></div>'+
   '<div class="field"><label for="cg-ref">And one more you know</label><div class="joinrow"><select id="cg-reft" aria-label="Brewer for this setting"><option value="espresso">Espresso</option><option value="aeropress">AeroPress</option><option value="frenchpress" selected>French press</option></select><input id="cg-ref" inputmode="decimal" placeholder="optional"></div></div></div>'+
   '<div class="field"><label for="cg-burr">Burrs (optional)</label><input id="cg-burr" maxlength="80"></div>'+
   '<p class="hint">The V60 setting anchors it; the second setting tells the app how far apart the settings are. Without it, the app assumes a typical spacing.</p>'+
   '<div class="actions ib-row">'+ib('plus','id="cg-save"','Add this grinder','main')+'</div></div>';
  $('cg-save').onclick=()=>{const name=$('cg-name').value.trim(),fmt=$('cg-fmt').value;if(!name){toast('Give the grinder a name');return}
    const G={custom:true,name,full:name,type:$('cg-type').value,burr:$('cg-burr').value.trim(),adjust:{clicks:'Clicks counted from fully closed',num1:'Numbered dial',num10:'Numbered dial, 10 steps per number',num3:'Numbered dial with thirds',rot:'Ring read as rotation.number.click'}[fmt],
      fmt:fmt==='rot'?'rot':'num',per:fmt==='rot'?100:undefined,sub:{num10:10,num3:3}[fmt]||1,first:0,unit:fmt==='clicks'?'clicks':undefined,body:0,clarity:0};
    GRINDERS.__tmp=G;const P=id=>{const v=$(id).value.trim();return v===''?null:parseDial('__tmp',v)};
    const mn=P('cg-min'),mx=P('cg-max'),v6=P('cg-v60'),rf=P('cg-ref'),rt=$('cg-reft').value;delete GRINDERS.__tmp;
    if(v6==null){toast('Add your V60 setting, it anchors everything');return}if(mn==null||mx==null||mx<=mn){toast('Check the finest and coarsest settings');return}
    let k=30;if(rf!=null&&rf!==v6){const E=brewSize(rt);k=(E-V60_SIZE)/(rf-v6);if(!(k>0)){toast('That setting should be '+(rt==='frenchpress'?'coarser':'finer')+' than your V60 setting');return}}
    Object.assign(G,{min:mn,max:mx,v60:v6,k:Math.round(k*10)/10,espresso:rt==='espresso'&&rf!=null,range:'V60 '+$('cg-v60').value+(rf!=null?', '+BREWERS[rt].name+' '+$('cg-ref').value:'')});
    const id='c'+Date.now().toString(36);CUSTOM_G[id]=G;save('bb-custom-grinders',CUSTOM_G);GRINDERS[id]=G;setMine(id,true,true);grindersChanged();
    $('gcustom').open=false;toast(name+' added to your grinders');GLF=[];renderLibrary()}}
function renderGearBrewers(){
  const types=[...new Set(Object.values(BREWERS).map(b=>b.type))];GF=GF.filter(t=>types.includes(t));vwSet('gf',GF);
  {const n=Object.entries(BREWERS).filter(([k,b])=>LISTED(k)&&inSel(GF,b.type)).length;{const nm=selName(GF,k=>k,'All brewers');ltSync('gblt',{on:GF.length>0,filter:nm,k:nm+' · '+n})}
   $('gblt-f').onclick=()=>pickOne('Filter brewers','brewer',[['all','All brewers'],...types.map(t=>[t,t])],()=>GF,v=>{GF=v},renderGearBrewers,()=>Object.entries(BREWERS).filter(([k,b])=>LISTED(k)&&inSel(GF,b.type)).length)}
  // Brewers grouped by kind, each kind under its own coloured heading; every brewer a drawing on a disc, straight on the page.
  const es=Object.entries(BREWERS).filter(([k,b])=>LISTED(k)&&inSel(GF,b.type)),kinds=[...new Set(es.map(([,b])=>b.type))];
  $('gear-brewers').innerHTML=kinds.map(t=>{const ks=es.filter(([,b])=>b.type===t);
    return '<div class="gx-kind" style="--gc:'+TYCOL[t]+'"><h4><i aria-hidden="true"></i>'+esc(t)+'<small>'+ks.length+'</small></h4><div class="gx-dots">'+ks.map(([k,b])=>'<button type="button" class="gx-dot" id="gb-'+k+'" data-gbr="'+k+'">'+
    (MYB.includes(k)?'<i class="gx-mine" aria-label="Yours">'+TI+'</i>':'')+'<span class="gx-ta" aria-hidden="true">'+brewArt(k)+'</span><b>'+esc(b.name)+'</b></button>').join('')+'</div></div>'}).join('');
}
$('gear-brewers').onclick=e=>{const t=e.target.closest('[data-gbr]');if(!t)return;const go=()=>openGearBrewer(t.dataset.gbr);if(!fromTap(go))go()};
// One brewer on its own sheet: the drawing on a coloured stage, what it is, how it behaves and what it's best for, then
// your grinders' settings for it as figures, and the ways to brew it.
// A sheet's foot as the timer's dock: the main action a cream pill with its icon on a honey disc and a line under it,
// the others round beside it.
// Solid icons for the docks and detail rows (24 box), in the same lit style as the gear drawings.
const GXI=(()=>{const w=x=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+x+'</svg>',F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
  Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)" fill-opacity="'+(o==null?1:o)+'"/>',S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||2.4)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  return{cup:w(F('M4 9h12v5a6 6 0 0 1-6 6 6 6 0 0 1-6-6z')+S('M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16')+S('M8.5 3.5v2.5 M11.5 3.5v2.5',2)),
  book:w(F('M5 4.5A1.5 1.5 0 0 1 6.5 3H18a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6.5A1.5 1.5 0 0 1 5 19.5z')+Xf('M8 3h1.6v18H8z',.45)+Xf('M12 7h4.5v1.6H12z M12 10.5h3.5v1.6H12z',.8)),
  plus:w(S('M12 5v14 M5 12h14',3)),ok:w(S('M5 12.5l4.5 4.5L19 7.5',3)),
  cmp:w(F('M3 5a1 1 0 0 1 1-1h6v16H4a1 1 0 0 1-1-1z')+F('M14 4h6a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-6z',.5)+S('M12 2v20',2)),
  del:w(F('M6 7h12l-1 12.5a2 2 0 0 1-2 1.5H9a2 2 0 0 1-2-1.5z')+S('M4 7h16 M9.5 7V4.5h5V7',2.2)),
  burr:w(F('M12 2.5l1.9 2.4 3-.7.6 3 2.7 1.5-1.3 2.8 1.3 2.8-2.7 1.5-.6 3-3-.7L12 21.5l-1.9-2.4-3 .7-.6-3-2.7-1.5L5.1 12 3.8 9.2l2.7-1.5.6-3 3 .7z')+Xf('M12 8.5a3.5 3.5 0 1 0 .01 0z')),
  dial:w(F('M12 3a9 9 0 1 0 .01 0z')+Xf('M12 6.5a5.5 5.5 0 1 0 .01 0z',.35)+'<path d="M12 12l3.6-3.6" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="2.4" stroke-linecap="round"/>'),
  range:w(F('M3 9.5h18v5H3z',.4)+F('M8 9.5h8v5H8z')+S('M3 6v12 M21 6v12',2.2)),
  cupx:w(F('M4 9h12v5a6 6 0 0 1-6 6 6 6 0 0 1-6-6z')+S('M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16')),
  target:w(F('M12 3a9 9 0 1 0 .01 0z',.35)+F('M12 7a5 5 0 1 0 .01 0z',.7)+F('M12 10.2a1.8 1.8 0 1 0 .01 0z')),
  timer:w(F('M12 5a8 8 0 1 0 .01 0z')+'<path d="M12 9v4.2l2.6 1.6" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'+S('M9.5 2.5h5',2.2)),
  bulb:w(F('M12 2.8a6.2 6.2 0 0 0-3.7 11.2c.7.6 1.1 1.3 1.1 2.2h5.2c0-.9.4-1.6 1.1-2.2A6.2 6.2 0 0 0 12 2.8z')+S('M9.5 19h5 M10.5 21.5h3',2))}})();
function gxDock(main,rounds){return '<div class="gx-dock">'+(main?'<button type="button" class="gx-dm" '+main.a+'><i aria-hidden="true">'+(GXI[main.ic]||lIc(main.ic))+'</i><span><b>'+esc(main.t)+'</b>'+(main.s?'<small>'+esc(main.s)+'</small>':'')+'</span></button>':'')+
  rounds.map(r=>'<button type="button" class="gx-dr'+(r.on?' on':'')+(r.danger?' danger':'')+'" '+r.a+' aria-label="'+esc(r.t)+'" title="'+esc(r.t)+'">'+(GXI[r.ic]||lIc(r.ic))+'</button>').join('')+'</div>'}
// One brewer on its own sheet: its drawing on a stage in its kind's colour with the kind as a pill, the name, what it
// is; its setting on each of your grinders as figure tiles; how it behaves and what it's best for as two frosted cards;
// the dock (Dial it in, its recipes, add to or remove from your brewers).
function openGearBrewer(k){const b=BREWERS[k],d=$('vd');if(!b)return;const c=TYCOL[b.type];
  const fig=(g,x)=>'<span class="gx-fig"><i aria-hidden="true">'+GICO[gkind(g)]+'</i><small>'+esc(gname(g))+'</small><b>'+(canGrind(g,x)?esc(dial(g,base(g,x)))+(GRINDERS[g].unit==='clicks'?'<sup>clicks</sup>':''):'n/a')+'</b></span>';
  // Its numbers as fact tiles: the usual ratio, the water heat, the recipes for it and how forgiving it is.
  const nR=RECIPES.filter(r=>RFAM(r.b)===RFAM(k)).length,rt=b.ratio&&b.ratio.def,tp=b.temp&&b.temp.def;
  const facts=[rt?['range','1:'+rr1(rt),'usual ratio']:null,tp?['timer',tp+'<small>°C</small>','water']:null,['book',String(nR),nR===1?'recipe':'recipes'],
    ['bulb',(b.clarity>=.6?'Clear':b.body>=1?'Rich':'Balanced'),'cup style']].filter(Boolean);
  // Body and clarity as two meters, a honey fill to where it sits.
  const meter=(n,v,lo,hi,a,z)=>v==null?'':'<div class="gx-mtr"><span class="gx-mh"><b>'+n+'</b></span><span class="gx-mb2"><i style="width:'+Math.round(clamp((v-lo)/(hi-lo),.04,1)*100)+'%"></i></span><span class="gx-me"><small>'+a+'</small><small>'+z+'</small></span></div>';
  // Each of your grinders as the grinder sheet's ruler: every brewer a faint dot, this one drawn where it sits.
  const ruler=(g,x)=>{const G=GRINDERS[g];if(!canGrind(g,x))return '';const pc=v=>((clamp(v,G.min,G.max)-G.min)/(G.max-G.min)*100).toFixed(1),v=base(g,x);
    const others=Object.keys(BREWERS).filter(o=>o!==x&&LISTED(o)&&canGrind(g,o)).map(o=>'<span class="gx-od" style="left:'+pc(base(g,o))+'%;--fc:'+TYCOL[BREWERS[o].type]+'"></span>').join('');
    return '<div class="gx-br"><div class="gx-brh"><i aria-hidden="true">'+GICO[gkind(g)]+'</i><b>'+esc(gname(g))+'</b><span><em>‹</em> Finer · Coarser <em>›</em></span></div><div class="gx-rt gx-rt2"><span class="gx-rtrack">'+Array.from({length:41},(_,i)=>'<i'+(i%5?'':' class="M"')+' style="left:'+(i*2.5)+'%"></i>').join('')+'</span>'+others+
      '<span class="gx-rm gx-me1" style="left:'+pc(v)+'%;--fc:'+c+'"><i aria-hidden="true">'+brewArt(x)+'</i><b>'+esc(dial(g,v))+(G.unit==='clicks'?' <small>clicks</small>':'')+'</b></span></div></div>'};
  const swipe=a=>{a=a.filter(x=>x[2]);return '<div class="gx-swipe">'+a.map(([h,ic,t,cc],i)=>'<div class="gx-sc" style="--sc:'+cc+'"><span class="gx-scn">'+(i+1)+' / '+a.length+'</span><i aria-hidden="true">'+GXI[ic]+'</i><h4>'+h+'</h4><p>'+esc(t)+'</p></div>').join('')+'</div>'};
  const draw=()=>{const mine=MYB.includes(k),recs=RECIPES.some(r=>RFAM(r.b)===RFAM(k));
    const my={a:'data-gmyb="'+k+'"',ic:mine?'ok':'plus',t:mine?'Remove from my brewers':'Add to my brewers',on:mine};
    const main=b.model?{a:'data-gdial="'+k+'"',ic:'cup',t:'Dial it in',s:'With the '+b.name}:recs?{a:'data-grec="'+k+'"',ic:'book',t:'See recipes',s:'For the '+b.name}:Object.assign({},my,{s:''});
    const rounds=[b.model&&recs?{a:'data-grec="'+k+'"',ic:'book',t:'See recipes'}:null,main.a===my.a?null:my].filter(Boolean);
    $('vd-in').innerHTML='<div class="gx-xw"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div><div class="vd-head gx-sh gx-sh2" style="--gc:'+c+'"><div class="gx-stage"><span class="gx-sa" aria-hidden="true">'+brewArt(k)+'</span><span class="gx-kp"><i aria-hidden="true">'+(DS_ART[b.type]||'')+'</i>'+esc(b.type)+'</span></div><h2 id="vd-title">'+esc(b.name)+'</h2>'+(b.desc?'<p class="gx-lede">'+esc(b.desc)+'</p>':'')+'</div>'+
      '<div class="vd-body gx-sb" style="--gc:'+c+'"><div class="gx-facts">'+facts.map(([ic,v,l])=>'<span class="gx-fact"><i aria-hidden="true">'+GXI[ic]+'</i><b>'+v+'</b><small>'+l+'</small></span>').join('')+'</div>'+
      '<h4 class="gx-h">In the cup</h4><div class="gx-prof">'+meter('Body',b.body,-2,3,'Light','Heavy')+meter('Clarity',b.clarity,-2,1.5,'Muddled','Crisp')+'</div>'+
      '<h4 class="gx-h">On your grinders</h4>'+(()=>{const rs=MYG.filter(g=>GRINDERS[g]).map(g=>ruler(g,k)).filter(Boolean);return '<div class="gx-swipe gx-bsw'+(rs.length<2?' one':'')+'">'+rs.map((r,i)=>r.replace('<div class="gx-br">','<div class="gx-br gx-brc">'+(rs.length>1?'<span class="gx-scn">'+(i+1)+' / '+rs.length+'</span>':''))).join('')+'</div>'})()+
      METHODS(k).map(x=>'<div class="gx-meth"><h4 class="gx-h">'+esc(BREWERS[x].method)+'</h4><div class="gx-figs sm">'+MYG.map(g=>fig(g,x)).join('')+'</div></div>').join('')+
      swipe([['How it behaves','timer',b.how,c],['Best for','bulb',b.best,'#6B8E4E']])+gxDock(main,rounds)+'</div>';
    $('vd-x').onclick=()=>d.close()};
  draw();
  $('vd-in').onclick=e=>{const a=e.target.closest('[data-grec]'),dd=e.target.closest('[data-gdial]'),m=e.target.closest('[data-gmyb]');
    if(a){d.close();RF=['b:'+RFAM(a.dataset.grec)];RQ='';$('rsearch').value='';showTab('recipes');showRecipeList()}
    if(dd){d.close();$('i-brewer').value=dd.dataset.gdial;$('i-brewer').dispatchEvent(new Event('change'));showTab('dial')}
    if(m){const on=!MYB.includes(k);setMyBrewer(k,on);renderMyBrewers();renderGearBrewers();if(BUILT.champs)renderChamps();toast(on?b.name+' added to your brewers':b.name+' removed');draw()}};
  showDlg(d);d.scrollTop=0}
// Where each brewer sits on your grinders, made like the process map: each grinder a frosted panel in three parts
// (fine, medium, coarse) with the brewers as dots in their kind's colour, a soft shape round each kind, a dashed arrow
// to coarser along the foot with the dial's numbers; tap a dot for its name on a tag and its card below. The kinds
// as pills that pick one out.
let GMK=null,GMF=null;
function renderGrindMap(){const W=360,L=14,R=346,sp=18,rd=7.4;let h='';const ty={};
  const FI='M7 8h.01M12 6h.01M17 9h.01M9 13h.01M15 14h.01M11 18h.01',CI='M8 9a2.5 2.5 0 1 0 .01 0M16 14a3 3 0 1 0 .01 0';
  if(!BREWERS[GMK]||!LISTED(GMK))GMK=LISTED('v60')?'v60':Object.keys(BREWERS).find(LISTED);
  for(const g of MYG){const G=GRINDERS[g];if(!G)continue;const X=c=>L+12+(clamp(c,G.min,G.max)-G.min)/(G.max-G.min)*(R-L-24);
    const ms=Object.keys(BREWERS).filter(k=>LISTED(k)&&canGrind(g,k)).map(k=>({k,v:base(g,k)})).sort((a,b)=>a.v-b.v);
    // Lanes alternate above and below the middle line, so close brewers swarm instead of stacking.
    const lanes=[];for(const m of ms){m.x=X(m.v);let l=0;for(;;l++){if(lanes[l]==null||m.x-lanes[l]>=sp)break}lanes[l]=m.x;m.l=l}
    const up=Math.max(0,...ms.map(m=>m.l%2?(m.l+1)/2:0)),dn=Math.max(0,...ms.map(m=>m.l%2?0:m.l/2));
    const T=40,mid=T+12+up*sp,B=mid+dn*sp+16,H=B+34;ms.forEach(m=>{m.y=mid+(m.l%2?-(m.l+1)/2:m.l/2)*sp});
    let s='<svg class="gx-gmap" data-g="'+g+'" viewBox="0 0 '+W+' '+H+'" role="group" aria-label="Brewers on the '+esc(G.name)+'">';
    const pw=(R-L-8)/3;['Fine','Medium','Coarse'].forEach((n,i)=>{const x=L+i*(pw+4);s+='<rect class="gz" x="'+x.toFixed(1)+'" y="8" width="'+pw.toFixed(1)+'" height="'+(B-8)+'" rx="16"/>'+
      (i===1?'<text class="gzl" x="'+(x+pw/2).toFixed(1)+'" y="27" text-anchor="middle">'+n+'</text>':'<circle class="gzd" cx="'+(i?x+pw-17:x+17).toFixed(1)+'" cy="23" r="10"/><svg class="gzi" x="'+(i?x+pw-23:x+11).toFixed(1)+'" y="17" width="12" height="12" viewBox="0 0 24 24"><path d="'+(i?CI:FI)+'"/></svg><text class="gzl" x="'+(i?x+pw-32:x+32).toFixed(1)+'" y="27"'+(i?' text-anchor="end"':'')+'>'+n+'</text>')});
    s+='<line class="gax" x1="'+(L+6)+'" y1="'+(B+10)+'" x2="'+(R-8)+'" y2="'+(B+10)+'" marker-end="url(#gm-ar)"/>';
    let tk=G.fmt==='rot'||G.sub===10?10:Math.max(1,Math.round((G.max-G.min)/6/(G.sub||1))*(G.sub||1));while((G.max-G.min)/tk>7)tk*=2;
    for(let c=Math.ceil(G.min/tk)*tk;c<=G.max+1e-9;c+=tk)s+='<text class="gtk" x="'+X(c).toFixed(1)+'" y="'+(B+28)+'" text-anchor="middle">'+esc(dial(g,c))+'</text>';
    // A soft shape round each kind's dots.
    const kinds={};ms.forEach(m=>{(kinds[BREWERS[m.k].type]=kinds[BREWERS[m.k].type]||[]).push(m)});
    for(const [t,a] of Object.entries(kinds)){const hp=gmHull(a);s+='<path class="gzk" data-f="'+esc(t)+'" style="--c:'+TYCOL[t]+'" d="M'+hp.map(o=>o.x.toFixed(1)+' '+o.y.toFixed(1)).join(' L')+(hp.length>1?' Z':' l.01 0')+'"/>'}
    [...ms].sort((a,b)=>a.x-b.x).forEach((m,i)=>m.i=i);
    for(const m of ms){const t=BREWERS[m.k].type;ty[t]=1;s+='<g class="gm'+(m.k===GMK?' on':'')+'" data-k="'+m.k+'" data-g="'+g+'" data-f="'+esc(t)+'" style="--c:'+TYCOL[t]+';--i:'+m.i+'" tabindex="0" role="button" aria-label="'+esc(BREWERS[m.k].name)+' '+esc(dial(g,m.v))+'">'+
      '<circle class="gmh" cx="'+m.x.toFixed(1)+'" cy="'+m.y.toFixed(1)+'" r="'+(rd+4)+'"/><circle class="gmr" cx="'+m.x.toFixed(1)+'" cy="'+m.y.toFixed(1)+'" r="'+(rd+5.5)+'"/><circle class="gmd" cx="'+m.x.toFixed(1)+'" cy="'+m.y.toFixed(1)+'" r="'+rd+'"/></g>'}
    s+='<g class="gm-tip" aria-hidden="true"><path/><rect height="24" rx="12"/><text text-anchor="middle"></text></g></svg>';
    h+='<div class="gx-gmw"><div class="gx-gmh"><b>'+esc(G.name)+'</b><small>'+esc(dial(g,G.min))+' to '+esc(dial(g,G.max))+'</small></div>'+s+'</div>'}
  if(!ty[GMF])GMF=null;
  h+='<svg width="0" height="0" style="position:absolute"><defs><marker id="gm-ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M1 1l7 4-7 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></marker></defs></svg>';
  h+='<div class="gx-leg">'+Object.keys(TYCOL).filter(t=>ty[t]).map(t=>'<button type="button" data-gmf="'+esc(t)+'" style="--c:'+TYCOL[t]+'" aria-pressed="'+(GMF===t)+'"><i aria-hidden="true">'+Object.keys(BREWERS).filter(k=>LISTED(k)&&BREWERS[k].type===t).length+'</i>'+esc(t)+'</button>').join('')+'</div><div class="gx-gsel" aria-live="polite"></div>';
  const el=$('grindmap');el.innerHTML=h;gmDim();gmSel();gmTip();gmBloom()}
function gmDim(){document.querySelectorAll('#grindmap .gm,#grindmap .gzk').forEach(x=>x.classList.toggle('dim',!!GMF&&x.dataset.f!==GMF))}
function gmHull(a){a=[...a].sort((p,q)=>p.x-q.x||p.y-q.y);if(a.length<3)return a;const cr=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x),lo=[],up=[];
  for(const p of a){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}
  for(const p of a.reverse()){while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}return lo.slice(0,-1).concat(up.slice(0,-1))}
// The picked brewer under the maps: its drawing on a disc in its kind's colour, its name and kind, its setting on
// each of your grinders, and a foot that opens its card.
function gmSel(){const el=document.querySelector('#grindmap .gx-gsel');if(!el)return;const b=BREWERS[GMK];if(!b){el.innerHTML='';return}const c=TYCOL[b.type];
  el.innerHTML='<button type="button" class="gx-gsr" data-gbr="'+GMK+'" style="--c:'+c+'"><span class="gx-gsh"><span class="gx-gsa" aria-hidden="true">'+brewArt(GMK)+'</span><span><b>'+esc(b.name)+'</b><small>'+esc(b.type)+'</small></span></span>'+
    '<span class="gx-gsf">'+MYG.filter(g=>GRINDERS[g]).map(g=>'<span><small>'+esc(GRINDERS[g].name)+'</small><b>'+(canGrind(g,GMK)?esc(dial(g,base(g,GMK))):'n/a')+'</b></span>').join('')+'</span>'+
    '<span class="gx-gso"><span>Open its card</span><span class="gx-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span></button>'}
function gmPick(k){GMK=k;document.querySelectorAll('#grindmap .gm').forEach(x=>x.classList.toggle('on',x.dataset.k===k));gmSel();gmTip()}
// The picked dot's name on an espresso tag above it (below it near the top), kept inside its map.
function gmTip(){document.querySelectorAll('#grindmap .gx-gmap').forEach(sv=>{const tip=sv.querySelector('.gm-tip'),d=sv.querySelector('.gm.on .gmd');tip.style.display=d?'':'none';if(!d)return;
  const x=+d.getAttribute('cx'),y=+d.getAttribute('cy'),t=tip.querySelector('text'),g=sv.dataset.g,nm=BREWERS[GMK].name+' · '+dial(g,base(g,GMK));t.textContent=nm;
  let w=0;try{w=t.getComputedTextLength()}catch(e){}if(!w)w=nm.length*6.4;w+=22;const up=y-40>=2,ty=up?y-40:y+16,tx=Math.max(4+w/2,Math.min(356-w/2,x));
  const r=tip.querySelector('rect');r.setAttribute('x',(tx-w/2).toFixed(1));r.setAttribute('y',ty.toFixed(1));r.setAttribute('width',w.toFixed(1));
  t.setAttribute('x',tx.toFixed(1));t.setAttribute('y',(ty+16).toFixed(1));tip.querySelector('path').setAttribute('d',up?'M'+(x-5)+' '+(ty+23.5)+'l5 5 5-5z':'M'+(x-5)+' '+(ty+.5)+'l5-5 5 5z')})}
let GMIO=null;function gmBloom(){const s=$('grindmap');if(GMIO||RM()||!('IntersectionObserver' in window))return;s.classList.add('gm-wait');
  GMIO=new IntersectionObserver(es=>{if(!es.some(e=>e.isIntersecting))return;GMIO.disconnect();s.classList.remove('gm-wait');s.classList.add('gm-in');setTimeout(()=>s.classList.remove('gm-in'),1800)},{threshold:.2});GMIO.observe(s)}
$('grindmap').onclick=e=>{const m=e.target.closest('.gm');if(m){gmPick(m.dataset.k);return}
  const f=e.target.closest('[data-gmf]');if(f){GMF=GMF===f.dataset.gmf?null:f.dataset.gmf;const el=$('grindmap');el.querySelectorAll('[data-gmf]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.gmf===GMF));gmDim();if(GMF&&BREWERS[GMK].type!==GMF){const d=el.querySelector('.gm[data-f="'+CSS.escape(GMF)+'"]');if(d)gmPick(d.dataset.k)}return}
  const o=e.target.closest('.gx-gsr');if(o)openGearBrewer(o.dataset.gbr)};
$('grindmap').onkeydown=e=>{const m=e.target.closest('.gm');if(m&&(e.key==='Enter'||e.key===' ')){e.preventDefault();gmPick(m.dataset.k)}};

/* ================= VARIETY DIALOG ================= */
function vbtn(id){const v=VBY[id];if(!v)return'';return'<button type="button" class="vbtn" data-v="'+id+'"><i style="background:'+FAM[v.fam].color+'"></i>'+esc(v.name)+'</button>'}
function openVariety(id){
  const v=VBY[id];if(!v)return;const f=FAM[v.fam];
  const grown=(v.grown||Object.keys(ALLO()).filter(k=>(ALLO()[k].vars||[]).includes(id))).filter(k=>ALLO()[k]);
  $('vd-in').innerHTML='<div class="vd-head vxh" style="--c:'+f.color+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button>'+(v.id!=='arabica'?'<span class="vd-tools"><button type="button" class="vd-tool" data-vshare="'+v.id+'" aria-label="Share this variety" title="Share">'+SXI.share+'</button></span>':'')+
   '<span class="pill"><i style="background:'+f.color+'"></i>'+f.name+'</span><h2 id="vd-title">'+esc(v.name)+'</h2></div>'+
   '<div class="vd-body vx" style="--vc:'+(typeof ssnKey==='function'&&ssnKey()?'var(--cherry)':f.color)+'">'+vxHTML(v,f,grown)+'</div>';
  if(typeof seasonFX==='function')try{seasonFX(document.querySelector('#vd-in .vx-hero'))}catch(e){}
  const d=$('vd');showDlg(d);d.scrollTop=0;
  $('vd-x').onclick=()=>d.close();
}
document.addEventListener('click',e=>{const b=e.target.closest('#vd [data-vxt]');if(!b)return;const w=b.closest('.vxt'),k=b.dataset.vxt;
  w.querySelectorAll('[data-vxt]').forEach(x=>x.setAttribute('aria-selected',x===b));w.querySelectorAll('[data-vxp]').forEach(p=>p.hidden=p.dataset.vxp!==k);
  b.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})});
// What each variety's green beans look like: size (1 tiny to 5 very large), shape and a line about them. Drawn by
// beanArt() in a sketched, hatched style on the variety cards and pages.
const VBEAN={arabica:[3,'oval','A flat-faced oval with an S-shaped crease down the middle: the shape most coffee takes.'],
 eugenioides:[1,'long','Tiny and slim, about half the size of an arabica bean.'],
 robusta:[2,'round','Small, domed and rounder than arabica, with a straighter crease.'],
 liberica:[5,'irregular','Very large and lopsided, often with a hooked tip; Excelsa runs a little smaller.'],
 stenophylla:[2,'long','Small and narrow, close to arabica in look.'],
 landrace:[2,'mixed','A mix of sizes and shapes from many different plants, mostly small to medium.'],
 jarc:[2,'oval','Small and fairly even, as bred for Ethiopian farms.'],
 kurume:[2,'oval','Small and dense, typical of southern Ethiopian garden coffee.'],
 dega:[2,'oval','Small to medium, much like Kurume.'],
 wolisho:[3,'long','Medium and a little longer than the other local selections.'],
 geisha:[4,'long','Long and slender with tapering ends, larger than most.'],
 wushwush:[3,'long','Medium, long and narrow.'],
 java:[4,'long','Long and narrow, larger than Typica.'],
 pinkbourbon:[3,'long','Medium and elongated, more like an Ethiopian bean than a Bourbon.'],
 sidra:[4,'long','Medium to large and elongated.'],
 chiroso:[3,'long','Noticeably long and slim next to Caturra.'],
 aji:[3,'long','Medium and elongated.'],
 ombligon:[4,'oval','Large and broad, from big cherries with a navel-like tip.'],
 typicamejorado:[4,'long','Large and elongated.'],
 rumesudan:[3,'oval','Medium and rounded at the ends.'],
 papayo:[4,'long','Large and long.'],
 yemenia:[1,'irregular','Very small and uneven, a jumble of shapes from old terraced farms.'],
 udaini:[1,'irregular','Small and uneven.'],
 dawairi:[2,'round','Small and rounded.'],
 tufahi:[2,'round','Small and rounded.'],
 jaadi:[2,'irregular','Small and uneven.'],
 typica:[4,'long','Long, slender and fairly large: the classic elongated arabica bean.'],
 bluemountain:[4,'long','Large, even and long, with a blue-green tint when green.'],
 kona:[4,'long','Large and even, like Typica.'],
 maragogype:[5,'big','Huge: the elephant bean, among the largest of all arabicas.'],
 kent:[4,'oval','Large and bold.'],
 pache:[3,'oval','Medium, like Typica on a shorter plant.'],
 bourbon:[3,'round','Medium and rounder than Typica, dense and even.'],
 yellowbourbon:[3,'round','Medium and rounded, like Red Bourbon.'],
 orangebourbon:[3,'round','Medium and rounded, like Red Bourbon.'],
 stripedbourbon:[3,'round','Medium and rounded, like Red Bourbon.'],
 laurina:[2,'pointed','Small, slim and pointed at one end: the pointu of Bourbon Pointu.'],
 caturra:[3,'round','Medium and rounded, like the Bourbon it came from.'],
 villasarchi:[3,'round','Medium and rounded.'],
 pacas:[3,'round','Medium and rounded.'],
 frenchmission:[3,'round','Medium and rounded, Bourbon-like.'],
 sl34:[4,'oval','Large and bold.'],
 sl14:[3,'oval','Medium.'],
 sl28:[4,'round','Large and broad.'],
 k7:[3,'oval','Medium.'],
 aruzi:[3,'round','Medium and rounded.'],
 jackson:[3,'round','Medium and rounded, Bourbon-like.'],
 mokka:[1,'pea','Tiny and almost round, like a pea.'],
 mundonovo:[4,'oval','Large and bold.'],
 acaia:[5,'oval','Very large: it was selected for its big beans.'],
 catuai:[3,'oval','Medium and even.'],
 pacamara:[5,'big','Very large, from its Maragogype parent.'],
 maracaturra:[5,'big','Very large, from its Maragogype parent.'],
 kimono:[3,'oval','Medium.'],
 timorhybrid:[3,'oval','Medium.'],
 catimor:[3,'oval','Medium and even.'],
 sarchimor:[3,'oval','Medium.'],
 castillo:[4,'oval','Large and even; much of the crop grades as Supremo.'],
 tabi:[4,'long','Large and elongated, from its Typica parent.'],
 cenicafe1:[4,'oval','Large.'],
 ruiru:[3,'oval','Medium; Batian beans are larger.'],
 parainema:[4,'oval','Large.'],
 lempira:[3,'oval','Medium.'],
 ihcafe90:[3,'oval','Medium.'],
 anacafe14:[3,'oval','Medium.'],
 marsellesa:[3,'oval','Medium and even.'],
 obata:[4,'oval','Large.'],
 paraiso:[3,'oval','Medium.'],
 arara:[4,'oval','Large.'],
 centroamericano:[4,'oval','Large and even.'],
 starmaya:[3,'oval','Medium.'],
 mayaguez:[3,'round','Medium and rounded.'],
 tekisic:[2,'round','Small and rounded.'],
 arusha:[4,'long','Large and elongated.'],
 nyasaland:[4,'long','Large and long, Typica-like.'],
 icatu:[4,'oval','Large.'],
 topazio:[3,'oval','Medium.'],
 garnica:[3,'oval','Medium.'],
 costarica95:[3,'oval','Medium.'],
 sigarar:[3,'oval','Medium.'],
 abyssinia:[3,'long','Medium and elongated.'],
 villalobos:[3,'long','Medium, Typica-like.']};
const BEAN_SZ=['Tiny','Small','Medium','Large','Very large'],BEAN_SH={oval:'Oval',round:'Rounded',long:'Long',pointed:'Pointed',irregular:'Uneven',big:'Broad',pea:'Round',mixed:'Mixed'};
// A bean drawn like an engraving: its outline, the crease on the flat side (or the ridge on the round back) and short
// curved strokes shading its lower side. Two beans per variety, one face up and one turned over, drawn to its size.
function beanOne(cx,cy,sz,sh,rot,front,o){o=o||{};const a=[13,16,19,22.5,26.5][sz-1],r={oval:.66,round:.78,long:.52,pointed:.56,irregular:.68,big:.72,pea:.88,mixed:.64}[sh]||.66,b=a*r,f=x=>x.toFixed(1);
  const pt=(t,e)=>{const c=Math.cos(t),s=Math.sin(t);let x=a*e*c,y=b*e*s;
    if(sh==='pointed'){x*=1+.2*Math.max(0,c);y*=1-.5*Math.pow(Math.max(0,c),2)}
    if(sh==='irregular'){y*=1+.13*Math.sin(2*t+.7);x*=1+.07*Math.sin(3*t)}return [x,y]};
  const ring=e=>{let d='';for(let i=0;i<=48;i++){const [x,y]=pt(i/48*Math.PI*2,e);d+=(i?'L':'M')+f(x)+' '+f(y)}return d+'Z'};
  // Shading: curved strokes along the lower side; on the round back, lines across it too, so it reads as a dome.
  let h='';for(let k=0;k<4;k++){const e=.86-k*.15;let d='';for(let i=0;i<=14;i++){const t=.16*Math.PI+i/14*.68*Math.PI,[x,y]=pt(t,e);d+=(i?'L':'M')+f(x)+' '+f(y+b*(1-e)*.5)}h+='<path class="bh" d="'+d+'"/>'}
  if(!front)for(const k of [-.5,-.17,.17,.5]){const x=k*a,hh=b*Math.sqrt(Math.max(0,1-k*k))*.9;h+='<path class="bx" d="M'+f(x)+' '+f(-hh)+'Q'+f(x+hh*.34)+' 0 '+f(x)+' '+f(hh)+'"/>'}
  // A few dots of texture, always in the same places.
  for(const [u,v] of [[-.42,.38],[-.1,.52],[.3,.44],[.52,.2],[-.6,.12]])h+='<circle class="bd" cx="'+f(u*a)+'" cy="'+f(v*b)+'" r=".55"/>';
  // The crease: an S on arabica, straight on Robusta, short on a round peaberry-like bean, hooked on Liberica.
  const cr=o.crease||(sh==='pea'?'short':sh==='irregular'&&sz>3?'hook':'s');let line='';
  if(front){line=cr==='straight'?'<path class="bc" d="M'+f(-.8*a)+' 0L'+f(.8*a)+' 0"/>'
    :cr==='short'?'<path class="bc" d="M'+f(-.45*a)+' '+f(.04*b)+'Q0 '+f(-.12*b)+' '+f(.45*a)+' '+f(.04*b)+'"/>'
    :cr==='hook'?'<path class="bc" d="M'+f(-.78*a)+' '+f(.1*b)+'C'+f(-.3*a)+' '+f(-.3*b)+' '+f(.3*a)+' '+f(.3*b)+' '+f(.72*a)+' '+f(-.05*b)+'Q'+f(.86*a)+' '+f(-.2*b)+' '+f(.8*a)+' '+f(-.36*b)+'"/>'
    :'<path class="bc" d="M'+f(-.8*a)+' 0C'+f(-.3*a)+' '+f(-.36*b)+' '+f(.3*a)+' '+f(.36*b)+' '+f(.8*a)+' 0"/>';
    if(cr!=='short')line+='<path class="bc2" d="M'+f(-.7*a)+' 1.6C'+f(-.25*a)+' '+f(-.2*b+1.6)+' '+f(.25*a)+' '+f(.42*b+1.6)+' '+f(.72*a)+' 1.8"/>'}
  else line='<path class="bc2" d="M'+f(-.74*a)+' '+f(-.04*b)+'Q0 '+f(-.2*b)+' '+f(.74*a)+' '+f(-.04*b)+'"/>';
  // On the page, a measuring line along the face-up bean.
  const dim=o.dim&&front?'<g class="bm"><path d="M'+f(-a)+' '+f(b+5)+'H'+f(a)+' M'+f(-a)+' '+f(b+2)+'v6 M'+f(a)+' '+f(b+2)+'v6"/><text x="0" y="'+f(b+15)+'">'+o.dim+'</text></g>':'';
  return '<g transform="translate('+cx+' '+cy+') rotate('+rot+')"><path class="bo" d="'+ring(1)+'"/>'+h+line+dim+'</g>'}
function beanLen(id){const [sz,sh]=VBEAN[id]||[3,'oval'];const n=[6.5,7.5,8.5,9.5,11][sz-1]+(sh==='long'||sh==='pointed'?.5:sh==='round'||sh==='pea'?-.5:0);return '≈ '+String(n).replace('.0','')+' mm'}
const BEAN_SCR=['13 or less','14 to 15','15 to 16','17 to 18','19 and up'];
function beanArt(id,cls,dim){const [sz,sh]=VBEAN[id]||[3,'oval'],o={crease:id==='robusta'?'straight':null,dim:dim?beanLen(id):null};
  const body=sh==='mixed'?beanOne(30,38,2,'oval',-30,1,o)+beanOne(60,30,3,'long',22,0)+beanOne(90,42,2,'round',-12,1,{})
    :sh==='irregular'&&sz<3?beanOne(32,36,sz,sh,-28,1,o)+beanOne(60,28,sz,sh,26,0)+beanOne(88,42,sz,'round',-8,1,{})
    :(a=>beanOne(Math.round(60-a*.9-2),36,sz,sh,-28,1,o)+beanOne(Math.round(60+a*.9+2),36,sz,sh,24,0))([13,16,19,22.5,26.5][sz-1]);
  return '<svg class="bean-art'+(cls?' '+cls:'')+'" viewBox="'+(dim?'4 4 112 74':'0 0 120 76')+'" aria-hidden="true">'+body+'</svg>'}
// Brewing a variety, as tiles: the grind, the heat, how much to stir, the ratio, the roast it suits and the brewer.
// The variety's own note decides where it says; the rest follows its cup (bright and light, or rich and heavy).
function vxBrewTiles(v,p){const br=String(v.brew||''),bright=(p.acid||0)>.5,heavy=(p.body||0)>.4;
  const I={grind:'M9 3h6v3H9z M7 6h10l-1.4 6H8.4z M8.4 12h7.2l1.4 8H7z M12 15v2',heat:'M10 13.6V5a2 2 0 0 1 4 0v8.6a4 4 0 1 1-4 0z M12 17v-5',
    agit:'M3.5 9.5c2.2-2.6 4.3-2.6 6.5 0s4.3 2.6 6.5 0 3.5-2.4 4-2.6 M3.5 15.5c2.2-2.6 4.3-2.6 6.5 0s4.3 2.6 6.5 0 3.5-2.4 4-2.6',
    ratio:'M12 5v14 M8.5 19h7 M5 8h14 M5 8l-2.5 5.5h5z M19 8l-2.5 5.5h5z',roast:'M6.5 17.5C3.6 13 6.5 6.5 12 5.2s9.2 2.6 7.4 8.6-9.6 8.1-12.9 3.7z M8.3 15.8c3.3-1.2 5.6-4.4 6.4-8.6',
    brewer:'M4 6h16l-5.2 7.2H9.2z M10 13.2v3.6h4v-3.6 M7 20h10'};
  const dirN=v.dir==='finer'?'Finer':v.dir==='coarser'?'Coarser':'As usual';
  // Heat and ratio as words: the temperature from the variety's note (or its cup) read as high, medium or low.
  const hm=/(\d{2})(?:\s*(?:to|-|–)\s*(\d{2}))?\s*°C/.exec(br),hv=hm?(+hm[1]+(+(hm[2]||hm[1])))/2:heavy?94.5:bright?93:93.5;
  const heat=hv>=94.5?'High':hv>=92.5?'Medium':'Low';
  const agit=/minimal|gentle|light touch|low agitation|less agitation/i.test(br)?'Gentle':/more agitation|stir|swirl|firm|high agitation/i.test(br)?'Lively':heavy?'Medium':'Gentle';
  // Ratio as lower (less water to each gram: a stronger cup), medium or higher (more water: a lighter cup).
  const ratio=heavy?'Lower':bright?'Higher':'Medium',roast=/dark/i.test(br)?'Medium–dark':heavy?'Medium':bright?'Light':'Light–medium',brewer=heavy?'Flat-bottom or immersion':bright?'Cone pour‑over':'Any pour‑over';
  const t=[['grind','Grind',dirN],['heat','Heat',heat],['agit','Agitation',agit],['ratio','Ratio',ratio],['roast','Roast',roast],['brewer','Brewer',brewer]];
  return '<div class="vx-gl">'+t.map(([k,l,val])=>'<div class="vx-gt"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+I[k]+'"/></svg></i><span><small>'+l+'</small><b>'+esc(val)+'</b></span></div>').join('')+'</div>'}
// A variety's page, in parts that each say one thing: where it's from (a card of facts), its story (a few lines, the
// rest a tap away), the cup (its notes as coloured chips and a profile you can read at a glance), brewing it (the grind
// and the heat as tiles, the tip under them, and the button to brew it), its types and where it grows.
const VX_P=[['acid','Bright',-2,1.6],['sweet','Sweet',-0.5,1.2],['body','Body',-0.6,1.5],['clarity','Clean',-0.6,1]];
function vxHeat(t){const m=/(\d{2})(?:\s*(?:to|-|–)\s*(\d{2}))?\s*°C/.exec(t||'');return m?(m[2]?m[1]+'–'+m[2]:m[1])+'°C':''}
function vxHTML(v,f,grown){const dot=n=>'<i class="dot" style="background:'+(bbReady(()=>tnColor)?tnColor(n)||f.color:f.color)+'"></i>';
  const facts=[v.origin?[svgI(ICO.globe),'From',esc(v.origin),'#4F8A74']:null,v.year?[svgI(ICO.hourglass),'Since',esc(v.year.replace(/^Collected\s+/i,'')),'#8A5A3B']:null,
    v.parents?[svgI(ICO.leaf),'Parentage',esc(v.parents),f.color]:null].filter(Boolean);
  const parts=sentenceParts(String(v.story||'').replace(/\s+/g,' ').trim()),lede=[];for(const x of parts){if(lede.length&&(lede.join(' ')+' '+x).length>170)break;lede.push(x)}
  const rest=parts.slice(lede.length).join(' ');
  const p=vParams(v.id),bars=VX_P.map(([k,n,lo,hi])=>{const x=Math.max(0,Math.min(1,((p[k]||0)-lo)/(hi-lo))),lv=Math.max(1,Math.round(x*5));
    return '<span class="vx-bar"><small>'+n+'</small><span class="vx-pips" role="img" aria-label="'+n+': '+lv+' of 5">'+[1,2,3,4,5].map(i=>'<i'+(i<=lv?' class="on"':'')+'></i>').join('')+'</span></span>'}).join('');
  const heat=vxHeat(v.brew),tip=String(v.brew||'').replace(/^[^.]*\d{2}(?:\s*(?:to|-|–)\s*\d{2})?\s*°C[^.]*\.\s*/,'').trim()||v.brew;
  const dirN=v.dir==='finer'?'Finer':v.dir==='coarser'?'Coarser':'As usual';
  // The top: a card in the family's colour with where it's from, when and its parents, the flags of where it grows, and
  // (with the Seasons look) the season's scene drifting through it.
  const flags=grown.slice(0,6).map(k=>ALLO()[k].flag||'').filter(Boolean).join('');
  const hero='<div class="vx-hero" style="--c:'+f.color+'">'+vPlant(v)+
    (facts.length?'<div class="vx-hf">'+facts.map(([ic,k,val])=>'<div class="vx-hr"><small>'+k+'</small><b>'+val+'</b></div>').join('')+'</div>':'')+
    (flags?'<div class="vx-flags" aria-label="Grown in '+grown.length+' '+(grown.length===1?'country':'countries')+'"><span>'+grown.slice(0,6).filter(k=>ALLO()[k].flag).map(k=>'<i>'+ALLO()[k].flag+'</i>').join('')+'</span>'+(grown.length>6?'<small>+'+(grown.length-6)+'</small>':'')+'</div>':'')+'</div>';
  const typeFlag=n=>{const k=Object.keys(ALLO()).find(o=>n.includes(originName(o).split(' (')[0]));return k&&ALLO()[k].flag?'<span class="vx-tf" aria-hidden="true">'+ALLO()[k].flag+'</span>':'<span class="vx-tf vx-tf0" aria-hidden="true">🌍</span>'};
  return hero+
    (lede.length?'<div class="vx-story"><p>'+esc(lede.join(' '))+'</p>'+(rest?'<p class="vx-rest" hidden>'+esc(rest)+'</p><button type="button" class="vx-more" data-vxmore aria-expanded="false">Read the whole story</button>':'')+'</div>':'')+
    (VBEAN[v.id]?(()=>{const [sz,sh,tx]=VBEAN[v.id],fact=(k,val)=>'<div class="vxb-f"><small>'+k+'</small><b>'+esc(val)+'</b></div>';
      // The bean: the drawing on a soft stage in the family's colour with a measuring line, its size, shape, length and
      // screen as tiles, where it sits among the sizes, and a line about it.
      return '<h3>The bean</h3><div class="vx-card vx-bean2"><div class="vxb-stage">'+beanArt(v.id,'vxb-art',1)+'</div>'+
        '<div class="vxb-fs">'+fact('Size',BEAN_SZ[sz-1])+fact('Shape',BEAN_SH[sh])+fact('Length',beanLen(v.id))+fact('Screen',BEAN_SCR[sz-1])+'</div>'+
        '<div class="vxb-cmp" role="img" aria-label="Size '+sz+' of 5"><small>Size compared</small><div class="vxb-row">'+[1,2,3,4,5].map(k=>{const w=[12,14.5,17,19.5,23][k-1];return '<span class="vxb-c'+(k===sz?' on':'')+'"><svg viewBox="-12 -9 24 18" style="width:'+(w*1.7)+'px"><ellipse rx="'+(w/2)+'" ry="'+(w*.33)+'" transform="rotate(-25)"/><path d="M'+(-w*.38)+' 0C'+(-w*.12)+' '+(-w*.14)+' '+(w*.12)+' '+(w*.14)+' '+(w*.38)+' 0" transform="rotate(-25)"/></svg><small>'+BEAN_SZ[k-1]+'</small></span>'}).join('')+'</div></div>'+
        '<p class="vxb-d">'+esc(tx)+'</p></div>'})():'')+
    (()=>{const fam=w=>{try{const n=tnLeaf(w),f=n&&(FW.byId[n.id]||n);return f&&f.cat?f.cat.n:''}catch(e){return ''}};
      // In the cup: the notes as cards in their own colour with their family's little scene (as on the Brew page), the
      // profile as four ring gauges, and the cup in a line.
      const notes=(v.notes||[]).map(c=>{const fm=fam(c),k=(fm.split('/')[0]||'').toLowerCase();return '<span class="vx-nt" style="--nc:'+(bbReady(()=>tnColor)?tnColor(c)||f.color:f.color)+'"><i class="vx-ns" aria-hidden="true"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+(CUP_SCENE[k]||CUP_SCENE.other)+'</svg></i><b>'+esc(c.charAt(0).toUpperCase()+c.slice(1))+'</b>'+(fm?'<small>'+esc(fm.split('/')[0])+'</small>':'')+'</span>'}).join('');
      const W=['Very low','Low','Medium','High','Very high'];
      const rings=VX_P.map(([k,n,lo,hi])=>{const x=Math.max(0,Math.min(1,((p[k]||0)-lo)/(hi-lo))),lv=Math.max(1,Math.round(x*5));
        return '<div class="vxr" role="img" aria-label="'+n+': '+W[lv-1]+'"><span class="vxr-g"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="gt"/><circle cx="20" cy="20" r="16" class="ga" pathLength="100" stroke-dasharray="'+(lv*20)+' 100" transform="rotate(-90 20 20)"/></svg><b>'+lv+'</b></span><small>'+n+'</small><em>'+W[lv-1]+'</em></div>'}).join('');
      return '<h3>In the cup</h3><div class="vx-card vx-cup2">'+(notes?'<div class="vx-nc">'+notes+'</div>':'')+'<div class="vxr-row">'+rings+'</div>'+(v.cup?'<p class="vx-note">'+esc(v.cup)+'</p>':'')+'</div>'})()+
    (v.id!=='arabica'?'<h3>Brewing it</h3><div class="vx-card vx-brew">'+vxBrewTiles(v,p)+((t=>t?'<p class="vx-note">'+esc(t)+'</p>':'')(String(tip||'').replace(/,?\s*(?:at\s+)?\d{2}(?:\s*(?:to|-|–)\s*\d{2})?\s*°C/g,'').replace(/\s+([.,;])/g,'$1').trim()))+
      '</div>':'')+
    (v.subs?'<h3>Types of '+esc(v.name.split(' ')[0])+'</h3><div class="vxt">'+'<div class="vxt-tabs" role="tablist" aria-label="Types of '+esc(v.name.split(' ')[0])+'">'+v.subs.map((s,i)=>{const n=s.name.replace(/\s*\(.*\)\s*$/,'');return '<button type="button" role="tab" data-vxt="'+i+'" aria-selected="'+(i===0)+'" aria-label="'+esc(n)+'">'+typeFlag(s.name)+'<span>'+esc(n.replace(/\s+(Geisha|Gesha)$/,'').replace(/^Other origins$/,'Other'))+'</span></button>'}).join('')+'</div>'+v.subs.map((s,i)=>'<div class="vxt-pan" role="tabpanel" data-vxp="'+i+'"'+(i?' hidden':'')+'><h4>'+esc(s.name.replace(/\s*\(.*\)\s*$/,''))+'</h4><p>'+esc(s.story)+'</p>'+'<div class="vxt-cup"><span class="vxt-ci" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 9h13v4a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H17"/><path d="M9 3v3M13 3v3"/></svg></span><span><b>In the cup</b>'+esc(s.cup)+'</span></div></div>').join('')+'</div>':'')+
    (grown.length?'<h3>Where it grows</h3>'+Object.entries(grown.reduce((m,k)=>{const r=(REG[ALLO()[k].reg]||{}).name||'Elsewhere';(m[r]=m[r]||[]).push(k);return m},{})).sort((x,y)=>x[0].localeCompare(y[0])).map(([r,ks])=>'<h4 class="vx-wr">'+esc(r)+'</h4><div class="vx-gl vx-wg">'+ks.sort((x,y)=>originName(x).localeCompare(originName(y))).map(k=>'<button type="button" class="vx-gt" data-o="'+k+'"><i class="vx-wf" aria-hidden="true">'+(ALLO()[k].flag||'')+'</i><span><b>'+esc(originName(k))+'</b></span></button>').join('')+'</div>').join(''):'')}
// A sheet's pinned action bar steps aside while you scroll down to read, so it never sits over what you're reading,
// and comes back as soon as you scroll up, go back near the top or reach the end (where it rests below everything).
// Like the tab bar: it counts the distance scrolled one way (so a small wobble does nothing) and reads once a frame.
{let y=0,acc=0,raf=0;const d=$('vd');d.addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;
  const t=d.scrollTop,a=d.querySelector('.sheet-acts'),dy=t-y;y=t;if(!a)return;acc=Math.sign(dy)===Math.sign(acc)?acc+dy:dy;
  const end=t+d.clientHeight>=d.scrollHeight-40,off=a.classList.contains('sa-off');
  if(t<60||end||acc<-14){if(off)a.classList.remove('sa-off')}else if(acc>28&&!off)a.classList.add('sa-off')})},{passive:true});
  d.addEventListener('close',()=>{y=0;acc=0})}
$('vd').addEventListener('click',e=>{const d=$('vd');if(e.target===d){d.close();return}
  const vm=e.target.closest('[data-vxmore]');if(vm){const r=vm.previousElementSibling;if(r)r.hidden=false;vm.remove();return}
  const u=e.target.closest('[data-use]');if(u){S.variety=u.dataset.use;render();d.close();showTab('dial');toast('Variety set to '+vName(S.variety));return}
  const vs=e.target.closest('[data-vshare]');if(vs){d.close();openShare(varietyDoc(vs.dataset.vshare));return}
  const o=e.target.closest('[data-o]');if(o){d.close();showTab('map');selectOrigin(o.dataset.o,true)}});
$('timer').addEventListener('click',e=>{if(e.target===$('timer')){if(TM&&TM.iv)clearInterval(TM.iv);$('timer').close()}});
document.addEventListener('click',e=>{const b=e.target.closest('.vbtn[data-v]');if(b)openVariety(b.dataset.v)});

/* ================= VARIETIES TAB ================= */
let VF=[],VQ='',CMP=[];
// The filters: a family (kept as its bare key, as before), where it's grown ("g:"), the cup it leans to ("c:") and the
// grind it wants ("d:"). Picks of one kind widen the list; kinds together narrow it.
const vfKind=k=>/^[gcd]:/.test(k)?k[0]:'f';
const VCUP=[['acid','Bright'],['sweet','Sweet'],['body','Full body'],['clarity','Clean']];
const vCup=v=>{const p=vParams(v.id);let best=null;for(const [k] of VCUP)if(p[k]>0.05&&(!best||p[k]>p[best]))best=k;return best};
const vfName=k=>{const t=vfKind(k),x=k.slice(2);return t==='f'?FAM[k].name:t==='g'?originName(x):t==='c'?(VCUP.find(c=>c[0]===x)||[,x])[1]:x==='finer'?'Go finer':x==='coarser'?'Go coarser':'Baseline grind'};
const vfOk=k=>{const t=vfKind(k),x=k.slice(2);return t==='f'?!!FAM[k]:t==='g'?V.some(v=>(v.grown||[]).includes(x)):t==='c'?VCUP.some(c=>c[0]===x):['finer','coarser','baseline'].includes(x)};
const vfKeep=v=>{const by=t=>VF.filter(k=>vfKind(k)===t).map(k=>t==='f'?k:k.slice(2));
  return inSel(by('f'),v.fam)&&(!by('g').length||by('g').some(o=>(v.grown||[]).includes(o)))&&inSel(by('c'),vCup(v))&&inSel(by('d'),v.dir||'baseline')};
// A cup line as up to three short notes (see the origin cards): the lead-in dropped, split at commas and "and".
const vNotesOf=v=>v.notes&&v.notes.length?v.notes.slice(0,3).map(x=>x.charAt(0).toUpperCase()+x.slice(1)):vNotes(v.cup);
const vNotes=c=>String(c||'').replace(/^[^:]{0,40}:\s*/,'').split(/[.;]/)[0].split(/,\s*|\s+and\s+/).map(x=>x.trim()).filter(x=>x&&x.split(' ').length<=2&&!/^(much|like|very|with|often|more|less|the)\b/i.test(x)).slice(0,3).map(x=>x[0].toUpperCase()+x.slice(1));
// A variety's card shows its plant, drawn from what the variety is like: tall plants with long gaps between the nodes,
// dwarf and compact ones short and crowded with cherries; leaves in opposite pairs, long and narrow (Geisha, Java),
// large (Maragogype, Pacamara, Liberica) or small (Laurina, Mokka); new leaves at the tip bronze on the Typica side
// (and Geisha, SL28, SL34) and green on the Bourbon side; cherries in the variety's colour (red, yellow, orange, pink,
// striped, Catuai's red and yellow, Stenophylla's near black) and size, clustered where the leaves meet the stem.
const VDWARF=new Set('caturra villasarchi pacas pache catuai pacamara maracaturra mokka catimor sarchimor castillo cenicafe1 ihcafe90 lempira parainema marsellesa obata paraiso costarica95 garnica anacafe14 villalobos arara topazio sigarar ruiru laurina'.split(' '));
const VTALLF=new Set(['typica','bourbon','landrace','yemen','species']);
const VBRONZE=new Set('geisha sl28 sl34 java pacamara maragogype bluemountain kona kent pache sl14 nyasaland typica typicamejorado'.split(' '));
const VLEAF={geisha:'narrow',java:'narrow',papayo:'narrow',stenophylla:'narrow',rumesudan:'narrow',arabica:'narrow',maragogype:'big',pacamara:'big',maracaturra:'big',liberica:'big',robusta:'big',laurina:'small',eugenioides:'small',mokka:'small',kurume:'small'};
const VCHERRY={stenophylla:['#3B2236'],pinkbourbon:['#EE95B4'],sidra:['#E9799E','#D9443A'],obata:['#C83A2E'],paraiso:['#E9B93A'],arara:['#E9B93A'],topazio:['#E9B93A'],catuai:['#C83A2E','#E9B93A'],icatu:['#C83A2E','#E9B93A'],stripedbourbon:['#E0533A','#F1C14A'],liberica:['#D2552E']};
const VBIG=new Set('maragogype pacamara maracaturra liberica'.split(' ')),VSMALL=new Set('laurina eugenioides mokka stenophylla kurume tekisic'.split(' '));
function vTraits(v){const n=v.name.toLowerCase(),id=v.id;
  const dwarf=VDWARF.has(id)||(v.fam==='timor'&&!/tabi|timorhybrid/.test(id));
  const cc=VCHERRY[id]||(/yellow|amarel/.test(n)?['#E9B93A']:/orange/.test(n)?['#E88A3C']:/pink|rosa/.test(n)?['#EE95B4']:['#C83A2E']);
  return{dwarf,leaf:VLEAF[id]||'',tip:VBRONZE.has(id)||v.fam==='typica'||v.fam==='landrace'||v.fam==='yemen'?'#B8683C':'#9DBF6A',cc,
    size:VBIG.has(id)?1.35:VSMALL.has(id)?.72:1,many:id==='robusta'?2:dwarf?1.4:1,striped:id==='stripedbourbon'}}
function vPlant(v){let h=0;for(const ch of v.id)h=(h*31+ch.charCodeAt(0))>>>0;const T=vTraits(v),f=x=>x.toFixed(1);
  // A fruiting side branch across the tile, as coffee bears its cherries: from the lower corner to the upper one, with
  // a gentle bow. Tall plants space their leaf pairs far apart; dwarf ones crowd them, heavy with cherries.
  const W=140,H=100,x0=4,y0=70,x1=W-8,y1=30,bow=((h%5)-2)*4,nodes=T.dwarf?5:3;
  const P=t=>[x0+(x1-x0)*t+bow*Math.sin(t*Math.PI)*.6,y0+(y1-y0)*t-bow*Math.sin(t*Math.PI)],ang=t=>{const a=P(Math.max(0,t-.02)),b=P(Math.min(1,t+.02));return Math.atan2(b[1]-a[1],b[0]-a[0])*180/Math.PI};
  const [L0,W0]=T.leaf==='narrow'?[34,6.8]:T.leaf==='big'?[36,14]:T.leaf==='small'?[21,7]:[30,10.5];
  const leaf=(x,y,a,L,Wd,cls)=>'<g transform="translate('+f(x)+' '+f(y)+') rotate('+f(a)+')"><path class="'+cls+'" d="M0 0C'+f(L*.28)+' '+f(-Wd)+' '+f(L*.72)+' '+f(-Wd*.85)+' '+f(L)+' 0C'+f(L*.72)+' '+f(Wd*.85)+' '+f(L*.28)+' '+f(Wd)+' 0 0Z"/>'+(cls==='lf'?'<path class="vn" d="M2 0L'+f(L*.9)+' 0"/>':'')+'</g>';
  let stem='M'+f(P(0)[0])+' '+f(P(0)[1]);for(let k=1;k<=12;k++){const [x,y]=P(k/12);stem+='L'+f(x)+' '+f(y)}
  let lv='',ch='';
  for(let i=0;i<nodes;i++){const t=T.dwarf?.14+i*.17:.2+i*.28,[x,y]=P(t),a=ang(t),sc=1-(i/nodes)*.22,L=L0*sc,Wd=W0*sc,sp=T.dwarf?62:52;
    lv+=leaf(x,y,a-sp,L,Wd,'lf')+leaf(x,y,a+sp,L,Wd,i%2?'lf lb':'lf');
    const k=Math.max(2,Math.round((T.dwarf?5:3)*T.many*(1-i*.1))),r=3.6*T.size;
    for(let j=0;j<k;j++){const q=j/k*Math.PI*2+i*.7,rad=j?r*1.15:0,cx=x+Math.cos(q)*rad,cy=y+Math.sin(q)*rad*.85+1,col=T.cc[(j+i)%T.cc.length];
      ch+='<circle cx="'+f(cx)+'" cy="'+f(cy)+'" r="'+f(r)+'" fill="'+col+'" class="cy"/>'+(T.striped&&j%2?'<path d="M'+f(cx-r*.15)+' '+f(cy-r*.92)+'q'+f(r*.55)+' '+f(r*.92)+' 0 '+f(r*1.84)+'" stroke="'+T.cc[1]+'" stroke-width="'+f(r*.38)+'" fill="none"/>':'')+
        '<circle cx="'+f(cx-r*.3)+'" cy="'+f(cy-r*.34)+'" r="'+f(r*.3)+'" fill="#fff" opacity=".45"/>'}}
  const [tx,ty]=P(1),ta=ang(1);lv+=leaf(tx,ty,ta-30,L0*.45,W0*.45,'tp')+leaf(tx,ty,ta+30,L0*.45,W0*.45,'tp');
  return '<svg class="vc-plant" viewBox="0 0 '+W+' '+H+'" aria-hidden="true" style="--tip:'+T.tip+(h&1?';transform:scaleX(-1)':'')+'"><path class="st" d="'+stem+'"/>'+lv+ch+'</svg>'}
// The History and Championships timelines read like a recipe's steps: tap one and it becomes the lit step (the
// espresso card), the rest stay quiet rows on the line.
document.addEventListener('click',e=>{if(e.target.closest('button,a,[data-v],[data-o]'))return;const it=e.target.closest('#timeline>li,#ch-tl .chwin');if(!it)return;
  const box=it.closest('#timeline,#ch-tl');box.querySelectorAll('.cur').forEach(x=>x!==it&&x.classList.remove('cur'));it.classList.add('cur')});
function renderVarieties(){VF=VF.filter(vfOk);vwSet('vf',VF);
  ltSync('vlt',{on:VF.length>0,filter:selName(VF,vfName,'All varieties')});
  const q=VQ.trim().toLowerCase();
  const list=V.filter(v=>vfKeep(v)&&(!q||(v.name+' '+(v.origin||'')+' '+FAM[v.fam].name+' '+v.cup+' '+v.notes.join(' ')+' '+(v.grown||[]).map(originName).join(' ')+' '+(v.subs||[]).map(s=>s.name).join(' ')).toLowerCase().includes(q)));
  // Each family a row you swipe, its varieties as square cards (as the Coffees page's): a tile in the family's colour
  // with the coffee's leaf drawn large and faint, the flag of where it's grown on a round plate, the compare toggle; then
  // the name, where from, the cup in a line or two and the grind it wants.
  const LEAF='<svg class="vc-leaf" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-14 15 M5 19l8-8"/></svg>';
  const card=v=>{const g=(v.grown||[])[0],fl=g&&bbReady(()=>flagOf)?flagOf(g):'',c=FAM[v.fam].color;
    return '<div class="card vcard vsq" data-v="'+v.id+'" style="--c:'+c+'"><span class="vc-top">'+LEAF+
      ib('cmp','data-cmp="'+v.id+'" aria-pressed="'+CMP.includes(v.id)+'"',CMP.includes(v.id)?'Remove from the comparison':'Compare','sm addcmp')+
      vPlant(v)+(fl?'<span class="vc-badge">'+fl+'</span>':'')+'</span>'+
      '<h3><button type="button" class="vopen">'+esc(v.name)+'</button></h3>'+
      '<div class="meta">'+(v.origin?'<span title="'+esc(v.origin)+'">'+esc(v.origin.match(/^[^,(]*(\([^)]*\))?[^,]*/)[0])+'</span>':'')+(v.year?'<span>'+esc(v.year)+'</span>':'')+'</div>'+
      (vNotesOf(v).length?'<span class="np-row" tabindex="0">'+vNotesOf(v).map(n=>npill(n,npFam(n)||'var(--c)')).join('')+'</span>':'<p>'+esc(v.cup)+'</p>')+(VBEAN[v.id]?beanArt(v.id,'vc-bean'):'')+'</div>'};
  const fams=Object.keys(FAM).filter(f=>list.some(v=>v.fam===f));
  $('vgrid').innerHTML=(list.length?fams.map(f=>'<div class="vfam" style="--c:'+FAM[f].color+'"><h3 class="vfam-h"><i aria-hidden="true"></i>'+esc(FAM[f].name)+'</h3><div class="vrow">'+list.filter(v=>v.fam===f).map(card).join('')+'</div></div>').join(''):'<p class="hint">No varieties match. Try a country, a family or a flavour.</p>');
  renderCompare();
}
function renderCompare(){
  if(!CMP.length){$('vcompare').innerHTML='';return}
  const vs=CMP.map(id=>VBY[id]);const m=vs.map(v=>vParams(v.id));const sc=x=>clamp((x+2)*2.5,0.3,10);
  const rows=[['Acidity','acid'],['Body','body'],['Sweetness','sweet'],['Clarity','clarity']];
  $('vcompare').innerHTML='<div class="card" style="margin-bottom:16px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">Side by side</h3>'+ib('reset','id="vclear"','Clear the comparison','sm')+'</div>'+
   '<div class="cmpbar" style="--n:'+vs.length+';margin-top:10px"><span></span>'+vs.map(v=>'<b style="color:'+FAM[v.fam].color+'">'+esc(v.name.replace(/\s*\(.*$/,''))+'</b>').join('')+
   rows.map(([n,k])=>'<span>'+n+'</span>'+m.map((p,i)=>'<div class="t" title="'+sc(p[k]).toFixed(1)+' / 10"><b style="width:'+(sc(p[k])*10)+'%;background:'+FAM[vs[i].fam].color+'"></b><i>'+sc(p[k]).toFixed(1)+'</i></div>').join('')).join('')+
   '<span>Grind</span>'+vs.map(v=>'<span>'+dirTag(v.dir)+'</span>').join('')+'<span>Family</span>'+vs.map(v=>'<span class="hint">'+FAM[v.fam].name+'</span>').join('')+'</div></div>';
  $('vclear').onclick=()=>{CMP=[];renderVarieties()};
}
$('vsearch').oninput=e=>{VQ=e.target.value;soon(renderVarieties)};
$('vsurprise').onclick=()=>openVariety(V[Math.floor(Math.random()*V.length)].id);
$('vlt-f').onclick=()=>{const part=t=>VF.filter(k=>vfKind(k)===t),cnt=f=>nOf(V.filter(f).length,'variety','varieties'),grown=[...new Set(V.flatMap(v=>v.grown||[]))].filter(o=>originName(o)).sort((a,b)=>originName(a).localeCompare(originName(b)));
  openChoices({title:'Filter varieties',one:'variety',many:'varieties',get:t=>part(t),set:(t,v)=>{VF=[...VF.filter(k=>vfKind(k)!==t),...v]},render:renderVarieties,count:()=>V.filter(vfKeep).length,
    secs:()=>[{h:'Cup',key:'c',multi:true,chips:1,opts:VCUP.map(([k,n])=>['c:'+k,n])},
      {h:'Grind',key:'d',multi:true,chips:1,opts:[['d:finer','Go finer'],['d:baseline','Baseline'],['d:coarser','Go coarser']]},
      {h:'Family',key:'f',multi:true,opts:Object.entries(FAM).map(([k,f])=>[k,f.name,cnt(v=>v.fam===k)])},
      {h:'Grown in',key:'g',multi:true,chips:1,opts:grown.map(o=>['g:'+o,originName(o)])}]})};
$('vgrid').onclick=e=>{const c=e.target.closest('[data-cmp]');if(c){e.stopPropagation();const id=c.dataset.cmp;if(CMP.includes(id))CMP=CMP.filter(x=>x!==id);else{if(CMP.length>=3){toast('Compare up to three at a time');return}CMP.push(id)}renderVarieties();return}
  const b=e.target.closest('[data-v]');if(b)openVariety(b.dataset.v)};

/* ================= MAP ================= */
// The world view is cropped to where coffee grows (Hawaii to Papua New Guinea, Mexico to Bolivia) so the map reads larger.
const WORLD=[55,40,900,468];const MAPZI={all:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3.5 3 14.5 0 18 M12 3c-3 3.5-3 14.5 0 18',pin:'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
    rand:'M4 7h3.5l9 10H20 M4 17h3.5l2.8-3.1 M13.7 10.1L16.5 7H20 M18 5l2 2-2 2 M18 15l2 2-2 2',
    // Each continent as its silhouette, traced from this map's own coastlines and simplified to an icon.
    africa:'M6.0 4.7L6.0 5.2L5.3 5.2L5.0 6.4L4.0 6.5zM17.9 12.8L17.8 11.6L20.1 9.0L19.6 10.9zM13.9 10.1L13.2 8.9L13.9 6.3L16.6 6.3L17.0 7.4L16.1 10.0L15.8 9.0L15.5 9.6L14.0 9.5zM13.6 6.9L13.5 9.3L11.7 10.3L11.2 8.4L11.7 6.7L11.5 6.0zM11.8 20.3L12.6 20.2L12.6 19.2L13.0 19.8L15.3 18.5L15.1 19.8L15.6 19.8L15.5 20.2L14.2 21.6L12.4 22.0zM14.9 18.5L14.0 19.4L12.8 19.8L12.9 17.4L14.0 17.3zM12.6 19.2L12.6 20.2L11.8 20.3L10.8 17.1L13.9 17.2L12.9 17.4zM4.1 8.6L3.9 8.3L4.6 7.8L5.3 8.9L4.1 8.9L4.8 8.6zM5.3 8.9L5.3 8.1L6.7 8.1L6.5 5.4L9.0 7.1L8.9 8.0L7.1 8.6L6.6 9.6zM4.0 6.5L5.0 6.4L5.3 5.2L6.0 5.2L6.0 4.8L6.9 5.4L6.5 5.4L6.7 8.1L5.1 8.3L4.6 7.8L4.1 7.9zM8.7 10.6L8.2 9.5L8.6 9.0L8.9 9.4zM11.5 6.0L11.7 6.7L11.4 8.9L9.3 8.5L8.9 9.1L8.3 8.8L8.1 8.2L8.9 8.0L9.0 7.1L10.8 5.9zM8.7 10.6L9.1 8.6L11.2 8.6L11.5 9.0L10.1 11.0L9.4 11.2zM8.0 9.3L8.3 10.7L7.6 11.1L7.3 9.3zM4.8 8.9L5.9 8.9L6.1 10.2L5.4 9.6L4.9 9.9L4.4 9.3zM6.7 9.5L7.0 8.7L7.8 8.2L8.5 8.9L8.2 9.3L7.3 9.3L7.4 9.7zM14.6 10.9L13.4 11.2L12.7 11.0L11.8 11.7L11.5 10.8L11.7 10.3L13.5 9.3zM12.4 11.4L11.8 13.3L10.9 13.7L10.8 13.1L11.5 12.7L11.1 11.7L11.8 11.9zM10.7 11.7L11.4 12.0L11.5 12.7L10.7 13.4L10.1 12.7zM16.2 15.5L17.6 15.2L17.7 16.4L16.2 17.8L16.3 19.0L15.4 19.8L15.3 18.5L15.8 17.0L15.2 16.4L15.9 16.2L16.3 17.0zM11.0 14.0L11.9 14.0L12.2 14.6L13.2 14.4L13.3 15.4L13.7 15.5L13.7 15.9L13.2 15.9L13.5 17.2L10.8 17.1L11.3 15.5zM10.2 4.0L9.7 2.9L10.1 2.0L10.5 2.1L10.6 3.2zM6.0 4.8L6.0 4.4L7.7 3.4L7.8 2.5L9.9 2.1L10.2 5.1L10.8 5.9L8.8 7.1zM7.5 2.6L7.7 3.4L6.0 4.4L4.6 6.4L4.0 6.4L6.7 2.4zM16.6 6.3L13.9 6.3L13.7 3.6L15.8 3.7L15.9 4.6L15.4 4.1zM13.9 6.3L13.6 6.9L10.4 5.6L10.2 4.0L10.6 3.2L12.4 4.0L12.7 3.3L13.7 3.5zM19.6 9.2L19.4 10.1L18.1 9.4zM15.3 18.5L14.6 18.3L13.9 17.3L15.0 16.7L15.8 17.0zM15.2 16.7L14.3 17.3L13.5 17.2L13.2 15.9L13.7 15.9L13.7 15.4L15.1 16.1L14.8 14.9L15.3 14.6L16.0 15.3L15.9 16.2zM16.1 12.6L15.1 12.7L15.5 11.3L16.2 11.3zM15.8 14.9L15.0 14.1L15.4 12.6L16.1 12.6L17.4 13.6L17.6 15.3L16.3 15.6zM16.1 11.2L14.7 11.1L13.8 10.0L14.0 9.5L15.4 9.7L15.9 9.0L15.9 10.2L16.4 10.8zM15.9 16.2L15.8 14.9L16.5 16.5L16.3 17.1zM19.8 15.8L19.9 16.6L19.0 19.2L18.5 19.4L18.1 18.5L18.4 17.2zM16.1 12.6L16.4 10.8L17.1 11.3L18.0 11.2L17.9 12.8L17.4 13.6zM16.4 10.8L15.9 10.2L17.0 8.2L17.7 8.4L18.5 9.9L19.4 10.1L18.7 11.0L17.5 11.4zM6.1 9.5L7.4 9.7L7.4 10.9L6.2 11.1zM15.3 14.6L14.8 14.9L14.9 16.0L14.5 15.6L13.3 15.4L13.2 14.4L12.2 14.6L11.9 14.0L11.0 14.0L11.8 13.4L12.6 10.9L14.5 10.9L15.4 11.4L14.9 13.0zM10.1 11.0L10.8 10.5L11.5 8.7L11.9 11.9L10.4 11.8z',
    asia:'M6.5 10.5L6.4 9.9L6.7 9.8L8.9 10.6L8.2 10.8L8.3 11.3L6.8 10.3zM20.3 6.6L20.7 7.0L19.1 7.4L19.7 8.2L19.5 8.9L18.6 7.9L18.8 7.0L18.0 7.1L18.2 7.5L16.6 7.5L16.2 8.2L17.2 8.5L17.6 9.3L17.3 10.2L16.9 10.4L16.9 9.3L16.4 9.4L15.1 8.5L14.5 8.5L14.5 9.1L11.7 8.7L11.7 9.1L10.4 9.2L7.6 8.1L6.7 8.4L6.8 8.9L5.0 8.9L5.4 10.6L3.7 9.8L4.1 9.1L2.3 8.0L2.5 6.9L2.0 6.0L3.5 6.2L2.6 6.3L3.2 6.8L3.9 6.4L3.7 6.0L4.2 6.3L5.6 5.8L6.7 6.1L6.3 5.7L6.5 5.4L7.3 6.4L7.0 5.4L7.9 5.6L7.6 5.3L9.8 4.7L13.6 5.7L14.4 5.4L19.3 5.9zM10.5 9.1L11.7 9.1L11.7 8.7L14.3 9.0L15.0 9.6L13.3 10.5L12.1 10.3zM9.8 11.6L9.3 11.8L9.6 12.1L8.9 13.1L9.2 13.5L7.8 13.4L8.0 13.1L7.6 12.6L8.4 12.6L8.9 11.4zM8.1 11.2L9.4 11.3L8.9 11.5L8.4 12.6L7.8 12.7L7.4 11.5zM18.7 10.9L18.8 11.6L17.5 11.8L17.7 12.4L17.4 11.9L18.4 11.1L18.3 10.6zM14.8 14.0L14.5 14.5L15.2 15.6L14.6 16.3L14.9 15.1L13.9 13.9zM13.7 14.3L14.6 15.1L14.3 15.8L13.8 15.5L14.1 16.8L13.6 16.4L13.3 14.6zM20.1 19.4L20.2 18.3L21.6 19.6L20.6 19.2zM15.4 17.5L16.1 17.6L16.5 17.1L16.8 17.7L16.1 18.6L15.5 18.4zM20.2 18.3L20.1 19.4L18.6 18.1zM8.8 13.6L9.2 13.5L8.9 13.0L9.6 12.1L9.3 11.7L9.8 11.6L10.8 13.0L13.0 12.9L12.5 14.0L11.7 13.1L12.0 14.0L10.8 15.1L10.5 16.4L9.6 14.0L9.2 14.2zM14.8 14.0L14.3 13.7L13.6 14.0L12.7 12.6L11.8 13.0L10.1 12.3L9.1 10.9L9.9 10.4L10.0 9.5L10.5 9.2L12.1 10.3L13.3 10.5L15.0 9.6L14.3 9.3L14.5 8.5L16.9 9.3L16.8 10.3L15.3 10.9L16.1 11.2L15.8 11.6L16.5 12.6L16.4 13.4L15.2 14.3zM13.7 14.3L13.3 14.6L13.6 16.1L13.4 14.9L12.9 15.0L12.4 14.1L13.0 12.8z',
    americas:'M10.1 5.8L9.7 5.5L9.7 4.2L9.2 4.2L10.3 2.9L14.7 3.2L15.2 2.6L15.6 3.2L16.2 2.9L14.3 4.1L14.3 4.6L15.3 4.9L15.3 5.5L16.2 3.9L16.6 3.9L17.1 4.5L17.5 4.2L18.2 5.2L16.1 6.2L16.9 5.8L17.2 6.4L16.6 6.6L16.8 6.4L16.4 6.1L14.5 6.9L14.7 6.4L14.1 5.9zM10.1 5.8L14.1 5.9L14.7 6.4L14.5 6.9L16.4 6.1L16.5 6.5L15.0 7.5L15.1 7.9L14.2 8.5L14.2 9.5L13.5 8.7L12.4 8.8L11.9 9.4L11.0 8.5L9.4 8.0L9.2 7.2zM10.3 2.9L9.2 4.2L9.7 4.2L9.7 5.0L9.2 4.3L7.8 4.3L8.2 4.0L5.8 5.0L7.2 4.4L6.5 4.1L7.6 3.5L7.0 3.4L7.7 3.4L7.7 3.0zM17.2 18.1L17.5 19.2L16.6 19.8L16.7 21.5L16.3 21.5L15.8 20.0L15.7 17.2L16.4 16.8L17.0 17.6L17.6 17.4zM15.4 16.1L15.8 17.0L15.6 18.3L15.9 21.1L16.7 21.5L16.5 21.7L15.5 20.7zM17.0 16.6L17.5 17.2L17.4 17.7L16.4 16.9L16.5 16.5zM16.6 12.1L15.8 13.3L15.6 12.5L14.8 12.0L15.3 11.5zM15.2 14.1L14.7 14.6L15.5 15.4L15.3 16.3L14.5 15.7L13.7 14.1L14.5 13.4zM9.7 8.4L11.6 8.8L12.0 10.5L13.2 10.1L13.0 10.6L12.4 11.2L11.0 10.6L10.2 8.6L10.3 9.8L9.7 9.1zM15.1 11.6L14.8 12.0L15.6 12.5L15.6 13.2L15.2 13.2L15.2 14.1L14.0 13.2L14.3 12.1zM15.6 13.2L16.5 12.6L16.7 13.2L17.7 12.8L17.9 13.2L17.5 13.7L18.2 13.5L19.9 14.2L19.2 16.8L18.3 17.4L17.8 18.7L17.2 18.1L17.6 17.5L16.9 15.9L15.9 14.9L15.2 15.1L14.7 14.6L15.2 14.1L15.2 13.2zM15.4 16.1L15.3 15.1L15.9 14.9L17.0 16.5L15.7 17.0z'};
// Which continent outline each coffee region wears.
const REG_CONT={africa:'africa',arabia:'asia',asia:'asia',central:'americas',south:'americas'};
const contIcon=reg=>MAPZI[REG_CONT[reg]]?'<svg class="cont-i" viewBox="0 0 24 24" aria-hidden="true"><path d="'+MAPZI[REG_CONT[reg]]+'"/></svg>':'';
// A variety grown in a place, as a small tile in its family's colour: a leaf on a disc, the name, the family.
const varTile=(id,btn)=>{const v=typeof VBY!=='undefined'&&VBY[id];if(!v)return'';const f=FAM[v.fam]||{},t=btn?'button':'span';
  return '<'+t+(btn?' type="button"':'')+' class="vt2'+(btn?' vbtn':'')+'"'+(btn?' data-v="'+id+'"':'')+' style="--vc:'+(f.color||'#8A6A4F')+'"><i aria-hidden="true">'+SXI.leaf+'</i><span><b>'+esc(v.name)+'</b>'+(f.name?'<small>'+esc(f.name)+'</small>':'')+'</span></'+t+'>'};
// Did you know, laid out like the In season card: the bulb on a disc beside the title, the fact underneath.
const tipCard=f=>f?'<div class="tip2"><div class="tip2-h"><span class="tip2-i" aria-hidden="true">'+SXI.bulb+'</span><b>Did you know?</b></div><p>'+esc(f)+'</p></div>':'';
// A taste note as the tile the variety pages use: its flavour family's colour, a small scene for that family, the
// note and the family under it.
// Long compound notes get a soft hyphen where they join (black-currant, grape-fruit), so a narrow tile breaks them
// there and never mid-letter; notes still longer than a tile fits are set a size smaller.
const NOTE_SPLIT=/(currant|berry|berries|fruit|scotch|suckle|flower|blossom|mallow|apple|sugar|wood|nut|cream|bread|grass|melon)$/i;
const noteShy=w=>String(w).split(' ').map(x=>{const m=x.length>8&&x.match(NOTE_SPLIT);return m&&m.index>2?x.slice(0,m.index)+'\u00AD'+x.slice(m.index):x}).join(' ');
const oiNote=c=>{let fm='';try{const n=tnLeaf(c),f=n&&(FW.byId[n.id]||n);fm=f&&f.cat?f.cat.n:''}catch(e){}const k=(fm.split('/')[0]||'').toLowerCase();
  return '<span class="vx-nt'+(String(c).split(' ').some(x=>x.length>11)?' lw':'')+'" style="--nc:'+(bbReady(()=>tnColor)?tnColor(c)||'#A0785A':'#A0785A')+'"><i class="vx-ns" aria-hidden="true"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+(CUP_SCENE[k]||CUP_SCENE.other)+'</svg></i><b>'+esc(noteShy(c.charAt(0).toUpperCase()+c.slice(1)))+'</b>'+(fm&&fm.split('/')[0].toLowerCase()!==String(c).toLowerCase()?'<small>'+esc(fm.split('/')[0])+'</small>':'')+'</span>'};let SEL=null,VIEW=WORLD.slice(),HL=null;
const BIG=['brazil','china','india','indonesia','drc','mexico','peru','colombia','ethiopia','bolivia','tanzania','kenya','vietnam','myanmar','thailand','png','yemen','uganda','malawi','venezuela','zambia','zimbabwe','cameroon','ivorycoast','madagascar','southsudan','saudi','philippines','laos','nepal','cuba'];
function buildMap(){const svg=$('worldmap');
  // The map's shapes (about 360 KB) arrive on first use, not with the page; the bar, legend and list don't wait for them.
  const draw=()=>{
  let h='<rect x="-500" y="'+MAP.tropics[0]+'" width="2000" height="'+(MAP.tropics[1]-MAP.tropics[0])+'" fill="var(--belt)"/>'+
   '<line x1="-500" x2="1500" y1="'+MAP.tropics[0]+'" y2="'+MAP.tropics[0]+'" stroke="var(--honey)" stroke-dasharray="4 5" stroke-width=".8" opacity=".6"/>'+
   '<line x1="-500" x2="1500" y1="'+MAP.tropics[1]+'" y2="'+MAP.tropics[1]+'" stroke="var(--honey)" stroke-dasharray="4 5" stroke-width=".8" opacity=".6"/>'+
   '<text x="14" y="'+(MAP.tropics[0]-6)+'" font-size="11" fill="var(--honey)">Tropic of Cancer</text>'+
   '<text x="14" y="'+(MAP.tropics[1]+14)+'" font-size="11" fill="var(--honey)">Tropic of Capricorn</text>'+
   '<path d="'+MAP.bg+'" fill="var(--land)" stroke="var(--ocean)" stroke-width=".4"/>';
  for(const k in MAP.c){const o=O[k];if(!o)continue;h+='<path class="o" data-k="'+k+'" data-r="'+o.reg+'" d="'+MAP.c[k]+'" fill="'+REG[o.reg].color+'"><title>'+esc(o.name)+'</title></path>'}
  const dots=Object.keys(O).map(k=>[k,MAP.cent[k]]).concat([['kona',MAP.pts.kona],['reunion',MAP.pts.reunion]]);
  for(const [k,p] of dots){if(!p)continue;const o=ALLO()[k];const small=!BIG.includes(k);
    h+='<g class="dot" data-k="'+k+'" data-r="'+o.reg+'"><title>'+esc(o.name)+'</title><circle cx="'+p[0]+'" cy="'+p[1]+'" r="11" fill="transparent"/>'+
      '<circle class="v" cx="'+p[0]+'" cy="'+p[1]+'" r="'+(small||PTS[k]?4:2.6)+'" fill="'+(PTS[k]||small?REG[o.reg].color:'var(--paper)')+'" stroke="var(--paper)" stroke-width="1.2"/></g>'}
  svg.innerHTML=h;
  svg.querySelectorAll('.o').forEach(p=>p.classList.toggle('hl',!!HL&&p.dataset.r===HL));
  if(SEL)svg.querySelectorAll('.o,.dot').forEach(p=>p.classList.toggle('sel',p.dataset.k===SEL));if(SEASON)renderSeason()};
  if(MAP)draw();else loadMap().then(draw,()=>{svg.innerHTML='<text x="500" y="260" text-anchor="middle" font-size="16" fill="var(--muted)">The map needs a connection the first time.</text>'});
  svg.onclick=e=>{const t=e.target.closest('[data-k]');if(t)selectOrigin(t.dataset.k,false)};
  svg.onmousemove=e=>{const t=e.target.closest('[data-k]');const n=$('mapname');if(t){n.textContent=(ALLO()[t.dataset.k].flag||'')+' '+ALLO()[t.dataset.k].name;n.classList.add('show')}else n.classList.remove('show')};
  svg.onmouseleave=()=>$('mapname').classList.remove('show');
  const views=[['all','World'],['africa','Africa'],['asia','Asia'],['americas','Americas']];
  // The views as the app's tab strip: a frosted bar of cream pills, the open one espresso with its icon on a honey disc;
  // Surprise me a round icon button at the end.
  const ZI=MAPZI;
  $('mapzoom').className='mapbar seg scrollrow ntab xtabs mapz';$('mapzoom').setAttribute('role','group');$('mapzoom').setAttribute('aria-label','Map view');
  $('mapzoom').innerHTML=views.map(([k,l])=>'<button type="button" data-z="'+k+'" aria-pressed="'+(k==='all')+'" aria-label="'+l+'">'+(k==='all'?SXI.globe:'<svg viewBox="0 0 24 24" aria-hidden="true" class="zf"><path d="'+(ZI[k]||ZI.pin)+'"/></svg>')+'<span>'+l+'</span></button>').join('')+
    '<button type="button" data-z="rand" aria-label="Surprise me"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ZI.rand+'"/></svg><span>Surprise me</span></button>';
  $('mapzoom').onclick=e=>{const b=e.target.closest('[data-z]');if(!b)return;if(b.dataset.z==='rand'){const ks=Object.keys(ALLO());let k;do{k=ks[Math.floor(Math.random()*ks.length)]}while(k===SEL);selectOrigin(k,true)}else zoomTo(b.dataset.z)};
  $('legend').innerHTML=Object.entries(REG).map(([k,r])=>'<button type="button" data-hl="'+k+'" aria-pressed="false"><i style="background:'+r.color+'"></i>'+r.name+'</button>').join('');
  $('legend').onclick=e=>{const b=e.target.closest('[data-hl]');if(!b)return;HL=HL===b.dataset.hl?null:b.dataset.hl;if(SEASON){SEASON=null;renderSeason()}svg.querySelectorAll('.dot').forEach(p=>p.classList.remove('off'));
    svg.classList.toggle('dim',!!HL);svg.querySelectorAll('.o').forEach(p=>p.classList.toggle('hl',p.dataset.r===HL));
    $('legend').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.hl===HL))};
  $('olist').innerHTML=Object.entries(REG).map(([rk,r])=>{const ks=Object.keys(ALLO()).filter(k=>ALLO()[k].reg===rk).sort((a,b)=>ALLO()[a].name.localeCompare(ALLO()[b].name));
    // Each region a row you swipe, its origins as square cards: a tile in the region's colour with mountains drawn faint
    // and the flag on a round plate, the altitude as a small pill; then the name and its cup in two lines.
    // Only the height in metres goes on the tile, and only the cup's first clause under the name, so nothing is ever cut.
    const ocAlt=a=>{const m=String(a||'').match(/[\d,]+(?:\s*(?:to|–|-)\s*[\d,]+)?\s*m\b/);return m?esc(m[0].replace(/\s*(?:to|-)\s*/,'–')):''};
    // The cup as up to three short notes: what follows a lead-in ("Expect the Arabian profile:"), split at commas and
    // "and", each a word or two, capitalised; comparisons ("much like Yemen") and long phrases left out.
    const ocNotes=c=>String(c||'').replace(/^[^:]{0,40}:\s*/,'').split(/[.;]/)[0].split(/,\s*|\s+and\s+/).map(x=>x.trim()).filter(x=>x&&x.split(' ').length<=2&&!/^(much|like|very|with|often|more|less|the)\b/i.test(x)).slice(0,3).map(x=>x[0].toUpperCase()+x.slice(1));
    const ocCup=c=>String(c||'').replace(/^[^:]{0,14}:\s*/,'').split(/[.;]/)[0].trim();
    const MTN='<svg class="oc-m" viewBox="0 0 48 24" aria-hidden="true"><path d="M2 22l12-14 7 8 9-12 16 18z"/></svg>';
    return'<div class="ofam" style="--c:'+r.color+'"><h3><i style="background:'+r.color+'"></i>'+r.name+'</h3><div class="orow">'+ks.map(k=>{const o=ALLO()[k];return '<button type="button" class="chip ocard" data-o="'+k+'"><span class="oc-top">'+MTN+'<span class="oc-pl">'+(o.flag||'')+'</span>'+'</span><b>'+esc(o.name)+'</b>'+(ocAlt(o.alt)?'<span class="oc-alt2"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19l6-9 4 5 3-4 5 8z"/></svg>'+ocAlt(o.alt)+'</span>':'')+(ocNotes(o.cup).length?'<span class="np-row" tabindex="0">'+ocNotes(o.cup).map(n=>npill(n,npFam(n)||'var(--c)')).join('')+'</span>':'')+'</button>'}).join('')+'</div></div>'}).join('');
  // A country picked from the list or the season card: its card (flag, story, what's in the cup) comes into view, not the
  // map at the top.
  const toInfo=()=>requestAnimationFrame(()=>$('info').scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'}));
  $('olist').onclick=e=>{const b=e.target.closest('[data-o]');if(b){selectOrigin(b.dataset.o,true);toInfo()}};
  renderSeason();$('mapseason').onclick=e=>{const b=e.target.closest('[data-ss]');if(b){SEASON=SEASON===b.dataset.ss?null:b.dataset.ss;renderSeason();return}const o=e.target.closest('[data-o]');if(o){selectOrigin(o.dataset.o,true);toInfo()}};
  emptyInfo();
}
/* In season: which origins are being picked this month, and which have a new crop reaching roasters now (green coffee
   is rested, milled and shipped for a few months, so new-crop bags arrive about 2 to 7 months after the harvest ends).
   Read from each origin's harvest line ("Oct to Jan", "Main Oct to Dec, fly crop Apr to Jun", "Year-round …");
   a line without months ("Varies by region") isn't placed. */
const MON3=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function harvestRanges(t){t=String(t||'').toLowerCase();if(/year-round|all year/.test(t))return 'all';const out=[];let m;const re=/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+to\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/g;
  while(m=re.exec(t))out.push([MON3.indexOf(m[1]),MON3.indexOf(m[2])]);return out.length?out:null}
const inRange=(mo,[a,b])=>a<=b?mo>=a&&mo<=b:mo>=a||mo<=b;
function seasonOf(k,mo){const r=harvestRanges((ALLO()[k]||{}).harvest);if(!r)return null;if(r==='all')return{now:true,arriving:false};
  return{now:r.some(x=>inRange(mo,x)),arriving:r.some(([,e])=>{const since=(mo-e+12)%12;return since>=2&&since<=7})&&!r.some(x=>inRange(mo,x))}}
let SEASON=null;
const MONS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function harvestShort(k){const r=harvestRanges((ALLO()[k]||{}).harvest);return r==='all'?'All year':r?r.map(([a,b])=>MONS[a]+'\u2013'+MONS[b]).join(' · '):''}
function seasonList(kind,mo){return Object.keys(ALLO()).filter(k=>{const s=seasonOf(k,mo);return s&&s[kind]}).sort((a,b)=>ALLO()[a].name.localeCompare(ALLO()[b].name))}
function renderSeason(){const box=$('mapseason');if(!box)return;const mo=new Date().getMonth(),month=new Date().toLocaleDateString(undefined,{month:'long'});
  const now=seasonList('now',mo),arr=seasonList('arriving',mo),list=SEASON==='now'?now:SEASON==='arriving'?arr:[];
  box.innerHTML='<div class="ms-head"><span class="ms-ic" aria-hidden="true">'+SXI.sprout+'</span><span><b>In season · '+esc(month)+'</b>'+(SEASON?'<small>'+(SEASON==='now'?'Being picked this month.':'Picked a few months ago: new-crop bags are reaching roasters now.')+'</small>':'')+'</span></div>'+
    '<div class="seg filters ms-seg" role="group" aria-label="Harvest season"><button type="button" data-ss="now" aria-pressed="'+(SEASON==='now')+'">'+SXI.cherry+'<span>Harvest now</span></button><button type="button" data-ss="arriving" aria-pressed="'+(SEASON==='arriving')+'">'+SXI.ship+'<span>New crop</span></button></div>'+
    (SEASON?'<div class="ms-chips">'+list.map(k=>'<button type="button" class="ms-o" data-o="'+k+'"><span class="ms-fl" aria-hidden="true">'+ALLO()[k].flag+'</span><span class="ms-t"><b>'+esc(ALLO()[k].name)+'</b><small>'+harvestShort(k)+'</small></span></button>').join('')+'</div>':'');
  const svg=$('worldmap');if(SEASON){HL=null;$('legend').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed','false'));const set=new Set(list);svg.classList.add('dim');svg.querySelectorAll('.o').forEach(p=>p.classList.toggle('hl',set.has(p.dataset.k)));svg.querySelectorAll('.dot').forEach(p=>p.classList.toggle('off',!set.has(p.dataset.k)))}
  else if(!HL){svg.classList.remove('dim');svg.querySelectorAll('.o').forEach(p=>p.classList.remove('hl'));svg.querySelectorAll('.dot').forEach(p=>p.classList.remove('off'))}}
function regionOf(k){const r=ALLO()[k].reg;return r==='central'||r==='south'?'americas':r==='arabia'?'africa':r}
function zoomTo(z){
  let box=WORLD.slice();
  if(z!=='all'&&!MAP){loadMap().then(()=>zoomTo(z),()=>{});return}
  if(z!=='all'){const keys=Object.keys(MAP.bbox).filter(k=>O[k]&&regionOf(k)===z);
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(const k of keys){const b=MAP.bbox[k];x0=Math.min(x0,b[0][0]);y0=Math.min(y0,b[0][1]);x1=Math.max(x1,b[1][0]);y1=Math.max(y1,b[1][1])}
    if(z==='africa'){x1=Math.max(x1,MAP.pts.reunion[0]+10);y1=Math.max(y1,MAP.pts.reunion[1]+10)}
    const pad=24;x0-=pad;y0-=pad;x1+=pad;y1+=pad;let w=x1-x0,h=y1-y0;const ar=1000/520;
    if(w/h<ar){const nw=h*ar;x0-=(nw-w)/2;w=nw}else{const nh=w/ar;y0-=(nh-h)/2;h=nh}box=[x0,y0,w,h]}
  $('mapzoom').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.z===z));
  const from=VIEW.slice(),t0=performance.now(),dur=RM()?0:450;
  const step=now=>{const t=dur?Math.min(1,(now-t0)/dur):1,e=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
    VIEW=from.map((v,i)=>v+(box[i]-v)*e);$('worldmap').setAttribute('viewBox',VIEW.map(v=>v.toFixed(1)).join(' '));if(t<1)requestAnimationFrame(step)};
  requestAnimationFrame(step);
}
function emptyInfo(){
  // Before an origin is picked: where coffee began, as three origins to open (the map itself is the way to pick).
  $('info').innerHTML='<div class="mi-empty"><span class="mi-k">Start here</span><h3>Where coffee began</h3><div class="chips"><button class="chip" data-o="ethiopia">🇪🇹 Ethiopia</button><button class="chip" data-o="yemen">🇾🇪 Yemen</button><button class="chip" data-o="southsudan">🇸🇸 South Sudan</button></div></div>';
}
$('info').onclick=e=>{const s=e.target.closest('[data-oshare]');if(s){openShare(originDoc(s.dataset.oshare));return}const b=e.target.closest('[data-o]');if(b)selectOrigin(b.dataset.o,true)};
// A timeline's moments rise in as you scroll to them, once each (those already on screen show at once). Watched with
// one IntersectionObserver per list, so scrolling stays smooth.
function tlReveal(ol){if(!ol||RM()||!('IntersectionObserver' in window))return;if(ol._io)ol._io.disconnect();
  const io=ol._io=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('tl-in');io.unobserve(e.target)}},{rootMargin:'0px 0px -8% 0px'});
  [...ol.children].forEach(li=>{const r=li.getBoundingClientRect();if(r.top<innerHeight&&r.bottom>0&&r.height)return;li.classList.add('tl-pre');io.observe(li)})}
function selectOrigin(k,zoom){
  const o=ALLO()[k];if(!o)return;SEL=k;updShare();
  document.querySelectorAll('#worldmap .o,#worldmap .dot').forEach(p=>p.classList.toggle('sel',p.dataset.k===k));
  if(zoom)zoomTo(k==='kona'?'all':regionOf(k));
  const r=REG[o.reg];
  // The top is a band in the region's colour with mountains drawn across it and the flag on a round plate, like the cards below.
  $('info').style.setProperty('--c',r.color);
  $('info').style.setProperty('--c',(REG[o.reg]||{}).color||'var(--accent)');
  $('info').innerHTML='<div class="info-top oi-band"><svg class="oc-m" viewBox="0 0 120 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30l18-16 10 8 22-20 18 16 12-8 20 20z"/></svg><div class="flag oc-pl" aria-hidden="true">'+o.flag+'</div>'+icoBtn('share','data-oshare="'+k+'"','Share this origin')+'</div><h2>'+esc(o.name)+'</h2><span class="pill oi-reg">'+(contIcon(o.reg)||'<i style="background:'+r.color+'"></i>')+r.name+'</span>'+(vNotes(o.cup).length?'<div class="vx-nc oi-nc">'+vNotes(o.cup).map(oiNote).join('')+'</div>':'')+
   '<h3>Regions</h3><div class="chips">'+o.subs.map(s=>'<span class="chip">'+esc(s)+'</span>').join('')+'</div>'+
   // Altitude, harvest and processing in the same grid as a variety's Brewing it: an icon on a disc, the label, the value.
   '<div class="oi-gl">'+[['Altitude',o.alt],['Harvest',o.harvest],['Processing',o.process]].map(([k,v])=>{const t=tileKey(k);return '<div class="oi-gt"><i aria-hidden="true">'+tileSV(t)+'</i><span><small>'+k+'</small><b>'+esc(v)+'</b></span></div>'}).join('')+'</div>'+
   '<h3>In the cup</h3><p class="oi-cup">'+esc(o.cup)+'</p><h3>Story</h3><p>'+esc(o.hist)+'</p>'+
   '<h3>Varieties grown here</h3><div class="vt2-g">'+o.vars.map(id=>varTile(id,true)).join('')+'</div>'+
   tipCard(o.fact);
  const info=$('info');replay(info,'flash');
  if(MQ('(max-width:959px)')&&!zoom)info.scrollIntoView({behavior:RM()?'auto':'smooth',block:'nearest'});
}

/* ================= HISTORY ================= */
const SHORT={yemenia:'Yemeni landraces',liberica:'Liberica',ruiru:'Ruiru 11 / Batian',kent:'Kent',castillo:'Castillo',catuai:'Catuai',laurina:'Laurina',jackson:'Jackson / Mibirizi',centroamericano:'Centroamericano H1',eugenioides:'C. eugenioides',stenophylla:'C. stenophylla',arabica:'Coffea arabica',robusta:'C. canephora (Robusta)',landrace:'Ethiopian landraces',jarc:'JARC 74110 / 74112',geisha:'Geisha',bourbon:'Red Bourbon',kona:'Kona Typica'};
// Columns of the tree, left to right: one generation of coffee each.
const TCOLS=[[20,'Wild species'],[210,'The arabica'],[395,'Where it began'],[590,'Heirlooms and lines'],[790,'Selections'],[990,'Crosses'],[1170,'Modern hybrids']];
const TTOP=56;
function drawTree(){
  const svg=$('tree'),lum=h=>{const v=parseInt(h.slice(1),16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255};
  // The data's grid, opened up so the bigger nodes have room: each generation is a column, each variety a filled pill
  // in its family's colour with a bean on a disc, Coffea arabica the espresso trunk they all grow from.
  const XS=1.22,YS=1.2,TOP=74,LEFT=18;
  const pos={};for(const [id,x,y] of TREE.nodes){const lab=SHORT[id]||VBY[id].name,big=id==='arabica',h=big?44:30;
    pos[id]={x:Math.round(x*XS)+LEFT,y:Math.round(y*YS)+TOP-h/2+12,h,w:Math.ceil(textW(lab,big?'800 16px':'700 13px'))+(big?66:48),lab,big,c:FAM[VBY[id].fam].color}}
  const kids={},pars={};for(const [a,b] of TREE.edges){kids[a]=1;pars[b]=1}
  let W=0,H=0,e='',n='',t='',j='';
  for(const id in pos){const p=pos[id];W=Math.max(W,p.x+p.w);H=Math.max(H,p.y+p.h)}
  // A variety with a note (what its DNA says) gets a numbered honey marker; the notes are written out under the tree.
  const noted=Object.keys(TREE.notes||{}).filter(id=>pos[id]).sort((a,b)=>pos[a].x-pos[b].x||pos[a].y-pos[b].y);
  noted.forEach((id,k)=>{const p=pos[id],cx=p.x+p.w+(kids[id]?24:16),cy=p.y+p.h/2;W=Math.max(W,cx+14);
    t+='<g class="tmark" data-id="'+id+'"><circle class="tm-hit" cx="'+cx+'" cy="'+cy+'" r="18"/><circle cx="'+cx+'" cy="'+cy+'" r="10.5"/><text x="'+cx+'" y="'+(cy+4)+'">'+(k+1)+'</text></g>'});
  {const ul=$('treenotes');if(ul){ul.innerHTML=noted.map((id,k)=>'<li data-id="'+id+'"><span class="tn-k">'+(k+1)+'</span><span><b>'+esc(pos[id].lab)+'</b>'+esc(TREE.notes[id])+'</span></li>').join('');ul.hidden=!noted.length}}
  W=Math.ceil(W+26);H=Math.ceil(H+30);
  // Generation headings as espresso pills along the top, with a faint dotted guide down each column.
  let bands='';TCOLS.forEach(([x,lab],k)=>{const gx=Math.round(x*XS)+LEFT,tw=Math.ceil(textW(lab,'700 12.5px'))+44;
    if(k)bands+='<line class="tguide" x1="'+(gx-16)+'" y1="58" x2="'+(gx-16)+'" y2="'+(H-14)+'"/>';
    bands+='<g class="th"><rect x="'+gx+'" y="16" width="'+tw+'" height="30" rx="15"/><circle cx="'+(gx+15)+'" cy="31" r="10"/><text class="thn" x="'+(gx+15)+'" y="35">'+(k+1)+'</text><text x="'+(gx+31)+'" y="35.5">'+esc(lab)+'</text></g>'});
  // A parent's branches to the next generation leave it together: a short stem, then a bracket that splits to each
  // child with rounded corners, so a big family reads as one clean fork instead of a fan of crossing curves. A branch
  // that jumps generations (a cross with an older parent) is a soft curve, quieter until you tap.
  const cols=[...new Set(TREE.nodes.map(n=>n[1]))].sort((a,b)=>a-b),ci=id=>cols.indexOf(TREE.nodes.find(n=>n[0]===id)[1]);
  // The bracket stands just before the children's column (past the widest name in the parents' column), each parent
  // feeding that column on its own line, a few pixels apart.
  const fork={},lane={},colL={};TREE.edges.forEach(([a,b])=>{if(ci(b)-ci(a)===1){fork[a]=(fork[a]||0)+1;const k=ci(b);colL[k]=colL[k]||[];if(!colL[k].includes(a))colL[k].push(a)}});
  for(const k in colL){colL[k].sort((a,b)=>pos[a].y-pos[b].y);const x0=Math.min(...TREE.nodes.filter(n=>ci(n[0])==k).map(n=>pos[n[0]].x)),n=colL[k].length;colL[k].forEach((a,i)=>lane[a]=x0-18-(n-1-i)*7)}
  TREE.edges.forEach(([a,b],k)=>{const p=pos[a],c=pos[b],x1=p.x+p.w,y1=p.y+p.h/2,x2=c.x,y2=c.y+c.h/2,near=ci(b)-ci(a)===1;let d;
    if(near){const bx=lane[a],dy=y2-y1,r=Math.min(10,Math.abs(dy)/2),sg=Math.sign(dy);
      d=Math.abs(dy)<1?'M'+x1+' '+y1+'H'+x2:'M'+x1+' '+y1+'H'+(bx-r)+'Q'+bx+' '+y1+' '+bx+' '+(y1+sg*r)+'V'+(y2-sg*r)+'Q'+bx+' '+y2+' '+(bx+r)+' '+y2+'H'+x2}
    else{const m=Math.min(90,(x2-x1)*0.5);d='M'+x1+' '+y1+'C'+(x1+m)+' '+y1+' '+(x2-m)+' '+y2+' '+x2+' '+y2}
    e+='<path class="e'+(near?'':' far')+'" pathLength="1" style="--i:'+k+';--c:'+c.c+'" data-a="'+a+'" data-b="'+b+'" d="'+d+'"/>'});
  for(const id in fork)if(fork[id]>1){const p=pos[id];j+='<circle class="tj fk" style="--c:'+p.c+'" cx="'+lane[id]+'" cy="'+(p.y+p.h/2)+'" r="3.4"/>'}
  for(const id in pos){const p=pos[id],cy=p.y+p.h/2,r=p.big?16:11,dx=p.x+(p.big?7:5)+r;
    // Joints where a branch leaves a variety and where one arrives.
    if(kids[id])j+='<circle class="tj" style="--c:'+p.c+'" cx="'+(p.x+p.w)+'" cy="'+cy+'" r="4.2"/>';
    if(pars[id])j+='<circle class="tj" style="--c:'+p.c+'" cx="'+p.x+'" cy="'+cy+'" r="4.2"/>';
    n+='<g class="n'+(p.big?' big':'')+(lum(p.c)>.5?' lt':'')+'" data-id="'+id+'" tabindex="0" role="button" aria-label="'+esc(p.lab)+'" style="--c:'+p.c+'"><rect x="'+p.x+'" y="'+p.y+'" width="'+p.w+'" height="'+p.h+'" rx="'+p.h/2+'"/>'+
      '<circle class="disc" cx="'+dx+'" cy="'+cy+'" r="'+r+'"/>'+
      '<g transform="translate('+dx+' '+cy+') rotate(-35)"><ellipse class="bean" rx="'+(p.big?8.6:5.8)+'" ry="'+(p.big?6.2:4.2)+'"/><path class="crease" d="M'+(p.big?-6.6:-4.5)+' .7Q0 -1.8 '+(p.big?6.6:4.5)+' .7"/></g>'+
      '<text x="'+(dx+r+(p.big?10:8))+'" y="'+(cy+(p.big?5.6:4.6))+'">'+esc(p.lab)+'</text></g>'}
  svg.setAttribute('viewBox','0 0 '+W+' '+H);svg.style.setProperty('--tw',W+'px');
  // Tree rings round the trunk every arabica grows from.
  const A=pos.arabica;let rings='';if(A)[10,20].forEach((g,k)=>{rings+='<rect class="tring r'+k+'" x="'+(A.x-g)+'" y="'+(A.y-g)+'" width="'+(A.w+2*g)+'" height="'+(A.h+2*g)+'" rx="'+(A.h/2+g)+'"/>'});
  svg.innerHTML=bands+rings+'<g class="edges">'+e+'</g>'+n+j+t;
}
function buildTree(){
  const svg=$('tree');drawTree();
  // Pill widths are measured from the real font, so redraw once web fonts arrive.
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(drawTree,()=>{});
  const parents={};for(const [a,b] of TREE.edges)(parents[b]=parents[b]||[]).push(a);
  const focus=id=>{const anc=new Set([id]),st=[id];while(st.length){const n=st.pop();for(const p of parents[n]||[])if(!anc.has(p)){anc.add(p);st.push(p)}}
    svg.classList.add('focus');svg.querySelectorAll('.n').forEach(n=>{n.classList.toggle('on',anc.has(n.dataset.id));n.classList.toggle('cur',n.dataset.id===id)});svg.querySelectorAll('path.e').forEach(e=>e.classList.toggle('on',anc.has(e.dataset.a)&&anc.has(e.dataset.b)))};
  svg.onmouseover=e=>{if(famOn)return;const n=e.target.closest('.n');if(n)focus(n.dataset.id)};
  svg.onmouseleave=()=>{if(famOn)famFocus(famOn);else svg.classList.remove('focus')};
  // A note's marker takes you to its note in the key under the tree, which flashes so you can find it.
  svg.onclick=e=>{const m=e.target.closest('.tmark');if(m){const li=$('treenotes').querySelector('[data-id="'+m.dataset.id+'"]');if(li){li.scrollIntoView({block:'center',behavior:'smooth'});li.classList.remove('flash');void li.offsetWidth;li.classList.add('flash')}return}
    famOn=null;lit();const n=e.target.closest('.n');if(!n){svg.classList.remove('focus');return}focus(n.dataset.id);openVariety(n.dataset.id)};
  svg.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){const n=e.target.closest('.n');if(n){e.preventDefault();focus(n.dataset.id);openVariety(n.dataset.id)}}};
  // The key: each family a chip in its colour with the tree's bean on a disc. Tap one and the tree lights up just
  // that family (and the branches inside it); tap it again, or a variety, to let go.
  const BEAN=SXI.bean,lumH=h=>{const v=parseInt(h.slice(1),16);return(.299*(v>>16)+.587*(v>>8&255)+.114*(v&255))/255};
  $('treelegend').innerHTML=Object.entries(FAM).map(([k,f])=>'<button type="button" class="pill tleg'+(lumH(f.color)>.5?' lt':'')+'" data-fam="'+k+'" aria-pressed="false" style="--c:'+f.color+'"><i>'+BEAN+'</i>'+esc(f.name)+'</button>').join('');
  let famOn=null;const lit=()=>{const L=$('treelegend');L.querySelectorAll('.tleg[data-fam]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.fam===famOn))};
  svg._reset=()=>{famOn=null;lit();svg.classList.remove('focus');svg.querySelectorAll('.n.on,.n.cur').forEach(n=>n.classList.remove('on','cur'))};
  const famFocus=k=>{const ids=new Set(TREE.nodes.map(n=>n[0]).filter(id=>VBY[id]&&VBY[id].fam===k));svg.classList.add('focus');
    svg.querySelectorAll('.n').forEach(n=>{n.classList.toggle('on',ids.has(n.dataset.id));n.classList.remove('cur')});svg.querySelectorAll('path.e').forEach(e=>e.classList.toggle('on',ids.has(e.dataset.a)&&ids.has(e.dataset.b)))};
  $('treelegend').onclick=e=>{const b=e.target.closest('.tleg[data-fam]');if(!b)return;famOn=famOn===b.dataset.fam?null:b.dataset.fam;lit();if(famOn){famFocus(famOn);
    // Bring the family into view: the tree slides along to its first variety.
    const tb=svg.parentElement,first=[...svg.querySelectorAll('.n.on')].map(n=>n.getBoundingClientRect()).sort((a,b)=>a.left-b.left)[0];
    if(first){const sm=RM()?'auto':'smooth';tb.scrollTo({left:Math.max(0,tb.scrollLeft+first.left-tb.getBoundingClientRect().left-24),behavior:sm});if(first.top<90||first.bottom>innerHeight-110)scrollBy({top:first.top-innerHeight*.38,behavior:sm})}}
  else svg.classList.remove('focus')};
  const box=svg.parentElement,edge=()=>{box.classList.toggle('at-start',box.scrollLeft<8);box.classList.toggle('at-end',box.scrollLeft+box.clientWidth>=box.scrollWidth-8)};box.onscroll=edge;box.classList.add('at-start');
  // Its end is measured once it's on screen (where the layout is done anyway). A frame after building wasn't enough:
  // built in the background, that frame still laid the whole hidden page out (60 ms on a phone, in a quiet moment you
  // could tap in).
  // It opens with Coffea arabica at its left edge, where the tree starts to branch, rather than on the sparse column of
  // wild species (a swipe back shows them).
  const toTrunk=()=>{const a=svg.querySelector('.n.big rect');if(a&&box.scrollLeft<4)box.scrollLeft=Math.max(0,+a.getAttribute('x')*(svg.getBoundingClientRect().width/svg.viewBox.baseVal.width)-28)};
  if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();toTrunk();edge()}});io.observe(box)}else requestAnimationFrame(()=>{toTrunk();edge()});
  $('species').innerHTML=['arabica','robusta','liberica','eugenioides','stenophylla'].map(id=>{const v=VBY[id];const SPC={arabica:'#B5533C',robusta:'#7B4F32',liberica:'#C9964A',eugenioides:'#6B8E4E',stenophylla:'#6A4A6E'};
    return'<button type="button" class="card vcard spcard" data-v="'+id+'" style="--c:'+(SPC[id]||FAM.species.color)+'"><span class="sp-top" aria-hidden="true">'+vPlant(v)+'</span><h3>'+esc(v.name)+'</h3><span class="fam">'+esc(v.origin)+'</span>'+(vNotesOf(v).length?'<span class="np-row" tabindex="0">'+vNotesOf(v).map(n=>npill(n,npFam(n)||'var(--c)')).join('')+'</span>':'<p>'+esc(v.cup)+'</p>')+'</button>'}).join('');
  $('species').onclick=e=>{const b=e.target.closest('[data-v]');if(b)openVariety(b.dataset.v)};
  $('timeline').innerHTML=TIMELINE.map(([w,t,d])=>'<li><span class="when">'+esc(w)+'</span><h3>'+esc(t)+'</h3><p>'+esc(d)+'</p></li>').join('');tlReveal($('timeline'));
  $('people').innerHTML=PEOPLE.map(([n,r,d])=>'<div class="card hovercard pcard2"><span class="pp-pl" aria-hidden="true">'+esc(n.split(/\s+/).filter(w=>/^[A-ZÀ-Ý]/.test(w)).slice(0,2).map(w=>w[0]).join(''))+'</span><h3>'+esc(n)+'</h3><p class="hint pp-r">'+esc(r)+'</p><p class="pp-d">'+esc(d)+'</p></div>').join('');
  // The entrance animation is switched on the timeline itself, not on <html>: a class on <html> made the browser
  // restyle every list item in the app the moment this page was built.
  if('IntersectionObserver' in window&&!RM()){$('timeline').classList.add('js-anim');const io=new IntersectionObserver(es=>es.forEach(en=>{if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}}),{threshold:.15});$('timeline').querySelectorAll('li').forEach(li=>io.observe(li))}
}

/* ================= GUIDE ================= */
let CALC=load('bb-calc',{dose:18,ratio:15});CALC.dose=num(CALC.dose,18,7,60);CALC.ratio=num(CALC.ratio,15,1,20);
function renderCalc(){
  $('c-dose').value=CALC.dose;$('c-ratio').value=CALC.ratio;$('cv-dose').textContent=CALC.dose+'g';$('cv-ratio').textContent='1:'+CALC.ratio;
  const w=Math.round(CALC.dose*CALC.ratio);
  seg('c-pre',[['1','1 cup'],['2','2 cups'],['esp','Espresso'],['cold','Cold brew']],()=>CALC.pre,v=>{CALC.pre=v;Object.assign(CALC,{'1':{dose:15,ratio:16.5},'2':{dose:30,ratio:16.5},'esp':{dose:18,ratio:2},'cold':{dose:50,ratio:8}}[v]);renderCalc()});
  // Espresso ratios are written as the shot's weight in the cup, not the water that went through, so there is nothing to
  // take off for the grounds. Elsewhere the grounds hold back about twice their weight. Blooms and 4:6 pours are for filter.
  // The results in the same fact card as everywhere: the figure, and what it means beneath.
  const cell=(k,v,n)=>{const t=tileKey(k,v);return [tileSV(t),k,esc(v)+'<em class="bf-sub">'+esc(n)+'</em>',t&&t[1]]};
  $('c-out').innerHTML=factCard(CALC.ratio<=4?[cell('Shot weight',w+'g','In the cup, from '+CALC.dose+'g of coffee'),cell('Shot time','25 to 30s','From the moment the pump starts')]
    :[cell('Water',w+'g','About '+w+' ml'),cell('In the cup',Math.round(w-CALC.dose*2)+'g','After the grounds hold some back'),
     ...(CALC.ratio<10?[cell('Steep','12 to 18 hours','In the fridge, then filter. Dilute to taste')]:[cell('Bloom water',Math.round(CALC.dose*2.5)+'g','About 2.5 times the dose'),cell('4:6 pours',Math.round(w/5)+'g','Five equal pours')])]);
  save('bb-calc',CALC);
}
$('c-dose').oninput=e=>{CALC.dose=+e.target.value;CALC.pre=null;soon(renderCalc)};
$('c-ratio').oninput=e=>{CALC.ratio=+e.target.value;CALC.pre=null;soon(renderCalc)};
const TS=[['sour','Sour, sharp, thin',-1,'Under-extracted: the sweetness never made it out.'],['hollow','Weak and watery',-0.8,'Under-extracted or too much water.'],['flat','Flat, no acidity',0.6,'Slightly over-extracted or too hot.'],['bitter','Bitter',1,'Over-extracted or water too hot.'],['dry','Dry, papery, astringent',1.1,'Over-extracted, usually from fines or too much agitation.'],['muddy','Muddy, blurry',0.7,'Too fine for the process, or a grinder adding body.'],['harsh','Harsh or solvent-like',1,'An over-extracted ferment.'],['stall','Drawdown stalls',0.8,'Too fine, or too much agitation clogging the paper.']];
function renderTS(sel){
  $('ts-chips').innerHTML=TS.map(t=>'<button type="button" class="chip" data-ts="'+t[0]+'" aria-pressed="'+(sel===t[0])+'">'+t[1]+'</button>').join('');
  if(!sel){$('ts-out').innerHTML='';return}
  const t=TS.find(x=>x[0]===sel),g=S.grinder,G=GRINDERS[g],B=BREWERS[S.brewer];const dir=t[2]>0?1:-1;
  const newT=clamp(S.temp-dir*2,B.temp.min,B.temp.max);
  const extra={muddy:S.grinder==='zp6'?'Or use a paper-filter brewer for more clarity.':'Or move to a clarity grinder like the ZP6 Special, or a paper-filter brewer.',stall:'Also pour more gently and swirl less.',harsh:'Also shorten the bloom and pour more gently.',hollow:'Or tighten the ratio by 1.',dry:'Also reduce agitation.'}[sel]||'';
  // Fixes start from your dial-in, but only if it sits in the brewer's normal window (about 1.5 recipe steps
  // either side of its baseline, e.g. ZP6 4.5 to 6.7 or K-Ultra 6.4 to 9.2 on a V60). Far outside it, reset first.
  const bx=baseX(g,S.brewer),off=bx==null?0:stepsBetween(g,bx,S.setting),at=(x,st)=>roundG(g,shift(g,bx,st*160)),lo=at(0,-1.5),hi=at(0,1.5),home=roundG(g,bx),unit=c=>(G.fmt==='rot'||G.unit==='clicks'?'click':'step')+(c===1?'':'s');
  const usual='<span class="ts-range">Usual range on '+art(brewName(B.name))+' '+esc(brewName(B.name))+': <b>'+esc(dial(g,lo))+'</b> to <b>'+esc(dial(g,hi))+'</b> on the '+esc(G.name)+'.</span>';
  let newG,msg;
  if(bx!=null&&Math.abs(off)>2.5){newG=home;
    msg='Your dial-in is set to <b>'+esc(gLabel(g,S.setting))+'</b>, which is much '+(off>0?'finer':'coarser')+' than a '+esc(B.name)+' normally needs. That alone can cause this. Start from <b>'+esc(gLabel(g,home))+'</b>, brew, then taste again.'}
  else{const want=roundG(g,shift(g,S.setting,dir*Math.abs(t[2])*160*0.6));newG=bx==null?want:dir>0?Math.min(want,Math.max(hi,S.setting)):Math.max(want,Math.min(lo,S.setting));const n=Math.abs(newG-S.setting);
    msg=n?'Try <b>'+esc(gLabel(g,newG))+'</b> ('+n+' '+unit(n)+' '+(dir>0?'coarser':'finer')+'), or keep the grind and use water at <b>'+newT+'°C</b>.'
      :'Your grind is already at the '+(dir>0?'coarse':'fine')+' end of the usual range, so change the water to <b>'+newT+'°C</b> instead.'}
  $('ts-out').innerHTML='<div class="tip"><b>'+t[3]+'</b><br>'+msg+' '+extra+usual+'</div>'+(newG!==S.setting?'<button class="btn" id="ts-apply">'+(bx!=null&&Math.abs(off)>2.5?'Reset the grind to '+esc(dial(g,newG)):'Use '+esc(dial(g,newG))+' in the dial-in')+'</button>':'');
  if(newG!==S.setting)$('ts-apply').onclick=()=>{S.setting=newG;render();showTab('dial');toast('Grind changed to '+dial(g,newG))};
}
$('ts-chips').onclick=e=>{const b=e.target.closest('[data-ts]');if(!b)return;renderTS(b.dataset.ts);const o=$('ts-out'),r=o.getBoundingClientRect();if(r.bottom>innerHeight-90)o.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'})};

/* ================= LOG ================= */
let STAR=0,DL=null;
function renderStars(){const w=$('l-starword');if(w){w.textContent=STARW[STAR]||'Tap a bean';w.classList.toggle('none',!STAR)}{const n=$('l-starn');if(n)n.textContent=STAR||''}{const hb=$('l-stars').parentNode;if(hb)hb.style.setProperty('--f',String(STAR/5))}$('l-stars').innerHTML=[1,2,3,4,5].map(n=>'<button type="button" class="'+(n<=STAR?'lit':'')+(n<=STAR&&LSPOP?' pop':'')+'" style="--i:'+(n-1)+'" data-s="'+n+'" role="radio" aria-checked="'+(n===STAR)+'" aria-label="'+n+' bean'+(n>1?'s':'')+(STARW[n]?', '+STARW[n]:'')+'">'+RB_SVG+'</button>').join('');LSPOP=false}
let LSPOP=false;
$('l-stars').onclick=e=>{const b=e.target.closest('[data-s]');if(b){STAR=+b.dataset.s;LSPOP=true;renderStars();tapBuzz()}};
/* ---------- Shared log (Firebase Realtime Database over REST, no SDK) ---------- */
// The Realtime Database URL of the Firebase project that holds shared logs (see README).
// Empty means shared logs are switched off. A 'bb-syncdb' value in localStorage overrides it, for testing.
const FIREBASE_DB_URL='https://brew-bench-default-rtdb.europe-west1.firebasedatabase.app';
const SYNC_DB=(()=>{try{return localStorage.getItem('bb-syncdb')||''}catch(e){return''}})()||FIREBASE_DB_URL;
let GROUP=load('bb-group',null);if(GROUP&&!(typeof GROUP.code==='string'&&/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(GROUP.code)))GROUP=null;
let ME=(()=>{try{return localStorage.getItem('bb-name')||''}catch(e){return''}})();
let PENDING=load('bb-pending',[]),STREAM=null,SYNC_STATE='off';
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
// Older entries had no id or timestamp; give them one so they can be shared.
LOG.forEach(l=>{if(!l.id)l.id=uid();if(!l.ts){const t=Date.parse(l.date);l.ts=isNaN(t)?Date.now():t}});LOG.sort((a,b)=>b.ts-a.ts);save('bb-log',LOG);if(window.BEANS_OK)checkTrophies();
const dbUrl=path=>SYNC_DB.replace(/\/+$/,'')+'/groups/'+GROUP.code+path+'.json';
const newCode=()=>{const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let c='';const r=crypto.getRandomValues(new Uint8Array(8));r.forEach((x,i)=>{c+=A[x%A.length];if(i===3)c+='-'});return c};
function setSync(st){SYNC_STATE=st;const el=$('sync-state');if(el){el.dataset.s=st;el.textContent={live:'Live',connecting:'Connecting…',offline:'Offline',off:''}[st]||'';el.title=st==='offline'?'Changes will sync when you’re back online':''}}
// A write the server refuses (its rules say no: 400, 401, 403) is dropped, never retried: left at the head of the queue
// it held back every brew behind it and the card said Offline for good. Only a lost connection or a server hiccup
// keeps it for later. A refused shelf (a database whose rules predate the shared cabinet) turns the cabinet off.
async function flush(){if(!GROUP||!SYNC_DB||!navigator.onLine||flush.busy)return;flush.busy=true;try{while(PENDING.length){const op=PENDING[0];let r;
    try{r=await fetch(dbUrl('/'+(op.col||'log')+'/'+op.id),op.op==='del'?{method:'DELETE'}:{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(op.data)})}
    catch(e){setSync('offline');return}
    if(!r.ok&&!(r.status>=400&&r.status<500&&r.status!==408&&r.status!==429)){setSync('offline');return}
    if(!r.ok&&(op.col||'log')==='cabinet'){CAB_REFUSED=true;try{localStorage.setItem('bb-cabno',GROUP.code)}catch(e){}}
    PENDING.shift();save('bb-pending',PENDING)}if(SYNC_STATE==='offline')setSync('live')}finally{flush.busy=false}}
// Shared data lives in collections under the group: 'log' (brews) and 'recipes'.
function queue(op,id,data,col='log'){if(!GROUP||!SYNC_DB)return;PENDING=PENDING.filter(p=>!(p.id===id&&(p.col||'log')===col));PENDING.push({col,op,id,data});save('bb-pending',PENDING);flush()}
// Replace a collection with what the server has, keeping local changes that have not been sent yet.
function mergeRemote(col,entries){const pend=new Map(PENDING.filter(p=>(p.col||'log')===col&&!p.sub).map(p=>[p.id,p]));const out=[];
  for(const [id,e] of Object.entries(entries||{})){if(!e||typeof e!=='object'||pend.get(id)&&pend.get(id).op==='del')continue;out.push(Object.assign({},e,{id}))}
  for(const p of pend.values())if(p.op==='put'&&!out.some(e=>e.id===p.id))out.push(p.data);
  // A rating you gave a friend's brew that hasn't gone up yet stays on it.
  for(const p of PENDING)if(p.sub&&(p.col||'log')===col){const [eid,,rk]=p.id.split('/'),e=out.find(x=>x.id===eid);if(e){e.rates=Object.assign({},e.rates&&typeof e.rates==='object'?e.rates:{});if(p.op==='del')delete e.rates[rk];else e.rates[rk]=p.data}}
  return out}
/* Shared cabinet: in a shared log, each of you also shares the coffees on your shelf (name, roastery, origin, process
   and tasting notes; nothing else), so friends can see what you're drinking now. Kept under 'cabinet', one record each. */
let CABS={};
// Sharing your shelf is a switch on the Shared log card (on unless you turn it off). Turned off, your shelf is taken
// down for the others too.
let CAB_SHARE=(()=>{try{return localStorage.getItem('bb-cabshare')!=='0'}catch(e){return true}})(),CAB_REFUSED=(()=>{try{return !!GROUP&&localStorage.getItem('bb-cabno')===GROUP.code}catch(e){return false}})();
function setCabShare(on){CAB_SHARE=on;try{localStorage.setItem('bb-cabshare',on?'1':'0')}catch(e){}pushCabinet.sig='';if(on)pushCabinet();else if(GROUP&&SYNC_DB&&ME&&!CAB_REFUSED)queue('del',slug(ME)||'me',null,'cabinet')}
function pushCabinet(){if(!GROUP||!SYNC_DB||!window.BEANS_OK||!ME||!CAB_SHARE||CAB_REFUSED)return;
  const list=BEANS.filter(b=>b.shelf).slice(0,8).map(b=>({n:beanTitle(b).slice(0,60),r:String(b.roaster||'').slice(0,50),o:b.origin||'',p:b.process||'',f:String(b.flavours||'').slice(0,80)}));
  const sig=JSON.stringify(list);if(sig===pushCabinet.sig)return;pushCabinet.sig=sig;queue('put',slug(ME)||'me',{by:ME,ts:Date.now(),beans:list},'cabinet')}
let CAB_T=0;const soonCabinet=()=>{clearTimeout(CAB_T);CAB_T=setTimeout(pushCabinet,1500)};
function cabinetHTML(){const fr=Object.values(CABS||{}).filter(c=>c&&typeof c==='object'&&typeof c.by==='string'&&c.by!==ME&&Array.isArray(c.beans)&&c.beans.length).sort((a,b)=>(+b.ts||0)-(+a.ts||0)).slice(0,6);
  if(!fr.length)return '';
  return '<div class="sh-cabs"><h4 class="sh-ch">On their shelves</h4>'+fr.map(c=>'<div class="sh-cab"><b>'+esc(c.by.slice(0,30))+'</b><div class="sh-cbs">'+c.beans.slice(0,4).filter(x=>x&&typeof x.n==='string').map(x=>{const o=okOrigin(x.o),P=PROCESSES[x.p];
      return '<span class="sh-cb"><span class="sh-cbf" aria-hidden="true">'+(o&&o!=='blend'?flagOf(o):'☕')+'</span><span><b>'+esc(x.n.slice(0,60))+'</b><small>'+esc([String(x.r||'').slice(0,50),o&&o!=='blend'?originName(o):'',P?P.name.replace(/\s*\(.*\)$/,''):''].filter(Boolean).join(' · '))+'</small></span></span>'}).join('')+'</div></div>').join('')+'</div>'}
function renderCabinets(){const el=$('sh-cab');if(el)el.innerHTML=cabinetHTML()}
// The shared log streams every change (your own saves come back too, and a burst of them when it connects). Each one
// used to merge, sort, save and redraw the whole log and the recipes, 50 to 100 ms on a phone every time: now a burst
// is applied once, and only what actually changed (the brews, the recipes, the shelves) is saved and drawn again.
let REM_SIG={log:'',rec:'',cab:''},REM_SNAP=null,REM_T=0;
function applyRemote(snap){REM_SNAP=snap;if(REM_T)return;REM_T=setTimeout(()=>{REM_T=0;const sn=REM_SNAP;REM_SNAP=null;if(sn)applyRemoteNow(sn)},120)}
function applyRemoteNow(snap){const pend=JSON.stringify(PENDING),sl=JSON.stringify(snap.log||{})+pend,sr=JSON.stringify(snap.recipes||{})+pend,sc=JSON.stringify(snap.cabinet||{});
  if(sc!==REM_SIG.cab){REM_SIG.cab=sc;CABS=snap&&snap.cabinet&&typeof snap.cabinet==='object'?snap.cabinet:{};renderCabinets()}
  if(sl!==REM_SIG.log){REM_SIG.log=sl;LOG=mergeRemote('log',snap.log).sort((a,b)=>(b.ts||0)-(a.ts||0));save('bb-log',LOG);if(window.BEANS_OK)checkTrophies();renderLog()}
  if(sr!==REM_SIG.rec){REM_SIG.rec=sr;CREC=mergeRemote('recipes',snap.recipes).map(sanRec).filter(Boolean);save('bb-myrecipes',CREC);recipesChanged()}}
function startStream(){stopStream();if(!GROUP||!SYNC_DB||typeof EventSource==='undefined')return;setSync('connecting');
  let snap={};const es=STREAM=new EventSource(dbUrl(''));
  // Apply a streamed change at its path, e.g. "/log/abc" or "/recipes/xyz/name".
  const onData=(ev,merge)=>{let m;try{m=JSON.parse(ev.data)}catch(e){return}if(!m)return;const segs=(m.path||'/').split('/').filter(Boolean);
    if(!segs.length)snap=merge?Object.assign(snap,m.data||{}):(m.data||{});
    else{let o=snap;for(const k of segs.slice(0,-1)){if(!o[k]||typeof o[k]!=='object')o[k]={};o=o[k]}const last=segs.at(-1);
      if(m.data===null)delete o[last];else o[last]=merge&&o[last]&&typeof o[last]==='object'?Object.assign({},o[last],m.data):m.data}
    setSync('live');applyRemote(snap);flush()};
  es.addEventListener('put',e=>onData(e,false));es.addEventListener('patch',e=>onData(e,true));
  es.addEventListener('cancel',()=>{setSync('offline')});es.onerror=()=>setSync(navigator.onLine?'connecting':'offline')}
function stopStream(){if(STREAM){STREAM.close();STREAM=null}}
function joinGroup(code,name){ME=name.trim().slice(0,30);try{localStorage.setItem('bb-name',ME)}catch(e){}GROUP={code};save('bb-group',GROUP);try{CAB_REFUSED=localStorage.getItem('bb-cabno')===code}catch(e){}
  LOG.forEach(l=>{if(!l.by)l.by=ME;queue('put',l.id,l)});CREC.forEach(r=>{if(!r.author)r.author=ME;queue('put',r.id,r,'recipes')});pushCabinet.sig='';pushCabinet();renderLog();startStream()}
function leaveGroup(){stopStream();CABS={};REM_SIG={log:'',rec:'',cab:''};clearTimeout(REM_T);REM_T=0;REM_SNAP=null;pushCabinet.sig='';GROUP=null;PENDING=[];save('bb-group',null);save('bb-pending',[]);try{localStorage.removeItem('bb-group')}catch(e){}setSync('off');renderLog()}
addEventListener('online',()=>{if(GROUP){flush();if(!STREAM)startStream()}});addEventListener('offline',()=>{if(GROUP)setSync('offline')});
function inviteDoc(){const link=SITE_URL+'#join='+GROUP.code;return{link,title:'Join my brew log',sub:'Shared log code '+GROUP.code,file:'brew-log-invite',blocks:[{p:'Tap the link to see and add to our shared coffee log in The Brew Bench:'},{p:link},{p:'Or open the app, go to Log and enter the code '+GROUP.code+'.'}]}}
function renderShare(){const el=$('l-share');if(!el)return;
  // The shared log sits behind a small round button beside "Log a brew" (a dot on it while you're sharing); its panel
  // opens under the buttons when tapped, or by itself when you came from an invite link.
  {const bt=$('l-sharebtn'),open=!!SYNC_DB&&(LSH_OPEN||!!JOIN_CODE);if(bt){bt.hidden=!SYNC_DB;bt.classList.toggle('live',!!GROUP);bt.setAttribute('aria-expanded',String(open));bt.setAttribute('aria-label',GROUP?'Shared log, on':'Shared log')}
    el.hidden=!open}
  // No sync server set up for this copy of the app: there is nothing to join, so the card stays out of the way.
  if(!SYNC_DB){el.innerHTML='';return}
  // Your name comes from your profile; only without one does the card ask for it.
  const nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick||'';
  // One tidy row: what it is and its state, with the action at the end. Not shared yet, "Start or join" opens the form
  // under it (open already when you came from an invite link); shared, your name and code, Invite and Leave.
  const ic='<span class="sh-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2.5 21c.7-4 3.6-6.5 7.5-6.5 1.9 0 3.6.6 4.9 1.7 M19 14v7 M15.5 17.5h7"/></svg></span>';
  if(!GROUP){const open=!!JOIN_CODE||el.dataset.open==='1';
    el.innerHTML='<div class="sh-row">'+ic+'<span class="sh-tx"><b>Shared log</b><small>Brew together with friends</small></span><button type="button" class="pbtn sm" id="sh-open" aria-expanded="'+open+'">'+(open?'Close':'Start or join')+'</button></div>'+
    '<div class="sh-form" id="sh-form"'+(open?'':' hidden')+'>'+
    (nick?'<div class="sh-me">'+avatarHTML(PROFILE,34)+'<span>Friends will see your brews as <b>'+esc(nick)+'</b></span></div>':'<div class="field"><label for="sh-name">Your name</label><input id="sh-name" maxlength="30" value="'+esc(ME)+'"></div>')+
    '<div class="actions"><button class="btn" id="sh-new">Start a shared log</button></div>'+
    '<div class="field" style="margin:12px 0 0"><label for="sh-code">Or join with a code</label><div class="joinrow"><input id="sh-code" placeholder="ABCD-2345" maxlength="9" autocapitalize="characters" value="'+esc(JOIN_CODE||'')+'"><button class="btn ghost" id="sh-join">Join</button></div></div></div>';
    $('sh-open').onclick=()=>{el.dataset.open=el.dataset.open==='1'?'':'1';renderShare();if(el.dataset.open==='1'){const f=$('sh-name')||$('sh-code');if(f)f.focus({preventScroll:true})}};
    const name=()=>{if(nick)return nick;const n=$('sh-name').value.trim();if(!n){toast('Add your name first, so friends know who logged what');$('sh-name').focus()}return n};
    $('sh-new').onclick=()=>{const n=name();if(n){joinGroup(newCode(),n);toast('Shared log started. Invite your friends.')}};
    $('sh-join').onclick=()=>{const n=name();if(!n)return;const c=$('sh-code').value.toUpperCase().replace(/[^A-Z0-9]/g,'');if(c.length!==8){toast('Codes look like ABCD-2345');return}JOIN_CODE='';joinGroup(c.slice(0,4)+'-'+c.slice(4),n);toast('Joined the shared log')};return}
  // The title alone on its line; under it, how the sync is doing and the group's code (both short, never cut); your
  // name is the picture. Then the switch for sharing your shelf, and your friends' shelves.
  el.innerHTML='<div class="sh-row">'+(window.PROFILE_OK&&PROFILE?'<span class="sh-av" title="'+esc(ME||'')+'">'+avatarHTML(PROFILE,40)+'</span>':ic)+'<span class="sh-tx"><b>Shared log</b><small class="sh-st"><span class="sync" id="sync-state"></span><span class="code">'+GROUP.code+'</span></small></span>'+
    ib('share','id="sh-invite"','Invite friends','sm')+ib('x','id="sh-leave"','Leave the shared log','sm')+'</div>'+
    (CAB_REFUSED?'':'<div class="sh-sw"><span>Share what I’m drinking</span><button type="button" class="tgl" role="switch" id="sh-cabsw" aria-checked="'+CAB_SHARE+'" aria-label="Share what I’m drinking"></button></div>')+'<div id="sh-cab">'+cabinetHTML()+'</div>';
  if($('sh-cabsw'))$('sh-cabsw').onclick=e=>{const on=e.currentTarget.getAttribute('aria-checked')!=='true';e.currentTarget.setAttribute('aria-checked',on);setCabShare(on);toast(on?'Friends can see the coffees on your shelf':'Your shelf is no longer shared')};
  $('sh-invite').onclick=()=>openShare(inviteDoc());
  $('sh-leave').onclick=()=>askConfirm('Your phone keeps a copy of the entries.','Leave',true,'Leave the shared log?').then(y=>{if(y)leaveGroup()});setSync(SYNC_STATE==='off'?'connecting':SYNC_STATE)}
let JOIN_CODE='';
// Two shared date formats: making a new one for every entry was the slowest part of drawing a long log.
const FMT_D=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short'}),FMT_DY=new Intl.DateTimeFormat(undefined,{day:'numeric',month:'short',year:'numeric'});
const fmtDate=l=>{const d=new Date(l.ts||Date.parse(l.date));return isNaN(d)?(l.date||''):(d.getFullYear()===new Date().getFullYear()?FMT_D:FMT_DY).format(d)};
// Editing a brew: it goes back into the form above, which saves over it. In a shared log only your own brews.
let LEDIT=null;
const canEdit=l=>!GROUP||!l.by||l.by===ME;
const LFIELDS=['l-coffee','l-settings','l-pred','l-notes'];
// The coffee being logged, when it's one of your beans: it shows as a card, and its bag's notes sit beside what you tasted.
let LBEAN=null;
const lBean=()=>LBEAN&&window.BEANS_OK?beanById(LBEAN):null;
const STARW=['Tap a bean to rate','Not for me','Just okay','A good cup','Lovely','Outstanding'];
let LPREF=null;
// The last brew of a coffee (not the one being edited).
const lastBrewOf=b=>b?LOG.find(l=>l.id!==LEDIT&&logBean(l)===b&&(l.settings||l.snap)):null;
// Fill the cup from the last brew of this coffee: its settings line, or (a brew logged from the timer) its snapshot.
function lPrefill(pv){const ta=$('l-settings');if(pv.settings){ta.value=pv.settings;if(pv.brewer)ta.dataset.brewer=pv.brewer;return}
  const s=window.CARD_OK&&pv.snap?okSnap(pv.snap):null;if(!s)return;
  const rr=s.rec?snapRecipe(s):null,dose=s.dose||(rr&&rr.dose)||null,water=s.water||(dose&&s.ra?Math.round(dose*s.ra):rr&&rr.dose&&rr.water&&dose?Math.round(dose*rr.water/rr.dose):null);
  LS={rec:rr||null,b:s.b&&BREWERS[s.b]?s.b:rr&&BREWERS[rr.b]?rr.b:null,dose,water,temp:s.t||(rr&&rr.temp)||null,g:s.g&&GRINDERS[s.g]?s.g:null,c:s.g&&GRINDERS[s.g]&&s.c!=null?s.c:null,extra:''};lsWrite()}
function renderLBean(){{const b0=lBean();if(b0&&!LEDIT&&LPREF!==b0.id&&!$('l-settings').value.trim()){const pv=lastBrewOf(b0);if(pv)lPrefill(pv)}LPREF=b0?b0.id:null}
  renderLSet();const el=$('l-bean'),b=lBean();
  // Each part is written only when it changed (setHTML, setTxt): the log redraws these on every visit, and writing the
  // same thing again made the browser restyle the page you were opening.
  // The coffee as the Add a coffee form shows it: on its plate, breaking out of a band in the season's colour with its
  // region drawn behind, its name and where it's from under it, a pencil to change it.
  if(b){if($('l-coffee').value!==beanTitle(b))$('l-coffee').value=beanTitle(b);const o=b.origin&&b.origin!=='blend'?b.origin:'';
    if(setHTML(el,'<div class="l-beancard lf-hero" style="--rc:'+regCol(b.origin)+'"><span class="lf-band">'+(o&&typeof bpScene==='function'?bpScene(o,'lf-scene'):'')+'</span><span class="lf-pl">'+beanPic(b,'card')+'</span>'+ib('edit','id="l-beanchg"','Change the coffee','sm')+
      '<span class="lb-tx"><b>'+esc(beanTitle(b))+'</b><small>'+[b.roaster?esc(b.roaster):'',o?flagOf(o)+' '+esc(originName(o)):''].filter(Boolean).join(' · ')+'</small></span></div>'))hydrateImgs(el);$('l-coffee-f').hidden=true}
  else{const n=window.BEANS_OK?BEANS.length:0;
    // No bean picked: one tile, shaped like the bean card it turns into, and the name box below as the other way in.
    setHTML(el,n?'<button type="button" class="l-pickbean lf-hero lf-empty" id="l-beanchg"><span class="lf-band"></span><span class="lf-pl lf-plus" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14 M5 12h14"/></svg></span><span class="lb-tx"><b>Pick a coffee</b><small>'+n+' coffee'+(n===1?'':'s')+' in your gallery</small></span></button>':'');
    setTxt($('l-coffee-lab'),n?'Or type its name':'Coffee');$('l-coffee').placeholder=n?'Or type its name':'The coffee’s name';$('l-coffee-f').hidden=false}
  const ch=$('l-beanchg');if(ch)ch.onclick=()=>openBeanPick(b=>{LBEAN=b.id;renderLBean();renderFlForm()});
  const nm=b?beanTitle(b):$('l-coffee').value.trim();setTxt($('l-howq'),nm?'How was your '+nm+'?':'How was it?')}
/* ---------- The brew's settings, as controls ----------
   Recipe and brewer as pickers, the numbers as tiles you step up and down, the grind on your grinder's own dial and the
   ratio worked out as you go. Everything is written back to the settings line (#l-settings, hidden), which is what the
   log keeps, the card reads and older brews already have, so a brew logged from the dial-in opens here filled in. */
let LS={};
const LSI={dose:'M12 3.5c3.6 0 5.8 3.8 5.8 8.5s-2.2 8.5-5.8 8.5-5.8-3.8-5.8-8.5 2.2-8.5 5.8-8.5z M12.6 4c-2 2.4-.4 5-1.1 8s1.1 5.3-.5 8',
  water:'M12 3.5c3.3 4.3 5.5 7.1 5.5 10.2a5.5 5.5 0 0 1-11 0C6.5 10.6 8.7 7.8 12 3.5z',
  temp:'M5 11.5h10v5.5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3z M15 13.5c2 0 3.2-1.6 4-4.4l1.5-.8 M7.5 11.5V10a2.5 2.5 0 0 1 5 0v1.5 M4.5 20h11',
  grind:'M8.5 9h7v10a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 8.5 19z M7.5 9h9 M12 9V6 M12 6h5.5 M17.5 6v2.4 M8.5 13h7 M10.5 16.5h3',
  rec:'M6 4h10a2 2 0 0 1 2 2v14l-3-2-3 2-3-2-3 2V6a2 2 0 0 1 2-2z M9 9h6 M9 12.5h4',
  brew:'M4.5 4.5h15 M6 4.5l4 6.5h4l4-6.5 M9.6 7.6h4.8 M12 12.6v.8 M7.5 15h9v1.8a3.2 3.2 0 0 1-3.2 3.2h-2.6a3.2 3.2 0 0 1-3.2-3.2z M16.5 16h.7a1.4 1.4 0 0 1 0 2.8h-.9'};
const lsIc=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+LSI[k]+'"/></svg>';
const lsRe=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function lsParse(t){t=t||'';const q=parseSettings(t),db=$('l-settings').dataset.brewer;
  const o={rec:q.rec||null,b:db&&BREWERS[db]?db:q.brewer?Object.keys(BREWERS).find(k=>BREWERS[k]===q.brewer)||null:null,dose:q.dose||null,water:q.water||null,temp:q.temp||null,g:null,c:null,extra:''};
  const g=Object.keys(GRINDERS).sort((a,b)=>GRINDERS[b].name.length-GRINDERS[a].name.length).find(k=>t.includes(GRINDERS[k].name));
  if(g){o.g=g;const m=new RegExp(lsRe(GRINDERS[g].name)+'\\s*([\\d.]+)').exec(t);if(m)for(let c=0;c<=400;c++)if(dial(g,c)===m[1]){o.c=c;break}}
  o.extra=(q.rest||'').replace(/(^|,)\s*clicks\b/g,'$1').split(',').map(x=>x.trim()).filter(Boolean).join(', ');return o}
function lsWrite(){const o=LS,B=o.b&&BREWERS[o.b],pr=[];
  if(o.rec)pr.push(o.rec.name);if(o.dose&&o.water)pr.push(gfmt(o.dose)+'g : '+gfmt(o.water)+'g');if(o.g&&o.c!=null)pr.push(gLabel(o.g,o.c));
  if(B&&!(o.rec&&o.rec.name.includes(B.name)))pr.push(B.name);if(o.temp)pr.push(o.temp+'°C');if(o.dose&&o.water)pr.push('1:'+rr1(o.water/o.dose));if(o.extra)pr.push(o.extra);
  const ta=$('l-settings');ta.value=pr.join(', ');if(o.b)ta.dataset.brewer=o.b;else delete ta.dataset.brewer}
const lsWord=r=>r<14.5?'Strong and rich':r<16.2?'The classic':r<17.6?'Light and clear':'Very light';
function renderLSet(){LS=lsParse($('l-settings').value);drawLSet()}
// Your cup as a ticket on the season's dark card: the brewer drawn with its name and the recipe (each opens its list),
// the ratio and what it tastes like; then four rings, one per number, each filled as far as it sits in its usual range.
// Tap a ring and the big − value + under them sets it. The stub below says what changed since your last brew.
let LDIAL='dose';
// A name with its arrow: the last word and the arrow never part across lines.
const tkNw=(t,ch)=>{const i=t.lastIndexOf(' ');return esc(i<0?'':t.slice(0,i+1))+'<span class="tk-nw">'+esc(i<0?t:t.slice(i+1))+ch+'</span>'};
function drawLSet(){const el=$('lset');if(!el)return;const o=LS,B=o.b&&BREWERS[o.b],G=o.g&&GRINDERS[o.g];drawCupLine();
  const bl=[...new Set([...(o.b?[o.b]:[]),...MYB,...Object.keys(BREWERS).filter(LISTED)])];
  const recs=RECIPES.map((r,i)=>[r,i]).filter(([r])=>!o.b||r.b===o.b||(BREWERS[r.b]&&BREWERS[r.b].of===o.b)||r===o.rec);
  const gl=[...new Set([...(o.g?[o.g]:[]),...MYG])];
  // Not set yet: the value a first tap would set shows faded (your recipe's, or the usual), so a ring is never a bare dash.
  const ra=o.dose&&o.water?o.water/o.dose:null;
  const phG=o.g||gl[0],PG=G||GRINDERS[phG],phC=phG&&GRINDERS[phG]?settingFor(phG,o.b||(o.rec&&o.rec.b)||'v60',o.rec&&o.rec.off||0):null;
  const ph={dose:lsDefault('dose'),water:o.dose?Math.round(o.dose*16):lsDefault('water'),temp:lsDefault('temp')},rv=ra||ph.water/ph.dose;
  const gu=PG&&PG.unit==='clicks'&&PG.fmt!=='rot'?'clicks':'';
  const D={dose:{l:'Coffee',v:o.dose,p:ph.dose,u:'g',lo:5,hi:40,f:gfmt},water:{l:'Water',v:o.water,p:ph.water,u:'g',lo:100,hi:600,f:gfmt},temp:{l:'Temp',v:o.temp,p:ph.temp,u:'°C',lo:80,hi:100,f:x=>x},
    grind:{l:'Grind',v:G&&o.c!=null?o.c:null,p:phC!=null?Math.round(phC):null,u:gu,lo:PG?PG.min||0:0,hi:PG?PG.max||100:100,f:c=>PG?dial(phG,c):c}};
  if(!D[LDIAL])LDIAL='dose';
  const ring=k=>{const d=D[k],x=d.v!=null?d.v:d.p,fr=x!=null?clamp((x-d.lo)/((d.hi-d.lo)||1),.04,1):0;
    return '<button type="button" class="tk-d'+(LDIAL===k?' on':'')+(d.v==null?' empty':'')+'" data-dial="'+k+'" aria-pressed="'+(LDIAL===k)+'" aria-label="'+d.l+(d.v!=null?', '+d.f(d.v)+(d.u?' '+d.u:''):', not set')+'">'+
      '<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="tk-tr" cx="32" cy="32" r="27"/><circle class="tk-ar" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="'+(fr*100).toFixed(1)+' 100"/></svg>'+
      '<span class="tk-dv"><b>'+(x!=null?esc(String(d.f(x))):'–')+'</b>'+(d.u&&k!=='grind'?'<small>'+d.u+'</small>':'')+'</span><span class="tk-dl">'+d.l+'</span></button>'};
  const sd=D[LDIAL],sx=sd.v!=null?sd.v:sd.p,lab=sd.l.toLowerCase();
  const sub=LDIAL==='grind'&&(G||gl.length)?'<label class="tk-gsel"><span>'+esc(G?G.name:gname(gl[0]))+'</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg><select id="ls-g" aria-label="Grinder">'+gl.map(g=>'<option value="'+g+'"'+(g===o.g?' selected':'')+'>'+esc(gname(g))+'</option>').join('')+'</select></label>':'<span class="tk-sl">'+sd.l+'</span>';
  const chev='<svg class="tk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>';
  el.innerHTML='<div class="tk-h"><span class="tk-art" aria-hidden="true">'+brewArt(o.b||'v60')+'</span><div class="tk-pk">'+
      '<label class="tk-b'+(B?'':' none')+'"><b>'+tkNw(B?B.name:'Choose a brewer',chev)+'</b>'+'<select id="ls-b" aria-label="Brewer"><option value="">No brewer</option>'+bl.map(k=>'<option value="'+k+'"'+(k===o.b?' selected':'')+'>'+esc(BREWERS[k].name)+'</option>').join('')+'</select></label>'+
      '<label class="tk-r"><span>'+tkNw(o.rec?o.rec.name:'Your own recipe',chev)+'</span>'+'<select id="ls-r" aria-label="Recipe"><option value="">My own recipe</option>'+recs.map(([r,i])=>'<option value="'+i+'"'+(r===o.rec?' selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select></label></div>'+
      '<span class="tk-ra'+(ra?'':' empty')+'" aria-label="Ratio 1 to '+rr1(rv)+', '+lsWord(rv)+'"><b>1:'+rr1(rv)+'</b><small>'+lsWord(rv)+'</small></span></div>'+
    '<div class="tk-ds" role="group" aria-label="Your numbers">'+['dose','water','temp','grind'].map(ring).join('')+'</div>'+
    '<div class="tk-st'+(sd.v==null?' empty':'')+'" data-k="'+LDIAL+'"><button type="button" data-ls="'+LDIAL+'" data-d="-1" aria-label="Less '+lab+'">−</button>'+
      '<span class="tk-sv"><b class="ls-v">'+(sx!=null?esc(String(sd.f(sx))):'–')+(sd.u?'<small>'+sd.u+'</small>':'')+'</b>'+sub+'</span>'+
      '<button type="button" data-ls="'+LDIAL+'" data-d="1" aria-label="More '+lab+'">+</button></div>'+
    '<input id="ls-x" class="tk-x" placeholder="Anything else? Two swirls…" value="'+esc(o.extra)+'" aria-label="Other settings">'}
// What changed since your last brew of this coffee, on the ticket's stub.
function drawCupLine(){const o=LS,G=o.g&&GRINDERS[o.g],cg=$('l-cupchg');if(!cg)return;
  const any=o.b||o.rec||o.dose!=null||o.water!=null||o.temp!=null||G;
  const pv=any&&lastBrewOf(lBean());if(!pv){cg.hidden=true;return}const f=brewFacts(pv),d=[];let same=0;
  const num=(a,b,l,u)=>{if(a!=null&&b!=null){if(Math.abs(a-b)>.01)d.push(l+' '+gfmt(b)+u+' → '+gfmt(a)+u);else same++}};
  num(o.dose,f.dose,'Coffee',' g');num(o.water,f.water,'Water',' g');num(o.temp,f.temp,'Temp','°');
  const gg=G&&o.c!=null?gname(o.g)+' '+dial(o.g,o.c):'';if(gg&&f.grind&&gg===f.grind)same++;if(gg&&f.grind&&gg!==f.grind)d.push('Grind '+f.grind.replace(gname(o.g)+' ','')+' → '+dial(o.g,o.c));
  // "Same as" only when there was something to compare; a last brew with few details just shows its rating.
  if(!d.length&&same<2&&!pv.stars){cg.hidden=true;return}
  cg.hidden=false;setHTML(cg,d.length?'<b>Since your last brew</b> '+esc(d.join(' · ')):same>=2?'<b>Same as your last brew</b> of this coffee'+(pv.stars?', which you rated '+pv.stars+' of 5':''):'<b>Last time</b> you rated this coffee '+pv.stars+' of 5')}
$('lset').addEventListener('click',e=>{const d=e.target.closest('[data-dial]');if(!d)return;LDIAL=d.dataset.dial;drawLSet()});
// Hold − or + and it keeps going, faster the longer you hold (the tap itself is the first step).
{let t=null,n=0;const stop=()=>{clearTimeout(t);t=null;n=0};
  $('lset').addEventListener('pointerdown',e=>{const bt=e.target.closest('.tk-st [data-ls]');if(!bt)return;const k=bt.dataset.ls,d=bt.dataset.d;stop();
    const go=()=>{const b2=$('lset').querySelector('.tk-st [data-ls="'+k+'"][data-d="'+d+'"]');if(!b2)return stop();b2.click();n++;t=setTimeout(go,n<6?140:n<20?70:35)};t=setTimeout(go,420)});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>$('lset').addEventListener(ev,stop));$('lsheet').addEventListener('close',stop)}
function lsDefault(k){const o=LS,r=o.rec;
  if(k==='dose')return r?r.dose:15;if(k==='water')return r?r.water:Math.round((o.dose||15)*16);if(k==='temp')return r&&r.temp?r.temp:93;return null}
$('lset').addEventListener('click',e=>{const bt=e.target.closest('[data-ls]');if(!bt)return;const k=bt.dataset.ls,d=+bt.dataset.d,o=LS;
  if(k==='grind'){if(!o.g)o.g=MYG[0];const G=GRINDERS[o.g];if(!G)return;if(o.c==null){const sf=settingFor(o.g,o.b||(o.rec&&o.rec.b)||'v60',o.rec&&o.rec.off||0);o.c=sf!=null?Math.round(sf):Math.round(((G.min||0)+(G.max||100))/2)}else o.c=clamp(o.c+d,G.min||0,G.max||400)}
  else if(o[k]==null){o[k]=lsDefault(k);if(k==='dose'&&o.water==null)o.water=lsDefault('water');if(k==='water'&&o.dose==null)o.dose=Math.max(1,Math.round(o.water/16*2)/2)}
  else{const st={dose:.5,water:10,temp:1}[k],lim={dose:[1,100],water:[10,2000],temp:[1,100]}[k];o[k]=clamp(Math.round((o[k]+d*st)/st)*st,lim[0],lim[1])}
  lsWrite();drawLSet();{const v=$('lset').querySelector('.tk-st .ls-v');if(v&&!RM())v.classList.add('bump')}});
$('lset').addEventListener('change',e=>{const t=e.target,o=LS;
  if(t.id==='ls-b'){o.b=t.value||null;if(o.rec&&o.b&&o.rec.b!==o.b&&(BREWERS[o.rec.b]||{}).of!==o.b)o.rec=null}
  else if(t.id==='ls-r'){const r=t.value===''?null:RECIPES[+t.value];o.rec=r;if(r){o.b=r.b;o.dose=o.dose||r.dose;o.water=o.water||r.water;o.temp=o.temp||r.temp||null}}
  else if(t.id==='ls-g'){o.g=t.value;o.c=null}
  else if(t.id==='ls-x')o.extra=t.value.trim().replace(/\s*,\s*$/,'');else return;
  lsWrite();drawLSet()});
function renderPred(){const v=$('l-pred').value.trim(),el=$('l-predshow');el.hidden=!v;setHTML(el,v?'The dial-in expected <b>'+esc(v)+'</b>':'')}
$('l-coffee').addEventListener('input',()=>{const nm=$('l-coffee').value.trim();$('l-howq').textContent=nm?'How was your '+nm+'?':'How was it?'});
function editBrew(l){LEDIT=l.id;LBEAN=(l.snap&&l.snap.bean&&l.snap.bean.id)||l.beanId||null;$('l-coffee').value=l.coffee||'';$('l-settings').value=l.settings||'';$('l-pred').value=l.pred||'';$('l-notes').value=l.notes||'';
  $('l-settings').dataset.brewer=l.brewer||'';STAR=+l.stars||0;LTASTE=TASTEW[l.taste]?l.taste:null;renderLTaste();LFL=flOf(l).map(x=>Array.isArray(x)?x.slice():x);LFLX=Array.isArray(l.flx)?l.flx.filter(x=>typeof x==='string').slice(0,12):[];renderStars();renderFlForm();renderLBean();renderPred();
  $('l-editing').hidden=false;$('l-editing').textContent='Editing \u201c'+(l.coffee||'Untitled')+'\u201d from '+fmtDate(l);$('l-savel').textContent='Update entry';$('l-cancel').hidden=false;
  openLogForm(false);setTimeout(()=>$('l-coffee').focus({preventScroll:true}),350)}
// The form is folded away under its button until you log or edit a brew (folded, the page doesn't draw it at all).
var LSH_OPEN=false;
function logFormFresh(){renderLBean();renderPred();renderFlForm();renderLTaste()}
// Log a brew is a sheet of its own (as Add a coffee is): it slides up over the log, and closing it (the ×, back, Escape)
// folds the form away again.
function openLogForm(focus){const f=$('l-form'),b=$('l-new'),d=$('lsheet');if(f.hidden)logFormFresh();f.hidden=false;b.setAttribute('aria-expanded','true');
  setTxt($('lsh-title'),LEDIT?'Edit brew':'Log a brew');lfOpenParts();if(d&&(!d.open||d.classList.contains('closing')))showDlg(d);
  requestAnimationFrame(()=>{if(focus){const c=$('l-coffee-f').hidden?null:$('l-coffee');if(c)setTimeout(()=>c.focus({preventScroll:true}),350)}})}
function closeLogForm(){const f=$('l-form'),b=$('l-new'),d=$('lsheet');if(f.hidden&&!(d&&d.open))return;f.hidden=true;b.setAttribute('aria-expanded','false');if(d&&d.open&&!d.classList.contains('closing'))d.close()}
$('lsheet').addEventListener('close',()=>{const f=$('l-form');if(!f.hidden){f.hidden=true;$('l-new').setAttribute('aria-expanded','false');if(LEDIT)endEdit()}});
$('lsh-x').onclick=()=>{if(LEDIT)endEdit();closeLogForm()};
// The parts that fold: the settings tiles (open when there's nothing to sum up yet), the full notes field, your note.
function lfOpenParts(){}
// How it tasted, as the timer asks it: one tap.
// How it tasted, on the brewing compass: sour and bitter either side, weak above, strong below, balanced in the middle.
// Each point says what to try next time.
const LTIP={sour:'Sour or thin: grind a little finer, or brew a little hotter, next time.',bitter:'Bitter or dry: grind a little coarser, or brew a little cooler, next time.',
  weak:'Watery: use a little more coffee next time.',strong:'Heavy: add a little more water next time.',good:'Balanced. Keep this recipe.'};
function renderLTaste(){setHTML($('l-tt'),'<i class="cp-ax cp-x" aria-hidden="true"></i><i class="cp-ax cp-y" aria-hidden="true"></i>'+['weak','sour','good','bitter','strong'].map(k=>'<button type="button" class="cp-b cp-'+k+'" data-ltt="'+k+'" aria-pressed="'+(LTASTE===k)+'"><i aria-hidden="true"></i><span>'+TASTEW[k]+'</span></button>').join(''));
  const t=$('l-ttip');if(t){t.hidden=!LTASTE;setTxt(t,LTASTE?LTIP[LTASTE]:'')}}
$('l-tt').onclick=e=>{const b=e.target.closest('[data-ltt]');if(!b)return;LTASTE=LTASTE===b.dataset.ltt?null:b.dataset.ltt;renderLTaste()};
$('l-new').onclick=()=>openLogForm(true);
$('l-sharebtn').onclick=()=>{LSH_OPEN=!LSH_OPEN;renderShare();if(LSH_OPEN&&!RM())replay($('l-share'),'l-unfold')};
function endEdit(){LEDIT=null;LBEAN=null;LFIELDS.forEach(id=>$(id).value='');delete $('l-settings').dataset.brewer;STAR=0;LTASTE=null;LFL=[];LFLX=[];renderStars();renderFlForm();renderLBean();renderPred();
  $('l-editing').hidden=true;$('l-savel').textContent='Save to my log';$('l-cancel').hidden=true;closeLogForm()}
// The Brew tab's last-brew card: your latest result, shared in one tap, and the way into the whole log.
function renderLastBrew(){const el=$('lastbrew');if(!el)return;const l=LOG.find(x=>x&&(!x.by||x.by===ME));
  // Before your first brew the card is a way in: pick a recipe, and the page dials it in for your coffee.
  if(!l){el.hidden=false;el.classList.remove('has-bean');if(setHTML(el,'<div class="lb-photo" aria-hidden="true"><span class="lb-ph">'+(()=>{try{return LATTE_SVG}catch(e){return ''}})()+'</span></div>'+
      '<div class="lb-glass"><button type="button" class="lb-open" id="lb-open"><span class="lb-tx"><small>Start here</small><b>Your first brew</b><span class="lb-how">Pick a recipe and it’s tuned to your coffee</span></span></button>'+
      '<button type="button" class="lb-play" id="lb-start" aria-label="Pick a recipe" title="Pick a recipe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg></button></div>'))
      $('lb-open').onclick=$('lb-start').onclick=()=>goTab('recipes');
    return}
  const st=clamp(Math.round(+l.stars||0),0,5),n=LOG.length;el.hidden=false;
  // The full coffee name, then how it was brewed in one line, with the bag's picture when the brew is tied to one.
  const q=typeof parseSettings==='function'?parseSettings(l.settings||''):{},bk=CANONB((l.snap&&l.snap.b)||l.brewer||''),bean=logBean(l);
  const how=[BREWERS[bk]?famName(bk):(q.brewer||''),(l.snap&&l.snap.dose)||q.dose?((l.snap&&l.snap.dose)||q.dose)+' g'+(q.water?' : '+q.water+' g':''):'',q.temp?q.temp+'°C':''].filter(Boolean);
  // The bag's photo fills the card (or a drawn cup when the brew isn't tied to a bag); the coffee and how it was
  // brewed sit on frosted glass at its foot, with Brew it again as a round play button.
  const ag=againPlan(l);
  const fresh=setHTML(el,'<div class="lb-photo" aria-hidden="true">'+(bean?beanPic(bean,'hero'):'<span class="lb-ph">'+(()=>{try{return LATTE_SVG}catch(e){return ''}})()+'</span>')+'</div>'+
    '<div class="lb-glass"><button type="button" class="lb-open" id="lb-open" aria-label="Open your brew log">'+
    '<span class="lb-tx"><small>Your last brew · '+esc(fmtDate(l))+'</small><b>'+esc(l.coffee||'A brew')+'</b>'+(how.length?'<span class="lb-how">'+esc(how.join(' · '))+'</span>':'')+
    (st?'<i class="st" role="img" aria-label="'+st+' of 5 beans">'+beanRate(st)+'</i>':'')+'</span></button></div>'+
    icoBtn('share','id="lb-share"','Share this brew')+
    // Its two ways on, as pills like the shortcuts above: brew it again in one tap (the timer opens at these settings,
    // with what the last taste asked for changed), or the whole log.
    '<div class="lb-row">'+(ag?'<button type="button" class="lb-pill go" id="lb-again" aria-label="Brew it again"><span class="lb-w"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></span><span>Brew again</span></button>':'')+
    '<button type="button" class="lb-pill" id="lb-all"><span class="lb-w"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6.5h10M9 12h10M9 17.5h10M4.8 6.5h.01M4.8 12h.01M4.8 17.5h.01"/></svg></span><span>All '+n+' brew'+(n===1?'':'s')+'</span></button></div>');
  el.classList.toggle('has-bean',!!bean);
  if(fresh&&bean&&typeof hydrateImgs==='function')hydrateImgs(el);
  $('lb-open').onclick=$('lb-all').onclick=()=>goTab('log');$('lb-share').onclick=()=>openShare(logEntryDoc(l));{const ag=$('lb-again');if(ag)ag.onclick=()=>brewAgain(l)}}
/* ---------- The list of brews: search, filters, sort, and each brew as a card ---------- */
let LF=Object.assign({q:'',who:[],min:0,sort:'new'},VW_KEEP?load('bb-logfilter',{}):{});LF.q='';if(!Array.isArray(LF.who))LF.who=LF.who&&LF.who!=='all'?[LF.who]:[];
// The log's other filters: coffee, origin, region, brewer, recipe, how it tasted (any picked), and a period.
for(const k of ['coffee','origin','region','brewer','recipe','taste'])if(!Array.isArray(LF[k]))LF[k]=[];if(typeof LF.period!=='string')LF.period='';
const LOG_SORTS=[['new','Newest'],['old','Oldest'],['top','Highest rated'],['az','Coffee A–Z']];
const LI={book:'M6 3.5h11.5a1 1 0 0 1 1 1v15a1 1 0 0 1-1 1H6a1.5 1.5 0 0 1-1.5-1.5v-14A1.5 1.5 0 0 1 6 3.5z M8.5 3.5v17 M11.5 8h4.5 M11.5 11.5h3',lock:'M7.5 11V8a4.5 4.5 0 0 1 9 0v3 M5.5 11h13v9.5h-13z M12 15v2',unlock:'M7.5 11V8a4.5 4.5 0 0 1 8.7-1.6 M5.5 11h13v9.5h-13z M12 15v2',dice:'M5.5 4h13a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z M8.6 8.6h.01 M15.4 8.6h.01 M12 12h.01 M8.6 15.4h.01 M15.4 15.4h.01',phone:'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M11 18h2',again:'M8 5v14l11-7z',share:'M12 4v11 M7.5 8.5L12 4l4.5 4.5 M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5',edit:'M4 20h4L19 9l-4-4L4 16z M13.5 6.5l4 4',del:'M5 7h14 M10 7V4.8h4V7 M7 7l.8 12.2a1.6 1.6 0 0 0 1.6 1.5h5.2a1.6 1.6 0 0 0 1.6-1.5L17 7',search:'M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14z M20 20l-4-4',plus:'M12 5v14 M5 12h14',dl:'M12 4v11 M7.5 10.5L12 15l4.5-4.5 M5 19.5h14',ul:'M12 15V4 M7.5 8.5L12 4l4.5 4.5 M5 19.5h14',mark:'M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z',log:'M6 4h11a1 1 0 0 1 1 1v15H8a2 2 0 0 1-2-2z M12 8v6 M9 11h6',cam:'M4 8h3l2-2.5h6L17 8h3v11H4z M12 10.5a3 3 0 1 0 0 6a3 3 0 1 0 0-6z',reset:'M4 12a8 8 0 1 0 2.3-5.6 M4 4v5h5',swap:'M7 7h13 M16 3l4 4-4 4 M17 17H4 M8 13l-4 4 4 4',cmp:'M9 4H5v16h4 M15 4h4v16h-4 M12 2v20',bulb:'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z',open:'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',x:'M6 6l12 12 M18 6L6 18',minus:'M5 12h14',chev:'M9 6l6 6-6 6',bag:'M6 8h12l-1.2 12H7.2z M9 8V6.5a3 3 0 0 1 6 0V8',gift:'M4 11h16v9H4z M3 7.5h18V11H3z M12 7.5V20 M12 7.5C10.5 4 7 4 7 6s3 1.5 5 1.5 M12 7.5C13.5 4 17 4 17 6s-3 1.5-5 1.5',store:'M4 10l1.5-5h13L20 10 M5 10v9h14v-9 M4 10a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0 M10 19v-4h4v4',wheel:'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17z M12 3.5v8.5l7.4 4.2M12 12l-7.4 4.2',sweep:'M20 4l-8.5 8.5 M13.5 14.5l-4-4-2.5 1.5c-1.5 1-3 3.5-3.5 8.5 5-.5 7.5-2 8.5-3.5z M7 17l2-2',ice:'M12 3v18 M4.2 7.5l15.6 9 M4.2 16.5l15.6-9 M9.5 4.5L12 7l2.5-2.5 M9.5 19.5L12 17l2.5 2.5',info:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0z M12 11v5 M12 8h.01',ok:'M5 12.5l4.5 4.5L19 7.5',flag:'M5 21V4 M5 4h12l-2.5 4 2.5 4H5',timer:'M12 9v4l2.5 1.5 M9.5 2.5h5 M12 21a8 8 0 1 0 0-16a8 8 0 1 0 0 16z',scan:'M4 8V6a2 2 0 0 1 2-2h2 M16 4h2a2 2 0 0 1 2 2v2 M20 16v2a2 2 0 0 1-2 2h-2 M8 20H6a2 2 0 0 1-2-2v-2 M12 8.5c2 0 3.5 1.6 3.5 3.5S14 15.5 12 15.5 8.5 14 8.5 12 10 8.5 12 8.5z',cup:'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 10h2a2 2 0 0 1 0 4h-2 M9 3v3 M12 3v3'};
// Every action is a round icon (adding, filtering, sharing, deleting…): what it does is its label, read out and shown on
// hover, not a word on the button. A form's own Save keeps its word. cls: 'main' for the one to press, 'danger' to delete.
// A labelled pill (an icon and a word) for an action an icon alone wouldn't make clear.
// Buttons draw things (a timer, a cup, a pencil…) from the solid set; plain action marks (plus, arrows, close, share) stay lines.
const BTN_SX={timer:'stopwatch',cup:'cup',edit:'pencil',del:'trash',bulb:'bulb',ice:'cube',bag:'bag',book:'book',store:'store',info:'info',flag:'flag',cam:'camera',wheel:'wheel',phone:'phone',scan:'scan'};
function bIc(k){try{if(k==='cmp'&&typeof GXI!=='undefined')return GXI.cmp;const x=BTN_SX[k];if(x&&SXI[x])return SXI[x]}catch(e){}return lIc(k)}
function pbtn(k,attrs,label,cls){return '<button type="button" class="pbtn'+(cls?' '+cls:'')+'" '+(attrs||'')+'>'+bIc(k)+'<span>'+esc(label)+'</span></button>'}
function ib(k,attrs,label,cls){return '<button type="button" class="ib'+(cls?' '+cls:'')+'" '+(attrs||'')+' aria-label="'+esc(label)+'" title="'+esc(label)+'">'+bIc(k)+'</button>'}
LI.auto='M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9z M18.5 15l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z';
LI.banner='M3.5 5.5h17v13h-17z M3.5 15.5l5-4.5 4 3.5 3-2.5 5 4 M15.5 9.2h.01';
// A taste note as a pill: a petal in its flavour family's colour on a small disc, then the note (capitalised). One
// look wherever notes are listed (processes, roasteries, the year, the pickers, the wheel's search).
const NP_PET='<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 6c13 9 20 20 20 29a20 20 0 0 1-40 0c0-9 7-20 20-29z"/></svg>';
const npD=c=>'<i class="np-d" style="--nc:'+(c||'#9AA0A8')+'" aria-hidden="true">'+NP_PET+'</i>';
// A note's family colour, or '' for a word that isn't a flavour (clean, juicy…).
// (Asked inside try: a page drawn as the app starts, before the flavour list's script has run, met it not yet defined,
// and even typeof throws on a const not yet set up: opening the app on Map or Varieties stopped its start-up.)
const npFam=n=>{let c='';try{c=tnColor(String(n))}catch(e){}return c&&c!=='#9AA0A8'?c:''};
const npCol=n=>npFam(n)||'#9AA0A8';
const npCap=s=>String(s).replace(/^./,c=>c.toUpperCase());
const npill=(n,c,cls)=>'<span class="npill'+(cls?' '+cls:'')+'">'+npD(c||npCol(n))+esc(npCap(n))+'</span>';
const lIc=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+LI[k]+'"/></svg>';
const lHue=n=>{let h=0;for(const c of String(n))h=(h*31+c.charCodeAt(0))%360;return h};
const lWho=l=>l.by&&l.by!==ME?l.by:'me';
// What the card shows as pills: from the dial-in's snapshot when there is one, otherwise read back from the settings line.
function logPills(l){const s=window.CARD_OK?okSnap(l.snap):null,out=[];
  if(s){if(s.rec){const rr=snapRecipe(s);out.push(['rec',rr?rr.name:s.rec+' (no longer in the app)'])}if(s.b)out.push(['brew',BREWERS[s.b].name]);if(s.dose!=null&&s.water!=null)out.push(['dose',gfmt(s.dose)+' g : '+gfmt(s.water)+' g']);if(s.t!=null)out.push(['temp',s.t+'°C']);if(s.g&&s.c!=null)out.push(['grind',gname(s.g)+' '+dial(s.g,s.c)]);if(s.ra)out.push(['ratio','1:'+rr1(s.ra)]);return{pills:out,rest:''}}
  const q=parseSettings(l.settings||''),B=BREWERS[l.brewer]||q.brewer;
  if(q.rec)out.push(['rec',q.rec.name]);if(B)out.push(['brew',B.name]);if(q.dose&&q.water)out.push(['dose',gfmt(q.dose)+' g : '+gfmt(q.water)+' g']);if(q.temp)out.push(['temp',q.temp+'°C']);if(q.grind)out.push(['grind',q.grind.replace(' · ',' ')]);if(q.ratio)out.push(['ratio','1:'+rr1(q.ratio)]);
  return{pills:out,rest:out.length?q.rest:(l.settings||'')}}
// A brew's coffee: the one the dial-in picked, or for a brew logged by hand, the coffee in your gallery with that name.
// The coffee a brew was made with: by the bag it was linked to, else by its name. The name is matched loosely (case,
// accents, punctuation and the roaster's name aside, or one name inside the other when only one coffee fits), so a
// brew whose coffee was renamed, or typed a little differently, still shows its photo.
const lbNorm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// The same pieces as the finished brew card, used wherever a brew or a coffee is summed up: a row of small cells (a
// name over a value), and a two-part chip (the verdict, then what it's measured against; green when good).
function glanceHTML(cells,cls){cells=cells.filter(c=>c&&c[1]!=null&&c[1]!=='');return cells.length?'<span class="gl'+(cls?' '+cls:'')+'">'+cells.map(([l,v,on])=>'<span class="gl-c'+(on?' on':'')+'"><small>'+esc(l)+'</small><b>'+esc(String(v))+'</b></span>').join('')+'</span>':''}
function duoHTML(l,r,ok,cls){return '<span class="duo'+(ok?' ok':'')+(cls?' '+cls:'')+'"><span class="duo-l">'+l+'</span><span class="duo-r">'+r+'</span></span>'}
// A logged brew's settings as cells: coffee, water, grind and heat.
function brewGlance(l){const s=l&&l.snap&&typeof smSnap==='function'?smSnap(l):null;if(!s)return'';
  const c=[s.dose?['Coffee',gfmt(s.dose)+' g']:null,s.water?['Water',gfmt(s.water)+' g']:null,s.g&&s.c!=null&&GRINDERS[s.g]?[gname(s.g),dial(s.g,s.c)]:null,s.t?['Heat',s.t+'°C']:null].filter(Boolean);
  return c.length>=2?glanceHTML(c):''}
function logBean(l){if(!window.BEANS_OK)return null;const sb=l.snap&&typeof l.snap==='object'&&l.snap.bean,
    id=(sb&&typeof sb.id==='string'&&sb.id)||(typeof l.beanId==='string'&&l.beanId);if(id){const b=beanById(id);if(b)return b}
  const n=lbNorm(l.coffee||(sb&&sb.name));if(!n)return null;
  const t=b=>lbNorm(beanTitle(b)),r=b=>lbNorm((b.roaster||'')+' '+beanTitle(b));
  const ex=BEANS.find(b=>t(b)===n||r(b)===n);if(ex)return ex;
  if(n.length<6)return null;const near=BEANS.filter(b=>{const x=t(b);return x.length>=6&&(x.includes(n)||n.includes(x))});return near.length===1?near[0]:null}
function logThumb(l){const b=logBean(l);
  if(b)return beanPic(b,'xs');const n=(l.coffee||'?').trim(),h=lHue(n);return '<span class="le-init" style="--h:'+h+'">'+esc(n.charAt(0).toUpperCase()||'?')+'</span>'}
function logGroup(l){const d=new Date(l.ts||Date.parse(l.date));if(isNaN(d))return'Earlier';const t=new Date();t.setHours(0,0,0,0);const dd=new Date(d);dd.setHours(0,0,0,0);const n=Math.round((t-dd)/864e5);
  return n<=0?'Today':n===1?'Yesterday':n<7?'This week':n<14?'Last week':d.getFullYear()===t.getFullYear()?new Intl.DateTimeFormat(undefined,{month:'long'}).format(d):new Intl.DateTimeFormat(undefined,{month:'long',year:'numeric'}).format(d)}
// The bag's photo leads each brew. Your own brews carry just the date; a teammate's brew says whose it is, by name.
function logEntryHTML(l,i){const ag=againPlan(l),st=clamp(Math.round(+l.stars||0),0,5),gl=brewGlance(l),lp=logPills(l),rest=lp.rest,pills=gl?lp.pills.filter(([k])=>k==='rec'||k==='brew'):lp.pills,who=GROUP&&l.by&&!(window.BEANS_OK?isMine(l):l.by===ME)?l.by:'';
  const rate=st?'<span class="le-stars" role="img" aria-label="'+st+' of 5 beans, '+STARW[st]+'">'+beanRate(st)+'<b>'+st+'</b></span>':'<span class="le-stars none">Not rated</span>';
  return '<article class="logentry le2'+(l.id&&l.id===JUST_SAVED?' just-saved':'')+'"><div class="le-top">'+logThumb(l)+'<div class="le-tt"><b>'+esc(l.coffee||'Untitled')+'</b><div class="le-sub"><span class="le-meta">'+(l===LBEST?'<span class="le-bestb">'+TROPHY_SVG+'Best brew</span>':'')+(who?'<span class="le-who">'+esc(who)+'</span><span aria-hidden="true">·</span>':'')+esc(fmtDate(l))+(l.edited?' · edited':'')+'</span>'+rate+'</div></div></div>'+
    (pills.length?'<div class="le-pills">'+pills.map(([k,t])=>'<span class="le-pill k-'+k+(t.length>17?' wide':'')+'">'+(LSI[k==='ratio'?'water':k]?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+LSI[k==='ratio'?'water':k]+'"/></svg>':'')+esc(t)+'</span>').join('')+'</div>':'')+
    gl+(rest?'<p class="le-rest">'+esc(rest)+'</p>':'')+(l.pred||TASTEW[l.taste]?'<div class="le-pred le-hw">'+[TASTEW[l.taste]?'<span class="le-hwt" style="--tc:'+(FTASTE_C[l.taste]||'var(--accent)')+'"><small>Tasted</small><b><i class="le-hwd" aria-hidden="true"></i>'+esc(TASTEW[l.taste])+'</b></span>':'',l.pred?'<span class="le-hwt"><small>Expected</small><b>'+esc(l.pred)+'</b></span>':''].filter(Boolean).join('')+'</div>':'')+chgLine(l)+(l.notes?'<blockquote class="le-notes">'+esc(l.notes)+'</blockquote>':'')+flEntry(l,i)+
    // The foot as the timer's dock: Brew again as a cream pill with its play disc and the recipe, share and edit as round
    // buttons beside it; flavours, compare and delete as small pills under it.
    '<div class="le-act"><div class="le-dock">'+(ag?'<button type="button" class="le-again le-go" data-again="'+i+'" aria-label="Brew this again"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></i><span><b>Brew again</b>'+((lp.pills.find(([k])=>k==='rec')||lp.pills.find(([k])=>k==='brew')||[])[1]?'<small>'+esc((lp.pills.find(([k])=>k==='rec')||lp.pills.find(([k])=>k==='brew'))[1])+'</small>':'')+'</span></button>':'')+
      ib('share','data-lshare="'+i+'"','Share this brew','dk')+(canEdit(l)?ib('edit','data-edit="'+i+'"','Edit this brew','dk'):'')+'</div>'+
    '<div class="le-acts">'+(flOf(l).length?'':lchip('wheel','data-fledit="'+i+'"','Flavours','Add flavour notes'))+(LOG.length>1?lchip('cmp','data-lcmp="'+i+'"','Compare','Compare with another brew'):'')+lchip('del','data-del="'+i+'"','Delete','Delete this brew')+'</div></div></article>'}
function lchip(k,attrs,t,label){return '<button type="button" class="le-chip k-'+k+'" '+attrs+' aria-label="'+esc(label)+'"><i aria-hidden="true">'+lIc(k)+'</i>'+esc(t)+'</button>'}
/* Two brews side by side, as two recipes are compared: pick one brew, then another (the same coffee first), and every
   setting, the taste and the rating line up, with what changed between them at the top. */
function brewFacts(l){const s=window.CARD_OK?okSnap(l.snap):null,f={};
  if(s){const rr=s.rec?snapRecipe(s):null;f.rec=rr?rr.name:s.rec||'';f.brewer=s.b&&BREWERS[s.b]?BREWERS[s.b].name:'';f.dose=s.dose;f.water=s.water;f.temp=s.t;f.grind=s.g&&s.c!=null?gname(s.g)+' '+dial(s.g,s.c):'';f.ratio=s.ra||(s.dose&&s.water?s.water/s.dose:null)}
  else{const q=parseSettings(l.settings||''),B=BREWERS[l.brewer]||q.brewer;f.rec=q.rec?q.rec.name:'';f.brewer=B?B.name:'';f.dose=q.dose;f.water=q.water;f.temp=q.temp;f.grind=q.grind?q.grind.replace(' · ',' '):'';f.ratio=q.ratio||(q.dose&&q.water?q.water/q.dose:null)}
  f.stars=clamp(Math.round(+l.stars||0),0,5);f.taste=TASTEW[l.taste]||'';f.fl=flOf(l).map(([id])=>(FW.byId[id]||{}).n).filter(Boolean);return f}
// Compare's head: the two coffees' colours blurred behind frosted glass, each brew on its plate with its letter (A on
// the left, B on the right), the coffee, when and its rating, "vs" between. Without B, an empty dashed plate.
function bchSide(l,k){if(!l)return '<div class="bc-card b bch-c q"><span class="bch-pl q"><i class="bc-mark b">B</i></span><b>Pick a brew</b><small>From the list below</small></div>';
  const st=brewFacts(l).stars;return '<div class="bc-card '+k+' bch-c"><span class="bch-pl"><span class="bch-in">'+logThumb(l)+'</span><i class="bc-mark '+k+'">'+k.toUpperCase()+'</i></span><b>'+esc(lCoffee(l))+'</b><small>'+esc(fmtDate(l))+'</small>'+
    (st?'<span class="lg-rt">'+beanSVG+st+'</span>':'')+'</div>'}
function bchHero(a,b,title){const c=l=>l&&lOrigin(l)?regCol(lOrigin(l)):'var(--accent)';
  return '<div class="bch-hero" style="--ga:'+c(a)+';--gb:'+c(b||a)+'"><span class="bch-blob a" aria-hidden="true"></span><span class="bch-blob b" aria-hidden="true"></span><span class="bch-blob c" aria-hidden="true"></span>'+
    '<div class="bch-glass"><h2 class="bch-k" id="vd-title">'+esc(title)+'</h2><div class="bc-pair bch-pair">'+bchSide(a,'a')+'<span class="bc-vs bch-vs" aria-hidden="true">vs</span>'+bchSide(b,'b')+'</div></div></div>'}
function openBrewPick(i){if(fromTap(()=>openBrewPickNow(i)))return;openBrewPickNow(i)}
function openBrewPickNow(i){const d=$('vd'),a=LOG[i];if(!a)return;let q='';const co=lCoffee(a).toLowerCase();
  // Under "Same coffee" the date leads (the name would repeat on every row); elsewhere the coffee does.
  const row=(k,same)=>{const l=LOG[k],f=brewFacts(l);return'<button type="button" class="rcp-row bcx-row" data-bcp="'+k+'" style="--rc:'+(lOrigin(l)?regCol(lOrigin(l)):'var(--accent)')+'"><span class="bcx-rp" aria-hidden="true">'+logThumb(l)+'</span><span class="bcx-rt"><b>'+esc(same?fmtDate(l):lCoffee(l))+'</b><small>'+esc([same?'':fmtDate(l),f.rec].filter(Boolean).join(' · '))+'</small></span>'+(f.stars?'<span class="lg-rt">'+beanSVG+f.stars+'</span>':'')+'</button>'};
  const rows=()=>{const ks=LOG.map((l,k)=>k).filter(k=>k!==i&&(!q||(lCoffee(LOG[k])+' '+brewFacts(LOG[k]).rec+' '+fmtDate(LOG[k])).toLowerCase().includes(q)));
    const same=ks.filter(k=>lCoffee(LOG[k]).toLowerCase()===co),rest=ks.filter(k=>lCoffee(LOG[k]).toLowerCase()!==co).slice(0,q?200:40);
    return(same.length?'<h3 class="rcp-h">Same coffee</h3>'+same.map(k=>row(k,true)).join(''):'')+(rest.length?'<h3 class="rcp-h">Other brews</h3>'+rest.map(k=>row(k,false)).join(''):'')+(!ks.length?'<p class="hint">No brew matches.</p>':'')};
  // The frosted head with your brew as A and an empty B; then search, and the brews to pick as plain lines (the same
  // coffee first), each with its plate, when, the recipe and its rating.
  $('vd-in').innerHTML='<div class="vd-head bf3-head solid"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
    '<div class="vd-body bf3 bcx bch">'+bchHero(a,null,'Compare with…')+
    '<input type="search" id="bcp-q" class="rh-q rcp-q" placeholder="Search your brews" aria-label="Search your brews" autocomplete="off"><div class="rcp-list bcx-list" id="bcp-list">'+rows()+'</div></div>';
  $('bcp-q').oninput=e=>{q=e.target.value.trim().toLowerCase();$('bcp-list').innerHTML=rows()};
  $('bcp-list').onclick=e=>{const b=e.target.closest('[data-bcp]');if(b)openBrewCompare(i,+b.dataset.bcp)};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
function openBrewCompare(i,j){const d=$('vd'),a=LOG[i],b=LOG[j];if(!a||!b)return;const A=brewFacts(a),B=brewFacts(b),g=v=>v!=null&&v!==''?gfmt(v)+' g':'';
  const ic=p=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"/></svg>',CUP='M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16',
    STAR='M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z';
  // Settings first (what you'd change next time), then how it came out.
  const rows=[['Recipe',LSI.rec,A.rec,B.rec],['Brewer',LSI.brew,A.brewer,B.brewer],['Grind',LSI.grind,A.grind,B.grind],['Coffee',LSI.dose,g(A.dose),g(B.dose)],['Water',LSI.water,g(A.water),g(B.water)],
    ['Ratio','M12 4v16 M8 20h8 M5 7h14 M5 7l-2.5 6a2.5 2.5 0 0 0 5 0z M19 7l-2.5 6a2.5 2.5 0 0 0 5 0z',A.ratio?'1:'+rr1(A.ratio):'',B.ratio?'1:'+rr1(B.ratio):''],['Water temp',LSI.temp,A.temp?A.temp+'°C':'',B.temp?B.temp+'°C':''],
    ['Tasted',CUP,A.taste,B.taste],['Rating',STAR,A.stars?A.stars+' of 5':'',B.stars?B.stars+' of 5':'']].filter(([,,x,y])=>x||y);
  // Changed: both brews say, differently. Noted on one only: the other brew didn't record it. Same: both say the same.
  const diff=rows.filter(([,,x,y])=>x&&y&&x!==y),one=rows.filter(([,,x,y])=>!x!==!y),same=rows.filter(([,,x,y])=>x===y);
  const val=(v,k)=>'<span class="bc-val '+k+(v?'':' none')+'">'+(v?esc(v):'Not noted')+'</span>';
  // The pair on the season's band: each brew on its plate with its letter, its coffee, when and its rating, "vs" between.
  const fl=(f,k)=>'<div class="bc-side"><span class="bc-mark sm '+k+'">'+k.toUpperCase()+'</span>'+(f.length?'<span class="bc-chips">'+f.map(x=>'<span>'+esc(x)+'</span>').join('')+'</span>':'<span class="bc-none">None noted</span>')+'</div>';
  const note=(l,k)=>'<div class="bc-side"><span class="bc-mark sm '+k+'">'+k.toUpperCase()+'</span>'+(l.notes?'<p>'+esc(l.notes)+'</p>':'<span class="bc-none">No notes</span>')+'</div>';
  // Head to head: the frosted head with both brews, then each setting as a line, A's value on the left, what it is in
  // the middle, B's on the right, and for a number, bars growing out from the middle (A's to the left, B's to the right).
  // What changed comes first and stands out; what stayed the same follows, quieter, one value in the middle.
  const num=v=>{if(!v)return null;const m=/1:(\d+(?:\.\d+)?)/.exec(v)||/(\d+(?:\.\d+)?)(?=\D*$)/.exec(v.replace(/ of 5$/,''));return m?+m[1]:null};
  const bars=(k,x,y)=>{if(!/^(Coffee|Water|Ratio|Water temp|Grind|Rating)$/.test(k))return '';const p=num(x),q=num(y);if(p==null||q==null)return '';const mx=k==='Rating'?5:Math.max(p,q)||1;
    return '<span class="bch-bars" aria-hidden="true"><span class="bch-half a"><i style="width:'+Math.max(6,p/mx*100).toFixed(0)+'%"></i></span><span class="bch-half b"><i style="width:'+Math.max(6,q/mx*100).toFixed(0)+'%"></i></span></span>'};
  const bub=(l,k)=>{const f=flOf(l).filter(([id])=>FW.byId[id]);return '<div class="bch-flc '+k+'"><i class="bc-mark '+k+'">'+k.toUpperCase()+'</i>'+(f.length?'<div class="bch-bubs">'+f.map(([id,v])=>{const n=FW.byId[id];return n?'<span class="bch-bub" style="--bc:'+n.c+';--bs:'+(52+(+v||1)*12)+'px">'+esc(n.n)+'</span>':''}).join('')+'</div>':'<span class="bc-none">None noted</span>')+'</div>'};
  $('vd-in').innerHTML='<div class="vd-head bf3-head solid"><button type="button" class="vd-close raf-back" id="bc-back" aria-label="Pick another brew">'+RO_I(RO_BACK)+'</button><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button></div>'+
    '<div class="vd-body bf3 bcx bch bc">'+bchHero(a,b,'Two brews')+
      '<section class="bcx-sec"><h3 class="bc-h">'+(diff.length?'What changed':'Nothing changed')+'</h3>'+
      (diff.length?'<div class="bc-list">'+diff.map(([k,p,x,y])=>'<div class="bc-row"><span class="bc-two">'+val(x,'a')+val(y,'b')+'</span><span class="bc-k">'+ic(p)+'<span>'+esc(k)+'</span></span>'+bars(k,x,y)+'</div>').join('')+'</div>'
        :'<p class="bc-none">'+(one.length?'Nothing both brews noted differs.':'The same settings: any difference came from the coffee or the day.')+'</p>')+'</section>'+
      (one.length?'<section class="bcx-sec"><h3 class="bc-h">Noted on one only</h3><div class="bc-same bch-lines">'+one.map(([k,p,x,y])=>'<span class="'+(x?'a':'b')+'"><i class="bc-mark sm '+(x?'a':'b')+'">'+(x?'A':'B')+'</i><em>'+esc(k)+'</em><b>'+esc(x||y)+'</b></span>').join('')+'</div></section>':'')+
      (same.length?'<section class="bcx-sec"><h3 class="bc-h">Same in both</h3><div class="bc-same bch-lines">'+same.map(([k,p,x])=>'<span>'+ic(p)+'<em>'+esc(k)+'</em><b>'+esc(x)+'</b></span>').join('')+'</div></section>':'')+
      // Flavours as the share card's bubbles: each in its family's colour, larger the stronger it was, A's on the left and
      // B's on the right. Notes as pull quotes, a large quote mark in the brew's colour.
      (flOf(a).some(([id])=>FW.byId[id])||flOf(b).some(([id])=>FW.byId[id])?'<section class="bcx-sec"><h3 class="bc-h">Flavours</h3><div class="bch-fl">'+bub(a,'a')+bub(b,'b')+'</div></section>':'')+
      (a.notes||b.notes?'<section class="bcx-sec"><h3 class="bc-h">Notes</h3>'+[a,b].map((l,n)=>{const k=n?'b':'a';return l.notes?'<blockquote class="bch-q '+k+'"><i class="bc-mark '+k+'">'+k.toUpperCase()+'</i><p>'+esc(l.notes)+'</p></blockquote>':'<p class="bch-qn"><i class="bc-mark sm '+k+'">'+k.toUpperCase()+'</i>No notes</p>'}).join('')+'</section>':'')+'</div>';
  $('bc-back').onclick=()=>openBrewPickNow(i);$('vd-x').onclick=()=>d.close();if(!d.open)showDlg(d);d.scrollTop=0}
// Search, then a filter and a sort button, as on Recipes: each opens a sheet. A dot on the filter says one is on.
let LLN=0;const saveLF=()=>save('bb-logfilter',{min:LF.min,who:LF.who,sort:LF.sort,coffee:LF.coffee,origin:LF.origin,region:LF.region,brewer:LF.brewer,recipe:LF.recipe,taste:LF.taste,period:LF.period});
// What each brew is, for the filters and the groups: its coffee, that coffee's origin and region, the brewer, the recipe.
const lCoffee=l=>String(l.coffee||'').trim()||'Untitled';
const lOrigin=l=>{const b=logBean(l);return b&&b.origin&&b.origin!=='blend'?b.origin:''};
const lRegion=l=>{const o=lOrigin(l),a=o&&ALLO()[o];return a&&REG[a.reg]?a.reg:''};
const lBrewer=l=>{const k=l.brewer||l.snap&&l.snap.b||'';return k&&BREWERS[CANONB(k)]?CANONB(k):''};
const lRecipe=l=>String(l.snap&&l.snap.rec||String(l.settings||'').split(',')[0]||'').trim();
const LF_PER=[['','All time'],['30','Last 30 days'],['90','Last 3 months'],['365','Last year']];
const lfOn=()=>[LF.coffee,LF.origin,LF.region,LF.brewer,LF.recipe,LF.taste,LF.who].reduce((n,a)=>n+(a.length?1:0),0)+(LF.min?1:0)+(LF.period?1:0);
const lfName=()=>{const n=lfOn();return !n?'All brews':n===1?[LF.min?(LF.min===5?'5 beans':LF.min+' beans and up'):'',LF.who.length?selName(LF.who,w=>w==='me'?'Me':w,''):'',selName(LF.coffee,x=>x,''),selName(LF.origin,originName,''),selName(LF.region,r=>(REG[r]||{}).name||r,''),selName(LF.brewer,b=>(BREWERS[b]||{}).name||b,''),selName(LF.recipe,x=>x,''),selName(LF.taste,t=>TASTEW[t]||t,''),LF.period?(LF_PER.find(p=>p[0]===LF.period)||['',''])[1]:''].find(Boolean):n+' filters'};
// A brew shows when it has the rating, is by one of the picked people (none picked: anyone) and matches the search.
const lfKeep=l=>{const q=LF.q.trim().toLowerCase();return (+l.stars||0)>=LF.min&&inSel(LF.who,lWho(l))&&inSel(LF.coffee,lCoffee(l))&&inSel(LF.brewer,lBrewer(l))&&inSel(LF.recipe,lRecipe(l))&&inSel(LF.taste,l.taste||'')&&
  (!LF.period||(l.ts||Date.parse(l.date)||0)>=Date.now()-(+LF.period)*864e5)&&inSel(LF.origin,lOrigin(l))&&inSel(LF.region,lRegion(l))&&
  (!q||[l.coffee,l.settings,l.notes,l.by,flText(flOf(l)),lOrigin(l)&&originName(lOrigin(l)),lBrewer(l)&&BREWERS[lBrewer(l)].name].join(' ').toLowerCase().includes(q))};
function renderLogFilter(){const el=$('l-filter');if(!el)return;el.hidden=LOG.length<2;if(el.hidden)return;
  // The filter and sort buttons sit on the History line (with download), the search under it.
  if(!$('lf-q'))el.innerHTML=ltHTML('lf',{q:{id:'lf-q',ph:'Search your brews',label:'Search your brews: coffee, recipe or notes',value:LF.q}});
  for(const [id,ic] of [['lf-f',SXI.sliders],['lf-s',SXI.sortd]]){const b=$(id);if(b&&b.hidden){b.innerHTML=ic;b.hidden=false}}{const n=$('l-hn');const t=LOG.length+' brew'+(LOG.length===1?'':'s');if(n&&n.textContent!==t)n.textContent=t}
  ltSync('lf',{on:lfOn()>0,filter:lfName(),sort:LOG_SORTS.find(x=>x[0]===LF.sort)[1]})}
// The filter sheet: rating and period, then what you brewed (coffee, its origin and region), how (brewer, recipe), how
// it tasted, and who (a shared log). A section shows only when there's a choice to make; the most brewed come first.
function openLogFilter(){const tally=f=>{const m=new Map();for(const l of LOG){const v=f(l);if(v)m.set(v,(m.get(v)||0)+1)}return[...m].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0])))};
  const multi=(h,key,f,name,max)=>{const t=tally(f);return t.length>1?{h,key,multi:true,chips:1,opts:t.slice(0,max||40).map(([v,n])=>[v,name(v)+' · '+n])}:null};
  openChoices({title:'Filter brews',one:'brew',get:k=>LF[k],set:(k,v)=>{LF[k]=k==='min'?+v:v},render:()=>{saveLF();renderLogList()},count:()=>LOG.filter(lfKeep).length,
  secs:()=>{const people=GROUP?[...new Set(LOG.map(lWho))]:[];const dot=c=>'<i class="cs-dot" style="--dc:'+c+'"></i>',co=new Map();for(const l of LOG){const k=lCoffee(l);if(!co.has(k))co.set(k,lOrigin(l))}
    const w=(x,ic,icon)=>x?Object.assign(x,{ic,icon}):null,STAR='M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z';
    return [{h:'Rating',key:'min',chips:1,ic:STAR,icon:v=>+v?beanSVG:'',opts:[[0,'All brews'],[4,'4 beans and up'],[5,'5 beans']]},
    {h:'When',key:'period',chips:1,ic:'M5 6h14v14H5z M5 10h14 M9 4v4 M15 4v4',opts:LF_PER},
    w(multi('Coffee','coffee',lCoffee,x=>x,60),LSI.dose,v=>dot(co.get(v)?regCol(co.get(v)):'var(--accent)')),
    w(multi('Origin','origin',lOrigin,originName),'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',v=>'<span class="cs-fl">'+flagOf(v)+'</span>'),
    w(multi('Region','region',lRegion,r=>(REG[r]||{}).name||r),'M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z M12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',v=>dot((REG[v]||{}).color||'var(--accent)')),
    w(multi('Brewer','brewer',lBrewer,b=>BREWERS[b].name),LSI.brew,v=>BREWERS[v]?brewArt(v):''),w(multi('Recipe','recipe',lRecipe,x=>x,30),LSI.rec),
    w(multi('How it tasted','taste',l=>l.taste||'',t=>TASTEW[t]||t),'M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16',v=>FTASTE_C[v]?dot(FTASTE_C[v]):''),
    people.length>1?{h:'Brewed by',key:'who',multi:true,chips:1,ic:'M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8z M4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6',icon:v=>v==='all'?'':fgAv(v==='me'?'':v),opts:[['all','Everyone'],...people.map(p=>[p,p==='me'?'Me':p])]}:null]}})}
function openLogSort(){openChoices({title:'Sort brews',one:'brew',get:()=>LF.sort,set:(k,v)=>{LF.sort=v},render:()=>{saveLF();renderLogList()},count:()=>LOG.filter(lfKeep).length,secs:()=>[{key:'sort',opts:LOG_SORTS,icon:v=>'<svg viewBox="0 0 24 24"><path d="'+({new:'M12 7v5l3 2 M12 3a9 9 0 1 0 9 9 M21 4v5h-5',old:'M12 7v5l3 2 M12 3a9 9 0 1 1-9 9 M3 4v5h5',top:'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.3L12 16l-4.9 2.6 1.1-5.3-4-3.7 5.4-.6z',az:'M4 18l3.5-10 3.5 10 M5.2 14.5h4.6 M14 8h6l-6 10h6'}[v]||'')+'"/></svg>'}]})}
// The brew slider is only drawn while the Log page is open (or ahead of time, when the app is idle). A redraw asked
// for while it's hidden just marks it stale, so opening the app no longer builds every brew card twice.
let LOGL_STALE=true;
// A coffee's stack opens as a step of its own: back (the gesture, the button or the browser's) returns to the stacks,
// scrolled to where you were, instead of leaving the Brew log.
let LST_AT=null;
// Where the list starts is read before it's redrawn (the layout is still clean then, so reading it is free; after the
// redraw it made the browser lay the whole page out inside the tap).
function lstOpen(name){LST_AT={y:scrollY,name};try{history.pushState({lst:1},'',location.hash||'#log')}catch(e){}
  const L=$('l-list'),top=L?L.getBoundingClientRect().top+scrollY-(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ab-b'))||64)-12:0;
  LF.coffee=[name];saveLF();renderLogList();if(L&&scrollY>top)scrollTo(0,Math.max(0,top))}
function lstShut(){const at=LST_AT;LST_AT=null;LF.coffee=[];saveLF();
  const LL=$('l-list'),stk=LL&&LL.querySelector(':scope>.l-stk.parked'),pk=LST_PARK;LST_PARK=null;
  if(stk&&pk&&pk.gen===LLGEN&&NAV_AT<=pk.t){const d=LL.querySelector(':scope>.l-drl');if(d)d.remove();stk.classList.remove('parked');LLN=+stk.dataset.n||0;renderLogFilter()}
  else renderLogList();
  if(at){const el=[...document.querySelectorAll('#l-list [data-lstack]')].find(x=>x.dataset.lstack===at.name);scrollTo(0,at.y);if(el)el.focus({preventScroll:true})}}
// The button goes back through the step it opened with, so the browser's history stays in line with the page.
function lstLeave(){if(LST_AT&&history.state&&history.state.lst){try{history.back();return}catch(e){}}lstShut()}
// Back while a stack is open (see the popstate handler): true when it closed one.
function lstBack(){if(!LST_AT||!$('log').classList.contains('on')||LF.coffee.length!==1)return false;lstShut();return true}
// A redraw of the list, counted: the stacks kept aside while one is open (LST_PARK) are only shown again as they were
// when nothing has been redrawn since (no brew saved, edited or rated, no filter changed) and the page wasn't left.
let LLGEN=0,LST_PARK=null;
function renderLogList(force){LLGEN++;const sec=$('log');if(!force&&sec&&!sec.classList.contains('on')){LOGL_STALE=true;return}
  // The timeline's rows use pieces from the app's later scripts: opened on the log as the app starts, it's drawn once
  // they've all run.
  if(document.readyState==='loading'){if(!LG_LATE){LG_LATE=1;document.addEventListener('DOMContentLoaded',()=>renderLogList(true),{once:true})}return}LOGL_STALE=false;renderLogFilter();const q=LF.q.trim().toLowerCase();
  LF.who=LF.who.filter(w=>GROUP&&LOG.some(l=>lWho(l)===w));
  let rows=LOG.map((l,i)=>[l,i]).filter(([l])=>lfKeep(l));
  LLN=rows.length;const ts=l=>l.ts||Date.parse(l.date)||0;
  rows.sort(LF.sort==='old'?(a,b)=>ts(a[0])-ts(b[0]):LF.sort==='top'?(a,b)=>(+b[0].stars||0)-(+a[0].stars||0)||ts(b[0])-ts(a[0]):LF.sort==='az'?(a,b)=>(a[0].coffee||'').localeCompare(b[0].coffee||'')||ts(b[0])-ts(a[0]):(a,b)=>ts(b[0])-ts(a[0]));
  // Each slide's heading follows the order: when (newest, oldest), its rating (highest rated) or its coffee (A–Z).
  const drill=LF.sort==='az'&&LF.coffee.length===1;
  const grp=l=>drill?logGroup(l):LF.sort==='top'?((+l.stars||0)?Math.round(+l.stars)+' bean'+(Math.round(+l.stars)===1?'':'s'):'Not rated'):LF.sort==='az'?lCoffee(l):logGroup(l);
  // Sorted by coffee: the brews stack up, one stack per coffee (how many, your average, when you last brewed it and the
  // recipe you used then). Tapping a stack shows all of that coffee's brews; "All coffees" goes back to the stacks.
  if(LF.sort==='az'&&LOG.length&&rows.length&&LF.coffee.length!==1){const by=new Map();for(const r of rows){const k=lCoffee(r[0]);if(!by.has(k))by.set(k,[]);by.get(k).push(r)}
    const stacks=[...by.entries()],SMS=coffeeSummaries();
    LST_PARK=null;
    $('l-list').innerHTML='<div class="l-stk" data-n="'+rows.length+'">'+(rows.length<LOG.length?'<p class="le-count">Showing '+rows.length+' of '+LOG.length+' brews</p>':'')+'<div class="lst-list">'+stacks.map(([name,rs])=>{const last=rs.reduce((a,b)=>ts(b[0])>ts(a[0])?b:a)[0],
      rated=rs.filter(([l])=>+l.stars>0),avg=rated.length?Math.round(rated.reduce((a,[l])=>a+ +l.stars,0)/rated.length*10)/10:0,rec=lRecipe(last),n=rs.length;
      // The stack's photo: from its newest brew linked to a coffee in your gallery (not only the very newest brew).
      const pic=(rs.slice().sort((a,b)=>ts(b[0])-ts(a[0])).find(([l])=>logBean(l))||[last])[0];
      // The ratings over time (coffeeSummaries: worked out once per change of the log).
      const sm=SMS.get(lbNorm(name));
      return '<button type="button" class="lst'+(n>1?' many':'')+'" data-lstack="'+esc(name)+'"><span class="lst-card">'+logThumb(pic)+'<span class="lst-tx"><b>'+esc(name)+'</b><small>'+esc([n+' brew'+(n===1?'':'s'),'last '+fmtDate(last)].join(' · '))+'</small>'+
        (rec&&rec!=='—'?'<span class="lst-rec">'+esc(rec)+'</span>':'')+'</span>'+(avg?'<span class="lst-rate"><b>'+avg+'</b>'+beanRate(Math.round(avg))+trendSVG(sm)+'</span>':'')+'</span></button>'}).join('')+'</div></div>';
    $('l-list').querySelector('.lst-list').onclick=e=>{const b=e.target.closest('[data-lstack]');if(!b)return;lstOpen(b.dataset.lstack)};
    if(typeof hydrateImgs==='function')hydrateImgs($('l-list'));return}
  // Inside a stack: the way back and how many brews, on one line (the slides then say when each was brewed).
  // An opened stack starts with your best brew of the coffee (the most beans, four or more, the newest on a tie): its
  // settings at a glance, and a tap goes to its card, which carries the same trophy.
  let bk=-1;LBEST=null;if(drill){let bs=3;rows.forEach(([l],k)=>{const st=Math.round(+l.stars||0);if(st>bs||(st===bs&&bk>=0&&ts(l)>ts(rows[bk][0]))){bs=st;bk=k}});if(bk>=0)LBEST=rows[bk][0]}
  const bestCard=(bk>=0?bestBrewCard(rows[bk][0],bk):'')+(drill?dialHistory(rows.map(r=>r[0])):'');
  const back=drill?'<div class="lst-bar"><button type="button" class="pbtn sm lst-back" id="lst-back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span>All coffees</span></button><span>'+rows.length+' brew'+(rows.length===1?'':'s')+'</span></div>':'';
  // Your brews as a timeline, as the Diary's: one line, a ring per brew with its brewer drawn in it, under a heading
  // for each day (or rating, or coffee, as sorted). A row says the coffee, when, the recipe, dose and ratio, and your
  // rating; tapping it opens its card in place (every detail and what you can do with it). Rows are drawn forty at a
  // time as you near the end, so a log of thousands opens at once.
    // As the recipe page's steps: a thin line with a small ring per brew, the coffee in bold with when on the right and
    // a quieter line under it (recipe, dose, brewer) with your rating. The newest is the dark card (the recipe's first
    // step), your best the light card with a tick (its finish).
    const row=(k)=>{const [l,i]=rows[k],sn=l.snap||{},bk=sn.b||l.brewer,B=BREWERS[bk],st=clamp(Math.round(+l.stars||0),0,5);const f=brewFacts(l);
    const who=GROUP&&l.by&&!(window.BEANS_OK&&bbReady(()=>isMine)?isMine(l):l.by===ME)?l.by:'',wc=who?whoCol(who):'';
    const best=l===LBEST||(!LBEST&&k===LG_TOP),lb=logBean(l),o=lOrigin(l),ro=lb&&lb.roaster||'';
    // Each brew a card with its coffee's identity: its photo (or cup) on a plate on the line, a stripe in its region's
    // colour, its roastery and origin under its name, then what you brewed as chips (the brewer drawn, the recipe, the
    // dose, the ratio) and your rating.
    const adv=lAdv(l),rby=fRaters(l);
    const chips=[adv?'<span class="lg-ch lg-chadv">'+advBoxSVG+'Door '+adv.d+'</span>':'',best?'<span class="lg-ch lg-chbest">'+TROPHY_SVG+'Best brew</span>':'',B?'<span class="lg-ch lg-chb">'+brewArt(bk)+esc(f.rec&&f.rec!=='—'?f.rec:B.name)+'</span>':f.rec&&f.rec!=='—'?'<span class="lg-ch">'+esc(f.rec)+'</span>':'',
      f.dose?'<span class="lg-ch">'+gfmt(f.dose)+' g</span>':'',f.ratio?'<span class="lg-ch">1:'+rr1(f.ratio)+'</span>':''].filter(Boolean).join('');
    return '<li class="lg-e'+(k===0?' lg-first':'')+(best?' lg-top-b':'')+(who?' lg-friend':'')+(adv?' lg-adv':'')+(l.id&&l.id===JUST_SAVED?' just-saved':'')+'" data-k="'+k+'" data-i="'+i+'" style="--rc:'+regCol(o)+(who?';--wc:'+wc:'')+'">'+
      '<span class="lg-dot" aria-hidden="true">'+logThumb(l)+(adv?'<i class="lg-adb">'+adv.d+'</i>':'')+(best?'<i class="lg-tick"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9"/></svg></i>':who?'<i class="lg-wi">'+esc(who.trim()[0].toUpperCase())+'</i>':'')+'</span>'+
      '<div class="lg-b"><button type="button" class="lg-row" data-lopen="'+i+'" aria-expanded="false">'+
        '<span class="lg-r1"><b class="lg-t">'+esc(l.coffee||'Untitled')+'</b>'+(rby.length?'<span class="lg-rby" role="img" aria-label="'+esc(rby.map(x=>x.n+' rated it '+x.s).join(', '))+'">'+rby.slice(0,3).map(x=>fgAv(x.n)).join('')+'</span>':'')+(st?'<span class="lg-rt" role="img" aria-label="'+st+' of 5 beans">'+beanSVG+st+'</span>':'<span class="lg-rt none">Not rated</span>')+'</span>'+
        '<span class="lg-r2"><span class="lg-m">'+(who?'<em class="lg-who">'+esc(who)+'</em>':'')+[ro?esc(ro):'',o?flagOf(o)+' '+esc(originName(o)):''].filter(Boolean).join(' · ')+'</span><time>'+esc(fmtTime(l))+'</time></span>'+
        (chips?'<span class="lg-chs">'+chips+'</span>':'')+'</button>'+
        '<div class="lg-det" hidden></div></div></li>'};
    // Your best of the list (the most beans, four or more, the newest on a tie) carries the finish card.
    let LG_TOP=-1;{let bs=3.5;rows.forEach(([l],k)=>{const s=+l.stars||0;if(s>bs){bs=s;LG_TOP=k}})}
  const LGN=40;let drawn=0;
  const more=()=>{const tl=$('l-track');if(!tl)return;const to=Math.min(rows.length,drawn+LGN);let h='',prev=drawn?grp(rows[drawn-1][0]):null;
    for(let k=drawn;k<to;k++){const g=grp(rows[k][0]);if(g!==prev){h+='<li class="lg-day"><h3>'+esc(g)+'</h3></li>';prev=g}h+=row(k)}
    tl.insertAdjacentHTML('beforeend',h);drawn=to;const m=$('l-more');if(m)m.hidden=drawn>=rows.length;if(typeof hydrateImgs==='function')hydrateImgs(tl)};
  let h=back+bestCard+'<ol class="lgtl lgs" id="l-track"></ol><button type="button" class="pbtn lg-more" id="l-more" hidden>'+lIc('plus')+'<span>Show more brews</span></button>';
  const LL=$('l-list'),html=!LOG.length?'<div class="bg-empty ic">'+epl(lIc('cup'))+'<b>No brews yet</b><p>Brew one, then tap Log this brew.</p>'+pbtn('again','data-empty="dial"','Dial in a brew','main empty-go')+'</div>':
    rows.length?(rows.length<LOG.length&&!drill?'<p class="le-count">Showing '+rows.length+' of '+LOG.length+' brews</p>':'')+h:'<div class="bg-empty ic">'+lIc('search')+'<b>No brews match</b><p>Nothing in your log fits these filters.</p><button type="button" class="pbtn empty-go" id="lf-clear">Clear the filters</button></div>';
  const stk=drill&&rows.length?LL.querySelector(':scope>.l-stk'):null;
  if(stk){const again=stk.classList.contains('parked');stk.classList.add('parked');let d=LL.querySelector(':scope>.l-drl');if(!d){d=document.createElement('div');d.className='l-drl';LL.appendChild(d)}d.innerHTML=html;LST_PARK=again?null:{gen:LLGEN,t:performance.now()}}
  else{LST_PARK=null;LL.innerHTML=html};
  {const b=$('lst-back');if(b)b.onclick=lstLeave}
  const c=$('lf-clear');if(c)c.onclick=()=>{LF.q='';const qi=$('lf-q');if(qi)qi.value='';LF.min=0;LF.period='';for(const k of ['who','coffee','origin','region','brewer','recipe','taste'])LF[k]=[];saveLF();renderLogList()};
  const tl=$('l-track');if(!tl)return;more();
  // Opening a row: its card drawn the first time, then shown or hidden.
  const open=(li,on)=>{const det=li.querySelector('.lg-det'),btn=li.querySelector('.lg-row'),i=+li.dataset.i;if(on===undefined)on=det.hidden;
    if(on&&!det.firstChild){det.innerHTML=logEntryHTML(LOG[i],i);{const lb=typeof logBean==='function'?logBean(LOG[i]):null,tp=det.querySelector('.le-top');if(tp&&!(lb&&lb.img))tp.classList.add('nopic')}if(typeof hydrateImgs==='function')hydrateImgs(det)}det.hidden=!on;btn.setAttribute('aria-expanded',on);li.classList.toggle('open',on)};
  tl.onclick=e=>{const b=e.target.closest('[data-lopen]');if(!b)return;const li=b.closest('.lg-e');open(li);
    // Opening settles in (a short fade and drop), drawn by the compositor; closing is at once.
    const det=li.querySelector('.lg-det');if(det&&!det.hidden&&!RM()&&det.animate)det.animate([{opacity:0,transform:'translateY(-6px)'},{opacity:1,transform:'none'}],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})};
  // Every brew's card is ready to act on (edit, delete, brew again…), as it was: the newest few are opened at once.
  LOG_OPEN=(i,scroll)=>{let li=tl.querySelector('.lg-e[data-i="'+i+'"]');while(!li&&drawn<rows.length){more();li=tl.querySelector('.lg-e[data-i="'+i+'"]')}if(!li)return null;open(li,true);if(scroll)li.scrollIntoView({block:'center',behavior:RM()?'auto':'smooth'});return li};
  // Your newest brew is shown opened: its card, ready to brew again or share.
  {const f=tl.querySelector('.lg-e.lg-first');if(f&&!drill&&!LF.q)open(f,true)}
  {const m=$('l-more');m.onclick=more;if(window.IntersectionObserver){const io=new IntersectionObserver(es=>{if(es.some(x=>x.isIntersecting)&&!m.hidden)more()},{rootMargin:'600px'});io.observe(m)}}
  {const bb=$('l-list').querySelector('[data-lbest]');if(bb)bb.onclick=()=>{const k=+bb.dataset.lbest;LOG_OPEN(rows[k][1],true)}}
}
let LOG_OPEN=()=>null,LG_LATE=0,LG_MON=0;
// The log in two tabs, to keep it short: Overview (the month, your figures, the week, your top coffee, your palate) and
// History (search, filters and every brew). The tab you were on is remembered; History first.
let LG_TAB=vwGet('ltab','hi',v=>v==='ov'||v==='hi'||v==='fr');
function logTab(k){if(k)LG_TAB=k;vwSet('ltab',LG_TAB);const s=$('log');if(s)s.dataset.lt=LG_TAB;if(LG_TAB!=='hi'&&LOG_REST)renderLogRest();
  document.querySelectorAll('#l-tabs [data-lt]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lt===LG_TAB))}
document.addEventListener('click',e=>{const b=e.target.closest('#l-tabs [data-lt]');if(b){logTab(b.dataset.lt);const t=$('l-tabs');if(t&&t.getBoundingClientRect().top<0)t.scrollIntoView({block:'start'})}});
// Each friend keeps one colour in the shared log, from their name.
const WHO_C=['#3E8A6E','#3E6E9A','#B5527A','#8A6BBE','#C2571F','#7A8B2E','#2E8A9A','#A9481F'];
const whoCol=n=>{let h=0;for(const c of String(n).toLowerCase())h=(h*31+c.charCodeAt(0))>>>0;return WHO_C[h%WHO_C.length]};
// A brew's time of day (its date is the heading it sits under), or its date where the heading isn't a day.
function fmtTime(l){const g=logGroup(l);if(!l.ts||LF.sort==='top'||(LF.sort==='az'&&!(LF.coffee.length===1))||(g!=='Today'&&g!=='Yesterday'))return fmtDate(l);return new Date(l.ts).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}
$('l-head').addEventListener('click',e=>{if(e.target.closest('#lf-f'))openLogFilter();else if(e.target.closest('#lf-s'))openLogSort()});
$('l-filter').addEventListener('input',e=>{if(e.target.id!=='lf-q')return;LF.q=e.target.value;renderLogList()});
/* ---------- Brew log, Friends: your advent calendar door by door, and the coffees you and your friends both brewed ---------- */
// Whose brew: yours, or a friend's (by name).
const fWho=l=>window.BEANS_OK&&isMine(l)?'':String(l.by||'').slice(0,30);
const fgAv=(n,cls)=>'<i class="lgf-av'+(cls?' '+cls:'')+'" style="--wc:'+(n?whoCol(n):'var(--accent)')+'" aria-hidden="true">'+esc(n?n.trim()[0].toUpperCase():'')+(n?'':'<svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8a4 4 0 1 0 0 8z M4.5 20.5c.8-3.8 3.8-6 7.5-6s6.7 2.2 7.5 6"/></svg>')+'</i>';
const FTASTE_C={sour:'#D9A441',good:'#4E9A6A',bitter:'#8A4B32',weak:'#9AA3A8',strong:'#5A3B2E'};
const fgTaste=k=>TASTEW[k]?'<span class="lgf-tt" style="--tc:'+FTASTE_C[k]+'">'+TASTEW[k]+'</span>':'';
const fgRate=s=>s?'<span class="lg-rt">'+beanSVG+s+'</span>':'<span class="lg-rt none">Not rated</span>';
function fAdventHTML(){if(!window.BEANS_OK||!bbReady(()=>CALS)||!CALS.length)return '';
  const c=CALS.find(calLive)||CALS.slice().sort((a,b)=>b.year-a.year||b.ts-a.ts)[0],s=calStats(c),t=calToday(c),sc=calScore(c,s);
  // Who brewed each door's coffee: you (your rating of the coffee) and each friend (the rating of their latest brew of it).
  const byDoor=new Map();for(const [d,b] of s.doors){const ppl=new Map();
    for(const l of LOG){if(logBean(l)!==b)continue;const w=fWho(l);if(!ppl.has(w))ppl.set(w,{n:w,st:w?clamp(Math.round(+l.stars||0),0,5):(b.rating||clamp(Math.round(+l.stars||0),0,5))})}
    if(!ppl.has('')&&b.rating)ppl.set('',{n:'',st:b.rating});byDoor.set(d,[...ppl.values()].sort((x,y)=>(x.n?1:0)-(y.n?1:0)))}
  const doors=Array.from({length:c.n},(_,i)=>{const d=i+1,b=s.doors.get(d),pp=byDoor.get(d)||[],me=pp.find(x=>!x.n);
    return '<button type="button" class="lgf-d'+(b?' on':'')+(d===t?' now':'')+(t&&d>t?' fut':'')+'" data-advopen="'+c.id+'" aria-label="Door '+d+(b?', '+esc(beanTitle(b))+(me&&me.st?', you rated it '+me.st:''):'')+'"><b>'+d+'</b>'+
      (pp.length?'<span class="lgf-dp">'+pp.slice(0,3).map(x=>'<i style="--wc:'+(x.n?whoCol(x.n):'var(--accent)')+'"></i>').join('')+'</span>':'')+'</button>'}).join('');
  // The door everyone liked most so far.
  let top=null;for(const [d,pp] of byDoor){const r=pp.filter(x=>x.st);if(!r.length)continue;const a=r.reduce((q,x)=>q+x.st,0)/r.length;if(!top||a>top.a||(a===top.a&&r.length>top.r.length))top={d,a,r,b:s.doors.get(d)}}
  return '<div class="lgf-adv"><div class="lgf-ah"><span class="lgf-ai" aria-hidden="true">'+advBoxSVG+'</span><span class="lgf-at"><b>'+esc(calName(c))+'</b><small>'+esc([c.roaster&&c.name?c.roaster:'',String(c.year),s.open+' of '+c.n+' doors open'].filter(Boolean).join(' · '))+'</small></span>'+
      (sc.v?'<span class="lgf-as">'+beanSVG+sc.v.toFixed(1)+'</span>':'')+'</div>'+
    '<div class="lgf-g">'+doors+'</div>'+
    (top?'<button type="button" class="lgf-top" data-bopen="'+top.b.id+'"><span class="lgf-tk">Best door so far</span><span class="lgf-tn"><b class="lgf-tdn">'+top.d+'</b><b>'+esc(beanTitle(top.b))+'</b></span><span class="lgf-tw">'+top.r.map(x=>'<span class="lgf-tp">'+fgAv(x.n)+fgRate(x.st)+'</span>').join('')+'</span></button>':'')+
    '</div>'}
// A brew from one of your advent calendars: the calendar and its door.
function lAdv(l){if(!window.BEANS_OK||!bbReady(()=>calById))return null;const b=logBean(l);if(!b||!b.cal)return null;const c=calById(b.cal.id);return c?{c,d:b.cal.d,b}:null}
// Friends' ratings of a brew (each kept under the brew, one each), not counting whoever brewed it.
function fRaters(l){const r=l&&l.rates&&typeof l.rates==='object'?Object.values(l.rates):[],seen=new Set();
  return r.filter(x=>x&&typeof x.n==='string'&&x.n.trim()&&+x.s>=1&&+x.s<=5&&x.n!==l.by&&!seen.has(x.n)&&seen.add(x.n)).map(x=>({n:x.n.trim().slice(0,30),s:Math.round(+x.s)}))}
// Rating a friend's brew: written to its own spot under their brew, so nothing of theirs is overwritten. The same
// rating again takes yours off.
function rateFriend(id,n){const l=LOG.find(x=>x.id===id);if(!l||!GROUP||!ME||!SYNC_DB)return;const k=slug(ME)||'me',path=l.id+'/rates/'+k;
  l.rates=Object.assign({},l.rates&&typeof l.rates==='object'?l.rates:{});const cur=l.rates[k],off=cur&&+cur.s===n;
  if(off)delete l.rates[k];else l.rates[k]={n:ME,s:n};
  PENDING=PENDING.filter(p=>!(p.id===path&&p.sub));PENDING.push({col:'log',op:off?'del':'put',id:path,data:off?null:{n:ME,s:n},sub:1});save('bb-pending',PENDING);flush();
  save('bb-log',LOG);renderLog();if(typeof tapBuzz==='function')tapBuzz()}
let FR_N=12;
// The Friends tab in two views: Brews (each of you, everyone's brews) or Advent calendar (the box, and the brews from its
// doors). Remembered.
let FR_V=vwGet('frv','br',v=>v==='br'||v==='adv');
// Everyone's brews, kept short: whose (everyone, you, one friend, or those you haven't rated yet), and how (latest, under
// day headings, or by coffee, one line per coffee that opens to its brews). The order is remembered.
let FR_WHO='',FR_G=vwGet('frg','day',v=>v==='day'||v==='coffee');const FR_OPEN=new Set();
function renderFriends(){const el=$('l-friends');if(!el)return;
  const mine=LOG.filter(l=>!fWho(l)),theirs=LOG.filter(l=>fWho(l));
  const adv=fAdventHTML();
  // Each of you: cups this month, average rating, and how the brews tasted.
  const mo=new Date();mo.setDate(1);mo.setHours(0,0,0,0);
  const ppl=new Map([['',mine]]);for(const l of theirs){const w=fWho(l);if(!ppl.has(w))ppl.set(w,[]);ppl.get(w).push(l)}
  // Each of you as a column on one frosted strip: your initial ringed by your average rating (in your colour), your name,
  // cups this month, and how your brews mostly tasted.
  const card=([n,ls])=>{const cm=ls.filter(l=>(l.ts||0)>=+mo).length,r=ls.filter(l=>+l.stars>0),avn=r.length?r.reduce((a,l)=>a+ +l.stars,0)/r.length:0,av=avn?avn.toFixed(1):'–';
    const tc={sour:0,good:0,bitter:0};ls.slice(0,30).forEach(l=>{if(l.taste in tc)tc[l.taste]++});const tn=tc.sour+tc.good+tc.bitter,lead=tn?Object.keys(tc).sort((a,b)=>tc[b]-tc[a])[0]:'';
    return '<div class="lgf-p" style="--wc:'+(n?whoCol(n):'var(--accent)')+'"><span class="lgf-ring" role="img" aria-label="Average '+av+' of 5"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="28" class="tr"/><circle cx="32" cy="32" r="28" class="ar" pathLength="100" stroke-dasharray="'+(avn/5*100).toFixed(1)+' 100"/></svg>'+fgAv(n)+'<em>'+av+'</em></span>'+
      '<b>'+esc(n||'You')+'</b><small>'+cm+(cm===1?' cup':' cups')+' this month</small>'+
      '<span class="lgf-pl">'+(tn?'<i style="--tc:'+FTASTE_C[lead]+'"></i>Mostly '+TASTEW[lead].toLowerCase():'No tastes yet')+'</span></div>'};
  // Everyone's brews, newest first: who brewed it, the coffee, what they brewed, then each of your ratings side by side,
  // and on a friend's brew, yours to give in one tap.
  const canRate=!!(GROUP&&ME&&SYNC_DB);
  const brew=(l,i,best)=>{const w=fWho(l),f=brewFacts(l),sn=l.snap||{},bk=sn.b||l.brewer,B=BREWERS[bk],st=clamp(Math.round(+l.stars||0),0,5),lb=logBean(l),o=lOrigin(l),a=lAdv(l),rs=fRaters(l);
    const myR=w?rs.find(x=>x.n===ME):null,others=rs.filter(x=>!(w&&x.n===ME));
    // A line, no card: the coffee on its plate with whose brew it is as a badge, the coffee, who and when, the brewer, dose
    // and taste as quiet chips, the rating large on the right (others' ratings as small faces under it), and on a friend's
    // brew a slim row of beans to give yours.
    const fr=others.filter(x=>x.s);
    // A square card, as the Coffees page's: the coffee on its plate on a tile in its region's colour (whose brew on the
    // plate, the advent door and the rating in the corners), then the coffee, who and when, what was brewed, and on a
    // friend's brew a row of beans to give yours.
    const facts=[B?'<span class="lgf-fb">'+brewArt(bk)+esc(f.rec&&f.rec!=='—'?f.rec:B.name)+'</span>':f.rec?'<span>'+esc(f.rec)+'</span>':'',f.dose?'<span>'+gfmt(f.dose)+' g</span>':'',fgTaste(l.taste)].filter(Boolean);
    return '<article class="lgf-b lgf-sq'+(a?' lg-adv':'')+(best?' best':'')+'" style="--rc:'+regCol(o)+';--wc:'+(w?whoCol(w):'var(--accent)')+'">'+
      '<button type="button" class="lgf-bc" data-fopen="'+i+'"><span class="lgf-sqt"><span class="lgf-pl2">'+logThumb(l)+fgAv(w,'lgf-who')+'</span>'+(best?'<span class="lgf-bst">'+TROPHY_SVG+'Best</span>':'')+(a?'<i class="lg-chadv lgf-adb" role="img" aria-label="Door '+a.d+'">'+a.d+'</i>':'')+
        (st?'<b class="lgf-rp2">'+beanSVG+st+'</b>':'')+(fr.length?'<span class="lgf-fs">'+fr.slice(0,3).map(x=>fgAv(x.n===ME?'':x.n)).join('')+'</span>':'')+'</span>'+
        '<span class="lgf-ct"><b>'+esc(lCoffee(l)||'Untitled')+'</b><small><em class="lgf-wn lgf-bw">'+esc(w||'You')+'</em> · '+esc(fmtDate(l))+(o?' '+flagOf(o):'')+'</small>'+
        (facts.length?'<span class="lgf-facts">'+facts.join('<i aria-hidden="true">·</i>')+'</span>':'')+'</span></button>'+
      (w&&canRate?'<div class="lgf-me"><small>'+(myR?'Your rating':'Rate it')+'</small><span class="lgf-bt" role="group" aria-label="Your rating of '+esc(w)+'’s brew">'+[1,2,3,4,5].map(n=>'<button type="button" class="'+(myR&&n<=myR.s?'on':'')+'" data-frate="'+esc(l.id)+':'+n+'" aria-label="'+n+' of 5 beans" aria-pressed="'+(!!myR&&myR.s===n)+'">'+beanSVG+'</button>').join('')+'</span></div>':'')+
      '</article>'};
  const seg=!!(adv&&theirs.length),V=seg?FR_V:(adv&&!theirs.length?'adv':'br'),src=LOG.map((l,i)=>[l,i]).filter(([l])=>V!=='adv'||lAdv(l));
  // Whose brews: a chip each, with how many; "To rate" when friends' brews wait for your beans.
  const rated=l=>fRaters(l).some(x=>x.n===ME),toRate=src.filter(([l])=>fWho(l)&&canRate&&!rated(l));
  const whoK=[['','Everyone',src.length],['me','You',src.filter(([l])=>!fWho(l)).length],...[...ppl.keys()].filter(Boolean).map(n=>[n,n,src.filter(([l])=>fWho(l)===n).length]),...(toRate.length?[['rate','To rate',toRate.length]]:[])];
  if(FR_WHO&&!whoK.some(([k])=>k===FR_WHO))FR_WHO='';
  const list=FR_WHO==='rate'?toRate:FR_WHO==='me'?src.filter(([l])=>!fWho(l)):FR_WHO?src.filter(([l])=>fWho(l)===FR_WHO):src;
  const ctl='<div class="lgf-ctl"><div class="lgf-whos" role="group" aria-label="Whose brews">'+whoK.map(([k,t,n])=>'<button type="button" data-fwho="'+esc(k)+'" aria-pressed="'+(FR_WHO===k)+'">'+(k&&k!=='rate'?fgAv(k==='me'?'':k):k==='rate'?'<i class="lgf-wi">'+beanSVG+'</i>':'')+'<span>'+esc(t)+'</span><em>'+n+'</em></button>').join('')+'</div>'+
    '<div class="lgf-gs" role="group" aria-label="Order">'+[['day','Latest'],['coffee','By coffee']].map(([k,t])=>'<button type="button" data-fg="'+k+'" aria-pressed="'+(FR_G===k)+'">'+t+'</button>').join('')+'</div></div>';
  // Brews of the same coffee stack, the newest on top with how many under it; a tap fans them out along the row.
  // Opened, a stack starts with what to brew next time: the best brew of the coffee (its recipe and settings, who brewed
  // it, a button to brew it again) and each of you with your average for it; the best brew's card wears a ribbon.
  const sumCard=es=>{const rt=es.filter(([l])=>+l.stars>0);if(!rt.length)return '';const [bl,bi]=rt.reduce((a,b)=>+b[0].stars>+a[0].stars?b:a),f=brewFacts(bl),w=fWho(bl),o=lOrigin(bl);
    const facts=[['Recipe',LSI.rec,f.rec&&f.rec!=='—'?f.rec:''],['Brewer',LSI.brew,f.brewer],['Coffee',LSI.dose,f.dose?gfmt(f.dose)+' g':''],['Ratio',LSI.water,f.ratio?'1:'+rr1(f.ratio):''],['Grind',LSI.grind,f.grind],['Water',LSI.temp,f.temp?f.temp+'°C':'']].filter(x=>x[2]).slice(0,5);
    const by=new Map();for(const [l] of es){const k=fWho(l);if(!by.has(k))by.set(k,[]);if(+l.stars>0)by.get(k).push(+l.stars)}
    return '<div class="lgf-sum" style="--rc:'+regCol(o)+';--wc:'+(w?whoCol(w):'var(--accent)')+'"><span class="lgf-sumk">'+TROPHY_SVG+'Best brew</span><b class="lgf-sumt">'+esc(lCoffee(bl))+'</b>'+
      '<span class="lgf-sumw">'+fgAv(w)+'<span><em>'+esc(w||'You')+'</em> · '+esc(fmtDate(bl))+'</span><b class="lgf-rp2">'+beanSVG+(+bl.stars)+'</b></span>'+
      (facts.length?'<span class="lgf-sumf">'+facts.map(([k,ic,v])=>'<span><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+ic+'"/></svg></i><small>'+k+'</small><b>'+esc(v)+'</b></span>').join('')+'</span>':'')+
      '<span class="lgf-sumr">'+[...by.entries()].map(([k,ss])=>'<span>'+fgAv(k)+'<b>'+(ss.length?(Math.round(ss.reduce((a,b)=>a+b,0)/ss.length*10)/10):'–')+'</b></span>').join('')+'</span>'+
      (againPlan(bl)?'<button type="button" class="lgf-sumgo" data-fagain="'+bi+'"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8.5 5.8v12.4L18.5 12z"/></svg></i><span>Brew it</span></button>':'')+'</div>'};
  const stack=(key,es)=>{if(es.length===1)return brew(es[0][0],es[0][1]);const on=FR_OPEN.has(key),nm=lCoffee(es[0][0]);
    const rt=es.filter(([l])=>+l.stars>0),top=rt.length>1?rt.reduce((a,b)=>+b[0].stars>+a[0].stars?b:a):null;
    return '<div class="lgf-stk'+(on?' open':'')+'">'+(on?sumCard(es):'')+es.map(([l,i])=>brew(l,i,on&&top&&top[1]===i)).join('')+(on?'<button type="button" class="lgf-stc" data-fstk="'+esc(key)+'" aria-label="Stack the brews of '+esc(nm)+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>'
      :'<button type="button" class="lgf-stb" data-fstk="'+esc(key)+'" aria-label="Show the '+es.length+' brews of '+esc(nm)+'"><span class="lgf-stn"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4l8 4-8 4-8-4z M4 12l8 4 8-4 M4 16l8 4 8-4"/></svg>'+es.length+'</span></button>')+'</div>'};
  const byCoffee=(es,pre)=>{const gm=new Map();for(const e of es){const k=lCoffee(e[0]).toLowerCase();if(!gm.has(k))gm.set(k,[]);gm.get(k).push(e)}return [...gm.entries()].map(([k,g])=>stack(pre+k,g))};
  const row=items=>'<div class="lgf-row">'+items.join('')+'</div>';
  let feed='',more=0;
  if(FR_G==='coffee'){const n=new Set(list.map(([l])=>lCoffee(l).toLowerCase())).size;more=n>FR_N;const keep=new Set([...new Set(list.map(([l])=>lCoffee(l).toLowerCase()))].slice(0,FR_N));
    feed=row(byCoffee(list.filter(([l])=>keep.has(lCoffee(l).toLowerCase())),'c|'))}
  else{more=list.length>FR_N;const dg=[];for(const e of list.slice(0,FR_N)){const g=logGroup(e[0]);if(!dg.length||dg[dg.length-1][0]!==g)dg.push([g,[]]);dg[dg.length-1][1].push(e)}
    feed=dg.map(([g,es])=>'<h4 class="lgf-day">'+esc(g)+'</h4>'+row(byCoffee(es,'d|'+g+'|'))).join('')}
  if(!list.length)feed='<p class="lgf-none">No brews here yet.</p>';
  const moreB=more?'<button type="button" class="lgf-more" data-fmore>Show more '+(FR_G==='coffee'?'coffees':'brews')+'</button>':'';
  const sw=seg?'<div class="lgf-seg" role="tablist" aria-label="Friends view">'+[['br','Brews','M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5z M16 10h1.5a2.5 2.5 0 0 1 0 5H16'],['adv','Advent','']].map(([k,t,d])=>
    '<button type="button" role="tab" data-frv="'+k+'" aria-selected="'+(V===k)+'"><i aria-hidden="true">'+(d?'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>':advBoxSVG)+'</i><span>'+t+'</span></button>').join('')+'</div>':'';
  el.innerHTML=sw+(V==='adv'?(adv?(seg?'':'<h3 class="lg-sec"><span>Advent calendar</span></h3>')+adv:'')+(theirs.length&&src.length?'<h3 class="lg-sec"><span>From the box</span></h3>'+ctl+'<div class="lgf-feed">'+feed+'</div>'+moreB:''):'')+
    (V==='adv'&&theirs.length?'':theirs.length?'<h3 class="lg-sec"><span>Brewing together</span></h3><div class="lgf-ps lgf-glass" style="--pn:'+Math.min(ppl.size,6)+'"><span class="lgf-blob a" aria-hidden="true"></span><span class="lgf-blob b" aria-hidden="true"></span>'+[...ppl.entries()].slice(0,6).map(card).join('')+'</div>'+
      '<h3 class="lg-sec"><span>Everyone’s brews</span></h3>'+ctl+'<div class="lgf-feed">'+feed+'</div>'+moreB:
      '<div class="lgf-inv"><span class="lgf-ii" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2.5 21c.7-4 3.6-6.5 7.5-6.5 1.9 0 3.6.6 4.9 1.7 M19 14v7 M15.5 17.5h7"/></svg></span><b>Brew with friends</b><p>See each other’s brews and rate them.</p>'+pbtn('plus','data-finvite',GROUP?'Invite a friend':'Share your log','main')+'</div>')}
document.addEventListener('click',e=>{const t=e.target;let b;
  if((b=t.closest('#log [data-advopen]'))){openCal(b.dataset.advopen);return}
  if((b=t.closest('#log [data-bopen]'))){openBean(b.dataset.bopen);return}
  if((b=t.closest('#l-friends [data-frate]'))){const s=b.dataset.frate,k=s.lastIndexOf(':');rateFriend(s.slice(0,k),+s.slice(k+1));return}
  if((b=t.closest('#l-friends [data-fopen]'))){const i=+b.dataset.fopen;logTab('hi');if(LOG_OPEN(i,true))return;LF.q='';for(const k of ['who','coffee','origin','region','brewer','recipe','taste'])LF[k]=[];LF.min=0;LF.period='';renderLogList(true);LOG_OPEN(i,true);return}
  if(t.closest('#l-friends [data-fmore]')){FR_N+=12;renderFriends();return}
  if((b=t.closest('#l-friends [data-fwho]'))){FR_WHO=b.dataset.fwho;FR_N=12;renderFriends();return}
  if((b=t.closest('#l-friends [data-fg]'))){FR_G=b.dataset.fg;vwSet('frg',FR_G);FR_N=12;renderFriends();return}
  if((b=t.closest('#l-friends [data-fagain]'))){const l=LOG[+b.dataset.fagain];if(l)brewAgain(l);return}
  if((b=t.closest('#l-friends [data-fstk]'))){const k=b.dataset.fstk,on=!FR_OPEN.has(k);if(on)FR_OPEN.add(k);else FR_OPEN.delete(k);const x=b.closest('.lgf-row'),sl=x?x.scrollLeft:0;renderFriends();if(x){const r=[...$('l-friends').querySelectorAll('.lgf-stk')].find(s=>s.querySelector('[data-fstk="'+CSS.escape(k)+'"]'));const nr=r&&r.closest('.lgf-row');if(nr){nr.scrollLeft=sl;if(on)r.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})}}return}
  if((b=t.closest('#l-friends [data-fcg]'))){const k=b.dataset.fcg;if(FR_OPEN.has(k))FR_OPEN.delete(k);else FR_OPEN.add(k);renderFriends();return}
  if((b=t.closest('#l-friends [data-frv]'))){FR_V=b.dataset.frv;vwSet('frv',FR_V);FR_N=12;renderFriends();return}
  if(t.closest('#l-friends [data-finvite]')){const s=$('l-sharebtn');if(s){if(!LSH_OPEN)s.click();$('l-share').scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})}}});
function renderLog(){if(document.readyState==='loading'){if(!renderLog.late){renderLog.late=1;document.addEventListener('DOMContentLoaded',()=>renderLog(),{once:true})}return}renderShare();renderLastBrew();logTab();
  renderLogList();
  // On your history the figures, flavours and friends above it are hidden: they're drawn in the next quiet moment
  // (or at once on switching to them). Drawing them with every change held up a delete or a new brew on a big log.
  if(LG_TAB==='hi'){LOG_REST=1;clearTimeout(renderLog._t);renderLog._t=setTimeout(()=>{let wi;try{wi=whenIdle}catch(e){wi=f=>setTimeout(f,200)}wi(()=>{if(LOG_REST)renderLogRest()})},0);return}
  renderLogRest()}
var LOG_REST=0;
function renderLogRest(){LOG_REST=0;
  renderPalate();
  renderFriends();
  const rated=LOG.filter(l=>+l.stars>0),avg=rated.length?(rated.reduce((a,l)=>a+ +l.stars,0)/rated.length).toFixed(1):'–';
  const cnt={};LOG.forEach(l=>{if(l.brewer)cnt[l.brewer]=(cnt[l.brewer]||0)+1});const fav=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0];
  const best=rated.slice().sort((a,b)=>b.stars-a.stars||b.ts-a.ts)[0];
  const stat=(k,v,small)=>{const t=tileKey(k,v);return [tileSV(t),k,v+(small?'<em class="bf-sub">'+small+'</em>':''),t&&t[1]]};
  // Your numbers: a ring for the average cup (out of five), the counts beside it, and the coffee you rated highest in
  // a bold strip under them (its picture, tapping it opens it).
  const coffees=new Set(LOG.map(l=>(l.snap&&l.snap.bean&&l.snap.bean.id)||String(l.coffee||'').trim().toLowerCase()).filter(Boolean)).size;
  const ctry=new Set(LOG.map(l=>typeof lOrigin==='function'?lOrigin(l):'').filter(Boolean)).size,streak=(()=>{try{return brewStreak()}catch(e){return 0}})();
  const bb=(()=>{try{return best&&best.snap&&best.snap.bean?beanById(best.snap.bean.id):null}catch(e){return null}})(),av=rated.length?+avg:0,R=40,C=2*Math.PI*R;
  // The top of the log: the month as a grid of days (the days you brewed lit, brighter for more cups; tap one to open
  // that day's brew), your figures as four tiles, the last seven days as bars, then your top coffee.
  const tsOf=l=>l.ts||Date.parse(l.date)||0,dk=d=>d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),byDay=new Map();
  LOG.forEach((l,i)=>{const s=tsOf(l);if(!s)return;const k=dk(new Date(s)),a=!!lAdv(l);let v=byDay.get(k);if(v){v.n++;if(s>v.ts){v.ts=s;v.i=i}}else byDay.set(k,v={n:1,i,ts:s});if(a)v.adv=1});
  const now=new Date(),m0=new Date(now.getFullYear(),now.getMonth()+LG_MON,1),mY=m0.getFullYear(),mM=m0.getMonth(),dim=new Date(mY,mM+1,0).getDate(),lead=(m0.getDay()+6)%7;
  let cells='',mBrews=0,mDays=0;const mRated=[];
  for(let k=0;k<lead;k++)cells+='<i class="lgc-d none"></i>';
  for(let d=1;d<=dim;d++){const dt=new Date(mY,mM,d),v=byDay.get(dk(dt)),today=dk(dt)===dk(now),fut=dt>now;
    if(v){mBrews+=v.n;mDays++}
    cells+=v?'<button type="button" class="lgc-d on l'+Math.min(v.n,3)+(v.adv?' adv':'')+(today?' lg-now':'')+'" data-lday="'+v.i+'" aria-label="'+dt.toLocaleDateString(undefined,{day:'numeric',month:'long'})+': '+v.n+' brew'+(v.n===1?'':'s')+'"><b>'+d+'</b></button>'
      :'<i class="lgc-d'+(today?' lg-now':'')+(fut?' fut':'')+'"><b>'+d+'</b></i>'}
  LOG.forEach(l=>{const d=new Date(tsOf(l));if(d.getFullYear()===mY&&d.getMonth()===mM&&+l.stars>0)mRated.push(+l.stars)});
  const mAvg=mRated.length?(mRated.reduce((a,b)=>a+b,0)/mRated.length).toFixed(1):'';
  // The month: its name and arrows, then how many cups large with the days and your average beside them and your best
  // streak as a flame chip, then the days as dots (the days you brewed filled gold, brighter for more cups, today ringed).
  const curM=LG_MON===0,mName=m0.toLocaleDateString(undefined,{month:'long',year:mY===now.getFullYear()?undefined:'numeric'});
  const cal='<div class="lgc"><div class="lgc-h"><b>'+mName+'</b>'+
      '<span class="lgc-nav"><button type="button" class="lgc-arr" data-lmon="-1" aria-label="Previous month"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><button type="button" class="lgc-arr" data-lmon="1" aria-label="Next month"'+(LG_MON>=0?' disabled':'')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></span></div>'+
    '<div class="lgc-hero"><b class="lgc-n">'+mBrews+'</b><span class="lgc-ht"><em>'+(mBrews===1?'cup':'cups')+(curM?' this month':' in '+m0.toLocaleDateString(undefined,{month:'long'}))+'</em><small>'+mDays+' '+(mDays===1?'day':'days')+(mAvg?' · '+mAvg+' average':'')+'</small></span>'+
      (streak?'<span class="lgc-st"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z"/></svg><b>'+streak+'</b><small>day best<br>streak</small></span>':'')+'</div>'+
    '<div class="lgc-w" aria-hidden="true">'+['M','T','W','T','F','S','S'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="lgc-g">'+cells+'</div></div>';
  // Your figures as the recipe page's ring tiles: the mark in a ring that fills to where the figure sits, the figure,
  // its name.
  const rt=(ic,v,k,p)=>'<div class="rps"><span class="rps-g" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" class="gt"/><circle cx="20" cy="20" r="17" class="ga" pathLength="100" stroke-dasharray="'+Math.max(0,Math.min(100,Math.round(p)))+' 100" transform="rotate(-90 20 20)"/></svg><i>'+svgI(ic)+'</i></span><b>'+v+'</b><small>'+k+'</small></div>';
  const tk=k=>{const m=tileKey(k);return m?m[2]:'M12 7v6'},nB=window.BEANS_OK&&bbReady(()=>BEANS)?BEANS.length:0;
  // Your figures as three frosted tiles: the mark on a disc in its colour, the figure large, its name, and a slim bar for
  // how far along it is.
  const st=(ic,v,k,c,p)=>'<div class="lg-st" style="--c:'+c+'"><span class="lg-sti" aria-hidden="true">'+svgI(ic)+'</span><b>'+v+'</b><small>'+k+'</small><span class="lg-stb" aria-hidden="true"><i style="width:'+Math.max(4,Math.min(100,Math.round(p)))+'%"></i></span></div>';
  const tiles='<div class="lg-sts">'+st(tk('Rating'),avg,'Average','#C9823F',av/5*100)+st(LI.bag,coffees,coffees===1?'Coffee':'Coffees','#6B8E4E',coffees/Math.max(coffees,nB,1)*100)+st(ICO.globe,ctry,ctry===1?'Country':'Countries','#4F8A9A',ctry/12*100)+'</div>';
  // The last seven days as the recipe page's chart: a line in the accent over a soft fill, a ringed dot and its cups
  // on each day you brewed, the days along the foot.
  const wk=[];for(let k=6;k>=0;k--){const d=new Date(now);d.setDate(now.getDate()-k);const v=byDay.get(dk(d));wk.push({d,n:v?v.n:0})}
  // The last seven days as capsules, as the timer's gauge: each day a rounded track filled honey to its cups (today
  // espresso), the cups over it and the day under it.
  const mx=Math.max(1,...wk.map(x=>x.n));
  const week='<h3 class="lg-sec"><span>Last 7 days</span></h3><div class="lgwk">'+wk.map((x,k)=>'<div class="lgwk-c'+(k===6?' now':'')+(x.n?' on':'')+'"><b>'+(x.n||'')+'</b><span class="lgwk-t" aria-hidden="true"><i style="height:'+(x.n?Math.max(22,Math.round(x.n/mx*100)):0)+'%"></i></span><small>'+(k===6?'Today':x.d.toLocaleDateString(undefined,{weekday:'short'}))+'</small></div>').join('')+'</div>';
  const advH=fAdventHTML();
  $('l-stats').innerHTML=LOG.length?cal+(advH?'<h3 class="lg-sec"><span>Advent calendar</span></h3>'+advH:'')+tiles+week+
    // Your top coffee, as the favourite roastery's card: the coffee on its plate breaking out of a card in its region's
    // colour, its region drawn behind (the season's scene with Seasons on), its name, roastery and origin, and at the
    // foot your rating in a laurel, how many times you've brewed it and when last.
    (best?(()=>{const o=bb&&bb.origin&&bb.origin!=='blend'?bb.origin:(typeof lOrigin==='function'?lOrigin(best):''),nm=lCoffee(best),mine=LOG.filter(l=>lCoffee(l)===nm),
        last=mine.reduce((a,l)=>tsOf(l)>tsOf(a)?l:a,mine[0]),meta=[bb&&bb.roaster?esc(bb.roaster):'',o?flagOf(o)+' '+esc(originName(o)):''].filter(Boolean);
      return '<h3 class="lg-sec"><span>Top coffee</span></h3><button type="button" class="lg-fav" style="--rc:'+regCol(o)+'"'+(bb?' data-bean="'+bb.id+'"':'')+'>'+
        '<span class="lg-fbg" aria-hidden="true">'+(o&&typeof bpScene==='function'?bpScene(o,'lg-fsc'):'')+'</span>'+
        '<span class="lg-fpl" aria-hidden="true">'+(bb?beanPic(bb,'card'):'<span class="bpic card" style="--rc:'+regCol(o)+'"><span class="bph">'+LATTE_SVG+'</span></span>')+'</span>'+
        '<b class="lg-fn">'+esc(best.coffee||'Untitled')+'</b>'+(meta.length?'<small class="lg-fm">'+meta.join(' · ')+'</small>':'')+
        '<span class="lg-ff"><span class="lg-flr" role="img" aria-label="Rated '+best.stars+' of 5">'+(bbReady(()=>LAUREL)?LAUREL:'')+'<b>'+String(best.stars).replace('.5','½')+'</b></span>'+
          '<span class="lg-fs"><b>'+mine.length+'</b><small>'+(mine.length===1?'brew':'brews')+'</small></span><span class="lg-fs"><b>'+esc(fmtDate(last))+'</b><small>last brewed</small></span></span></button>'})():''):'';
  $('l-stats').onclick=e=>{const m=e.target.closest('[data-lmon]');if(m){LG_MON=Math.min(0,LG_MON+ +m.dataset.lmon);renderLog();return}
    const d=e.target.closest('[data-lday]');if(d){logTab('hi');const i=+d.dataset.lday;if(LOG_OPEN(i,true))return;LF.q='';for(const k of ['who','coffee','origin','region','brewer','recipe','taste'])LF[k]=[];LF.min=0;LF.period='';renderLogList(true);LOG_OPEN(i,true)}};
  {const t=$('l-stats').querySelector('.lg-fav[data-bean]');if(t){hydrateImgs(t);t.onclick=()=>openBean(t.dataset.bean)}}
  $('l-csv').hidden=!LOG.length;
}
// Flavour notes: a little profile wheel on each brew, and the notes as chips.
// With none yet, the add button sits in the brew's row of pills (see logEntryHTML).
function flEntry(l,i){const fl=flOf(l);if(!fl.length)return '';
  // The wheel, then the notes as a row of chips that wraps, the edit button at its end (not on a line of its own).
  // As the coffee page's tasting notes: one swiped row of small square tiles, each in its note's colour with its family's
  // drawing, the family and how strong it was (three dots). The wheel leads the row (it opens the flavour profile) and
  // the last tile edits the notes.
  return'<div class="fl-entry fl-tiles"><div class="ntrow" tabindex="0" aria-label="Flavour notes"><button type="button" class="fl-mini nt-wheel" data-flview="'+i+'" aria-label="Open the flavour profile">'+fwStatic(fl)+'</button>'+fl.map(([id,v])=>flTile(id,v)).join('')+
    '<button type="button" class="nt-edit" data-fledit="'+i+'" aria-label="Edit the flavour notes"><i aria-hidden="true">'+lIc('edit')+'</i><b>Edit</b></button></div></div>'}
function flTile(id,v){const n=FW.byId[id];if(!n)return'';const f=FW.byId[n.id]||n,fm=((f.cat&&f.cat.n)||'').split('/')[0],k=fm.toLowerCase(),nm=String(n.n||'');v=clamp(+v||0,0,3);
  return '<span class="vx-nt fl-nt'+(nm.split(' ').some(x=>x.length>11)?' lw':'')+'" style="--nc:'+(n.c||'#A0785A')+'"><i class="vx-ns" aria-hidden="true"><svg viewBox="0 0 120 80" preserveAspectRatio="xMaxYMax meet">'+(CUP_SCENE[k]||CUP_SCENE.other)+'</svg></i><b>'+esc(typeof noteShy==='function'?noteShy(nm):nm)+'</b>'+
    (fm&&k!==nm.toLowerCase()?'<small>'+esc(fm)+'</small>':'')+(v?'<span class="nt-lv" role="img" aria-label="'+FL_LV[v]+'">'+[1,2,3].map(j=>'<i'+(j<=v?' class="on"':'')+'></i>').join('')+'</span>':'')+'</span>'}
// What you tasted: the Add a coffee form's notes field (chips, a box to find or type one, the notes this coffee is
// known for, the petal wheel). Notes on the flavour wheel are kept as the brew's flavours (LFL, with how strong each
// was); words that aren't on it as its own words (LFLX).
let LTN=null,LFLX=[],LTN_SYNC=false;
const lflNames=()=>[...LFL.map(x=>(FW.byId[x[0]]||{}).n).filter(Boolean),...LFLX];
function lTnCtx(){const b=lBean();return b?{origin:b.origin&&b.origin!=='blend'?b.origin:'',origins:b.origin&&b.origin!=='blend'?[b.origin]:[],process:b.process||'',vars:b.variety?[b.variety]:[]}:{origin:'',origins:[],process:'',vars:[]}}
function lTnChange(ws){if(LTN_SYNC)return;const old=new Map(LFL.map(x=>[x[0],x[1]])),fl=[],xs=[];
  for(const w of ws){const n=bbReady(()=>tnLeaf)&&tnLeaf(w),leaf=n&&FW.byId[n.id];if(leaf&&leaf.leaf){if(!fl.some(x=>x[0]===leaf.id))fl.push([leaf.id,old.get(leaf.id)||2])}else xs.push(w)}
  LFL=fl;LFLX=xs;renderBagNotes()}
function renderFlForm(){if(typeof tasteInput==='function'){const h=$('l-tn');
    if(!LTN&&h)LTN=tasteInput(h,'',lTnCtx,{count:$('l-tnn'),onChange:lTnChange,first:()=>{const b=lBean();return b&&b.flavours?tnSplit(b.flavours):[]}});
    if(LTN){LTN_SYNC=true;LTN.set(lflNames());LTN_SYNC=false;LTN.suggest()}}
  renderBagNotes()}
// The bag's notes are offered first in the notes field (see renderFlForm), like Add a coffee offers what's known.
function renderBagNotes(){}
function renderPalate(){renderPatterns();const el=$('l-palate'),P=palate();el.hidden=!P;if(!P)return;
  el.innerHTML='<button type="button" class="fl-mini" id="pal-open" aria-label="Open your palate">'+fwStatic(P.fl)+'</button><div class="pal-h"><h3>Your palate</h3><p class="hint">From '+P.n+(P.n===1?' brew':' brews')+'. You lean '+P.groups.map(g=>'<b class="pal-g" style="--gc:'+g.c+'"><i></i>'+esc(g.n)+'</b>').join(' and ')+'.</p></div>'+
    // The bar and the notes take the card's full width under the wheel and title, so the chips don't squeeze into a column.
    '<div class="pal-b">'+flBar(P.fl)+'<div class="chips" style="margin:0">'+flChips(P.fl.slice(0,6))+'</div></div>';
  $('pal-open').onclick=()=>openProfile('Your palate','From '+P.n+(P.n===1?' brew':' brews'),P.fl)}

const dialLine=dp=>(dp?dp.r.name+(S.goal!=='balance'?' ('+goalLabel(S.goal,S.amt).toLowerCase()+')':'')+', ':'')+gfmt(S.dose)+'g : '+(dp?dp.water:dialWater())+'g, '+gLabel(S.grinder,S.setting)+', '+BREWERS[S.brewer].name+', '+S.temp+'°C, 1:'+rr1(S.ratio)+', '+BREWERS[S.brewer].bloom.label.toLowerCase()+' '+S.bloom+'s';
$('tolog').onclick=()=>{const r=compute(S),dp=dialPlan();if(LEDIT)endEdit();
  // The settings line: the coffee itself is on the bean card and in the brew's snapshot, so it isn't repeated here.
  $('l-settings').value=dialLine(dp);
  $('l-pred').value=verdict(r.D)[0];$('l-settings').dataset.brewer=S.brewer;LSNAP=brewSnap();
  // The coffee picked on the dial-in is the coffee being logged: it shows as its card, with its bag's notes.
  LBEAN=S.bean&&S.bean.id&&window.BEANS_OK&&beanById(S.bean.id)?S.bean.id:null;
  if(S.bean&&!LBEAN&&!$('l-coffee').value.trim())$('l-coffee').value=S.bean.name;
  renderLBean();renderPred();renderFlForm();NAV_FORCE='push';showTab('log');openLogForm(false);
  // The coffee box gets the cursor once the page has come in, and not on a phone, where the keyboard would jump up
  // over the page as it arrives.
  if(!LBEAN&&!MQ('(pointer: coarse)'))setTimeout(()=>$('l-coffee').focus({preventScroll:true}),480)};
// The brew as it was on the dial-in, kept with the entry so its card can show the dial, the cup and the pours.
let LSNAP=null,LAST_CUP=null;
// The cup a brew being logged already took off the bag, if any (the timer's cup, logged within three hours).
const lastCupFor=beanId=>LAST_CUP&&LAST_CUP.bean===beanId&&Date.now()-LAST_CUP.ts<3*3600e3?LAST_CUP.id:null;
$('l-cancel').onclick=()=>endEdit();
$('l-save').onclick=()=>{const k=LEDIT?LOG.findIndex(x=>x.id===LEDIT):-1;
  if(k>=0){const o=LOG[k],u=Object.assign({},o,{beanId:LBEAN&&!(o.snap&&o.snap.bean&&o.snap.bean.id===LBEAN)?LBEAN:o.beanId,coffee:$('l-coffee').value.trim(),settings:$('l-settings').value.trim(),stars:STAR,pred:$('l-pred').value.trim(),notes:$('l-notes').value.trim(),brewer:$('l-settings').dataset.brewer||o.brewer||'',edited:Date.now()});
    if(LTN)LTN.val();if(LFL.length)u.fl=LFL.slice();else delete u.fl;if(LTASTE)u.taste=LTASTE;else delete u.taste;if(LFLX.length)u.flx=LFLX.slice();else delete u.flx;
    // A brew from the dial-in keeps its snapshot in step with the edit (its numbers row, its card, the next brew's advice).
    if(o.snap){u.snap=snapEdited(o.snap,u.settings,LBEAN,u.brewer);u.snapOk=1;if(u.snap.bean&&u.snap.bean.id===LBEAN)delete u.beanId;
      // New dose or water: the line's ratio says the new one too.
      if(u.snap.ra&&u.snap.ra!==o.snap.ra&&parseSettings(u.settings).ratio!==u.snap.ra)u.settings=u.settings.replace(/\b1\s*:\s*\d+(?:[.,]\d+)?/,'1:'+rr1(u.snap.ra));
      // "Expected" left as it was worked out follows the new prediction.
      const os=okSnap(o.snap),ns=okSnap(u.snap);if(os&&ns&&os.r&&ns.r&&u.pred===o.pred&&o.pred===verdict(os.r.D)[0])u.pred=verdict(ns.r.D)[0]}
    if(!u.coffee&&!u.settings&&!u.notes&&!LFL.length){toast('Add a coffee name or some notes first');return}
    LOG[k]=u;save('bb-log',LOG);wRefresh();if(window.BEANS_OK)checkTrophies();queue('put',u.id,u);endEdit();renderLog();toast(GROUP?'Brew updated and shared':'Brew updated');return}
  if(LEDIT)endEdit();
  const e={id:uid(),ts:Date.now(),date:new Date().toLocaleDateString(),coffee:$('l-coffee').value.trim(),settings:$('l-settings').value.trim(),stars:STAR,pred:$('l-pred').value.trim(),notes:$('l-notes').value.trim(),brewer:$('l-settings').dataset.brewer||''};if(LTN)LTN.val();if(LFL.length)e.fl=LFL.slice();if(LFLX.length)e.flx=LFLX.slice();if(LSNAP)e.snap=LSNAP;LSNAP=null;{const cb=(e.snap&&e.snap.bean&&e.snap.bean.id)||LBEAN,cid=cb&&lastCupFor(cb);if(cid){e.cup=cid;LAST_CUP=null}}
  if(LBEAN&&!(e.snap&&e.snap.bean&&e.snap.bean.id===LBEAN))e.beanId=LBEAN;
  if(GROUP)e.by=ME;
  if(!e.coffee&&!e.settings&&!e.notes&&!LFL.length&&!LFLX.length){toast('Add a coffee name or some notes first');return}if(LTASTE)e.taste=LTASTE;LTASTE=null;LOG.unshift(e);justSaved(e.id);save('bb-log',LOG);wRefresh();if(window.BEANS_OK)try{reschedule()}catch(x){}okBuzz();planRated(e.stars);if(window.BEANS_OK){
    // The first brew with a bag you hadn't tried yet is the day you tried it.
    const gid=(e.snap&&e.snap.bean&&e.snap.bean.id)||e.beanId,gb=gid&&beanById(gid);if(gb&&!gb.tried){gb.tried=todayISO();saveBeans()}checkTrophies()}queue('put',e.id,e);['l-coffee','l-settings','l-pred','l-notes'].forEach(id=>$(id).value='');delete $('l-settings').dataset.brewer;STAR=0;LFL=[];LFLX=[];LBEAN=null;renderFlForm();renderStars();renderLBean();renderPred();closeLogForm();renderLog();toastAct(GROUP?'Brew saved and shared':'Brew saved','Share it',()=>openShare(logEntryDoc(e)));beans()};
// A logged brew made again: the timer on the same recipe with the same coffee, dose, water, grind and temperature.
// If the dial-in helper kept a change for that coffee on that brewer, the change is used and said so. (It needs the
// brew card's code, loaded a moment after start; the log is drawn again then.)
function againPlan(l){const s=l&&window.CARD_OK?okSnap(l.snap):null;if(!s)return null;const r=snapRecipe(s);if(!r)return null;const idx=RECIPES.indexOf(r),b=s.b||r.b;
  const rb=l.snap.bean,beanId=s.bean&&s.bean.id||l.beanId||(rb&&typeof rb.id==='string'?rb.id:''),dn=dialNextFor(beanId,b),sg=s.g&&canGrind(s.g,b)&&s.c!=null;
  // The grinder and setting it was brewed at; an older entry without one gets your grinder's setting for the recipe.
  const g=sg?s.g:MYG.find(x=>canGrind(x,b))||null;let set=sg?s.c:g?settingFor(g,b,(r.off||0)+doseOff(r,s.dose)):null,temp=s.t||r.temp,why='',ra=0;
  if(dn&&dn.taste!=='good'){const parts=[];
    if(g&&dn.g===g&&dn.set!=null&&dn.set!==set){set=dn.set;parts.push(gLabel(g,set))}
    if(dn.temp&&dn.temp!==temp){temp=dn.temp;parts.push(temp+'°C')}
    // A ratio change the last cup asked for: the same coffee, the water moved to it.
    if(dn.ra&&s.dose&&s.ra&&Math.abs(dn.ra-s.ra)>=0.2){ra=dn.ra;parts.push('1:'+rr1(ra))}
    if(parts.length)why='With your dial-in change: '+parts.join(' and ')}
  const dose=s.dose||r.dose,water=ra?Math.round(dose*ra):s.water||r.water,steps=!ra&&s.steps.length&&s.steps.length<14?s.steps:scaleSteps(r,dose,water);
  return{idx,why,p:{r:{dose},water,steps,grinder:g||undefined,set:g?{[g]:set}:{},temp,brewer:b,bean:beanId}}}
function brewAgain(l){const a=againPlan(l);if(!a)return;openTimer(a.idx,a.p);if(a.why)setTimeout(()=>toast(a.why),350)}
$('l-list').onclick=e=>{
  const ag=e.target.closest('[data-again]');if(ag){const l=LOG[+ag.dataset.again];if(l)brewAgain(l);return}
  const lc=e.target.closest('[data-lcmp]');if(lc){const k=+lc.dataset.lcmp;if(LOG[k])openBrewPick(k);return}
  const ls=e.target.closest('[data-lshare]');if(ls){const l=LOG[+ls.dataset.lshare];if(l)openShare(logEntryDoc(l));return}
  const fe=e.target.closest('[data-fledit]'),fv=e.target.closest('[data-flview]'),ed=e.target.closest('[data-edit]');
  if(ed){const l=LOG[+ed.dataset.edit];if(l&&canEdit(l))editBrew(l);return}
  if(fe){const l=LOG[+fe.dataset.fledit];if(l)openNotesPicker(l);return}
  if(fv){const l=LOG[+fv.dataset.flview];if(l)openProfile(l.coffee||'Untitled',[fmtDate(l),l.stars?l.stars+' of 5 beans':'',l.settings].filter(Boolean).join(' \u00B7 '),flOf(l),l);return}
  const b=e.target.closest('[data-del]');if(!b)return;const l=LOG[+b.dataset.del];if(!l)return;
  const del=()=>{const i=LOG.indexOf(l);if(i<0)return -1;if(LEDIT===l.id)endEdit();LOG.splice(i,1);save('bb-log',LOG);wRefresh();if(window.BEANS_OK)checkTrophies();renderLog();return i};
  // Your own brew goes at once, with Undo (the shared log hears of it once Undo has passed). Someone else's entry in a
  // shared log is removed for everyone, so that still asks first.
  // Your own brew goes at once (its row fading out first), with Undo; the log settles in around the gap.
  if(!(GROUP&&l.by&&l.by!==ME)){const row=b.closest('.lg-e,.logentry'),go=()=>{const i=settleIn(del);if(i<0)return;
    undoToast('Brew deleted',()=>{LOG.splice(Math.min(i,LOG.length),0,l);save('bb-log',LOG);settleIn(renderLog)},()=>queue('del',l.id))};
    if(row&&!RM()&&row.animate)row.animate([{opacity:1},{opacity:0,transform:'scale(.98)'}],{duration:160,easing:'cubic-bezier(.4,0,1,1)',fill:'forwards'}).finished.then(go,go);else go();return}
  askConfirm('This removes '+l.by+'’s entry for everyone in the shared log.','Delete',true,'Delete this brew?').then(y=>{if(!y)return;if(del()<0)return;queue('del',l.id);toast('Entry deleted')})};
$('l-csv').onclick=()=>{const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const rows=[['Date','Coffee','Settings','Stars','Predicted','Notes','Flavour notes']].concat(LOG.map(l=>[l.date,l.coffee,l.settings,l.stars,l.pred,l.notes,flText(flOf(l))]));
  saveFile('brew-log.csv',new Blob(['\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n')],{type:'text/csv'}))};

/* ================= SCAN ================= */
let SC=Object.assign({origin:'',process:'washed',variety:'pinkbourbon',roast:'light',date:'',brewer:'v60',grinder:'zp6',info:null,name:'',roaster:''},load('bb-scan',{}));SC.name=str(SC.name,60);SC.roaster=str(SC.roaster,50);SC.code=str(SC.code,120);SC.link=/^https?:\/\/[^\s<>"]+$/i.test(SC.link||'')?String(SC.link).slice(0,300):'';if(!MYG.includes(SC.grinder))SC.grinder=MYG[0];
// Each new scan starts from a blank coffee: nothing from the last bag (its roast date, process or roastery) carries over.
const SC_BLANK={origin:'',blend:[],maybeBlend:[],bag:0,process:'washed',variety:'arabica',roast:'light',date:'',info:null,name:'',roaster:'',id:''};
const clearScanData=()=>Object.assign(SC,SC_BLANK);
// Reopening the app starts the scan and the dial-in fresh (your gear and calibration stay), unless Settings says to
// pick up where you left off. A reload in the same session keeps everything.
const FRESH_OPEN=(()=>{try{const first=!sessionStorage.getItem('bb-open');sessionStorage.setItem('bb-open','1');return first&&(load('bb-ui',{}).resume||'fresh')==='fresh'}catch(e){return false}})();
if(FRESH_OPEN){clearScanData();SC.blank=true;
  Object.assign(S,{rec:null,reck:null,temp:93,ratio:15,bloom:45,agit:'med',roast:'light',process:'washed',variety:'caturra',region:'',dose:15,goal:'balance',amt:'mid',age:14,tuned:null,bean:null});S.fresh=1}
if(!PROCESSES[SC.process])SC.process='washed';if(!vById(SC.variety))SC.variety='pinkbourbon';if(!['light','medium','dark'].includes(SC.roast))SC.roast='light';if(!/^\d{4}-\d{2}-\d{2}$/.test(SC.date||''))SC.date='';SC.origin=okOrigin(SC.origin);SC.blend=SC.origin==='blend'?okBlend(SC.blend):[];SC.maybeBlend=[];SC.bag=okBagG(SC.bag);if(!PBREWERS.includes(SC.brewer))SC.brewer='v60';
// Saved scans come from storage, a backup or another device: keep only well-formed ones, with known keys.
const okScan=x=>{if(!x||typeof x!=='object'||!x.sc||typeof x.sc!=='object')return null;const c=x.sc;
  if(!PROCESSES[c.process])c.process='washed';if(!vById(c.variety))c.variety='pinkbourbon';c.origin=okOrigin(c.origin);c.blend=c.origin==='blend'?okBlend(c.blend):[];c.bag=okBagG(c.bag);if(!['light','medium','dark'].includes(c.roast))c.roast='light';
  for(const k of ['name','roaster','date'])if(typeof c[k]!=='string')c[k]='';
  // The thumbnail goes into an <img>: only an inline picture is allowed.
  if(typeof x.t!=='string'||!/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.t))x.t='';if(x.info&&typeof x.info!=='object')x.info=null;return x};
let SCANS=load('bb-scans',[]).map(okScan).filter(Boolean),SAMPLE=null,IMGS=null,SFILE=null,SCTL=null;
function daysSince(d){if(!d)return 14;const t=Date.parse(d);if(isNaN(t))return 14;return clamp(Math.round((Date.now()-t)/864e5),1,90)}
function initScan(){
  $('s-origin').innerHTML='<option value="">Not sure</option>'+originOptions();
  $('s-brewer').innerHTML=brewerOptions(PBREWERS);
  $('s-mbgo').onclick=()=>{if((SC.maybeBlend||[]).length<2)return;SC.origin='blend';SC.blend=SC.maybeBlend;SC.maybeBlend=[];SC.blank=false;renderScan()};
  for(const [id,key] of [['s-origin','origin'],['s-process','process'],['s-variety','variety'],['s-brewer','brewer'],['s-date','date']])$(id).onchange=e=>{if(key!=='brewer')SC.blank=false;SC[key]=key==='variety'?effVariety(e.target.value,SC.origin):e.target.value;if(key==='brewer'&&!canGrind(SC.grinder,SC.brewer))SC.grinder=capable(SC.brewer);renderScan()};
  // Two ways in: the camera straight away, or a photo already on the phone. Typing or pasting the text is below.
  // Both show the tap first, then open the camera or the photo picker.
  $('scan-pick').onclick=()=>{if(!fromTap(openCamera))openCamera()};$('scan-choose').onclick=()=>{const go=()=>$('scan-file').click();if(!fromTap(go))go()};
  $('scan-drop').onclick=e=>{if(e.target.tagName!=='INPUT')openCamera()};
  // Type: opens the label box under the dock and puts the cursor in it.
  if($('sx-type'))$('sx-type').onclick=()=>{const t=$('scan-textbox'),o=!t.open;t.open=o;$('sx-type').setAttribute('aria-expanded',String(o));if(o)setTimeout(()=>$('scan-text').focus(),60)}; /* the hidden inputs sit inside the box, so their clicks bubble up to it */
  $('scan-cam').onchange=$('scan-file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)usePhoto(f)};
  $('scan-go').onclick=()=>runScan(true);$('scan-text-go').onclick=()=>runScan(false);$('scan-stop').onclick=()=>SCTL&&SCTL.abort();
  // Name and roastery: typed fixes show at once and update the saved scan they belong to.
  for(const [id,key,n] of [['s-name','name',60],['s-roaster','roaster',50]])$(id).oninput=e=>{SC[key]=str(e.target.value,n);if(SC.blank){SC.blank=false;renderScan()}const i=SCANS.findIndex(x=>x.id&&x.id===SC.id);if(i>=0){SCANS[i].sc[key]=SC[key];save('bb-scans',SCANS);renderScanList()}save('bb-scan',Object.assign({},SC));soon(renderScanHead)};
  renderScan();
}
function scanPrompt(extra){
  const ok=Object.entries({...ALLO(),...XO}).map(([k,o])=>k+'='+o.name.replace(/ \(.*\)$/,'')).join('; ');
  const pk=Object.entries(PROCESSES).map(([k,p])=>k+'='+p.name).join('; ');
  const vk=V.map(v=>v.id+'='+v.name).join('; ');
  return 'You are reading a specialty coffee bag, label or roaster card'+(extra?' (text below)':' (photo attached)')+'. Extract what is actually written; do not invent details. Then map to the allowed keys.\n\n'+
   'Allowed origin keys: '+ok+'\nAllowed process keys: '+pk+'\nAllowed variety keys: '+vk+'\n\n'+
   'Reply with ONLY one JSON object with these fields (use "" or [] or null when not shown):\n'+
   '{"roaster":"","coffee_name":"","country":"","origin_key":null,"region":"","producer_or_farm":"","altitude":"","varieties":[],"variety_key":null,"process":"","process_key":null,"roast_level":"light|medium|dark|unknown","roast_date":"YYYY-MM-DD or \\"\\"","bag_g":"net weight of the bag in grams, or 0","tasting_notes":[],"summary":"one or two sentences on what to expect in the cup","confidence":"high|medium|low"}\n'+
   'Use origin_key null when the country is not in the list. Choose the closest key; for a blend of varieties pick the dominant one. If the roast date has no year, assume the most recent past date. Today is '+new Date().toISOString().slice(0,10)+'.'+(extra?'\n\nLabel text:\n'+extra.slice(0,4000):'');
}
async function runScan(useImg){
  if(!SAMPLE||(useImg&&!IMGS))return runLocalScan(useImg);
  const txt=$('scan-text').value.trim();if(!useImg&&!txt){toast('Paste the label text first');return}if(useImg&&!SFILE){toast('Take or choose a photo first');return}
  SCTL=new AbortController();$('scan-stop').hidden=false;$('scan-go').disabled=true;$('scan-drop').classList.add('scanning');$('scan-status').textContent='Reading the label\u2026 this can take up to a minute.';
  try{
    const j=await SAMPLE.json(scanPrompt(useImg?'':txt),Object.assign({signal:SCTL.signal},useImg?{images:SFILE}:{}));
    if(!j||typeof j!=='object')throw{code:'invalid_json'};
    // A country the app doesn't know leaves the origin as "not sure", never the last bag's.
    SC.origin=okOrigin(j.origin_key)||originByName(j.country);
    if(j.process_key&&PROCESSES[j.process_key])SC.process=j.process_key;
    if(j.variety_key&&VBY[j.variety_key])SC.variety=j.variety_key;
    if(['light','medium','dark'].includes(j.roast_level))SC.roast=j.roast_level;
    if(/^\d{4}-\d{2}-\d{2}$/.test(j.roast_date||''))SC.date=j.roast_date;SC.bag=okBagG(j.bag_g);
    SC.name=plausibleName(j.coffee_name)?niceName(j.coffee_name).slice(0,60):'';SC.roaster=plausibleName(j.roaster)?niceName(j.roaster).slice(0,50):'';
    SC.info=j;await scanRoasterHelp(useImg?'':txt);$('scan-status').textContent='Done'+(j.confidence==='low'?'. Low confidence: check the details below.':'. Check the details below and adjust anything that looks off.')+roHowText();
    renderScan();saveScan();roLearnScan();toast('Label read');
  }catch(e){const c=e&&e.code;$('scan-status').textContent=c==='cancelled'?'Stopped.':c==='not_granted'||c==='sampling_disabled'?'Claude access for this page was declined, so fill in the details by hand.':c==='images_unavailable'?'Photo reading isn\u2019t available here; paste the label text instead.':c==='image_rejected'?'That image couldn\u2019t be read. Try a clearer, smaller photo.':c==='rate_limited'?'Too many requests right now. Try again in a little while.':c==='invalid_json'?'The label couldn\u2019t be turned into details. Try again or paste the text.':'Something went wrong reading the label. Try again.'}
  finally{$('scan-stop').hidden=true;$('scan-go').disabled=!SFILE;$('scan-drop').classList.remove('scanning')}
}
/* ---------- Reading a label on the phone itself (no Claude needed) ---------- */
// Text recognition runs in the browser with Tesseract.js (bundled in vendor/ocr, loaded only when needed).
let OCR=null,OCR_PROGRESS=null,OCR_PLAIN=false;
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('Could not load '+src));document.head.appendChild(s)})}
// Phones that can't run the faster (SIMD) reader get the plain one.
const SIMD_OK=(()=>{try{return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]))}catch(e){return false}})();
const withTimeout=(pr,ms,code)=>new Promise((ok,no)=>{const t=setTimeout(()=>no(Object.assign(new Error(code),{code})),ms);pr.then(v=>{clearTimeout(t);ok(v)},e=>{clearTimeout(t);no(e)})});
// Download a file with visible progress. The copy lands in the browser cache, so the reader picks it up from there.
async function fetchProgress(url,onBytes){const res=await withTimeout(fetch(url),30000,'stalled');if(!res.ok)throw Object.assign(new Error('download'),{code:'download',detail:url.split('/').pop()+' answered '+res.status});
  const total=res.headers.get('content-encoding')?0:+res.headers.get('content-length')||0; /* compressed in transit: the length isn't the file size */if(!res.body||!res.body.getReader){await res.arrayBuffer();onBytes(total,total);return}
  const rd=res.body.getReader();let got=0;for(;;){const {done,value}=await withTimeout(rd.read(),30000,'stalled');if(done)break;got+=value.length;onBytes(got,total)}}
// What went wrong at each attempt, shown in small print under the message so a screenshot says why.
let OCR_LOG=[];const errText=e=>((e&&e.code?e.code+': ':'')+(e&&(e.detail||e.message)||String(e))).slice(0,140);
// The same reader, published online, for when the copy bundled with the app won't load on a phone.
const OCR_CDN={js:'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/',core:'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/',lang:'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int/',blob:true};
async function startOcr(src){const core=src.core+(SIMD_OK&&!OCR_PLAIN?'tesseract-core-simd-lstm.wasm.js':'tesseract-core-lstm.wasm.js');
  if(!window.Tesseract)await loadScript(src.js+'tesseract.min.js');
  // Fetching the two big files first only shows progress in megabytes (and fills the cache). The reader loads them
  // itself either way, so a hiccup here is noted, not fatal.
  const files=[core,src.lang+'eng.traineddata.gz'],done=[0,0],size=[3.94e6,2.95e6];
  try{await Promise.all(files.map((u,k)=>fetchProgress(u,(g,t)=>{done[k]=g;size[k]=Math.max(t||size[k],g);const G=done[0]+done[1],T=size[0]+size[1];OCR_PROGRESS&&OCR_PROGRESS('download',Math.min(1,G/T),G,T)})))}
  catch(e){OCR_LOG.push('progress '+errText(e))}
  OCR_PROGRESS&&OCR_PROGRESS('start',0);
  return withTimeout(Tesseract.createWorker('eng',1,{workerPath:src.js+'worker.min.js',corePath:core,langPath:src.lang,gzip:true,workerBlobURL:!!src.blob,
    errorHandler:()=>{},logger:m=>{if(OCR_PROGRESS&&m&&typeof m.progress==='number')OCR_PROGRESS(m.status,m.progress)}}),40000,'start')}
async function ocrWorker(onProgress){OCR_PROGRESS=onProgress;
  if(!OCR){OCR_LOG=[];OCR=(async()=>{const base=new URL('vendor/ocr/',location.href).href,local={js:base,core:base,lang:base};
    try{return await startOcr(local)}catch(e){OCR_LOG.push('built-in '+errText(e));
      // Phones that can't run the faster (SIMD) reader get the plain one.
      if(SIMD_OK&&!OCR_PLAIN){OCR_PLAIN=true;try{return await startOcr(local)}catch(e2){OCR_LOG.push('plain '+errText(e2))}}
      // Last, the online copy (needs a connection).
      if(navigator.onLine!==false){OCR_PLAIN=false;try{return await startOcr(OCR_CDN)}catch(e3){OCR_LOG.push('online '+errText(e3))}}
      throw e}})().catch(e=>{OCR=null;throw e})}
  return OCR}
// Load a photo once; it is prepared (and turned, if needed) from this.
// A phone camera's photo (often 12 MP or more) is brought down to 2400 px on its long side once, here: still sharp
// enough for small print, and light enough that reading it doesn't run a phone out of memory or time.
function loadImage(file){return new Promise((ok,no)=>{const img=new Image();img.onload=()=>{URL.revokeObjectURL(img.src);const M=2400,k=Math.min(1,M/Math.max(img.width,img.height));if(k>=1){ok(img);return}
  try{const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(img,0,0,c.width,c.height);ok(c)}catch(e){ok(img)}};img.onerror=()=>no(new Error('image'));img.src=URL.createObjectURL(file)})}
// Shut the text reader down, so a scan that was stopped or ran too long can't keep it busy for the next one.
function resetOcr(){const o=OCR;OCR=null;if(o)o.then(w=>{try{w.terminate()}catch(e){}}).catch(()=>{})}
// Grey, with the contrast stretched between the darkest and lightest 2% so faded print and shadows read cleanly.
// Light text on a dark label is flipped to dark on light, which the reader handles far better. rot turns the photo
// (for bags shot sideways); max is the long side in pixels, big enough that small print stays readable (a small
// photo is enlarged up to twice its size to get there).
function prepCanvas(img,rot=0,max=2000){const k=Math.min(2,max/Math.max(img.width,img.height)),w=Math.round(img.width*k),h=Math.round(img.height*k),side=rot%180!==0;
  const c=document.createElement('canvas');c.width=side?h:w;c.height=side?w:h;const x=c.getContext('2d');x.filter='grayscale(1)';
  x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(img,-w/2,-h/2,w,h);x.setTransform(1,0,0,1,0,0);x.filter='none';
  const d=x.getImageData(0,0,c.width,c.height),px=d.data,hist=new Uint32Array(256),N=px.length/4;for(let q=0;q<px.length;q+=4)hist[px[q]]++;
  // Only the brightest 0.3% is clipped: on a dark bag the light text itself is a tiny share of the photo.
  let a=0,lo=0,hi=255;for(let t=0;t<256;t++){a+=hist[t];if(a>N*.02){lo=t;break}}a=0;for(let t=255;t>=0;t--){a+=hist[t];if(a>N*.003){hi=t;break}}
  // Light text on a dark label is flipped to dark on light. Judge that from the middle of the photo, where the label
  // is, so a dark table or bag around a white sticker doesn't flip it.
  const mid=(lo+hi)/2,W=c.width,H=c.height;let dark=0,n=0;for(let y=Math.round(H*.25);y<H*.75;y+=2)for(let i=Math.round(W*.25);i<W*.75;i+=2){n++;if(px[(y*W+i)*4]<mid)dark++}
  const inv=dark>n*.5,span=Math.max(1,hi-lo);
  for(let q=0;q<px.length;q+=4){let v=(px[q]-lo)*255/span;v=v<0?0:v>255?255:v;if(inv)v=255-v;px[q]=px[q+1]=px[q+2]=v}x.putImageData(d,0,0);return c}
// Uneven light (glare, a shadow across the bag): compare each pixel with its own neighbourhood instead of the whole
// photo, so text under a bright patch keeps its contrast. Works on a canvas prepared above (dark text on light).
function evenLight(c){const x=c.getContext('2d'),W=c.width,H=c.height,d=x.getImageData(0,0,W,H),px=d.data,I=new Float64Array((W+1)*(H+1)),r=Math.max(12,Math.round(Math.min(W,H)/28));
  for(let y=0;y<H;y++){let row=0;for(let i=0;i<W;i++){row+=px[(y*W+i)*4];I[(y+1)*(W+1)+i+1]=I[y*(W+1)+i+1]+row}}
  for(let y=0;y<H;y++){const y0=Math.max(0,y-r),y1=Math.min(H,y+r+1);for(let i=0;i<W;i++){const x0=Math.max(0,i-r),x1=Math.min(W,i+r+1),n=(y1-y0)*(x1-x0),
    m=(I[y1*(W+1)+x1]-I[y0*(W+1)+x1]-I[y1*(W+1)+x0]+I[y0*(W+1)+x0])/n,q=(y*W+i)*4,v=px[q]<m*.86&&m-px[q]>10?0:255;px[q]=px[q+1]=px[q+2]=v}}
  x.putImageData(d,0,0);return c}
// How useful a reading is: coffee details found count most, then the reader's own confidence.
const readScore=(info,conf)=>(info.origin_key?30:0)+(info.variety_key?25:0)+(info.process_key?25:0)+(info.roast_date?10:0)+((info.tasting_notes||[]).length?10:0)+(conf||0)/2;
// Read a label photo. If the first pass finds nothing (often a bag shot sideways or upside down), try the photo
// turned, quickly at a smaller size, and read the best way round properly.
// Each line the reader found, with its size and place as a share of the photo's width, so readings at different
// sizes can be merged and the biggest type (usually the coffee's name) picked out.
// On a tilted photo a long line's box is taller than its type, so the height is taken back by the slope of its
// baseline: the name's lines then still match in size, whatever their length.
const ocrLines=(r,c)=>(r.data.lines||[]).map(l=>{const b=l.bbox,bl=l.baseline,w=b.x1-b.x0,box=b.y1-b.y0,
  ok=bl&&bl.x1-bl.x0>w*.5,sl=ok?Math.max(-.3,Math.min(.3,(bl.y1-bl.y0)/(bl.x1-bl.x0))):0,h=Math.max(box*.45,box-Math.abs(sl)*w),
  // Its place is where it starts, at the left: lines of one column then line up even when one runs on much longer.
  y=ok?Math.max(b.y0,Math.min(b.y1-h,bl.y0+(b.x0-bl.x0)*sl-h)):b.y0;
  return{t:(l.text||'').trim(),x:b.x0/c.width,y:y/c.width,h:h/c.width,w:w/c.width,conf:l.confidence||0}}).filter(l=>l.t);
// Big headline type is often missed at full size (each letter is too large for the reader), so the photo is also read
// small. Lines only the small reading saw are added in their place.
function mergeLines(a,b){const have=fold(a.map(l=>l.t).join(' ')).replace(/[^a-z0-9]/g,'');const out=a.slice();
  for(const l of b){const k=fold(l.t).replace(/[^a-z0-9]/g,'');// Skip it when a line in the same place already reads the same (a letter or two apart). Two columns read as one
    // line ("H PROCESS: Washed") don't count, so the headline the small reading saw cleanly is kept.
    const dup=o=>{const ok=fold(o.t).replace(/[^a-z0-9]/g,'');return Math.abs(o.y-l.y)<l.h*.5&&Math.abs(o.x-l.x)<l.h&&(ok.includes(k.slice(0,Math.ceil(k.length/2)))||ok.includes(k.slice(-Math.ceil(k.length/2))))};
    if(k.length>=3&&l.conf>=55&&!have.includes(k)&&!out.some(dup))out.push(l)}
  return out.sort((p,q)=>p.y-q.y||p.x-q.x)}
// The reader's own page layout setting (one block of text), put back after any special reading.
const PSM_DEF='6';
// Where the writing is in a photo. A bag photo is mostly bag: the label's print is a fraction of the frame, and read
// at the whole photo's scale its small type is too small to read. Edges are counted in a grid on a small copy; cells
// much busier than the photo's typical cell are writing (or pattern), and the busiest group of them, with any other
// sizeable group, makes the box. vertical: the lines run up and down (a photo taken sideways).
function textBox(img){const S=Math.min(1,640/Math.max(img.width,img.height)),W=Math.max(1,Math.round(img.width*S)),H=Math.max(1,Math.round(img.height*S));
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H);const px=x.getImageData(0,0,W,H).data;
  const g=new Uint8Array(W*H);for(let i=0;i<W*H;i++)g[i]=(px[i*4]*77+px[i*4+1]*150+px[i*4+2]*29)>>8;
  const E=new Uint8Array(W*H),C=12,cw=Math.ceil(W/C),ch=Math.ceil(H/C),cell=new Float32Array(cw*ch);
  for(let y=1;y<H-1;y++)for(let i=1;i<W-1;i++){const k=y*W+i,a=Math.abs(g[k+1]-g[k-1]),b=Math.abs(g[k+W]-g[k-W]);if(a+b>48){E[k]=a>=b?1:2;cell[((y/C)|0)*cw+((i/C)|0)]++}}
  const sorted=Array.from(cell).sort((a,b)=>a-b),med=sorted[sorted.length>>1],th=Math.max(C*C*.06,med*2.5);
  const on=new Uint8Array(cw*ch);for(let k=0;k<on.length;k++)if(cell[k]>th)on[k]=1;
  // Join neighbouring busy cells (letters in a word, lines in a block), then group them.
  const dil=new Uint8Array(cw*ch);for(let y=0;y<ch;y++)for(let i=0;i<cw;i++)if(on[y*cw+i])for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const yy=y+dy,xx=i+dx;if(yy>=0&&yy<ch&&xx>=0&&xx<cw)dil[yy*cw+xx]=1}
  const lab=new Int32Array(cw*ch).fill(-1),groups=[];for(let k=0;k<dil.length;k++){if(!dil[k]||lab[k]>=0)continue;const gr={x0:1e9,y0:1e9,x1:-1,y1:-1,sum:0},st=[k];lab[k]=groups.length;
    while(st.length){const q=st.pop(),qy=(q/cw)|0,qx=q%cw;gr.x0=Math.min(gr.x0,qx);gr.x1=Math.max(gr.x1,qx);gr.y0=Math.min(gr.y0,qy);gr.y1=Math.max(gr.y1,qy);if(on[q])gr.sum+=cell[q];
      for(const n of [q-1,q+1,q-cw,q+cw]){if(n<0||n>=dil.length||(n===q-1&&qx===0)||(n===q+1&&qx===cw-1))continue;if(dil[n]&&lab[n]<0){lab[n]=groups.length;st.push(n)}}}groups.push(gr)}
  if(!groups.length)return null;groups.sort((a,b)=>b.sum-a.sum);const top=groups[0];let b={x0:top.x0,y0:top.y0,x1:top.x1,y1:top.y1};
  for(const gr of groups.slice(1))if(gr.sum>top.sum*.25){b.x0=Math.min(b.x0,gr.x0);b.y0=Math.min(b.y0,gr.y0);b.x1=Math.max(b.x1,gr.x1);b.y1=Math.max(b.y1,gr.y1)}
  const pad=1,X0=Math.max(0,(b.x0-pad)*C),Y0=Math.max(0,(b.y0-pad)*C),X1=Math.min(W,(b.x1+1+pad)*C),Y1=Math.min(H,(b.y1+1+pad)*C);
  // Lines of text make the row profile of edges rise and fall (line, gap, line); sideways text does it by column.
  const rows=new Float32Array(Y1-Y0),cols=new Float32Array(X1-X0);for(let y=Y0;y<Y1;y++)for(let i=X0;i<X1;i++)if(E[y*W+i]){rows[y-Y0]++;cols[i-X0]++}
  const cv=a=>{let m=0;for(const v of a)m+=v;m/=a.length||1;let d=0;for(const v of a)d+=(v-m)**2;return m?Math.sqrt(d/(a.length||1))/m:0};
  return{x:X0/S,y:Y0/S,w:(X1-X0)/S,h:(Y1-Y0)/S,vertical:cv(cols)>cv(rows)*1.25}}
function cropTo(img,b){const c=document.createElement('canvas');c.width=Math.round(b.w);c.height=Math.round(b.h);c.getContext('2d').drawImage(img,b.x,b.y,b.w,b.h,0,0,c.width,c.height);return c}
async function readLabelImage(w,file,onStatus){const photo=await loadImage(file);
  // The extra readings below are optional: past this budget, the best reading so far is used.
  const t0=performance.now(),budget=NATIVE?45000:70000,more=()=>performance.now()-t0<budget;
  // Read the writing, not the bag: crop to it when it fills well under half the photo.
  const tb=textBox(photo),small=tb&&tb.w*tb.h<photo.width*photo.height*.5;let img=small?cropTo(photo,tb):photo;
  const read=async c=>{const r=await w.recognize(c),text=r.data.text||'',info=parseLabel(text);return{text,info,conf:r.data.confidence||0,score:readScore(info,r.data.confidence),lines:ocrLines(r,c)}};
  // Full size for the small print, then small for the headlines.
  const readBoth=async rot=>{const A=await read(prepCanvas(img,rot));let B=null;
    // Read as scattered text, so a headline beside a column of details comes back on its own.
    try{await w.setParameters({tessedit_pageseg_mode:'11'});B=await read(prepCanvas(img,rot,900))}catch(e){}finally{try{await w.setParameters({tessedit_pageseg_mode:PSM_DEF})}catch(e){}}
    if(!B)return A;const lines=mergeLines(A.lines,B.lines);
    // For picking the name, every confident line counts, even one the full-size reading also saw (it may have garbled it).
    const geo=A.lines.concat(B.lines.filter(l=>l.conf>=55&&l.t.length>=3)).sort((p,q)=>p.y-q.y||p.x-q.x);if(lines.length===A.lines.length)return Object.assign(A,{geo});
    // The details are read from the full-size text; the extra lines go after it, mostly to supply the name.
    const text=A.text+'\n'+lines.filter(l=>!A.lines.includes(l)).map(l=>l.t).join('\n'),info=parseLabel(text,geo);return{text,info,conf:A.conf,score:readScore(info,A.conf),lines,geo}};
  // A photo taken sideways is turned before reading; which way round is settled by a quick reading of each.
  let r0=0;if(tb&&tb.vertical){onStatus&&onStatus(90);let bs=-1;for(const rot of [90,270]){const r=await read(prepCanvas(img,rot,1300));if(r.score>bs){bs=r.score;r0=rot}}}
  let best=await readBoth(r0);best.rot=r0;if(best.geo)best.info=parseLabel(best.text,best.geo);
  const gaps=i=>!i.origin_key+!i.variety_key+!i.process_key;
  // Something read but details missing: try again with the light evened out, and as scattered text (labels laid out
  // in boxes and columns), then read everything found together.
  // A missing origin or process gets both extra readings. A missing variety (many bags never name one) gets only the
  // evened-out one, the cheap fix for glare washing out part of a line.
  if(gaps(best.info)&&gaps(best.info)<3&&more()){onStatus&&onStatus('more');const core=!best.info.origin_key||!best.info.process_key;
    const texts=[best.text];for(const [canvas,psm] of [[evenLight(prepCanvas(img,best.rot)),PSM_DEF],...(core?[[prepCanvas(img,best.rot),'11']]:[])]){try{if(psm!==PSM_DEF)await w.setParameters({tessedit_pageseg_mode:psm});const r=await w.recognize(canvas);texts.push(r.data.text||'')}catch(e){}finally{if(psm!==PSM_DEF)try{await w.setParameters({tessedit_pageseg_mode:PSM_DEF})}catch(e){}}}
    const both=texts.join('\n'),info=parseLabel(both,best.geo),sc=readScore(info,0);if(gaps(info)<gaps(best.info)||sc>best.score){const keep=best;best={text:both,info,score:sc,rot:keep.rot,geo:keep.geo};
      // Keep the clean first reading's name and roaster when it had them.
      if(keep.info.coffee_name)best.info.coffee_name=keep.info.coffee_name;if(keep.info.roaster)best.info.roaster=keep.info.roaster;
      // …unless the evened-out reading saw more of the same name ("Nyamas" under glare, "Nyamasheke" after).
      const ev=parseLabel(texts[1]||'').coffee_name,kn=keep.info.coffee_name;if(ev&&(!kn||(fold(ev).startsWith(fold(kn).slice(0,4))&&ev.length>kn.length)))best.info.coffee_name=ev}}
  if(!best.info.origin_key&&!best.info.variety_key&&!best.info.process_key){
    for(const rot of [90,270,180]){if(!more())break;onStatus&&onStatus(rot);const r=await read(prepCanvas(img,rot,1300));if(r.score>best.score+8){r.rot=rot;best=r}}
    if(best.rot&&more()){const r=await readBoth(best.rot);if(r.score>=best.score){r.rot=best.rot;best=r}}}
  // The crop missed something (a roastery printed far from the label): read the whole photo too and keep the better.
  if(small&&gaps(best.info)&&more()){img=photo;const r=await readBoth(best.rot||0);r.rot=best.rot||0;if(r.geo)r.info=parseLabel(r.text,r.geo);if(gaps(r.info)<gaps(best.info)||(gaps(r.info)===gaps(best.info)&&r.score>best.score))best=r}
  return best}
const fold=t=>String(t).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[’']/g,"'");
const reEsc=t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
// Find the longest alias that appears as a whole word or phrase.
function findBest(text,entries){let best=null;for(const [alias,val] of entries){if(alias.length<3)continue;const m=new RegExp('(^|[^a-z0-9])'+reEsc(alias)+'($|[^a-z0-9])').exec(text);
  if(m&&(!best||alias.length>best.alias.length))best={alias,val,at:m.index}}return best}
// The country named first on the label (a blend lists its main origin first).
function findFirst(text,entries){const all=findAll(text,entries);return all.length?all[0]:null}
// Every alias found, in label order; where matches overlap, the longer one wins ("pink bourbon" over "bourbon").
function findAll(text,entries){const hits=[];for(const [alias,val] of entries){if(alias.length<3&&!/^[a-z]\d$/.test(alias))continue;const re=new RegExp('(^|[^a-z0-9])('+reEsc(alias)+')(?=$|[^a-z0-9])','g');let m;
    while(m=re.exec(text)){const at=m.index+m[1].length;hits.push({alias,val,at,end:at+alias.length})}}
  hits.sort((a,b)=>a.at-b.at||b.alias.length-a.alias.length);const out=[];for(const h of hits){const o=out.find(x=>h.at<x.end&&x.at<h.end);if(!o)out.push(h);else if(h.alias.length>o.alias.length)out[out.indexOf(o)]=h}return out}
let LEX=null;
function lexicon(){if(LEX)return LEX;
  const strip=n=>fold(n).replace(/\([^)]*\)/g,' ').replace(/["“”]/g,'').replace(/\s+/g,' ').trim();
  const V_EXTRA={geisha:['geisha','gesha'],landrace:['heirloom','ethiopian landrace','ethiopian landraces','ethiopian heirloom','landrace'],jarc:['jarc','74110','74112','74158'],robusta:['robusta','canephora'],
    liberica:['liberica','excelsa'],yemenia:['yemenia','yemeni landrace'],udaini:['udaini','odaini','oudaini','udayni','udeini'],dawairi:['dawairi','dawayri','dawairy','duwairi','dawari'],tufahi:['tufahi','tuffahi','tofahi','tufahy','tuffahy'],jaadi:['jaadi',"ja'adi",'ja’adi','ja adi','jaady'],kent:['kent','s795','s 795'],laurina:['laurina','bourbon pointu'],catuai:['catuai','red catuai','yellow catuai'],
    castillo:['castillo'],ruiru:['ruiru 11','ruiru','batian'],jackson:['jackson','mibirizi'],centroamericano:['centroamericano','h1'],bourbon:['bourbon','red bourbon','borbon','bourbon rojo','bourbon vermelho'],kona:['kona typica'],
    sl28:['sl28','sl 28','sl-28'],aji:['bourbon aji','aji bourbon','aji'],ombligon:['ombligon'],mayaguez:['bourbon mayaguez','mayaguez'],sigarar:['sigarar utang','sigararutang'],costarica95:['costa rica 95','cr95','cr 95'],topazio:['topazio'],typicamejorado:['typica mejorado'],rumesudan:['rume sudan'],mokka:['mokka','maui mokka'],obata:['obata'],sl34:['sl34','sl 34','sl-34'],pinkbourbon:['pink bourbon','bourbon rosado','borbon rosado'],yellowbourbon:['yellow bourbon','bourbon amarelo','bourbon amarillo'],caturra:['caturra'],catuai:['catuai','red catuai','yellow catuai','catuai amarelo','catuai vermelho'],
    kurume:['kurume'],wolisho:['wolisho','welisho','wolicho'],papayo:['papayo','typica papayo'],sl14:['sl14','sl 14','sl-14'],k7:['k7','k 7','k-7'],aruzi:['bourbon aruzi','aruzi'],acaia:['acaia'],cenicafe1:['cenicafe 1','cenicafe1','cenicafe uno'],ihcafe90:['ihcafe 90','ihcafe90','ihcafe-90'],anacafe14:['anacafe 14','anacafe14','anacafe-14'],paraiso:['paraiso'],kimono:['kimono'],
    // Also a place: Lempira is a Honduran region and Dega an Ethiopian word for the highlands, so these count only on a Variety line.
    lempira:[],dega:[]};
  const V_LINE=[['lempira','lempira'],['dega','dega']];
  const vars=[];for(const v of V){if(v.id==='arabica')continue; /* "100% Arabica" on a bag says nothing about the variety */for(const a of (V_EXTRA[v.id]||[strip(v.name)]))vars.push([a,v.id])}
  const varsLine=[...vars,...V_LINE];
  const P_EXTRA={washed:['washed','fully washed','wet process','wet processed','lavado','lavada','lave'],doublewashed:['double washed','kenyan process','kenya process'],ecopulped:['eco pulped','eco-pulped','demucilaged'],
    natural:['natural','dry process','dry processed','sun dried','sun-dried','natural seco','secado al sol'],pulpednatural:['pulped natural','cereja descascada','descascado'],wethulled:['wet hulled','wet-hulled','giling basah'],honey:['honey','miel','honey process'],hydrohoney:['hydro honey','hydro honey process','hydro-honey','hydrohoney'],anaerobichoney:['anaerobic honey','honey anaerobic','miel anaerobico'],doubleanaerobic:['double anaerobic','doble anaerobico','double anaerobico'],mountainwater:['mountain water'],
    whitehoney:['white honey','yellow honey','miel amarilla','miel blanca'],redhoney:['red honey','miel roja'],blackhoney:['black honey','miel negra'],anaerobic:['anaerobic','anaerobico','anaerobica','anaerobio'],anaerobicnatural:['anaerobic natural','natural anaerobico','natural anaerobic'],anaerobicwashed:['anaerobic washed','lavado anaerobico'],
    carbonichoney:['carbonic honey','carbonic maceration honey','cm honey'],carbonic:['carbonic maceration','carbonic'],alchemy:['alchemy process','alchemy'],lactic:['lactic'],yeast:['yeast'],koji:['koji'],extended:['extended fermentation'],thermalshock:['thermal shock'],mossto:['mossto'],supernatural:['supernatural','super natural'],dryferment:['dry fermented','dry fermentation','dry ferment'],aerobic:['aerobic fermentation','aerobic natural','aerobic washed','aerobic'],wine:['wine process','winey natural','wine natural'],coldferment:['cold fermentation','cold ferment','cold fermented','fermentacion en frio'],nitro:['nitro washed','nitro natural','nitrogen fermentation','nitro fermentation','nitrogen flushed'],slowdry:['dark room','slow dry','slow dried','dark room dried'],raisin:['raisin process','raisin natural','passa','uva pasa','dried on the branch','dried on the tree'],
    coferment:['co-ferment','co-fermented','coferment','cofermented','co ferment'],infused:['infused'],barrelaged:['barrel aged','barrel-aged'],monsooned:['monsooned'],aged:['aged green'],
    swisswater:['swiss water'],sugarcane:['sugarcane','sugar cane','ethyl acetate','ea decaf'],co2decaf:['co2 decaf','co2 process'],mcdecaf:['methylene chloride']};
  const procs=[];for(const k in PROCESSES)for(const a of (P_EXTRA[k]||[strip(PROCESSES[k].name)]))procs.push([a,k]);
  // Roasting hubs (Japan, Australia, Oman…) are kept apart: their names are only taken from an "Origin:" line.
  const countries=[],regions=[],hubs=[];for(const [k,o] of Object.entries({...ALLO(),...XO})){const n=fold(o.name);const main=n.replace(/\(.*$/,'').trim();(o.hub?hubs:countries).push([main,k]);
    const inner=(n.match(/\(([^)]*)\)/)||[])[1];if(inner)regions.push([inner.trim(),k]);for(const r of o.subs||[])for(const part of fold(r).replace(/\([^)]*\)/g,'').split(/[:,/]/))if(part.trim())regions.push([part.trim(),k])}
  countries.push(['cote d\'ivoire','ivorycoast'],['ivory coast','ivorycoast'],['png','png'],['congo','drc'],['drc','drc'],['usa hawaii','kona']);
  const notes=new Set();for(const v of V)(v.notes||[]).forEach(n=>notes.add(fold(n)));for(const k in PROCESSES)(PROCESSES[k].notes||[]).forEach(n=>notes.add(fold(n)));
  ['chocolate','dark chocolate','milk chocolate','caramel','toffee','honey','brown sugar','molasses','vanilla','almond','hazelnut','walnut','peach','apricot','nectarine','plum','cherry','blackcurrant','blueberry','strawberry','raspberry','blackberry','grape','lemon','lime','orange','grapefruit','bergamot','mandarin','tangerine','pineapple','mango','papaya','passion fruit','lychee','guava','coconut','banana','apple','green apple','pear','jasmine','rose','hibiscus','lavender','floral','black tea','green tea','earl grey','cinnamon','clove','cardamom','nutmeg','tamarind','red wine','whisky','rum','cola','white wine','sparkling wine','champagne','rose wine','cider','brandy','iced tea','peach tea','peach iced tea','lemon iced tea','white tea','jasmine tea','oolong','rooibos','honeysuckle','coffee blossom','orange blossom','lemon blossom','elderflower','chamomile','lilac','violet','magnolia','gardenia','lily','peony','geranium','yuzu','kumquat','lemonade','turkish delight','ginger ale','ginger beer','cherry cola','root beer','cream soda','orange juice','grape juice','kombucha','tonic','sangria','apple pie','brownie','cheesecake','key lime pie','black forest','baklava','marmalade','marshmallow','jam','maple','date','fig','raisin','cacao','cocoa','nougat','marzipan','butterscotch','panela','sugarcane','melon','watermelon','kiwi','pomegranate','cranberry','rhubarb','sweet','juicy','bright','silky'].forEach(n=>notes.add(n));
  return LEX={vars,varsLine,procs,countries,hubs,regions,notes:[...notes].filter(n=>n.length>2)}}
const MONTHS={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,sept:9,oct:10,nov:11,dec:12};
// The bag's weight: "250g", "Net wt 12 oz (340 g)", "1 kg", "Netto 500 g". Grams win over ounces when both are printed;
// a weight next to a weight word wins over one elsewhere (a recipe on the back: "18 g in, 300 g out"). 50 g to 2.5 kg.
function okBagG(g){g=Math.round(+g||0);return g>=50&&g<=2500?g:0}
function findWeight(raw){const t=fold(raw),c=[];let m;const near=at=>/\b(net|weight|wt|peso|poids|inhalt|netto|contenido|conteudo|nett)\b/.test(t.slice(Math.max(0,at-24),at));
  const add=(g,at,unit)=>{g=Math.round(g);if(g>=50&&g<=2500)c.push({g,at,w:(near(at)?4:0)+(unit==='g'?2:unit==='kg'?2:1)+([125,150,200,225,227,250,300,340,350,454,500,907,1000].includes(g)?1:0)})};
  const re=/(\d+(?:[.,]\d+)?)\s?(kg|kilo\w*|g|gr|grams?|gramm\w*|oz|ounces?)\b/g;
  while(m=re.exec(t)){const v=+m[1].replace(',','.'),u=m[2];if(/^k/.test(u))add(v*1000,m.index,'kg');else if(/^o/.test(u))add(v*28.35,m.index,'oz');else{if(/^\d+[.,]\d+$/.test(m[1]))continue;add(v,m.index,'g')}}
  if(!c.length)return 0;c.sort((a,b)=>b.w-a.w||a.at-b.at);return c[0].g}
function findDate(raw){const t=fold(raw),now=new Date(),cands=[];
  // A best-before or expiry date is never the roast date.
  const exp=at=>/\b(best\s*before|best\s*by|use\s*by|expir\w*|exp\.?|bb|consumir antes|vence)\W{0,3}$/.test(t.slice(Math.max(0,at-22),at).trim());
  const add=(y,m,d,at)=>{const yr=!!+y;y=+y;m=+m;d=+d;if(exp(at))return;if(!y)y=now.getFullYear();else if(y<100)y+=2000;if(m<1||m>12||d<1||d>31)return;let dt=new Date(y,m-1,d);if(dt>now&&!yr)dt=new Date(y-1,m-1,d); /* no year printed: assume the most recent one */
    if(dt>now||now-dt>400*864e5)return;cands.push({iso:dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0'),at})};
  // The reader often takes a 0 for a 6, 8 or 9 ("2626-99-39" for 2026-09-30): an impossible date is tried with those
  // digits put back to 0, and kept only if that makes a real, recent date.
  const zeroes=v=>{const out=[v],idx=[...v].map((c,i)=>/[689]/.test(c)?i:-1).filter(i=>i>=0);for(let mask=1;mask<1<<idx.length&&mask<64;mask++){let w=[...v];idx.forEach((i,b)=>{if(mask>>b&1)w[i]='0'});out.push(w.join(''))}return out};
  const addFix=(y,mo,d,at)=>{const n=cands.length;add(y,mo,d,at);if(cands.length>n)return;
    for(const Y of zeroes(String(y)))for(const M of zeroes(String(mo)))for(const D of zeroes(String(d))){add(Y,M,D,at);if(cands.length>n)return}};
  let m;const r1=/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/g;while(m=r1.exec(t))addFix(m[1],m[2],m[3],m.index);
  // Day first, as on most bags; when that can't be a date (11/25/2026), month first, as in the US. Spaces around the
  // marks are allowed ("10 / 11 / 26").
  const r2=/(\d{1,2})\s?[/.\-]\s?(\d{1,2})\s?[/.\-]\s?(\d{2,4})\b/g;while(m=r2.exec(t)){const n=cands.length;add(m[3],m[2],m[1],m.index);if(cands.length===n&&+m[2]>12)add(m[3],m[1],m[2],m.index)}
  // Run together: 20261029 (only right after a roast word, so a batch or lot number isn't taken for a date).
  const r5=/(roast\w*|tostad\w*|torrad\w*|r[oö]st\w*|rd)\W{0,12}(20\d{2})(\d{2})(\d{2})\b/g;while(m=r5.exec(t))add(m[2],m[3],m[4],m.index+m[1].length);
  const mon='(jan|feb|mar|apr|may|jun|jul|aug|sept|sep|oct|nov|dec)[a-z]*\\.?';
  const r3=new RegExp('(\\d{1,2})(?:st|nd|rd|th)?\\s+'+mon+'(?:,?\\s+(\\d{2,4}))?','g');while(m=r3.exec(t))add(m[3]||0,MONTHS[m[2]],m[1],m.index);
  const r4=new RegExp(mon+'\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{2,4}))?','g');while(m=r4.exec(t))add(m[3]||0,MONTHS[m[1]],m[2],m.index);
  if(!cands.length)return null;const k=t.search(/roast|tostad|torrad|tueste/);if(k<0)return cands[0].iso;cands.sort((a,b)=>Math.abs(a.at-k)-Math.abs(b.at-k));return cands[0].iso}
// Turn label text into the same fields the Claude reader returns.
// OCR turns specks and logos into fragments like "i 2 ob". A real name has mostly letters and at least one proper word.
const cleanLine=x=>String(x||'').replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}).]+$/gu,'').replace(/\s+/g,' ').trim()
const niceName=x=>{x=cleanLine(x);return /\p{Ll}/u.test(x)?x:x.toLowerCase().replace(/(^|[\s\-'’.&(])(\p{L})/gu,(m,a,c)=>a+c.toUpperCase())};
const scRoaster=x=>x.sc&&typeof x.sc.roaster==='string'?x.sc.roaster:(x.info&&x.info.roaster)||'';
/* ---------- The scanner's memory of roasteries ----------
   A scan should know a roastery you've had before, even when the label hides its name.
   1. Your spelling: a name read as "KUF ROASTERY" or "Kuf" becomes the "Kuf Roastery" you already have.
   2. The words on its bags: each roastery keeps the distinctive words its scanned bags carried (its web address,
      handle, brand mark, the line under its logo). A new label sharing them is that roastery's.
   3. The look of its bags: a tiny colour layout of each bag photo in your gallery (8×8, made once, kept here). A new
      bag laid out and coloured like one you've had, from the same maker, is very likely theirs, even for another coffee.
   Kept in bb-romem: t = roastery → {word: times seen}, v = coffee id → [roastery, colour layout]. */
const RO_GENERIC=new Set(['coffee','coffees','roastery','roasters','roaster','roasting','roasted','co','company','cafe','caffe','the','and','specialty','speciality','lab','house','beans','bean']);
let RMEM=(()=>{const o=load('bb-romem',null);return{t:o&&o.t&&typeof o.t==='object'?o.t:{},v:o&&o.v&&typeof o.v==='object'?o.v:{}}})();
const saveRmem=()=>save('bb-romem',RMEM);
const roNorm=n=>fold(String(n||'')).replace(/&/g,' and ').replace(/[^a-z0-9 ]+/g,' ').split(' ').filter(w=>w&&!RO_GENERIC.has(w)).join('');
function knownRoasters(){const m=new Map();for(const b of (bbReady(()=>BEANS)?BEANS:[]))if(b.roaster&&b.roaster.trim())m.set(b.roaster.trim(),(m.get(b.roaster.trim())||0)+1);
  for(const x of SCANS){const r=scRoaster(x);if(r&&!m.has(r.trim()))m.set(r.trim(),0)}for(const n of (bbReady(()=>roAdded)?roAdded():[]))if(!m.has(n))m.set(n,0);return [...m.keys()].sort((a,b)=>m.get(b)-m.get(a))}
// 1. A name read off a label, in the spelling you already use for that roastery (or as read, if it's new to you).
function roCanon(name){const k=roNorm(name);if(k.length<2)return name;
  // The same once "Roastery", "Coffee" and the like are set aside; or one a long start of the other ("Spirit Hub" and
  // "Spirithub Coffee"), never a short one ("Kuf" is not "Kufa").
  const same=(a,b)=>a===b||(Math.min(a.length,b.length)>=5&&(a.startsWith(b)||b.startsWith(a))&&Math.min(a.length,b.length)/Math.max(a.length,b.length)>=.7);
  for(const n of knownRoasters()){const m=roNorm(n);if(m&&same(m,k))return n}return name}
// The words of a label worth remembering: not numbers, coffee words or anything every bag says.
const RO_COMMON=/^(roast(ed|ing)?|date|best|before|net|weight|wt|grams?|kg|oz|altitude|masl|metres?|meters?|process(ed)?|notes?|tasting|cupping|farm|finca|region|producer|variety|varietal|harvest|crop|lot|origin|country|light|medium|dark|filter|espresso|omni|whole|ground|natural|washed|honey|anaerobic|arabica|single|blend|fruity|sweet|floral|chocolate|cocoa|caramel|berry|citrus|with|from|for|our|your|this|that|www|http|https|com|net)$/;
function roWords(text){const out=new Set(),raw=String(text||'');
  for(const h of raw.match(/(?:www\.|https?:\/\/)?[\w\-]+\.(?:com|coffee|cafe|co|shop|sa|ae|kw|om|qa|bh)\b|@[a-z0-9_.]{3,30}/gi)||[])out.add('#'+fold(h).replace(/^(https?:\/\/)?(www\.)?/,''));
  for(const w of fold(raw).split(/[^a-z0-9؀-ۿ]+/))if(w.length>=3&&!/^\d+$/.test(w)&&!RO_COMMON.test(w)&&!RO_GENERIC.has(w)&&!(typeof ALLO==='function'&&ALLO()[w]))out.add(w);
  return out}
function roLearnWords(name,text){if(!name||!text)return;const k=name.trim(),t=RMEM.t[k]||(RMEM.t[k]={});for(const w of roWords(text))t[w]=(t[w]||0)+1;
  // Keep the words seen most (a roastery's own words come back on every bag).
  const e=Object.entries(t);if(e.length>160){e.sort((a,b)=>b[1]-a[1]);RMEM.t[k]=Object.fromEntries(e.slice(0,160))}saveRmem()}
// 2. The roastery whose bags share this label's words. A word counts less the more roasteries have it, and a web
// address or handle counts most. Nothing unless one roastery clearly leads.
function roByWords(text){const W=roWords(text);if(!W.size)return'';const has={};for(const [r,t] of Object.entries(RMEM.t))for(const w in t)if(W.has(w))(has[w]=has[w]||[]).push(r);
  const sc={};for(const [w,rs] of Object.entries(has))for(const r of rs)sc[r]=(sc[r]||0)+(w[0]==='#'?3:1)/rs.length;
  const top=Object.entries(sc).sort((a,b)=>b[1]-a[1]);if(!top.length||top[0][1]<2)return'';if(top[1]&&top[1][1]*1.5>top[0][1])return'';return top[0][0]}
// 3. A photo's colour layout: the middle of the picture shrunk to 8×8, three numbers a square.
const roImg=src=>new Promise((ok,no)=>{const img=new Image(),u=typeof src==='string'?src:URL.createObjectURL(src);img.onload=()=>{if(u!==src)URL.revokeObjectURL(u);ok(img)};img.onerror=()=>no(new Error('image'));img.src=u});
async function roLook(src){try{const img=await roImg(src),c=document.createElement('canvas');c.width=c.height=8;const x=c.getContext('2d',{willReadFrequently:true});
  const m=Math.min(img.width,img.height)*.86,sx=(img.width-m)/2,sy=(img.height-m)/2;x.drawImage(img,sx,sy,m,m,0,0,8,8);const d=x.getImageData(0,0,8,8).data,v=[];
  for(let i=0;i<d.length;i+=4)v.push(d[i],d[i+1],d[i+2]);return btoa(String.fromCharCode(...v))}catch(e){return''}}
const roLookDist=(a,b)=>{const x=atob(a),y=atob(b);if(x.length!==y.length)return 1;let s=0;for(let i=0;i<x.length;i++)s+=Math.abs(x.charCodeAt(i)-y.charCodeAt(i));return s/x.length/255};
// The roastery whose bags look most like this one, if it's close and no other roastery's bag is nearly as close.
async function roByLook(src){const v=await roLook(src);if(!v)return'';const best={};for(const [r,lv] of Object.values(RMEM.v)){if(!r||!lv)continue;const d=roLookDist(v,lv);if(best[r]==null||d<best[r])best[r]=d}
  const top=Object.entries(best).sort((a,b)=>a[1]-b[1]);if(!top.length||top[0][1]>.085)return'';if(top[1]&&top[1][1]-top[0][1]<.03)return'';return top[0][0]}
// The gallery's bag photos are learnt a few at a time while the phone is idle: each coffee once (and again if its
// photo or roastery changes, see roForget).
function roLearnGallery(){if(!bbReady(()=>BEANS)||!window.BEANS_OK)return;const ids=new Set(BEANS.map(b=>b.id));let ch=false;
  for(const k of Object.keys(RMEM.v))if(!k.startsWith('s:')&&!ids.has(k)){delete RMEM.v[k];ch=true}
  for(const b of BEANS){const e=RMEM.v[b.id];if(e&&e[0]!==(b.roaster||'').trim()){e[0]=(b.roaster||'').trim();ch=true}}if(ch)saveRmem();
  const todo=BEANS.filter(b=>b.img&&b.roaster&&b.roaster.trim()&&!RMEM.v[b.id]).slice(0,6);if(!todo.length)return;
  (async()=>{for(const b of todo){const u=await BIMG.thumb(b.id).catch(()=>null);if(!u)continue;const v=await roLook(u);if(v)RMEM.v[b.id]=[b.roaster.trim(),v];
    await new Promise(r=>(window.requestIdleCallback||setTimeout)(r,{timeout:800}))}saveRmem();(window.requestIdleCallback||setTimeout)(roLearnGallery,{timeout:4000})})()}
const roForget=id=>{if(RMEM.v[id]){delete RMEM.v[id];saveRmem()}};
// After a label is read: settle the roastery from all three, and say how when it wasn't read off the label.
async function scanRoasterHelp(text){SC.roHow='';
  if(SC.roaster){const c=roCanon(SC.roaster);if(c!==SC.roaster){SC.roaster=c;SC.roHow='yours'}return}
  const w=roByWords(text);if(w){SC.roaster=w;SC.roHow='words';return}
  const src=$('scan-prev')&&$('scan-prev').src;if(src&&SFILE){const l=await roByLook(src);if(l){SC.roaster=l;SC.roHow='look'}}}
const roHowText=()=>SC.roHow==='look'?' Roastery: '+SC.roaster+', from the look of the bag (change it if that’s wrong).':SC.roHow==='words'?' Roastery: '+SC.roaster+', from words on its other bags.':SC.roHow==='yours'?' Roastery: '+SC.roaster+', as you’ve saved it before.':'';
// What a scan taught: the roastery's words, and the bag's look, once you've confirmed the roastery.
async function roLearnScan(){const r=(SC.roaster||'').trim();if(!r)return;roLearnWords(r,$('scan-text')&&$('scan-text').value);
  const src=$('scan-prev')&&$('scan-prev').src;if(src&&SC.id&&SFILE){const v=await roLook(src);if(v){RMEM.v['s:'+SC.id]=[r,v];const sk=Object.keys(RMEM.v).filter(k=>k.startsWith('s:'));for(const k of sk.slice(0,Math.max(0,sk.length-40)))delete RMEM.v[k];saveRmem()}}}
function plausibleName(x){x=cleanLine(x);if(x.length<3||x.length>60)return false;const chars=x.replace(/\s/g,''),letters=(chars.match(/\p{L}/gu)||[]).length,words=x.split(' ');
    // Short words count against it, except the little words names are made of ("La Palma y El Tucán", "Finca de la Sierra").
  return letters/chars.length>=0.75&&words.some(w=>(w.match(/\p{L}/gu)||[]).length>=3)&&words.filter(w=>w.replace(/\W/g,'').length<=2&&!NAME_SMALL.test(w)).length<=Math.floor(words.length/2)}
const NAME_SMALL=/^(la|el|lo|le|y|e|de|da|do|di|du|del|of|no|nº|aa|ab|pb|st|sr|dr)$/i;
// Headings bags use for each detail, in English, Spanish and Portuguese ("Process: Washed", "PROCESO Lavado").
const KEYS={origin:'origin|origen|origem|country|pais|region|region de origen',variety:'varietals?|variet(?:y|ies)|variedad(?:es)?|variedades?|cultivars?',process:'process(?:ing)?|proceso|processo|beneficio|metodo',
  notes:'tasting notes|notes? de cata|notas? de cata|cup notes|cup profile|flavou?r notes|flavou?r profile|flavou?rs?|notes?|notas?|cup|profile|perfil|sabores|tastes? like|taste|in the cup|descriptors',altitude:'altitude|elevation|altura|altitud'};
function keyed(lines,key){const re=new RegExp('^\\s*(?:'+KEYS[key]+')\\b\\s*[:\\-–.]?\\s*(.+)$','i');for(const l of lines){const m=re.exec(fold(l));if(m&&m[1].trim().length>1)return{line:l,val:' '+m[1].trim()+' '}}return null}
// Close spellings for words the reader got slightly wrong ("Colombra", "Ethiopla"): one letter off, two for long words.
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=[...Array(b.length+1).keys()];for(let i=1;i<=a.length;i++){let p=d[0];d[0]=i;for(let j=1;j<=b.length;j++){const t=d[j];d[j]=Math.min(d[j]+1,d[j-1]+1,p+(a[i-1]===b[j-1]?0:1));p=t}}return d[b.length]}
function findFuzzy(text,entries){const words=[...new Set(text.match(/[a-z]{5,}/g)||[])];let best=null;
  for(const [alias,val] of entries){if(alias.length<6||/[^a-z]/.test(alias))continue;const lim=alias.length>=9?2:1;for(const w of words){if(w===alias)continue;const d=lev(w,alias);if(d<=lim&&(!best||d<best.d||(d===best.d&&alias.length>best.alias.length)))best={alias,val,d}}}return best}
// Spanish and Portuguese tasting words, shown in English.
const NOTE_EN={durazno:'peach',melocoton:'peach',pessego:'peach',mandarina:'mandarin',naranja:'orange',laranja:'orange',limon:'lemon',limao:'lemon',fresa:'strawberry',morango:'strawberry',cereza:'cherry',cereja:'cherry',
  frambuesa:'raspberry',mora:'blackberry',uva:'grape',manzana:'apple',maca:'apple',pera:'pear',pina:'pineapple',abacaxi:'pineapple',mango:'mango',maracuya:'passion fruit',maracuja:'passion fruit',
  caramelo:'caramel',chocolate:'chocolate',cacao:'cacao',miel:'honey',mel:'honey',panela:'panela',vainilla:'vanilla',baunilha:'vanilla',canela:'cinnamon',avellana:'hazelnut',almendra:'almond',nuez:'walnut',
  jazmin:'jasmine',jasmim:'jasmine',floral:'floral','frutos rojos':'red fruits','frutas vermelhas':'red fruits',te:'tea','te negro':'black tea'};
function parseLabel(raw,geo){const L=lexicon(),t=(' '+fold(raw).replace(/[|_~*]+/g,' ').replace(/[ \t]+/g,' ')+' ').replace(/\bs ?[|l1] ?(28|34|14|795)\b/g,'sl$1');const lines=String(raw).split(/\n+/).map(x=>x.trim()).filter(Boolean);const info={source:'phone'};let hits=0;
  const kO=keyed(lines,'origin'),kV=keyed(lines,'variety'),kP=keyed(lines,'process'),kN=keyed(lines,'notes');
  // A tasting note like "honey" must not decide the process, so the notes line is left out when looking for one.
  const noNotes=kN?t.replace(fold(kN.line),' '):t;
  const c=(kO&&(findFirst(kO.val,L.countries)||findFirst(kO.val,L.hubs)))||findFirst(t,L.countries)||findFuzzy(t,L.countries),r=findBest(t,L.regions);if(c){info.origin_key=c.val;hits++}else if(r){info.origin_key=r.val;hits++}
  // A blend: the label says so (blend, mezcla) and names two or more countries. Its origin is the blend, its parts the
  // countries in the order they're named (on the Origin line if there is one), up to four.
  if(/\b(blend|mezcla|blended)\b/.test(t)){const cs=src=>[...new Set(findAll(src,L.countries).map(x=>x.val))];let all=kO?cs(fold(kO.val)):[];if(all.length<2)all=cs(t);
    if(all.length>=2){info.origin_key='blend';info.blend=all.slice(0,4).map(o=>({o}))}}
  // Two or more countries but no word "blend": maybe a blend, maybe a story about where the roaster buys. Asked, not assumed.
  else{const cs=src=>[...new Set(findAll(src,L.countries).map(x=>x.val))];let all=kO?cs(fold(kO.val)):[];if(all.length<2)all=cs(t);if(all.length>=2)info.maybe_blend=all.slice(0,4).map(o=>({o}))}
  if(r&&(!c||r.val===c.val))info.region=r.alias.replace(/\b\w/g,x=>x.toUpperCase());
  let vs=kV?findAll(kV.val,L.varsLine):[];if(!vs.length)vs=findAll(t,L.vars);if(!vs.length){const f=findFuzzy(t,L.vars);if(f)vs=[f]}if(vs.length){info.variety_key=vs[0].val;info.variety_keys=[...new Set(vs.map(x=>x.val))].slice(0,4);info.varieties=[...new Set(vs.map(x=>VBY[x.val].name.replace(/\s*\(.*$/,'')))];hits++}
  const pr=(kP&&findBest(kP.val,L.procs))||findBest(noNotes,L.procs)||findFuzzy(noNotes,L.procs)||(kN?null:findBest(t,L.procs));if(pr){info.process_key=pr.val;info.process=PROCESSES[pr.val].name;hits++}
  if(info.variety_key==='geisha'&&info.origin_key){const sub={panama:'panama',costarica:'costarica',colombia:'colombia',ethiopia:'ethiopia'}[info.origin_key];info.variety_key='geisha:'+(sub||'other')}
  const rl=/\b(light|medium|dark)(?:[- ](?:roast|roasted))?\b/.exec(t);info.roast_level=rl?rl[1]:/\bfilter\b/.test(t)?'light':/\bespresso\b/.test(t)?'medium':null;
  const d=findDate(raw);if(d){info.roast_date=d;hits++}
  const g=findWeight(raw);if(g)info.bag_g=g;
  const al=/(\d{1,2}[.,]?\d{3})\s*(?:-|–|—|to|a)\s*(\d{1,2}[.,]?\d{3})\s*(?:m\b|mas\S?|m\.?s\.?n\.?m\.?|msnm|meters|metres|metros)|(\d{1,2}[.,]?\d{3})\s*(?:m\b|mas\S?|m\.?s\.?n\.?m\.?|msnm|meters|metres|metros)|(?:altitude|elevation|altura|altitud)\s*:?\s*(\d{1,2}[.,]?\d{3})/.exec(t);if(al)info.altitude=(al[3]||al[4]||al[1]+' to '+al[2]).replace(/[.,]/g,',')+' m';
  let notes=[];
  // Notes from their own line, each word checked against known notes so small misreads are fixed ("Panels" → panela).
  if(kN)notes=kN.val.split(/\s*(?:,|\/|&|\+|•|·|;|\band\b|\by\b|\be\b)\s*/i).map(x=>x.replace(/[^a-z\s'-]/g,'').trim()).filter(x=>x.length>2&&x.length<30)
    .map(n=>{if(NOTE_EN[n])return NOTE_EN[n];if(L.notes.includes(n))return n;let b=null,bd=9;for(const k of L.notes){if(k.length<5)continue;const d=lev(n,k);if(d<bd){bd=d;b=k}}return b&&bd<=(n.length>=8?2:1)?b:n});
  if(!notes.length){const seen=[];for(const n of L.notes){const m=new RegExp('(^|[^a-z])'+reEsc(n)+'($|[^a-z])').exec(t);if(m)seen.push([m.index,n])}notes=seen.sort((a,b)=>a[0]-b[0]).map(x=>x[1]).filter((n,i,a)=>!a.some((o,j)=>j!==i&&o.includes(n)&&o!==n)).slice(0,5)}
  if(notes.length){info.tasting_notes=notes.slice(0,6).map(n=>n.replace(/^\w/,x=>x.toUpperCase()));hits++}
  const farm=/\b(finca|hacienda|fazenda|sitio|estate|farm|washing station|cooperative|co-?op)\b[ :]*([a-z0-9' .-]{2,40})/i.exec(raw.replace(/\n/g,' ; '));
  const prod=/\b(?:producer|produced by|grower|farmer)s?\s*[:\-]\s*([^\n;,]{2,40})/i.exec(raw);
  if(prod)info.producer_or_farm=prod[1].trim();else if(farm)info.producer_or_farm=(/^(finca|hacienda|fazenda|sitio)$/i.test(farm[1])?farm[1]+' '+farm[2]:farm[2]+' '+farm[1]).replace(/\s+/g,' ').replace(/\s*[;.].*$/,'').trim().replace(/\b\w/g,x=>x.toUpperCase());
  // Shop badges and buttons on a screenshot of a web shop are never the coffee's name.
  const BADGE=/^(limited( edition| release)?|new( arrival)?|sale|sold out|best ?sellers?|featured|exclusive|seasonal|in stock|out of stock|pre-?order|add to (cart|bag|basket)|buy now|shop now|subscribe|(coffee|product|bean) (information|info|details)|details|description|about (this|the) coffee|specifications?|overview)$/i;
  // The roastery, wherever it sits on the bag: a known roaster, "Roasted by …", a line naming one, or their web address.
  const ro=findRoaster(lines,t,geo);if(ro)info.roaster=ro.name;
  const same=x=>ro&&ro.line&&fold(x).replace(/[^a-z0-9]/g,'')===fold(ro.line).replace(/[^a-z0-9]/g,'');
  const bare=x=>{const r=fold(x).replace(/\b(specialty|speciality|single origin|coffee|cafe|beans?)\b/g,' ').replace(/\s+/g,' ').trim();return !r||L.countries.some(([c])=>c===r)};
  // Two columns often come back as one line ("Huye Mountain Roasted by"), so the roaster's part is cut off first.
  const cut=x=>cleanLine(x.replace(/\s+(?:roasted|tostado|torrado)\s+(?:by|por)\b.*$/i,''));
  const NOT_NAME=/[:@]|www\.|\.com|\d{3,}|\broast(ed|ing|ers?|ery)?\b|\bnotes?\b|\bprocess(ed|ing)?\b|\bvariet(y|al|als|ies)\b|\baltitude\b|\borigin\b|\bnet\b|\bweight\b|\bg\b|\barabica\b|\bspecialty\b|\bgrade\b/i;
  const ofRoaster=x=>ro&&(fold(x).includes(fold(ro.name))||fold(ro.name).replace(/[^a-z0-9]/g,'').includes(fold(x).replace(/[^a-z0-9]/g,'')));
  const isTitle=x=>!same(x)&&!bare(x)&&!BADGE.test(cleanLine(x))&&x.length<=60&&plausibleName(x)&&!NOT_NAME.test(x)&&!ofRoaster(x);
  // The second or third line of a name can be short on its own ("Lot 12", "AA", "No. 4").
  const isMore=x=>isTitle(x)||(/^(?:lot|no\.?|n[º°o]|#|batch)\s*\d{1,4}[a-z]?$|^(?:aa|ab|pb|aa\+?|[ivx]{1,4})$/i.test(cleanLine(x))&&!ofRoaster(x));
  // With line sizes known, a line the reader was unsure of (a logo or photo read as letters) is never the name.
  const sure=x=>!geo||geo.some(g=>g.conf>=65&&fold(cut(g.t))===fold(x));
  let title=lines.map(cut).find(x=>isTitle(x)&&sure(x));
  // With line sizes, the name is the biggest type on the bag, not the first line: bags open with taglines and logos.
  // A name set over two lines ("Huye / Mountain") is joined back up.
  if(geo&&geo.length>2){const key=x=>fold(cleanLine(x)).replace(/[^a-z0-9]/g,''),hs=[...new Map(geo.map(g=>[key(g.t),g.h])).values()].sort((a,b)=>a-b),med=hs[hs.length>>1];
    const cand=geo.map((g,k)=>({g,k,x:cut(g.t)})).filter(c=>isTitle(c.x)&&c.g.conf>=65);
    let big=cand.sort((a,b)=>b.g.h-a.g.h)[0];
    // The scattered reading can split a headline ("Finca" | "La Joya"): use the whole line read at the same place.
    // A shaky partial reading ("La Palmay E") gives way to the whole line read at the same place ("La Palma y El Tucan").
    if(big){const bk=key(big.x),whole=cand.filter(c=>Math.abs(c.g.y-big.g.y)<big.g.h*1.2&&c.g.x<big.g.x+big.g.h&&big.g.x-c.g.x<big.g.h*(key(c.x).includes(bk)?40:1)&&c.g.conf>=Math.min(big.g.conf,80)-10&&(key(c.x).includes(bk)||bk.length>=6&&key(c.x).startsWith(bk.slice(0,-2)))).sort((a,b)=>b.x.length-a.x.length)[0];if(whole)big=whole}
    // Two columns read as one line ("El Mirador Melbourne", the city from the roastery's column beside it) lose the
    // other column's words: they were also read on their own, in line with the rest of that column.
    const own=c=>{const bk=key(c.x);for(const o of geo){const ok=key(o.t);if(o.x>c.g.x+c.g.h*3&&Math.abs(o.y-c.g.y)<c.g.h*2&&ok.length>=3&&ok.length<bk.length&&bk.endsWith(ok)&&geo.some(p=>p!==o&&key(p.t)!==ok&&Math.abs(p.x-o.x)<o.h*2&&Math.abs(p.y-o.y)<o.h*4)){
      const w=c.x.split(' ');let tail='';while(w.length>1&&key(tail).length<ok.length)tail=w.pop()+' '+tail;if(key(tail)===ok)return{...c,x:cleanLine(w.join(' '))}}}return c};
    if(big)big=own(big);
    // Two columns read as one line ("Hambela COFFEE", the roastery's logo beside the name) lose the roastery's word.
    if(big&&ro){const rw=new Set(fold(ro.name).split(/[^a-z0-9]+/));const w=big.x.split(' ');while(w.length>1&&rw.has(fold(w[w.length-1]).replace(/[^a-z0-9]/g,''))&&w[w.length-1]===w[w.length-1].toUpperCase()&&w[0]!==w[0].toUpperCase())w.pop();big.x=w.join(' ')}
    // A long name is set over two or three lines of the same type ("Doña Hermilda Pacamara / Natural Anaeróbico",
    // "KIAMABARA / PEABERRY / LOT 12"), so lines just above and below in the same size and column are joined up.
    if(big&&big.g.h>=med*1.1){let gap=0;const near=(a,b)=>Math.abs(b.x-a.x)<a.h*2&&Math.abs(b.h-a.h)<a.h*.3&&b.h>=med*1.1&&b.conf>=55,block=[big];
      // The next line is the nearest row of text above or below. That row is often read twice, once cleanly and once
      // with specks ("Pink Bourbon sos si"): if any reading of it is the same size, the surest reading is used.
      const step=(from,dir)=>{const all=geo.map((g,k)=>({g,k,x:cut(g.t)})).filter(c=>{const d=(c.g.y-from.g.y)*dir;return d>from.g.h*.6&&d<from.g.h*2.3&&(!gap||Math.abs(d-gap)<gap*.4)&&Math.abs(c.g.x-from.g.x)<from.g.h*2&&c.g.conf>=55})
          .sort((a,b)=>Math.abs(a.g.y-from.g.y)-Math.abs(b.g.y-from.g.y));if(!all.length)return null;const row=all.filter(c=>Math.abs(c.g.y-all[0].g.y)<from.g.h*.4);
        return row.some(c=>near(from.g,c.g))?row.filter(c=>c.g.conf>=55&&!/,/.test(c.x)&&isMore(c.x)).sort((a,b)=>b.g.conf-a.g.conf)[0]||null:null};
      for(const dir of [1,-1]){let at=big;while(block.length<3){let n=step(at,dir);if(n)n=own(n);if(!n||block.some(b=>key(b.x)===key(n.x)||key(b.x).includes(key(n.x))||key(n.x).includes(key(b.x)))||block.map(b=>b.x).join(' ').length+n.x.length>59)break;gap=gap||Math.abs(n.g.y-at.g.y);block[dir>0?'push':'unshift'](n);at=n}}
      title=block.map(b=>b.x).join(' ')}
    // No roastery found from any clue: the small line at the very top of the bag is usually its logo.
    if(!ro){const top=geo.find(g=>g.conf>=60);const x=top&&cleanLine(top.t);if(x&&x.length<=30&&!/\d/.test(x)&&plausibleName(x)&&!bare(x)&&!(title&&key(x)===key(title))&&key(x)!==key(big?big.x:'')&&!findBest(' '+fold(x)+' ',L.countries)&&!findBest(' '+fold(x)+' ',L.procs)&&!/\b(specialty|single origin|whole bean|filter|espresso|limited|no\.?|lot)\b/i.test(x)&&top.h<(big?big.g.h:1))info.roaster=niceName(x)}}
  // No name on the label (a shop page, a back label): the farm stands in for it.
  if(!title&&info.producer_or_farm)title=info.producer_or_farm.replace(/\s+(farm|estate)$/i,'');
  // "El" before a capitalised word is often read as "gl" or "Bl" ("gl Paraiso").
  if(title)info.coffee_name=title.replace(/(^| )(?:gl|Bl|E1|EI)(?= \p{Lu})/gu,'$1El');
  info.confidence=hits>=4?'high':hits>=2?'medium':'low';info.summary=hits?'Read on this phone. Check the details below and adjust anything that looks off.':'';
  return info}
// Finding the roastery. Bags put it anywhere (top, bottom, on the back, only in the web address), so every line is
// scored and the strongest clue wins.
const RO_WORD='roasters?|roastery|roastworks|roasting(?: co(?:mpany)?)?|coffee roasting|micro ?roastery|coffee lab|coffee co\\.?|coffee company|coffee works|coffeeworks|coffee collective|kaffee(?:r[oö]sterei)?|kaffebrenneri(?:et)?|kafferosteri(?:et)?|kaffer[oø]steri(?:et)?|r[oö]sterei|torrefazione|torref[ae]c[cç][aã]o|torr[eé]facteur|tostadores?|tostaduria|brulerie';
let ROLEX=null;
function roLexicon(){if(ROLEX)return ROLEX;ROLEX=[];for(const e of (typeof ROASTERS!=='undefined'?ROASTERS:[])){const [name,...al]=e.split('|');
    for(const a of [name,...al]){const f=fold(a).replace(/&/g,' and ').replace(/[^a-z0-9%]+/g,' ').trim();if(f.replace(/[^a-z]/g,'').length>=3)ROLEX.push({name,f,c:f.replace(/[^a-z0-9%]/g,'')})}}
  ROLEX.sort((a,b)=>b.c.length-a.c.length);return ROLEX}
// Turn a web address or handle into a name: "onyxcoffeelab.com" → "Onyx Coffee Lab", "@sey.coffee" → "Sey Coffee".
const RO_PARTS=['coffeeroasters','roasters','roastery','roaster','roasting','roastworks','coffee','kaffee','kaffe','cafe','caffe','lab','company','co','collective','works','house','espresso','beans','brewers','the'];
function nameFromHandle(h){h=fold(h).replace(/^(https?:\/\/)?(www\.)?/,'').replace(/^@/,'');const m=/^([a-z0-9][a-z0-9_.\-]{1,40}?)(?:\.(com|co|net|org|coffee|cafe|shop|store|io|[a-z]{2}))?(?:\.[a-z]{2})?(?:\/.*)?$/.exec(h);if(!m)return'';
  let base=m[1].replace(/[_.\-]+/g,' ').trim();if(m[2]==='coffee'||m[2]==='cafe')base+=' '+m[2];
  // Split run-together words from the end: "onyxcoffeelab" → onyx coffee lab.
  const words=[];for(const w of base.split(' ')){let core=w,tail=[];let hit=true;while(hit&&core.length>3){hit=false;for(const p of RO_PARTS){if(core.length>p.length+2&&core.endsWith(p)){tail.unshift(p==='coffeeroasters'?'coffee roasters':p);core=core.slice(0,-p.length);hit=true;break}}}words.push(core,...tail)}
  const out=words.join(' ').replace(/\s+/g,' ').trim();if(!/[a-z]{3}/.test(out)||/^(gmail|hotmail|outlook|yahoo|icloud|instagram|facebook|shopify|google|amazon|info|hello|shop|order|orders|www)$/.test(out.split(' ')[0]))return'';
  return out.replace(/\b\w/g,x=>x.toUpperCase()).replace(/\bCo\b/,'Co.')}
function findRoaster(lines,t,geo){const clean=lines.map(cleanLine),L=lexicon(),cands=[];const add=(name,score,line)=>{name=cleanLine(name).replace(/\s+/g,' ').replace(/\b(\p{L}{4,}) (\p{L})(?= |$)/gu,(m,a,b)=>/^[ai&]$/i.test(b)?m:a+b).replace(/\s+(?:in|en|em|from|since|est\.?)\s+[\p{L}\d .'-]*$/iu,'');if(name&&(score>=100||plausibleName(name)))cands.push({name,score,line:line||''})};
  // A label word that says something about the coffee, not about who roasted it.
  const coffeeWord=x=>{const f=' '+fold(x)+' ';return /roast(ed)?\s*(on|date|level|profile)|\b(light|medium|dark|omni|filter|espresso)\s*roast|best before|net\s*w|weight|\bnotes?\b|\bprocess|\bvariet|\baltitude\s*[:\d]|\bmasl\b|\bfarm\b|\bfinca\b|single origin|specialty coffee|100 ?%|arabica/.test(f)||!!findBest(f,L.countries)||!!findBest(f,L.procs)};
  // 1. A roaster we know by name, anywhere in the text or run together in a web address.
  const flat=t.replace(/&/g,' and ').replace(/[^a-z0-9%]+/g,' ').replace(/ +/g,' '),words=flat.split(' ').filter(w=>w.length>=6);
  for(const r of roLexicon()){const hit=new RegExp('(^| )'+reEsc(r.f)+'( |$)').test(flat)||(r.c.length>=6&&words.some(w=>w.startsWith(r.c)));if(hit){const ln=clean.find(x=>fold(x).replace(/&/g,'and').replace(/[^a-z0-9%]/g,'').includes(r.c));add(r.name,100+r.c.length,ln);break}}
  // 2. "Roasted by Kawa", "Tostado por Café Pergamino", "Roaster: Rumble".
  const by=/\b(?:roasted|hand[- ]roasted|lovingly roasted|freshly roasted|roasted with care|(?:coffee\s+)?(?:sourced|imported|selected|curated|presented)|tostado|torrado|ger[oö]stet|torrefatto|torrefie)(?:\s+(?:in|en|em)\s+[\p{L} .'-]{2,30}?)?\s+(?:by|por|von|da|par)\s*:?\s*([^\n,;|•·]{2,45})/iu,lab=/^\s*(?:roaster|roastery|roasted by|tostador|torrefador|r[oö]ster(?:ei)?)\s*[:\-–]\s*(.{2,45})$/i;
  // "Roasted by" outranks "sourced" or "imported by" (an importer, or a roaster's own sourcing line) when a bag has both.
  lines.forEach((l,i)=>{let m=by.exec(l);if(m){const v=cleanLine(m[1]),sc=/sourced|imported|selected|curated|presented/i.test(m[0])?86:90;if(v.length>=3&&!coffeeWord(v))add(v,sc,l);else if(clean[i+1]&&!coffeeWord(clean[i+1]))add(clean[i+1],85,lines[i+1])}
    else if(/\b(?:roasted|sourced|imported|selected|curated|tostado|torrado)\s+(?:by|por)\s*:?\s*$/i.test(l)){
      // The name sits under "Roasted by", which in a side column may not be the next line of text read.
      const k=fold(clean[i]).replace(/[^a-z]/g,''),g=geo&&geo.find(x=>fold(x.t).replace(/[^a-z]/g,'').endsWith(k.slice(-8))),
        below=g&&geo.filter(x=>x!==g&&x.y>g.y&&x.y-g.y<g.h*3&&Math.abs(x.x-g.x)<g.h*3&&!coffeeWord(x.t)).sort((a,b)=>a.y-b.y)[0];
      if(below)add(cleanLine(below.t),88,below.t);else if(clean[i+1])add(clean[i+1],88,lines[i+1])}
    if(m=lab.exec(l))add(m[1],90,l)});
  // 3. A line that names a roastery ("Northbound Coffee Roasters", "Kafferosteriet Koppi"). A line with only the
  //    word ("COFFEE ROASTERS" under a logo) takes the name from the line above.
  const kw=new RegExp('\\b('+RO_WORD+')\\b','i'),only=new RegExp('^(?:(?:specialty|speciality|craft|small batch|independent|artisan|coffee|&|and|the)\\s+)*(?:'+RO_WORD+')(?:\\s+(?:&|and)\\s+(?:caf[eé]|coffee|bar|bakery))?(?:\\s+(?:since|est\\.?|established)\\s*\\d{4})?$','i');
  clean.forEach((x,i)=>{const f=fold(x);if(!kw.test(f)||/roast(ed)?\s*(on|date|level|profile)|\b(light|medium|dark|omni|filter|espresso)\s*roast/.test(f))return;
    if(only.test(f)){
      // The logo above it may have been read on its own, out of order: with positions, the line just above is used.
      const k=f.replace(/[^a-z]/g,''),g=geo&&geo.find(o=>fold(o.t).replace(/[^a-z]/g,'')===k),
        up=g&&geo.filter(o=>o.y<g.y&&g.y-o.y<Math.max(o.h,g.h)*1.8&&Math.abs(o.x-g.x)<Math.max(o.h,g.h)*3&&o.conf>=60).sort((a,b)=>b.y-a.y)[0],u=up&&cleanLine(up.t);
      if(u&&u.length<=30&&plausibleName(u)&&!coffeeWord(u)&&!kw.test(fold(u))){add(u+' '+x,82,up.t);return}
      const p=clean[i-1];if(p&&p.length<=30&&plausibleName(p)&&!coffeeWord(p)&&!kw.test(fold(p)))add(p+' '+x,80,lines[i-1]);else if(clean[i+1]&&clean[i+1].length<=30&&!coffeeWord(clean[i+1])&&!kw.test(fold(clean[i+1]))&&/^\p{Lu}/u.test(clean[i+1]))add(clean[i+1]+' '+x,70,lines[i+1]);return}
    // A sentence that mentions roasting ("…within 6 weeks of roasting.") is copy, not a name.
    if(x.split(' ').length<=6&&!/[.!?]\s+\p{L}/u.test(x)&&!coffeeWord(x.replace(kw,' ')))add(x.replace(/\s*(?:[-–|•·]|\best\b\.?|\bsince\b).*$/i,''),78,lines[i])});
  // 4. The web address, email or handle: "www.onyxcoffeelab.com", "hello@kurasu.kyoto", "@seycoffee". If a line spells
  //    the same name out, that line is used as written.
  const hs=String(lines.join(' ')).match(/(?:www\.|https?:\/\/)[\w.\-]+\.[a-z]{2,}|[\w.\-]+@[\w\-]+(?:\.[\w\-]+)+|@[a-z0-9_.]{3,30}|\b[a-z0-9\-]{4,}\.(?:com|coffee|cafe|co|shop)\b/gi)||[];
  for(const h of hs){const dom=h.includes('@')&&!h.startsWith('@')?h.split('@')[1]:h,n=nameFromHandle(dom);if(!n)continue;const c=fold(n).replace(/[^a-z0-9]/g,'');
    const ln=clean.find((x,i)=>{const k=fold(x).replace(/[^a-z0-9]/g,'');return k.length>=4&&(k===c||c.startsWith(k)&&k.length>=c.length*.5)&&!/[@.]/.test(lines[i])});
    if(ln&&plausibleName(ln)&&!coffeeWord(ln))add(ln,75,ln);else if(!coffeeWord(n))add(n,h.startsWith('@')?50:60,'')}
  // 5. A short line ending in "Coffee" ("Kawa Coffee", "Rumble Coffee") that is not about the beans themselves.
  clean.forEach((x,i)=>{if(/^[\p{L}&'.\- ]{2,30}\s(coffee|caf[eé]|caff[eè])$/iu.test(x)&&!coffeeWord(x)&&!findBest(' '+fold(x)+' ',L.vars)&&x.split(' ').length<=4)add(x,40,lines[i])});
  if(!cands.length)return null;cands.sort((a,b)=>b.score-a.score);const best=cands[0];
  // Names in capitals come back in normal case; a known roaster keeps its own spelling.
  return{name:best.score>=100?best.name:niceName(best.name).replace(/\s+/g,' ').slice(0,50),line:best.line}}
function applyInfo(j){clearScanData();SC.blank=false;SC.origin=okOrigin(j.origin_key);SC.blend=SC.origin==='blend'?okBlend(j.blend):[];SC.maybeBlend=SC.origin!=='blend'?okBlend(j.maybe_blend):[];if(SC.maybeBlend.length<2)SC.maybeBlend=[];SC.bag=okBagG(j.bag_g);if(j.process_key&&PROCESSES[j.process_key])SC.process=j.process_key;
  // A label that names no variety gets plain arabica (neutral in the plan), not whatever the last bag was.
  SC.variety=j.variety_key&&vById(j.variety_key)?j.variety_key:'arabica';if(['light','medium','dark'].includes(j.roast_level))SC.roast=j.roast_level;if(/^\d{4}-\d{2}-\d{2}$/.test(j.roast_date||''))SC.date=j.roast_date;SC.name=plausibleName(j.coffee_name)?niceName(j.coffee_name).slice(0,60):'';SC.roaster=plausibleName(j.roaster)?niceName(j.roaster).slice(0,50):'';SC.info=j}
async function runLocalScan(useImg){
  const txt=$('scan-text').value.trim();if(!useImg&&!txt){toast('Paste the label text first');return}if(useImg&&!SFILE){toast('Take or choose a photo first');return}
  const st=$('scan-status'),mb=b=>(b/1e6).toFixed(1);let stop;const stopped=new Promise((_,no)=>{stop=()=>no(Object.assign(new Error('cancelled'),{code:'cancelled'}))});stopped.catch(()=>{});
  SCTL={abort:()=>stop()};$('scan-stop').hidden=!useImg;$('scan-go').disabled=true;$('scan-drop').classList.add('scanning');
  st.hidden=false;st.textContent=useImg?'Getting the text reader ready…':'Reading the text…';
  // A watchdog: if the reader makes no progress for 40 s (once it has started), stop rather than hang.
  let tick=Date.now(),started=false;const dog=useImg?setInterval(()=>{if(started&&Date.now()-tick>40000){clearInterval(dog);stop2()}},2000):0;let stop2=()=>{};
  const stalled=new Promise((_,no)=>{stop2=()=>no(Object.assign(new Error('slow'),{code:'slow'}))});stalled.catch(()=>{});
  try{let text=txt,rot=0,j=null;
    if(useImg){const w=await Promise.race([ocrWorker((status,p,g,t)=>{if(SCTL.done)return;tick=Date.now();st.textContent=status==='download'?'Downloading the text reader (first time only)… '+mb(g)+' of '+mb(t)+' MB'
          :/recogniz/.test(status)?'Reading the label… '+Math.round(p*100)+'%':'Starting the text reader…'}),stopped]);
      started=true;tick=Date.now();
      const res=await Promise.race([withTimeout(readLabelImage(w,SFILE,k=>{tick=Date.now();if(!SCTL.done)st.textContent=k==='more'?'Looking closer for the rest of the details…':'Trying the photo the other way round…'}),120000,'slow'),stopped,stalled]);text=res.text;rot=res.rot||0;j=res.info;$('scan-text').value=text.trim()}
    // A photo's reading already chose the name and roastery from the type sizes; pasted text is read here.
    if(!j)j=parseLabel(text);if(!j.origin_key&&!j.variety_key&&!j.process_key&&!j.roast_date){st.textContent=useImg?'Couldn’t find coffee details in that photo. Try again with the label filling most of the photo, in sharp focus, or fill in the details below.':'No coffee details found in that text.';return}
    if(rot)await uprightPreview(rot);
    applyInfo(j);await scanRoasterHelp(text);const found=[okOrigin(j.origin_key)&&originName(j.origin_key),j.process_key&&PROCESSES[j.process_key].name,j.variety_key&&vName(j.variety_key),j.roast_date&&'roasted '+fmtDate({date:j.roast_date})].filter(Boolean);
    st.textContent=(j.confidence==='low'?'Found a few details: ':'Label read: ')+found.join(' · ')+'. Your brew plan is below; adjust anything that looks off.'+roHowText();renderScan();saveScan();roLearnScan();toast('Label read');
    // Show the result: it sits below the form, out of sight on a phone.
    setTimeout(()=>{const h=$('scan-head');if(h)scrollTo({top:h.getBoundingClientRect().top+scrollY-90,behavior:RM()?'auto':'smooth'})},250)}
  catch(e){const c=e&&e.code;if(useImg&&(c==='cancelled'||c==='slow'))resetOcr();st.textContent=c==='cancelled'?'Stopped.'
      :(c==='download'||c==='stalled'||!navigator.onLine)&&!NATIVE?'The text reader couldn’t download. It needs a connection the first time only; try again on Wi-Fi, or fill in the details below.'
      :c==='download'||c==='stalled'?'The text reader didn’t load on this phone. Check you’re online and try again, or paste the label text below.'
      :c==='start'?'The text reader didn’t start on this phone. Paste the label text below, or fill in the details by hand.'
      :c==='slow'?'Reading took too long. Try a closer photo of just the label, or fill in the details below.'
      :'The text reader couldn’t start. Try again, or fill in the details below.';
    // The technical reason, small, so a screenshot of this message shows what failed.
    if(c!=='cancelled'&&OCR_LOG.length)st.insertAdjacentHTML('beforeend','<small class="scan-why">Details: '+esc(OCR_LOG.join(' · '))+'</small>')}
  finally{if(dog)clearInterval(dog);if(SCTL)SCTL.done=true;$('scan-stop').hidden=true;$('scan-go').disabled=!SFILE;$('scan-drop').classList.remove('scanning')}}
// After a sideways photo is read, show it the right way up (the saved thumbnail follows the preview).
async function uprightPreview(rot){try{const img=await loadImage(SFILE),k=Math.min(1,1200/Math.max(img.width,img.height)),w=img.width*k,h=img.height*k,c=document.createElement('canvas'),side=rot%180!==0;
  c.width=side?h:w;c.height=side?w:h;const x=c.getContext('2d');x.translate(c.width/2,c.height/2);x.rotate(rot*Math.PI/180);x.drawImage(img,-w/2,-h/2,w,h);$('scan-prev').src=c.toDataURL('image/jpeg',.85)}catch(e){}}
function usePhoto(f){SFILE=f;clearScanData();SC.blank=true;SC.code='';SC.link='';showCodes();renderScan();
  // Any code on the bag is read alongside the label (it takes a moment, not the reader's minutes).
  bagCodes(f).then(r=>{if(!r||SFILE!==f)return;SC.code=r.code||r.url;SC.link=r.url;const k=SCANS.find(x=>x.id===SC.id);if(k){Object.assign(k.sc,{code:SC.code},SC.link?{link:SC.link}:{});save('bb-scans',SCANS)}showCodes()});if($('scan-prev').src.startsWith('blob:'))URL.revokeObjectURL($('scan-prev').src);
  const pv=$('scan-prev');pv.src=URL.createObjectURL(f);pv.hidden=false;
  // The photo pops in as soon as it's decoded (a big one from the gallery takes a moment), never before.
  (pv.decode?pv.decode().catch(()=>{}):Promise.resolve()).then(()=>photoIn($('scan-drop')));$('scan-empty').hidden=true;$('scan-go').disabled=false;$('scan-again').hidden=false;$('scan-status').hidden=false;runScan(true)}
/* Codes on the bag: a QR code or a barcode in the photo, read with the phone's own barcode reader where it has one.
   A web address becomes a button to the bag's page; a code seen on a bag you scanned before brings that coffee back. */
// Without the phone's own reader (iPhone, most computers), QR codes are read with jsQR (vendor/jsqr.js, Apache-2.0),
// loaded the first time it's needed. Barcodes (EAN, UPC) need the phone's reader.
let JSQRP=null;const loadJsQR=()=>window.jsQR?Promise.resolve():JSQRP||(JSQRP=loadScript('vendor/jsqr.js').catch(e=>{JSQRP=null;throw e}));
async function qrFallback(f){try{await loadJsQR();if(!window.jsQR)return null;const bmp=await createImageBitmap(f),k=Math.min(1,1400/Math.max(bmp.width,bmp.height)),c=document.createElement('canvas');
  c.width=Math.round(bmp.width*k);c.height=Math.round(bmp.height*k);const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bmp,0,0,c.width,c.height);
  const r=jsQR(x.getImageData(0,0,c.width,c.height).data,c.width,c.height),v=r&&String(r.data||'').trim();if(!v)return null;
  return/^https?:\/\/[^\s<>"]+$/i.test(v)?{url:v.slice(0,300),code:''}:{url:'',code:v.slice(0,120)}}catch(e){return null}}
async function bagCodes(f){if(!('BarcodeDetector' in window))return qrFallback(f);try{const fm=await BarcodeDetector.getSupportedFormats(),want=['qr_code','ean_13','ean_8','upc_a','upc_e','code_128','data_matrix'].filter(x=>fm.includes(x));if(!want.length)return null;
  const bmp=await createImageBitmap(f),r=await new BarcodeDetector({formats:want}).detect(bmp);let url='',code='';
  for(const x of r){const v=String(x.rawValue||'').trim();if(!v)continue;if(/^https?:\/\/[^\s<>"]+$/i.test(v)){if(!url)url=v.slice(0,300)}else if(!code)code=v.slice(0,120)}return url||code?{url,code}:null}catch(e){return null}}
function codeMatch(){const k=SC.code;if(!k)return null;const s=SCANS.find(x=>x.id!==SC.id&&x.sc&&x.sc.code===k);if(!s)return null;
  const b=window.BEANS_OK?BEANS.find(x=>x.scan===s.id):null;return{s,b}}
function showCodes(){const el=$('scan-codes');if(!el)return;if(SC.link&&!/^https?:\/\/[^\s<>"]+$/i.test(SC.link))SC.link='';const m=codeMatch(),host=SC.link?SC.link.replace(/^https?:\/\/(www\.)?/i,'').split(/[/?#]/)[0]:'';
  el.hidden=!m&&!SC.link;el.innerHTML=(m?'<div class="sc-known">'+lIc('bag')+'<span><b>'+(m.b?'You have this coffee':'You scanned this bag before')+'</b><small>'+esc(m.b?beanTitle(m.b):scanTitle(m.s.sc,m.s.info))+'</small></span>'+pbtn('open','id="sc-known"',m.b?'Open it':'Use it','main sm')+'</div>':'')+
    (SC.link?'<a class="linkbtn" id="sc-link" href="'+esc(SC.link)+'" target="_blank" rel="noopener noreferrer">'+lIc('open')+'<span>Bag’s page · '+esc(host)+'</span></a>':'');
  const kb=$('sc-known');if(kb)kb.onclick=()=>{if(m.b)openBean(m.b.id);else{const i=SCANS.indexOf(m.s);if(i>=0)openSavedScan(i)}}}
// A photo arriving, taken or chosen: a quick flash and the picture settles into place, before the scan line runs.
function photoIn(box){if(!box||RM())return;box.classList.remove('photo-in');void box.offsetWidth;box.classList.add('photo-in');setTimeout(()=>box.classList.remove('photo-in'),300)}
/* In-app camera. Some phones answer a file input's "use the camera" request with the gallery anyway, so the
   camera runs inside the app: a live viewfinder with a frame for the label and a shutter. If the camera can't
   start (no permission, no camera), the phone's own picker opens instead. */
let CAM=null;
async function openCamera(){
  // In the Android app the viewfinder only hands back a video frame (often 640x480), too soft for the small print on
  // a bag. The phone's own camera app takes a full-resolution, focused photo, so the app uses that.
  if(NATIVE||!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){$('scan-cam').click();return}
  const d=$('vd');
  d.querySelector('#vd-in').innerHTML='<div class="cam"><div class="cam-view"><video id="cam-v" playsinline muted autoplay></video><div class="cam-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'+
    '<p class="cam-tip">Fill the frame with the label, hold steady</p><p class="cam-msg" id="cam-msg">Starting the camera…</p></div>'+
    '<div class="cam-bar"><button type="button" class="cam-side" id="cam-x" aria-label="Close camera">'+XI+'</button><button type="button" class="cam-shutter" id="cam-shot" aria-label="Take photo" disabled></button><button type="button" class="cam-side" id="cam-lib" aria-label="Choose from photos"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1.5"/></svg></button></div></div>';
  d.classList.add('camdlg');showDlg(d)
  const stop=()=>{if(CAM){CAM.getTracks().forEach(t=>t.stop());CAM=null}d.classList.remove('camdlg')};d.addEventListener('close',stop,{once:true});
  $('cam-x').onclick=()=>d.close();$('cam-lib').onclick=()=>{d.close();$('scan-file').click()};
  try{CAM=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:2560},height:{ideal:1920}}});
    if(!d.open){stop();return}const v=$('cam-v');v.srcObject=CAM;await v.play().catch(()=>{});$('cam-msg').hidden=true;$('cam-shot').disabled=false;
    // Keep refocusing as the phone moves, so small print on the label comes out sharp.
    try{const tr=CAM.getVideoTracks()[0],cap=tr.getCapabilities?tr.getCapabilities():{};if((cap.focusMode||[]).includes('continuous'))await tr.applyConstraints({advanced:[{focusMode:'continuous'}]})}catch(e){}}
  catch(e){stop();d.close();toast(e&&e.name==='NotAllowedError'?'Camera access was declined, so your photos open instead':'The camera couldn’t start, so the phone’s picker opens instead');setTimeout(()=>$('scan-cam').click(),300);return}
  $('cam-shot').onclick=async()=>{const v=$('cam-v'),b=$('cam-shot');b.disabled=true;let blob=null;
    // A full-resolution still where the phone supports it, otherwise the current video frame.
    try{if(window.ImageCapture&&CAM)blob=await new ImageCapture(CAM.getVideoTracks()[0]).takePhoto()}catch(e){blob=null}
    if(!blob){const c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);blob=await new Promise(r=>c.toBlob(r,'image/jpeg',0.92))}
    d.close();if(blob)usePhoto(new File([blob],'label.jpg',{type:blob.type||'image/jpeg'}));else toast('Couldn’t take the photo. Try again.')}}
function thumb(cb){if(!SFILE){cb('');return}const img=new Image();img.onload=()=>{const c=document.createElement('canvas'),s=160/Math.max(img.width,img.height);c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);try{cb(c.toDataURL('image/jpeg',.7))}catch(e){cb('')}};img.onerror=()=>cb('');img.src=$('scan-prev').src}
function saveScan(){SC.id='s'+Date.now().toString(36);const sid=SC.id;
  // A sharp copy of the photo is kept for the gallery; the list itself keeps only a small thumbnail.
  if(SFILE&&$('scan-prev').src)shrinkPhoto($('scan-prev').src,900).then(u=>BIMG.put(sid,u)).catch(()=>{});
  thumb(t=>{SCANS.unshift({id:SC.id,t,info:SC.info,sc:{origin:SC.origin,...(SC.origin==='blend'?{blend:SC.blend||[]}:{}),process:SC.process,variety:SC.variety,roast:SC.roast,date:SC.date,name:SC.name,roaster:SC.roaster,...(SC.code?{code:SC.code}:{}),...(SC.link?{link:SC.link}:{})},when:new Date().toLocaleDateString()});for(const x of SCANS.slice(12))if(x.id)BIMG.del(x.id);SCANS=SCANS.slice(0,12);save('bb-scans',SCANS);renderScanList()})}
// A saved scan reopens on the Scan page with its details.
function openSavedScan(i){const s=SCANS[i];if(!s)return;clearScanData();SC.blank=false;Object.assign(SC,{name:'',roaster:'',code:'',link:''},s.sc);SC.id=s.id;SC.info=s.info;if(typeof s.sc.name!=='string'&&s.info&&plausibleName(s.info.coffee_name))SC.name=niceName(s.info.coffee_name);if(typeof s.sc.roaster!=='string')SC.roaster=scRoaster(s)&&niceName(scRoaster(s));renderScan();showCodes();showTab('scan')}
// Scans are listed on the Beans page.
function newScan(){clearScanData();SC.blank=true;SFILE=null;SC.code='';SC.link='';showCodes();const pv=$('scan-prev');if(pv.src.startsWith('blob:'))URL.revokeObjectURL(pv.src);pv.removeAttribute('src');pv.hidden=true;
  $('scan-empty').hidden=false;$('scan-again').hidden=true;$('scan-go').disabled=true;$('scan-status').textContent='';$('scan-text').value='';const tb=$('scan-textbox');if(tb)tb.open=false;
  ['scan-cam','scan-file'].forEach(id=>{const f=$(id);if(f)f.value=''});save('bb-scan',Object.assign({},SC));renderScan()}
function renderScanList(){if(window.BEANS_OK&&$('bv-scans')){renderBeanScans();renderBeanViews()}}
// What to call the coffee: its name if we have a real one, else origin and variety ("Colombia Pink Bourbon").
// Suggestions under a text box, drawn by the app (the phone's own list draws see-through over the form in some web views).
// all: a list of names, or a function. A function that takes the typed text (rich lists such as roasteries) returns
// the rows to show itself: names, or {v,h} with the value to fill in and the row's HTML.
function autoList(inp,box,all){if(inp.dataset.ac)return;inp.dataset.ac=1;let at=-1,l=[];const rich=typeof all==='function'&&all.length>0;
  const val=r=>typeof r==='string'?r:r.v;
  const close=()=>{box.hidden=true;at=-1;inp.setAttribute('aria-expanded','false');inp.removeAttribute('aria-activedescendant')};
  const pick=v=>{inp.value=v;close();inp.dispatchEvent(new Event('input',{bubbles:true}))};
  const hl=()=>box.querySelectorAll('[role=option]').forEach((o,i)=>{o.setAttribute('aria-selected',i===at);if(i===at){inp.setAttribute('aria-activedescendant',o.id);o.scrollIntoView({block:'nearest'})}});
  const draw=()=>{const q=inp.value.trim().toLowerCase();
    l=rich?all(inp.value.trim()).filter(r=>val(r).toLowerCase()!==q).slice(0,8):(typeof all==='function'?all():all).filter(r=>r.toLowerCase()!==q&&(!q||r.toLowerCase().includes(q))).slice(0,6);at=-1;
    if(!l.length||document.activeElement!==inp){close();return}
    box.innerHTML=l.map((r,i)=>'<div role="option" class="aco'+(typeof r==='string'?'':' rich')+'" id="'+box.id+'-'+i+'" data-i="'+i+'" aria-selected="false">'+(typeof r==='string'?esc(r):r.h)+'</div>').join('');box.hidden=false;inp.setAttribute('aria-expanded','true')};
  inp.addEventListener('focus',draw);inp.addEventListener('input',e=>{if(e.isTrusted)draw()});inp.addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement!==inp)close()},120));
  inp.addEventListener('keydown',e=>{if(box.hidden)return;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();at=(at+(e.key==='ArrowDown'?1:-1)+l.length)%l.length;hl()}
    else if(e.key==='Enter'&&at>=0){e.preventDefault();pick(val(l[at]))}else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}});
  // pointerdown keeps the focus in the box, so the tap lands before the list closes.
  box.addEventListener('pointerdown',e=>e.preventDefault());box.addEventListener('click',e=>{const o=e.target.closest('[data-i]');if(o)pick(val(l[+o.dataset.i]))})}
/* The roastery box's suggestions: your roasteries first (the ones with most coffees on top), each with its logo or
   initials and how many of its coffees you have; while you type, roasteries from the app's list that match too. The
   letters you typed are picked out. */
function roasterRows(extra){const own=new Map();const add=(n,c)=>{n=String(n||'').trim();if(!n)return;const k=n.toLowerCase();const o=own.get(k);if(o)o.c+=c;else own.set(k,{n,c})};
  for(const b of (bbReady(()=>BEANS)?BEANS:[]))add(b.roaster,1);for(const x of SCANS)add(scRoaster(x),0);for(const n of extra||[])add(n,0);for(const n of (bbReady(()=>roAdded)?roAdded():[]))add(n,0);
  const mine=[...own.values()].sort((a,b)=>b.c-a.c||a.n.localeCompare(b.n));
  const mark=n=>typeof roMark==='function'?roMark(n):'<span class="ro-mark" aria-hidden="true">'+esc(n[0].toUpperCase())+'</span>';
  return q=>{const f=fold(q).trim(),hit=n=>!f||fold(n).includes(f);
    const hi=n=>{if(!f)return esc(n);const i=fold(n).indexOf(f);return i<0?esc(n):esc(n.slice(0,i))+'<mark>'+esc(n.slice(i,i+f.length))+'</mark>'+esc(n.slice(i+f.length))};
    const row=(n,sub)=>({v:n,h:mark(n)+'<span class="aco-tx"><b>'+hi(n)+'</b><small>'+sub+'</small></span>'});
    const out=mine.filter(r=>hit(r.n)).map(r=>row(r.n,r.c?r.c+' coffee'+(r.c===1?'':'s'):'From your scans'));
    if(f.length>=2){const seen=new Set(mine.map(r=>fold(r.n)));for(const e of (typeof ROASTERS!=='undefined'?ROASTERS:[])){const n=e.split('|')[0];if(out.length>=8)break;
      if(!seen.has(fold(n))&&fold(n).split(/[^a-z0-9]+/).some(w=>w.startsWith(f))||(!seen.has(fold(n))&&f.length>=3&&fold(n).includes(f))){seen.add(fold(n));out.push(row(n,'In the roastery list'))}}}
    return out}}
// The other varieties a label named, beside the one the scan settled on.
function scanVars(sc,inf){const k=inf&&Array.isArray(inf.variety_keys)?inf.variety_keys:[],b=String(sc.variety||'').split(':')[0];return k.filter(v=>typeof v==='string'&&VBY[v]&&v!==b).slice(0,3)}
function scanTitle(sc,inf){const n=sc.name||(inf&&plausibleName(inf.coffee_name)?niceName(inf.coffee_name):'')||(inf&&inf.producer_or_farm)||'';const o=sc.origin?originName(sc.origin):'',v=sc.variety!=='arabica'?vName(sc.variety):'';return n||(o&&v?o+' '+v:o?o+' coffee':v||'A coffee')}
// The roastery gets its own spotlight card, with how many of their coffees you've scanned.
function renderScanHead(){const h=$('scan-head');if(!h)return;const r=SC.roaster,n=r?SCANS.filter(x=>scRoaster(x).toLowerCase()===r.toLowerCase()).length:0;
  const ti=scanTitle(SC,SC.info),sub=[SC.origin&&(SC.origin==='blend'&&(SC.blend||[]).length?'Blend of '+SC.blend.map(x=>originName(x.o)).join(', '):originName(SC.origin)),SC.variety!=='arabica'&&vName(SC.variety)].filter(Boolean).join(' · ');
  // A cover in the origin's colour with its flag large, and a glass card over it: where it's from, the name big,
  // the roastery with its logo, and three figures (days off roast, process, roast).
  const o=SC.origin&&SC.origin!=='blend'?oInfo(SC.origin):null,col=(()=>{try{return o?regCol(SC.origin):'#8A5030'}catch(e){return '#8A5030'}})(),age=SC.date?daysSince(SC.date):null,P=PROCESSES[SC.process];
  h.className='sx-cov';h.style.setProperty('--rc',col);
  h.innerHTML='<div class="sx-art" aria-hidden="true">'+(o&&o.flag?'<span class="sx-flag">'+o.flag+'</span>':'')+'<svg class="sx-beans" viewBox="0 0 200 120"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><ellipse cx="30" cy="30" rx="12" ry="17" transform="rotate(30 30 30)"/><path d="M33 14c-6 6-1 13-4 20s3 13-1 19" transform="rotate(30 30 30)"/><ellipse cx="160" cy="90" rx="12" ry="17" transform="rotate(-25 160 90)"/><path d="M163 74c-6 6-1 13-4 20s3 13-1 19" transform="rotate(-25 160 90)"/><ellipse cx="90" cy="100" rx="9" ry="13" transform="rotate(60 90 100)"/></g></svg></div>'+
    '<div class="sx-gc"><span class="sx-eb">'+esc([sub,SC.roast?String(SC.roast).replace(/^./,c=>c.toUpperCase())+' roast':''].filter(Boolean).join(' · '))+'</span>'+'<h2>'+esc(ti)+'</h2>'+
    (r?'<div class="roastery">'+(()=>{try{return '<span class="ri">'+roMark(r,true)+'</span>'}catch(e){return ''}})()+'<div><small>Roasted by</small><b>'+esc(r)+'</b></div></div>':'')+
    // Two figures: how long since roasting, on a ring that fills over a month with where that puts it, and the process
    // with its drawing.
    '<div class="sx-figs">'+(age!=null?'<div class="sx-fr"><span class="sx-ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="gt"/><circle cx="50" cy="50" r="42" class="ga" pathLength="100" stroke-dasharray="'+Math.max(3,Math.round(Math.min(1,age/30)*100))+' 100" transform="rotate(-90 50 50)"/></svg><b>'+age+'</b></span><small>Day'+(age===1?'':'s')+' off roast</small><em>'+(age<7?'Resting':age<=21?'At its best':age<=35?'Past its peak':'Getting old')+'</em></div>':'')+
      (P?'<div class="sx-pr"><span class="sx-pa" aria-hidden="true">'+procArt(SC.process)+'</span><small>Process</small><em>'+esc(P.name.replace(/\s*\(.*\)$/,''))+'</em></div>':'')+'</div></div>'}
/* A scanned coffee's profile, in words: how it should taste, what its origin, variety and process bring, and how to
   brew it well. No recipe, no grind numbers or temperatures: those come when you dial it in.

   The cup is built in layers, each nudging acidity, sweetness, body and clarity:
   1. Terroir: what the origin brings (TERROIR). A Brazil starts soft and heavy, a Kenya bright, whatever the variety.
   2. Altitude: a lot grown higher than its country's usual range is brighter and cleaner; lower is softer.
   3. Variety and process: what the plant and the post-harvest add on top. Weighted a little below terroir, since
      the same Catuai tastes very different in Brazil and in Costa Rica.
   4. Roast: lighter keeps acidity, darker trades it for body and roast.
   5. The roaster's tasting notes: the best evidence of this particular lot. Citrus and berries lift acidity,
      chocolate and nuts lower it, florals and tea add clarity, winey notes add ferment. */
// Washed acidity is weighted lower than the rest of the process, or every washed coffee would read as a Kenya.
const CUP_W={variety:.7,process:.8,processAcid:.6,notes:.9,scale:1.3};
const CUP_ROAST={light:{acid:.25,body:-.15,sweet:0,clarity:.1},medium:{acid:0,body:.1,sweet:.1,clarity:0},dark:{acid:-.5,body:.4,sweet:-.15,clarity:-.3}};
// Notes that mean something other than their words: a white wine is crisp, not boozy; a Turkish delight is sweet and rosy.
const NOTE_WHOLE=[
  [/white wine|sparkling|champagne|prosecco|riesling|sauvignon|chardonnay/,{acid:.8,clarity:.4,ferm:.2}],
  [/ros[ée] wine|rosé|rosado/,{acid:.5,sweet:.2,ferm:.3}],
  [/sangria|mulled wine/,{ferm:.6,sweet:.4,body:.2}],
  [/red wine|merlot|cabernet|pinot|port wine/,{ferm:.8,body:.4,acid:.2}],
  [/cider/,{acid:.6,ferm:.3}],
  [/turkish delight|lokum/,{sweet:.7,clarity:.3}],
  [/lemonade/,{acid:.8,sweet:.4,clarity:.2}],
  [/ginger ale|ginger beer/,{sweet:.5,acid:.4,clarity:.2}],
  [/\bcola\b|root beer|dr ?pepper/,{sweet:.6,body:.3,acid:.1}],
  [/cream soda|marshmallow/,{sweet:.7,body:.2}],
  [/kombucha/,{acid:.6,ferm:.6}],
  [/tonic/,{acid:.3,clarity:.4}],
  [/key lime pie|lemon tart/,{acid:.6,sweet:.5}],
  [/apple pie|black forest|cheesecake|baklava|pastry|tiramisu/,{sweet:.6,body:.4,acid:.1}],
  [/marmalade/,{acid:.5,sweet:.5}]];
// Simple notes: a compound one ("peach iced tea", "orange blossom honey") takes every pattern it matches, averaged.
const NOTE_SIG=[
  [/raisin|prune|dried|\bfigs?\b|\bdates?\b|sultana/,{sweet:.5,body:.3,acid:-.2}],
  [/wine|winey|boozy|\brum\b|whisk|liqueur|brandy|ferment|funk|kombucha|sake|kirsch/,{ferm:1,clarity:-.3,body:.2}],
  [/jasmine|\brose\b|floral|flower|lavender|elderflower|hibiscus|blossom|honeysuckle|chamomile|violet|lilac|geranium|magnolia|gardenia|peony|\blil(y|ies)\b|tuberose|ylang|\biris\b|freesia|frangipani|wisteria|orchid|petal|perfum/,{clarity:.7,body:-.4,acid:.3}],
  [/\btea\b|earl grey|oolong|tea-like|rooibos/,{clarity:.6,body:-.4,acid:.2}],
  [/lemon|lime|grapefruit|citrus|orange|tangerine|mandarin|clementine|yuzu|bergamot|kumquat/,{acid:.9,clarity:.3}],
  [/mango|pineapple|passion|lychee|papaya|guava|tropical|banana|coconut|jackfruit|melon/,{acid:.3,sweet:.4,ferm:.3}],
  [/berr|cherry|currant|cranberr|pomegranate/,{acid:.6,sweet:.2}],
  [/apple|\bpears?\b|grape|kiwi|rhubarb|tamarind|cider/,{acid:.6}],
  [/peach|apricot|nectarine|stone fruit|\bplums?\b|red fruit|\bjam/,{acid:.3,sweet:.4}],
  [/cocoa|cacao|chocolate|brownie/,{acid:-.4,body:.5,sweet:.2}],
  [/\bnut|almond|hazelnut|peanut|walnut|pecan|macadamia|praline/,{acid:-.5,body:.3,sweet:.1}],
  [/caramel|toffee|brown sugar|panela|molasses|honey(?!suckle)|maple|butterscotch|vanilla|sugar|candy|marzipan|nougat|syrup|fudge/,{sweet:.7,body:.2}],
  [/spice|cinnamon|clove|nutmeg|pepper|cardamom|cedar|tobacco|earth|herb|wood|leather|smok|\boak|musty/,{body:.5,clarity:-.4,acid:-.4}],
  [/cream|butter|velvet|heavy|\bfull\b|round/,{body:.6}],
  [/bright|crisp|lively|sparkling|zest|tart|juicy/,{acid:.7}],
  [/clean|transparent|delicate|silky|elegant/,{clarity:.6,body:-.2}],
  [/sweet/,{sweet:.5}]];
// Words that describe structure rather than flavour: the meters already say these, so they stay off the chips we add.
const NOTE_STRUCT=/^(simple|heavy|wild|bright|crisp acidity|crisp|clean|very clean|round|rounded|balanced|juicy|sweet|syrupy|light|delicate|mild|soft|complex|silky|smooth|low acidity|full body|intense aroma|flavoured|very sweet|honeyed|clean ferment|clean fruit|soft acidity|ripe fruit|concentrated fruit|added fruit)$/;
function noteSig(n){n=String(n).toLowerCase();for(const [re,v] of NOTE_WHOLE)if(re.test(n))return v;
  const hit=NOTE_SIG.filter(([re])=>re.test(n)).map(x=>x[1]);if(!hit.length)return null;if(hit.length===1)return hit[0];
  const out={};for(const v of hit)for(const k in v)out[k]=(out[k]||0)+v[k]/hit.length;return out}
// Altitude in metres from free text ("1,100 to 1,300 masl", "1800m", "Arabica 1,300 to 2,300 m"): the middle of the last range.
function altMid(s){const n=(String(s||'').match(/\d{1,2}[.,]\d{3}|\d{3,4}/g)||[]).map(x=>+x.replace(/[.,]/g,'')).filter(x=>x>=100&&x<=3200);
  if(!n.length)return null;const l=n.slice(-2);return (Math.min(...l)+Math.max(...l))/2}
// The four traits (plus ferment) as numbers, for a coffee described by c = {origin, variety, process, roast, notes, altitude}.
// With typical:true the lot's own altitude and notes are left out, giving what the origin usually tastes like.
function cupModel(c,typical){const P=PROCESSES[c.process]||{},Vp=c.variety?vParams(c.variety):{},o=oInfo(c.origin)||{},T=TERROIR[c.origin]||{},R=CUP_ROAST[c.roast]||CUP_ROAST.medium;
  const m={},why=[];for(const k of ['acid','body','sweet','clarity'])m[k]=(+T[k]||0)+CUP_W.variety*(+Vp[k]||0)+(k==='acid'?CUP_W.processAcid:CUP_W.process)*(+P[k]||0)+(+R[k]||0);
  m.ferm=+P.funk||0;m.clarity-=m.ferm*.35;
  if(!typical){
    const la=altMid(c.altitude),oa=altMid(o.alt);
    if(la&&oa&&Math.abs(la-oa)>=150){const d=(la-oa)/1000;m.acid+=clamp(d*.6,-.4,.5);m.clarity+=clamp(d*.4,-.3,.3);why.push(la>oa?'grown higher than usual':'grown lower than usual')}
    const sig=(c.notes||[]).map(noteSig).filter(Boolean);
    if(sig.length){const w=CUP_W.notes*Math.min(1,sig.length/3);for(const k of ['acid','body','sweet','clarity','ferm']){const avg=sig.reduce((a,v)=>a+(+v[k]||0),0)/sig.length;m[k]+=w*avg}why.push('the roaster’s notes')}}
  return Object.assign(m,{why})}
const cupLvl=x=>Math.max(1,Math.min(5,Math.round(3+x*CUP_W.scale)));
function beanProfile(){const P=PROCESSES[SC.process],Vp=vParams(SC.variety),Vv=vById(SC.variety)||{},o=oInfo(SC.origin),inf=SC.info||{},age=daysSince(SC.date),R=SC.roast;
  const label=(inf.tasting_notes||[]).map(x=>String(x).toLowerCase().trim()).filter(Boolean);
  const c={origin:SC.origin,variety:SC.variety,process:SC.process,roast:R,notes:label,altitude:inf.altitude};
  const M=cupModel(c),Ty=cupModel(c,true),{acid,sweet,body,clarity}=M,funk=M.ferm,lvl=cupLvl;
  // Earthy processes (wet-hulled, monsooned, aged) read by their own notes, not as fruit.
  const earthy=/earth|cedar|spice|tobacco|herb|wood|musty|savoury/i.test(P.notes||'')||P.cat==='regional';
  const meters=[['Acidity',lvl(acid)],['Sweetness',lvl(sweet)],['Body',lvl(body)],['Clarity',lvl(clarity)]].concat(funk>=.4&&!earthy?[['Ferment',Math.max(1,Math.min(5,Math.round(funk*3)))]]:[]);
  // One line of character, read from the same levels as the meters, so the words and the beans always agree.
  const LA=lvl(acid),LS=lvl(sweet),LB=lvl(body),LC=lvl(clarity);
  const a=['soft acidity','mild acidity','bright acidity','lively acidity','sparkling acidity'][LA-1],sw=['','','','rich sweetness','honeyed sweetness'][LS-1],
    bd=['a light, tea-like body','a light body','a round body','a full body','a heavy, syrupy body'][LB-1];
  const fk=earthy?'earthy, spicy depth':funk>=1.2?'loud fermented fruit':funk>=.6?'ripe fruit':'';
  const parts=[fk,a,sw].filter(Boolean),list=parts.length>1?parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1]:parts[0];
  let head=list[0].toUpperCase()+list.slice(1)+', with '+bd+'.';
  // When this lot strays from what its origin usually tastes like, say so and why, so a bright Brazil doesn't read as a mistake.
  if(o&&TERROIR[SC.origin]&&M.why.length){const dA=LA-lvl(Ty.acid),dB=LB-lvl(Ty.body),on=o.name.replace(/\s*\(.*\)$/,''),by=M.why.join(' and ');
    // Body only counts when it goes against the origin's own lean: a Brazil with chocolate notes is just a Brazil.
    const tb=+TERROIR[SC.origin].body||0,bodyOff=dB&&!(tb>0&&dB>0)&&!(tb<0&&dB<0);
    const d=dA>=1?'Brighter':dA<=-1?'Softer':bodyOff&&dB>=1?'Heavier':bodyOff&&dB<=-1?'Lighter':'';
    if(d)head+=' '+d+' than a typical '+on+': '+by+' point to '+(dA>=1?'a fruit-forward lot':dA<=-1?'a rounder, sweeter lot':dB>=1?'a fuller lot':'a more delicate lot')+'.'}
  // The chips: the roaster's notes first, then flavours the origin, process and variety usually bring, leaving out
  // structure words (the meters show those) and any that this cup contradicts, like citrus on a soft, low-acid coffee.
  const fits=n=>{const v=noteSig(n);if(!v)return true;if((v.acid||0)>=.5&&LA<=2)return false;if((v.acid||0)<=-.4&&LA>=5)return false;if((v.clarity||0)>=.6&&LC<=2)return false;if((v.ferm||0)>=.6&&funk<.6)return false;return true};
  // Flavours from the origin's cup line: its first clause, split into single notes, softeners like "gentle" dropped.
  const fromO=o&&o.cup?String(o.cup).split(/[;.]/)[0].split(/,|\band\b/).map(x=>x.replace(/^.*:\s*/,'').trim().toLowerCase().replace(/^(gentle|mild|soft|bright|complex|intensely|very)\s+(?=\w)/,'').replace(/\s+sweetness$/,'')):[];
  const extra=[...fromO,...String(P.notes||'').split(',').map(x=>x.trim().toLowerCase()),...(Vv.notes||[]).map(x=>String(x).toLowerCase())]
    .filter(n=>n&&n.length<24&&!NOTE_STRUCT.test(n)&&!/acidity|body|top lots|lots\b/.test(n)&&fits(n));
  const notes=[...new Set([...label,...extra])].slice(0,Math.max(label.length,label.length>=3?5:6)).slice(0,7);
  const first=t=>String(t||'').split(/(?<=\.)\s/)[0];
  const from=[o&&o.cup?[(o.flag?o.flag+' ':'')+o.name,o.cup]:null,Vv.cup?[shortName(Vv.name||vName(SC.variety)),Vv.cup]:null,P.char?[shortName(P.name),first(P.char)]:null].filter(Boolean);
  // How to brew it, in words.
  const tips=[];
  tips.push(R==='light'?'Light roast: hotter water and a little more time draw out its sweetness; underdone, it tastes sour.':R==='dark'?'Dark roast: cooler water and a coarser grind keep bitterness down; it extracts quickly.':'Medium roast: middle-of-the-road water and grind keep it balanced; it forgives a lot.');
  if(earthy)tips.push('Earthy and heavy: a slightly coarser grind and a shorter brew keep it clean instead of muddy.');
  else if(funk>=1.2)tips.push('Fermented and fruity: brew it gently and on the cool side, so the fruit stays juicy rather than boozy.');
  else if(funk>=.6)tips.push('Fruity process: keep the pours gentle, and grind a touch coarser than for a washed coffee.');
  else if(P.cat==='classic'&&/wash/i.test(P.name))tips.push('Washed and clean: a little more agitation and a cone dripper make the most of its clarity.');
  if(LA<=2&&!earthy&&R!=='dark')tips.push('Low in acidity: a slightly finer grind or a touch more time builds sweetness without turning it flat.');
  if(Vp.clarity>=.8)tips.push(shortName(Vv.name||'This variety')+' is delicate: avoid hard stirring, which flattens the florals.');
  if(LB>=4)tips.push('Full-bodied: an immersion brewer (a Switch, Clever or French press) plays to its weight.');else if(LC>=4)tips.push('Transparent: a cone dripper like the V60 shows off its layers best.');
  tips.push(age<=7?'Very fresh ('+age+' days off roast): give it a few more days to settle, or bloom a little longer.':age<=30?'In its best weeks ('+age+' days off roast).':'Past its peak ('+age+' days off roast): grind a little finer and brew a little hotter to bring it back.');
  return{head,meters,notes,from,tips}}
// The cup profile: a cup seen from above, its crema drawn as the coffee's shape, and five beans per trait with a word for the level.
const CUPT={Acidity:['acid',['Soft','Mild','Bright','Lively','Sparkling']],Sweetness:['sweet',['Dry','Light','Sweet','Rich','Honeyed']],Body:['body',['Tea-like','Light','Round','Full','Syrupy']],
  Clarity:['clar',['Muddled','Soft','Clear','Clean','Crystal']],Ferment:['ferm',['Faint','Gentle','Fruity','Winey','Boozy']]};
const CUP_BEAN='<svg viewBox="0 0 20 24" aria-hidden="true"><ellipse cx="10" cy="12" rx="7.2" ry="10" transform="rotate(18 10 12)"/><path d="M7.4 3.6c3.6 3.4-1.4 9.6 2.2 16.8" transform="rotate(18 10 12)"/></svg>';
function cupShapeSVG(m){const n=m.length,c=60,R=40,pt=(i,r)=>{const a=-Math.PI/2+i*2*Math.PI/n;return [c+Math.cos(a)*r,c+Math.sin(a)*r]};
  const poly=m.map(([,v],i)=>pt(i,R*(.18+.82*v/5)).map(x=>x.toFixed(1)).join(',')).join(' ');
  const grid=[.45,.73,1].map(f=>'<polygon class="cs-g" points="'+m.map((_,i)=>pt(i,R*f).map(x=>x.toFixed(1)).join(',')).join(' ')+'"/>').join('');
  return '<svg class="cupshape" viewBox="0 0 132 120" role="img" aria-label="The cup’s shape: '+m.map(([k,v])=>k.toLowerCase()+' '+v+' of 5').join(', ')+'">'+
    '<ellipse class="cs-saucer" cx="60" cy="60" rx="58" ry="58"/><path class="cs-handle" d="M112 50c14 0 14 20 0 20"/><circle class="cs-rim" cx="60" cy="60" r="50"/><circle class="cs-coffee" cx="60" cy="60" r="45"/>'+grid+
    '<polygon class="cs-crema" points="'+poly+'"/>'+m.map(([k,v],i)=>{const [x,y]=pt(i,R*(.18+.82*v/5));return '<circle class="cs-dot t-'+CUPT[k][0]+'" cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="3.6"/>'}).join('')+'</svg>'}
function beanProfileHTML(){const b=beanProfile();
  const beans=(k,n)=>'<span class="cb-row t-'+CUPT[k][0]+'" aria-hidden="true">'+[1,2,3,4,5].map(i=>'<i'+(i<=n?' class="lit"':'')+'>'+CUP_BEAN+'</i>').join('')+'</span>';
  const I=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>',FL='M12 3c.8 3.6 5.5 5.6 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2.6 1.4-3.9 2-6 1.6 1 2.6 2.6 2.6 4.6 1.2-1.8 1.3-5.4.9-9.1z';
  const tipIc=t=>/roast/i.test(t)?FL:/process|ferment|fruit|natural|washed|honey/i.test(t)?ICO.drop:/heirloom|variet|geisha|delicate|bourbon/i.test(t)?ICO.leaf:/fresh|rest|days|old/i.test(t)?ICO.hourglass:ICO.cup;
  const o=SC.origin&&SC.origin!=='blend'?oInfo(SC.origin):null,P=PROCESSES[SC.process]||{};
  const fromIc=k=>o&&String(k).includes(o.name)&&o.flag?'<span class="bpf-fl">'+o.flag+'</span>':P.name&&P.name.toLowerCase().startsWith(String(k).toLowerCase())?'<span class="bpf-ic">'+procArt(SC.process)+'</span>':'<span class="bpf-ic">'+I(ICO.leaf)+'</span>';
  // The headline, then the cup: its shape on a dark card and the five traits as tiles; the notes as colour swatches;
  // where each part comes from as cards; how to brew it as titled cards to swipe.
  // The cup as five rows on glass over the cup's own colours: each trait's mark, its name and word, and a bar of five
  // steps lit in its colour.
  const TC={acid:['#D4A72C','M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z'],sweet:['#D27A3A','M12 3.5c3.2 4 5.5 7.2 5.5 10a5.5 5.5 0 0 1-11 0c0-2.8 2.3-6 5.5-10z'],body:['#9A6240','M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z'],
    clar:['#2E9C9A','M6 4h12l3 5-9 11L3 9z M3 9h18 M9 4l3 5 3-5 M12 9v11'],ferm:['#A3528F','M8 14a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M15 9a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M9 5a2 2 0 1 0 0 4a2 2 0 1 0 0-4z']};
  return '<div class="bprof"><p class="bp-head">'+esc(b.head)+'</p><div class="cupprof sx-eq"><div class="gl-scene" aria-hidden="true">'+b.meters.slice(0,3).map(([k],i)=>'<i class="o'+(i+1)+'" style="background:'+(TC[CUPT[k][0]]||TC.acid)[0]+'"></i>').join('')+'</div><ul class="cuptraits">'+
    b.meters.map(([k,n])=>{const t=TC[CUPT[k][0]]||TC.acid;return '<li style="--tc:'+t[0]+'"><span class="eq-ic" aria-hidden="true">'+I(t[1])+'</span><b>'+k+'</b><em>'+CUPT[k][1][n-1]+'</em><span class="eq-bar" aria-hidden="true">'+[1,2,3,4,5].map(i=>'<i'+(i<=n?' class="on"':'')+'></i>').join('')+'</span><span class="sr">'+n+' of 5</span></li>'}).join('')+'</ul></div>'+
    (b.notes.length?'<h4 class="bp-h">In the cup</h4><div class="sx-notes" role="list">'+b.notes.map(n=>{let f=null;try{const l=tnLeaf(n);f=l&&(FW.byId[l.id]||l)}catch(e){}return '<span role="listitem" style="--nc:'+(f&&f.c||'#B87A4B')+'"><b>'+esc(n)+'</b></span>'}).join('')+'</div>':'')+
    (b.from.length?'<h4 class="bp-h">Where it comes from</h4><div class="bp-from">'+b.from.map(([k,v])=>{const isO=o&&String(k).includes(o.name),isP=!isO&&P.name&&P.name.toLowerCase().startsWith(String(k).toLowerCase());
      // The origin under its flag, the process with its drawing, the variety with its plant: each on its own colour.
      if(isO)return '<div class="bpf bf-o" style="--c:'+(()=>{try{return regCol(SC.origin)}catch(e){return '#8A5030'}})()+'"><span class="bf-art">'+(o.flag?'<span class="bf-flag">'+o.flag+'</span>':'')+'</span><b>'+esc(o.name)+'</b><p>'+esc(v)+'</p></div>';
      if(isP)return '<div class="bpf bf-p" style="--c:'+((typeof PCOL!=='undefined'&&PCOL[P.cat])||'#4F8A74')+'"><span class="bf-art bf-dr">'+procArt(SC.process)+'</span><b>'+esc(k)+'</b><p>'+esc(v)+'</p></div>';
      const vv=(typeof V!=='undefined'?V:[]).find(x=>x.id===String(SC.variety).split(':')[0]||x.name===k);
      return '<div class="bpf bf-v" style="--c:'+(vv&&typeof FAM!=='undefined'&&FAM[vv.fam]?FAM[vv.fam].color:'#6B8E4E')+'"><span class="bf-art">'+(vv?(()=>{try{return vPlant(vv)}catch(e){return ''}})():'')+'</span><b>'+esc(k)+'</b><p>'+esc(v)+'</p></div>'}).join('')+'</div>':'')+
    '<h4 class="bp-h">How to brew it</h4><ul class="bp-tips">'+b.tips.map((t,ti)=>{const m=String(t).match(/^([^:]{2,40}):\s*(.+)$/);return '<li style="--c:'+['#B8763E','#4F8A74','#6F7FA0','#9A5B78','#8A5A3B'][ti%5]+'"><i class="tp-ic">'+I(tipIc(t))+'</i>'+(m?'<b>'+esc(m[1].replace(/^./,c=>c.toUpperCase()))+'</b><span>'+esc(m[2].replace(/^./,c=>c.toUpperCase()))+'</span>':'<span>'+esc(t)+'</span>')+'</li>'}).join('')+'</ul></div>'}
// A roast option: a bean in that roast's colour over its name.
const RBEAN=(c,l)=>'<i class="sc-rb" aria-hidden="true"><svg viewBox="0 0 24 24"><g transform="rotate(32 12 12)"><ellipse cx="12" cy="12" rx="6.6" ry="9" fill="'+c+'"/><path d="M13 3.4c-2.6 2.6-.6 5.6-1.6 8.6s1.6 5.8-.4 8.6" fill="none" stroke="rgba(255,240,220,.75)" stroke-width="1.5" stroke-linecap="round"/></g></svg></i><span>'+l+'</span>';
function renderScan(){
  {const so=$('s-origin');let bo=so.querySelector('option[value="blend"]');if(SC.origin==='blend'){if(!bo){bo=document.createElement('option');bo.value='blend';so.prepend(bo)}bo.textContent='\u{1F30D} Blend of '+((SC.blend||[]).map(x=>originName(x.o)).join(', ')||'several origins')}else if(bo)bo.remove();so.value=SC.origin}
  {const mb=$('s-mb'),l=SC.origin!=='blend'&&SC.maybeBlend||[];mb.hidden=l.length<2;if(l.length>1){const n=l.map(x=>originName(x.o));mb.querySelector('small').textContent='The label names '+n.slice(0,-1).join(', ')+' and '+n[n.length-1]+'.'}}$('s-process').value=SC.process;$('s-variety').value=String(SC.variety).split(':')[0];$('s-date').value=SC.date||'';$('s-brewer').value=SC.brewer;
  seg('s-roast',[['light',RBEAN('#C9925A','Light')],['medium',RBEAN('#8A5530','Medium')],['dark',RBEAN('#3E2416','Dark')]],()=>SC.roast,v=>{SC.roast=v;SC.blank=false;renderScan()});
  grinderSeg('s-grinder',(SC.brewer),()=>SC.grinder,v=>{SC.grinder=v;renderScan()});
  const age=daysSince(SC.date);const c={brewer:SC.brewer,grinder:SC.grinder,tech:techList(SC.brewer)[0][1],process:SC.process,variety:SC.variety,roast:SC.roast,age,goal:'balance'};
  const P=PROCESSES[SC.process],Vp=vParams(SC.variety);
  const tl=techList(SC.brewer);const pref=tl.find(([r])=>P.funk>=1.2?(r.kind==='kh1'||r.kind==='imm'||r.kind==='kh2'):Vp.clarity>=0.8?(r.kind==='46'||r.kind==='neo'||r.kind==='pulse'):true);if(pref)c.tech=pref[1];
  const p=plan(c);const o=oInfo(SC.origin),inf=SC.info;
  const kv=inf?[['Producer or farm',inf.producer_or_farm],['Region',inf.region],['Altitude',inf.altitude],['Varieties',(inf.varieties||[]).join(', ')],['Bag',SC.bag?SC.bag+' g':'']].filter(x=>x[1]):[];
  $('s-name').value=SC.name||'';$('s-roaster').value=SC.roaster||'';autoList($('s-roaster'),$('s-rsug'),q=>roasterRows()(q));
  // A roastery you correct by hand teaches the scanner too (its words and its bag's look).
  if(!$('s-roaster').dataset.learn){$('s-roaster').dataset.learn=1;$('s-roaster').addEventListener('change',()=>{if(SC.roaster)roLearnScan()})}
  if(SC.blank){$('scan-out').innerHTML='<div class="scan-wait"><span class="sw-ic" aria-hidden="true">'+CI(BT_ICON['Cone dripper'])+'</span><b>Your coffee shows here</b></div>';
    save('bb-scan',Object.assign({},SC));return}
  // The label's facts as tiles (tasting notes across the full width), under the coffee's dark header card.
  $('scan-out').innerHTML='<div id="scan-head"></div>'+(inf?(inf.summary?'<p class="sc-sum">'+esc(inf.summary)+'</p>':'')+(kv.length?'<dl class="kv sc-facts">'+(()=>{const wide=([k,v])=>k==='Notes'||String(v).length>26,half=kv.filter(x=>!wide(x));return kv.map((x,i)=>'<div'+(wide(x)||(half.length%2&&x===half[half.length-1])?' class="w"':'')+'><dt>'+x[0]+'</dt><dd>'+esc(x[1])+'</dd></div>').join('')})()+'</dl>':''):'')+
   // Only an origin on the map opens its page; one off the map is a plain chip.
   '<div class="chips">'+(!o?'':ALLO()[SC.origin]?'<button class="chip" data-o="'+SC.origin+'">'+(o.flag||'')+' '+esc(o.name)+'</button>':'<span class="chip">'+(o.flag||'')+' '+esc(o.name)+'</span>')+vbtn(SC.variety.split(':')[0])+scanVars(SC,SC.info).map(vbtn).join('')+'</div>'+
   '<h3>Coffee profile</h3>'+beanProfileHTML()+
   '<div class="actions sc-dock">'+pbtn('cup','id="sc-dial" aria-label="Brew it in the dial-in"','Brew it','main')+ib('plus','id="sc-gallery"','Add to the bean gallery')+ib('share','id="sc-share"','Share this coffee profile')+'</div>'+
   pbtn('scan','id="sc-new"','Scan another bag','sc-new');
  renderScanHead();
  // The label's facts sit in the cover's glass card, under its figures.
  {const f=$('scan-out').querySelector('.sc-facts'),g=$('scan-head')&&$('scan-head').querySelector('.sx-gc');if(f&&g)g.appendChild(f)}
  const oc=$('scan-out').querySelector('[data-o]');if(oc)oc.onclick=()=>{showTab('map');selectOrigin(SC.origin,true)};
  $('sc-gallery').onclick=async()=>{let photo=null;if(SFILE&&$('scan-prev').src)try{photo=await shrinkPhoto($('scan-prev').src,900)}catch(e){}
    // A scan reopened from the list has no file, so its kept photo (or thumbnail) is used.
    if(!photo&&SC.id){photo=await BIMG.get(SC.id);if(!photo){const x=SCANS.find(q=>q.id===SC.id);photo=x&&x.t||null}}
    openBeanEditor(null,{name:SC.name||(inf&&plausibleName(inf.coffee_name)?niceName(inf.coffee_name):''),roaster:SC.roaster,origin:SC.origin,blend:SC.blend||[],process:SC.process,variety:SC.variety,vars:scanVars(SC,inf),roast:SC.roast,roastDate:SC.date||'',bag:SC.bag||0,
      flavours:inf&&Array.isArray(inf.tasting_notes)?scanNotes(inf.tasting_notes):'',photo,scan:SC.id||''})};
  $('sc-dial').onclick=()=>{S.bean=okSBean({name:SC.name||scanTitle(SC,SC.info),roaster:SC.roaster,origin:SC.origin,scan:SC.id||''});Object.assign(S,{brewer:p.st.brewer,rec:c.tech,process:c.process,variety:c.variety,roast:c.roast,age:c.age,goal:c.goal,amt:c.amt||'mid',dose:p.r.dose,grinder:p.grinder});showTab('dial');tune('Tuned for this coffee')};
  $('sc-share').onclick=()=>openShare(scanDoc(p,c));$('sc-new').onclick=()=>{newScan();scrollTo({top:0,behavior:RM()?'auto':'smooth'})};
  const cp=Object.assign({},SC);save('bb-scan',cp);renderScanList();
}

/* ================= SHARE ================= */
function pdfSafe(s){return String(s??'').replace(/[\u2018\u2019]/g,"'").replace(/[\u201C\u201D]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/\u2026/g,'...').replace(/\u2082/g,'2').replace(/\u2605/g,'*').replace(/\u2022/g,'\u00b7').replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g,'').replace(/\s+$/,'')}
function docText(doc,noLink){let t='# '+doc.title+'\n';if(doc.sub)t+=doc.sub+'\n';t+='\n';
  for(const b of doc.blocks){if(b.cardOnly)continue;if(b.h)t+='## '+b.h+'\n';if(b.p)t+=b.p+'\n';if(b.kv)t+=b.kv.map(([k,v])=>'- '+k+': '+v).join('\n')+'\n';if(b.list)t+=b.list.map((x,i)=>(b.num?(i+1)+'. ':'- ')+x).join('\n')+'\n';t+='\n'}
  return t+(doc.link&&!noLink&&!t.includes(doc.link)?'Open it in The Brew Bench: '+doc.link+'\n':'Made with The Brew Bench\n')}
// Every PDF looks like its share card: the card itself, or for a share
// without one, its text set in the same style. The plain page below is kept only for when drawing fails.
// A PDF is in the app's own look: light or dark as the app is, in the vibe's own colours ("Vibe's own"), whichever
// look is picked for the image.
async function docPDF(doc){try{const st=pdfStyle();let bl=null;
    // A share whose image is a short version (coffee words) has its full card for the PDF.
    if(doc.pdfCard){if(!doc._pdfBl){const keep=Object.assign({},CARD_STYLE);Object.assign(CARD_STYLE,st);let pr;try{pr=doc.pdfCard()}finally{Object.assign(CARD_STYLE,keep);if(!('pdf' in keep))delete CARD_STYLE.pdf}doc._pdfBl=Promise.resolve(pr)}bl=await doc._pdfBl.catch(()=>null)}
    else if(doc.card)bl=await shCardFor(doc,st).catch(()=>null);if(!bl)bl=await(doc._pdfBl||docCardImg(doc));const out=await(doc._pdfOut&&doc._pdfOut.bl===bl?doc._pdfOut.p.catch(()=>null):cardPDF(bl,doc.title));if(out)return out}catch(e){}
  return docPDFText(doc)}
function docPDFText(doc){
  const J=(window.jspdf||{}).jsPDF;if(!J)return null;
  const pdf=new J({unit:'pt',format:'a4'});const W=595,H=842,M=48,CW=W-2*M;let y=0;
  const brown=[138,90,59],ink=[59,42,32],muted=[122,102,86],cream=[243,234,220],green=[107,142,78];
  const page=()=>{pdf.setFillColor(251,247,240);pdf.rect(0,0,W,H,'F')};
  const need=h=>{if(y+h>H-56){pdf.addPage();page();y=M}};
  page();pdf.setFillColor(...cream);pdf.rect(0,0,W,118,'F');pdf.setFillColor(...green);pdf.rect(0,114,W,4,'F');
  pdf.setFillColor(...brown);pdf.ellipse(W-M-16,52,16,10,'F');pdf.setDrawColor(...cream);pdf.setLineWidth(1.6);pdf.line(W-M-28,52,W-M-4,52);
  pdf.setTextColor(...brown);pdf.setFont('helvetica','bold');pdf.setFontSize(9);pdf.text('THE BREW BENCH',M,40);
  pdf.setTextColor(...ink);pdf.setFontSize(22);const tl=pdf.splitTextToSize(pdfSafe(doc.title),CW-50);pdf.text(tl.slice(0,2),M,68);
  if(doc.sub){pdf.setFont('helvetica','normal');pdf.setFontSize(10.5);pdf.setTextColor(...muted);pdf.text(pdf.splitTextToSize(pdfSafe(doc.sub),CW)[0],M,tl.length>1?104:92)}
  y=148;
  const para=(txt,size=10.5,col=ink,bold=false,indent=0)=>{pdf.setFont('helvetica',bold?'bold':'normal');pdf.setFontSize(size);pdf.setTextColor(...col);
    const lines=pdf.splitTextToSize(pdfSafe(txt),CW-indent);for(const l of lines){need(size*1.45);pdf.text(l,M+indent,y);y+=size*1.45}};
  const linked=doc.link&&!doc.blocks.some(b=>b.p===doc.link)?[{h:'Open it in The Brew Bench',p:doc.link}]:[];
  for(const b of doc.blocks.concat(linked)){if(b.cardOnly)continue;
    if(b.h){need(34);y+=6;pdf.setFont('helvetica','bold');pdf.setFontSize(13);pdf.setTextColor(...brown);pdf.text(pdfSafe(b.h),M,y);y+=6;pdf.setDrawColor(...cream);pdf.setLineWidth(1);pdf.line(M,y,M+CW,y);y+=14}
    if(b.p){para(b.p);y+=4}
    if(b.kv){for(const [k,v] of b.kv){pdf.setFont('helvetica','bold');pdf.setFontSize(10);const kl=pdfSafe(k);const lines=pdf.splitTextToSize(pdfSafe(v),CW-130);need(lines.length*14+4);
      pdf.setTextColor(...muted);pdf.text(kl,M,y);pdf.setFont('helvetica','normal');pdf.setTextColor(...ink);pdf.text(lines,M+130,y);y+=lines.length*14+4}y+=4}
    if(b.list){b.list.forEach((x,i)=>{const lab=b.num?(i+1)+'.':'-';pdf.setFont('helvetica','bold');pdf.setFontSize(10.5);const lines=pdf.splitTextToSize(pdfSafe(x),CW-22);need(lines.length*15+2);
      pdf.setTextColor(...brown);pdf.text(lab,M,y);pdf.setFont('helvetica','normal');pdf.setTextColor(...ink);pdf.text(lines,M+22,y);y+=lines.length*15+3});y+=4}
  }
  const n=pdf.getNumberOfPages();for(let i=1;i<=n;i++){pdf.setPage(i);pdf.setFont('helvetica','normal');pdf.setFontSize(8.5);pdf.setTextColor(...muted);pdf.text('The Brew Bench  |  '+new Date().toLocaleDateString()+'  |  page '+i+' of '+n,M,H-28)}
  return pdf.output('blob');
}

function recipeDoc(i,p,c){const r=RECIPES[i],B=BREWERS[r.b];const gs=MYG.map(g=>[g,p&&p.set[g]!==undefined?p.set[g]:settingFor(g,r.b,r.off)]);
  const kv=[['Brewer',B.name],['Dose : water',r.dose+'g : '+(p?p.water:r.water)+'g'+(p?' (1:'+rr1(p.ratio)+')':'')],['Water temperature',(p?p.temp:r.temp)?(p?p.temp:r.temp)+'°C'+(r.temp2?', then about '+r.temp2+'°C':''):'Cold or not applicable']];
  for(const [g,v] of gs)if(v!=null)kv.push([gname(g),dial(g,v)+', '+dialHint(g,v)]);
  if(p)kv.push([B.bloom.label,p.bloom+'s']);
  const blocks=[{p:r.why},{h:'Settings',kv},{h:'Steps',num:true,list:r.steps},{h:'Tip',p:r.tip}].filter(x=>!('p' in x)||x.p);
  if(p&&p.tw.length)blocks.push({h:'Tuned for your coffee',p:p.tw.join(' ')});if(p&&p.why.length)blocks.push({h:'Why these settings',list:p.why.map(w=>w.replace(/<[^>]+>/g,''))});
  return{link:c?planHref(c):recipeHref(i),title:r.name,sub:[r.by||(r.custom?(r.author?'By '+r.author:'Your recipe'):''),B.name].filter(Boolean).join(' | '),blocks,file:'recipe-'+r.name,
    card:()=>recipeCard(i),cardName:'recipe-card',cardTitle:'Recipe card',cardSub:'One image with the numbers, the grind dial, why it works and every pour.',cardTheme:()=>OT.house}}
function dialDoc(){const r=compute(S),[vt,vs]=verdict(r.D),B=BREWERS[S.brewer],dp=dialPlan();
  const doc={link:brewHref(),title:'My brew: '+vName(S.variety),sub:PROCESSES[S.process].name+' | '+S.roast+' roast | '+B.name,file:'my-brew',blocks:[
   {h:'Settings',kv:[['Grinder',gLabel(S.grinder,S.setting)+' ('+S.setting+' clicks)'],['Brewer',B.name],['Water',S.temp+'°C'],['Ratio','1:'+rr1(S.ratio)],[B.bloom.label,S.bloom+'s'],['Agitation',{low:'Gentle',med:'Normal',high:'Vigorous'}[S.agit]]]},
   {h:'Predicted cup',p:vt+'. '+vs},{kv:[['Sweetness',r.sweet.toFixed(1)+' / 10'],['Acidity',r.acid.toFixed(1)+' / 10'],['Body',r.body.toFixed(1)+' / 10'],['Clarity',r.clarity.toFixed(1)+' / 10'],['Bitterness',r.bitter.toFixed(1)+' / 10']]}]};
  if(dp){doc.title=dp.r.name+': '+vName(S.variety);doc.blocks.unshift({h:'Recipe',kv:[['Recipe',dp.r.name+(dp.r.by?' ('+dp.r.by+')':'')],['Target cup',goalLabel(S.goal,S.amt)],['Dose : water',S.dose+'g : '+dp.water+'g']]});
    doc.blocks.splice(2,0,{h:'Steps',num:true,list:dp.steps},{h:'What changed and why',list:[...dp.changes,...dp.p.tw,...dp.p.why].map(w=>w.replace(/<[^>]+>/g,''))})}
  // The share sheet offers this brew as a designed card image too.
  doc.card=brewCard;doc.cardName='brew-card';doc.cardTheme=()=>originTheme(S.bean&&S.bean.origin);
  return doc}
// The Brew page's card is drawn ahead, in the background, once the dial-in has stood still a moment (and only in a
// quiet moment: not while you touch, scroll or a page slides in). Its painting happens in the card worker, off the page.
// Opening Share with the same brew then shows the card at once; any change draws it again next time things are still.
var PRE_CARD=null,PRE_T=0;
const dialKey=doc=>{let col='';try{col=CARD_STYLE.col}catch(e){}return doc.link+'|'+doc.title+'|'+JSON.stringify(doc.blocks)+'|'+(S.bean&&S.bean.id||'')+'|'+col};
function schedulePreCard(){clearTimeout(PRE_T);PRE_T=setTimeout(preDrawDial,2500)}
function preDrawDial(){const quiet=()=>!document.hidden&&!document.documentElement.classList.contains('splashing')&&!sliding()&&performance.now()-USER_AT>1200&&!anyOpen();
  if(!quiet()){PRE_T=setTimeout(preDrawDial,1500);return}if(!$('dial').classList.contains('on'))return;
  (window.requestIdleCallback||(f=>setTimeout(f,50)))(()=>{if(!quiet())return schedulePreCard();let doc;try{doc=dialDoc()}catch(e){return}const k=dialKey(doc);
    if(PRE_CARD&&PRE_CARD.key===k)return;doc._cards=new Map();PRE_CARD={key:k,cards:doc._cards};
    shCardFor(doc,{mode:curTheme()==='dark'?'dark':'light',col:CARD_STYLE.col}).catch(()=>{PRE_CARD=null})},{timeout:3000})}
function varietyDoc(id){const v=VBY[id];const b=[{kv:[['Family',FAM[v.fam].name],['Origin',v.origin||'-'],['Year',v.year||'-'],['Parentage',v.parents||'-']]},{h:'Story',p:v.story},{h:'In the cup',p:v.cup+' ('+v.notes.join(', ')+')'},{h:'How to brew it',p:v.brew}];
  if(v.subs)b.push({h:'Types',list:v.subs.map(s=>s.name+': '+s.cup)});return{link:SITE_URL+'#v='+id,title:v.name,sub:'Variety guide',blocks:b,file:'variety-'+v.name}}
function originDoc(k){const o=ALLO()[k];return{link:SITE_URL+'#o='+k,title:o.name,sub:'Coffee origin | '+REG[o.reg].name,file:'origin-'+o.name,
  card:()=>originCard(k),cardName:'origin-card',cardTitle:'Origin card',cardSub:'One image in its own colours: altitude, harvest, the cup, its story and the varieties grown there.',cardTheme:()=>originTheme(k),blocks:[{kv:[['Regions',o.subs.join(', ')],['Altitude',o.alt],['Harvest',o.harvest],['Processing',o.process]]},{h:'In the cup',p:o.cup},{h:'Story',p:o.hist},{h:'Varieties grown here',list:o.vars.map(v=>VBY[v]?VBY[v].name:v)},{h:'Did you know?',p:o.fact}]}}
// The story of coffee: shared as its own card (and the PDF of it), a timeline strung on dots and the people who spread
// coffee, each with a monogram. The lists stay for the text versions.
function historyDoc(){const doc={link:SITE_URL+'#history',title:'The story of coffee',sub:'From Ethiopian forests to your cup',file:'coffee-history',cardTitle:'History card',cardSub:'The timeline and the people who spread coffee, in one image.',
  blocks:[{h:'Timeline',tl:TIMELINE,list:TIMELINE.map(([w,t,d])=>w+' - '+t+': '+d)},{h:'People who spread coffee',people:PEOPLE,list:PEOPLE.map(([n,r,d])=>n+' ('+r+'): '+d)}]};
  doc.card=()=>docCardImg(doc);return doc}
// One logged brew, as text and as a card.
function logEntryDoc(l){const fl=flOf(l).filter(([id])=>FW.byId[id]);
  return{link:logBrewHref(l),title:l.coffee||'A brew',sub:fmtDate(l)+(l.stars?' | '+l.stars+' / 5':''),file:'brew-'+(l.coffee||'log'),
    blocks:[{kv:[['Settings',l.settings||'-'],['Predicted',l.pred||'-']]},...(fl.length?[{h:'What I tasted',p:fl.map(([id])=>FW.byId[id].n).join(', ')}]:[]),...(l.notes?[{h:'Notes',p:l.notes}]:[])],
    card:()=>logCard(l),cardTheme:()=>{const s=okSnap(l.snap),b=!s&&l.beanId&&window.BEANS_OK?beanById(l.beanId):null;return originTheme(s?s.bean&&s.bean.origin:b&&b.origin)},cardName:'brew-card',cardSub:'This brew as one image: your rating, '+(l.snap?'the settings with the grind dial, the predicted cup, the pours, ':'the settings, ')+'what you tasted and your notes.'}}
function logDoc(){return{title:'My brew log',sub:LOG.length+' brews',file:'brew-log',card:logSumCard,cardName:'brew-log',cardTitle:'Log card',cardSub:'Your log as one image: your brews, your average, your palate and your latest cups.',blocks:LOG.length?LOG.map(l=>({h:(l.coffee||'Untitled')+' - '+l.date,kv:[['Rating',l.stars?l.stars+' / 5':'-'],['Settings',l.settings||'-'],['Predicted',l.pred||'-'],['Notes',l.notes||'-']].concat(flOf(l).length?[['Flavour notes',flText(flOf(l))]]:[])})):[{p:'No brews logged yet.'}]}}
function scanDoc(p,c){const inf=SC.info||{};const kv=[...(SC.roaster?[['Roastery',SC.roaster]]:[]),['Origin',SC.origin?originName(SC.origin):'Not sure'],[scanVars(SC,inf).length?'Varieties':'Variety',[vName(SC.variety),...scanVars(SC,inf).map(vName)].join(', ')],['Process',PROCESSES[SC.process].name],['Roast',SC.roast],['Days off roast',String(daysSince(SC.date))],...(SC.bag?[['Bag',SC.bag+' g']]:[])];
  if(inf.producer_or_farm)kv.push(['Producer or farm',inf.producer_or_farm]);if(inf.altitude)kv.push(['Altitude',inf.altitude]);if((inf.tasting_notes||[]).length)kv.push(['Tasting notes',inf.tasting_notes.join(', ')]);
  const b=beanProfile(),rd=recipeDoc(c.tech,p,c);return{link:rd.link,title:scanTitle(SC,SC.info),sub:'Coffee profile',file:'bean-profile',blocks:[{h:'The coffee',kv}].concat(inf.summary?[{p:inf.summary}]:[]).concat([{h:'Profile',p:b.head},{h:'In the cup',p:b.notes.join(', ')},{h:'Where it comes from',kv:b.from},{h:'How to brew it',list:b.tips}])}}

let SHDOC=null;
// Where people land from a shared message.
const SITE_URL='https://brew-bench.web.app/';
const APPS=[['native','More','#8A6A55','M12 15V3 M7 8l5-5 5 5 M5 12v8h14v-8'],
  ['whatsapp','WhatsApp','#25D366','M5 19l1.2-3.6A7.5 7.5 0 1 1 9 18.2z M9.5 9.2c.2 2.3 2.8 5 5.3 5.3l1-1.3-1.8-.9-.8.8c-1-.4-1.9-1.3-2.3-2.3l.8-.8-.9-1.8z'],
  ['telegram','Telegram','#2AABEE','M20 5L3.5 11.4l5 1.8L18 7l-7.6 7.4.3 4.6 2.8-3 3.8 2.8z'],
  ['sms','Messages','#34C759','M4 5h16v11H9l-5 4z'],
  ['email','Email','#0A84FF','M3 6h18v12H3z M3 7l9 6 9-6']];
// Chat-friendly text: headings become *bold* (WhatsApp and Telegram both show it as bold).
// The link goes last and is never cut, so the other phone can always open it.
function shareText(doc){const link=doc.link||SITE_URL,t=docText(doc,true).replace(/\nMade with The Brew Bench\n$/,'').trim().replace(/^#+\s*(.+)$/gm,'*$1*');
  return(t.length>1400?t.slice(0,1400).replace(/\s+\S*$/,'')+'\u2026':t)+(t.includes(link)?'':'\n\nOpen it in The Brew Bench:\n'+link)}
// The PDF engine (360 KB) loads when a share sheet first opens, not on every start.
let PDFP=null;
const loadPDF=()=>window.jspdf&&window.jspdf.jsPDF?Promise.resolve():(PDFP=PDFP||loadScript(typeof JSPDF_SRC==='string'?JSPDF_SRC:'vendor/jspdf.umd.min.js').catch(e=>{PDFP=null;throw e}));
function openShare(doc){if(fromTap(()=>openShareNow(doc)))return;openShareNow(doc)}
function openShareNow(doc){SHDOC=doc;
  // The Brew page's card drawn ahead for this very brew: the preview is there at once.
  if(doc.card===brewCard&&PRE_CARD&&!doc._cards){try{if(PRE_CARD.key===dialKey(doc))doc._cards=PRE_CARD.cards}catch(e){}}
  // The image follows the app's light or dark look by default (it can still be switched here, for this share).
  CARD_STYLE.mode=curTheme()==='dark'?'dark':'light';loadPDF().catch(()=>{});const pdfOK=true;
  // The card is the centrepiece: a large preview on a plain stage, its look (dark or light, and colours) under it,
  // then Share image and Save; the apps as round buttons; other formats as a short list.
  $('sh-in').innerHTML='<div class="sheet sh3"><div class="grab"></div><button class="vd-close" id="sh-x" aria-label="Close">'+XI+'</button><span class="sh-eb">'+esc(doc.title)+'</span><h2 id="sh-title">Share</h2>'+
   (doc.card?'<div class="s3-stage"><div class="s3-pc"><button type="button" class="shcard-pv" data-sh="img" aria-label="Share the '+esc((doc.cardTitle||'Brew card').toLowerCase())+' image"><span class="shcard-ph">Drawing your '+esc((doc.cardTitle||'Brew card').toLowerCase())+'…</span></button></div></div>'+
     '<div class="s3-look"><div class="seg scrollrow ntab sh-mode" role="group" aria-label="Card style">'+[['dark','Dark',ICO.moon],['light','Light',ICO.sun]].map(([k,n,ic])=>'<button type="button" data-shmode="'+k+'" aria-pressed="'+(CARD_STYLE.mode===k)+'" aria-label="'+n+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ic+'"/></svg><span>'+n+'</span></button>').join('')+'</div>'+
     '<div class="shcols" role="group" aria-label="Card colours">'+shSwatches(doc)+'</div></div>'+
     '<div class="sh-acts"><button type="button" class="btn sh-go" data-sh="img">'+lIc('share')+'<span>Share image</span></button><button type="button" class="ib sh-save" data-sh="imgsave" aria-label="Save the image" title="Save the image">'+lIc('dl')+'</button></div>':'')+
   '<h3 class="s3-lbl">Send to</h3><div class="s3-send">'+APPS.map(([k,n,c,d])=>'<button type="button" data-sh="'+k+'"><span class="s3-app" style="--ac:'+c+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg></span><span>'+n+'</span></button>').join('')+'</div>'+
   '<h3 class="s3-lbl">Save as</h3><div class="s3-fmt">'+
   '<button type="button" data-sh="pdf"><span class="s3-fi">'+ico('file','#B5533C')+'<span class="sh-pdfpv" aria-hidden="true"></span></span><span>PDF</span></button>'+
   '<button type="button" data-sh="copy"><span class="s3-fi">'+ico('copy','#C9964A')+'</span><span>Copy text</span></button>'+
   '<button type="button" data-sh="md"><span class="s3-fi">'+ico('text','#8A5A3B')+'</span><span>Text file</span></button></div></div>';
  const d=$('sharesheet');showDlg(d);$('sh-x').onclick=()=>d.close();
  // Nothing is drawn while the sheet slides up (0.44 s), so it moves smoothly; the card's preview comes right after,
  // then (when the phone is idle) the PDF's thumbnail and the other look.
  const ready=doc.card&&doc._cards&&doc._cards.size;setTimeout(()=>{if(SHDOC!==doc||!d.open)return;if(doc.card)drawShCard(true);else shIdle(()=>shPdfThumb(doc))},ready?60:460)}
const shIdle=f=>(window.requestIdleCallback?requestIdleCallback(f,{timeout:1500}):setTimeout(f,300));
// The PDF's first page, small, on its row: in the app's look (as the PDF is), so it's clear it can differ from the image.
// Drawn in the background after the image's preview; the PDF itself then reuses the same card.
// A PDF's card is drawn at the page's own sharpness (1080 wide, about 180 dpi on A4), not the share image's 1.5×.
const pdfStyle=()=>({mode:curTheme()==='dark'?'dark':'light',col:'classic',pdf:true});
// The card painter (a worker with the app's fonts) starts quietly a little after the app opens, so the first share
// doesn't wait for it.
addEventListener('load',()=>setTimeout(()=>shIdle(()=>{try{bcWorker()}catch(e){}}),6000));
async function shPdfThumb(doc){const el=$('sharesheet').querySelector('.sh-pdfpv');if(!el||SHDOC!==doc)return;
  try{const st=pdfStyle();let bl;
    if(doc.pdfCard){if(!doc._pdfBl){const keep=Object.assign({},CARD_STYLE);Object.assign(CARD_STYLE,st);let pr;try{pr=doc.pdfCard()}finally{Object.assign(CARD_STYLE,keep);if(!('pdf' in keep))delete CARD_STYLE.pdf}doc._pdfBl=Promise.resolve(pr)}bl=await doc._pdfBl}
    else if(doc.card)bl=await shCardFor(doc,st);else{doc._pdfBl=doc._pdfBl||docCardImg(doc);bl=await doc._pdfBl}
    if(!bl||SHDOC!==doc||!el.isConnected)return;
    // The PDF itself is made now too, in the background worker, so tapping PDF hands it over at once.
    if(!doc._pdfOut||doc._pdfOut.bl!==bl)doc._pdfOut={bl,p:loadPDF().then(()=>cardPDF(bl,doc.title))};
    const bm=await createImageBitmap(bl),W=96,H=136,c=document.createElement('canvas');c.width=W;c.height=H;
    // As the PDF lays it out: a card up to one and a half pages tall fits on one page, framed in its own colour; a longer
    // one starts at the top of the first page.
    const x=c.getContext('2d',{willReadFrequently:true}),iw=bm.width,ih=bm.height,pageH=iw*841.89/595.28;
    if(ih<=pageH*1.5){x.drawImage(bm,3,Math.round(ih/2),1,1,0,0,1,1);const d=x.getImageData(0,0,1,1).data;x.fillStyle='rgb('+d[0]+','+d[1]+','+d[2]+')';x.fillRect(0,0,W,H);
      const k=Math.min(W/iw,H/ih);x.drawImage(bm,(W-iw*k)/2,(H-ih*k)/2,iw*k,ih*k)}
    else{const k=W/iw;x.drawImage(bm,0,0,iw,Math.min(ih,H/k),0,0,W,Math.min(ih*k,H))}
    el.innerHTML='<img alt="" src="'+c.toDataURL('image/jpeg',.85)+'">';el.classList.add('on')}catch(e){}}
let SHCARD=null,SHN=0;
// The preview, redrawn whenever the style changes; an older drawing that finishes late is dropped.
// Each look is drawn once per share: switching back to one you've seen is instant, and once a card is up the other
// mode (dark or light) is drawn while the sheet sits idle, so the first switch is quick too.
const shKey=st=>st.mode+'|'+st.col+(st.pdf?'|pdf':'');
function shCardFor(doc,st){const c=doc._cards||(doc._cards=new Map()),k=shKey(st);if(c.has(k))return c.get(k);
  const keep=Object.assign({},CARD_STYLE);Object.assign(CARD_STYLE,st);let pr;try{pr=doc.card()}finally{Object.assign(CARD_STYLE,keep);if(!('pdf' in keep))delete CARD_STYLE.pdf}
  pr=Promise.resolve(pr).then(bl=>{if(!bl)c.delete(k);return bl},e=>{c.delete(k);throw e});c.set(k,pr);return pr}
function drawShCard(first){const d=$('sharesheet'),doc=SHDOC,n=++SHN;SHCARD=null;const pv=d.querySelector('.shcard-pv');if(pv)pv.classList.add('busy');
  const st={mode:CARD_STYLE.mode,col:CARD_STYLE.col};
  // Let the tapped button show as picked before the card is drawn.
  requestAnimationFrame(()=>setTimeout(()=>{if(n!==SHN)return;
  shCardFor(doc,st).then(bl=>{if(SHDOC!==doc||n!==SHN||!bl)return;SHCARD=bl;const pv=d.querySelector('.shcard-pv');if(!pv)return;pv.classList.remove('busy');
    // The image is decoded off the page before it's shown, so swapping it in doesn't stall a frame.
    const u=URL.createObjectURL(bl),im=new Image();im.alt='Your brew card';im.src=u;
    const show=()=>{if(SHDOC!==doc||n!==SHN)return;pv.replaceChildren(im);setTimeout(()=>URL.revokeObjectURL(u),1000)};(im.decode?im.decode():Promise.resolve()).then(show,show);
    // Then, while the sheet sits idle: the PDF's thumbnail (first time only), and the other look drawn ahead (except
    // for a card that takes long to draw, a big gallery).
    const other={mode:st.mode==='dark'?'light':'dark',col:st.col};
    shIdle(async()=>{if(SHDOC!==doc||!d.open)return;if(first)await shPdfThumb(doc);if(!doc.heavy&&SHDOC===doc&&d.open)shIdle(()=>{if(SHDOC===doc&&d.open)shCardFor(doc,other).catch(()=>{})})})}).catch(()=>{const ph=d.querySelector('.shcard-ph');if(ph)ph.textContent='Couldn’t draw the card'})},0))}
// One swatch per colour, painted in what the card would use: its background and its accent.
function shSwatches(doc){const T=(doc.cardTheme&&doc.cardTheme())||OT.house,keep=Object.assign({},BC);
  const h=cardCols().map(([k,n])=>{const t=cardStyle(T,{mode:CARD_STYLE.mode,col:k}),lab=k==='origin'?(T.key?T.name:'House'):n;
    return '<button type="button" class="shsw" data-shcol="'+k+'" aria-pressed="'+(CARD_STYLE.col===k)+'" aria-label="'+esc(lab)+' colours"><i style="background:'+t.bg[0]+'"><u style="background:'+t.acc+'"></u></i><span>'+esc(lab)+'</span></button>'}).join('');
  Object.assign(BC,keep);return h}
// Open a messaging app with the text filled in. In the Android app, Capacitor hands these links to the system.
function openLink(url){if(NATIVE||/^(mailto|sms):/.test(url))location.href=url;else window.open(url,'_blank','noopener')}
const fname=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||'brew-bench';
// Inside the Android app, downloads don't work, so files are written to the app's cache
// and handed to Android's share sheet (save to Files or Drive, or send to another app).
const NATIVE=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
const plugin=n=>NATIVE&&Capacitor.Plugins?Capacitor.Plugins[n]:null;
const toB64=blob=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).split(',')[1]);r.onerror=no;r.readAsDataURL(blob)});
async function nativeShare(title,name,data,text){const fs=plugin('Filesystem'),sh=plugin('Share');if(!sh)return false;
  if(name&&fs){const blob=data instanceof Blob?data:new Blob([data],{type:'text/plain'});
    const {uri}=await fs.writeFile({path:name,data:await toB64(blob),directory:'CACHE'});await sh.share({title,files:[uri]})}
  else await sh.share({title,text});return true}
async function saveFile(name,data){if(NATIVE){try{if(await nativeShare(name,name,data))return true}catch(e){if(!/cancel/i.test(e&&e.message||''))toast('Could not save the file');return false}}
  if(DL){try{await DL.save({filename:name,data});toast('Saved');return true}catch(e){if(e&&e.code==='declined')return false;}}
  // Phone browsers hand downloads to a download manager that can't always read a blob link (Chrome on Android
  // reports "Download failed"), so phones get a self-contained data link; elsewhere the blob link lives a minute.
  try{const blob=data instanceof Blob?data:new Blob([data]),phone=matchMedia('(pointer:coarse)').matches&&blob.size<20e6;
    const u=phone?await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(blob)}):URL.createObjectURL(blob);
    const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();if(!phone)setTimeout(()=>URL.revokeObjectURL(u),60000);toast('Download started');return true}catch(e){toast('Saving files isn\u2019t available here');return false}}
$('sharesheet').addEventListener('click',async e=>{const d=$('sharesheet');if(e.target===d){d.close();return}
  const sm=e.target.closest('[data-shmode],[data-shcol]');if(sm&&SHDOC){if(sm.dataset.shmode)CARD_STYLE.mode=sm.dataset.shmode;else CARD_STYLE.col=sm.dataset.shcol;saveCardStyle();
    d.querySelectorAll('[data-shmode]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.shmode===CARD_STYLE.mode));const sc=d.querySelector('.shcols');if(sc)sc.innerHTML=shSwatches(SHDOC);drawShCard();return}
  const b=e.target.closest('[data-sh]');if(!b||!SHDOC)return;const k=b.dataset.sh,doc=SHDOC,txt=docText(doc),base=fname(doc.file||doc.title);
  if(k==='img'||k==='imgsave'){const bl=SHCARD||await doc.card();if(!bl){toast('Couldn’t draw the card');return}d.close();await shareCard(bl,fname(doc.cardName||base),doc.title,k==='imgsave');return}
  if(k==='pdf'){try{await loadPDF()}catch(e){toast('Couldn’t load the PDF maker. Check your connection and try again');return}const blob=await docPDF(doc);if(!blob){toast('Couldn’t make the PDF. Try again');return}d.close();await saveFile(base+'.pdf',blob)}
  if(k==='md'){d.close();await saveFile(base+'.txt',txt)}
  if(k==='copy'){let ok=false;try{await navigator.clipboard.writeText(txt);ok=true}catch(err){try{const ta=document.createElement('textarea');ta.value=txt;document.body.appendChild(ta);ta.select();ok=document.execCommand('copy');ta.remove()}catch(e2){}}d.close();toast(ok?'Copied to clipboard':'Copying isn\u2019t allowed here; try Save as a text file')}
  if(k==='whatsapp'||k==='telegram'||k==='sms'||k==='email'){const t=shareText(doc),e=encodeURIComponent;d.close();
    openLink({whatsapp:'https://wa.me/?text='+e(t),telegram:'https://t.me/share/url?url='+e(doc.link||SITE_URL)+'&text='+e(t.replace(doc.link||SITE_URL,'').replace(/\n*Open it in The Brew Bench:\s*$/,'').trim()),sms:'sms:?&body='+e(t),email:'mailto:?subject='+e(doc.title)+'&body='+e(t)}[k]);return}
  if(k==='native'&&!navigator.share&&!NATIVE){let ok=false;try{await navigator.clipboard.writeText(shareText(doc));ok=true}catch(e){}d.close();toast(ok?'This browser has no share menu, so the text was copied':'Sharing isn\u2019t available here; use Copy as text');return}
  if(k==='native'&&NATIVE){d.close();await loadPDF().catch(()=>{});try{const blob=await docPDF(doc);await nativeShare(doc.title,blob?base+'.pdf':null,blob,txt)}catch(err){if(!/cancel/i.test(err&&err.message||''))toast('Could not share')}return}
  if(k==='native'){await loadPDF().catch(()=>{});try{const blob=await docPDF(doc);const f=blob&&typeof File!=='undefined'?new File([blob],base+'.pdf',{type:'application/pdf'}):null;
      if(f&&navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({title:doc.title,files:[f]});else await navigator.share({title:doc.title,text:txt});d.close()}
    catch(err){if(!err||err.name!=='AbortError')toast('Sharing isn\u2019t allowed here; use Save as PDF instead')}}
});

/* ================= WORLD CHAMPIONSHIPS ================= */
let CHF=[],CHB=[];
// A champion shows when its competition and its brewer are among the picks (none picked: any).
const chMatch=ch=>inSel(CHF,ch.c)&&(!CHB.length||CHB.some(b=>b==='mine'?MYB.includes(chBrewer(ch)):chDev(ch)===b));
// Upcoming finals and new champions come from events.json on the website, so a yearly update reaches the app without a new release.
const EVURL='https://brew-bench.web.app/events.json';
let EVENTS=[];
function useEvents(src){const ok=e=>e&&COMPS[e.c]&&Number.isFinite(Date.parse(e.start))&&Number.isFinite(Date.parse(e.end))&&typeof e.city==='string';
  EVENTS=(Array.isArray(src&&src.events)?src.events:[]).filter(ok).map(e=>({c:e.c,y:num(e.y,new Date(e.start).getFullYear()),start:Date.parse(e.start),end:Date.parse(e.end),
    // The days at the venue, as written (a final ending at 8 pm in Panama is already the next day in Muscat).
    sd:String(e.start).slice(0,10),ed:String(e.end).slice(0,10),city:str(e.city,80),venue:str(e.venue,80),note:str(e.note,160)})).sort((a,b)=>a.start-b.start);
  for(const x of Array.isArray(src&&src.champs)?src.champs:[]){if(!x||!COMPS[x.c]||!Number.isFinite(+x.y)||typeof x.who!=='string'||CHAMPS.some(c=>c.c===x.c&&c.y===+x.y))continue;
    CHAMPS.push({c:x.c,y:+x.y,city:str(x.city,80),who:str(x.who,60),from:str(x.from,40),dev:str(x.dev,40)||(x.c==='wac'?'AeroPress':x.c==='wbc'?'Espresso machine':''),coffee:str(x.coffee,160),note:str(x.note,160)})}}
// Use the newer of the saved list and the one built into the app; fall back to the built-in one if the saved list is damaged.
{const c=load('bb-events',null);useEvents(c&&String(c.updated||'')>=EVENTS_DEFAULT.updated?c:EVENTS_DEFAULT);if(!EVENTS.length)useEvents(EVENTS_DEFAULT)}
let EVFETCH=false;
function fetchEvents(){if(EVFETCH||!navigator.onLine)return;EVFETCH=true;
  fetch(EVURL,{cache:'no-cache'}).then(r=>r.ok?r.json():null).then(j=>{if(j&&Array.isArray(j.events)){save('bb-events',j);useEvents(j);if(BUILT.champs)renderChamps()}}).catch(()=>{})}
const upcoming=()=>EVENTS.filter(e=>e.end>Date.now());
// The countdown to the next final, ticking every second while the page is open.
let CDT=null;
function renderCountdown(){const ev=upcoming().filter(e=>inSel(CHF,e.c)),box=$('ch-next');if(!ev.length){box.innerHTML='';return}
  const [n,...rest]=ev,C=COMPS[n.c],live=Date.now()>=n.start,nx=live?rest[0]:null,rest2=nx?rest.slice(1):rest,day=d=>new Date(d+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'long',year:'numeric'});
  // A final already under way says so, with the days it runs.
  const when=n.sd===n.ed?day(n.sd):day(n.sd)+' to '+day(n.ed);
  // The next final as a frosted card in its competition's colour: the trophy on a disc beside the name, where and
  // when as two rows with their icons, the clock as four frosted tiles, and its note as a line with a spark.
  const PIN='M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',CAL='M4 6.5h16v13H4z M4 10.5h16 M8 4v4 M16 4v4',SPK='M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z';
  const row=(d,t)=>'<span class="cd-r">'+(d===PIN?SXI.pin:d===CAL?SXI.calendar:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')+'<span>'+t+'</span></span>';
  box.innerHTML='<div class="cd cd2 cd3" style="--c:'+C.color+'"><span class="cd-wm" aria-hidden="true"><svg viewBox="0 0 200 200">'+[30,52,74,96,118,140,162].map((r,i)=>'<circle cx="200" cy="0" r="'+r+'" style="opacity:'+(0.55-i*.06).toFixed(2)+'"/>').join('')+'<circle cx="200" cy="0" r="14" class="f"/></svg></span><div class="cd-h"><span class="cd-ic" aria-hidden="true">'+SXI.trophy+'</span><span class="cd-t"><small>'+(live?'World final happening now':'Next world final')+'</small><h3>'+esc(C.name)+' <em>'+n.y+'</em></h3></span></div>'+
   '<div class="cd-rs">'+row(PIN,esc(n.city.split(',')[0]))+row(CAL,(()=>{const a=new Date(n.sd+'T12:00'),b=new Date(n.ed+'T12:00'),f=(d,o)=>d.toLocaleDateString(undefined,o);return n.sd===n.ed?f(a,{day:'numeric',month:'short',year:'numeric'}):f(a,{day:'numeric',month:'short'})+' – '+f(b,{day:'numeric',month:'short',year:'numeric'})})())+'</div>'+(n.venue?'<p class="cd-ven">'+esc(n.venue)+'</p>':'')+
   '<div class="cdclock" id="cd-clock" aria-live="off"></div>'+(n.note?'<p class="cd-note"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+SPK+'"/></svg><span>'+esc(n.note)+'</span></p>':'')+
   // While a final is under way, the clock counts down to the one after it.
   (live&&nx?'<div class="cd-nx"><span class="cd-nxk">Next final · '+esc(COMPS[nx.c].short)+' '+nx.y+' · '+esc(nx.city.split(',')[0])+'</span><div class="cdclock cdc2" id="cd-clock2" aria-live="off"></div></div>':'')+'</div>'+
   // The finals after it as frosted rows: the trophy on a disc in the competition's colour, the name and year with the
   // city and date under it, and how far off it is on the right.
   (rest2.length?'<div class="cdnext cdn2">'+rest2.map(e=>'<div class="cdn-r" style="--c:'+COMPS[e.c].color+'"><span class="cd-ic" aria-hidden="true">'+SXI.trophy+'</span><span class="cdn-t"><b>'+esc(COMPS[e.c].short)+' '+e.y+'</b><small>'+esc(e.city)+' · '+new Date(e.sd+'T12:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})+'</small></span><span class="cdn-d">in '+Math.max(0,Math.ceil((e.start-Date.now())/864e5))+' days</span></div>').join('')+'</div>':'');
  // With Seasons on, the season's scene sits in the card in place of the ripples.
  {const cd=box.querySelector('.cd3');if(cd&&typeof seasonFX==='function'){try{seasonFX(cd,false)}catch(e){}}}
  // The clock is drawn at once, even while the page is still opening; it stops ticking once you leave the page.
  let first=true;const tick=()=>{const el=$('cd-clock');if(!el||(!first&&!document.getElementById('champs').classList.contains('on'))){if(el)el.classList.remove('tick');clearInterval(CDT);CDT=null;return}
    // The seconds pulse only while the clock ticks (the page open), not on a hidden page.
    if(first||!el.classList.contains('tick'))el.classList.add('tick');first=false;
    const now=Date.now();if(now>=n.end){clearInterval(CDT);CDT=null;renderCountdown();return}
    const clock=t=>{let s=Math.max(0,Math.floor((t-now)/1e3));const d=Math.floor(s/86400);s%=86400;const h=Math.floor(s/3600);s%=3600;const m=Math.floor(s/60);s%=60;
      return [[d,'days'],[h,'hours'],[m,'min'],[s,'sec']].map(([v,l])=>'<div><b>'+String(v).padStart(l==='days'?1:2,'0')+'</b><small>'+l+'</small></div>').join('')};
    if(now>=n.start){if(!el.querySelector('.cdlive'))el.innerHTML='<div class="cdlive"><i></i>Happening now in '+esc(n.city.split(',')[0])+'</div>';const c2=$('cd-clock2');if(c2&&nx){c2.innerHTML=clock(nx.start);c2.classList.add('tick')}return}
    el.innerHTML=clock(n.start)};
  tick();clearInterval(CDT);CDT=setInterval(tick,1000)}
// Which brewer each champion used; espresso for the Barista Championship.
const chDev=ch=>ch.dev&&ch.dev!=='Not published'?ch.dev:null;
const chBrewer=ch=>ch.rec?(ch.ri!=null?RECIPES[ch.ri].b:ch.rec.b):null;
function renderChamps(){fetchEvents();CHF=CHF.filter(k=>COMPS[k]);

  const pool=CHAMPS.filter(x=>inSel(CHF,x.c)),devs=[...new Set(pool.map(chDev).filter(Boolean))].sort((a,b)=>pool.filter(x=>chDev(x)===b).length-pool.filter(x=>chDev(x)===a).length);
  CHB=CHB.filter(b=>b==='mine'||devs.includes(b));vwSet('chf',CHF);vwSet('chb',CHB);
  {const nm=selName([...CHF.map(k=>COMPS[k].short),...CHB.map(b=>b==='mine'?'My brewers':b)],x=>x,'All champions');
   ltSync('chlt',{on:CHF.length+CHB.length>0,filter:nm,k:nm});
   $('chlt-f').onclick=()=>openChoices({title:'Filter champions',one:'champion',get:k=>k==='comp'?CHF:CHB,set:(k,v)=>{if(k==='comp')CHF=v;else CHB=v},render:renderChamps,count:()=>CHAMPS.filter(chMatch).length,
     secs:()=>{const pl=CHAMPS,dv=[...new Set(pl.map(chDev).filter(Boolean))].sort((a,b)=>pl.filter(x=>chDev(x)===b).length-pl.filter(x=>chDev(x)===a).length);
       return [{h:'Competition',key:'comp',multi:true,opts:[['all','All competitions']].concat(Object.entries(COMPS).map(([k,c])=>[k,c.name]))},{h:'Brewer',key:'dev',multi:true,chips:1,opts:[['all','Any brewer']].concat(MYB.length?[['mine','With my brewers']]:[],dv.map(d=>[d,d]))}]}})}
  renderCountdown();
  $('ch-about').classList.add('chswipe');$('ch-about').innerHTML=Object.entries(COMPS).filter(([k])=>inSel(CHF,k)).map(([k,c])=>'<div class="chcomp2" style="--cc:'+c.color+'"><span class="cc-d" aria-hidden="true">'+SXI.trophy+'</span><span class="cc-t"><b>'+esc(c.name)+'</b><small>Since '+c.since+' · '+CHAMPS.filter(x=>x.c===k).length+' champions</small><span class="cc-p">'+esc(c.about)+'</span></span></div>').join('');
  const on=chMatch;
  const years=[...new Set(CHAMPS.map(x=>x.y).concat(CH_GAPS.map(g=>g[0])))].sort((a,b)=>b-a);
  // Each winner as one short row (the competition's colour, flag, name, where from); tap it to open the coffee, the story
  // and the recipe. Most years fit on a screen this way instead of three tall cards.
  const CW_I={pin:'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',bean:'M12 3.5c4.2 0 7 3.6 7 8.5s-2.8 8.5-7 8.5-7-3.6-7-8.5 2.8-8.5 7-8.5z M12 3.5c-2 2.6-2 5.4 0 8.5s2 5.9 0 8.5',
    brew:'M4 6h16l-6 7v5h-4v-5z M7 20h10',spark:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z'};
  const cwFact=(d,l,v)=>'<div class="cw-f'+(d===CW_I.bean?' cw-fw':'')+'"><i aria-hidden="true">'+(d===CW_I.pin?SXI.pin:d===CW_I.bean?SXI.bean:SXI.funnel)+'</i><span><small>'+l+'</small><b>'+v+'</b></span></div>';
  const cwRow=(d,t,c)=>'<span class="cw-r '+c+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg><span>'+t+'</span></span>';
  const card=ch=>{const C=COMPS[ch.c],i=CHAMPS.indexOf(ch);return '<div class="chwin cw2" style="--cc:'+C.color+'"><button type="button" class="cw-h" aria-expanded="false" aria-controls="cwb'+i+'">'+
    '<span class="flag" aria-hidden="true">'+(FLAGS[ch.from]||'')+'</span><span class="cw-t"><b>'+esc(ch.who)+'</b><small class="cw-m"><span class="cw-cc">'+esc(C.short)+'</span><span class="cw-cn">'+esc(ch.from)+'</span></small></span>'+
    '<i class="cw-x" aria-hidden="true"></i></button>'+
    // Opened: the brewer and where it was won as two tiles, the coffee as a wide tile under them, the note with a spark, then the recipe.
    '<div class="cw-b" id="cwb'+i+'"><div class="cw-facts">'+(chDev(ch)&&ch.c==='wbrc'?cwFact(CW_I.brew,'Brewed on',esc(chDev(ch))):'')+cwFact(CW_I.pin,'Won in',esc(ch.city))+(ch.coffee?cwFact(CW_I.bean,'Coffee',esc(ch.coffee)):'')+'</div>'+
    // A note about the win as a honey strip: a small star by the label, the fact in bold.
    (ch.note?'<div class="cw-hl cw-hl2"><small><i aria-hidden="true">'+SXI.star+'</i>Worth knowing</small><b>'+esc(ch.note)+'</b></div>':'')+
    // The recipe as the app's dock: an espresso capsule holding a cream pill, the cup on a caramel disc, an arrow disc.
    (ch.rec?'<div class="cw-dock"><button type="button" class="cw-go" data-champ="'+i+'"><i aria-hidden="true">'+SXI.cup+'</i><span class="cw-gt"><b>Winner’s recipe</b><small>Brew it like '+esc(ch.who.split(' ')[0])+'</small></span><span class="cw-ga" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12h14 M13 6l6 6-6 6"/></svg></span></button></div>':'')+'</div></div>'};
  const html=years.map(y=>{const w=CHAMPS.filter(x=>x.y===y&&on(x)),gp=!CHB.length?CH_GAPS.filter(g=>g[0]===y&&inSel(CHF,g[1])):[];
    if(!w.length&&!gp.length)return'';
    return '<li><span class="when">'+y+(w.length>1?'<small class="ch-yn">'+w.length+' champions</small>':'')+'</span>'+(w.length?'<div class="chrow chsw'+(w.length<2?' one':'')+'">'+w.map(card).join('')+'</div>':'')+gp.map(g=>'<p class="hint">'+esc(g[2])+'</p>').join('')+'</li>'}).join('');
  $('ch-tl').innerHTML=(html||'').replace('<div class="chwin cw2"','<div class="chwin cw2 open"').replace('aria-expanded="false"','aria-expanded="true"')||'<li><p class="hint">No champion brewed with this yet.'+(CHB.includes('mine')?' Add more brewers to your gear.':'')+'</p></li>'}
  tlReveal($('ch-tl'));
$('ch-tl').onclick=e=>{const b=e.target.closest('[data-champ]');if(b){openChamp(CHAMPS[+b.dataset.champ]);return}
  const h=e.target.closest('.cw-h');if(h){const w=h.parentElement,o=!w.classList.contains('open');w.classList.toggle('open',o);h.setAttribute('aria-expanded',o);
    $('ch-tl').querySelectorAll('.chwin.cur').forEach(x=>x!==w&&x.classList.remove('cur'));w.classList.toggle('cur',o);
    // In a year's swipe row, bring the card you opened fully into view.
    const r=w.parentElement;if(o&&r.scrollWidth>r.clientWidth)r.scrollTo({left:w.offsetLeft-r.offsetLeft-parseFloat(getComputedStyle(r).paddingLeft),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}};
// Brewers that can stand in for each other, closest first. AeroPress recipes adapt best to other paper-filtered immersion brewers.
const SUBS={'Cone dripper':['Cone dripper','Flat-bottom dripper','Valve and hybrid','Machine','Immersion and pressure'],'Flat-bottom dripper':['Flat-bottom dripper','Cone dripper','Valve and hybrid','Machine','Immersion and pressure'],
  'Valve and hybrid':['Valve and hybrid','Cone dripper','Flat-bottom dripper','Immersion and pressure']};
const AERO_SUBS=['clever','swi','sw','swneo','frenchpress','siphon'];
function adaptBrewer(b){if(!MYB.length||MYB.includes(b))return b;
  if(b==='espresso')return['moka','aeropress','phin'].find(k=>MYB.includes(k))||null;const B=BREWERS[b],own=MYB.filter(x=>BREWERS[x].type!=='Espresso and stovetop'&&BREWERS[x].type!=='Boiled'&&BREWERS[x].type!=='Cold');
  if(!own.length)return null;
  if(b==='aeropress'){const x=AERO_SUBS.find(k=>own.includes(k));if(x)return x}
  const order=SUBS[B.type]||['Immersion and pressure','Valve and hybrid','Cone dripper','Flat-bottom dripper','Machine'];
  for(const ty of order){const x=own.find(k=>BREWERS[k].type===ty&&BREWERS[k].model!==false)||own.find(k=>BREWERS[k].type===ty);if(x)return x}return own[0]}
function adaptNote(from,to,shift){if(from===to)return'';
  if(from==='espresso')return to==='moka'?'No espresso machine: a moka pot makes the closest strong, rich coffee. Use a fine grind, don’t tamp, and take it off the heat as soon as it starts to sputter.'
    :to==='aeropress'?'No espresso machine: brew a short, strong AeroPress with a fine grind and about three times the dose in water. It won’t have crema, but it is close in strength.'
    :'No espresso machine: brew a small, strong phin with a fine grind. It is close in strength, not in texture.';const F=BREWERS[from],T=BREWERS[to],way=shift>40?'a little coarser':shift<-40?'a little finer':'about the same';
  if(from==='aeropress'){if(['clever','sw','swi','swneo'].includes(to))return'Steep with the valve closed for the same time, then open it instead of pressing, and add the same bypass water afterwards.';
    if(to==='frenchpress')return'Steep for the same time, plunge gently and pour through a paper filter if you can, then add the same bypass water.';
    if(to==='siphon')return'Steep in the top chamber for the same time, then let it draw down, and add the same bypass water.';
    return'Brew the same dose and water as a slow pour-over, then add the bypass water. Expect a lighter body than the pressed original.'}
  if(F.type===T.type)return'Same style of brewer: follow the steps as written. The grind below is '+way+', to suit your brewer.';
  if(T.type==='Valve and hybrid')return F.type==='Immersion and pressure'?'Steep with the valve closed, then open it to drain.':'Keep the valve open the whole time to brew it as a pour-over.';
  if(F.type==='Valve and hybrid')return'No valve: where the recipe closes the valve, pour slowly and keep the water level high instead of steeping.';
  if(F.type==='Cone dripper'&&T.type==='Flat-bottom dripper')return'Keep the same pours, aimed at the centre of the flat bed. The grind below is '+way+', to suit your brewer.';
  if(F.type==='Flat-bottom dripper'&&T.type==='Cone dripper')return'Keep the same pours, gently, so the cone drains evenly. The grind below is '+way+', to suit your brewer.';
  return'This brewer works quite differently, so treat the settings as a starting point and adjust by taste.'}
// Generic brewer names read in lower case mid-sentence ("your moka pot"); named products keep their capitals.
const brewName=s=>{s=s.replace(/, (hybrid|full immersion)$/,'');return /^(Espresso machine|French press|Moka pot|Batch brewer|Cold brew|Siphon|Vietnamese phin|Dallah|Cezve)/.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s};
const art=s=>/^(UFO|U[a-z]|Eu)/.test(s)?'a':/^[AEIOU]/i.test(s)?'an':'a';
// Grind descriptions start mid-sentence: "The champion's grind: about 700 microns".
const lcGrind=s=>/^(About|Not|Medium|Coarse|Fine|Ground|Slightly|Sifted)\b/.test(s)?s.charAt(0).toLowerCase()+s.slice(1):s;
function chGrinder(r){const L=(r.grind&&r.grind.label)||'';let name=r.grind&&r.grind.g&&GRINDERS[r.grind.g]?GRINDERS[r.grind.g].name:null,set=L;
  const m1=L.match(/\s*\(([^)]+?) grinder\)/);if(m1){name=name||m1[1];set=L.replace(m1[0],'').trim()}
  const gi=(r.gear||[]).find(x=>/ grinder$/.test(x));if(!name&&gi)name=gi.replace(/ grinder$/,'');
  const m2=set.match(/^((?:1Zpresso|Comandante|Macap|Mahlkönig|Mazzer|Ditting|Kinu|Timemore|EK43)[^,(]*?)(?= at | with |\s*\(|$)/);if(m2){name=name||m2[1];set=set.slice(m2[1].length).trim()}
  set=set.replace(/^at /,'').replace(/^\((setting )?not published\)$/i,'Not published').replace(/^Not published here$/,'Not published');if(!set)set='Not published';
  return{name,set:set.charAt(0).toUpperCase()+set.slice(1)}}
function champDoc(ch){const C=COMPS[ch.c],r=ch.rec,R=ch.ri!=null?RECIPES[ch.ri]:null,St=!R&&ch.si!=null?RECIPES[ch.si]:null;
  const dose=R?R.dose:r.dose,water=R?R.water:r.water,temp=r.temp===null?null:R?R.temp:r.temp,temp2=r.temp===null?null:R?R.temp2:r.temp2,steps=R?R.steps:r.steps,why=R?R.why||r.why:r.why;
  const kv=[['Brewer',chDev(ch)||BREWERS[R?R.b:r.b].name]];if(dose)kv.push(['Dose : water',dose+'g'+(water?' : '+water+'g':'')]);kv.push(['Water temperature',temp?temp+'°C'+(temp2?', then '+temp2+'°C':''):'Not published']);
  if(r.grind&&r.grind.label&&!/not published/i.test(r.grind.label))kv.push(['Grind',r.grind.label]);
  return{link:SITE_URL+'#c='+chKey(ch),title:ch.who+': '+C.name+' '+ch.y,sub:[ch.from,ch.city].filter(Boolean).join(' | '),file:'champion-'+ch.who,blocks:[
    ch.coffee&&{h:'The coffee',p:ch.coffee},(r.gear||[]).length&&{h:'Gear they used',list:r.gear},{h:'The recipe',kv},why&&{p:why},r.partial&&{p:r.partial},
    steps?{h:'Steps',num:true,list:steps}:St?{h:'Starting recipe: '+St.name,num:true,list:St.steps}:{p:'The full step-by-step was not published.'}].filter(Boolean)}}
// One piece of a champion's gear as a row: an icon for what it is, the kind above, the name, and any detail under it.
const CHG_IC={Brewer:'M5 4h14l-5 8v6h-4v-6z M9 20h6',Grinder:'M7 4h10l-1 5H8z M8 9h8v6a4 4 0 0 1-8 0z M12 19v2',Grind:'M7 8h.01 M12 8h.01 M17 8h.01 M9.5 12.5h.01 M14.5 12.5h.01 M12 17h.01',
  Filter:'M5 5h14l-2.5 14h-9z M9.2 5l.9 14 M14.8 5l-.9 14',Water:'M12 3c3.5 4.5 6 7.7 6 10.5a6 6 0 0 1-12 0C6 10.7 8.5 7.5 12 3z',Kettle:'M6 10h11v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z M17 12h2.5l-2.5 4 M9 10V7a3 3 0 0 1 6 0v3',
  Milk:'M8 3h8v3l2 4v11H6V10l2-4z M6 13h12',Cups:'M5 8h12v5a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z M17 10h1.5a2 2 0 0 1 0 4H17',Tool:'M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.6-.6-.6-2.6z'};
function chGearKind(x,i){return /^Grind:/.test(x)?'Grind':/kettle|temperatures/i.test(x)?'Kettle':/milk/i.test(x)?'Milk':/cups/i.test(x)?'Cups':/filter/i.test(x)?'Filter':/water|ppm/i.test(x)?'Water':
  /grinder$|^1Zpresso|^Comandante|^Mazzer|^Ditting|^Mahlk|^EK43|^Kinu/.test(x)?'Grinder':/dripper|V60|AeroPress|Chemex|Kalita|Orea|Gina|SOLO|UFO|Arduino|Switch|Clever|Origami/i.test(x)||i===0?'Brewer':'Tool'}
function chGearRow(x,i){const k=chGearKind(x,i);let s=x.replace(/^Grind:\s*/,'').replace(/ grinder$/,'');let m=s.match(/^(.*?)\s*\(([^)]+)\)\s*$/),main=s,det='';
  if(m){main=m[1];det=m[2]}else{const c=s.indexOf(', ');if(c>0){main=s.slice(0,c);det=s.slice(c+2)}}det=det&&det.charAt(0).toUpperCase()+det.slice(1);
  if(k==='Water')main=main.replace(/^Water at /,'');if(k==='Grind')main=main.replace(/^.*? at /,'');main=main.charAt(0).toUpperCase()+main.slice(1);
  return '<div class="chg-li"><span class="chg-lic'+(k==='Grind'?' dots':'')+'" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+CHG_IC[k]+'"/></svg></span><span class="chg-lt"><small>'+k+'</small><b>'+esc(main)+'</b>'+(det?'<em>'+esc(det)+'</em>':'')+'</span></div>'}
let CHG_G=null,CHG_B=null;
// The brewers you own that can stand in for theirs, closest first.
function chBrewCands(b){if(!MYB.length)return[];const d=adaptBrewer(b);if(d==null)return[];
  const ok=b==='espresso'?MYB.filter(k=>['moka','aeropress','phin'].includes(k)):MYB.filter(x=>x===b||(BREWERS[x].type!=='Espresso and stovetop'&&BREWERS[x].type!=='Boiled'&&BREWERS[x].type!=='Cold'));
  return [d].concat(ok.filter(k=>k!==d))}
function openChamp(ch){const C=COMPS[ch.c],r=ch.rec,R=ch.ri!=null?RECIPES[ch.ri]:null,St=!R&&ch.si!=null?RECIPES[ch.si]:null,U=R||St,ui=R?ch.ri:ch.si,b=R?R.b:r.b,d=$('vd');
  const dose=R?R.dose:r.dose,water=R?R.water:r.water,temp=r.temp===null?null:R?R.temp:r.temp,temp2=r.temp===null?null:R?R.temp2:r.temp2,steps=R?R.steps:r.steps,why=R?R.why||r.why:r.why,off=R?R.off:St?St.off:(r.off||0);
  const g=r.grind&&r.grind.g&&GRINDERS[r.grind.g]?r.grind.g:null;
  // Your gear: the brewer you own that is closest to theirs, and your grinders set for it.
  // You pick which of your brewers; the ratio, the note and the dials follow it.
  const cands=chBrewCands(b);let nb,useB,sub,shift;
  const pickB=k=>{nb=k;useB=nb||b;sub=!!(nb&&nb!==b);shift=(brewSize(useB)??0)-(brewSize(b)??0)};
  pickB(cands.includes(CHG_B)?CHG_B:adaptBrewer(b));
  const setOn=h=>{if(g){const v=stepsFor(h,sizeOf(g,r.grind.c)+shift),H=GRINDERS[h];return v>=H.min-0.5&&v<=H.max+0.5?roundG(h,v):null}return canGrind(h,useB)?settingFor(h,useB,off):null};
  const gItem=(ic,t,sub,v,attrs)=>'<'+(attrs?'button type="button" '+attrs:'div')+' class="chg-i'+(attrs?' tap':'')+'"><span class="chg-tx"><span class="chg-pill"><span class="chg-d">'+ic+'</span><b>'+t+'</b>'+(attrs?'<svg class="chg-cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>':'')+'</span></span>'+(v?'<span class="chg-v">'+v+'</span>':'')+(sub?'<em class="chg-sub">'+sub+'</em>':'')+'</'+(attrs?'button':'div')+'>';
  const PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const gVal=h=>{const v=setOn(h);return v!=null?'<b>'+esc(dial(h,v))+'</b>'+(GRINDERS[h].unit==='clicks'?'<small>clicks</small>':''):'<small>Out of range</small>'};
  const rngBar=p=>'<span class="chg-rng" aria-hidden="true"><small>Fine</small><i><b style="left:'+Math.max(0,Math.min(100,p)).toFixed(1)+'%"></b></i><small>Coarse</small></span>';
  const gRng=h=>{const v=setOn(h),H=GRINDERS[h];return v==null?'':rngBar((v-H.min)/(H.max-H.min)*100)};
  const gCur=MYG.includes(CHG_G)?CHG_G:MYG.includes(S.grinder)?S.grinder:MYG[0];
  // One grinder at a time: the pill is a picker over your grinders, and the dial follows it.
  const pick=(id,ic,name,opts,cur,add,val,under)=>'<div class="chg-i tap chg-gsel"><span class="chg-tx"><label class="chg-pill"><span class="chg-d">'+ic+'</span><b>'+esc(name)+'</b><svg class="chg-cv" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>'+
    '<select id="'+id+'" aria-label="'+(id==='chg-bs'?'Your brewer':'Your grinder')+'">'+opts.map(([k,n])=>'<option value="'+k+'"'+(k===cur?' selected':'')+'>'+esc(n)+'</option>').join('')+'<option value="">'+add+'</option></select></label></span>'+(val?'<span class="chg-v">'+val+'</span>':'')+(under?'<span class="chg-sub">'+under+'</span>':'')+'</div>';

  const temps=temp?temp+'°C'+(temp2?' then '+temp2+'°C':''):'';
  const gear=(r.gear||[]).concat(r.grind&&r.grind.label&&!/not published/i.test(r.grind.label)&&!(r.gear||[]).some(x=>r.grind.label.startsWith(x))?['Grind: '+r.grind.label]:[]);
  const theirs=brewName(chDev(ch)||BREWERS[b].name);
  const gr=chGrinder(r),who=ch.who.split(' ')[0],poss=who+(/s$/.test(who)?'’':'’s'),nop=gr.set==='Not published',short=!nop&&gr.set.length<=14;
  const rat=x=>'<b>1:'+(Math.round(x*10)/10)+'</b><small>ratio</small>';
  const theirR=dose&&water?water/dose:null;
  const gm=gr.set.match(/^(?:About |At about )?(\d+(?:\.\d+)?)(?: to (\d+))? (clicks|microns)\b,?\s*(.*)$/i);
  const gBig=gm?'<b>'+gm[1]+(gm[2]?'–'+gm[2]:'')+'</b><small>'+(/micron/i.test(gm[3])?'µm':'clicks')+'</small>':short?'<b>'+esc(gr.set)+'</b>':'';
  const gSub=gm?(gm[4]?esc(gm[4].replace(/^\((.*)\)$/,'$1').replace(/^./,c=>c.toUpperCase())):''):short?'':nop?'Setting not published':esc(gr.set);
  // Where their setting sits: on their own grinder's range when we know it, else on a filter grind scale of 200 to 1400 µm.
  const um=gm&&/micron/i.test(gm[3])?(+gm[1]+(gm[2]?+gm[2]:+gm[1]))/2:null;
  const theirBar=g?rngBar((r.grind.c-GRINDERS[g].min)/(GRINDERS[g].max-GRINDERS[g].min)*100):um?rngBar((um-200)/12):'';
  const tag=(t,cls)=>'<span class="chg-tag'+(cls?' '+cls:'')+'">'+t+'</span>';
  const gearHTML=()=>{const note=sub?adaptNote(b,nb,shift):MYB.length&&nb===null?'None of your brewers suit this recipe.':'';
    const UB=BREWERS[useB],myR=theirR&&UB&&UB.ratio?clamp(Math.round(theirR/UB.ratio.step)*UB.ratio.step,UB.ratio.min,UB.ratio.max):theirR;
    const gCur=MYG.includes(CHG_G)?CHG_G:MYG.includes(S.grinder)?S.grinder:MYG[0];
    return '<div class="chg-blk"><div class="chg-bh"><span>'+esc(poss)+' gear</span></div>'+
    gItem(KIT_IC.b,esc(theirs.charAt(0).toUpperCase()+theirs.slice(1)),'',theirR?rat(theirR):'')+
    gItem(KIT_IC.g,gr.name?esc(gr.name):'Grind',nop?theirBar:(gSub||'')+theirBar,nop?'<small>Not published</small>':gBig)+'</div>'+
    '<span class="chg-down" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 4v15M4 15l4 4 4-4M16 20V5M12 9l4-4 4 4"/></svg></span>'+
    '<div class="chg-blk me"><div class="chg-bh"><span>Your gear</span><span class="chg-tags">'+(MYG.length?g?tag('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Matched','ok'):tag('Starting point'):'')+'</span></div>'+
    (!MYB.length?gItem(PLUS,'Add your brewer','','','data-ca="gear"'):!cands.length?gItem(PLUS,'Change your brewers','','','data-ca="gear"')
      :pick('chg-bs',KIT_IC.b,BREWERS[nb].name,cands.map(k=>[k,BREWERS[k].name]),nb,'Add or change brewers',myR?rat(myR):'',''))+
    (!MYG.length?gItem(PLUS,'Add your grinders','','','data-ca="ggear"')
      :pick('chg-gs',KIT_IC.g,GRINDERS[gCur].name,MYG.map(h=>[h,GRINDERS[h].name]),gCur,'Add or change grinders',gVal(gCur),gRng(gCur)))+'</div>'+
    '<div class="chg-tip"><span class="chg-ti" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg></span><span>'+(note?'<b>'+esc(note)+'</b>':'')+
    (MYG.length?'<span class="chg-fn">'+(g?'Your dials match '+esc(poss)+' grind'+(sub?', adjusted for your '+esc(BREWERS[nb].name):'')+'.':(nop?esc(poss)+' setting wasn’t published, so your dials':'Your dials')+' are starting points for '+esc(art(brewName(BREWERS[useB].name)))+' '+esc(brewName(BREWERS[useB].name))+'. Adjust by taste.')+'</span>':!MYB.length?'<span class="chg-fn">Add your brewer and grinders and the recipe adapts to them.</span>':'')+'</span></div>'};
  const R2=U&&BREWERS[useB].model;
  d.querySelector('#vd-in').innerHTML='<div class="vd-head" style="--c:'+C.color+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button>'+(R?favBtn(R):'')+'<span class="pill"><i style="background:'+C.color+'"></i>'+esc(C.name)+' '+ch.y+'</span>'+
   '<h2 id="vd-title">'+esc(ch.who)+'</h2></div><div class="vd-body chsheet rp-body">'+
   // The top: an espresso card with their flag on a round plate, where they are from and where they won, the coffee,
   // and the recipe's numbers as frosted tiles.
   '<div class="ch-hero" style="--c:'+C.color+'"><div class="ch-hh"><span class="ch-fl">'+(FLAGS[ch.from]||'')+'</span><span><b>'+esc(ch.from)+'</b><small>Won in '+esc(ch.city)+'</small></span></div>'+
   (ch.coffee?'<p class="ch-cof"><small>The coffee</small>'+esc(ch.coffee)+'</p>':'')+
   '<div class="ch-nums">'+(dose&&water?'<span><small>Ratio</small><b>'+dose+'g : '+water+'g</b></span>':dose?'<span><small>Coffee</small><b>'+dose+'g</b></span>':'')+(temps?'<span><small>Water</small><b>'+temps+'</b></span>':'')+(r.time?'<span><small>Time</small><b>'+esc(r.time)+'</b></span>':'')+'</div></div>'+
   '<h3>Gear they used</h3>'+(gear.length?'<div class="chg-list" tabindex="0">'+gear.map((x,i)=>chGearRow(x,i)).join('')+'</div>':'<p class="hint" style="margin-top:0">Not published.</p>')+
   '<h3>The recipe</h3>'+(why||r.tNote||r.partial?'<div class="ch-note"><span class="ch-ni" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10z M12 11a1 1 0 1 0 0 2a1 1 0 1 0 0-2z"/></svg></span><span class="ch-nt"><b>Their approach</b>'+
   (why?'<span class="ch-why">'+esc(why)+'</span>':'')+(r.tNote?'<small>'+esc(r.tNote)+'</small>':'')+(r.partial?'<small>'+esc(r.partial)+'</small>':'')+'</span></div>':'')+(steps?stepList(steps)
     :St?'<div class="chstart"><p class="hint" style="margin:0 0 .4rem">Start from a recipe in the same style: <b>'+esc(St.name)+'</b></p><div class="meta"><span>'+St.dose+'g : '+St.water+'g</span>'+(St.temp?'<span>'+St.temp+'°C</span>':'')+'</div>'+stepList(St.steps)+'</div>'
     :'<p class="hint">The full step-by-step was not published.</p>')+
   '<h3>Brew it with your gear</h3><div class="chg2">'+gearHTML()+'</div>'+
   (!sub&&r.alt?'<p class="hint">'+esc(r.alt)+'</p>':'')+
   '<div class="actions ib-row sheet-acts">'+(U?pbtn('timer','data-ca="timer"','Start timer','main'):'')+
   (g?ib('wheel','data-ca="match"','All grinders'):'')+ib('share','data-ca="share"','Share this champion')+'</div></div>';
  d.querySelector('.vd-body').onclick=e=>{const a=e.target.closest('[data-ca]');if(!a)return;const k=a.dataset.ca;if(k==='share'){openShare(champDoc(ch));return}d.close();
    if(k==='gear'||k==='ggear'){setTimeout(()=>openGearPicker(k==='gear'?'brewers':'grinders',()=>openChamp(ch)),0);return}
    if(k==='timer')openTimer(ui);else if(k==='plan')planRecipe(ui);else if(k==='match')openMatch(g,r.grind.c);
    else if(k==='load'){const B=BREWERS[useB],gr=MYG.find(h=>setOn(h)!=null)||S.grinder;S.brewer=useB;S.rec=useB===U.b?ui:null;S.grinder=gr;S.setting=setOn(gr)??base(gr,useB);
      S.temp=clamp(U.temp,B.temp.min,B.temp.max);S.bloom=B.bloom.def;S.agit='med';S.ratio=clamp(Math.round(U.water/U.dose/B.ratio.step)*B.ratio.step,B.ratio.min,B.ratio.max);S.dose=U.dose;S.wfix=null;S.goal='balance';S.amt='mid';
      // The champion's own settings count as the starting point; changing the coffee or target re-tunes from the recipe.
      S.tuned=S.rec!=null?Object.fromEntries(TUNED_KEYS.map(k=>[k,S[k]])):null;render();showTab('dial');toast('Loaded '+ch.who+'’s recipe')}};
  const hx=d.querySelector('.vd-head');hx.onclick=e=>{if(e.target.closest('#vd-x'))d.close()};
  // Picking a brewer or grinder redraws the panel in place: new ratio, note and dial.
  const wrap=d.querySelector('.chg2'),bindGear=()=>{const on=(id,f)=>{const s=wrap.querySelector('#'+id);if(s)s.onchange=()=>{const v=s.value;if(!v){d.close();setTimeout(()=>openGearPicker(id==='chg-bs'?'brewers':'grinders',()=>openChamp(ch)),0);return}f(v);wrap.innerHTML=gearHTML();bindGear()}};
    on('chg-bs',k=>{CHG_B=k;pickB(k)});on('chg-gs',h=>{CHG_G=h})};bindGear();
  showDlg(d);d.scrollTop=0}
/* ================= COFFEE WORDS ================= */
let WC=[],WQ='';
const GBY=Object.fromEntries(GLOSSARY.map(g=>[g[0],g]));
// A link from a word or a flow step: a process, a variety, another word or a section.
// Each link a pill with its kind as a small icon on a dark disc (a flask for a process, a leaf for a variety, a book
// for another word, an arrow for a section) and the name beside it, so no "Process:" or "Variety:" in front.
const LK_I={get p(){return SXI.flask},get v(){return SXI.sprout},get k(){return SXI.book},tab:'M5 12h14 M13 6l6 6-6 6'};
const lkChip=(cls,attr,ic,txt)=>'<button type="button" class="chip lk '+cls+'" '+attr+'><i aria-hidden="true">'+(/^<svg/.test(ic)?ic:'<svg viewBox="0 0 24 24"><path d="'+ic+'"/></svg>')+'</i><span>'+esc(txt)+'</span></button>';
function linkChip(l,label){const i=l.indexOf(':'),k=l.slice(0,i),v=l.slice(i+1);
  if(k==='p')return PROCESSES[v]?lkChip('p','data-go-p="'+v+'"',LK_I.p,label||PROCESSES[v].name.replace(/\s*\(.*$/,'')):'';
  if(k==='v')return VBY[v]?lkChip('v','data-go-v="'+v+'"',LK_I.v,label||VBY[v].name):'';
  if(k==='k')return GBY[v]?lkChip('k','data-go-k="'+esc(v)+'"',LK_I.k,label||v):'';
  if(k==='tab')return TABNAMES[v]?lkChip('t','data-go-t="'+v+'"',LK_I.tab,label||TABNAMES[v]):'';return ''}
function goLink(e){const b=e.target.closest('[data-go-p],[data-go-v],[data-go-k],[data-go-t]');if(!b)return false;const d=$('vd');
  if(b.dataset.goV){openVariety(b.dataset.goV);return true}
  if(d.open)d.close();if(b.dataset.goP)openProcess(b.dataset.goP);else if(b.dataset.goK)openWord(b.dataset.goK);else showTab(b.dataset.goT,false,true);return true}
function openProcess(k){if(!PROCESSES[k])return;showTab('process');if(!inSel(PC,PROCESSES[k].cat)){PC=[];renderProcesses()}
  requestAnimationFrame(()=>{const c=$('pc-'+k);if(!c)return;flashTo(c)})}
// Scroll to a card and flash it. Cards further up can still change size as they render, so check again once the page settles.
function flashTo(c){replay(c,'flash');c.scrollIntoView({block:'center'});setTimeout(()=>{const r=c.getBoundingClientRect();if(r.top<0||r.bottom>innerHeight)c.scrollIntoView({block:'center'})},400)}
function renderWords(){
  ltSync('wlt',{on:WC.length>0,filter:selName(WC,k=>GCAT[k][0],'All words')});
  const q=WQ.trim(),fq=fold(q),list=GLOSSARY.filter(g=>inSel(WC,g[1])&&(!fq||fold(g[0]+' '+g[2]).includes(fq)));
  const mark=t=>{const h=esc(t);if(!q)return h;const re=new RegExp('('+reEsc(esc(q))+')','ig');return h.replace(re,'<mark class="wq">$1</mark>')};
  $('wcount').textContent=list.length===GLOSSARY.length?GLOSSARY.length+' words':list.length+' of '+GLOSSARY.length+' words';
  // A word of the day in an espresso card at the top (the same word all day), while nothing is searched or filtered.
  {const W=$('wday');if(W){const day=Math.floor((Date.now()-new Date().getTimezoneOffset()*6e4)/864e5),g=GLOSSARY[(day*37)%GLOSSARY.length],c=GCAT[g[1]];
    W.hidden=!!(q||WC.length);W.style.setProperty('--c',c[1]);
    // A frosted card in the word's group colour: the book on a disc with Word of the day and the group, the word large,
    // its meaning, and the words it links to under a small label.
    W.innerHTML='<div class="wd-h"><span class="wd-ic" aria-hidden="true">'+SXI.book+'</span><span class="wd-hk"><span class="wd-k">Word of the day</span><span class="wd-cat"><i aria-hidden="true">'+SXI.book+'</i>'+esc(c[0])+'</span></span></div><b class="wd-w">'+esc(g[0])+'</b><p>'+esc(g[2])+'</p>'+(g[3].length?'<div class="wd-rel"><small>Related</small><div class="wlinks">'+g[3].map(x=>linkChip(x)).join('')+'</div></div>':'')}}
  // Each group's words as pills in its colour, wrapping across the width; a tapped one opens into a full-width card
  // with its meaning and links.
  $('wlist').innerHTML=list.length?Object.entries(GCAT).map(([k,[n,c]])=>{const g=list.filter(x=>x[1]===k).sort((a,b)=>a[0].localeCompare(b[0],'en',{sensitivity:'base'}));if(!g.length)return '';
    return '<div class="wgroup" style="--c:'+c+'"><h3><i></i>'+esc(n)+'</h3><div class="wgrid">'+g.map(([t,,d,l])=>
      '<article class="card wcard" style="--c:'+c+'" data-w="'+esc(t)+'" tabindex="0" role="button" aria-expanded="false"><h4><i class="w-l" aria-hidden="true">'+esc(t.charAt(0).toUpperCase())+'</i><span>'+mark(t)+'</span><i class="w-x" aria-hidden="true"></i></h4><p class="wdef">'+mark(d)+'</p>'+
      (l.length?'<div class="w-rel"><small>Related</small><div class="wlinks">'+l.map(x=>linkChip(x)).join('')+'</div></div>':'')+'</article>').join('')+'</div></div>'}).join('')
    :'<p class="hint wempty">No words match. Try a shorter search, or pick All.</p>'}
// One word open at a time, in its place in the alphabet; the tapped card stays where your finger was while the others
// close around it (the page used to jump as cards above it opened and shut).
const toggleWord=c=>{const o=!c.classList.contains('open'),y0=c.getBoundingClientRect().top;
  if(o)document.querySelectorAll('#wlist .wcard.open').forEach(x=>{if(x!==c){x.classList.remove('open');x.setAttribute('aria-expanded','false')}});
  c.classList.toggle('open',o);c.setAttribute('aria-expanded',o);
  const dy=c.getBoundingClientRect().top-y0;if(Math.abs(dy)>1)scrollBy(0,dy);
  if(o)requestAnimationFrame(()=>{const r=c.getBoundingClientRect();if(r.bottom>innerHeight-96)scrollBy({top:Math.min(r.bottom-innerHeight+110,r.top-150),behavior:RM()?'auto':'smooth'})})};
$('wday').onclick=e=>{goLink(e)};
$('wlist').onclick=e=>{if(goLink(e))return;const c=e.target.closest('.wcard');if(c)toggleWord(c)};
$('wlist').onkeydown=e=>{if((e.key==='Enter'||e.key===' ')&&e.target.classList.contains('wcard')){e.preventDefault();toggleWord(e.target)}};
$('wsearch').oninput=e=>{WQ=e.target.value;soon(renderWords)};
$('wlt-f').onclick=()=>pickOne('Filter coffee words','word',[['all','All words']].concat(Object.entries(GCAT).map(([k,[n]])=>[k,n])),()=>WC,v=>{WC=v},renderWords,()=>GLOSSARY.filter(g=>inSel(WC,g[1])).length);
// Open the Coffee words section on one word, expanded.
function openWord(t){const g=GBY[t];if(!g)return;showTab('words');WC=[];WQ='';$('wsearch').value='';renderWords();
  requestAnimationFrame(()=>{const c=[...document.querySelectorAll('#wlist .wcard')].find(x=>x.dataset.w===t);if(!c)return;c.classList.add('open');c.setAttribute('aria-expanded','true');
    flashTo(c)})}
// Coffee words, From seed to cup and the flavour wheel share as designed cards (and PDFs of them), like the story of
// coffee: terms in bold over their meaning, the steps on a line of dots, the flavour families with their colours.
// The lists stay for the text versions.
const withCard=doc=>{doc.card=()=>docCardImg(doc);return doc};
// All 112 words make a very tall image, which messaging apps shrink until it can't be read, so the image has a taste of
// each category (three words, then how many more); the PDF has every word.
function wordsDoc(){const cats=Object.entries(GCAT).map(([k,[n,c]])=>[n,c,GLOSSARY.filter(g=>g[1]===k)]);
  const doc={link:SITE_URL+'#words',title:'Coffee words',sub:GLOSSARY.length+' terms, from farm to cup',file:'coffee-words',cardTitle:'Coffee words card',cardSub:'Three words from each part of the journey; the PDF has all '+GLOSSARY.length+'.',
    blocks:cats.map(([n,c,g])=>({h:n,defs:g.map(x=>[x[0],x[2],c]),list:g.map(x=>x[0]+': '+x[2])}))};
  const short=Object.assign({},doc,{blocks:cats.map(([n,c,g])=>({h:n,defs:g.slice(0,3).map(x=>[x[0],x[2],c]).concat(g.length>3?[['+ '+(g.length-3)+' more in the app','']]:[])}))});
  doc.card=()=>docCardImg(short);doc.pdfCard=()=>docCardImg(doc);return doc}

/* ================= FROM SEED TO CUP ================= */
const FBY=Object.fromEntries(FLOW.map(f=>[f.id,f]));
const FNUM={};{let n=0;for(const f of FLOW)if(!f.side)FNUM[f.id]=++n}
const fIcon=n=>(typeof SXI!=='undefined'&&SXI[n])||'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(FICO[n]||ICO[n])+'"/></svg>';
function renderFlow(){
  // The journey across the top: one stop per phase, joined by a line; a tap glides to that phase.
  // As a navbar strip, like the map's: each phase an icon, the one you're reading opens out with its name.
  const fl=$('flowlegend');fl.className='flowlegend scrollrow ntab xtabs sc-nav';fl.setAttribute('role','group');fl.setAttribute('aria-label','Jump to a phase');
  fl.innerHTML=Object.entries(FLOW_PHASES).map(([ph,[n]],i)=>'<button type="button" data-fph="'+ph+'" aria-pressed="'+(i===0)+'" aria-label="'+esc(n)+'">'+fIcon(FLOW.find(f=>f.ph===ph).icon)+'<span>'+esc(n)+'</span></button>').join('');
  // Each phase: its name beside a coloured disc, then its steps down a timeline (a numbered dot on the line, the step on
  // frosted glass beside it). Optional steps hang off the line on a dashed ring. Processing opens onto the paths, a row
  // of square cards to swipe; ageing and decaf carry their methods as chips.
  const notOpt=t=>t.replace(/\s*\(optional\)/i,'');
  $('flowchart').innerHTML=Object.entries(FLOW_PHASES).map(([ph,[pn,c]])=>'<div class="fphase scph" id="scph-'+ph+'" style="--c:'+c+'"><h3 class="fph">'+esc(pn)+'</h3><div class="fsteps sc-tl">'+
    FLOW.filter(f=>f.ph===ph).map(f=>'<div class="sc-row'+(f.side?' opt':'')+'"><span class="sc-dot" aria-hidden="true"></span><div class="sc-body"><button type="button" class="fstep'+(f.side?' side':'')+(f.branch?' key':'')+'" data-f="'+f.id+'"><span class="fico">'+fIcon(f.icon)+'</span><span class="sc-tx"><b>'+esc(notOpt(f.t))+'</b><small>'+esc(f.s)+'</small></span><span class="sc-n">'+(f.side?'Optional':String(FNUM[f.id]).padStart(2,'0'))+'</span></button>'+
      (f.branch?'<div class="fbranch sc-paths" role="group" aria-label="Processing paths">'+FLOW_BRANCH.map((b,i)=>fbrHTML(b,i)).join('')+'</div>':'')+
      (f.tree?'<div class="fside">'+treeKeys(f.tree).map(k=>lkChip('sc-mk','data-go-p="'+k+'"',LK_I.p,PROCESSES[k].name.replace(/\s*\(.*$/,''))).join('')+'</div>':'')+'</div></div>').join('')+
    '</div></div>').join('')}
// The strip follows your reading: the phase whose heading has passed under the header is the one pressed.
const flowMark=ph=>{const fl=$('flowlegend');let on=null;fl.querySelectorAll('[data-fph]').forEach(x=>{const p=x.dataset.fph===ph;if((x.getAttribute('aria-pressed')==='true')!==p)x.setAttribute('aria-pressed',p);if(p)on=x});
  if(on&&fl.scrollWidth>fl.clientWidth){const l=on.offsetLeft-fl.clientWidth/2+on.offsetWidth/2;fl.scrollTo({left:Math.max(0,l),behavior:RM()?'auto':'smooth'})}};
let FLOWPIN=0;
$('flowlegend').onclick=e=>{const b=e.target.closest('[data-fph]');if(!b)return;flowMark(b.dataset.fph);FLOWPIN=Date.now();$('scph-'+b.dataset.fph).scrollIntoView({behavior:RM()?'auto':'smooth',block:'start'})};
{let raf=0;addEventListener('scroll',()=>{if(raf||Date.now()-FLOWPIN<900)return;raf=requestAnimationFrame(()=>{raf=0;const s=$('flow');if(!s||!s.offsetParent)return;
  let cur=null;for(const h of s.querySelectorAll('.scph')){if(h.getBoundingClientRect().top<180)cur=h.id.slice(5);else break}
  flowMark(cur||Object.keys(FLOW_PHASES)[0])})},{passive:true})}
$('flowchart').onclick=e=>{if(goLink(e)||togglePnode(e))return;const b=e.target.closest('[data-fb]');if(b){toggleBranch(b);return}const f=e.target.closest('[data-f]');if(f)openFlowStep(f.dataset.f)};
// A path card: its name, steps, taste, and the processes on it.
function fbrHTML(b,i){const ks=treeKeys(b.tree),P0=PROCESSES[ks[0]],c=P0?PCOL[P0.cat]:'var(--c)',ic={Washed:'drop',Honey:'sun',Natural:'cherry','Wet-hulled':'cog'}[b.t]||'flask';
  return '<button type="button" class="fbr fbr2" data-fb="'+i+'" aria-expanded="false" style="--pc:'+c+'"><span class="fb2-h"><span class="fb2-d">'+fIcon(ic)+'</span><b>'+esc(b.t)+'</b></span><small>'+esc(b.s)+'</small><em><i aria-hidden="true">'+SXI.drop+'</i>'+esc(b.d)+'</em>'+
    '<span class="fb2-f"><span class="fb2-n"><i aria-hidden="true">'+SXI.flask+'</i><span class="p2-dt"><b>'+(ks.length===1?'1 process':ks.length+' processes')+'</b><small>Open to see them</small></span></span><span class="fb2-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></span></span></button>'}
// The processes on a path, as a tree: a process opens to show its description and its variations.
function ptreeHTML(nodes,depth){return '<div class="ptree'+(depth?' kids':'')+'">'+nodes.map(n=>{const P=n.p&&PROCESSES[n.p];if(n.p&&!P)return '';
  const name=P?P.name:n.g,sub=n.r||(P?P.char.split(/(?<=\.)\s/)[0]:n.s),c=P?PCOL[P.cat]:'var(--muted)',kn=n.kids?n.kids.length:0;
  return '<div class="pnode" style="--c:'+c+'"><button type="button" class="pn-h" aria-expanded="false"><i aria-hidden="true">'+fIcon(P?'flask':'drop')+'</i><span class="pn-t"><b>'+esc(name)+'</b><small'+(n.r?'':' class="dup"')+'>'+esc(sub)+'</small>'+(kn?'<em><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 4l8 4-8 4-8-4z M4 12l8 4 8-4 M4 16l8 4 8-4"/></svg></i>'+kn+(kn===1?' variation':' variations')+' inside</em>':'')+'</span>'+
    '<span class="pn-x" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg></span></button><div class="pn-b">'+
    (P?'<p>'+esc(P.char)+'</p>'+(P.notes&&P.notes.length?'<div class="chips">'+P.notes.map(x=>'<span class="chip">'+esc(String(x).replace(/^./,c=>c.toUpperCase()))+'</span>').join('')+'</div>':'')+
       pbtn('info','data-go-p="'+n.p+'"','How it works and how to brew it','pn-go'):'<p>'+esc(n.d||n.s||'')+'</p>')+
    (kn?'<p class="pn-kh">'+(P?'Variations of '+esc(P.name.replace(/\s*\(.*$/,'').toLowerCase().replace(/^co2/,'CO2')):'In this group')+'</p>'+ptreeHTML(n.kids,depth+1):'')+'</div></div>'}).join('')+'</div>'}
function togglePnode(e){const h=e.target.closest('.pn-h');if(!h)return false;const n=h.parentElement,o=!n.classList.contains('open');n.classList.toggle('open',o);h.setAttribute('aria-expanded',o);return true}
// Tapping a path opens its tree right under it (and closes any other).
function toggleBranch(btn){const i=+btn.dataset.fb,box=btn.parentElement,row=box.classList.contains('sc-paths'),cur=row?box.parentElement.querySelector(':scope>.fbx'):box.querySelector('.fbx'),same=cur&&+cur.dataset.fb===i;
  // The open path folds away as it unfolded (if another path opens, the new one takes its place at once).
  if(cur){if(same&&!RM()){cur.classList.add('out');setTimeout(()=>cur.remove(),180)}else cur.remove()}box.querySelectorAll('.fbr').forEach(b=>b.setAttribute('aria-expanded','false'));if(same)return;
  const b=FLOW_BRANCH[i],el=document.createElement('div');el.className='fbx';el.dataset.fb=i;
  el.innerHTML='<div class="fbx-h"><b>The '+esc(b.t.toLowerCase())+' path</b></div>'+fxMethods(b.tree);
  (row?box:btn).after(el);btn.setAttribute('aria-expanded','true');const r=el.getBoundingClientRect();if(r.bottom>innerHeight)el.scrollIntoView({block:'nearest',behavior:RM()?'auto':'smooth'})}
// A step's sheet: an espresso header in the phase's colour with the step's icon on a cream plate, the phase and the
// step as pills, the name and its line, and the journey as a bar of the steps with this one lit.
function flowSheet(c,pill,title,sub,body,icon,at,what){const d=$('vd'),n=Object.keys(FNUM).length;
  const bar=at?'<span class="fx-bar" aria-hidden="true">'+Object.keys(FNUM).map((k,i)=>'<i'+(i+1<at?' class="dn"':i+1===at?' class="on"':'')+'></i>').join('')+'</span>':'';
  d.querySelector('#vd-in').innerHTML='<div class="vd-head fxh" style="--c:'+c+'"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:'+c+'"></i>'+esc(pill)+'</span><h2 id="vd-title">'+esc(title)+'</h2></div>'+
    '<div class="vd-body flowd">'+(what?
      // Straight on the page under the title: the step's short line, where it sits on the journey, then what happens.
      '<div class="fx-lead" style="--c:'+c+'">'+(sub?'<p class="fx-ls">'+esc(sub)+'</p>':'')+bar+'<p class="fx-ld">'+(what[0]&&what[0]!=='What happens'?'<b>'+esc(what[0])+':</b> ':'')+esc(what[1])+'</p></div>':
      '<div class="fx-hero" style="--c:'+c+'">'+(icon?'<span class="fx-pl">'+fIcon(icon)+'</span>':'')+'<span class="fx-t">'+(sub?'<b>'+esc(sub)+'</b>':'')+bar+'</span></div>')+body+'</div>';
  d.querySelector('.vd-body').onclick=e=>{if(goLink(e)||togglePnode(e))return;const n=e.target.closest('[data-fnav]');if(n)openFlowStep(n.dataset.fnav);const b=e.target.closest('[data-fb]');if(b)openFlowBranch(+b.dataset.fb)};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0}
// Go further as rows (an icon on a disc, where it goes, what it is, an arrow) and Words to know as small cards to swipe
// (the word, its group, the start of what it means).
const FX_AR='<span class="fx-ga" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span>';
const fxGo=(l,lab)=>{const i=l.indexOf(':'),k=l.slice(0,i),v=l.slice(i+1),row=(at,ic,t,s)=>'<button type="button" class="fx-go" '+at+'><span class="fx-gi" aria-hidden="true">'+ic+'</span><span class="fx-gt"><b>'+esc(t)+'</b><small>'+s+'</small></span>'+FX_AR+'</button>';
  lab=lab&&lab.replace(/\s*[→›]\s*$/,'');
  if(k==='tab'&&TABNAMES[v])return row('data-go-t="'+v+'"',xIco(v),lab||TABNAMES[v],'In Explore');
  if(k==='p'&&PROCESSES[v])return row('data-go-p="'+v+'"',xIco('process'),lab||PROCESSES[v].name.replace(/\s*\(.*$/,''),'A process');
  if(k==='v'&&VBY[v])return row('data-go-v="'+v+'"',xIco('variety'),lab||VBY[v].name,'A variety');
  if(k==='k'&&GBY[v])return row('data-go-k="'+esc(v)+'"',xIco('words'),lab||v,'A coffee word');return ''};
const fxWord=w=>{const g=GBY[w];if(!g)return '';return '<button type="button" class="fx-w" data-go-k="'+esc(w)+'"><small>'+esc(String(g[1]||'').replace(/^./,c=>c.toUpperCase()))+'</small><b>'+esc(w)+'</b><span>'+esc(String(g[2]).split(/(?<=[.!?])\s/)[0])+'</span>'+FX_AR+'</button>'};
const fxNav=(prev,next)=>{const ar=d=>'<span class="fx-na" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+(d<0?'M15 6l-6 6 6 6':'M9 6l6 6-6 6')+'"/></svg></span>';
  return '<div class="fx-nav">'+(prev?'<button type="button" class="fx-n prev" data-fnav="'+prev[0]+'">'+ar(-1)+'<span><small>Previous</small><b>'+esc(prev[1])+'</b></span></button>':'')+
    (next?'<button type="button" class="fx-n next" data-fnav="'+next[0]+'"><span><small>Next</small><b>'+esc(next[1])+'</b></span>'+ar(1)+'</button>':'')+'</div>'};
// A step's methods as tiles: each its own icon on a disc in its colour, the name, what it is in a line, how it tastes
// (each note with the wheel's petal in its flavour family's colour), and an arrow; a tap opens the process.
const FX_MI={monsooned:'M7 15a4 4 0 0 1 .5-8a5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15z M9 18l-1 2 M13 18l-1 2 M17 18l-1 2',barrelaged:'M7 4h10c1.6 2.6 1.6 13.4 0 16H7C5.4 17.4 5.4 6.6 7 4z M6.2 9h11.6 M6.2 15h11.6',
  aged:'hourglass',swisswater:'drop',sugarcane:'leaf',washed:'drop',honey:'sun',natural:'cherry',wethulled:'cog',anaerobic:'flask',extended:'hourglass',thermalshock:'flame',co2decaf:'M9 12a4 4 0 1 1 0 8a4 4 0 1 1 0-8z M15.5 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6z M17 14a2 2 0 1 1 0 4a2 2 0 1 1 0-4z',mcdecaf:'flask'};
const fxPath=ic=>/^M/.test(ic)?ic:(FICO[ic]||ICO[ic]||ICO.flask);
// One tile: a process (tappable, with an arrow) or a group of them (a heading tile, no arrow).
const fxTile=n=>{const P=n.p&&PROCESSES[n.p];if(n.p&&!P)return '';const K=!P&&n.kids&&n.kids.map(k=>PROCESSES[k.p]).find(Boolean),c=P?PCOL[P.cat]:K?PCOL[K.cat]:'#8A5A3B',name=P?P.name.replace(/\s*\(.*$/,''):n.g,line=n.r||(P?P.char.split(/(?<=\.)\s/)[0]:n.s||'');
  const body='<span class="fx-mi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+fxPath(FX_MI[n.p]||(P?'flask':/ingredient/i.test(n.g||'')?'leaf':'flask'))+'"/></svg></span>'+
    '<span class="fx-mx"><b>'+esc(name)+'</b>'+(line?'<small>'+esc(line)+'</small>':'')+
    (P&&P.notes&&P.notes.length?'<span class="fx-mn">'+P.notes.slice(0,3).map(x=>'<i style="--nc:'+(bbReady(()=>tnColor)?tnColor(String(x)):'#9AA0A8')+'"><span aria-hidden="true"><svg viewBox="0 0 60 60"><path d="M30 6c13 9 20 20 20 29a20 20 0 0 1-40 0c0-9 7-20 20-29z"/></svg></span>'+esc(String(x).replace(/^./,c=>c.toUpperCase()))+'</i>').join('')+'</span>':'')+'</span>';
  return P?'<button type="button" class="fx-mt" data-go-p="'+n.p+'" style="--c:'+c+'">'+body+FX_AR+'</button>':'<div class="fx-mt grp" style="--c:'+c+'">'+body+'</div>'};
// A variation under its process: a slim row (a small disc in its colour, the name, what changes, an arrow).
const fxVar=n=>{const P=n.p&&PROCESSES[n.p];if(!P)return '';return '<button type="button" class="fx-vr" data-go-p="'+n.p+'" style="--c:'+PCOL[P.cat]+'"><span class="fx-vi" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="'+fxPath(FX_MI[n.p]||'flask')+'"/></svg></span>'+
  '<span class="fx-vx"><b>'+esc(P.name.replace(/\s*\(.*$/,''))+'</b>'+(n.r?'<small>'+esc(n.r)+'</small>':'')+'</span>'+FX_AR+'</button>'};
const fxMethods=tree=>'<div class="fx-mts">'+tree.map(n=>fxTile(n)+(n.kids&&n.kids.length?'<div class="fx-vars"><small>'+(n.kids.length===1?'One variation':'Variations')+'</small>'+n.kids.map(fxVar).join('')+'</div>':'')).join('')+'</div>';
function openFlowStep(id){const f=FBY[id];if(!f)return;const [pn,c]=FLOW_PHASES[f.ph],i=FLOW.indexOf(f),prev=FLOW[i-1],next=FLOW[i+1];
  const chips=(f.k||[]).map(fxWord).join(''),go=(f.go||[]).map(([l,lab])=>fxGo(l,lab)).join('');
  flowSheet(c,pn+(f.side?' · optional':' · step '+FNUM[f.id]+' of '+Object.keys(FNUM).length),f.t.replace(/\s*\(optional\)/i,''),f.s,''+
    (f.n?'<h3>Good to know</h3><div class="fx-ws fx-kn" tabindex="0">'+f.n.map((x,j)=>'<div class="fx-w fx-k"><i>'+(j+1)+'</i><span>'+esc(x)+'</span></div>').join('')+'</div>':'')+
    (f.branch?'<h3>The paths</h3><div class="fbranch" style="--c:'+c+'">'+FLOW_BRANCH.map((b,j)=>fbrHTML(b,j)).join('')+'</div>':'')+
    (f.tree?'<h3>The methods</h3>'+fxMethods(f.tree):'')+
    (chips?'<h3>Words to know</h3><div class="fx-ws">'+chips+'</div>':'')+
    (go?'<h3>Go further</h3><div class="fx-gos">'+go+'</div>':'')+
    fxNav(prev&&[prev.id,prev.t.replace(/\s*\(optional\)/i,'')],next&&[next.id,next.t.replace(/\s*\(optional\)/i,'')]),f.icon,f.side?0:FNUM[f.id],['What happens',f.d])}
function openFlowBranch(i){const b=FLOW_BRANCH[i],c=FLOW_PHASES.mill[1];
  flowSheet(c,'Processing path',b.t,b.s,'<h3>'+(treeKeys(b.tree).length>1?'The processes on this path':'The process')+'</h3>'+fxMethods(b.tree)+
    fxNav(['process','Processing'],['dry','Drying']),{Washed:'drop',Honey:'sun',Natural:'cherry','Wet-hulled':'cog'}[b.t]||'flask',0,['In the cup',b.d.replace(/^./,x=>x.toUpperCase())+'.'])}
function flowDoc(){const txt=f=>f.d.replace(/\s*Tap [^.]*\./g,'')+(f.branch?' Paths: '+FLOW_BRANCH.map(b=>b.t+' ('+b.d.toLowerCase()+')').join(', ')+'.':'');
  return withCard({link:SITE_URL+'#flow',title:'From seed to cup',sub:'How coffee is made, step by step',file:'seed-to-cup',cardTitle:'Seed to cup card',cardSub:'Every step from the seed to your cup, in one image.',
    blocks:[{h:'Step by step',tl:FLOW.map(f=>[f.side?'Optional':'Step '+FNUM[f.id],f.t,txt(f)]),list:FLOW.map(f=>(f.side?'Optional: ':FNUM[f.id]+'. ')+f.t+': '+txt(f))}]})}

/* ================= APP SHELL ================= */
/* Line icons for the sheets, drawn to match the bottom navigation. */
// Next time's changes, each on its own disc: the grinder's dial, the kettle's flame, the water drop, the steep's hourglass.
const NX_ICO={grind:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16z M12 4v2.6 M20 12h-2.6 M12 20v-2.6 M4 12h2.6 M12 12l3.2-3.2',temp:'M12 21c3.6 0 6-2.4 6-5.6 0-3.9-3.6-5.9-4.6-9.9-2 1.5-3 3.5-3 5.6-1-.6-1.6-1.6-1.8-2.7C7 10 6 12 6 15.4 6 18.6 8.4 21 12 21z',ratio:'M12 3.5c3.4 4.3 5.8 7.3 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 10.8 8.6 7.8 12 3.5z',weak:'M12 3.5c3.4 4.3 5.8 7.3 5.8 10.2a5.8 5.8 0 0 1-11.6 0C6.2 10.8 8.6 7.8 12 3.5z',steep:'M7 3.5h10 M7 20.5h10 M8 3.5c0 4.5 8 4.5 8 8.5s-8 4-8 8.5 M16 3.5c0 4.5-8 4.5-8 8.5s8 4 8 8.5'};
const ICO={flag:'M6 21V4 M6 4h11.5l-2.2 4.2 2.2 4.3H6',
  seedcup:'M12 11V6 M12 8c-2.5 0-4-1.6-4-4 2.5 0 4 1.6 4 4z M12 8c2.5 0 4-1.6 4-4-2.5 0-4 1.6-4 4z M5 13h12v3a5 5 0 0 1-5 5h-2a5 5 0 0 1-5-5z M17 14h1.5a2 2 0 0 1 0 4H17',trash:'M4 7h16 M9.5 7V4.5h5V7 M6.5 7l1 13h9l1-13 M10 11v5.5 M14 11v5.5',sliders:'M4 7h9 M17 7h3 M4 17h3 M11 17h9 M15 5v4 M9 15v4',motion:'M3 12c2.5-5 5-5 7.5 0s5 5 7.5 0 M3 6h4 M17 18h4',bell:'M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z M10 20a2 2 0 0 0 4 0',
  bulb:'M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9V16h7v-2.1A6 6 0 0 0 12 3z',palette:'M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.9 1.2-1.8c-.5-1 .2-2.2 1.3-2.2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z M7.5 11.5h.01 M10.5 7.5h.01 M15.5 8.5h.01',
  info:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0z M12 11v5 M12 8h.01',phone:'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z M11 18h2',wheel:'M21 12a9 9 0 1 1-18 0a9 9 0 1 1 18 0z M12 3v9l7.8 4.5 M12 12l-7.8 4.5',trophy:'M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M8 21h8 M9 17h6',globe:'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M3 12h18 M12 3c3 3.5 3 14.5 0 18 M12 3c-3 3.5-3 14.5 0 18',leaf:'M5 19c0-8 5-14 14-14c0 9-6 14-14 14z M5 19l8-8',
  hourglass:'M7 3h10 M7 21h10 M8 3v3l4 6 4-6V3 M8 21v-3l4-6 4 6v3',flask:'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3 M7.5 15h9',drop:'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z',
  clipboard:'M9 3h6v3H9z M7 4.5H5V21h14V4.5h-2 M8 11h8 M8 15h8 M8 19h5',cog:'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9L7 7 M17 17l2.1 2.1 M4.9 19.1L7 17 M17 7l2.1-2.1',
  book:'M4 19V5a2 2 0 0 1 2-2h13v14H6a2 2 0 0 0-2 2a2 2 0 0 0 2 2h13 M8 7h7',pencil:'M4 20h4L19 9l-4-4L4 16z M13 7l4 4',moon:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  sun:'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M12 2v2 M12 20v2 M2 12h2 M20 12h2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5',download:'M12 4v11 M7 10l5 5 5-5 M5 20h14',
  file:'M6 3h8l4 4v14H6z M14 3v4h4 M9 13h6 M9 17h4',share:'M12 15V3 M7 8l5-5 5 5 M5 12v8h14v-8',copy:'M9 9h11v11H9z M5 15H4V4h11v1',text:'M6 3h8l4 4v14H6z M14 3v4h4 M9 12h6 M12 12v6'};
// True inside the Android app or when the site is already installed to the home screen.
const IOS=()=>/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const installed=()=>!!window.Capacitor||MQ('(display-mode: standalone)')||navigator.standalone===true;
// A tile in the vibe's own accent turns light in the dark vibes, so its icon takes the paper colour instead of white.
// Icon tiles take the vibe's colours: the colour an icon is given only says which role it plays, by its hue (browns
// and reds the vibe's main colour, golds its honey, greens its leaf, blues and purples a blend of them), and the tile
// is a soft tint of that colour with the symbol drawn in it, so every vibe, light or dark, gets icons in its own palette.
// Figures: a number and a word beside a solid coloured icon square, two or three to a row (the Roastery view, a
// roastery's page, your profile and the year in coffee).
const FIG={roastery:'M4 10l1.5-5h13L20 10M4 10v9h16v-9M4 10h16M9 19v-5h6v5',bean:'M12 3c-4 3-6 6.5-6 10a6 6 0 0 0 12 0c0-3.5-2-7-6-10z M12 8c-1.5 2-1.5 6 0 9',
  bag:'M7 4h10l1.5 4v12h-13V8z M5.5 8h13 M10 12h4',buy:'M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2',again:'M4 11a7 7 0 0 1 12-4l2 2 M18 4v5h-5 M20 13a7 7 0 0 1-12 4l-2-2 M6 20v-5h5',
  cup:'M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z M16 10h2a2 2 0 0 1 0 4h-2 M9 3v3 M12 3v3',trophy:'M8 4h8v5a4 4 0 0 1-8 0z M8 6H5a3 3 0 0 0 3 4 M16 6h3a3 3 0 0 1-3 4 M12 13v4 M9 20h6'};
const FIG_C=['#F97316','#14B8A6','#8B5CF6','#3B82F6'];
// One card of facts, the same everywhere in the app (a coffee, a recipe, an origin, your profile, a year in coffee):
// two to a row with fine dividers (three for counts), each a coloured icon chip with its name and answer. An item is
// [icon html, name, answer html, colour, attributes]; with attributes it's a button that opens something.
const svgI=d=>'<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>';
// Cards with a date: the values step down together until every date fits on its line (at most to 60%), checked when a
// card appears or the screen changes width.
// Tiles not drawn yet (further down a sheet still sliding in, see vdLite) are fitted once they are, not measured now:
// measuring them would lay them out early.
function fitCard(c){const d=c.querySelectorAll('b.nw');if(!d.length||!c.getClientRects().length)return;
  if(c.checkVisibility&&c.closest('#vd.vd-lite')&&!c.checkVisibility({contentVisibilityAuto:true}))return;
  const w=c.clientWidth;if(c._fw===w)return;c._fw=w;let f=1;c.style.setProperty('--bfs','1');
  for(let i=0;i<8&&[...d].some(e=>e.scrollWidth>e.clientWidth+1);i++){f=+(f-0.05).toFixed(2);c.style.setProperty('--bfs',String(f))}}
function fitFacts(root){(root||document).querySelectorAll('.bfacts').forEach(fitCard)}
// Each card is watched for its own size: it's fitted when it first gets one and again when it changes (the phone
// turning, a text size), after the browser has laid it out. Watching the whole page for any change instead ran this
// over every card, measuring each, whenever anything changed (every photo loading in), forcing a layout each time.
// The fitting itself waits for the next frame: shrinking a card's text inside the size watcher's own call changed the
// card's height there, which the browser reports as a resize loop (a page error on Android 12's WebView).
const FF_Q=new Set();let FF_R=0;
const FF_RO=window.ResizeObserver?new ResizeObserver(es=>{for(const e of es){const c=e.target;if(!c.isConnected){FF_RO.unobserve(c);continue}FF_Q.add(c)}
  if(FF_Q.size&&!FF_R)FF_R=requestAnimationFrame(()=>{FF_R=0;const q=[...FF_Q];FF_Q.clear();q.forEach(c=>{if(c.isConnected)fitCard(c)})})}):null;
// Cards in a sheet aren't watched: a coffee page draws its lower part only as it comes into view while sliding in,
// and a watched card there woke up in the middle of the browser's size checks, which Android 12's WebView reports as a
// resize loop. They're fitted in the next frame instead, and again once the sheet has slid in (vdLite).
const FF_D=new Set();let FF_DR=0;
const ffDlg=d=>{FF_D.add(d);if(!FF_DR)FF_DR=requestAnimationFrame(()=>{FF_DR=0;const l=[...FF_D];FF_D.clear();l.forEach(x=>{try{fitFacts(x)}catch(e){}})})};
const ffWatch=n=>{if(!FF_RO||n.nodeType!==1)return;const has=n.classList&&n.classList.contains('bfacts');if(!has&&!n.firstElementChild)return;
  const d=n.closest&&n.closest('dialog');if(d){if(has||n.querySelector('.bfacts'))ffDlg(d);return}
  if(has)FF_RO.observe(n);if(n.firstElementChild)n.querySelectorAll('.bfacts').forEach(c=>FF_RO.observe(c))};
{let q=0;const go=()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;fitFacts()})};if(FF_RO){new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(ffWatch)}).observe(document.documentElement,{childList:true,subtree:true});document.querySelectorAll('.bfacts').forEach(c=>{if(!c.closest('dialog'))FF_RO.observe(c)})}else new MutationObserver(go).observe(document.documentElement,{childList:true,subtree:true});
  addEventListener('resize',()=>{document.querySelectorAll('.bfacts').forEach(c=>{c._fw=0});go()})}
const FACT_DATE=/^(\d{1,2} )?[A-Z][a-z]{2,8}\.? (\d{1,2}, )?\d{4}$|^[A-Z][a-z]{2} \d{1,2}$/;
// A country's flag as a fact tile's icon, the same size everywhere.
// A fact tile's drawn icon by its label, the same one the coffee page uses.
// The solid icon for each kind of tile, in TILE_K's order (none: the line drawing stays).
const TILE_SX=['bean','drop','scale','thermo','clock',null,'globe','mountain','cherry','flask','sprout','flame','calendar','cup','bean','dripper','medal','gauge'];
// A tile's icon from its TILE_K row: the solid one where there is one, else the line drawing (a dot for none).
function tileSV(t){if(!t)return svgI('M12 7v6 M12 16.5v.5');const k=TILE_SX[TILE_K.indexOf(t)];return k&&SXI[k]?SXI[k]:svgI(t[2])}
function tileIc(label){const t=tileKey(label);return t?tileSV(t):''}
function flagIc(k){return '<span class="bf-flag">'+flagOf(k)+'</span>'}
// Which pattern a fact tile carries, from what it is and what it says (see [data-pat] in the stylesheet).
function patOf(k,v){k=String(k||'');v=String(v||'').toLowerCase();
  if(/^(origin|rated best|blend of)/i.test(k))return 'topo';if(/^region/i.test(k))return 'belt';
  if(/^process/i.test(k))return /honey|pulped/.test(v)?'honey':/anaerob|carbonic|ferment|infus/.test(v)?'bubble':/natural|dry/.test(v)?'sun':'wash';
  if(/^variet/i.test(k))return 'leaf';if(/^(roast|roastery)/i.test(k))return 'bean';if(/^brewer/i.test(k))return 'drop';if(/^(advent|recipe)/i.test(k))return 'star';return ''}
function factCard(items,opt){opt=opt||{};const cols=opt.cols||2;
  return '<div class="bfacts c'+cols+(opt.num?' num':'')+(opt.top?' top':'')+(opt.cls?' '+opt.cls:'')+'"'+(opt.label?' role="group" aria-label="'+opt.label+'"':'')+'>'+items.map(([ic,k,v,c,at])=>{const tag=at?'button':'div';
    // A date ("Dec 17, 2025", "Oct 2026") stays on one line.
    const b='<b'+(FACT_DATE.test(String(v).replace(/<[^>]*>/g,'').trim())?' class="nw"':'')+'>'+v+'</b>';
    const pt=opt.pat?patOf(k,String(v).replace(/<[^>]*>/g,'')):'';
    return '<'+tag+(at?' type="button" '+at:'')+' class="bf"'+(pt?' data-pat="'+pt+'"':'')+' style="--tc:'+(c||'#8B8F98')+'"><i class="bf-i" aria-hidden="true">'+ic+'</i><span>'+(opt.num||opt.top?b+'<small>'+k+'</small>':'<small>'+k+'</small>'+b)+'</span>'+
      (at&&cols<3?'<svg class="bf-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>':'')+'</'+tag+'>'}).join('')+'</div>'}
// Counts (coffees, cups, origins…): the same card, the number first.
function figsHTML(cls,items,label){const n=items.length;return factCard(items.map(([d,nn,l],i)=>[svgI(FIG[d]||ICO[d]||d),l,nn,FIG_C[i%4]]),{num:true,cols:n===3?3:2,cls,label})}
// Icon chips everywhere take the same look as the fact cards: a soft chip of a modern colour (blended with the theme's,
// see --tk) with the icon drawn in a deeper shade. The house's older earthy colours map onto the modern palette.
const ICO_MOD={'#5B5F66':'#64748B','#6B8E4E':'#22C55E','#C9964A':'#F59E0B','#D2A04A':'#F59E0B','#6E8FA8':'#3B82F6','#4F8A74':'#14B8A6','#8A5A3B':'#D2793A','#9A7390':'#8B5CF6','#B5533C':'#F43F5E','#C4473F':'#EC4899'};
// Each place in Explore and Settings has its own colour.
const HUB_C={map:'#14B8A6',variety:'#22C55E',process:'#F59E0B',flow:'#0EA5E9',tech:'#3B82F6',wheel:'#EC4899',words:'#8B5CF6',history:'#F97316',champs:'#EAB308',gear:'#6366F1',guide:'#0EA5E9',log:'#D2793A'};
const ico=(n,bg)=>'<span class="ic tk-i" style="--tc:'+(ICO_MOD[String(bg).toUpperCase()]||bg||'#64748B')+'">'+(typeof SXI!=='undefined'&&SXI[n]||'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+ICO[n]+'"/></svg>')+'</span>';

const TABNAMES={explore:'Explore',settings:'Settings',champs:'World championships',words:'Coffee words',wheel:'Flavour wheel',flow:'From seed to cup',dial:'Dial-in',scan:'Scan beans',gear:'Gear and dials',recipes:'Recipes',tech:'Techniques',process:'Processes',map:'Origins map',variety:'Varieties',history:'History',guide:'Guide',log:'Brew log',beans:'Beans'};
const BNGROUP={explore:'explore',settings:'settings',champs:'explore',words:'explore',wheel:'explore',flow:'explore',dial:'dial',recipes:'recipes',scan:'beans',map:'explore',variety:'explore',history:'explore',process:'explore',tech:'explore',gear:'settings',guide:'settings',log:'settings',beans:'beans'};
// The title stays on one line: a long one ("World championships") is set a little smaller until it fits.
// If it still doesn't fit at the smallest size, the page's short name takes its place.
const TABSHORT={flow:'Seed to cup',champs:'Championships',wheel:'Flavours',words:'Words',gear:'Gear',variety:'Varieties',map:'Origins'};
let TITLE_ID='';
// Fitting the title means measuring it, which makes the browser lay the new page out early. The fit only depends on
// the page, the screen width, the text size and the back button, so each one is measured once and then reused.
// The screen width is read once and again only when it changes: reading innerWidth while a page is changing makes the
// browser lay the whole page out on the spot (it can depend on a scrollbar), which made every tab switch pay for it.
const TFIT=new Map();let TFIT_W=innerWidth;
function fitTitle(){const el=$('ab-title');if(!el)return;const bk=$('ab-back'),key=TITLE_ID+'|'+TFIT_W+'|'+document.documentElement.dataset.text+'|'+document.documentElement.dataset.vibe+'|'+!!(bk&&!bk.hidden);
  const hit=TFIT.get(key);if(hit){el.textContent=hit[0];el.style.fontSize=hit[1];return}
  // A new fit is measured after the slide (measuring lays out the page that's opening: about 100 ms inside the tap).
  if(performance.now()-(fitTitle._at||0)<450&&!fitTitle._w){fitTitle._w=1;el.textContent=TABNAMES[TITLE_ID]||el.textContent;setTimeout(()=>{fitTitle._w=0;requestAnimationFrame(fitTitle)},480);return}
  el.style.fontSize='';el.textContent=TABNAMES[TITLE_ID]||el.textContent;const room=()=>el.scrollWidth<=el.clientWidth+1;let f=parseFloat(getComputedStyle(el).fontSize);
  for(let i=0;i<8&&!room()&&f>14;i++){f=Math.max(14,f-1);el.style.fontSize=f+'px'}
  if(!room()&&TABSHORT[TITLE_ID]){el.textContent=TABSHORT[TITLE_ID];el.style.fontSize='';f=parseFloat(getComputedStyle(el).fontSize);for(let i=0;i<8&&!room()&&f>14;i++){f=Math.max(14,f-1);el.style.fontSize=f+'px'}}
  // Only keep a fit made with the real fonts in, and only for a known page title.
  if(TABNAMES[TITLE_ID]&&el.clientWidth&&(!document.fonts||document.fonts.status==='loaded'))TFIT.set(key,[el.textContent,el.style.fontSize])}
addEventListener('resize',()=>{TFIT.clear();TFIT_W=innerWidth;requestAnimationFrame(fitTitle)});
// The page's own heading says where you are, so the top bar's title waits until that heading scrolls up under the bar,
// then takes over (and hands back on the way down). Pages without a heading keep the bar's title.
let TIO_T=null;const TIO='IntersectionObserver' in window?new IntersectionObserver(es=>{for(const e of es)if(e.target===TIO_T)$('appbar').classList.toggle('title-off',e.isIntersecting)},{rootMargin:'-84px 0px 0px 0px'}):null;
// atTop: the page was just scrolled to its top, where its heading shows below the bar; no need to measure (measuring
// there laid the new page out inside the tap). The observer corrects it once the page is drawn if that's wrong.
function watchTitle(id,atTop){const ab=$('appbar');if(!ab)return;if(TIO&&TIO_T)TIO.unobserve(TIO_T);const s=$(id);TIO_T=s&&s.querySelector(':scope > h2');
  // Back to a page scrolled down: the observer reports where its heading is once the page is drawn (measuring it here
  // laid out the whole app inside the tap: about 90 ms on a phone with a big gallery).
  if(!TIO||!TIO_T){ab.classList.remove('title-off');return}if(atTop)ab.classList.add('title-off');TIO.observe(TIO_T)}
// The shell's writes come first and its one measurement (where the page title sits) last, so a tab switch lays the
// page out once. top: scroll to the top first (a tab switch), so the title is measured where it will be.
// The back button pops in when there's somewhere to go back to and shrinks away when there isn't (it used to vanish).
function setBack(on){const b=$('ab-back');if(!b)return;clearTimeout(b._t);if(on){b.classList.remove('out');b.hidden=false;return}if(b.hidden)return;
  if(RM()){b.hidden=true;return}b.classList.add('out');b._t=setTimeout(()=>{b.hidden=true;b.classList.remove('out')},160)}
function syncShell(id,top){TITLE_ID=id;fitTitle._at=performance.now();$('ab-title').textContent=TABNAMES[id]||'Brew Bench';requestAnimationFrame(fitTitle);setBack(NAVD>=1);{const hw=document.querySelector('.herowrap');if(hw&&hw.classList.contains('on')!==(id==='dial'))hw.classList.toggle('on',id==='dial')}
  document.querySelectorAll('.bottomnav [data-bn]').forEach(b=>b.setAttribute('aria-current',BNGROUP[id]===b.dataset.bn));requestAnimationFrame(movePill);
  if(top===true&&scrollY)window.scrollTo({top:0});watchTitle(id,top==='done');
  updShare(id)}
// The app bar's Share only shows when the page has something to share: a picked origin on the map, a list of recipes.
function updShare(id){id=id||(curSec()||{}).id;
  $('ab-share').hidden=!(['dial','scan','history','log','words','flow','wheel'].includes(id)||(id==='map'&&(()=>{try{return !!SEL}catch(e){return false}})())||(id==='recipes'&&rListed()))}
const SHEETS={explore:[['map','Origins map',Object.keys(ALLO()).length+' origins on an interactive map','#4F8A74','globe'],['variety','Varieties',V.length+' varieties, stories and Geisha types','#B5533C','leaf'],['history','History','Family tree, timeline and a quiz','#8A5A3B','hourglass'],['process','Processes','From washed to thermal shock','#D2A04A','flask'],['tech','Techniques','Every move in the brewing toolbox','#6B8E4E','drop'],['champs','World championships','Every champion, their recipes and gear','#C9964A','trophy'],['flow','From seed to cup','How coffee is made, step by step','#6E8FA8','seedcup'],['words','Coffee words','A bank of '+GLOSSARY.length+' coffee terms','#9A7390','book'],['wheel','Flavour wheel','Name what you taste, then save it with your brews','#C4473F','wheel']],
  more:[['gear','Gear and dials','Grinders, brewers and dial reading','#6E8FA8','cog'],['guide','Guide','Ratio calculator and troubleshooting','#C9964A','book'],['log','Brew log','Your brews, ratings and exports','#6B8E4E','pencil']]};
/* Explore and More are pages, like Brew, Recipes and Scan: tiles grouped by what they're for. */
const HUB={explore:[['Where coffee comes from',['map','variety','process','flow']],['How to brew and taste',['tech','wheel','words']],['The people and the story',['history','champs']]],
  settings:[['Your tools',['gear','guide','log']]]};
// "On this page": buttons that jump to a section of a long page. A target is an element id, or (with @) the start of a
// heading's text, found when tapped so pages that re-render their headings keep working.
// Explore's pictures, solid with a lit side like the gear and brewers (24 box): the colour fills each, a soft white
// facet gives depth and the details are cut out in the colour behind (--icx).
const SXI=(()=>{const w=x=>'<svg class="sxi" viewBox="0 0 24 24" aria-hidden="true">'+x+'</svg>',F=(d,o)=>'<path d="'+d+'" fill="currentColor"'+(o!=null?' fill-opacity="'+o+'"':'')+'/>',
  Lt=(d,o)=>'<path d="'+d+'" style="fill:var(--icl,#fff)" fill-opacity="'+(o||.22)+'"/>',X=(d,wd,o)=>'<path d="'+d+'" fill="none" style="stroke:var(--icx,#FFF8EE)" stroke-width="'+(wd||1.6)+'" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="'+(o==null?.85:o)+'"/>',
  Xf=(d,o)=>'<path d="'+d+'" style="fill:var(--icx,#FFF8EE)" fill-opacity="'+(o==null?.9:o)+'"/>',S=(d,wd)=>'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+(wd||2.2)+'" stroke-linecap="round" stroke-linejoin="round"/>';
  return{globe:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M2.8 12h18.4 M12 2.6c-2.8 2.6-3.8 6-3.8 9.4s1 6.8 3.8 9.4 M12 2.6c2.8 2.6 3.8 6 3.8 9.4s-1 6.8-3.8 9.4 M4.6 7.5h14.8 M4.6 16.5h14.8',1.3,.7)),
  leaf:w(F('M5 20C4 10 10 3.5 20.5 3.5 20.5 14 14 20 5 20z')+Lt('M5 20C4 10 10 3.5 20.5 3.5z',.16)+X('M5 20L15 10 M10.5 14.5h4.5 M12.5 12.5V8.5',1.5)),
  flask:w(F('M9.5 2.5h5v6.2l5.3 9.4a2.4 2.4 0 0 1-2.1 3.6H6.3a2.4 2.4 0 0 1-2.1-3.6l5.3-9.4z',.45)+F('M7 14.5h10l2.8 3.6a2.4 2.4 0 0 1-2.1 3.6H6.3a2.4 2.4 0 0 1-2.1-3.6z')+S('M8 2.5h8',2)+Xf('M10 17.5a1 1 0 1 0 .01 0z M13.6 18.6a.8.8 0 1 0 .01 0z',.8)),
  seedcup:w(F('M4.5 12.5h13v3.2a5.3 5.3 0 0 1-5.3 5.3h-2.4a5.3 5.3 0 0 1-5.3-5.3z')+Lt('M4.5 12.5H11V21H9.8a5.3 5.3 0 0 1-5.3-5.3z',.18)+S('M17.5 13.8h1.3a2.2 2.2 0 0 1 0 4.4h-1.3',1.8)+F('M11 11V7.3C8.4 7.3 7 5.8 7 3.4c2.6 0 4 1.5 4 3.9z M11 7.3c2.6 0 4-1.5 4-3.9-2.6 0-4 1.5-4 3.9z',.85)),
  drop:w(F('M12 2.5c3.4 4.4 6.5 8.3 6.5 12a6.5 6.5 0 0 1-13 0c0-3.7 3.1-7.6 6.5-12z')+Lt('M12 2.5c-3.4 4.4-6.5 8.3-6.5 12A6.5 6.5 0 0 0 12 21z',.16)+X('M8.8 15a3.3 3.3 0 0 0 3.2 3.2',1.6)),
  wheel:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0-8.2 14.3L12 12z',.18)+X('M12 2.6V12l8.1 4.7 M12 12l-8.1 4.7',1.6)+Xf('M12 10a2 2 0 1 0 .01 0z',.9)),
  book:w(F('M4 5a2.5 2.5 0 0 1 2.5-2.5H19v15H6.5A2.5 2.5 0 0 0 4 20z')+F('M4 20a2.5 2.5 0 0 1 2.5-2.5H19v4H6.5A2.5 2.5 0 0 1 4 20z',.55)+Lt('M4 5a2.5 2.5 0 0 1 2.5-2.5H8v15H6.5A2.5 2.5 0 0 0 4 20z',.2)+X('M10.5 7h5 M10.5 10h3.5',1.5)),
  hourglass:w(F('M6 2.5h12v4.2L12 12 6 6.7z')+F('M6 21.5h12v-4.2L12 12l-6 5.3z',.55)+Lt('M6 2.5h6V12L6 6.7z',.2)+Xf('M9 19.2h6l-3-2.6z',.85)+S('M4.5 2.5h15 M4.5 21.5h15',1.8)),
  trophy:w(F('M7 3h10v6a5 5 0 0 1-10 0z')+Lt('M7 3h5v11a5 5 0 0 1-5-5z',.2)+S('M7 5H4.5a3 3 0 0 0 3 4 M17 5h2.5a3 3 0 0 1-3 4',1.8)+F('M11 13.8h2V17h-2z',.8)+F('M8 17h8v4.5H8z')+Xf('M10.5 19h3v1h-3z',.6)),
  compass:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+Xf('M16.2 7.8l-2.8 5.6-5.6 2.8 2.8-5.6z',.95)+F('M12 10.8a1.2 1.2 0 1 0 .01 0z')),
  sprout:w(F('M11 21V12.5h2V21z',.8)+F('M12 13C12 8.6 9 6.5 4 6.5 4 10.9 7 13 12 13z')+F('M12 11c0-4 2.8-6.6 7.5-6.6 0 4-2.8 6.6-7.5 6.6z',.75)+Lt('M12 13C12 8.6 9 6.5 4 6.5z',.2)+S('M7 21h10',1.8)),
  flower:w(F('M12 2c2.8 2.3 2.8 6 0 8.3-2.8-2.3-2.8-6 0-8.3z M22 12c-2.3 2.8-6 2.8-8.3 0 2.3-2.8 6-2.8 8.3 0z M12 22c-2.8-2.3-2.8-6 0-8.3 2.8 2.3 2.8 6 0 8.3z M2 12c2.3-2.8 6-2.8 8.3 0-2.3 2.8-6 2.8-8.3 0z')+F('M12 9.5a2.5 2.5 0 1 0 .01 0z',.6)+Xf('M12 11a1 1 0 1 0 .01 0z',.9)),
  cherry:w(S('M8.5 12c.5-4 3.5-7 8.5-8.5 M15.5 13c-.5-3.5 0-6.5 1.5-9.5',1.8)+F('M8.5 11.5a4 4 0 1 0 .01 0z')+F('M15.5 12.5a4 4 0 1 0 .01 0z',.75)+Xf('M7 14a1 1 0 1 0 .01 0z M14 15a1 1 0 1 0 .01 0z',.7)),
  clipboard:w(F('M5 4.5h14V21H5z')+Lt('M5 4.5h5V21H5z',.18)+F('M9 2.5h6v3.5H9z',.6)+X('M8.5 10.5h7 M8.5 14h7 M8.5 17.5h4.5',1.6)),
  cog:w(F('M12 2.5l1.9 2.4 3-.7.6 3 2.7 1.5-1.3 2.8 1.3 2.8-2.7 1.5-.6 3-3-.7L12 21.5l-1.9-2.4-3 .7-.6-3-2.7-1.5L5.1 12 3.8 9.2l2.7-1.5.6-3 3 .7z')+Xf('M12 8.6a3.4 3.4 0 1 0 .01 0z')),
  cup:w(F('M4 9h12v5a6 6 0 0 1-6 6 6 6 0 0 1-6-6z')+Lt('M4 9h6v11a6 6 0 0 1-6-6z',.2)+S('M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16',1.8)+S('M8.5 3.5v2.5 M11.5 3.5v2.5',1.8)),
  flame:w(F('M12 2.5c1.2 3.6 6 5.8 6 11.5a6 6 0 0 1-12 0c0-2.6 1.3-4.4 2.5-5.6 0 2.4 1.2 3.6 2.5 3.6 0-3.6-1.2-6 1-9.5z')+Lt('M12 2.5c-2.2 3.5-1 5.9-1 9.5-1.3 0-2.5-1.2-2.5-3.6C7.3 9.6 6 11.4 6 14a6 6 0 0 0 6 6z',.18)+Xf('M12 13.5c1.5 1.4 2.5 2.6 2.5 3.8a2.5 2.5 0 0 1-5 0c0-1.2 1-2.4 2.5-3.8z',.75)),
  ship:w(F('M3 14h18l-2.6 5H5.6z')+F('M6 9h12v5H6z',.6)+F('M9 5h6v4H9z',.8)+Xf('M8.5 11h1.2v1.2H8.5z M11.4 11h1.2v1.2h-1.2z M14.3 11h1.2v1.2h-1.2z',.9)+S('M2.5 21.5c1.6-1 3.2-1 4.8 0s3.2 1 4.7 0 3.2-1 4.7 0 3.2 1 4.8 0',1.4)),
  swirl:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M12 12c0-1.4 1.6-2 2.6-1.2 1.6 1.2.8 4-1.6 4.2-3 .2-4.6-2.8-3.4-5.4 1.4-3 5.6-3.6 8-1.2',1.6)),
  snow:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M12 6v12 M6.8 9l10.4 6 M6.8 15l10.4-6 M10.4 6.8L12 8.4l1.6-1.6 M10.4 17.2L12 15.6l1.6 1.6',1.5)),
  medal:w(F('M7 2.5h3.4l2.3 5.6H9.3z M17 2.5h-3.4l-2.3 5.6h3.4z',.6)+F('M12 8.5a6.5 6.5 0 1 0 .01 0z')+Lt('M12 8.5a6.5 6.5 0 0 0 0 13z',.2)+Xf('M12 11.6l1.1 2.2 2.4.3-1.8 1.7.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.7 2.4-.3z',.95)),
  people:w(F('M9 3.5a3.8 3.8 0 1 0 .01 0z')+F('M2.5 20.5c.5-4.4 3.2-7 6.5-7s6 2.6 6.5 7z')+F('M16.5 6a3 3 0 1 0 .01 0z',.55)+F('M15 13.6c3.2-.4 6 1.8 6.5 6.9h-4.6c-.2-2.8-.9-5-1.9-6.9z',.55)),
  scan:w(F('M3.5 8.5A2 2 0 0 1 5.5 6.5h2.2l1.5-2h5.6l1.5 2h2.2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z')+Xf('M12 8.8a4 4 0 1 0 .01 0z',.9)+F('M12 10.8a2 2 0 1 0 .01 0z')),
  bulb:w(F('M12 2.8a6.2 6.2 0 0 0-3.7 11.2c.7.6 1.1 1.3 1.1 2.2h5.2c0-.9.4-1.6 1.1-2.2A6.2 6.2 0 0 0 12 2.8z')+Lt('M12 2.8a6.2 6.2 0 0 0-3.7 11.2c.7.6 1.1 1.3 1.1 2.2H12z',.2)+S('M9.5 19h5 M10.5 21.5h3',2)),
  moon:w(F('M10.55 3.12A9 9 0 1 0 20.88 13.45A7.6 7.6 0 0 1 10.55 3.12z')+Lt('M10.55 3.12A9 9 0 0 0 12 21V13C9.6 10.4 9.4 6.6 10.55 3.12z',.2)),
  half:w(F('M12 2.8a9.2 9.2 0 1 0 .01 0z')+Lt('M12 2.8a9.2 9.2 0 0 0 0 18.4z',.18)+Xf('M12 5.4a6.6 6.6 0 0 1 0 13.2z',.9)),
  bell:w(F('M12 2.8a6.2 6.2 0 0 1 6.2 6.2v4.3l1.7 2.7a.9.9 0 0 1-.8 1.4H4.9a.9.9 0 0 1-.8-1.4l1.7-2.7V9A6.2 6.2 0 0 1 12 2.8z')+Lt('M12 2.8A6.2 6.2 0 0 0 5.8 9v4.3L4.1 16a.9.9 0 0 0 .8 1.4H12z',.2)+F('M9.4 18.6h5.2a2.6 2.6 0 0 1-5.2 0z')),
  phone:w(F('M7.6 2.5h8.8a2.1 2.1 0 0 1 2.1 2.1v14.8a2.1 2.1 0 0 1-2.1 2.1H7.6a2.1 2.1 0 0 1-2.1-2.1V4.6a2.1 2.1 0 0 1 2.1-2.1z')+Lt('M7.6 2.5H12v19H7.6a2.1 2.1 0 0 1-2.1-2.1V4.6a2.1 2.1 0 0 1 2.1-2.1z',.2)+Xf('M8 5.2h8v11H8z',.85)+Xf('M10.8 18.2h2.4v1.3h-2.4z',.9)),
  flag:w(F('M4.8 2.8h2v18.7h-2z')+F('M6.8 3.8h12l-2.6 4.6 2.6 4.6h-12z')+Lt('M6.8 3.8h6v9.2h-6z',.2)),
  info:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+Xf('M10.7 10.2h2.6v7.3h-2.6z')+Xf('M12 5.6a1.6 1.6 0 1 0 .01 0z')),
  trash:w(F('M5 7h14l-1.2 12.8a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8z')+Lt('M5 7h7v14.6H8.2a2 2 0 0 1-2-1.8z',.2)+F('M3.5 4.4h17v2.2h-17z')+F('M9.5 2.4h5v2h-5z')+X('M10 10.5v7.5 M14 10.5v7.5',1.5)),
  sliders:w(S('M3.5 7.5h17 M3.5 16.5h17',2)+F('M8.5 4.4a3.1 3.1 0 1 0 .01 0z')+F('M15.5 13.4a3.1 3.1 0 1 0 .01 0z')+Xf('M8.5 6.3a1.2 1.2 0 1 0 .01 0z M15.5 15.3a1.2 1.2 0 1 0 .01 0z',.9)),
  motion:w(F('M4.2 5.8h10a1.7 1.7 0 0 1 0 3.4h-10a1.7 1.7 0 0 1 0-3.4z')+F('M7.5 10.3h12.3a1.7 1.7 0 0 1 0 3.4H7.5a1.7 1.7 0 0 1 0-3.4z',.7)+F('M4.2 14.8h7.3a1.7 1.7 0 0 1 0 3.4H4.2a1.7 1.7 0 0 1 0-3.4z',.45)),
  palette:w(F('M12 2.8c5.2 0 9.2 3.6 9.2 8.1 0 3-2.3 4.5-4.6 4.5h-1.9a1.8 1.8 0 0 0-1.3 3.1c1 1 .3 2.7-1.4 2.7C6.8 21.2 2.8 17 2.8 12S6.8 2.8 12 2.8z')+Lt('M12 2.8C6.8 2.8 2.8 7 2.8 12s4 9.2 9.2 9.2z',.18)+Xf('M7.3 10.1a1.5 1.5 0 1 0 .01 0z M10.8 6.4a1.5 1.5 0 1 0 .01 0z M15.6 7.2a1.5 1.5 0 1 0 .01 0z M7.8 14.7a1.5 1.5 0 1 0 .01 0z')),
  download:w(F('M3 14h5l1.5 2.6h5L16 14h5v5.2a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 19.2z')+Lt('M3 14h5l1.5 2.6H12v4.8H5.2A2.2 2.2 0 0 1 3 19.2z',.2)+F('M10.7 2.8h2.6v6.6h3.2L12 14.2 7.5 9.4h3.2z')),
  pencil:w('<g transform="rotate(45 12 12)">'+F('M10 1.8h4v15.6l-2 3.8-2-3.8z')+Lt('M10 1.8h2v19.4l-2-3.8z',.22)+Xf('M10 5h4v1.4h-4z',.85)+'</g>'),
  bag:w(F('M6 7.5h12l1 12.6a1.5 1.5 0 0 1-1.5 1.6h-11A1.5 1.5 0 0 1 5 20.1z')+Lt('M6 7.5h6v14.2H6.5A1.5 1.5 0 0 1 5 20.1z',.2)+F('M7 2.8h10l1 3.7H6z',.7)+X('M9.4 12.2c1.6 1.3 3.6 1.3 5.2 0',1.6)),
  thermo:w(F('M9.5 4.6a2.5 2.5 0 0 1 5 0v8.5a4.7 4.7 0 1 1-5 0z')+Lt('M12 2.1a2.5 2.5 0 0 0-2.5 2.5v8.5A4.7 4.7 0 0 0 12 21.8z',.2)+X('M12 6.2v9.6',1.8)),
  // A coffee scale with a cup on its plate: the cup and its handle, the plate, and the body with its display and button
  // cut out.
  scale:w(F('M7.6 2.8h8.8v3.6a3.4 3.4 0 0 1-3.4 3.4h-2A3.4 3.4 0 0 1 7.6 6.4z',.8)+S('M16.4 4.2h.9a1.6 1.6 0 0 1 0 3.2h-1.1',1.5)+F('M2.6 10.9h18.8v2H2.6z')+
    F('M4.6 14.2h14.8a2.2 2.2 0 0 1 2.2 2.2v2.6a2.2 2.2 0 0 1-2.2 2.2H4.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z')+Lt('M4.6 14.2H12v7H4.6a2.2 2.2 0 0 1-2.2-2.2v-2.6a2.2 2.2 0 0 1 2.2-2.2z',.2)+Xf('M5.6 16.3h6.4v2.8H5.6z')+Xf('M17.4 16.6a1.2 1.2 0 1 0 .01 0z')),
  gauge:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M12 5v1.6 M5 12h1.6 M19 12h-1.6 M7 7l1.1 1.1',1.5)+X('M12 12l4.3-4.3',2.4)+Xf('M12 10.2a1.8 1.8 0 1 0 .01 0z')),
  bookmark:w(F('M6.6 2.8h10.8a1.1 1.1 0 0 1 1.1 1.1v16.8a.6.6 0 0 1-.95.5L12 17.1l-5.55 4.1a.6.6 0 0 1-.95-.5V3.9a1.1 1.1 0 0 1 1.1-1.1z')+Lt('M6.6 2.8H12v14.3l-5.55 4.1a.6.6 0 0 1-.95-.5V3.9a1.1 1.1 0 0 1 1.1-1.1z',.2)),
  person:w(F('M12 2.8a4.2 4.2 0 1 0 .01 0z')+Lt('M12 2.8a4.2 4.2 0 0 0 0 8.4z',.2)+F('M4.2 21.2c.6-4.8 3.7-7.5 7.8-7.5s7.2 2.7 7.8 7.5z')),
  store:w(F('M4.5 10.5h15v9.3a1.2 1.2 0 0 1-1.2 1.2H5.7a1.2 1.2 0 0 1-1.2-1.2z')+Lt('M4.5 10.5H12V21H5.7a1.2 1.2 0 0 1-1.2-1.2z',.2)+F('M5.6 3.5h12.8l2.3 5.6a2.3 2.3 0 0 1-4.3 1.4 2.4 2.4 0 0 1-4.4 0 2.4 2.4 0 0 1-4.4 0 2.3 2.3 0 0 1-4.3-1.4z',.75)+Xf('M9.8 15h4.4v6H9.8z',.9)),
  camera:w(F('M4.6 7.3h3l1.6-2.3h5.6l1.6 2.3h3a1.6 1.6 0 0 1 1.6 1.6v9.6a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 18.5V8.9a1.6 1.6 0 0 1 1.6-1.6z')+Lt('M4.6 7.3H12v12.8H4.6A1.6 1.6 0 0 1 3 18.5V8.9a1.6 1.6 0 0 1 1.6-1.6z',.2)+Xf('M12 9.6a3.9 3.9 0 1 0 .01 0z')+F('M12 11.4a2.1 2.1 0 1 0 .01 0z')),
  image:w(F('M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z')+Lt('M5 4h7v16H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',.2)+Xf('M5 17.5l4.5-5 3.4 3.4 2.3-2.4 3.8 4z',.9)+Xf('M15.5 7.2a1.7 1.7 0 1 0 .01 0z',.9)),
  calendar:w(F('M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z')+Lt('M5 5h7v16H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',.2)+Xf('M3 9.6h18v1.4H3z',.85)+F('M7 2.8h2.2v4.4H7z M14.8 2.8H17v4.4h-2.2z')+Xf('M7 13.5h3v3H7z',.9)),
  share:w(F('M3 13h4v5.4h10V13h4v6.2a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 19.2z')+Lt('M3 13h4v5.4h5V21H4.8A1.8 1.8 0 0 1 3 19.2z',.2)+F('M10.7 16.2V7.4H7.5L12 2.6l4.5 4.8h-3.2v8.8z')),
  sortd:w(F('M3.5 5.5h11a1.3 1.3 0 0 1 0 2.6h-11a1.3 1.3 0 0 1 0-2.6z')+F('M3.5 10.7h8a1.3 1.3 0 0 1 0 2.6h-8a1.3 1.3 0 0 1 0-2.6z',.75)+F('M3.5 15.9h5a1.3 1.3 0 0 1 0 2.6h-5a1.3 1.3 0 0 1 0-2.6z',.5)+F('M16.9 4.5h2.2v10.3h2.6L18 19.5l-3.7-4.7h2.6z')),
  sweet:w(F('M12 2.8c3.5 4.4 6 7.8 6 10.8a6 6 0 0 1-12 0c0-3 2.5-6.4 6-10.8z')+Lt('M12 2.8C8.5 7.2 6 10.6 6 13.6a6 6 0 0 0 6 6z',.2)+X('M9.2 14.2a2.9 2.9 0 0 0 2.4 2.7',1.5,.7)),
  acid:w(F('M12 2.5l2.4 6.3 6.6 2.2-6.6 2.2L12 19.5l-2.4-6.3L3 11l6.6-2.2z')+Lt('M12 2.5v17l-2.4-6.3L3 11l6.6-2.2z',.2)+F('M18.6 15.2l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',.7)),
  body:w(F('M12 3a9 9 0 1 0 .01 0z')+Lt('M12 3a9 9 0 0 0 0 18z',.18)+Xf('M12 8.2a3.8 3.8 0 1 0 .01 0z',.9)),
  clar:w(F('M12 2.5l7.5 9.5-7.5 9.5L4.5 12z')+Lt('M12 2.5v19L4.5 12z',.2)+Xf('M12 8l3.2 4-3.2 4-3.2-4z',.85)),
  bitt:w(F('M6.5 3.5h11l-1.3 8.6a4.3 4.3 0 0 1-8.4 0z')+Lt('M6.5 3.5H12v12.9a4.3 4.3 0 0 1-4.2-4.3z',.2)+F('M11 16.2h2v3.4h-2z')+F('M8 19.3h8v1.9H8z')),
  bars:w(F('M4 13h3.6v7.5H4z',.55)+F('M10.2 8h3.6v12.5h-3.6z',.8)+F('M16.4 3.5H20v17h-3.6z')+Lt('M16.4 3.5h1.8v17h-1.8z M10.2 8H12v12.5h-1.8z',.2)),
  clock:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M12 6.8V12l3.6 2.2',2.2)),
  grid:w(F('M4.5 3.8h5.4a.7.7 0 0 1 .7.7v5.4a.7.7 0 0 1-.7.7H4.5a.7.7 0 0 1-.7-.7V4.5a.7.7 0 0 1 .7-.7z M14.1 3.8h5.4a.7.7 0 0 1 .7.7v5.4a.7.7 0 0 1-.7.7h-5.4a.7.7 0 0 1-.7-.7V4.5a.7.7 0 0 1 .7-.7z M4.5 13.4h5.4a.7.7 0 0 1 .7.7v5.4a.7.7 0 0 1-.7.7H4.5a.7.7 0 0 1-.7-.7v-5.4a.7.7 0 0 1 .7-.7z')+F('M14.1 13.4h5.4a.7.7 0 0 1 .7.7v5.4a.7.7 0 0 1-.7.7h-5.4a.7.7 0 0 1-.7-.7v-5.4a.7.7 0 0 1 .7-.7z',.55)),
  crown:w(F('M3 7.5l4.6 4.2L12 4.5l4.4 7.2L21 7.5l-1.9 10.3H4.9z')+Lt('M3 7.5l4.6 4.2L12 4.5v13.3H4.9z',.2)+F('M4.9 18.8h14.2v2.2H4.9z')+Xf('M12 12.3a1.5 1.5 0 1 0 .01 0z',.85)),
  columns:w(F('M12 2.5l9.5 5v1.8h-19V7.5z')+Lt('M12 2.5v6.8H2.5V7.5z',.2)+F('M4.5 10.8h2.6v7.4H4.5z M10.7 10.8h2.6v7.4h-2.6z M16.9 10.8h2.6v7.4h-2.6z',.8)+F('M2.5 19.4h19v2.1h-19z')),
  goat:w(S('M8.6 7.5C7 5.8 5.4 4.8 3.4 4.6 M15.4 7.5c1.6-1.7 3.2-2.7 5.2-2.9',2)+F('M12 5.5c3 0 4.6 2.6 4.6 5.9v3.4c0 3.2-2 5.7-4.6 5.7s-4.6-2.5-4.6-5.7v-3.4c0-3.3 1.6-5.9 4.6-5.9z')+Lt('M12 5.5c-3 0-4.6 2.6-4.6 5.9v3.4c0 3.2 2 5.7 4.6 5.7z',.2)+F('M4.2 9.6l3.4 1.2-.3 2-3.2-1.4z M19.8 9.6l-3.4 1.2.3 2 3.2-1.4z',.8)+Xf('M9.8 11a1 1 0 1 0 .01 0z M14.2 11a1 1 0 1 0 .01 0z')+F('M10.6 20.3l1.4 2.2 1.4-2.2z',.8)),
  suitcase:w(S('M9 7V4.8a1.3 1.3 0 0 1 1.3-1.3h3.4A1.3 1.3 0 0 1 15 4.8V7',1.9)+F('M4.8 7h14.4a1.8 1.8 0 0 1 1.8 1.8v10.4a1.8 1.8 0 0 1-1.8 1.8H4.8A1.8 1.8 0 0 1 3 19.2V8.8A1.8 1.8 0 0 1 4.8 7z')+Lt('M4.8 7H12v14H4.8A1.8 1.8 0 0 1 3 19.2V8.8A1.8 1.8 0 0 1 4.8 7z',.2)+X('M8 7.5v13 M16 7.5v13',1.5)),
  bridge:w(F('M2 9.5h20v2.6H2z')+Lt('M2 9.5h10v2.6H2z',.2)+F('M4 12.1h2.4v8.4H4z M17.6 12.1H20v8.4h-2.4z',.85)+F('M6.4 12.1h11.2v2.2c-2.5.4-4 2-4.4 4.6h-2.4c-.4-2.6-1.9-4.2-4.4-4.6z',.6)+S('M3 9.5C6 6 9 4.5 12 4.5s6 1.5 9 5',1.6)),
  yinyang:w(F('M12 2.8a9.2 9.2 0 1 0 .01 0z')+Xf('M12 2.8a9.2 9.2 0 0 1 0 18.4 4.6 4.6 0 0 1 0-9.2 4.6 4.6 0 0 0 0-9.2z',.9)+Xf('M12 6.2a1.4 1.4 0 1 0 .01 0z',.9)+F('M12 15a1.4 1.4 0 1 0 .01 0z')),
  lion:w(F('M12 2.3l2 1.9 2.7-.6.9 2.6 2.6.9-.6 2.7 1.9 2-1.9 2 .6 2.7-2.6.9-.9 2.6-2.7-.6-2 1.9-2-1.9-2.7.6-.9-2.6-2.6-.9.6-2.7-1.9-2 1.9-2-.6-2.7 2.6-.9.9-2.6 2.7.6z',.6)+F('M12 6.6c3 0 5 2.2 5 5.3 0 3.3-2.2 5.6-5 5.6s-5-2.3-5-5.6c0-3.1 2-5.3 5-5.3z')+Lt('M12 6.6c-3 0-5 2.2-5 5.3 0 3.3 2.2 5.6 5 5.6z',.2)+Xf('M10 10.6a.9.9 0 1 0 .01 0z M14 10.6a.9.9 0 1 0 .01 0z M10.8 13.6h2.4L12 15z')),
  owl:w(F('M6 4.5l2.6 2.2h6.8L18 4.5v9.3c0 4-2.7 7.2-6 7.2s-6-3.2-6-7.2z')+Lt('M6 4.5l2.6 2.2H12V21c-3.3 0-6-3.2-6-7.2z',.2)+Xf('M9.3 9a2.3 2.3 0 1 0 .01 0z M14.7 9a2.3 2.3 0 1 0 .01 0z')+F('M9.3 10.5a.9.9 0 1 0 .01 0z M14.7 10.5a.9.9 0 1 0 .01 0z')+Xf('M11 13.6h2L12 15.4z',.85)),
  stopwatch:w(F('M10.3 1.8h3.4v2.4h-3.4z')+F('M12 5a8 8 0 1 0 .01 0z')+Lt('M12 5a8 8 0 0 0 0 16z',.18)+F('M17.6 5.6l1.6-1.6 1.5 1.5-1.6 1.6z',.8)+X('M12 9v4.3l2.8 1.7',2)),
  lens:w(F('M10 2.8a7.2 7.2 0 1 0 .01 0z')+Lt('M10 2.8a7.2 7.2 0 0 0 0 14.4z',.2)+Xf('M10 5.6a4.4 4.4 0 1 0 .01 0z',.8)+F('M14.6 15.8l1.6-1.6 5.3 5.3a1.1 1.1 0 0 1 0 1.6 1.1 1.1 0 0 1-1.6 0z')),
  heart:w(F('M12 20.6S3 15.3 3 8.9A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 9 2.3c0 6.4-9 11.7-9 11.7z')+Lt('M12 20.6S3 15.3 3 8.9A4.6 4.6 0 0 1 12 6.6z',.2)),
  repeat:w(S('M4.5 12V9.6A3.4 3.4 0 0 1 7.9 6.2h9.6 M19.5 12v2.4a3.4 3.4 0 0 1-3.4 3.4H6.5',2.6)+F('M16 2.6l4.6 3.6L16 9.8z M8 14.2l-4.6 3.6L8 21.4z')),
  house:w(F('M12 3l9 7.6v.9h-2.2v8.6a1.4 1.4 0 0 1-1.4 1.4H6.6a1.4 1.4 0 0 1-1.4-1.4v-8.6H3v-.9z')+Lt('M12 3v18.5H6.6a1.4 1.4 0 0 1-1.4-1.4v-8.6H3v-.9z',.2)+Xf('M10 14.2h4v7.3h-4z',.9)),
  toolbox:w(S('M9 8V5.6a1.2 1.2 0 0 1 1.2-1.2h3.6A1.2 1.2 0 0 1 15 5.6V8',1.9)+F('M4.6 8h14.8a1.6 1.6 0 0 1 1.6 1.6v9.8a1.6 1.6 0 0 1-1.6 1.6H4.6A1.6 1.6 0 0 1 3 19.4V9.6A1.6 1.6 0 0 1 4.6 8z')+Lt('M4.6 8H12v13H4.6A1.6 1.6 0 0 1 3 19.4V9.6A1.6 1.6 0 0 1 4.6 8z',.2)+Xf('M3 12.8h18v1.4H3z',.8)+F('M10.6 12h2.8v3h-2.8z')),
  wrench:w('<g transform="rotate(45 12 12)">'+F('M10.6 9h2.8v11.2a1.4 1.4 0 0 1-2.8 0z')+F('M8.2 2.8a4.8 4.8 0 0 0 1.6 6.6h4.4a4.8 4.8 0 0 0 1.6-6.6v3.2l-2 1.2h-3.6l-2-1.2z')+Lt('M10.6 9H12v12.6a1.4 1.4 0 0 1-1.4-1.4z',.2)+'</g>'),
  cube:w(F('M12 2.6l8.4 4.6v9.6L12 21.4l-8.4-4.6V7.2z')+Lt('M3.6 7.2L12 11.8v9.6l-8.4-4.6z',.28)+F('M12 2.6l8.4 4.6L12 11.8 3.6 7.2z',.55)+Xf('M7.2 8.4l1.6-.9 1.6.9-1.6.9z',.7)),
  party:w(F('M3.2 20.8l4.4-12.4 8 8z')+Lt('M3.2 20.8l4.4-12.4 3.6 3.6z',.2)+F('M14.4 3.2l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1z M19.4 10.4l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z',.8)+S('M11 6.5c.8-1.2.6-2.6-.4-3.6 M17.5 13c1.2-.8 2.6-.6 3.6.4',1.6)),
  volcano:w(F('M2 21l5.4-9.6h9.2L22 21z')+Lt('M2 21l5.4-9.6H12V21z',.2)+Xf('M9.3 11.4h5.4l-1.4 3-1.3-1.6-1.3 1.6z',.85)+F('M10 3.2a2.3 2.3 0 0 1 4 0 2.1 2.1 0 0 1 1.6 3.8 2.3 2.3 0 0 1-3.6 2 2.3 2.3 0 0 1-3.6-2A2.1 2.1 0 0 1 10 3.2z',.55)),
  tv:w(S('M8.5 2.8L12 6.4l3.5-3.6',1.8)+F('M4.6 6.4h14.8a1.8 1.8 0 0 1 1.8 1.8v10a1.8 1.8 0 0 1-1.8 1.8H4.6a1.8 1.8 0 0 1-1.8-1.8v-10a1.8 1.8 0 0 1 1.8-1.8z')+Lt('M4.6 6.4H12V20H4.6a1.8 1.8 0 0 1-1.8-1.8v-10a1.8 1.8 0 0 1 1.8-1.8z',.2)+Xf('M5.4 9h10.4v8.4H5.4z',.85)+F('M17.8 9.4h1.4v1.4h-1.4z M17.8 12h1.4v1.4h-1.4z',.7)+F('M7 20h10v1.5H7z',.8)),
  mountain:w(F('M1.8 20.5L9 7.2l4.3 7.4 2.4-3.6 6.5 9.5z')+Lt('M1.8 20.5L9 7.2v13.3z',.22)+Xf('M7.2 10.6L9 7.2l1.9 3.3-1 .9-.9-.9-.9.9z',.9)),
  map:w(F('M2.8 6.4L8.6 4l6.8 2.6L21.2 4.2v13.4l-5.8 2.4-6.8-2.6-5.8 2.4z')+Lt('M2.8 6.4L8.6 4v13.4l-5.8 2.4z',.22)+F('M8.6 4v13.4l6.8 2.6V6.6z',.75)),
  flake:w(S('M12 2.6v18.8 M3.86 7.3l16.28 9.4 M3.86 16.7l16.28-9.4',2.4)+S('M9.3 4.4L12 7.1l2.7-2.7 M9.3 19.6L12 16.9l2.7 2.7 M3.6 10.4l3.7-1-1-3.7 M20.4 13.6l-3.7 1 1 3.7 M3.6 13.6l3.7 1-1 3.7 M20.4 10.4l-3.7-1 1-3.7',1.9)+F('M12 9.5a2.5 2.5 0 1 0 .01 0z')),
  // A pour-over dripper on its cup: the cone with two ribs cut in, its ring and the cup below.
  dripper:w(F('M3.5 4.5h17l-5.4 9.3H8.9z')+Lt('M3.5 4.5H12v9.3H8.9z',.2)+X('M9.6 7.3l1.4 3.6 M14.4 7.3l-1.4 3.6',1.4,.85)+F('M7.2 15.2h9.6v1.9H7.2z')+F('M8.4 18.4h7.2l-.7 2.6H9.1z',.7)),
  // A price tag with its hole cut out (a roastery).
  tag:w(F('M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8a1.4 1.4 0 0 1 0 2l-7 7a1.4 1.4 0 0 1-2 0z')+Lt('M3.5 12.5V4.5a1 1 0 0 1 1-1H9v14.5z',.2)+Xf('M8 6.4a1.6 1.6 0 1 0 .01 0z')),
  pin:w(F('M12 2.5a7 7 0 0 1 7 7c0 5.3-7 12-7 12s-7-6.7-7-12a7 7 0 0 1 7-7z')+Lt('M12 2.5a7 7 0 0 0-7 7c0 5.3 7 12 7 12z',.2)+Xf('M12 6.8a2.7 2.7 0 1 0 .01 0z')),
  bean:w('<g transform="rotate(30 12 12)">'+F('M12 2.6c4.1 0 6.6 4.3 6.6 9.4s-2.5 9.4-6.6 9.4-6.6-4.3-6.6-9.4 2.5-9.4 6.6-9.4z')+Lt('M12 2.6c-4.1 0-6.6 4.3-6.6 9.4s2.5 9.4 6.6 9.4z',.18)+X('M12.7 3.2c-2.4 2.6-.4 5.6-1.3 8.8s1.3 5.9-.6 8.8',1.6)+'</g>'),
  funnel:w(F('M3.5 5h17l-6.5 7.5v6l-4 2.5v-8.5z')+Lt('M3.5 5H12v16l-2-1.5V12.5z',.18)),
  star:w(F('M12 2.8l2.8 5.7 6.3.9-4.6 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z')+Lt('M12 2.8V17l-5.6 3 1.1-6.2L2.9 9.4l6.3-.9z',.18)),
  target:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z',.35)+F('M12 6.5a5.5 5.5 0 1 0 .01 0z',.7)+F('M12 10a2 2 0 1 0 .01 0z')),
  outward:w(F('M12 9a3 3 0 1 0 .01 0z')+S('M12 5V2.8 M12 19v2.2 M5 12H2.8 M19 12h2.2 M7 7L5.4 5.4 M17 17l1.6 1.6 M17 7l1.6-1.6 M7 17l-1.6 1.6',2)+F('M12 2l-1.8 2.4h3.6z M12 22l1.8-2.4h-3.6z M2 12l2.4 1.8v-3.6z M22 12l-2.4-1.8v3.6z')),
  check:w(F('M12 2.5a9.5 9.5 0 1 0 .01 0z')+Lt('M12 2.5a9.5 9.5 0 0 0 0 19z',.16)+X('M7.5 12.3l3 3 6-6.3',2.4,1)),
  sun:w(F('M12 7a5 5 0 1 0 .01 0z')+Lt('M12 7a5 5 0 0 0 0 10z',.2)+S('M12 2v2.4 M12 19.6V22 M2 12h2.4 M19.6 12H22 M4.9 4.9l1.7 1.7 M17.4 17.4l1.7 1.7 M4.9 19.1l1.7-1.7 M17.4 6.6l1.7-1.7',2))}})();
// Template slots for solid icons: a slot marked lt-ic or sx-ri becomes the icon itself (its button sizes a direct svg); others hold it.
document.querySelectorAll('[data-sxi]').forEach(e=>{const x=SXI[e.dataset.sxi];if(!x)return;if(e.matches('.lt-ic,.sx-ri'))e.outerHTML=x;else e.innerHTML=x});
const JUMPS={history:[['@The coffee family tree','Family tree'],['@The coffee species','Species'],['@Timeline','Timeline'],['@People who','People']],
  guide:[['@Ratio calculator','Ratio calculator'],['@What does it taste like','Fix the taste'],['@The bloom','Bloom'],['@Extraction levers','Extraction'],['@Grinders and brewers','Grinders and brewers'],['@Troubleshoot','Troubleshoot']],
  champs:[['ch-next','Next finals'],['ch-about','The competitions'],['@Timeline','Every champion']],
  scan:[['scan-drop','Scan'],['@Coffee profile','Profile'],['@Coffee details','Details']],
  settings:[['@Appearance','Appearance'],['@App','App'],['@Reminders','Reminders'],['@Your data','Your data'],['@About','About']]};
// Drawn as the app's tab strip: each part a round icon, the one you are on showing its name.
const JICO={'Family tree':ICO.leaf,'Species':FICO.sprout,'Timeline':ICO.hourglass,'People':ICO.text,'Quiz':ICO.bulb,'Ratio calculator':ICO.drop,'Fix the taste':FICO.cup,'Bloom':FICO.flower,'Extraction':ICO.flask,'Grinders and brewers':ICO.cog,'Troubleshoot':ICO.bulb,
  'Coffee details':ICO.clipboard,'Details':ICO.clipboard,'Scan':'M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z M12 9.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7z','Profile':ICO.wheel,'Next finals':ICO.hourglass,'The competitions':ICO.trophy,'Every champion':'M8.5 3l2.2 5.4 M15.5 3l-2.2 5.4 M7 3h3 M14 3h3 M12 21a6 6 0 1 0 0-12a6 6 0 1 0 0 12z M12 12.2l.95 1.95 2.15.3-1.55 1.5.37 2.13L12 17.05l-1.92 1.03.37-2.13-1.55-1.5 2.15-.3z','Appearance':ICO.palette,'App':ICO.phone,'Reminders':ICO.bell,'Your data':ICO.download,'About':ICO.info};
for(const [sec,items] of Object.entries(JUMPS)){const s=$(sec);if(!s)continue;const at=s.querySelector('.lede')||s.querySelector('h2');
  at.insertAdjacentHTML('afterend','<div class="jumpband"><div class="seg scrollrow ntab jumpnav" role="navigation" aria-label="On this page">'+items.map(([t,n],i)=>'<button type="button" data-jump="'+esc(t)+'" aria-pressed="'+(i===0)+'" aria-label="'+esc(n)+'">'+(SXI[{'Family tree':'leaf','Species':'sprout','Timeline':'hourglass','People':'people','Quiz':'bulb','Ratio calculator':'drop','Fix the taste':'cup','Bloom':'flower','Extraction':'flask','Grinders and brewers':'cog','Troubleshoot':'bulb','Coffee details':'clipboard','Details':'clipboard','Scan':'scan','Profile':'wheel','Next finals':'hourglass','The competitions':'trophy','Every champion':'medal','Appearance':'palette','App':'phone','Reminders':'bell','Your data':'download','About':'info'}[n]]||'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(JICO[n]||ICO.info)+'"/></svg>')+'<span>'+esc(n)+'</span></button>').join('')+'</div></div>')}
document.addEventListener('click',e=>{const b=e.target.closest('[data-jump]');if(!b)return;const t=b.dataset.jump,sec=b.closest('section');
  b.parentElement.querySelectorAll('[data-jump]').forEach(x=>x.setAttribute('aria-pressed',x===b));
  const el=t[0]==='@'?[...sec.querySelectorAll('h2,h3')].find(h=>h.offsetParent&&h.textContent.trim().startsWith(t.slice(1))):$(t);
  if(!el){toast('Nothing to show there yet');return}el.style.scrollMarginTop=(b.parentElement.closest('#map')?96:170)+'px';el.scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'})});
const hubItem=k=>[...SHEETS.explore,...SHEETS.more].find(x=>x[0]===k);
// No count badges on cards (Recipes, Explore and the rest): the number shows once you open the section.
// A row in a grouped list: its icon in a solid square of its colour, the name and what's inside, and an arrow.
const HC_ARR='<svg class="hc-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
// Each place is a bold tile in its own colour, its icon drawn large and faint across the corner.
// Tiles as a coffee shelf: a checkerboard of espresso and frosted cream, and a lone tile at the end of a group in honey.
// Explore's parts as the Beans page's coffee cards: rows you swipe under a heading, each part an espresso card in its own
// roast with a cream plate on top holding its line icon, a frosted tag, its name and a round arrow.
const HUB_TAG={map:'Atlas',variety:'Plants',process:'At the farm',flow:'The journey',tech:'Brewing',wheel:'Tasting',words:'Glossary',history:'The story',champs:'The people'};
const HUB_ROAST=['52%','40%','60%','34%'];
const xIco=k=>SXI[k==='map'?'globe':k==='variety'?'leaf':k==='process'?'flask':k==='flow'?'seedcup':k==='tech'?'drop':k==='wheel'?'wheel':k==='words'?'book':k==='history'?'hourglass':'trophy'];
const hubCard=(k,i)=>{const [,n]=hubItem(k);return '<button type="button" class="hubcard xcard2" data-go="'+k+'" style="--rc:'+HUB_ROAST[i%HUB_ROAST.length]+'"><span class="xc-pl">'+xIco(k)+'</span><span class="xc-foot"><span class="xc-tag">'+HUB_TAG[k]+'</span><span class="xc-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span></span><b class="xc-n">'+n+'</b></button>'};
// The strip of Explore's parts, as the Beans page's tabs: Explore itself and each part as a round icon; the one you are
// on shows its name. A tap opens that page. It sits on Explore and at the top of each of its pages.
const XPARTS=['map','variety','process','flow','tech','wheel','words','history','champs'];
const xStrip=cur=>'<div class="seg scrollrow ntab xtabs" role="group" aria-label="Explore">'+[['explore','Explore']].concat(XPARTS.map(k=>[k,hubItem(k)[1]])).map(([k,n])=>'<button type="button" data-xt="'+k+'" aria-pressed="'+(k===cur)+'" aria-label="'+esc(n)+'">'+(k==='explore'?SXI.compass:xIco(k))+'<span>'+esc(n)+'</span></button>').join('')+'</div>';
function xStrips(){for(const k of XPARTS){const sec=$(k);if(!sec||sec.querySelector(':scope>.xtabs'))continue;const h=sec.querySelector(':scope>h2');if(!h)continue;h.insertAdjacentHTML('afterend',xStrip(k))}}
try{xStrips()}catch(e){}
document.addEventListener('click',e=>{const b=e.target.closest('.xtabs [data-xt]');if(!b)return;if(b.getAttribute('aria-pressed')==='true')return;showTab(b.dataset.xt)});

function renderExplore(){const day=Math.floor(Date.now()/864e5),w=GLOSSARY[day%GLOSSARY.length];
  xStrips();if(setHTML($('explore-in'),todayCard(day,w,window.BEANS_OK?cabinetDayHTML():'')+
    HUB.explore.map(([h,ks],g)=>'<h3 class="xrow-h">'+h+'</h3><div class="hubgrid xrow">'+ks.map((k,i)=>hubCard(k,i+g)).join('')+'</div>').join('')))if(window.BEANS_OK)hydrateImgs($('explore-in'))}
/* ---------- Settings: the app's look, name and your data ---------- */
// Vibes: whole palettes, light and dark (their colours live in the styles; these are for the previews). VIBES_ALL also
// holds the retired ones: tools/gen-app-icons.py keeps their home-screen icons, so a phone showing one keeps a way in.
const VIBES_ALL=[["roastery","Roastery","The house look: espresso, cream and caramel",{"paper":"#F5EDE2","surface":"#FFFBF5","surface2":"#EBDFCE","ink":"#22190F","cherry":"#8B4A22","honey":"#C9823F","leaf":"#4F8A3C"},{"paper":"#16110E","surface":"#211A16","surface2":"#2C231E","ink":"#F1E7DA","cherry":"#EBA868","honey":"#EBA868","leaf":"#A9CF7E"}],["oat","Oat latte","Soft, milky and calm",{"paper":"#F6F0E8","surface":"#FFFCF7","surface2":"#EDE3D6","ink":"#3A3029","cherry":"#855735","honey":"#B98A3E","leaf":"#5F7F49"},{"paper":"#2F2A26","surface":"#3C3631","surface2":"#4A433D","ink":"#F5EFE8","cherry":"#E9C29E","honey":"#EDCB91","leaf":"#BCD1A6"}],["matcha","Matcha café","Fresh greens, easy on the eyes",{"paper":"#F1F5EB","surface":"#FCFEF8","surface2":"#E1E9D4","ink":"#24301D","cherry":"#3F6E2E","honey":"#9C7A26","leaf":"#4E7A3A"},{"paper":"#0D2216","surface":"#143020","surface2":"#1C3F2B","ink":"#E6F4E3","cherry":"#9FDB82","honey":"#E3CF7C","leaf":"#9FDB82"}],["blossom","Coffee blossom","Pink like the flowers on the tree",{"paper":"#FBF3F3","surface":"#FFFBFB","surface2":"#F4E0E2","ink":"#3D2328","cherry":"#A8324F","honey":"#B47E3A","leaf":"#5E8A5A"},{"paper":"#2A0D1D","surface":"#3A1429","surface2":"#4B1D36","ink":"#FCE9F0","cherry":"#FF93B6","honey":"#F3C98A","leaf":"#B4DDA8"}],["nordic","Nordic roast","Cool, light and minimal",{"paper":"#F3F6F8","surface":"#FFFFFF","surface2":"#E5EBF0","ink":"#1E2833","cherry":"#2C5A80","honey":"#9A7A3A","leaf":"#4F7C69"},{"paper":"#0A1A2E","surface":"#11253F","surface2":"#19324F","ink":"#E5EEF8","cherry":"#8FC4F2","honey":"#E3C68D","leaf":"#93D1B8"}],["desert","Desert mocha","Sand and terracotta, Yemen at dusk",{"paper":"#F8F0E3","surface":"#FFFAF1","surface2":"#EEDEC6","ink":"#3A2618","cherry":"#9A4522","honey":"#B87E25","leaf":"#6E7F3E"},{"paper":"#2E140A","surface":"#3E1D0F","surface2":"#4F2715","ink":"#FBE9D8","cherry":"#FFA06E","honey":"#F5C77A","leaf":"#CFD593"}],["neon","Neon espresso","Late-night café, a little loud",{"paper":"#F6F2FF","surface":"#FFFFFF","surface2":"#EBE3FF","ink":"#24183A","cherry":"#6A30D6","honey":"#C2357E","leaf":"#13896A"},{"paper":"#130A33","surface":"#1E1250","surface2":"#2A1B66","ink":"#F3EEFF","cherry":"#D0A5FF","honey":"#FF8BD0","leaf":"#5FF0BE"}],["caramel","Caramel pop","Warm, sweet and sunny",{"paper":"#FFF5EA","surface":"#FFFDF8","surface2":"#FBE4CC","ink":"#3B2412","cherry":"#9C4913","honey":"#B97A15","leaf":"#5E8040"},{"paper":"#2A1A06","surface":"#3A250B","surface2":"#4A3012","ink":"#FFF0DC","cherry":"#FFB061","honey":"#FFD27A","leaf":"#C3DA93"}],["pure","Pure","Crisp white by day, true black by night",{"paper":"#FFFFFF","surface":"#FFFFFF","surface2":"#F2F2F4","ink":"#0B0B0C","cherry":"#141416","honey":"#8A6A2C","leaf":"#2F7A45"},{"paper":"#000000","surface":"#0E0E10","surface2":"#1A1A1D","ink":"#FFFFFF","cherry":"#F4F4F5","honey":"#E3C17E","leaf":"#7FD08F"}],["black","Black coffee","White or pitch black, with a crema accent",{"paper":"#FFFFFF","surface":"#FFFFFF","surface2":"#F4F1EE","ink":"#121212","cherry":"#7A4A2C","honey":"#9A6B1F","leaf":"#4E7A3A"},{"paper":"#000000","surface":"#0F0D0C","surface2":"#1C1916","ink":"#FFFFFF","cherry":"#E2A877","honey":"#F0C477","leaf":"#A5CC86"}],["glass","Liquid glass","Frosted glass over soft colour, light and clear",{"paper":"#EDEFF5","surface":"#F9FAFD","surface2":"#E4E8F1","ink":"#15171C","cherry":"#A8612E","honey":"#B7832A","leaf":"#2F7D52"},{"paper":"#0A0B10","surface":"#1C1E26","surface2":"#262934","ink":"#F2F3F7","cherry":"#F0B27A","honey":"#F2C46B","leaf":"#86D9A8"}]];
VIBES_ALL.push(["winter", "Winter", "Frost blue and snow white", {"paper": "#EAF2FB", "surface": "#FFFFFF", "surface2": "#DCE8F6", "ink": "#0E1C33", "cherry": "#1E66D0", "honey": "#2E8FE0", "leaf": "#1F8A86"}, {"paper": "#08111F", "surface": "#0F1C30", "surface2": "#172840", "ink": "#EAF3FF", "cherry": "#7CC4FF", "honey": "#8FD0FF", "leaf": "#7FE0D2"}],["spring", "Spring", "Fresh green and new leaves", {"paper": "#EEF5EA", "surface": "#FFFFFF", "surface2": "#DCEBD4", "ink": "#10231A", "cherry": "#2E8B4A", "honey": "#3E9A57", "leaf": "#5E9A2E"}, {"paper": "#09130D", "surface": "#112018", "surface2": "#192C21", "ink": "#E4F3E4", "cherry": "#6FD58A", "honey": "#86DE98", "leaf": "#B4E06A"}],["summer", "Summer", "Sunny apricot and gold", {"paper": "#FFF6E6", "surface": "#FFFFFF", "surface2": "#FDE8C4", "ink": "#2B1A05", "cherry": "#E26A12", "honey": "#F09A1A", "leaf": "#2E9A63"}, {"paper": "#170F04", "surface": "#231709", "surface2": "#30200D", "ink": "#FFF3DE", "cherry": "#FFAE45", "honey": "#FFC24A", "leaf": "#7FE0A6"}],["autumn", "Autumn", "Rust, olive and harvest gold", {"paper": "#FBEFE4", "surface": "#FFFBF6", "surface2": "#F3DCC6", "ink": "#2C1509", "cherry": "#C2461A", "honey": "#D9741F", "leaf": "#6E8A1F"}, {"paper": "#170B06", "surface": "#24120A", "surface2": "#301A0F", "ink": "#FFEDE0", "cherry": "#FF8A4C", "honey": "#FFA35A", "leaf": "#C7D96B"}]);
// Seasons: the look follows the time of year (northern-hemisphere seasons, as the seasonal trophies: December to
// February is winter), or the season you pick. Its card in the picker shows the season it's in now.
const SEASONS=['winter','spring','summer','autumn'];
const yearSeason=(d=new Date())=>SEASONS[[0,0,1,1,1,2,2,2,3,3,3,0][d.getMonth()]];
const liveVibe=()=>UI.vibe==='seasons'?(SEASONS.includes(UI.season)?UI.season:yearSeason()):UI.vibe;
const vibeOf=()=>VIBES_ALL.find(v=>v[0]===liveVibe())||VIBES_ALL[0];
const VIBES=['roastery','pure','black','nordic'].map(k=>VIBES_ALL.find(v=>v[0]===k)).concat([['seasons','Seasons','Changes with the time of year']]);
let UI=Object.assign({accent:'classic',vibe:'roastery',season:'auto',logo:'bean',text:'m',motion:'full',start:'dial',resume:'fresh'},load('bb-ui',{}));
// Liquid glass is gone: whoever had it keeps their vibe, without the glass.
delete UI.glass;delete UI.glassAmt;
if(!VIBES.some(v=>v[0]===UI.vibe))UI.vibe='roastery';
const ACCENTS=[['classic','Vibe’s own','#8A5A3B'],['espresso','Espresso','#4B2E1F'],['cascara','Cascara','#C0492F'],['kenya','Kenya','#94365E'],['honey','Honey','#C68A2A'],['leaf','Coffee leaf','#4F8A5B'],['coldbrew','Cold brew','#2F6E8A'],['geisha','Geisha','#7C5FA8']];
// Your phone's colours (Android 12 and later, from the wallpaper), kept from the last start so the look is right at once.
const HEX6=/^#[0-9a-f]{6}$/i,okPhoneAcc=o=>o&&HEX6.test(o.l)&&HEX6.test(o.d)&&HEX6.test(o.i)?{l:o.l,d:o.d,i:o.i}:null;
let PHONE_ACC=(()=>{try{return okPhoneAcc(JSON.parse(localStorage.getItem('bb-phoneacc')||'null'))}catch(e){return null}})();
const phoneAccCSS=o=>':root[data-accent="phone"]{--cherry:'+o.l+';--cherry-ink:'+o.i+'}:root[data-accent="phone"][data-theme="dark"]{--cherry:'+o.d+';--cherry-ink:'+o.d+'}@media (prefers-color-scheme:dark){:root[data-accent="phone"]:not([data-theme="light"]){--cherry:'+o.d+';--cherry-ink:'+o.d+'}}';
function usePhoneAcc(o){PHONE_ACC=o;const i=ACCENTS.findIndex(a=>a[0]==='phone');if(i>=0)ACCENTS.splice(i,1);if(!o)return;ACCENTS.push(['phone','Your phone',o.l]);
  let st=document.getElementById('bb-phoneacc');if(!st){st=document.createElement('style');st.id='bb-phoneacc';document.head.appendChild(st)}st.textContent=phoneAccCSS(o)}
if(PHONE_ACC)usePhoneAcc(PHONE_ACC);
// Asked again on each start: a new wallpaper brings new colours.
// The phone's window takes the page's colour (theme and season), so the moment the keyboard opens shows no black.
let WBG='';function syncWindowBg(){if(!NATIVE)return;const w=plugin('Widget');if(!w||!w.windowBg)return;
  const m=getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g);if(!m||m.length<3)return;
  const h='#'+m.slice(0,3).map(x=>(+x|0).toString(16).padStart(2,'0')).join('');if(h===WBG)return;WBG=h;w.windowBg({c:h}).catch(()=>{})}
setTimeout(syncWindowBg,400);new MutationObserver(()=>setTimeout(syncWindowBg,60)).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','data-vibe','data-season','class','style']});
setTimeout(()=>{const w=plugin('Widget');if(!NATIVE||!w||!w.wallColors)return;w.wallColors().then(r=>{const o=okPhoneAcc(r);if(JSON.stringify(o)===JSON.stringify(PHONE_ACC))return;
  try{if(o){localStorage.setItem('bb-phoneacc',JSON.stringify(o));localStorage.setItem('bb-phoneacc-css',phoneAccCSS(o))}else{localStorage.removeItem('bb-phoneacc');localStorage.removeItem('bb-phoneacc-css')}}catch(e){}
  usePhoneAcc(o);if(!o&&UI.accent==='phone'){UI.accent='classic';saveUI();applyUI()}if($('settings').classList.contains('on')){SET_H='';renderSettings()}}).catch(()=>{})},400);
if(!ACCENTS.some(a=>a[0]===UI.accent))UI.accent='classic';
// The logos: the bean drawn in the top bar's own markup, the rest from data/logos.json (which also makes the Android
// home-screen icons). Colours are the vibe's, so a logo follows your look.
const logoParts=parts=>parts.map(p=>{const col='var(--'+(p.fill||p.stroke)+')',op=p.op!=null?' opacity="'+p.op+'"':'';
  const paint=p.fill?'fill="'+col+'"':'fill="none" stroke="'+col+'" stroke-width="'+p.w+'" stroke-linecap="round" stroke-linejoin="round"';
  return p.c?'<circle cx="'+p.c[0]+'" cy="'+p.c[1]+'" r="'+p.c[2]+'" '+paint+op+'/>':'<path d="'+p.d+'" '+paint+op+'/>'}).join('');
const LOGOS=Object.assign({bean:['Bean',null]},Object.fromEntries(['bench','dripper','cherry'].filter(k=>LOGO_DATA[k]).map(k=>[k,LOGO_DATA[k]]).map(([k,v])=>[k,[v.name,logoParts(v.parts)]])));
if(!LOGOS[UI.logo]){UI.logo='bean';try{save('bb-ui',UI)}catch(e){}}delete UI.name;if(!['s','m','l','xl'].includes(UI.text))UI.text='m';if(!['full','reduced'].includes(UI.motion))UI.motion='full';if(UI.start==='scan')UI.start='beans';if(!['dial','recipes','beans','explore'].includes(UI.start))UI.start='dial';
const BEAN_SVG=$('ab-logo').innerHTML;
// Each copy of the bean gets its own clip id: two elements with one id can draw the wrong (or no) bean.
const logoSVG=(k,sz)=>k==='bean'?BEAN_SVG.replace(/width="24" height="24"/,'width="'+sz+'" height="'+sz+'"').replace(/abBean/g,sz===24?'abBean':'abBean'+sz):'<svg viewBox="0 0 24 24" width="'+sz+'" height="'+sz+'" aria-hidden="true">'+LOGOS[k][1]+'</svg>';
// The browser tab icon follows the chosen logo and colours.
function setFavicon(){try{const cs=getComputedStyle($('ab-logo')),col=v=>cs.getPropertyValue(v).trim()||'#8A5A3B';
  const svg=logoSVG(UI.logo,64).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replace(/var\((--[a-z-]+)\)/g,(m,v)=>col(v));
  const img=new Image();img.onload=()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col('--paper');x.beginPath();x.arc(32,32,32,0,7);x.fill();x.drawImage(img,6,6,52,52);
    let l=document.querySelector('link[rel="icon"]');if(!l){l=document.createElement('link');l.rel='icon';document.head.appendChild(l)}l.href=c.toDataURL('image/png')};
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)}catch(e){}}
// Switching look (light or dark, vibe, accent): every colour changes at once. Colour transitions would otherwise run
// from the old look's colours for a moment (buttons and pills flashed blank or in the old colours), so they're held off
// for two frames; movement (a toggle's pill sliding) still animates.
// A change of look (light or dark, a vibe, an accent) restyles the whole visible page once, in the frame of the tap.
// (A crossfade under a view transition was tried: capturing the old look cost more frames than it hid.)
function lookSwap(fn){fn()}
function themeSwap(){const d=document.documentElement;d.classList.add('thx');clearTimeout(themeSwap.t);
  // (Lifted a moment later, in a quiet moment: lifting it restyles the page again, so it waits until nothing is moving.)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{themeSwap.t=setTimeout(()=>{const off=()=>{d.classList.remove('thx');if(prebuildTabs.again)prebuildTabs.again(true)};if(window.requestIdleCallback)requestIdleCallback(off,{timeout:900});else off()},420)}))}
function applyUI(){const d=document.documentElement;themeSwap();d.setAttribute('data-accent',UI.accent);{const lv=liveVibe();if(lv==='roastery')d.removeAttribute('data-vibe');else d.setAttribute('data-vibe',lv)}d.setAttribute('data-text',UI.text);// Only reduced motion is marked: the reduced-motion rules apply to every element, and an attribute always present
  // on the page made the browser test each of them against every element on each restyle.
  if(UI.motion==='reduced')d.setAttribute('data-motion','reduced');else d.removeAttribute('data-motion');
  $('ab-logo').innerHTML=logoSVG(UI.logo,24);
  // In the Android app the home-screen icon follows the look: the logo in the vibe's colours, light or dark as the
  // app is now. The app swaps it when you next leave it.
  setAppIcon();
  const pap=vibeOf()[curTheme()==='dark'?4:3].paper;document.querySelectorAll('meta[name="theme-color"]').forEach(m=>{if(d.hasAttribute('data-theme')||UI.vibe!=='roastery')m.content=pap});(window.requestIdleCallback||(f=>setTimeout(f,300)))(setFavicon);seasonAll()}
// Light or dark picked in the app: that icon. Auto (follow the phone): the icon that follows the phone by itself.
// The Seasons look turns over by itself when a new season starts while the app is open (or comes back to it).
function seasonCheck(){if(UI.vibe!=='seasons'||SEASONS.includes(UI.season))return;const want=liveVibe();if(document.documentElement.dataset.vibe!==want){applyUI();seasonArrive();if($('settings').classList.contains('on'))renderSettings(1);try{renderBeanHero()}catch(e){}}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)seasonCheck()});setInterval(()=>{if(!document.hidden)seasonCheck()},36e5);
function setAppIcon(){const ai=plugin('AppIcon');if(ai)ai.set({name:UI.logo,vibe:UI.vibe==='seasons'?(liveVibe()==='winter'?'nordic':'roastery'):UI.vibe,mode:document.documentElement.hasAttribute('data-theme')?(curTheme()==='dark'?'dark':'light'):'auto'}).catch(()=>{});const w=plugin('Widget');if(w&&w.dailyLook)requestAnimationFrame(()=>w.dailyLook(lookAcc()).catch(()=>{}));
  // The home-screen widgets take a new look too, once the change settles (not at start: the app sends them then anyway).
  if(w){const k=[UI.accent,UI.vibe,liveVibe(),curTheme()].join('|');if(setAppIcon.k&&setAppIcon.k!==k){clearTimeout(setAppIcon.t);setAppIcon.t=setTimeout(()=>{try{updWidget()}catch(e){}},900)}setAppIcon.k=k}}
// Auto theme follows the phone, so the icon follows it too.
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{themeSwap();setAppIcon()})}catch(e){}
function saveUI(){save('bb-ui',UI);applyUI()}
/* Your data: everything the app saves on this device, in one file you can keep or move to another phone. */
// Sign-in tokens never go into a backup file.
const DATA_SKIP=['bb-calreset1','bb-splash-test','bb-reset','bb-pending','bb-account','bb-fbcfg','bb-syncshadow','bb-syncat','bb-syncdb','bb-bio','bb-bio-no','bb-upd','bb-lastbak','bb-bakask','bb-tips','bb-visits','bb-wbean','bb-test-hello','bb-test-seeded'];
function dataKeys(){const k=[];try{for(let i=0;i<localStorage.length;i++){const n=localStorage.key(i);if(n&&n.startsWith('bb-')&&!DATA_SKIP.includes(n))k.push(n)}}catch(e){}return k.sort()}
async function exportData(){const data={};for(const k of dataKeys()){try{data[k]=localStorage.getItem(k)}catch(e){}}
  const d=new Date(),day=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
  // Gallery photos live outside localStorage, so they travel in the backup alongside it.
  const images=await BIMG.all();
  const blob=new Blob([JSON.stringify({app:'brew-bench',kind:'backup',version:2,exported:d.toISOString(),data,images},null,1)],{type:'application/json'});
  if(await saveFile('brew-bench-backup-'+day+'.json',blob)){try{localStorage.setItem('bb-lastbak',String(Date.now()))}catch(e){}const n=$('st-lastbak');if(n)n.textContent=lastBakText()}}
// When the last backup file was saved, for Settings and the reminder.
const lastBak=()=>{try{return +localStorage.getItem('bb-lastbak')||0}catch(e){return 0}};
function lastBakText(){const t=lastBak();if(!t)return'No backup saved yet.';const d=Math.floor((Date.now()-t)/864e5);return'Last backup '+(d<1?'today':d===1?'yesterday':d+' days ago')+'.'}
// A gentle reminder, at most once a week: only with a few things worth keeping, when they don't already follow an
// account (signed in, everything syncs), and when the last backup is a month old or there has never been one.
function bakNudge(){try{if(bbReady(()=>syncOn)&&syncOn())return;const now=Date.now(),ask=+localStorage.getItem('bb-bakask')||0;if(now-ask<7*864e5)return;
  const n=k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)?v.length:0}catch(e){return 0}},have=n('bb-beans')+n('bb-log')+n('bb-myrecipes');if(have<5)return;
  const t=lastBak();if(t&&now-t<30*864e5)return;
  // Someone new to the app gets a week before the first reminder.
  if(!t&&!ask){localStorage.setItem('bb-bakask',String(now));return}
  localStorage.setItem('bb-bakask',String(now));
  toastAct(t?'Last backup '+Math.floor((now-t)/864e5)+' days ago':'Your coffees aren’t backed up yet','Back up',exportData)}catch(e){}}
addEventListener('load',()=>setTimeout(()=>{if(!anyOpen())bakNudge()},9000));
// A backup's lists and photos, checked: only Brew Bench keys and photos, never the account or sync state.
function backupParts(j){if(!j||j.app!=='brew-bench'||!j.data||typeof j.data!=='object')return null;
  const ent=Object.entries(j.data).filter(([k,v])=>/^bb-[a-z0-9-]{1,40}$/.test(k)&&typeof v==='string'&&!DATA_SKIP.includes(k));
  const imgs=j.images&&typeof j.images==='object'?Object.entries(j.images).filter(([k,v])=>/^(dy:)?[a-z0-9]{4,24}$/.test(k)&&typeof v==='string'&&v.startsWith('data:image/')):[];
  return{ent,imgs}}
async function applyBackup({ent,imgs}){for(const k of dataKeys())localStorage.removeItem(k);for(const [k,v] of ent)localStorage.setItem(k,v);await BIMG.clear();for(const [k,v] of imgs)await BIMG.put(k,v)}
function importData(file){if(!file)return;if(file.size>80e6){toast('That file is too big to be a Brew Bench backup');return}
  const rd=new FileReader();rd.onload=()=>{let j;try{j=JSON.parse(rd.result)}catch(e){toast('That file isn’t a Brew Bench backup');return}
    const b=backupParts(j);if(!b){toast('That file isn’t a Brew Bench backup');return}if(!b.ent.length){toast('That backup is empty');return}
    const when=j.exported?new Date(j.exported).toLocaleDateString():'an earlier date';
    askConfirm('Your current recipes, log, scans and settings on this device are replaced by the backup from '+when+'.','Restore',true,'Restore this backup?').then(y=>{if(!y)return;
    applyBackup(b).then(()=>{toast('Backup restored');setTimeout(()=>location.reload(),600)},()=>toast('Couldn’t restore the backup: storage is full or blocked'))})};
  rd.onerror=()=>toast('Couldn’t read that file');rd.readAsText(file)}
// The website moved from GitHub Pages. The old address opens this one with #move and hands over what was saved
// there (each address keeps its own storage). Only that page, and only into the tab it opened, can hand data over.
const OLD_ORIGIN='https://maheralshokry.github.io';
if(location.hash==='#move'&&window.opener&&!NATIVE&&location.origin!==OLD_ORIGIN){const from=window.opener;let got=false;
  addEventListener('message',e=>{if(got||e.origin!==OLD_ORIGIN||e.source!==from||!e.data||e.data.kind!=='bb-move')return;got=true;
    try{history.replaceState(null,'',location.pathname)}catch(_){}const b=backupParts(e.data.backup);
    const has=['bb-beans','bb-log','bb-scans','bb-myrecipes'].some(k=>{try{const v=JSON.parse(localStorage.getItem(k)||'[]');return Array.isArray(v)&&v.length}catch(_){return false}});
    if(!b||!b.ent.length){toast('Nothing to bring across');return}
    (has?askConfirm('It replaces what is saved here.','Bring it across',false,'Bring across what you saved at the old address?'):Promise.resolve(true)).then(y=>{if(!y)return;
    applyBackup(b).then(()=>{try{from.postMessage({kind:'bb-moved'},OLD_ORIGIN)}catch(_){}try{sessionStorage.setItem('bb-movedin','1')}catch(_){}location.reload()},()=>toast('Couldn’t bring it across: storage is full or blocked'))})});
  // Say hello until the old page answers (it may still be gathering photos).
  let n=0;const hi=()=>{if(got||n++>20)return;try{from.postMessage({kind:'bb-move-ready'},OLD_ORIGIN)}catch(_){}setTimeout(hi,500)};hi()}
try{if(sessionStorage.getItem('bb-movedin')){sessionStorage.removeItem('bb-movedin');setTimeout(()=>toast('Your coffees, brews and settings are here'),700)}}catch(e){}
// The test app (built with --test): on its first open, says what it is and offers to bring your own coffees in from a
// Brew Bench backup (Settings, Back up in the real app); Restore in Settings does the same any time.
function testHello(){askSheet({title:'This is Brew Bench Test',icon:'info',danger:false,ok:'Restore my backup',cancel:'Keep demo data',
  text:'It runs beside your real Brew Bench with its own storage and starts with demo coffees. To test with yours: in Brew Bench open Settings, tap Back up and save the file, then restore it here. Nothing here reaches your real app or account.'})
  .then(y=>{if(!y)return;const i=document.createElement('input');i.type='file';i.accept='application/json,.json';i.onchange=()=>importData(i.files[0]);i.click()})}
if(window.BB_TEST)try{if(!localStorage.getItem('bb-test-hello')){localStorage.setItem('bb-test-hello','1');setTimeout(testHello,1500)}}catch(e){}
// A pick in Settings (soft) updates what changed in place; the page is only rebuilt when you open it. Rebuilding on
// every tap made the pictures flash, the strips jump and the page lose its place.
// "Vibe's own" shows the chosen vibe's accent in the current light or dark mode, so it is worked out again whenever
// the settings update in place or the theme changes.
function ownAccent(){return vibeOf()[curTheme()==='dark'?4:3].cherry}
function settingsSync(){const an=$('st-accn');if(an)an.textContent=(ACCENTS.find(x=>x[0]===UI.accent)||ACCENTS[0])[1];const own=document.querySelector('#settings-in .swatch[data-accent="classic"] i');if(own)own.style.background=ownAccent();const r0=$('st-mode')&&$('st-mode').closest('.setrow'),ico0=r0&&r0.querySelector('.sl').firstElementChild;
  if(ico0)ico0.outerHTML=ico(curTheme()==='dark'?'moon':'sun','#5B5F66');
  const pr=(sel,k,v)=>document.querySelectorAll('#settings-in '+sel).forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[k]===v)));
  pr('.vibe[data-vibe]','vibe',UI.vibe);pr('.swatch[data-accent]','accent',UI.accent);pr('.logopick[data-logo]','logo',UI.logo);
  if($('st-rtime'))$('st-rtime').disabled=!REMIND.on;if($('st-ltime'))$('st-ltime').disabled=!LEARN.on}
let SET_H='';
// A picker option in Settings: its picture in a round, its name under it. The tabs' pictures come from the bottom bar.
const SPK=(d,l)=>'<i class="st-pi" aria-hidden="true">'+(d.startsWith('<svg')?d:'<svg viewBox="0 0 24 24">'+(d[0]==='<'?d:'<path d="'+d+'"/>')+'</svg>')+'</i><span>'+l+'</span>';
const BNI=k=>{const v=document.querySelector('.bottomnav [data-bn="'+k+'"] svg');return v?v.innerHTML:''};
// The Android app's version card: its version, whether a newer one is out, update and check buttons.
const appverHTML=()=>(appVersion()?'<div class="appver'+(updLatest()?' new':'')+'">'+ico('download','#4F8A74')+'<span class="av-tx"><b>Brew Bench '+esc(appVersion())+'</b><small>'+esc(updNote())+'</small></span>'+
      '<div class="av-btns">'+(updLatest()?pbtn('dl','id="st-updgo"','Update now','main'):'')+pbtn('reset','id="st-upd"',updLatest()?'Check again':'Check for updates',updLatest()?'quiet':'')+'</div></div>':'');
// Settings opens with you: your picture and name, a tap from your profile (or a start on one).
function meRowHTML(){let p=null,a=null,av='';try{p=PROFILE;a=ACCT;av=avatarHTML(p,52)}catch(e){}
  return '<button type="button" class="st-me" id="st-me">'+av+'<span class="mt"><small>'+(typeof meGreetText==='function'?meGreetText():'Hello')+'</small><b>'+(p?esc(p.nick):'Create your profile')+'</b></span><i class="setchev" aria-hidden="true">'+lIc('chev')+'</i></button>'}
function renderSettings(soft){const t=document.documentElement.getAttribute('data-theme')||'auto',fresh=!(soft&&$('st-mode'));
  // Each row is its title and its controls: no description under the title.
  const row=(icon,bg,title,sub,body)=>'<div class="setrow"><div class="sl">'+ico(icon,bg)+'<span class="mt"><b>'+title+'</b></span></div>'+(body||'')+'</div>';
  // A row that is itself the action (a chevron at its end), for a row with one thing to do.
  const linkRow=(attrs,icon,bg,title,sub)=>'<button type="button" class="setrow setlink" '+attrs+'><span class="sl">'+ico(icon,bg)+'<span class="mt"><b>'+title+'</b></span><i class="setchev" aria-hidden="true">'+lIc('chev')+'</i></span></button>';
  // A row with its control at the end of its line (a switch, a tag or small buttons), and anything more under it.
  const inl=(icon,bg,title,sub,end,below)=>'<div class="setrow inl"><div class="sl">'+ico(icon,bg)+'<span class="mt"><b>'+title+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+(end||'')+'</div>'+(below||'')+'</div>';
  const tg=(id,on,label)=>'<button type="button" class="tgl" role="switch" id="'+id+'" aria-checked="'+!!on+'" aria-label="'+esc(label)+'"></button>';
  // A reminder tile: its picture big at the top, its title with its switch, and its time (or a tag) under them.
  const remT=(icon,c,title,sw,below)=>'<div class="st-rem" style="--rc:'+c+'"><span class="st-rem-i">'+(SXI[icon]||svgI(ICO[icon]))+'</span><div class="sl"><span class="mt"><b>'+title+'</b></span>'+sw+'</div>'+(below?'<div class="st-rem-b">'+below+'</div>':'')+'</div>';
  // A row that opens a page on the website.
  const aRow=(href,icon,bg,title,cls)=>'<a class="setrow setlink'+(cls?' '+cls:'')+'" href="'+href+'" target="_blank" rel="noopener"><span class="sl">'+ico(icon,bg)+'<span class="mt"><b>'+title+'</b></span><i class="setchev" aria-hidden="true">'+lIc('open')+'</i></span></a>';
  const qt=(k,n,d)=>[SXI[{gear:'cog',log:'pencil',guide:'book'}[k]]||svgI(ICO[hubItem(k)[4]]),esc(d),n,HUB_C[k],'data-go="'+k+'"'];
  // The top, as a wallet's: one dark panel with you (your face, the greeting and your name, to your profile), your cups
  // as the big figure, Gear, Brew log and Guide as round buttons under it, and your coffees and trophies as two tiles.
  let ps=[];try{ps=profileStats()}catch(e){}const fig=(ps[1]||[LOG.length])[0],
    fi=(d,l,v,sub,pc)=>'<div><span class="st-ti">'+(d[0]==='<'?d:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>')+l+'</span><b>'+v+'</b>'+(sub?'<small>'+sub+'</small>':'')+(pc!=null?'<i class="st-bar"><i style="width:'+Math.round(pc*100)+'%"></i></i>':'')+'</div>';
  // Cups this week, coffees still on the shelf and trophies won of all there are, to fill out the figures.
  const wk=LOG.filter(l=>l&&(!l.by||l.by===ME)&&+l.ts>Date.now()-7*864e5).length,nB=window.BEANS_OK?BEANS.length:0,open=window.BEANS_OK?BEANS.filter(b=>!(b.left===0||b.left==='0')).length:0,
    nT=window.BEANS_OK&&bbReady(()=>TROPHIES)?TROPHIES.length:0,gotT=(ps[3]||[0])[0];
  if(!fresh)settingsSync();else{const h='<div class="st-top">'+meRowHTML()+'<div class="st-big"><small>Cups brewed</small><b>'+fig+'<span>cups</span></b><em>'+(wk?'+'+wk+' this week':'None this week yet')+'</em></div>'+factCard([qt('gear','Gear',MYG.length+' grinder'+(MYG.length>1?'s':'')+(MYB.length?', '+MYB.length+' brewer'+(MYB.length>1?'s':''):'')),qt('log','Brew log',LOG.length?LOG.length+' brew'+(LOG.length>1?'s':''):'Rate and keep your brews'),qt('guide','Guide','Ratios, fixes')],{cols:3,top:true,cls:'qtools'})+
    // In the Android app: its version, whether a newer one is out, and a button to check now (the website updates itself).
    appverHTML()+
    '<div class="st-two">'+fi(SXI.bag,'Coffees',(ps[0]||[0])[0],open+' on the shelf',nB?open/nB:null)+fi(SXI.trophy,'Trophies',gotT,nT?'of '+nT+' to win':'',nT?gotT/nT:null)+'</div></div>'+
    // On the website (not iPhone, where there's no Android app to get): the Android app, one round button to download.
    // On the website (not iPhone, where there's no Android app to get): the Android app, one round button to download.
    (!window.Capacitor&&!IOS()?'<div class="st-apk"><span class="st-apk-i">'+SXI.phone+'</span><b>Get the Android app</b><a class="ib main" id="st-getapk" href="'+APK_URL+'" rel="noopener" aria-label="Download for Android" title="Download for Android">'+lIc('dl')+'</a></div>':'')+
    // Appearance: light, dark or auto on frosted glass over the vibe's own colours; then the vibes as a swipe of
    // cards, the accent dots, the app logos and the text size, each under its small heading (not boxed in a card).
    '<h3 class="rh">Appearance</h3><div class="st-look"><div class="gl-scene" aria-hidden="true"><i class="o1"></i><i class="o2"></i><i class="o3"></i></div><div class="st-glass"><div class="seg ntab st-pk st-modes" id="st-mode" role="group" aria-label="Light or dark"></div></div></div>'+
    '<div class="st-blk"><h4 class="st-h">Vibe</h4><div class="vibes">'+VIBES.map(([k,n,d,L,D])=>{if(k==='seasons')return '<button type="button" class="vibe" data-vibe="seasons" aria-pressed="'+(UI.vibe==='seasons')+'"><span class="vb-pv vb-4" aria-hidden="true">'+SEASONS.map(x=>{const P=VIBES_ALL.find(v=>v[0]===x)[curTheme()==='dark'?4:3];return '<i style="--p:'+P.paper+';--s:'+P.surface+';--i:'+P.ink+';--c:'+P.cherry+';--h:'+P.honey+'"><u></u><s></s><em></em></i>'}).join('')+'</span><b>'+n+'</b></button>';return '<button type="button" class="vibe" data-vibe="'+k+'" aria-pressed="'+(UI.vibe===k)+'" style="--l-p:'+L.paper+';--l-s:'+L.surface+';--l-i:'+L.ink+';--l-c:'+L.cherry+';--l-h:'+L.honey+';--d-p:'+D.paper+';--d-s:'+D.surface+';--d-i:'+D.ink+';--d-c:'+D.cherry+';--d-h:'+D.honey+'"><span class="vb-pv" aria-hidden="true"><i class="vb-l"><u></u><s></s><em></em></i><i class="vb-d"><u></u><s></s><em></em></i></span><b>'+n+'</b></button>'}).join('')+'</div></div>'+
    (UI.vibe==='seasons'?'<div class="st-blk"><h4 class="st-h">Season</h4><div class="seg ntab st-pk st-seasons" id="st-season" role="group" aria-label="Season"></div></div>':'')+
    '<div class="st-blk"><h4 class="st-h">Accent</h4><div class="swatches" style="--n:'+ACCENTS.length+'">'+ACCENTS.map(([k,n,c])=>'<button type="button" class="swatch" data-accent="'+k+'" aria-pressed="'+(UI.accent===k)+'" aria-label="'+esc(n)+'" title="'+esc(n)+'"><i style="background:'+(k==='classic'?ownAccent():c)+'"></i></button>').join('')+'</div></div>'+
    '<div class="st-blk"><h4 class="st-h">App logo</h4><div class="logos">'+Object.entries(LOGOS).map(([k,[n]])=>'<button type="button" class="logopick" data-logo="'+k+'" aria-pressed="'+(UI.logo===k)+'"><span class="lg-tile">'+logoSVG(k,36)+'</span>'+n+'</button>').join('')+'</div></div>'+
    '<div class="st-blk"><h4 class="st-h">Text size</h4><div class="seg ntab st-pk st-sizes" id="st-text" role="group" aria-label="Text size"></div></div>'+
    // How the app behaves: where it opens as four tiles with the tabs' own icons, then the switches as a plain list.
    '<h3 class="rh">App</h3><div class="st-blk"><h4 class="st-h">Open the app on</h4><div class="seg ntab st-pk st-starts" id="st-start" role="group" aria-label="Open the app on"></div></div>'+
    '<div class="st-list">'+
    inl('hourglass','#8A5A3B','Pick up where I left off','',tg('st-resume',UI.resume==='keep','Pick up where I left off'))+
    inl('sliders','#4F8A74','Remember sorts and filters','',tg('st-views',(UI.views||'keep')==='keep','Remember sorts and filters'))+
    inl('motion','#6E8FA8','Reduce motion','',tg('st-motion',UI.motion==='reduced','Reduce motion'))+'</div>'+
   // The coffee of the day and the fact of the day as two coloured tiles: in the Android app, a switch and a time each;
   // on the website, where there are no notifications, a word that they're in the app.
   '<h3 class="rh">Reminders</h3><div class="st-duo">'+(window.BEANS_OK&&LN()?
     remT('bell','#B8763E','Coffee of the day',tg('st-remind',REMIND.on,'Coffee of the day'),REMIND.on?'<input type="time" id="st-rtime" class="st-time" value="'+REMIND.t+'" aria-label="Reminder time">':'')+
     remT('bulb','#6F7FA0','Coffee fact of the day',tg('st-learn',LEARN.on,'Coffee fact of the day'),LEARN.on?'<input type="time" id="st-ltime" class="st-time" value="'+LEARN.t+'" aria-label="Fact time">':'')
     :remT('bell','#B8763E','Coffee of the day','','<span class="st-tag">In the app</span>')+remT('bulb','#6F7FA0','Coffee fact of the day','','<span class="st-tag">In the app</span>'))+'</div>'+
     // The brew timer's notification: the app's own design, or Android 16's Live Update (the Now Bar and status chip),
     // which only takes Android's own layout.
     (window.BEANS_OK&&LN()&&plugin('Widget')&&androidSdk()>=36?'<div class="st-list">'+inl('timer','#B5533C','Brew timer in the Now Bar',TLIVE?'On: Android’s plain timer, in the Now Bar':'Off: the app’s own timer design',tg('st-live',TLIVE,'Brew timer in the Now Bar'))+'</div>':'')+
   // Your data: one espresso panel, the last backup under its title, Restore and Back up as two buttons.
   '<h3 class="rh">Your data</h3><div class="st-bak"><span class="st-bak-i">'+lIc('dl')+'</span><span class="mt"><b>Back up and restore</b><small id="st-lastbak">'+lastBakText()+'</small></span>'+
     '<span class="st-acts"><button type="button" class="st-bb" id="st-import">'+lIc('ul')+'<span>Restore</span></button><button type="button" class="st-bb main" id="st-export">'+lIc('dl')+'<span>Back up</span></button></span><input type="file" id="st-file" accept="application/json,.json" hidden></div>'+
   '<h3 class="rh">About</h3><div class="st-list">'+
     (installed()?'':linkRow('id="st-install"','phone','#9A7390','Add to your home screen'))+
     linkRow('id="st-tips"','bulb','#C9964A','Good to know')+
     inl('flag','#B5533C','Problem reports','',tg('st-rep',UI.reports,'Problem reports'),
       UI.reports?'<div class="setbtns">'+pbtn('share','id="st-repsend"','Send report'+((REPORTS||[]).length?' ('+REPORTS.length+')':''))+'</div>':'')+
     aRow(SITE_URL+'privacy.html','info','#8A5A3B','Privacy policy')+aRow(SITE_URL+'delete-account.html','trash','#A8432F','Delete your account','danger')+
     '</div><p class="st-foot">'+logoSVG(UI.logo,22)+'<span>The Brew Bench<small>'+esc((()=>{try{return verTag()}catch(e){return ''}})())+'</small></span></p>';
    // Built each visit, but only put in when something changed: redrawing the whole page on every visit laid it out again.
    if(h!==SET_H||!$('st-mode')){$('settings-in').innerHTML=h;SET_H=h}}
  seg('st-mode',[['light',SPK(SXI.sun,'Light')],['dark',SPK(SXI.moon,'Dark')],['auto',SPK(SXI.half,'Auto')]],()=>t,v=>lookSwap(()=>setMode(v)));
  const setMode=v=>{themeSwap();if(v==='auto'){document.documentElement.removeAttribute('data-theme');try{localStorage.removeItem('bb-theme')}catch(e){}}
    else{document.documentElement.setAttribute('data-theme',v);try{localStorage.setItem('bb-theme',v)}catch(e){}}syncThemeBtn();applyUI();renderSettings(1)};
  seg('st-text',[['s','<i class="st-aa" style="--z:.85" aria-hidden="true">Aa</i><span>Small</span>'],['m','<i class="st-aa" style="--z:1.1" aria-hidden="true">Aa</i><span>Standard</span>'],['l','<i class="st-aa" style="--z:1.35" aria-hidden="true">Aa</i><span>Large</span>'],['xl','<i class="st-aa" style="--z:1.6" aria-hidden="true">Aa</i><span>Larger</span>']],()=>UI.text,v=>{const st=$('st-text'),y0=st.getBoundingClientRect().top;UI.text=v;saveUI();renderSettings(1);
    // New text size: the strip you tapped stays under your finger, and every highlight (strips and the nav bar) is measured again.
    scrollBy(0,st.getBoundingClientRect().top-y0);PILLPOS.clear();movePill();document.querySelectorAll(SEG_SEL).forEach(x=>segQueue(x))});
  $('st-rtime')&&($('st-rtime').onchange=async e=>{if(/^\d\d:\d\d$/.test(e.target.value)){REMIND.t=e.target.value;save('bb-remind',REMIND);await scheduleReminders();toast('Your coffee of the day arrives at '+REMIND.t)}});
  $('st-ltime')&&($('st-ltime').onchange=async e=>{if(/^\d\d:\d\d$/.test(e.target.value)){LEARN.t=e.target.value;save('bb-learn',LEARN);await scheduleFacts();toast('Your coffee fact arrives at '+LEARN.t)}});
  if($('st-season'))seg('st-season',[['auto',SPK(SXI.half,'Auto')],...SEASONS.map(k=>[k,SPK({winter:SXI.snow,spring:SXI.flower,summer:SXI.sun,autumn:SXI.leaf}[k]||ICO.leaf,k.replace(/^./,c=>c.toUpperCase()))])],()=>SEASONS.includes(UI.season)?UI.season:'auto',v=>lookSwap(()=>{UI.season=v;saveUI();applyUI();renderSettings(1);if(window.renderBeanHero)try{renderBeanHero()}catch(e){}}));
  seg('st-start',[['dial',SPK(SXI.cup,'Brew')],['recipes',SPK(SXI.book,'Recipes')],['beans',SPK(SXI.bean,'Beans')],['explore',SPK(SXI.compass,'Explore')]],()=>UI.start,v=>{UI.start=v;saveUI();renderSettings(1);toast('The app will open on '+TABNAMES[v])});
}
// The phone's Android version (the Now Bar switch is only for Android 16 and later). Kept from the last start, so
// Settings is right at once; asked again each start, and Settings redrawn if it changed.
// The home-screen widgets after a brew is logged, changed or deleted: what's left in the bag (its ring) and the
// shelf order move at once, not only when you leave the app. Once, shortly after, however many changes come together.
function wRefresh(){clearTimeout(wRefresh.t);wRefresh.t=setTimeout(()=>{try{if(plugin('Widget')&&typeof updWidget==='function')updWidget()}catch(e){}},600)}
// The Now Bar choice belongs to this phone (Settings sync to your other devices): kept apart, off unless chosen here.
var TLIVE=(()=>{try{return localStorage.getItem('bb-tlive')==='1'}catch(e){return false}})();
let ANDROID_SDK=(()=>{try{return +localStorage.getItem('bb-sdk')||0}catch(e){return 0}})();
function androidSdk(){return ANDROID_SDK}
(()=>{const w=plugin('Widget');if(!w||!w.sdk)return;w.sdk().then(r=>{if(r&&r.terr)noteProblem('error','Brew timer notification fell back to Android’s layout: '+r.terr);const v=+(r&&r.sdk)||0;if(!v||v===ANDROID_SDK)return;ANDROID_SDK=v;try{localStorage.setItem('bb-sdk',String(v))}catch(e){}
  if($('settings')&&$('settings').classList.contains('on')){SET_H='';renderSettings()}}).catch(()=>{})})();
// The switches: each flips at once, then does its work.
const SET_SW={'st-resume':on=>{UI.resume=on?'keep':'fresh';saveUI();toast(on?'The app will remember your last scan and dial-in':'Scan and Brew will start fresh next time')},
  'st-views':on=>{UI.views=on?'keep':'reset';saveUI();toast(on?'Your sorts and filters will stay as you set them':'Lists will open in their default order next time')},
  'st-motion':on=>{UI.motion=on?'reduced':'full';saveUI()},
  'st-rep':on=>{UI.reports=on;if(!on){REPORTS=[];saveReports()}saveUI()},
  'st-live':on=>{TLIVE=on;try{localStorage.setItem('bb-tlive',on?'1':'0')}catch(e){}if('live' in UI){delete UI.live;saveUI()}tmWidget();const m=$('st-live')&&$('st-live').closest('.setrow').querySelector('.mt small');if(m)m.textContent=on?'On: Android’s plain timer, in the Now Bar':'Off: the app’s own timer design'},
  'st-remind':on=>setReminder(on),'st-learn':on=>setLearn(on)};
$('settings-in').addEventListener('click',e=>{if(e.target.closest('#st-tips')){openTips();return}if(e.target.closest('#st-me')){openMe();return}
  if(e.target.closest('#st-install')){askSheet({title:'Add to your home screen',text:'On iPhone, in Safari: tap Share, then Add to Home Screen. On Android, in Chrome: tap the ⋮ menu, then Add to Home screen.',ok:'Got it',solo:true});return}
  const sw=e.target.closest('.tgl[role="switch"]');if(sw&&SET_SW[sw.id]){const on=sw.getAttribute('aria-checked')!=='true';sw.setAttribute('aria-checked',on);
    // Only the rows that grow (a time to pick, a Send button) are drawn again, once the switch has slid.
    Promise.resolve(SET_SW[sw.id](on)).then(()=>{if(/st-(remind|learn|rep)$/.test(sw.id))setTimeout(()=>{SET_H='';renderSettings()},220)});return}const vb=e.target.closest('.vibe[data-vibe]');if(vb){const v=vb.dataset.vibe;pickNow('.vibe[data-vibe]',vb);afterPaint(()=>{lookSwap(()=>{const was=UI.vibe;UI.vibe=v;UI.accent='classic';saveUI();applyUI();renderSettings(v==='seasons'||was==='seasons'?0:1);try{renderBeanHero()}catch(e){}});toast((VIBES.find(x=>x[0]===UI.vibe)||[])[1]+' on')});return}const a=e.target.closest('.swatch[data-accent]');if(a){const k=a.dataset.accent;pickNow('.swatch[data-accent]',a);afterPaint(()=>lookSwap(()=>{UI.accent=k;saveUI();renderSettings(1)}));return}
  const l=e.target.closest('.logopick[data-logo]');if(l){UI.logo=l.dataset.logo;saveUI();renderSettings(1);return}
  if(e.target.closest('#st-repsend')){sendReport();return}
  if(e.target.closest('#st-export')){exportData();return}if(e.target.closest('#st-import')){$('st-file').click();return}});
$('settings-in').addEventListener('change',e=>{if(e.target.id==='st-file'){importData(e.target.files[0]);e.target.value=''}});
for(const id of ['explore-in','settings-in'])$(id).addEventListener('click',e=>{const g=e.target.closest('[data-go]');if(g){const t=g.dataset.go;tapOpen(g,()=>showTab(t,false,true));return}
  const cb=e.target.closest('.cday[data-bean]');if(cb){openBean(cb.dataset.bean);return}
  const w=e.target.closest('[data-word]');if(w)openWord(w.dataset.word)});
// The highlight behind the current nav button glides to the next one.
// The highlight under the current bottom-bar button moves like a drop of liquid: its leading edge reaches the new
// button first and the rest follows, stretching and settling on the way.
let PILL=null;
// The tab buttons only move when the window is resized, so their positions are kept: reading them on every tab change
// made the browser lay out the whole new page there and then, in the middle of the tap.
// Where each bottom-bar button sits, measured all at once (one layout) in a quiet moment after the app opens and again
// after the window changes size: measured on the first tap of each button, it laid the app out inside that tap.
const PILLPOS=new Map();
function pillMeasure(){const nav=document.querySelector('.bottomnav');if(!nav||!nav.offsetWidth)return;nav.querySelectorAll('[data-bn]').forEach(b=>{if(b.offsetWidth)PILLPOS.set(b,{x:b.offsetLeft,w:b.offsetWidth})})}
{const later=()=>window.requestIdleCallback?requestIdleCallback(pillMeasure,{timeout:2000}):setTimeout(pillMeasure,300);addEventListener('load',later);addEventListener('resize',()=>{PILLPOS.clear();later()})}
function movePill(){const nav=document.querySelector('.bottomnav'),pill=nav&&nav.querySelector('.bn-pill'),b=nav&&nav.querySelector('[aria-current="true"]');if(!pill)return;
  let pos=b&&PILLPOS.get(b);if(b&&!pos){if(!nav.offsetWidth){pill.style.opacity=0;PILL=null;return}pillMeasure();pos=PILLPOS.get(b)||{x:b.offsetLeft,w:b.offsetWidth}}
  if(!b||!pos.w){pill.style.opacity=0;PILL=null;return}const x1=pos.x,w1=pos.w,from=PILL;PILL={x:x1,w:w1};
  pill.style.transition='none';pill.style.opacity=1;pill.style.width=w1+'px';pill.style.transform='translateX('+x1+'px)';
  // A plain glide from the old button to the new one: no stretch, no overshoot.
  if(!from||RM()||(from.x===x1&&from.w===w1)||!pill.animate)return;
  // Same width (the usual case): only the transform moves, which the GPU animates even while a page is being built.
  pill.animate(from.w===w1?[{transform:'translateX('+from.x+'px)'},{transform:'translateX('+x1+'px)'}]:[{transform:'translateX('+from.x+'px)',width:from.w+'px'},{transform:'translateX('+x1+'px)',width:w1+'px'}],{duration:200,easing:'ease-out'})}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(movePill);
addEventListener('resize',()=>soon(movePill));
// A tap on the bar answers at once: its highlight moves and is drawn, then the page is built straight after (building
// it inside the tap held the highlight back until the whole page was ready). The last tap wins.
let NAV_R=0,NAV_T=0;
document.querySelector('.bottomnav').onclick=e=>{const b=e.target.closest('[data-bn]');if(!b)return;const id=b.dataset.bn;
  document.querySelectorAll('.bottomnav [data-bn]').forEach(x=>x.setAttribute('aria-current',x===b));movePill();
  cancelAnimationFrame(NAV_R);clearTimeout(NAV_T);NAV_R=requestAnimationFrame(()=>{NAV_T=setTimeout(()=>showTab(id,false,true),0)})};
/* Search everything: one box, from the top bar, across your coffees, the recipes, origins, varieties, processes and
   coffee words. The best matches first (names that start with what you typed), a few of each kind, and a tap opens it. */
function gsResults(q){const f=fold(q.trim());if(f.length<2)return[];const rank=(name,more)=>{const n=fold(name);return n.startsWith(f)?0:n.split(/[\s\-–(]+/).some(w=>w.startsWith(f))?1:n.includes(f)?2:fold(more||'').includes(f)?3:-1};
  const groups=[],take=(title,items)=>{const l=items.map(x=>Object.assign(x,{r:rank(x.n,x.m)})).filter(x=>x.r>=0).sort((a,b)=>a.r-b.r||a.n.length-b.n.length).slice(0,5);if(l.length)groups.push([title,l])};
  if(window.BEANS_OK)take('Your coffees',BEANS.map(b=>({n:beanTitle(b),s:[b.roaster,b.origin&&originName(b.origin)].filter(Boolean).join(' · '),m:[b.roaster,originName(b.origin||''),b.flavours,b.notes].join(' '),ic:'bag',go:()=>openBean(b.id)})));
  if(window.BEANS_OK)take('Roasteries',roasteries().map(r=>({n:r.name,s:r.list.length+' coffee'+(r.list.length===1?'':'s'),ic:'store',go:()=>openRoaster(r.name)})));
  // Your brews: by coffee, notes or settings; a tap shows the log filtered to that coffee.
  take('Your brews',LOG.filter(l=>l&&(l.coffee||l.notes)).slice(0,400).map(l=>({n:l.coffee||String(l.notes).slice(0,40),s:[fmtDate(l),String(l.settings||'').split(',')[0]].filter(Boolean).join(' · '),m:(l.notes||'')+' '+(l.settings||''),ic:'log',tab:1,
    go:()=>{showTab('log');LF.q=l.coffee||'';const qi=$('lf-q');if(qi)qi.value=LF.q;renderLogList();setTimeout(()=>{const x=$('l-list');if(x)x.scrollIntoView({block:'start',behavior:RM()?'auto':'smooth'})},120)}})));
  take('Recipes',RECIPES.map((r,i)=>({n:r.name,s:[(BREWERS[r.b]||{}).name,r.by].filter(Boolean).join(' · '),m:(r.by||'')+' '+((BREWERS[r.b]||{}).name||''),ic:'cup',go:()=>openRecipe(i)})));
  take('Origins',Object.entries(ALLO()).map(([k,o])=>({n:o.name,s:(REG[o.reg]||{}).name||'',m:(o.subs||[]).join(' '),fl:flagOf(k),tab:1,go:()=>{showTab('map');selectOrigin(k,true)}})));
  take('Varieties',V.map(v=>({n:v.name,s:(FAM[v.fam]||{}).name||'',m:(v.notes||[]).join(' '),ic:'leaf',go:()=>openVariety(v.id)})));
  take('Processes',Object.entries(PROCESSES).map(([k,p])=>({n:p.name,s:String(p.cat||'').replace(/^./,c=>c.toUpperCase()),m:(p.notes||[]).join(' '),ic:'flask',tab:1,go:()=>openProcess(k)})));
  take('Champions',CHAMPS.map(ch=>({n:ch.who,s:[(COMPS[ch.c]||{}).short,ch.y,ch.from].filter(Boolean).join(' · '),m:[ch.from,ch.city,ch.coffee,(COMPS[ch.c]||{}).name].join(' '),fl:FLAGS[ch.from]||'',tab:1,go:()=>{showTab('champs');if(ch.rec)openChamp(ch)}})));
  take('Coffee words',GLOSSARY.map(g=>({n:g[0],s:String(g[2]||'').slice(0,80),m:g[2],ic:'text',tab:1,go:()=>openWord(g[0])})));return groups}
function openSearch(){if(fromTap(()=>openSearchNow()))return;openSearchNow()}
function openSearchNow(){const d=$('vd');delete d.dataset.bean;let G=[];
  $('vd-in').innerHTML='<div class="vd-head" style="--c:var(--cherry)"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:var(--cherry)"></i>Search</span><h2 id="vd-title">Search everything</h2>'+
    '<input type="search" id="gs-q" class="rcp-q gx-q" placeholder="Coffees, recipes, origins, words…" aria-label="Search everything" autocomplete="off"></div><div class="vd-body"><div id="gs-res" role="list"></div></div>';
  const ICS={bag:LI.bag,cup:LI.cup,store:LI.store,log:LI.log,leaf:'M5 19c0-8 5-14 14-14 0 9-6 14-14 14z M5 19l7-7',flask:'M9 3h6 M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3',text:'M5 6h14 M12 6v13 M9 19h6'};
  const hi=(t,q)=>{const f=fold(q.trim()),i=fold(t).indexOf(f);return i<0||!f?esc(t):esc(t.slice(0,i))+'<mark>'+esc(t.slice(i,i+f.length))+'</mark>'+esc(t.slice(i+f.length))};
  const draw=()=>{const q=$('gs-q').value;G=gsResults(q);let k=0;
    $('gs-res').innerHTML=!q.trim()||fold(q.trim()).length<2?'':!G.length?'<p class="hint">Nothing matches “'+esc(q.trim())+'”.</p>':G.map(([t,l])=>'<h3 class="gx-h">'+esc(t)+'</h3>'+l.map(x=>'<button type="button" class="gx-row" role="listitem" data-gs="'+(k++)+'"><span class="gx-ic" aria-hidden="true">'+(x.fl||'<svg viewBox="0 0 24 24"><path d="'+(ICS[x.ic]||ICS.text)+'"/></svg>')+'</span><span><b>'+hi(x.n,q)+'</b>'+(x.s?'<small>'+esc(x.s)+'</small>':'')+'</span></button>').join('')).join('')};
  $('gs-q').oninput=draw;$('gs-res').onclick=e=>{const b=e.target.closest('[data-gs]');if(!b)return;const x=G.flatMap(g=>g[1])[+b.dataset.gs];if(!x)return;if(x.tab){d.close();setTimeout(x.go,60)}else x.go()};
  $('vd-x').onclick=()=>d.close();showDlg(d);d.scrollTop=0;setTimeout(()=>{const i=$('gs-q');if(i)i.focus()},MQ('(pointer: coarse)')?350:60)}
$('ab-search').onclick=openSearch;
$('ab-share').onclick=()=>{const id=(curSec()||{}).id;
  if(id==='dial')openShare(dialDoc());else if(id==='scan')$('sc-share').click();else if(id==='history')openShare(historyDoc());else if(id==='log')openShare(logDoc());else if(id==='map'){if(SEL)openShare(originDoc(SEL));else toast('Pick an origin first')}else if(id==='recipes'&&rListed())openShare(recipesDoc());else if(id==='words')openShare(wordsDoc());else if(id==='flow')openShare(flowDoc());else if(id==='wheel')openShare(wheelDoc())};
$('dial-share').onclick=()=>openShare(dialDoc());
$('ab-back').onclick=()=>history.back();
// The Android back gesture asks here first: close the top sheet, step back a screen, or scroll the first screen to its top. False means there is nothing
// left to go back to, so the app goes to the background like any other.
// Android's predictive back (Android 14 and later): while you drag back from the screen's edge, what back will close
// (a full-page sheet, or a page inside a section) shrinks a little and follows your finger. Let go and it closes from
// there (its slide-out starts where the drag left it: --bk-x, --bk-s); change your mind and it springs back. The phone
// sends the drag (MainActivity: bbBackStart, bbBackMove, bbBackCancel); back itself is bbBack below.
let BK=null;
// A swipe that starts near the screen's edge on a strip you swipe sideways (cards, chips, tabs) is the strip, not back:
// Android took such swipes as a back gesture and left the page. Noted when the finger lands; a back that follows from
// that swipe is dropped (the button and a swipe elsewhere still go back).
let HEDGE=0,HBLOCK=false;
addEventListener('touchstart',e=>{const t=e.touches[0];if(!t||e.touches.length>1)return;const x=t.clientX;if(x>48&&x<innerWidth-48)return;
  for(let el=e.target;el&&el.nodeType===1&&el!==document.body;el=el.parentElement){if(el.scrollWidth>el.clientWidth+4){const ox=getComputedStyle(el).overflowX;if(ox==='auto'||ox==='scroll'){HEDGE=performance.now();return}}}},{capture:true,passive:true});
const hEdgeSwipe=ms=>performance.now()-HEDGE<ms;
function bkTarget(){if(FAB_OPEN)return null;const d=openDialogs().pop();
  // Back inside a sheet (a door's coffee back to its calendar, a roastery back to its coffee) goes back a page in the
  // same sheet, not out of it: no shrinking preview of the whole sheet (it showed a faded copy of the page and, let go,
  // left the page jumping as the preview cleared).
  if(d&&d.id==='vd'&&(VD_HIST.length||VD_BACK))return null;
  if(d)return d.id==='vd'||d.id==='timer'?{el:d,o:'50% 50%'}:null;
  const s=curSec();if(!s||NAVD<=0||BNGROUP[s.id]===s.id)return null;
  // Back closes the open stack in the Brew log, not the page: no page preview.
  if(s.id==='log'&&LST_AT)return null;
  // A page is taller than the screen: it shrinks around the middle of what you see.
  return{el:s,o:'50% '+Math.round(scrollY+innerHeight/2-s.getBoundingClientRect().top-scrollY)+'px'}}
window.bbBackStart=edge=>{HBLOCK=hEdgeSwipe(500);if(HBLOCK)return;uncover();if(RM())return;bkEnd(true);const t=bkTarget();if(!t)return;BK={el:t.el,dir:edge==='right'?-1:1};
  const st=t.el.style;st.transformOrigin=t.o;st.transition='none';t.el.classList.add('bk-drag');bkSet(0)};
function bkSet(p){if(!BK)return;const st=BK.el.style;st.setProperty('--bk-x',(BK.dir*p*28).toFixed(1)+'px');st.setProperty('--bk-s',(1-p*.08).toFixed(3))}
window.bbBackMove=p=>{if(BK)bkSet(clamp(+p||0,0,1))};
window.bbBackCancel=()=>{HBLOCK=false;const top=openDialogs().pop();if(top)coverUnder(top);if(!BK)return;const el=BK.el;el.style.transition='transform .2s var(--ease-out)';bkSet(0);const b=BK;BK=null;setTimeout(()=>{if(!BK||BK!==b)bkClear(el)},230)};
// Back went ahead: the drag's look stays for the slide-out to start from, and is cleared once that's over.
function bkEnd(now){if(!BK)return;const el=BK.el;BK=null;if(now)bkClear(el);else setTimeout(()=>bkClear(el),450)}
function bkClear(el){el.classList.remove('bk-drag');for(const k of ['--bk-x','--bk-s','transform-origin','transition'])el.style.removeProperty(k)}
window.bbBack=()=>{const blk=HBLOCK||hEdgeSwipe(1500);HBLOCK=false;HEDGE=0;if(blk){bkEnd(true);return true}bkEnd(false);
  // An open + menu: back closes only it (before, back here found nothing to go back to and left the app).
  if(FAB_OPEN){history.state&&history.state.fab?history.back():FAB_OPEN();return true}
  const d=openDialogs().pop();
  if(d){if(history.state&&history.state.dlg)history.back();else d.close();return true}
  // A screen to go back to: back goes there at once, to where you were on it.
  if(NAVD>0){history.back();return true}
  // A step inside a page (a Beans view) that has its own history entry, even on the first page.
  if(history.state&&history.state.bv){history.back();return true}
  // On the first screen, scrolled down: back goes to its top before it leaves the app.
  if(scrollY>80){scrollTo({top:0,behavior:RM()?'auto':'smooth'});return true}
  if(!document.getElementById('dial').classList.contains('on')){showTab('dial');NAVD=0;syncShell('dial');return true}
  return false};
$('hist-share').onclick=()=>openShare(historyDoc());
// The log is shared from the top bar's share (see ab-share).

/* ================= THEME ================= */
function curTheme(){return document.documentElement.getAttribute('data-theme')||(MQ('(prefers-color-scheme: dark)')?'dark':'light')}
function syncThemeBtn(){const t=curTheme();$('themebtn').textContent=t==='dark'?'Light':'Dark';
  // Once a theme is chosen by hand, the browser bar follows it rather than the system setting.
  if(document.documentElement.hasAttribute('data-theme'))document.querySelectorAll('meta[name="theme-color"]').forEach(m=>m.content=t==='dark'?'#16110E':'#F5EDE2')}
$('themebtn').onclick=()=>{lookSwap(()=>{themeSwap();const n=curTheme()==='dark'?'light':'dark';document.documentElement.setAttribute('data-theme',n);try{localStorage.setItem('bb-theme',n)}catch(e){}syncThemeBtn();setAppIcon()})};
syncThemeBtn();

/* ================= APP UPDATES ================= */
// The Android app installed from the download link can't update itself, so it looks for a newer release on GitHub
// (when it opens, at most every 6 hours) and offers it. The website updates on its own, so this is the app only.
const UPD_API='https://api.github.com/repos/MaherAlShokry/brew-bench/releases/latest',APK_URL='https://github.com/MaherAlShokry/brew-bench/releases/latest/download/brew-bench.apk';
const appVersion=()=>NATIVE&&typeof APP_VERSION==='string'&&/^\d+(\.\d+)*$/.test(APP_VERSION)?APP_VERSION:'';
const verNewer=(a,b)=>{const x=String(a).replace(/^v/,'').split('.').map(n=>+n||0),y=String(b).replace(/^v/,'').split('.').map(n=>+n||0);
  for(let i=0;i<Math.max(x.length,y.length);i++){if((x[i]||0)!==(y[i]||0))return (x[i]||0)>(y[i]||0)}return false};
let UPD=load('bb-upd',{});if(!UPD||typeof UPD!=='object')UPD={};
const updLatest=()=>typeof UPD.latest==='string'&&/^v?\d+(\.\d+)*$/.test(UPD.latest)&&verNewer(UPD.latest,appVersion())?UPD.latest.replace(/^v/,''):'';
function updNote(){const l=updLatest();return l?'Version '+l+' is ready to install.':UPD.at?'Up to date. Checked '+fmtAgo(UPD.at)+'.':'Updates are checked when the app opens.'}
const fmtAgo=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' days ago'};
async function checkUpdate(force){if(!appVersion()||navigator.onLine===false)return null;
  if(!force&&UPD.at&&Date.now()-UPD.at<6*3600e3){showUpdate();return updLatest()}
  try{const ctl=new AbortController(),t=setTimeout(()=>ctl.abort(),8000);const r=await fetch(UPD_API,{headers:{Accept:'application/vnd.github+json'},signal:ctl.signal});clearTimeout(t);
    if(!r.ok)return null;const j=await r.json();if(j&&typeof j.tag_name==='string')UPD.latest=j.tag_name;UPD.at=Date.now();save('bb-upd',UPD)}catch(e){return null}
  showUpdate(force);return updLatest()}
// A small card above the bottom bar. "Later" hides it until a newer version still, or for three days.
function showUpdate(force){const l=updLatest(),old=$('updcard');if(!l||(!force&&UPD.later===l&&Date.now()-(UPD.laterAt||0)<3*864e5)){if(old)old.remove();return}
  if(old)return;const c=document.createElement('div');c.id='updcard';c.className='updcard';c.setAttribute('role','status');
  c.innerHTML='<span class="upd-ic" aria-hidden="true">'+ico('download','#4F8A74')+'</span><span class="upd-tx"><b>Update ready</b><small>'+esc(appVersion())+' → '+esc(l)+'</small></span>'+
    pbtn('dl','id="upd-go"','Update','main')+'<button type="button" class="upd-x" id="upd-later" aria-label="Later">'+lIc('x')+'</button>';
  document.body.appendChild(c);
  $('upd-go').onclick=()=>{c.remove();toast('Downloading the new version. Open it when it finishes to install');openLink(APK_URL)};
  $('upd-later').onclick=()=>{UPD.later=l;UPD.laterAt=Date.now();save('bb-upd',UPD);c.classList.add('out');setTimeout(()=>c.remove(),260)}}
if(appVersion()){setTimeout(()=>checkUpdate(),4000);document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')checkUpdate()})}
document.addEventListener('click',e=>{if(e.target.closest('#st-updgo')){toast('Downloading the new version. Open it when it finishes to install');openLink(APK_URL);return}
  if(e.target.closest('#st-upd')){const b=e.target.closest('#st-upd');b.disabled=true;b.querySelector('span').textContent='Checking…';
  checkUpdate(true).then(l=>{if(l===null)toast('Couldn’t check just now. Try again when you’re online');else if(!l)toast('You have the latest version');
    // Only the version card is drawn again (redrawing the whole page replayed the switches above it).
    const card=document.querySelector('#settings-in .appver:not(.getapp)');if(card)card.outerHTML=appverHTML()})}});

/* ================= A COFFEE FACT A DAY ================= */
// One thing worth knowing from Explore each day, taking the kinds in turn (a word, a variety, an origin, a process, a
// technique, a moment in history, a champion) and a different one of each kind every time it comes round. The same day
// gives the same fact, on the Explore page and in the notification.
const FACT_KINDS=['word','variety','origin','process','tech','history','champ'];
function factFor(day){const k=FACT_KINDS[((day%7)+7)%7],round=Math.floor(day/7),pick=n=>(Math.imul(round+1,2654435761)>>>0)%n;
  const trim=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();if(t.length<=n)return t;const c=t.slice(0,n),i=c.lastIndexOf('. ');return i>n*.45?c.slice(0,i+1):c.slice(0,c.lastIndexOf(' '))+'…'};
  if(k==='word'){const w=GLOSSARY[pick(GLOSSARY.length)];return{k,tag:'Coffee word',title:w[0],text:trim(w[2],230),go:{word:w[0]}}}
  if(k==='variety'){const vs=V.filter(v=>v.story&&v.fam!=='species'),v=vs[pick(vs.length)];return{k,tag:'Variety',title:v.name,text:trim(v.story,230),go:{variety:v.id}}}
  if(k==='origin'){const ks=Object.keys(O).filter(x=>O[x].hist),id=ks[pick(ks.length)],o=O[id];return{k,tag:'Origin',title:o.name,text:trim(o.hist,230),go:{origin:id}}}
  if(k==='process'){const ks=Object.keys(PROCESSES),id=ks[pick(ks.length)],p=PROCESSES[id];return{k,tag:'Process',title:p.name,text:trim(p.char,230),go:{process:id}}}
  if(k==='tech'){const t=TECH[pick(TECH.length)];return{k,tag:'Technique',title:t[1],text:trim(t[2]+' '+t[3],230),go:{tab:'tech'}}}
  if(k==='history'){const t=TIMELINE[pick(TIMELINE.length)];return{k,tag:'From history',title:t[1],text:trim(t[0]+'. '+t[2],230),go:{tab:'history'}}}
  const cs=CHAMPS.filter(c=>c.note),c=cs[pick(cs.length)];return{k:'champ',tag:'Champions',title:c.who+', '+COMPS[c.c].short+' '+c.y,text:trim(c.note+(c.coffee?' Brewed with '+c.coffee+'.':''),230),go:{champ:CHAMPS.indexOf(c)}}}
// A fact's notification with some character: a label that reads like a heading (a postcard from an origin, a plant to
// meet), the hook in a soft panel and the rest under it, a line of quick facts, coloured chips, and on an origin's (or a
// variety's homeland's) tile its flag.
function factExtra(f){const g=f.go||{},dots=a=>a.filter(Boolean).slice(0,3).map(n=>[n,bbReady(()=>tnColor)?tnColor(n)||'#A59C93':'#A59C93']);
  try{if(f.k==='origin'&&O[g.origin]){const o=O[g.origin],fl=(ALLO()[g.origin]||{}).flag||'';
      return{eyebrow:'Coffee atlas · '+(o.reg?o.reg[0].toUpperCase()+o.reg.slice(1):'Origin'),label:'Postcard from '+o.name,emoji:fl,meta:[o.alt?'⛰ '+o.alt:'',o.harvest&&o.harvest!=='Varies'?'🧺 '+o.harvest:''].filter(Boolean).join('  ·  '),
        chips:(o.vars||[]).slice(0,3).map(v=>[VBY[v]?VBY[v].name.replace(/\s*\(.*\)$/,''):v,'#6B8E4E'])}}
    if(f.k==='variety'&&VBY[g.variety]){const v=VBY[g.variety],fm=FAM[v.fam],home=(v.grown||[])[0],fl=home&&ALLO()[home]?ALLO()[home].flag:'';
      return{eyebrow:'Variety · '+(fm?fm.name:''),label:'Meet the plant',emoji:fl,tile:fm&&fm.color,meta:[v.origin||'',v.year||''].filter(Boolean).join('  ·  '),chips:dots(v.notes||[])}}
    if(f.k==='process'&&PROCESSES[g.process]){const pr=PROCESSES[g.process];return{eyebrow:'Process',label:'From cherry to cup',chips:dots(pr.notes||[])}}
    if(f.k==='tech')return{eyebrow:'Technique',label:'Try it tomorrow'};
    if(f.k==='history')return{eyebrow:'From history',label:'From the archives'};
    if(f.k==='champ'){const c=CHAMPS[g.champ],cp=c&&COMPS[c.c];return{eyebrow:'Champions',label:'Championship moment',emoji:c&&c.from&&ALLO()[c.from]?ALLO()[c.from].flag:'',meta:cp?cp.name+' · '+c.y:''}}
    return{eyebrow:'Coffee word',label:'Say it like a barista'}}catch(e){return{eyebrow:'Did you know · '+f.tag,label:'Did you know'}}}
// The top of Explore: one "Today in coffee" card, in the same panel as the rest of the app, with the word of the day and
// the day's fact (on word days, the word of the day already is one). Each reads in whole sentences and opens in full.
const FACT_TILE={word:['book','#9A7390'],variety:['leaf','#B5533C'],origin:['globe','#4F8A74'],process:['flask','#D2A04A'],tech:['drop','#6B8E4E'],history:['hourglass','#8A5A3B'],champ:['trophy','#C9964A']};
// Whole sentences up to about n characters. A sentence ends at . ! or ? followed by a space and a capital, a digit or a
// quote; not after an initial or a short abbreviation ("C. arabica", "c. 1670", "e.g."), and never inside a number
// ("1.3"), so no words go missing.
const SENT_ABBR=/(?:^|[\s(\["“‘'])(?:[A-Za-z]|c|ca|e\.g|i\.e|vs|approx|St|Dr|Mt|No)\.$/;
const sentenceParts=t=>{const out=[];let cur='';for(const w of t.split(/(?<=[.!?])\s+/)){cur=cur?cur+' '+w:w;if(/[.!?]$/.test(cur)&&!SENT_ABBR.test(cur)){out.push(cur);cur=''}}if(cur)out.push(cur);return out};
const sentences=(t,n)=>{t=String(t||'').replace(/\s+/g,' ').trim();if(t.length<=n)return t;let o='';
  for(const p of sentenceParts(t)){if((o?o+' '+p:p).length>n)break;o=o?o+' '+p:p}return o||t.slice(0,n).replace(/\s+\S*$/,'')+'…'};
function todayCard(day,w,more){const f=factFor(day);
  // Today in coffee, as the Beans page's hero: an espresso card with the date in a frosted pill, the word of the day as
  // its big title with what it means, a stack of cards drawn at its side, and the day's fact on a frosted panel at its
  // foot. A coffee from your cabinet follows as a frosted row.
  let ft=f.text,yr='';const m=f.k==='history'&&/^(\d{3,4}s?)\.\s+/.exec(ft);if(m){yr=m[1];ft=ft.slice(m[0].length)}
  const chev='<svg class="td-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
  const stack='<span class="xh-stack" aria-hidden="true"><i></i><i></i><i><b>'+esc(w[0].charAt(0).toUpperCase())+'</b><em>'+esc(w[0].charAt(0).toLowerCase())+'</em></i></span>';
  return '<div class="today xhero" role="region" aria-label="Today in coffee"><div class="td-head"><h2>Today in coffee</h2><span class="xh-pill">'+esc(new Date().toLocaleDateString(undefined,{weekday:'short',day:'numeric',month:'short'}))+'</span></div>'+stack+
    '<button type="button" class="td-row xh-word" data-word="'+esc(w[0])+'"><span class="td-t"><small>Word of the day</small><b>'+esc(w[0])+'</b><span>'+esc(sentences(w[2],150))+'</span></span></button>'+
    (f.k==='word'?'':'<button type="button" class="td-row xh-fact" data-fact="'+day+'"><span class="td-t"><small>'+esc(f.tag==='From history'?'From history':'Did you know')+(yr?' · '+yr:'')+'</small><b>'+esc(f.title)+'</b><span>'+esc(sentences(ft,150))+'</span></span>'+chev+'</button>')+'</div>'+(more||'')}
// Opens what a fact is about; false when there is nothing to open for it.
function goFact(g){if(!g)return false;if(g.word){if(!GBY[g.word])return false;openWord(g.word)}else if(g.variety)openVariety(g.variety);else if(g.origin){showTab('map');selectOrigin(g.origin,true)}
  else if(g.process)openProcess(g.process);else if(g.champ!=null&&CHAMPS[g.champ]){showTab('champs');openChamp(CHAMPS[g.champ])}else if(g.tab)showTab(g.tab);else return false;return true}
$('explore-in').addEventListener('click',e=>{const f=e.target.closest('[data-fact]');if(f){e.stopPropagation();goFact(factFor(+f.dataset.fact).go)}},true);
// In the Android app it can also arrive as a notification: the next two weeks are scheduled ahead, and again on opening.
let LEARN=(v=>({on:!!(v&&v.on),t:v&&/^\d\d:\d\d$/.test(v.t)?v.t:'19:00'}))(load('bb-learn',null));
const FIDS=[...Array(14)].map((_,i)=>7201+i);
async function scheduleFacts(){const ln=window.BEANS_OK&&LN();if(!ln)return false;
  try{await ln.cancel({notifications:FIDS.map(id=>({id}))})}catch(e){}
  if(!LEARN.on)return dailyNotes('fact',[]);const [h,m]=LEARN.t.split(':').map(Number),now=new Date(),list=[];
  for(let i=0;i<14;i++){const at=new Date(now.getFullYear(),now.getMonth(),now.getDate()+i,h,m);if(at<=now)continue;const day=Math.floor((at-at.getTimezoneOffset()*6e4)/864e5),f=factFor(day);
    const t=FACT_TILE[f.k]||FACT_TILE.word,open='fact:'+JSON.stringify(f.go||null);
    const x=factExtra(f),pts=sentenceParts(String(f.text||'').replace(/\s+/g,' ').trim()),hook=pts[0]||f.text,more=sentences(pts.slice(1).join(' '),200);
    list.push(Object.assign({id:FIDS[i],at,tag:'Coffee fact',title:f.title,body:f.text,open,line:x.line||sentences(f.text,90),eyebrow:x.eyebrow,
      note:hook,noteLabel:x.label,more,meta:x.meta||'',chips:x.chips||[],icon:t[0],tile:x.tile||t[1],acts:f.go?[['Read more',open]]:[]},x.emoji?{emoji:x.emoji}:{}))}
  return dailyNotes('fact',list)}
async function setLearn(on){const ln=window.BEANS_OK&&LN();
  if(on&&!LEARN.on){if(!ln){toast('Phone reminders work in the Android app');return false}
    try{let p=await ln.checkPermissions();if(p.display!=='granted')p=await ln.requestPermissions();if(p.display!=='granted'){toast('Allow notifications for Brew Bench in your phone’s settings first');return false}}catch(e){toast('Couldn’t turn on reminders');return false}}
  LEARN.on=on;save('bb-learn',LEARN);await scheduleFacts();if(on)toast('Your coffee fact arrives at '+LEARN.t);return true}
setTimeout(()=>{const ln=window.BEANS_OK&&LN();if(!ln)return;if(LEARN.on)scheduleFacts()},3200);
// The app can stay open in the background for days: coming back to it on a new day schedules both daily notes again,
// so they follow your cabinet and brews as they are now (opening it fresh does the same, above).
{let day=new Date().toDateString();document.addEventListener('visibilitychange',()=>{if(document.visibilityState!=='visible')return;const d=new Date().toDateString();if(d===day)return;day=d;
  try{if(window.BEANS_OK&&LN()){if(REMIND.on)scheduleReminders();if(LEARN.on)scheduleFacts()}}catch(e){}})}

// The pour and steam on the hero play once per launch. Coming back to a page would otherwise restart them (a hidden
// element's animations start over when it shows again), keeping the phone busy for seconds on every visit.
setTimeout(()=>document.documentElement.classList.add('deco-rest'),14000);
// Settings > Grind settings: each of your grinders, with a nudge for all its recipes and a setting per brewer. Recipes,
// the dial-in, the brew timer and grinder conversions all read from these.
function grindChanged(){BOFF={};save('bb-base3',BASE);save('bb-goff',GOFF);retuneIfAuto();if(BUILT.recipes){renderRecipes();renderRHome()}
  if(typeof renderGrindMap==='function'&&BUILT.process)try{renderGrindMap()}catch(e){}if(BUILT.gear)renderMatch();renderCal();renderGrindSet()}
let GSPREV={};
function renderGrindSet(){const el=$('st-grind');if(!el)return;const open=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.g)),sx=el.scrollLeft;
  const nudge=g=>{const n=gOff(g);return n?Math.abs(n)+' click'+(Math.abs(n)===1?'':'s')+' '+(n<0?'finer':'coarser')+' on every recipe':'Every recipe as the app sets it'};
  // Each grinder as a card you swipe to: its drawing and name, then a real knob, knurled, that turns a notch for each
  // click, with finer and coarser either side and the V60 setting it gives under it. Each brewer folds below.
  const knob=(g,n)=>{let kn='';for(let i=0;i<48;i++){const A=i/48*Math.PI*2;kn+='<line x1="'+(100+Math.cos(A)*74).toFixed(1)+'" y1="'+(100+Math.sin(A)*74).toFixed(1)+'" x2="'+(100+Math.cos(A)*80).toFixed(1)+'" y2="'+(100+Math.sin(A)*80).toFixed(1)+'"/>'}
    // Round the knob, a track from finer (left) to coarser (right), lit from the top to where the knob sits.
    const P=d=>{const A=(d-90)*Math.PI/180;return (100+Math.cos(A)*93).toFixed(1)+' '+(100+Math.sin(A)*93).toFixed(1)},arc=(a,z,c)=>'<path class="arc '+c+'" d="M'+P(a)+' A93 93 0 0 '+(z>a?1:0)+' '+P(z)+'"/>';
    const dd=clamp(n,-10,10)*12;let sc=arc(-120,-3,'f')+arc(3,120,'c')+(n?arc(0,dd,'on'+(n<0?' fn':'')):'')+'<circle class="zero" cx="100" cy="7" r="3"/>';
    const deg=clamp(n,-10,10)*12,from=clamp(GSPREV[g]!=null?GSPREV[g]:n,-10,10)*12;
    return '<svg class="gx-knob" viewBox="0 0 200 200" aria-hidden="true"><g class="sc">'+sc+'</g><circle class="rim" cx="100" cy="100" r="80"/><g class="kn">'+kn+'</g>'+
      '<g class="turn" style="--from:'+from+'deg;--to:'+deg+'deg"><circle class="face" cx="100" cy="100" r="66"/><circle class="dot" cx="100" cy="46" r="7"/></g></svg>'};
  const gs=MYG.filter(g=>GRINDERS[g]);el.classList.toggle('gx-one',gs.length<2);
  el.innerHTML=gs.map(g=>{const G=GRINDERS[g],bs=MODEL.filter(LISTED).filter(b=>canGrind(g,b)),mine=bs.filter(b=>BASE[g]&&BASE[g][b]!=null).length,n=gOff(g),k=gkind(g),v6=canGrind(g,'v60')?base(g,'v60'):null;
      return '<div class="setgroup gs gx-tune gx-'+k+(n?' moved':'')+'" data-g="'+g+'"><div class="gx-th">'+gxD(GICO[k])+'<span class="mt"><b>'+esc(G.full||G.name)+'</b><small>'+nudge(g)+'</small></span></div>'+
        '<div class="gx-kn"><div class="gx-kb gs-all"><button type="button" data-gall="-1" aria-label="All recipes one click finer"><span>−</span><small>Finer</small></button>'+
        '<div class="gx-kw">'+knob(g,n)+'<output class="gx-kv"><b>'+(n>0?'+':'')+n+'</b><small>'+(n?'click'+(Math.abs(n)===1?'':'s'):'as set')+'</small></output></div>'+
        '<button type="button" data-gall="1" aria-label="All recipes one click coarser"><span>+</span><small>Coarser</small></button></div>'+
        (v6!=null?'<span class="gx-v6">'+brewArt('v60')+'V60 now <b>'+esc(dial(g,v6))+'</b></span>':'')+'</div>'+
        '<details class="gs-each" data-g="'+g+'"'+(open.has(g)?' open':'')+'><summary>Each brewer'+(mine?' <i><b>'+mine+'</b>set by you</i>':'')+'</summary><div class="gs-list gx-bl">'+
        [...new Set(bs.map(b=>BREWERS[b].type))].map(t=>'<div class="gx-blk" style="--gc:'+TYCOL[t]+'"><h5><i aria-hidden="true"></i>'+esc(t)+'</h5>'+bs.filter(b=>BREWERS[b].type===t).map(b=>{const v=base(g,b),own=BASE[g]&&BASE[g][b]!=null,pc=((clamp(v,G.min,G.max)-G.min)/(G.max-G.min)*100).toFixed(1);
          return '<div class="gs-row'+(own?' own':'')+'" data-b="'+b+'"><span class="gx-ba" aria-hidden="true">'+brewArt(b)+'</span><span class="gs-n"><b>'+esc(BREWERS[b].name)+'</b><span class="gx-mb"><span class="gx-mt" aria-hidden="true"><i style="left:'+pc+'%"></i></span>'+(own?'<button type="button" class="gx-yr" data-gbreset aria-label="'+esc(BREWERS[b].name)+': back to the app’s setting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>Reset</button>':'')+'</span></span>'+
          '<div class="stepper"><button type="button" data-gb="-1" aria-label="'+esc(BREWERS[b].name)+': one click finer">−</button><output title="'+esc(dialHint(g,v))+'">'+esc(dial(g,v))+'</output><button type="button" data-gb="1" aria-label="'+esc(BREWERS[b].name)+': one click coarser">+</button></div></div>'}).join('')+'</div>').join('')+
        '</div>'+(mine||gOff(g)?'<div class="actions"><button type="button" class="btn ghost" data-greset>Back to the app’s settings for '+esc(G.name)+'</button></div>':'')+'</details></div>'}).join('');
  el.scrollLeft=sx;gs.forEach(g=>{GSPREV[g]=gOff(g)})}
document.addEventListener('click',e=>{const el=e.target.closest('#st-grind [data-gall],#st-grind [data-gb],#st-grind [data-gbreset],#st-grind [data-greset]');if(!el)return;
  const g=el.closest('[data-g]').dataset.g,G=GRINDERS[g];
  if(el.dataset.gall){GOFF[g]=clamp(gOff(g)+(+el.dataset.gall),-40,40);if(!GOFF[g])delete GOFF[g]}
  else if(el.dataset.gb){const b=el.closest('[data-b]').dataset.b,now=base(g,b),nv=clamp(now+(+el.dataset.gb),G.min,G.max);(BASE[g]=BASE[g]||{})[b]=nv-gOff(g)}
  else if(el.hasAttribute('data-gbreset')){const b=el.closest('[data-b]').dataset.b;if(BASE[g])delete BASE[g][b]}
  else{delete BASE[g];delete GOFF[g];toast(G.name+' is back to the app’s settings')}
  grindChanged()});
// The welcome on Brew: good morning (or afternoon, evening, a late-night brew) by your nickname, and a line of
// coffee wisdom that changes each day. Tap it for another.
const WISDOM=[['Grind fresh, brew slow, taste twice.'],['The best grinder is the one you adjust by taste, not by number.'],['A good cup starts the night before: rest your beans, fill your kettle.'],
  ['Sour means go finer. Bitter means go coarser. Everything else is detail.'],['Coffee is a fruit. Brew it like you want to taste the fruit.'],['Patience in the bloom is flavour in the cup.'],
  ['Every bag tells you where it grew. Listen with your first sip.'],['Change one thing at a time, and write it down.'],['Water is ninety-eight per cent of your cup. Choose it well.'],
  ['A slow pour is a quiet conversation with the bed.'],['The freshest beans in the world still need a few days to settle.'],['Good coffee is shared coffee.'],
  ['Taste as it cools: the truth of a cup comes out at the end.'],['Weigh your coffee, and you can repeat your best cup.'],['Clean gear, clean cup.'],
  ['Light roasts ask for heat; dark roasts ask for gentleness.'],['There is no wrong cup, only the next adjustment.'],['A flat bed is an even extraction.'],
  ['Behind every cup are hands that picked each cherry.'],['Brew for yourself first, then for the people you love.'],['The sweet spot is a place you find, not a number you set.'],
  ['Coffee rewards curiosity: try one new origin this month.'],['Smell the grounds before you pour. It is the cup in a preview.'],['Your palate is the best instrument in the room.'],
  ['Small changes, big cups.'],['The best brew is the one you are drinking now.'],
  ['A cup of coffee commits one to forty years of friendship.','Turkish proverb'],['Coffee should be black as hell, strong as death and sweet as love.','Old saying'],
  ['The first cup is for the guest, the second for pleasure, the third for the sword.','Arabian saying, on serving qahwa'],['Coffee and love taste best when hot.','Ethiopian saying'],
  ['Buna dabo naw: coffee is our bread.','Ethiopian saying']];
function welcomeHTML(when){const d=when||new Date(),h=d.getHours(),t=h<5?'night':h<12?'morning':h<17?'day':h<22?'evening':'night';
  const hi={morning:['☀️','Good morning'],day:['☕','Good afternoon'],evening:['🌙','Good evening'],night:['✨','Late-night brew']}[t];
  // One line a day, the same all day.
  const nick=window.PROFILE_OK&&PROFILE&&PROFILE.nick||ME||'',day=Math.floor((d.getTime()-d.getTimezoneOffset()*6e4)/864e5),[q,by]=WISDOM[((day*7)%WISDOM.length+WISDOM.length)%WISDOM.length];
  // A small greeting, then the question of the moment as the page's title.
  const ask={morning:'What are we brewing today?',day:'What’s in the cup this afternoon?',evening:'What are we brewing tonight?',night:'One more cup, made well?'}[t];
  return{t,html:'<div class="wl-top"><span class="wl-ic" aria-hidden="true">'+hi[0]+'</span><span class="wl-date">'+esc(d.toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'}))+'</span></div>'+
    '<p class="wl-hi">'+hi[1]+(nick?', <em>'+esc(nick)+'</em>':'')+'</p><h2 class="wl-ask">'+ask+'</h2>'+seasonTipHTML(),
    // The day's line of coffee wisdom: off the Brew page for now, kept here for a place of its own.
    wis:'<figure class="wl-qf"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18v-5.5C4 8.4 6.4 5.6 10 5l.6 1.9C8.4 7.6 7.4 9 7.3 11H10v7H4zm10 0v-5.5c0-4.1 2.4-6.9 6-7.5l.6 1.9c-2.2.7-3.2 2.1-3.3 4.1H20v7h-6z"/></svg>'+
    '<span class="wl-k">Today\u2019s coffee wisdom</span><blockquote class="wl-q">'+esc(q)+'</blockquote>'+(by?'<figcaption class="wl-by">'+esc(by)+'</figcaption>':'')+'</figure>'}}
// The greeting, its question and (with Seasons) the season's line head the page.
function renderWelcome(){try{meGreet()}catch(e){}const el=$('welcome');if(!el)return;const w=welcomeHTML();if(el._h!==w.html){el.innerHTML=w.html;el._h=w.html}}
renderWelcome();
// The small result bar floats in only while you're changing settings (the setup, the knobs or the sliders are on
// screen) and the cup and its verdict have scrolled up out of sight; elsewhere it would sit on the page's headings.
{const mr=$('minires'),vd=document.querySelector('#dial .dverdict'),zones=['#dial .dsetup','#dknobs','#dial .dtune'].map(s=>document.querySelector(s)).filter(Boolean);
  if(mr&&vd&&'IntersectionObserver' in window){let vdOff=false;const zon=new Set();let shown=false;const upd=()=>{const on=vdOff&&zon.size>0;if(on===shown)return;shown=on;
      // The band hangs from the top bar's lower edge (its height depends on the phone's status bar), read once per showing.
      if(on){const ab=$('appbar');if(ab)mr.style.setProperty('--mr-top',Math.round(ab.getBoundingClientRect().bottom)+'px')}mr.classList.toggle('mr-show',on)};
    new IntersectionObserver(es=>{for(const e of es)vdOff=!e.isIntersecting&&e.boundingClientRect.top<0;upd()},{rootMargin:'-90px 0px 0px 0px'}).observe(vd);
    const io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?zon.add(e.target):zon.delete(e.target);upd()},{rootMargin:'-140px 0px -35% 0px'});zones.forEach(z=>io.observe(z))}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderWelcome()});
/* ================= INIT ================= */
// Drawings that loop (the pour on the Dial-in page) pause while they're out of sight, so the phone isn't redrawing
// something nobody can see.
if('IntersectionObserver' in window){const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('offscreen',!e.isIntersecting)));
  new Set([...document.querySelectorAll('.stream,.steam')].map(x=>x.closest('svg')).filter(Boolean)).forEach(x=>io.observe(x))}
// Label each cell with its column heading so tables can stack into cards on phones.
document.querySelectorAll('table.ref').forEach(t=>{const hs=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((c,i)=>{if(hs[i])c.dataset.label=hs[i]}))});
// If saved settings ever stop the app from starting, clear them (the brew log and scans are kept) and retry once.
// The dial-in's recipe, by key. A state saved before keys were kept points at the list as it was then (76 built-in
// recipes); the ones folded together lead to the recipe they joined.
{const ADDED_SINCE=new Set(['r:tetsu-kasuya-10-pour','r:tetsu-kasuya-10-pour-on-the-neo','r:kono-three-pours','r:kono-for-light-roasts','r:melitta-three-pours','r:melitta-for-two','r:flower-dripper-bloom-and-one-pour','r:flower-dripper-for-two','r:mugen-two-pours','r:iced-mugen','r:bee-house-two-pours','r:bee-house-light-roast','r:orea-three-pours','r:iced-orea','r:tricolate-with-a-bloom','r:tricolate-small-cup','r:origami-with-cone-papers','r:one-cup-chemex','r:iced-april-brewer','r:pulsar-one-cup','r:clever-with-a-bloom']);
 const OLD_GONE={22:'r:mugen-small-cup',26:'r:kalita-for-darker-roasts',43:'r:ristretto',44:'r:long-shot-allonge',53:'r:4-6-sweeter',54:'r:4-6-lighter-and-cleaner',55:'r:4-6-fuller-body',59:'r:two-cup-v60',64:'r:chemex-for-one',65:'r:kalita-big-batch',73:'r:ready-to-drink-cold-brew',32:'r:kasuya-hybrid-on-the-neo'};
  const st=load('bb-state',{});let i=null;
  if(typeof st.reck==='string')i=rByKey(st.reck);
  else if(Number.isInteger(st.rec)&&st.rec>=0){
    // Recipes added since then aren't in that old list (list each new built-in recipe's key in ADDED_SINCE), so count past them.
    const j=st.rec-Object.keys(OLD_GONE).filter(k=>+k<st.rec).length,old=RECIPES.map((r,n)=>n).filter(n=>!ADDED_SINCE.has(rkey(RECIPES[n])));
    i=OLD_GONE[st.rec]?rByKey(OLD_GONE[st.rec]):old[j]}
  // A fresh start (reopening the app) begins with no recipe, so the saved one isn't brought back.
  if(!FRESH_OPEN&&(st.rec!=null||st.reck)){S.rec=i!=null&&i>=0&&RECIPES[i]?i:null;if(S.rec==null)S.tuned=null}}
// Once: a recipe picked before the bloom followed the recipe kept the brewer's usual bloom, which moved every pour later.
// If you never changed that bloom yourself, it becomes the recipe's own (a bloom you set stays).
try{if(!localStorage.getItem('bb-bloomfix')){const r=S.rec!=null&&RECIPES[S.rec],rb=r&&recBloom(r);
  if(rb!=null&&S.tuned&&S.tuned.bloom===S.bloom&&S.bloom!==rb){const B=BREWERS[S.brewer];if(B){S.bloom=clamp(rb,B.bloom.min,B.bloom.max);S.tuned.bloom=S.bloom;save('bb-state',S)}}
  localStorage.setItem('bb-bloomfix','1')}}catch(e){}
try{initDial();render();renderCalc();renderTS();renderStars();renderLog();initScan();}
catch(err){let retried=false;try{retried=sessionStorage.getItem('bb-reset')==='1';sessionStorage.setItem('bb-reset','1')}catch(e){}
  if(!retried){try{['bb-state','bb-plan','bb-scan','bb-calc','bb-base3'].forEach(k=>localStorage.removeItem(k))}catch(e){}location.reload()}throw err}
try{sessionStorage.removeItem('bb-reset')}catch(e){}
applyUI();
{let h=location.hash.slice(1);if(h==='more')h='settings';if(!openRoute(h)){if(h&&$(h)&&$(h).tagName==='SECTION')showTab(h,true);else if(!h&&UI.start!=='dial'&&$(UI.start))showTab(UI.start,true);else{document.documentElement.dataset.tab='dial';syncShell('dial')}}}
// Moves animate only once the app has opened: the first page appears in place.
requestAnimationFrame(()=>{NAV_READY=true});
// The + on a page slips away while you scroll down through it and comes back as soon as you scroll up, stop near the
// end of the page, or change page; never while its menu is open. One read of the scroll per frame at most.
// Only a scroll you make (a finger or the wheel) moves it: the app's own scrolls (back to a page's place) leave it be.
{let lastY=scrollY,raf=0,acc=0,gest=-1e9;for(const ev of ['touchmove','wheel'])addEventListener(ev,()=>{gest=performance.now()},{capture:true,passive:true});const fabOf=()=>{const s=curSec();return s&&s.querySelector(':scope>.fab')};
  const set=(f,away)=>{if(f&&f.classList.contains('away')!==away)f.classList.toggle('away',away)};
  // The tab bar goes with it on every page (phones): more room to read, back the moment you scroll up.
  // The class goes on the bar itself, not the page: on <html> it made the browser restyle every element of a long list
  // each time the bar came or went while you scrolled.
  const H=document.querySelector('.bottomnav')||document.documentElement,setNav=away=>{if(H.classList.contains('nav-away')!==away)H.classList.toggle('nav-away',away)};
  addEventListener('scroll',()=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;const y=scrollY,d=lastY==null?0:y-lastY;lastY=y;const f=fabOf();if(FAB_OPEN)return;
    if(performance.now()-gest>700){acc=0;return}
    acc=Math.sign(d)===Math.sign(acc)?acc+d:d;
    const end=y+innerHeight>=document.documentElement.scrollHeight-80;
    if(y<80||end||acc<-12){set(f,false);setNav(false)}else if(acc>24){set(f,true);setNav(true)}})},{passive:true});
  // (Where the page is isn't read here: reading it in the middle of a tab change laid the new page out on the spot,
  // inside the tap; the next scroll starts counting from wherever that is.)
  FAB_SHOW=()=>{lastY=null;acc=0;document.querySelectorAll('.fab.away').forEach(f=>f.classList.remove('away'));setNav(false)}}
// The + steps aside while something you'd tap sits under it: the diary's Add bar near the bottom of the screen, where
// the + floats (it covered Add). An intersection watch on the bottom band of the screen, so scrolling reads nothing.
var FAB_SHY=(()=>{if(!window.IntersectionObserver)return()=>{};let io=null,h=0;const hits=new Set();
  const mk=()=>{h=innerHeight;if(io)io.disconnect();io=new IntersectionObserver(es=>{for(const e of es)e.isIntersecting?hits.add(e.target):hits.delete(e.target);
    for(const x of [...hits])if(!x.isConnected)hits.delete(x);const on=hits.size>0;document.querySelectorAll('main section.on>.fab').forEach(f=>{if(f.classList.contains('shy')!==on)f.classList.toggle('shy',on)})},
    {rootMargin:'-'+Math.max(0,h-220)+'px 0px 0px 0px'})};
  const all=new Set();addEventListener('resize',()=>{if(Math.abs(innerHeight-h)<60||!io)return;mk();for(const x of [...all])x.isConnected?io.observe(x):all.delete(x)},{passive:true});
  return el=>{if(!io)mk();for(const x of [...all])if(!x.isConnected){all.delete(x);io.unobserve(x)}all.add(el);io.observe(el)}})();
initDacts();
// Pages with a + are marked once here (and again by showTab), so the first page has its room too.
[...SECS].forEach(s=>{if(s.querySelector(':scope>.fab'))s.classList.add('fabbed')});
{const s=curSec();$('toast').classList.toggle('lift',!!(s&&s.classList.contains('fabbed')))}
prebuildTabs();
if(GROUP)startStream();
if(window.claude&&window.claude.use){
  window.claude.use('sample').then(async s=>{SAMPLE=s;if(!s)return;
    try{const l=await s.limits();IMGS=!!(l&&l.images);if(IMGS)$('scan-file').accept=$('scan-cam').accept=l.images.mediaTypes.join(',')}catch(e){IMGS=false}
    $('scan-go').disabled=!SFILE}).catch(()=>{});
  window.claude.use('downloads').then(d=>{DL=d;renderLog()}).catch(()=>{});
}else{$('scan-status').hidden=true}

/* ---------- The speed log: the slowest taps, kept on this phone ----------
   The phone's own measure of each tap (Event Timing): from the touch to the next frame on screen. The 40 slowest are
   kept here only (never synced or sent anywhere), with what was tapped and on which page, so a slow spot can be found on
   the real phone and shared as a list. Hidden: tap "Settings" at the top of Settings five times, or open #speed. */
let SP_GEN=0,SP_CLEAR_T=-1;
const SPEED_K='bb-speed';let SPEED=(()=>{try{const a=JSON.parse(localStorage.getItem(SPEED_K)||'[]');return Array.isArray(a)?a.filter(x=>x&&+x.d>0).slice(0,40):[]}catch(e){return[]}})(),SPEED_T=null;
function spWhat(el){if(!el||el.nodeType!==1)return'';const b=el.closest('button,a,[role=button],[role=tab],input,select,textarea,label,summary,.tile,.card,[data-v],[data-bean]')||el;
  const lab=(b.getAttribute('aria-label')||b.textContent||b.value||'').replace(/\s+/g,' ').trim().slice(0,32);
  return b.tagName.toLowerCase()+(b.id?'#'+b.id:b.classList[0]?'.'+b.classList[0]:'')+(lab?' “'+lab+'”':'')}
function spPage(){const d=(openDialogs(1)[0]||null),t=d&&d.querySelector('h2');const sec=curSec();return (sec?sec.id:'')+(d?' › '+(t?t.textContent.trim().slice(0,28):d.id||'sheet'):'')}
try{if(window.PerformanceObserver&&(PerformanceObserver.supportedEntryTypes||[]).includes('event'))
  new PerformanceObserver(l=>{let got=false;for(const e of l.getEntries()){if(!/^(pointerdown|pointerup|click|keydown|keyup|input|change)$/.test(e.name)||e.duration<64||e.startTime<=SP_CLEAR_T)continue;
      SPEED.push({d:Math.round(e.duration),w:Math.round(Math.max(0,e.processingStart-e.startTime)),p:Math.round(Math.max(0,e.processingEnd-e.processingStart)),k:e.name,el:spWhat(e.target),pg:spPage(),at:Date.now(),v:verTag()});got=true}
    if(!got)return;SPEED.sort((a,b)=>b.d-a.d);SPEED=SPEED.slice(0,40);clearTimeout(SPEED_T);SPEED_T=setTimeout(()=>{try{localStorage.setItem(SPEED_K,JSON.stringify(SPEED))}catch(e){}},2000)}).observe({type:'event',durationThreshold:64,buffered:true})}catch(e){}
/* Problem reports (opt-in, Settings › About): errors the page raised, an app that closed without being put away
   (the next start notices), and the slowest taps from the speed log, kept here only (40 at most) and sent only if you
   choose to, as text through the phone's own share sheet. Off by default; turning it off clears what was kept. */
var REPORTS=(()=>{try{const a=JSON.parse(localStorage.getItem('bb-reports')||'[]');return Array.isArray(a)?a.slice(0,40):[]}catch(e){return[]}})();
function saveReports(){try{if(REPORTS.length)localStorage.setItem('bb-reports',JSON.stringify(REPORTS));else localStorage.removeItem('bb-reports')}catch(e){}}
// Which build a report comes from: the Android app's version (or "web"), and the page's build stamp, so a report can be
// matched to the exact code that made it.
const verTag=()=>(appVersion()||'web')+(typeof BUILD_ID==='string'&&BUILD_ID?' build '+BUILD_ID.slice(0,7):'');
function noteProblem(k,msg){if(!UI.reports)return;REPORTS.unshift({k,m:String(msg||'').slice(0,240),pg:spPage(),at:Date.now(),v:appVersion()||'web'});REPORTS=REPORTS.slice(0,40);saveReports()}
addEventListener('error',e=>{if(e&&e.message)noteProblem('error',e.message+(e.filename?' ('+String(e.filename).split('/').pop()+':'+e.lineno+')':''))});
addEventListener('unhandledrejection',e=>{const r=e&&e.reason;noteProblem('error',r&&(r.message||String(r))||'A promise failed')});
// A start that finds the last visit wasn't put away (the page hidden) means it closed by itself.
try{if(localStorage.getItem('bb-running')==='1')noteProblem('restart','The app closed by itself, or was restarted by the phone');localStorage.setItem('bb-running','1')}catch(e){}
addEventListener('visibilitychange',()=>{try{localStorage.setItem('bb-running',document.hidden?'0':'1')}catch(e){}});
addEventListener('pagehide',()=>{try{localStorage.setItem('bb-running','0')}catch(e){}});
function reportText(){return 'Brew Bench problem report ('+verTag()+', '+navigator.userAgent.replace(/^.*?\(([^)]*)\).*$/,'$1').slice(0,60)+')\n\n'+
  (REPORTS.length?REPORTS.map((x,i)=>(i+1)+'. '+(x.k==='restart'?'Closed by itself':'Error')+': '+x.m+'  on '+(x.pg||'?')+'  ('+new Date(x.at).toLocaleString()+', '+x.v+')').join('\n'):'No problems noted.')+'\n\n'+speedText()}
async function sendReport(){const t=reportText();try{if(navigator.share){await navigator.share({title:'Brew Bench problem report',text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
  try{await navigator.clipboard.writeText(t);toast('Copied the report')}catch(e){saveFile('brew-bench-report.txt',new Blob([t],{type:'text/plain'}))}}
function speedText(){return 'Brew Bench speed log ('+verTag()+', '+navigator.userAgent.replace(/^.*?\(([^)]*)\).*$/,'$1').slice(0,60)+')\n'+
  (SPEED.length?SPEED.map((x,i)=>(i+1)+'. '+x.d+' ms  '+x.k+'  '+x.el+'  on '+x.pg+'  (wait '+x.w+', run '+x.p+', '+new Date(x.at).toLocaleString()+')').join('\n'):'No slow taps yet.')}
// How smoothly a page slid in: the frames in the half second after a tab change. A frame over 50 ms is a visible stutter;
// those go in the speed log with the slowest frame and how many were dropped, so a phone's own numbers can be shared.
function spSlide(id){if(!window.requestAnimationFrame||document.hidden)return;let last=performance.now();const t0=last,fr=[],gen=SP_GEN;
  const f=n=>{fr.push(n-last);last=n;if(n-t0<480)requestAnimationFrame(f);else{const worst=Math.round(Math.max(0,...fr)),drop=fr.reduce((a,x)=>a+Math.max(0,Math.round(x/16.7)-1),0);
    // (A slide measured before the log was cleared isn't added to the cleared log.)
    if(worst<50||document.hidden||gen!==SP_GEN)return;SPEED.push({d:worst,w:drop,p:Math.round(fr.reduce((a,x)=>a+x,0)),k:'slide',el:'Opening '+(($('ab-title')||{}).textContent||id),pg:id,at:Date.now(),v:appVersion()||'web'});
    SPEED.sort((a,b)=>b.d-a.d);SPEED=SPEED.slice(0,40);clearTimeout(SPEED_T);SPEED_T=setTimeout(()=>{try{localStorage.setItem(SPEED_K,JSON.stringify(SPEED))}catch(e){}},2000)}};
  requestAnimationFrame(f)}
function openSpeed(){const d=$('vd');
  const row=x=>'<li class="sp-row"><b class="sp-ms'+(x.d>=200?' bad':x.d>=120?' meh':'')+'">'+x.d+'<small>ms</small></b><span><b>'+esc(x.el||x.k)+'</b><small>'+esc((x.k==='slide'?'Slowest frame of the slide on '+(x.pg||'?')+' · '+x.w+' frame'+(x.w===1?'':'s')+' dropped':x.k+' on '+(x.pg||'?')+' · waited '+x.w+' ms, ran '+x.p+' ms')+' · '+fmtAgo(x.at))+'</small></span></li>';
  $('vd-in').innerHTML='<div class="vd-head" style="--c:#4F8A74"><button class="vd-close" id="vd-x" aria-label="Close">'+XI+'</button><span class="pill"><i style="background:#4F8A74"></i>Speed log</span><h2 id="vd-title">The slowest taps</h2>'+
    '<p class="hint" style="margin:0">From the tap to the next frame on screen, and the slowest frame while a page slides in, measured by this phone. Under 100 ms feels instant; over 200 ms feels slow. Kept on this phone only.</p></div>'+
    '<div class="vd-body">'+(SPEED.length?'<ol class="sp-list">'+SPEED.map(row).join('')+'</ol>':'<p class="hint">No slow taps yet. Use the app as usual and come back.</p>')+
    '<div class="actions ib-row">'+ib('share','id="sp-share"'+(SPEED.length?'':' disabled'),'Share the list','main')+ib('reset','id="sp-clear"'+(SPEED.length?'':' disabled'),'Clear the list')+'</div></div>';
  $('vd-x').onclick=()=>d.close();
  $('sp-share').onclick=async()=>{const t=speedText();try{if(navigator.share){await navigator.share({title:'Brew Bench speed log',text:t});return}}catch(e){if(e&&e.name==='AbortError')return}
    try{await navigator.clipboard.writeText(t);toast('Copied the list')}catch(e){saveFile('brew-bench-speed.txt',new Blob([t],{type:'text/plain'}))}};
  $('sp-clear').onclick=()=>{SPEED=[];SP_GEN++;SP_CLEAR_T=performance.now();try{localStorage.removeItem(SPEED_K)}catch(e){}openSpeed();toast('Cleared')};
  showDlg(d);d.scrollTop=0}
{let n=0,t0=0;document.querySelector('#settings > h2').addEventListener('click',()=>{const now=Date.now();if(now-t0>3000)n=0;t0=now;if(++n>=5){n=0;openSpeed()}})}
