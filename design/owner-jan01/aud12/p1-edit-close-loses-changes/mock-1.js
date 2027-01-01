// Mock: × (and Back) on Edit coffee asks before throwing changes away. Runs in the page after openBeanEditor().
(()=>{const vd=$('vd'),form=()=>[...vd.querySelectorAll('#vd-in input,#vd-in select,#vd-in textarea')].map(e=>e.type=='checkbox'?e.checked:e.value).join('\u0001')+'|'+vd.querySelectorAll('#vd-in [aria-pressed=true],#vd-in .on,#vd-in .tn-x').length;
 const start=form();vd.querySelector('.vd-close').addEventListener('click',async e=>{if(form()===start)return;e.stopImmediatePropagation();e.preventDefault();
  if(await askSheet({title:'Discard your changes?',text:'What you changed on this coffee won’t be saved.',ok:'Discard',cancel:'Keep',danger:true}))vd.close()},{capture:true})})();
