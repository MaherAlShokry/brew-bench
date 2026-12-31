// P6 mock: one name for each thing. Your coffees live in Beans (not a gallery, shelf or cabinet); a brew with no
// recipe is "No recipe" everywhere; the Brew page is the Brew page (not "the dial-in").
(()=>{if(window.MK6)return;window.MK6=1;
 const T=[['No recipe: dial in freely','No recipe'],['Brew freely','No recipe'],['Pick from your bean gallery','Pick from your coffees'],['From your cabinet','From your coffees'],
  ['Finished: it’s in the cabinet now','Moved to Finished'],['Back on the shelf','Drinking again'],['Add to the gallery','Add to Beans'],
  [' in your gallery',' in Beans'],['Add a coffee to your gallery first','Add a coffee to Beans first']];
 const A=[['Brew in the dial-in','Brew on the Brew page'],['Brew it in the dial-in','Brew it on the Brew page'],['Add to the bean gallery','Add to Beans'],['Remove this coffee from the gallery','Remove this coffee'],['Share your coffee gallery','Share your coffees']];
 const fix=root=>{const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){let v=n.nodeValue,o=v;for(const[a,b]of T)if(v.includes(a))v=v.split(a).join(b);if(v!==o)n.nodeValue=v}
  root.querySelectorAll&&root.querySelectorAll('[aria-label],[title]').forEach(e=>{for(const k of['aria-label','title']){const v=e.getAttribute(k);if(!v)continue;for(const[a,b]of A)if(v===a)e.setAttribute(k,b)}});
  root.querySelectorAll&&root.querySelectorAll('option').forEach(o=>{for(const[a,b]of T)if(o.textContent===a)o.textContent=b})};
 fix(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')fix(m.target.parentNode||document.body);else m.addedNodes.forEach(x=>fix(x.nodeType===1?x:x.parentNode||document.body))}}).observe(document.body,{subtree:true,childList:true,characterData:true});
})();
