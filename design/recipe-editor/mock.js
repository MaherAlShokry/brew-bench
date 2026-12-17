(()=>{const f=document.querySelector('#vd .recform');if(!f)return 'no form';
 const h=document.getElementById('vd-title');if(h&&h.textContent==='Create a recipe')h.textContent='New recipe';
 f.querySelectorAll('.re-card').forEach(c=>{if(c.querySelector('.re-tiles'))return;const box=document.createElement('div');box.className='re-box';[...c.children].filter(x=>!x.classList.contains('re-h')).forEach(x=>box.appendChild(x));c.appendChild(box)});
 const r=document.getElementById('re-off');if(r){const fld=r.closest('.field');const top=document.createElement('div');top.className='re-gtop';top.innerHTML='<span>Grind setting</span><b id="re-offv"></b>';fld.prepend(top);
  const row=document.createElement('div');row.className='re-grow';r.before(row);const mk=(d,l,p)=>{const b=document.createElement('button');b.type='button';b.className='rng-b';b.setAttribute('aria-label',l);b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+p+'"></path></svg>';b.onclick=()=>{r.value=(+r.value+d).toFixed(1);r.dispatchEvent(new Event('input'))};return b};
  row.append(mk(-0.5,'Finer','M6 12h12'),r,mk(0.5,'Coarser','M12 6v12M6 12h12'));const sync=()=>{document.getElementById('re-offv').textContent=document.getElementById('re-offl').textContent};r.addEventListener('input',sync);sync()}
 return 'ok'})()
