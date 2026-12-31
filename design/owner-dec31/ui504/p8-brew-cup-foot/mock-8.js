// P8 mock: each plan gets a name built from what it changes.
(()=>{for(const o of document.querySelectorAll('.oplan-o')){if(o.querySelector('.mk8-t'))continue;
 const ch=[...o.querySelectorAll('.oplan-m')].filter(m=>!m.querySelector('em.same')).map(m=>{const k=m.querySelector('small').textContent,e=m.querySelector('em').textContent;
  return k=='Grind'?(/finer/.test(e)?'finer':'coarser'):k=='Water'?(/^\+/.test(e)?'hotter':'cooler'):k.toLowerCase()});
 const t=ch.join(', ')||'As it is';o.insertAdjacentHTML('afterbegin',`<b class="mk8-t">${t.charAt(0).toUpperCase()+t.slice(1)}</b>`)}})();
// the chips row bleeds past the page edges today (margin 0 -16px from a high-specificity rule); keep it inside
(()=>{const c=document.getElementById('o-chips');if(c)c.style.setProperty('margin','0','important')})();
