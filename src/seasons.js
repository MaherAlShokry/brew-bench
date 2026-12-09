/* ================= SEASONS ================= */
// With the Seasons look (Settings → Appearance → Vibe), the two big cards (the Brew page's and the Beans header) carry
// a scene of the season and a few things drifting through it: snow in winter, petals in spring, light in summer,
// leaves in autumn. Drawn once (an SVG) and moved with transforms only, so the phone's compositor animates them without
// laying out or repainting the page; they stop while their card is off screen and with reduce motion.
// (var, not const: applyUI runs before this file at startup.)
var SSN_ICON={winter:'❄️',spring:'🌱',summer:'☀️',autumn:'🍂'};
var SSN_NAME={winter:'Winter',spring:'Spring',summer:'Summer',autumn:'Autumn'};
// Scenes, in the card's own colour (currentColor), drawn into the right-hand side.
var SSN_SCENE={
  winter:'<path d="M0 120V96c26-12 52-14 80-6s56 8 84-2c14-5 26-6 36-3v35z" opacity=".45"/><path d="M0 120v-14c40-10 80-10 120-4s56 4 80-2v20z"/>'+
    '<path d="M138 104l11-30 11 30zm4-12l7-20 7 20zM166 102l8-22 8 22zm3-9l5-15 5 15zM120 106l7-18 7 18z"/><circle cx="168" cy="26" r="9" opacity=".55"/>'+
    '<circle cx="120" cy="20" r="1.4"/><circle cx="96" cy="34" r="1"/><circle cx="146" cy="44" r="1.2"/>',
  spring:'<path d="M204 6c-30 6-58 22-84 50-10 11-18 22-24 34" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'+
    '<path d="M150 30c-8-10-6-22 4-26 4 10 2 20-4 26zM124 52c-12-4-16-14-10-22 8 6 12 14 10 22z" opacity=".7"/>'+
    '<path d="M172 14c10-8 22-8 26-2-8 8-18 8-26 2zM166 24c-4-12 0-22 8-24 4 10 0 18-8 24z"/>'+
    '<path d="M138 46c10-6 20-4 22 2-8 6-16 4-22-2zM132 54c-6-10-4-20 4-22 4 9 2 16-4 22z" opacity=".8"/>'+
    '<path d="M108 80c8-4 16-2 17 3-7 4-13 2-17-3zM104 86c-5-8-3-15 3-17 3 7 2 12-3 17z" opacity=".6"/>',
  summer:'<circle cx="164" cy="34" r="16"/><path d="M164 6v8M164 54v8M136 34h8M184 34h8M144 14l6 6M178 48l6 6M184 14l-6 6M150 48l-6 6" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'+
    '<path d="M0 104c12-8 24-8 36 0s24 8 36 0 24-8 36 0 24 8 36 0 24-8 36 0 18 6 20 4v16H0z" opacity=".5"/><path d="M0 114c12-6 24-6 36 0s24 6 36 0 24-6 36 0 24 6 36 0 24-6 36 0 18 4 20 3v7H0z"/>',
  autumn:'<path d="M0 120v-18c34-14 70-16 106-8s62 6 94-4v30z" opacity=".5"/>'+
    '<path d="M206 8c-24 4-46 14-64 30" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>'+
    '<path d="M178 18c10-8 20-6 24 0-8 6-16 6-24 0zM160 28c4-12 14-14 20-10-4 8-12 12-20 10zM146 40c10-6 18-2 20 4-8 4-14 2-20-4z"/>'+
    '<path d="M120 70c8-10 18-10 22-4-6 8-14 8-22 4z" opacity=".75"/><path d="M96 90c6-8 14-8 18-3-5 6-12 7-18 3z" opacity=".55"/>'};
