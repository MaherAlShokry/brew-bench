// #455 mock: the only DOM change. Wrap the counters and the action buttons in one card, and give each action row
// a chevron (the bag card's Set what's left arrow). In beans.js this is one wrapper div in the template string.
(()=>{const m=document.querySelector('#vd-in .bd-more');if(!m||m.querySelector('.bm-card'))return;
  const card=document.createElement('div');card.className='bm-card';
  const parts=[...m.querySelectorAll(':scope>.bm-dock,:scope>.bm-acts')];
  parts[0].before(card);parts.forEach(x=>card.append(x));
  card.querySelectorAll('.bm-a').forEach(a=>a.insertAdjacentHTML('beforeend','<span class="bm-go" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></span>'));
})();
