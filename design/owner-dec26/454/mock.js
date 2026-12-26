// #454 mock: regroups the "What did you taste?" sheet (openNotesPicker in src/wheel.js). Run after the sheet opens.
(()=>{const b=document.querySelector('#vd .fl-pick');if(!b||b.dataset.m454)return;b.dataset.m454=1;
  const q=$('fl-q'),res=$('fl-res'),box=$('fl-box'),sel=$('fl-sel'),clr=$('fl-clear');
  // 1. Search + wheel in one card.
  const c1=document.createElement('section');c1.className='fl-card fl-find';c1.append(q,res,box);
  // 2. Your notes: a card with its title, a count tag and Clear all as a text chip (moved out of the dock).
  const c2=document.createElement('section');c2.className='fl-card fl-mine';
  c2.innerHTML='<div class="fl-mh"><h3 class="fl-mt">Your notes</h3><span class="fl-n" aria-hidden="true"></span></div>';
  clr.className='chip fl-clr';clr.removeAttribute('aria-label');clr.removeAttribute('title');clr.textContent='Clear all';
  c2.firstChild.append(clr);c2.append(sel);
  b.prepend(c1,c2);
  // What list() would render (dev: put this in list() itself instead of an observer).
  const fix=()=>{const rows=sel.querySelectorAll('.fl-selrow');b.classList.toggle('fl-empty',!rows.length);
    c2.querySelector('.fl-n').textContent=rows.length||'';
    sel.querySelectorAll('.fl-lv').forEach(x=>x.classList.add('seg'));
    const e=sel.querySelector(':scope>p.hint');if(e&&!e.dataset.m)e.outerHTML='<p class="fl-none" data-m="1"><b>No notes yet</b><span>Tap a colour on the wheel, or find a note above.</span></p>'};
  new MutationObserver(fix).observe(sel,{childList:true});fix()})();