// The same scenes across a whole banner (the coffee page's top): wider, layered hills, skies and things in them, so the
// season fills the banner from edge to edge. In the banner's light colour (currentColor), each layer at its own strength.
var SSN_WIDE={winter:'<g opacity=".74"><circle cx="120" cy="22" r="1.4"/><circle cx="168" cy="40" r="1"/><circle cx="212" cy="16" r="1.6"/><circle cx="250" cy="34" r="1.1"/><circle cx="292" cy="14" r="1.3"/><circle cx="330" cy="40" r="1"/><circle cx="372" cy="22" r="1.5"/><circle cx="96" cy="48" r="1"/><circle cx="140" cy="60" r="0.9"/><circle cx="270" cy="58" r="0.9"/><circle cx="20" cy="30" r="1.2"/></g><circle cx="62" cy="36" r="15" opacity=".68"/><path d="M0 150V98l38-28 28 18 42-38 38 32 34-20 30 24 38-34 40 30 30-20 34 24 28-16 20 10V150z" opacity=".22"/><path d="M96 62l12-12 12 11-6-2-6 5-5-4zM246 60l12-12 12 11-6-2-6 5-5-4z" opacity=".47"/><path d="M0 150V118c60-14 120-10 200-2s140 4 200-6V150z" opacity=".35"/><path d="M26 86l10.1 16.8h-4.6l11.0 13.2h-5.5l12.9 10.0h-36.8l12.9-10.0h-5.5l11.0-13.2h-4.6z M50 98l7.6 12.6h-3.5l8.3 9.9h-4.1l9.7 7.5h-27.6l9.7-7.5h-4.1l8.3-9.9h-3.5z M70 104l5.6 9.2h-2.5l6.1 7.3h-3.0l7.1 5.5h-20.2l7.1-5.5h-3.0l6.1-7.3h-2.5z M334 102l6.1 10.1h-2.8l6.6 7.9h-3.3l7.7 6.0h-22.1l7.7-6.0h-3.3l6.6-7.9h-2.8z M356 88l10.1 16.8h-4.6l11.0 13.2h-5.5l12.9 10.0h-36.8l12.9-10.0h-5.5l11.0-13.2h-4.6z M380 96l7.6 12.6h-3.5l8.3 9.9h-4.1l9.7 7.5h-27.6l9.7-7.5h-4.1l8.3-9.9h-3.5z" opacity=".57"/><path d="M0 150V132c100-10 300-10 400-2V150z" opacity=".68"/>',
  spring:'<g opacity=".43"><path transform="translate(150 22) scale(1.1)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/><path transform="translate(286 38) scale(0.8)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/></g><path d="M0 150V100c70-22 130-16 200-4s130-18 200-6V150z" opacity=".22"/><path d="M0 150V122c80-18 150-14 220-4s120-10 180-4V150z" opacity=".35"/><path d="M-6 8C30 14 64 30 92 58" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".61"/><path d="M40 20c6-10 16-12 22-8-6 8-14 10-22 8zM70 38c2-12 10-16 18-14-4 8-10 12-18 14z" opacity=".54"/><g opacity=".74"><g transform="translate(28 14) scale(1)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(58 26) scale(0.9)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(84 48) scale(1.1)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(16 30) scale(0.7)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g></g><path d="M406 10C372 18 344 34 322 60" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".61"/><g opacity=".74"><g transform="translate(374 20) scale(1)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(348 34) scale(0.9)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(330 54) scale(1)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><g transform="translate(392 34) scale(0.7)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g></g><g opacity=".68"><path d="M40 128v-12" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(40 116) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><path d="M58 126v-9" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(58 117) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><path d="M118 122v-10" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(118 112) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><path d="M282 124v-11" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(282 113) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><path d="M300 122v-8" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(300 114) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g><path d="M352 126v-12" stroke="currentColor" stroke-width="1.6" fill="none"/><g transform="translate(352 114) scale(0.6)"><circle cx="0" cy="-4" r="3"/><circle cx="3.8" cy="-1.2" r="3"/><circle cx="2.4" cy="3.2" r="3"/><circle cx="-2.4" cy="3.2" r="3"/><circle cx="-3.8" cy="-1.2" r="3"/></g></g><path d="M0 150V134c120-10 280-10 400-2V150z" opacity=".62"/>',
  summer:'<circle cx="330" cy="42" r="19" opacity=".81"/><g stroke="currentColor" stroke-width="3.5" stroke-linecap="round" fill="none" opacity=".74"><path d="M356.0 42.0L366.0 42.0"/><path d="M348.4 60.4L355.5 67.5"/><path d="M330.0 68.0L330.0 78.0"/><path d="M311.6 60.4L304.5 67.5"/><path d="M304.0 42.0L294.0 42.0"/><path d="M311.6 23.6L304.5 16.5"/><path d="M330.0 16.0L330.0 6.0"/><path d="M348.4 23.6L355.5 16.5"/></g><g opacity=".51"><path transform="translate(46 26) scale(1.2)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/><path transform="translate(170 14) scale(0.8)" d="M0 14c0-6 5-10 11-9 2-6 9-9 15-6 4-4 13-3 15 3 6 0 10 4 10 9 0 3-2 5-5 5H5c-3 0-5-1-5-2z"/></g><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".61"><path d="M220 40q5-5 10 0q5-5 10 0M246 54q4-4 8 0q4-4 8 0"/></g><path d="M0 150V106c25-10 50-10 75 0s50 10 75 0 50-10 75 0 50 10 75 0 50-10 75 0 25 6 25 6V150z" opacity=".22"/><path d="M0 150V120c25-8 50-8 75 0s50 8 75 0 50-8 75 0 50 8 75 0 50-8 75 0 25 5 25 5V150z" opacity=".35"/><path d="M38 128c2-26 8-44 18-58" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".57"/><path d="M56 70c-12-8-28-6-34 2 12-2 22-1 34-2zM56 70c8-12 24-14 32-8-12 2-22 4-32 8zM56 70c-4-12 2-24 12-26-2 10-6 18-12 26zM56 70c-14 0-22 8-22 18 6-8 13-13 22-18zM56 70c12-2 22 6 22 16-6-7-13-12-22-16z" opacity=".57"/><path d="M0 150V134c25-6 50-6 75 0s50 6 75 0 50-6 75 0 50 6 75 0 50-6 75 0 25 4 25 4V150z" opacity=".62"/>',
  autumn:'<path d="M0 150V102c60-20 120-18 190-6s140-14 210-4V150z" opacity=".22"/><path d="M0 150V122c80-16 160-12 230-4s110-8 170-4V150z" opacity=".35"/><g opacity=".57"><path d="M28.4 126v-14h3.2v14z"/><circle cx="30" cy="106" r="13"/><circle cx="21" cy="112" r="9"/><circle cx="39" cy="111" r="9"/><path d="M62.4 124v-11h3.2v11z"/><circle cx="64" cy="109" r="10"/><circle cx="57" cy="113" r="7"/><circle cx="71" cy="112" r="7"/><path d="M336.4 124v-11h3.2v11z"/><circle cx="338" cy="109" r="10"/><circle cx="331" cy="113" r="7"/><circle cx="345" cy="112" r="7"/><path d="M370.4 126v-15h3.2v15z"/><circle cx="372" cy="105" r="14"/><circle cx="362" cy="111" r="10"/><circle cx="382" cy="110" r="10"/></g><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" opacity=".47"><path d="M120 36c20-8 40-6 54 4M228 24c18-6 36-4 48 4M150 70c14-6 28-4 38 2"/></g><g opacity=".92"><path transform="translate(100 24) rotate(30) scale(1)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#E39A55"/><path transform="translate(196 48) rotate(-40) scale(0.9)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#D9B04A"/><path transform="translate(150 14) rotate(70) scale(0.8)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#C7643A"/><path transform="translate(262 40) rotate(15) scale(1.1)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#E39A55"/><path transform="translate(300 18) rotate(-60) scale(0.8)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#D9B04A"/><path transform="translate(124 62) rotate(50) scale(0.9)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#C7643A"/><path transform="translate(230 72) rotate(-20) scale(0.8)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#E39A55"/><path transform="translate(30 50) rotate(80) scale(0.9)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#D9B04A"/><path transform="translate(372 56) rotate(-30) scale(0.9)" d="M-7 0C-3-6 3-6 7 0 3 6-3 6-7 0z" fill="#C7643A"/></g><path d="M0 150V134c120-10 280-10 400-2V150z" opacity=".62"/>'};
