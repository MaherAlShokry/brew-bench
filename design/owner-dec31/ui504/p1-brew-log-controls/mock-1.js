// P1 mock: brew log controls regrouped. Moves real nodes so handlers stay.
(()=>{const log=document.getElementById('log');if(!log||log.dataset.mk1)return;log.dataset.mk1=1;
 const tabs=document.getElementById('l-tabs'),acts=log.querySelector('.lh-acts');
 const row=document.createElement('div');row.className='mk1-row';tabs.before(row);row.append(tabs,acts);
 document.getElementById('l-csv').hidden=true;            // CSV moves to Overview
 document.getElementById('l-filter').hidden=true;         // search moves to the top of the Filter sheet
 document.getElementById('l-sharebtn').hidden=true;       // Shared log moves to Friends
 const top=log.querySelector('.l-top'),nb=document.getElementById('l-new');
 const tr=document.getElementById('l-track');const li=document.createElement('li');li.className='lg-e mk1-new';
 li.innerHTML='<span class="lg-dot mk1-dot"></span><div class="lg-b mk1-b"></div>';li.querySelector('.mk1-b').append(nb);
 nb.querySelector('span').insertAdjacentHTML('beforeend','<small>Today’s cup lands here</small>');
 const d=tr.querySelector('.lg-day');(d&&/Today/.test(d.textContent)?d:tr.firstChild).after(li);top.hidden=true})();
