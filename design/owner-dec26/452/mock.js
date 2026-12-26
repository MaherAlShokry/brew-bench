// #452 mock: the markup advent.js (and HM_SVG in beans.js) would render. Run after every openCal().
window.mock452=()=>{
  const R=document.querySelector('#vd-in');if(!R||R.querySelector('[data-m452]'))return;R.insertAdjacentHTML('beforeend','<i hidden data-m452></i>');
  const fr=v=>String(v).replace('.5','½'),pill=v=>'<span class="bcl-rt">'+beanSVG+fr(v)+'</span>';
  // Solid icons (the app's filled set): sort arrows for ties, a filled rosette for mentions, a filled up arrow.
  const IC_TIE='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 2.5 12.5 8H9.3v8H5.7V8H2.5z M16.5 21.5 11.5 16h3.2V8h3.6v8h3.2z"/></svg>';
  const IC_HM='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.3 14.2 7 22l5-2.7 5 2.7-1.3-7.8A7.6 7.6 0 0 1 12 15.2a7.6 7.6 0 0 1-3.7-1z M12 1.8a6.2 6.2 0 1 1 0 12.4a6.2 6.2 0 1 1 0-12.4z M12 4.8l1 2.1 2.3.3-1.65 1.6.4 2.3L12 10l-2.05 1.1.4-2.3L8.7 7.2 11 6.9z" fill-rule="evenodd"/></svg>';
  const IC_PR='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2c4.4 0 8 4.3 8 10s-3.6 10-8 10-8-4.3-8-10S7.6 2 12 2z M13.4 4.6c-2.6 1.9-2.6 5.2-1 7.4 1.6 2.2 1.6 5.3-1 7.4 3.5-.4 5.8-3.6 5.8-7.4s-1.6-6.8-3.8-7.4z" fill-rule="evenodd"/></svg>';
  const IC_BARS='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h4v7H4z M10 4h4v16h-4z M16 9h4v11h-4z"/></svg>',IC_LIST='<svg class="hm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4.5h13a1.5 1.5 0 0 1 0 3H3z M3 10.5h18a1.5 1.5 0 0 1 0 3H3z M3 16.5h8a1.5 1.5 0 0 1 0 3H3z"/></svg>';
  const UP='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5 19.5 11h-5v9.5h-5V11h-5z"/></svg>';
  const head=(ic,t,sub,tag)=>'<div class="ab-cardh"><b>'+ic+'<span>'+t+'</span></b>'+(tag||'')+(sub?'<small>'+sub+'</small>':'')+'</div>';
  // Ties: a card like Honourable mentions; each row says the tied rating, the action is a filled disc on the right.
  const ties=R.querySelector('.ab-ties');if(ties){ties.querySelector('p').outerHTML=head(IC_TIE,'Tied ratings','Rated the same? The earlier door comes first. Tap one to put it above.');
    for(const t of ties.querySelectorAll('.ab-tie')){const b=beanById(t.dataset.advup);t.querySelector('i').remove();t.insertAdjacentHTML('afterbegin',pill(b.rating));t.insertAdjacentHTML('beforeend','<i class="ab-up" aria-hidden="true">'+UP+'</i>')}}
  // Honourable mentions: solid rosette; place and door on one muted line, the rating pill pinned to the row's end.
  const hm=R.querySelector('.t5-hm');if(hm){hm.querySelector('.hm-ic').outerHTML=IC_HM;hm.querySelector('.t5-hmh').classList.add('ab-cardh');
    hm.querySelectorAll('.ab-hmt').forEach((t,i)=>{const em=t.querySelector('em');em.textContent=(i+4)+'th · '+em.textContent;t.parentElement.appendChild(t.querySelector('.bcl-rt'))})}
  // Origins: one list card (flag, name, doors, rating), no per-origin colour wash; process as the rating-count rows.
  const os=R.querySelector('.ab-os');if(os){const ps=R.querySelector('.ab-ps');if(ps){const rows=[...ps.querySelectorAll('.bcl-ch')].map(c=>{const n=+c.querySelector('b').textContent;return [c.textContent.replace(/^\s*\d+\s*/,''),n]}),mx=Math.max(...rows.map(r=>r[1]));
      ps.outerHTML='<div class="ab-dist ab-pdist">'+head(IC_PR,'Process')+rows.map(([k,n])=>'<div class="ab-dr2"><span class="ab-pk">'+k+'</span><span class="ab-db"><i style="width:'+Math.round(n/mx*100)+'%"></i></span><b>'+n+' door'+(n===1?'':'s')+'</b></div>').join('')+'</div>'}}
  // Ratings: four rings of one size (best and lowest too), captions in sentence case with a second line.
  const st=R.querySelector('.ab-rstats');if(st){const ring=(p,v,acc)=>'<span class="ab-ring'+(acc?' acc':'')+'" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="gt"/><circle cx="20" cy="20" r="16" class="ga" pathLength="100" stroke-dasharray="'+Math.round(p)+' 100" transform="rotate(-90 20 20)"/></svg><b>'+v+'</b></span>';
    const cells=[...st.querySelectorAll('.ab-st')],doorOf=c=>c.querySelector('.ab-rdoor em').textContent,valOf=c=>c.querySelector('.ab-rdoor b').textContent,num=s=>parseFloat(s.replace('½','.5'));
    const sub=[ 'of 5', doorOf(cells[1]), doorOf(cells[2]), 'of '+(cells[3].getAttribute('aria-label').match(/of (\d+)/)||[,'?'])[1]];
    cells[1].querySelector('.ab-v').innerHTML=ring(num(valOf(cells[1]))/5*100,valOf(cells[1]));cells[2].querySelector('.ab-v').innerHTML=ring(num(valOf(cells[2]))/5*100,valOf(cells[2]));
    cells[3].querySelector('.ring,.ab-ring').classList.add('acc');
    cells.forEach((c,i)=>{const s=c.querySelector('small');s.innerHTML=['Average','Best','Lowest','Rated'][i]+'<em>'+sub[i]+'</em>'})}
  // Chart: a card header with the average as a tag (its dashed swatch replaces the legend line below the chart);
  // values over the bars only while 12 doors or fewer are shown.
  const ch=R.querySelector('.ab-chart');if(ch){const avg=(st&&st.querySelector('.ab-ring b')||{}).textContent;
    ch.insertAdjacentHTML('afterbegin',head(IC_BARS,'Door by door','', '<span class="ab-avt"><i></i>Average '+avg+'</span>'));
    if(ch.querySelectorAll('.ab-tx').length>12)ch.querySelectorAll('.ab-bv').forEach(e=>e.remove());
    const lg=R.querySelector('.ab-legend');if(lg)lg.remove()}
  const sh=R.querySelector('.ab-sh'),dist=R.querySelector('.ab-dist:not(.ab-pdist)');if(sh&&dist){sh.remove();dist.insertAdjacentHTML('afterbegin',head(IC_LIST,'How the doors rated'))}
};