// The drifting things are drawn once into a tile (an SVG picture) on two layers, a near one and a far one, and each
// layer slides down (in summer, up) by one tile and starts again: two plain transforms per card, which the phone's
// compositor runs by itself (no work for the page each frame). Fixed positions, so the cards look the same each time.
var SSN_PTS=[[12,18,1],[58,6,.7],[96,40,.9],[30,74,.6],[118,92,1],[72,120,.8],[16,150,.7],[104,168,.9],[50,190,.6]];
function ssnTile(k,col,near){const sz=near?1:.7,o=near?.9:.55,pts=near?SSN_PTS:SSN_PTS.map(([x,y,s])=>[(x+64)%140,(y+100)%200,s]);
  const one=([x,y,s],i)=>{const r=s*sz;
    if(k==='winter')return '<circle cx="'+x+'" cy="'+y+'" r="'+(2.6*r).toFixed(1)+'"/>';
    if(k==='spring')return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+(5*r).toFixed(1)+'" ry="'+(3*r).toFixed(1)+'" transform="rotate('+(i*47%180)+' '+x+' '+y+')"/>';
    if(k==='summer')return '<circle cx="'+x+'" cy="'+y+'" r="'+(3.2*r).toFixed(1)+'" opacity="'+(.5+.5*s).toFixed(2)+'"/>';
    return '<path transform="translate('+x+' '+y+') rotate('+(i*61%360)+') scale('+r.toFixed(2)+')" d="M-6 0C-3-5 3-5 6 0 3 5-3 5-6 0z" fill="'+['#E39A55','#C7643A','#D9B04A'][i%3]+'"/>'};
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="140" height="200" viewBox="0 0 140 200"><g fill="'+col+'" opacity="'+o+'">'+pts.map(one).join('')+'</g></svg>';
  return 'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")'}
