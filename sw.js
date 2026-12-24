// Offline support. The app opens straight from its saved copy, so it starts at once even on a weak signal, and the
// saved copy is refreshed in the background. When a newer version has been saved, open pages are told, so they can
// offer to reload. events.json (upcoming finals) is the one file that tries the network first, since it is live news.
const CACHE = 'brew-bench-v8';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png', './icons/icon-maskable-512.png',
  './vendor/fonts.css', './vendor/jspdf.umd.min.js', './vendor/world-map.json',
  './vendor/fonts/inter-latin-opsz-normal.woff2', './vendor/fonts/inter-latin-ext-opsz-normal.woff2',
  './vendor/fonts/bricolage-grotesque-latin-opsz-normal.woff2', './vendor/fonts/bricolage-grotesque-latin-ext-opsz-normal.woff2'];
// Every flag too, so the Origins map and coffee pages show them offline (#271): the ready-drawn pictures the pages use
// (.webp, @l.webp for the Origins cards) and the drawings the share cards use (.svg). Best effort: a missing flag never blocks install.
// Keep in sync with vendor/flags (tests/e2e/qa-offlineflags.cjs checks the map offline).
const FLAGS = ['ae.svg','al.svg','am.svg','ao.svg','ar.svg','at.svg','au.svg','az.svg','ba.svg','bd.svg','be.svg','bg.svg','bh.svg','bi.svg','bj.svg','bo.svg','br.svg','bt.svg','by.svg','bz.svg','ca.svg','cd.svg','cf.svg','cg.svg','ch.svg','ci.svg','cl.svg','cm.svg','cn.svg','co.svg','cr.svg','cu.svg','cy.svg','cz.svg','de.svg','dk.svg','do.svg','dz.svg','ec.svg','ee.svg','eg.svg','es.svg','et.svg','fi.svg','fj.svg','fr.svg','ga.svg','gb.svg','ge.svg','gf.svg','gh.svg','gn.svg','gp.svg','gq.svg','gr.svg','gt.svg','gy.svg','hk.svg','hn.svg','hr.svg','ht.svg','hu.svg','id.svg','ie.svg','il.svg','in.svg','iq.svg','is.svg','it.svg','jm.svg','jo.svg','jp.svg','ke.svg','kh.svg','km.svg','kr.svg','kw.svg','kz.svg','la.svg','lb.svg','li.svg','lk.svg','lr.svg','lt.svg','lu.svg','lv.svg','ma.svg','mc.svg','md.svg','me.svg','mg.svg','mk.svg','mm.svg','mo.svg','mq.svg','mt.svg','mu.svg','mw.svg','mx.svg','my.svg','mz.svg','nc.svg','ng.svg','ni.svg','nl.svg','no.svg','np.svg','nz.svg','om.svg','pa.svg','pe.svg','pg.svg','ph.svg','pl.svg','pr.svg','pt.svg','py.svg','qa.svg','re.svg','ro.svg','rs.svg','ru.svg','rw.svg','sa.svg','sb.svg','se.svg','sg.svg','sh.svg','si.svg','sk.svg','sl.svg','sr.svg','ss.svg','st.svg','sv.svg','tg.svg','th.svg','tl.svg','tn.svg','to.svg','tr.svg','tt.svg','tw.svg','tz.svg','ua.svg','ug.svg','us.svg','ve.svg','vn.svg','vu.svg','ws.svg','ye.svg','za.svg','zm.svg','zw.svg'].flatMap(f => [f, f.replace('.svg', '.webp'), f.replace('.svg', '@l.webp')]).map(f => './vendor/flags/' + f);
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE)
  .then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))).then(() => Promise.all(FLAGS.map(u => c.add(u).catch(() => {})))))
  .then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

const ours = url => url.startsWith(self.location.origin) || /cdnjs|fonts\.(googleapis|gstatic)/.test(url);
// The app's page shares one saved copy, whatever its address (./, index.html, ?query). Other pages (privacy, delete
// account) are saved under their own address.
const keyOf = req => {
  const u = new URL(req.url);
  return u.origin === self.location.origin && /\/(index\.html)?$/.test(u.pathname) ? './index.html' : req;
};
const tell = msg => self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => cs.forEach(c => c.postMessage(msg)));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // Leave live streams (the shared log) and other sites' requests to the browser; only cache our files and fonts.
  if ((req.headers.get('accept') || '').includes('text/event-stream')) return;
  const url = req.url;
  if (!ours(url)) return;
  const key = keyOf(req), page = key === './index.html';
  if (/\/events\.json(\?|$)/.test(url)) {
    e.respondWith(fetch(req).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) } return res })
      .catch(() => caches.match(req).then(r => r || Response.error())));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(key).then(saved => {
    const before = page && saved ? saved.clone().text() : null;
    const fresh = fetch(page ? new Request(url, { cache: 'no-cache' }) : req).then(async res => {
      if (res.ok && (res.type === 'basic' || res.type === 'cors' || res.type === 'opaque')) {
        if (page && saved) {
          // Tell open pages when the app itself changed, so they can offer a reload.
          const [a, b] = await Promise.all([before, res.clone().text()]);
          await c.put(key, res.clone());
          if (a !== b) tell({ type: 'bb-updated' });
        } else await c.put(key, res.clone());
      }
      return res;
    });
    if (saved) { e.waitUntil(fresh.catch(() => {})); return saved }
    // Nothing saved yet: the network, and for a page load with no network, the app shell.
    return fresh.catch(() => page ? c.match('./index.html').then(r => r || Response.error()) : Response.error());
  })));
});
