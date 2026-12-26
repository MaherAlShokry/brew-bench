// #453 mock: the tiles' −/+ use the Steep row's own minus/plus drawings instead of the text characters.
(()=>{const src=[...document.querySelectorAll('#dial .rng-b')];const minus=src.find(b=>/Decrease/.test(b.getAttribute('aria-label'))).innerHTML,plus=src.find(b=>/Increase/.test(b.getAttribute('aria-label'))).innerHTML;
document.querySelectorAll('#dknobs .kpm [data-kstep]').forEach(b=>{b.querySelector('span').innerHTML=b.dataset.kstep==='-1'?minus:plus})})();