// Their colour: light on the Beans header (a deep card), the season's own on the Brew page.
function ssnCol(k,light){if(light)return {winter:'#FFFFFF',spring:'#CDE9B5',summer:'#FFE7A3',autumn:'#E39A55'}[k];
  const c=getComputedStyle(document.documentElement).getPropertyValue('--cherry').trim()||'#8A5A3B';return {winter:c,spring:'#6FB46A',summer:'#E8A93A',autumn:c}[k]}
function ssnKey(){return UI.vibe==='seasons'?liveVibe():''}
// The scene and the drifting things in a card: put in (or swapped) when the season changes, taken out without Seasons.
// k: a season asked for by the card itself (a banner set to show the season all year), else the app's.
function seasonFX(card,still,kk){if(!card||typeof SSN_SCENE==='undefined'||!SSN_SCENE)return;const k=kk||ssnKey(),deck=card.classList.contains('ssn-deck')||card.classList.contains('ssn-card'),wide=card.classList.contains('bn-wide')||card.classList.contains('tm-stage')||deck;let fx=card.querySelector(':scope>.sfx');
  if(!k){if(fx)fx.remove();return}
  const light=card.classList.contains('bg-hero')||card.classList.contains('ssn-light')||(wide&&!deck),key=k+'|'+(wide?'w|':'')+(light?'':curTheme()+'|'+(document.documentElement.dataset.accent||''));
  if(fx&&fx.dataset.k===key)return;if(fx)fx.remove();
  const col=ssnCol(k,light);
  fx=document.createElement('div');fx.className='sfx sfx-'+k;fx.dataset.k=key;fx.setAttribute('aria-hidden','true');
  // A smaller card has the scene only (still): the drifting layers stay on the big cards and the page tops.
  fx.innerHTML=(wide?'<svg class="sfx-scene sfx-wide" viewBox="0 0 400 150" preserveAspectRatio="xMidYMax '+(deck?'slice':'meet')+'">'+SSN_WIDE[k]:'<svg class="sfx-scene" viewBox="0 0 200 120" preserveAspectRatio="xMaxYMax meet">'+SSN_SCENE[k])+'</svg>'+
    (still?'':'<b class="sfx-far" style="background-image:'+ssnTile(k,col,false)+'"></b><b class="sfx-near" style="background-image:'+ssnTile(k,col,true)+'"></b>');
  if(SSN_GO)fx.classList.add('go');card.prepend(fx);if(SSN_IO)SSN_IO.observe(fx)}
