// Design prototype (not app code): open a brew from Everyone's brews in a sheet over the feed.
// Back / swipe back / × closes it and leaves the Friends tab, filter and scroll exactly as they were.
(()=>{
const css=`
#mk-brew{position:fixed;inset:auto 0 0 0;margin:0 auto;width:100%;max-width:560px;max-height:88vh;border:0;padding:0 0 calc(18px + var(--sa-bottom,0px));border-radius:28px 28px 0 0;background:var(--paper);color:var(--ink);overflow:auto;overscroll-behavior:contain;box-shadow:0 -12px 32px rgba(0,0,0,.35)}
#mk-brew::backdrop{background:rgba(0,0,0,.45)}
#mk-brew[open]{animation:mk-up .26s cubic-bezier(.2,.8,.2,1) both}
#mk-brew[open]::backdrop{animation:mk-fade .26s ease-out both}
#mk-brew.closing{animation:mk-down .2s cubic-bezier(.4,0,1,1) both}
@keyframes mk-up{from{transform:translateY(40px);opacity:.85}to{transform:none;opacity:1}}
@keyframes mk-down{to{transform:translateY(48px);opacity:0}}
@keyframes mk-fade{from{opacity:0}}
#mk-brew .mk-grab{display:block;width:40px;height:5px;border-radius:3px;margin:10px auto 2px;background:color-mix(in srgb,var(--ink) 22%,transparent)}
#mk-brew .mk-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:8px 16px 10px;background:var(--paper)}
#mk-brew .mk-head h2{flex:1;margin:0;font:800 1.25rem/1.2 var(--display);letter-spacing:-.01em}
#mk-brew .mk-head small{display:block;font:600 .8rem/1.3 var(--display);color:var(--wc,var(--accent-ink));margin-bottom:2px}
#mk-brew .mk-x{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:var(--surface);color:var(--ink);display:grid;place-items:center}
#mk-brew .mk-x svg{width:20px;height:20px;stroke:currentColor;stroke-width:2.2;fill:none;stroke-linecap:round}
#mk-brew .mk-body{padding:0 12px}
#mk-brew .mk-body .lg-e{margin:0!important}
#mk-brew .lgs::before,#mk-brew .lg-dot,#mk-brew .lg-b::before,#mk-brew .lg-t,#mk-brew .lg-who{display:none!important}
#mk-brew .lgs .lg-e{padding-left:0!important;margin:0!important}
#mk-brew .lgs .lg-row{pointer-events:none}
#mk-brew .mk-hist{display:block;margin:14px auto 0;padding:10px 16px;border:0;border-radius:999px;background:none;color:var(--accent-ink);font:700 .9rem/1 var(--display)}
.lgf-b.mk-here{animation:mk-here .9s ease-out 1}
@keyframes mk-here{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--accent) 0%,transparent)}25%{box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 70%,transparent)}100%{box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 0%,transparent)}}
@media (prefers-reduced-motion:reduce){#mk-brew[open],#mk-brew.closing,.lgf-b.mk-here{animation:none}}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const d=document.createElement('dialog');d.id='mk-brew';d.setAttribute('aria-labelledby','mk-t');(document.getElementById('log')||document.body).appendChild(d);
let from=null;
d.addEventListener('close',()=>{d.classList.remove('closing');if(from){const a=from.closest('.lgf-b');if(a){a.classList.remove('mk-here');void a.offsetWidth;a.classList.add('mk-here')}}});
d.addEventListener('click',e=>{if(e.target===d||e.target.closest('.mk-x'))history.back();const h=e.target.closest('.mk-hist');if(h){const i=+h.dataset.i;d.close();logTab('hi');LOG_OPEN(i,true)}});
document.addEventListener('click',e=>{const b=e.target.closest('#l-friends [data-fopen]');if(!b)return;e.stopImmediatePropagation();e.preventDefault();
  const i=+b.dataset.fopen,l=LOG[i];from=b;
  const li=LOG_OPEN(i,false);let body='';
  if(li){const c=li.cloneNode(true);c.querySelectorAll('[style]').forEach(x=>{x.style.height='';x.style.maxHeight='';x.style.overflow=''});c.style.height='';body=c.outerHTML}
  const who=fWho(l)||'You';
  d.style.setProperty('--wc',getComputedStyle(b.closest('.lgf-b')).getPropertyValue('--wc'));
  d.innerHTML='<span class="mk-grab" aria-hidden="true"></span><div class="mk-head"><div style="flex:1"><small>'+esc(who)+(who==='You'?'':'’s brew')+' · '+esc(fmtDate(l))+'</small><h2 id="mk-t">'+esc(lCoffee(l)||'Untitled')+'</h2></div><button type="button" class="mk-x" aria-label="Close"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>'+
    '<div class="mk-body"><div class="lgs">'+body+'</div>'+'<button type="button" class="mk-hist" data-i="'+i+'">Show in History</button></div>';
  showDlg(d)},true);
})();
