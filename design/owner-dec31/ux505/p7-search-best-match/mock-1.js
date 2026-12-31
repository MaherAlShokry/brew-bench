// P7 mock: Search everything puts the thing whose name is what you typed first ("Best match"), and shows two of
// your brews with a row for the rest, so a look-up (Kenya, Geisha, Bloom) is on the first screen.
(()=>{const R=document.getElementById('gs-res');if(!R||R.dataset.mk)return;R.dataset.mk=1;
 const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
 const run=()=>{const q=fold((document.getElementById('gs-q')||{}).value||'');if(q.length<2||R.querySelector('.mk-best'))return;
  const hs=[...R.querySelectorAll('h3.gx-h')];const rowsOf=h=>{const o=[];let e=h.nextElementSibling;while(e&&!e.matches('h3.gx-h')){o.push(e);e=e.nextElementSibling}return o};
  // Best match: a reference row (origin, variety, process, word) named exactly what was typed, or that name plus a note in brackets.
  const ref=hs.filter(h=>!/^Your /.test(h.textContent));let best=null;
  out:for(const h of ref)for(const r of rowsOf(h)){const n=fold((r.querySelector('b')||r).textContent).replace(/\s*\(.*\)$/,'');if(n===q){best={r,h};break out}}
  if(best){const bh=document.createElement('h3');bh.className='gx-h mk-best';bh.textContent='Best match';const kind=document.createElement('small');const K={Varieties:'Variety',Origins:'Origin',Processes:'Process','Coffee words':'Coffee word',Recipes:'Recipe',Champions:'Champion'};kind.textContent=K[best.h.textContent]||best.h.textContent;
   const sm=best.r.querySelector('small');if(sm)sm.textContent=kind.textContent+' · '+sm.textContent;
   if(!rowsOf(best.h).filter(x=>x!==best.r).length)best.h.remove();R.prepend(bh,best.r);best.r.classList.add('mk-bestrow')}
  // Your brews: two, then "All 5 brews" (opens the Brew log searched for it).
  const yb=[...R.querySelectorAll('h3.gx-h')].find(h=>h.textContent==='Your brews');if(yb){const rs=rowsOf(yb);if(rs.length>2){rs.slice(2).forEach(x=>x.hidden=true);
   const more=document.createElement('button');more.type='button';more.className='gx-row mk-more';more.innerHTML='<span class="gx-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6.5h10M9 12h10M9 17.5h10M4.8 6.5h.01M4.8 12h.01M4.8 17.5h.01"/></svg></span><span><b>All '+rs.length+' brews</b></span>';rs[1].after(more)}}};
 new MutationObserver(run).observe(R,{childList:true});run();
})();