// Nothing drifts until the app has settled (its pages built ahead, about 5 s after it opens): moving layers leave the
// phone fewer idle moments, which pushed that building into the first taps.
var SSN_GO=false;setTimeout(()=>{const go=()=>{SSN_GO=true;document.querySelectorAll('.sfx').forEach(x=>x.classList.add('go'))};window.requestIdleCallback?requestIdleCallback(go,{timeout:4000}):go()},5000);
// Drifting only while the card is on screen (a card scrolled away or on a hidden page costs nothing).
var SSN_IO=window.IntersectionObserver?new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle('on',e.isIntersecting)),{rootMargin:'40px'}):null;
function seasonCards(){try{seasonFX(document.querySelector('#dial .hero')||document.querySelector('header.hero'));seasonFX($('bg-hero'));seasonPages();seasonWatch()}catch(e){}}
// With Seasons the whole app takes the season, not only the two big cards: each page's top has the season's scene and
// its things drifting behind the title (one band, faded out downwards), and the cards that open a page (Explore's
// "Today in coffee", the log's figures, your profile in Settings) carry its scene, still. Taken out again without it.
var SSN_PAGES=['dial','recipes','explore','log','settings','variety','map','gear','history','champs','words','tech','process','guide','flow','wheel'];
function seasonPages(only){const k=ssnKey();
  for(const id of only?SSN_PAGES.filter(x=>x===only):SSN_PAGES){const sec=document.getElementById(id);if(!sec)continue;let band=sec.querySelector(':scope>.pg-ssn');
    sec.classList.toggle('has-ssn',!!k);if(!k){if(band)band.remove();continue}if(!band){band=document.createElement('div');band.className='pg-ssn'+(id==='dial'?' bn-wide':'');band.setAttribute('aria-hidden','true');sec.prepend(band)}seasonFX(band)}
  // (Found inside their own pages: a selector over the whole app cost a phone about 30 ms on every tab change.)
  if(!only||only==='explore'||only==='settings'){const ex=document.getElementById('explore'),me=document.getElementById('st-me');
    for(const c of [...(ex?ex.getElementsByClassName('today'):[]),me].filter(c=>c&&!c.classList.contains('td2'))){if(c.classList.contains('ssn-card')!==!!k)c.classList.toggle('ssn-card',!!k);seasonFX(c,true)}}
  // The sheets that open over the app (Log a brew, Share, the pickers) carry the same band at their top.
  if(!only)for(const d of document.querySelectorAll('#lsheet,#sharesheet,#selsheet')){let band=d.querySelector(':scope>.pg-ssn');d.classList.toggle('has-ssn',!!k);
    if(!k){if(band)band.remove();continue}if(!band){band=document.createElement('div');band.className='pg-ssn';band.setAttribute('aria-hidden','true');d.prepend(band)}seasonFX(band)}}
