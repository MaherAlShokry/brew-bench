// P7 mock: the two Reminders tiles become rows of the shared settings list (.st-list > .setrow), like the App rows above.
(()=>{const duo=document.querySelector('#settings .st-duo');if(!duo||duo.dataset.mk7)return;duo.dataset.mk7=1;
 const list=document.createElement('div');list.className='st-list mk7';
 for(const t of duo.querySelectorAll('.st-rem')){const row=document.createElement('div');row.className='setrow inl';
  row.innerHTML=`<div class="sl"><span class="ic tk-i" style="--tc:${t.style.getPropertyValue('--rc')}">${t.querySelector('.st-rem-i').innerHTML}</span><span class="mt"><b>${t.querySelector('b').textContent}</b></span><span class="st-tag mk7-tag">${t.querySelector('.st-tag').textContent}</span></div>`;list.append(row)}
 duo.replaceWith(list)})();
