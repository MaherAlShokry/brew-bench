// Flag and + move into one row at the foot of the Origin tile (like Light/Medium/Dark in Roast).
(()=>{const t=$('bf4-orig');if(!t.querySelector('.mk-ctl')){const r=document.createElement('div');r.className='mk-ctl';r.append($('bf4-ofl'),$('be-addo'));t.append(r)}
 // The value takes Roast's size (inline, to beat a long :root rule in today's sheet).
 for(const v of t.querySelectorAll('.bf4-sv'))for(const [k,x] of [['font-size','20px'],['font-weight','800'],['min-height','0'],['padding','0'],['height','auto'],['line-height','22px'],['white-space','normal'],['overflow','visible'],['text-overflow','clip']])v.style.setProperty(k,x,'important')})();
// The ground runs on to the tile's left edge (flat), so no mask and no straight edge: only the tile crops it.
(()=>{const s=document.querySelector('#bf4-osc svg');if(!s||s.querySelector('.mk-g'))return;const ns='http://www.w3.org/2000/svg';
 for(const [y,op] of [[62,'.55'],[70,'1']]){const r=document.createElementNS(ns,'rect');r.setAttribute('class','mk-g');r.setAttribute('x','-400');r.setAttribute('y',y);r.setAttribute('width','400.5');r.setAttribute('height',80-y);r.setAttribute('fill','currentColor');r.setAttribute('opacity',op);s.prepend(r)}})();
(()=>{const v=$('bf3-roastv');for(const [k,x] of [['font-size','20px'],['line-height','22px'],['min-height','0']])v.style.setProperty(k,x,'important')})();