// The season on the app's feature cards too (the recipe on the Brew page, your last brew, the featured recipe, the
// top three, a coffee from your cabinet, the diary, an origin's page…): its scene drawn faintly behind what they say,
// still. Cards are drawn again as you use the app, so one look a frame after anything changes puts it back.
var SSN_DECK='#d-recipe .dr-band,#vd[data-bean] .bp-hon,#vd .ro-band,#beans .rv-fav,#beans .pp-cover,#log .lg-fav,#lsheet .lf-band,#vd .ab-best1,#vd .ab-band:not(.ph),#beans .t5-stage,#vd .ab-t5 .t5-stage,#vd .og-band,#vd .bf3-band,#vd .ro-hero~.bp-hon,#recipes .rc-top,#recipes .rfeat,.cday,.diary-h,.lst-bestc,.season,#explore div.cd:not(.bpic),#vd .vd-head.og-head,:is(#explore,#settings) .hubgrid>.hubcard,#settings .bfacts.qtools>.bf';
// Given a part of the page (what was just drawn), only that part is looked through: the whole app, with its long list
// of card kinds, cost a phone a few hundred ms, and it ran after every change anywhere (each frame something was drawn).
function seasonDeck(root){const k=ssnKey(),sel=k?SSN_DECK:'.ssn-deck',r=root&&root.nodeType===1?root:null;
  const list=r?[...(r.matches(sel)?[r]:[]),...r.querySelectorAll(sel)]:document.querySelectorAll(sel);
  for(const c of list){if(c.classList.contains('bn-band'))continue;c.classList.toggle('ssn-deck',!!k);seasonFX(c,true)}
  // The coffee page's banner follows its own setting (see bnBand).
  if(typeof bnRefresh==='function')bnRefresh()}
var SSN_MO=null,SSN_RAF=0;
// What was added since the last frame is gathered and only those parts are looked through, once each.
var SSN_ADD=new Set();
function seasonWatch(){const on=!!ssnKey();if(on&&!SSN_MO&&window.MutationObserver){SSN_MO=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1)SSN_ADD.add(n);
      if(!SSN_RAF&&SSN_ADD.size)SSN_RAF=requestAnimationFrame(()=>{SSN_RAF=0;const add=[...SSN_ADD].filter(n=>n.isConnected&&!n.closest('.vd-snap'));SSN_ADD.clear();
        for(const n of add){let p=n.parentElement,inner=false;while(p){if(SSN_ADD.has(p)||add.includes(p)){inner=true;break}p=p.parentElement}if(!inner)try{seasonDeck(n)}catch(e){}}
        if(typeof bnRefresh==='function')try{bnRefresh()}catch(e){}})});
    for(const el of [document.querySelector('main'),document.getElementById('vd'),document.getElementById('lsheet')])if(el)SSN_MO.observe(el,{childList:true,subtree:true})}
  else if(!on&&SSN_MO){SSN_MO.disconnect();SSN_MO=null}try{seasonDeck()}catch(e){}}
// Pages draw their cards again as you move around: the season goes back on them after each tab change.
// Only the page being opened is looked at (all fifteen each time made the first visit to a tab slower).
{const st=showTab;showTab=function(t){const r=st.apply(this,arguments);if(ssnKey()){const one=()=>{try{seasonPages(typeof t==='string'?t:'')}catch(e){}};requestAnimationFrame(one);setTimeout(one,450)}return r}}
// The Brew page's season is one scene: from under the top bar down to just below the cup (its own copy in the cup is
// not drawn), so the sky behind the title and the ground the cup sits on are the same picture. Its height follows
// the page (the title and the season's words wrap differently on each phone).
function dialScene(){const s=document.getElementById('dial'),c=document.getElementById('dcup');if(!s||!c||!s.classList.contains('pgon')||!c.offsetHeight)return;
  const h=Math.round(c.getBoundingClientRect().bottom-s.getBoundingClientRect().top);if(h>0&&s._dsc!==h){s._dsc=h;s.style.setProperty('--dsc',h+'px')}}
if(window.ResizeObserver){const go=()=>{const s=document.getElementById('dial'),c=document.getElementById('dcup');if(!s||!c){setTimeout(go,300);return}
  const ro=new ResizeObserver(()=>requestAnimationFrame(dialScene));ro.observe(c);ro.observe(s)};go()}
// A word for the season on the Brew page, under the greeting: the season in the cup, no advice.
var SSN_TIP={winter:'Short days and long pours. Steam on the window, a heavier cup warming your hands: cocoa, spice and dried fruit.',
  spring:'The first new crop arrives, bright as blossom. Jasmine, lemon and stone fruit in a cup as light as the morning.',
  summer:'Long light and cold glasses. Berries, citrus and ripe mango, a cup that tastes of the sun.',
  autumn:'Leaves turn and the cup grows rounder. Caramel, baked apple and red fruit, the slow sweetness of harvest.'};
