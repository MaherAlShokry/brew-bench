// P5 mock: a new brewer that can't make the picked recipe gets its own first recipe (as "Brew it" on a coffee page
// already does), and the toast says what changed, with Undo. Recipes then opens on that brewer (shown in the shots by its own chip tap).
(()=>{if(window.MK5)return;window.MK5=1;try{
 const was=(document.getElementById('dsv-recipe')||{}).textContent;
 if(!dialRec()){const t=techList(S.brewer)[0];if(t){S.rec=t[1];tune();const old=window.MK_OLDREC||'Tetsu Kasuya 4:6';
   setTimeout(()=>{toastAct('Switched to an AeroPress recipe','Undo',()=>{});const i=document.querySelector('#toast .t-ic');if(i)i.innerHTML=lIc('ok')},400)}}
}catch(e){console.log('mk5',e.message)}})();
