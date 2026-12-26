// #471 mock: the DOM/SVG part. Run in the page after the Origins map and the tree are built.
window.mock471=()=>{
  // 1. World view framed on the land the coffee belt needs (Kona to Papua New Guinea, Mexico to Brazil's south):
  //    the empty Arctic and Antarctic strips go: countries stay the same size, the card gets ~50 px shorter.
  WORLD.splice(0,4,30,92,950,348);VIEW=WORLD.slice();
  $('worldmap').setAttribute('viewBox',WORLD.join(' '));
  const svg=$('worldmap');svg._land='';mapPic();

  // 4. Where coffee began, built like the In season card: icon disc + title, then the shared chips (flag on the disc).
  window.emptyInfo=()=>{const info=$('info');info.classList.add('mi-e');
    info.innerHTML='<div class="mi-empty ms-like"><div class="ms-head"><span class="ms-ic" aria-hidden="true">'+SXI.globe+'</span><span><b>Where coffee began</b><small>Start here</small></span></div>'+
      '<div class="seg filters ms-seg" role="group" aria-label="Where coffee began">'+[['ethiopia','Ethiopia'],['yemen','Yemen'],['southsudan','South Sudan']].map(([k,n])=>'<button type="button" data-o="'+k+'">'+bigFlag(ALLO()[k].flag).replace('@l.webp','.webp')+'<span>'+n+'</span></button>').join('')+'</div></div>'};
  if($('info').classList.contains('mi-e'))emptyInfo();
  // Same shell and colours as In season, read off the live card (so every season/theme matches exactly).
  const cp=(from,to,props)=>{const c=getComputedStyle(document.querySelector(from));document.querySelectorAll(to).forEach(e=>props.forEach(k=>e.style.setProperty(k,c.getPropertyValue(k),'important')))};
  cp('#mapseason','#info.mi-e',['background-color','box-shadow','backdrop-filter','border-radius','padding']);
  cp('#mapseason .ms-ic','#info .ms-ic',['background-color','box-shadow','color']);
  cp('#mapseason .ms-head b','#info .ms-head b',['color','font']);
  cp('#mapseason .ms-seg button','#info .ms-seg button',['background-color','box-shadow','color','font','height','padding','gap']);
};
window.mockTree471=()=>{
  // 5a. The wild species gather round the trunk they feed: C. eugenioides just above Coffea arabica, C. canephora just
  //     below (its two parents), Liberica and C. stenophylla under them. Data y only; x (the column) is unchanged.
  const Y={eugenioides:280,robusta:380,liberica:430,stenophylla:470};
  TREE.nodes.forEach(n=>{if(n[0] in Y)n[2]=Y[n[0]]});drawTree();
  // 5b. Generation pills as a sticky HTML row inside the scrolling window (same pills, same colours as the SVG ones).
  const svg=$('tree'),box=svg.parentElement,th=svg.querySelector('.th');
  const c=s=>getComputedStyle(th.querySelector(s)).fill;const bg=c('rect'),dk=c('circle'),tx=getComputedStyle(th.querySelector('text:not(.thn)')).fill,nx=getComputedStyle(th.querySelector('.thn')).fill;
  box.querySelector('.tgen')?.remove();const g=document.createElement('div');g.className='tgen';g.setAttribute('aria-hidden','true');
  g.style.width=svg.viewBox.baseVal.width+'px';
  g.innerHTML=TCOLS.map(([x,l],k)=>'<span style="left:'+(Math.round(x*1.22)+18)+'px;background:'+bg+';color:'+tx+'"><i style="background:'+dk+';color:'+nx+'">'+(k+1)+'</i>'+l+'</span>').join('');
  box.prepend(g);box.scrollTop=0;svg._trunk&&svg._trunk();
};