function seasonTipHTML(){if(!SSN_TIP)return '';const k=ssnKey();return k?'<p class="wl-ssn wl-ssn-'+k+'"><span class="ssn-h"><i aria-hidden="true">'+SSN_ICON[k]+'</i>'+SSN_NAME[k]+'</span><span class="ssn-p">'+esc(SSN_TIP[k])+'</span></p>':''}
// The season's own collection in Recipes (always there, for the season the calendar, or the Seasons look, is in).
var SSN_COL={winter:['Winter warmers','Hotter, fuller cups for cold mornings','#3E6E9A',r=>!ICED(r)&&((+r.temp||0)>=94||r.kind==='imm'||/Immersion|Valve/.test((BREWERS[r.b]||{}).type||''))],
  spring:['Spring brights','Light, floral, clean pour-overs','#3E8A4F',r=>POUR(r)&&(+r.temp||96)<=94&&rmeta(r).level!=='Advanced'],
  summer:['Summer coolers','Iced and flash brews','#C2571F',r=>ICED(r)],
  autumn:['Autumn comfort','Rounder, sweeter, more body','#A9481F',r=>!ICED(r)&&/Immersion|Valve|Flat/.test((BREWERS[r.b]||{}).type||'')]};
function seasonColSync(){if(!SSN_COL)return;const k=UI.vibe==='seasons'?liveVibe():yearSeason(),c=SSN_COL[k];if(!c)return;SCOL[1]=SSN_ICON[k]+' '+c[0];SCOL[2]=c[1];SCOL[3]=c[2];SCOL[4]=c[3]}
// A new season with Seasons on Auto says so once: "Winter is here".
function seasonArrive(){if(UI.vibe!=='seasons'||SEASONS.includes(UI.season))return;const k=liveVibe(),y=new Date().getFullYear(),key=k+(k==='winter'&&new Date().getMonth()<2?y-1:y);
  let seen='';try{seen=localStorage.getItem('bb-ssn-seen')||''}catch(e){}if(seen===key)return;try{localStorage.setItem('bb-ssn-seen',key)}catch(e){}
  if(seen)setTimeout(()=>toast(SSN_ICON[k]+' '+SSN_NAME[k]+' is here. The app has its '+SSN_NAME[k].toLowerCase()+' colours on.'),1200)}
function seasonAll(){seasonColSync();seasonCards();try{renderWelcome()}catch(e){}
  // The home-screen widgets follow the season too (redrawn when the look changes, once the app's data is in).
  const k=ssnKey();if(k!==SSN_WK){SSN_WK=k;if(window.BEANS_OK)try{wRefresh()}catch(e){}}}
var SSN_WK=null;
seasonAll();seasonArrive();

// A seasonal trophy earned: its mark and name in a small card at the top of the screen, with the season's things
// (snow, petals, light, leaves) falling past it for a moment. One layer moved by transform, gone after 2.4 s; none
// with reduce motion (the toast still says it).
function seasonCelebrate(t){if(RM()||document.querySelector('.sfx-cel'))return;const k=yearSeason(),col={winter:'#FFFFFF',spring:'#CDE9B5',summer:'#FFE7A3',autumn:'#E39A55'}[k];
  const el=document.createElement('div');el.className='sfx-cel sfx-'+k;el.setAttribute('aria-hidden','true');
  el.innerHTML='<b class="sfx-cfall" style="background-image:'+ssnTile(k,col,true)+'"></b><b class="sfx-cfall far" style="background-image:'+ssnTile(k,col,false)+'"></b>'+
    '<div class="sfx-ccard"><span class="sfx-cic">'+esc(t.ic||SSN_ICON[k])+'</span><span><small>Seasonal trophy</small><b>'+esc(t.n)+'</b></span></div>';
  document.body.appendChild(el);setTimeout(()=>el.remove(),2600)}
