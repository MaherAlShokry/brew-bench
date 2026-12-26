#!/usr/bin/env python3
"""Build the site from src/.

Usage: python3 tools/build.py [--artifact | --app [--test]] [--site DIR] [--site-url URL]
       python3 tools/build.py --moved DIR

  (no flags)   builds index.html (the website, with manifest and service worker)
  --artifact   builds dist/brew-bench-artifact.html, a single file for claude.ai
               (no manifest or service worker)
  --app        builds for the Android app: no service worker, since the app
               already ships every file inside the APK
  --test       with --app: the test app. It starts with demo coffees, brews and a profile, keeps nothing in the
               cloud (no sync, no shared logs) and never offers the released app as an update
  --site DIR   also copies everything the site needs into DIR, ready to deploy
               (used by the website deploy and the Android build)
  --site-url   the address links and share cards point to, instead of the
               Firebase Hosting one (used until Firebase Hosting is set up)
  --moved DIR  builds the old GitHub Pages address after the move: a page that
               forwards to the new address and carries saved data across, plus
               the files older apps and the Play listing still fetch there
"""
import json, re, sys, shutil, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = root / 'src'
args = sys.argv[1:]
artifact, app = '--artifact' in args, '--app' in args
test = app and '--test' in args
site = pathlib.Path(args[args.index('--site') + 1]).resolve() if '--site' in args else None
# The website's address. Old apps and the Play listing still use the old one, which keeps serving these files.
NEW_URL, OLD_URL = 'https://brew-bench.web.app/', 'https://maheralshokry.github.io/brew-bench/'
site_url = args[args.index('--site-url') + 1] if '--site-url' in args else NEW_URL
assert site_url.startswith('https://') and site_url.endswith('/'), '--site-url must be https://… ending in /'
host = lambda u: u.split('://', 1)[1].rstrip('/')
def address(text, url=None):
    url = url or site_url
    return text.replace(NEW_URL, url).replace(host(NEW_URL), host(url))

if '--moved' in args:
    moved = pathlib.Path(args[args.index('--moved') + 1]).resolve()
    if moved.exists():
        shutil.rmtree(moved)
    moved.mkdir(parents=True)
    page = (src / 'moved.html').read_text(encoding='utf-8').replace('__NEWHOST__', host(NEW_URL)).replace('__NEW__', NEW_URL)
    (moved / 'index.html').write_text(page, encoding='utf-8')
    shutil.copy(src / 'moved-sw.js', moved / 'sw.js')
    shutil.copytree(root / 'icons', moved / 'icons')
    shutil.copy(root / 'events.json', moved / 'events.json')
    for name in ('privacy.html', 'delete-account.html'):
        (moved / name).write_text((root / name).read_text(encoding='utf-8'), encoding='utf-8')
    print(f'Built the moved page in {moved.relative_to(root) if moved.is_relative_to(root) else moved}')
    sys.exit(0)

# Files served next to index.html. Keep in sync with the SHELL list in sw.js.
SITE_FILES = ['manifest.webmanifest', 'sw.js', 'icons', 'vendor', 'events.json', 'privacy.html', 'delete-account.html']
GOOGLE_FONTS = '<link href="https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..800&family=Bricolage+Grotesque:opsz,wght@12..96,400..800&family=Noto+Color+Emoji&display=swap" rel="stylesheet">'
JSPDF_CDN = '<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js" defer></script>'

page = (src / 'template.html').read_text(encoding='utf-8')
assert GOOGLE_FONTS in page and JSPDF_CDN in page, 'font or jsPDF tag in template.html changed; update build.py'
data = (src / 'data' / 'origins-varieties-history.js').read_text(encoding='utf-8') + '\n' + (src / 'data' / 'brewing.js').read_text(encoding='utf-8') + '\n' + (src / 'data' / 'championships.js').read_text(encoding='utf-8') + '\n' + (src / 'data' / 'knowledge.js').read_text(encoding='utf-8') + '\nconst EVENTS_DEFAULT=' + (root / 'events.json').read_text(encoding='utf-8') + ';' + '\nconst LOGO_DATA=' + (src / 'data' / 'logos.json').read_text(encoding='utf-8') + ';'
# The world map's shapes are inline only in the single-file build; the website and app fetch vendor/world-map.json when
# the map is first opened, so the page itself loads faster.
world = (src / 'data' / 'world-map.json').read_text(encoding='utf-8')
if not artifact and (not (root / 'vendor' / 'world-map.json').exists() or (root / 'vendor' / 'world-map.json').read_text(encoding='utf-8') != world):
    (root / 'vendor' / 'world-map.json').write_text(world, encoding='utf-8')
# The opening scene plays the logos Settings offers (app.js LOGOS: the bean, drawn in the page, and these three);
# an older choice falls back to the bean there too.
out = page.replace('__MAP__', world.replace('</', '<\\/') if artifact else '') \
          .replace('__SPLASH_LOGOS__', json.dumps({k: v for k, v in json.loads((src / 'data' / 'logos.json').read_text(encoding='utf-8')).items() if k in ('bench', 'dripper', 'cherry')}, separators=(',', ':'))).replace('__DATA__', data).replace('__APP__', (src / 'wheel.js').read_text(encoding='utf-8') + '\n' + (src / 'steps.js').read_text(encoding='utf-8') + '\n' + (src / 'smart.js').read_text(encoding='utf-8') + '\n' + (src / 'app.js').read_text(encoding='utf-8') + '\n' + (src / 'beans.js').read_text(encoding='utf-8') + '\n' + (src / 'seasons.js').read_text(encoding='utf-8') + '\n' + (src / 'advent.js').read_text(encoding='utf-8') + '\n' + (src / 'brewcard.js').read_text(encoding='utf-8') + '\n' + (src / 'select.js').read_text(encoding='utf-8') + '\n' + (src / 'profile.js').read_text(encoding='utf-8') + '\n' + (src / 'sync.js').read_text(encoding='utf-8'))
if not artifact:
    # The website and app use the bundled copies in vendor/ so they work offline.
    # Only the flag emoji font still comes from Google (Windows lacks flag emoji).
    out = out.replace(GOOGLE_FONTS, '<link href="vendor/fonts.css" rel="stylesheet">\n'
                      + ('' if app else '<link href="https://fonts.googleapis.com/css2?family=Noto+Color+Emoji&display=swap" rel="stylesheet">'), 1)
    out = out.replace(JSPDF_CDN, '<script>const JSPDF_SRC="vendor/jspdf.umd.min.js"</script>', 1)
    pwa = '<link rel="manifest" href="manifest.webmanifest">\n'
    if not app:
        pwa += '<script>if("serviceWorker" in navigator){addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}))}</script>\n'
    if app:
        # The Android app knows its own version, to offer newer ones (see APP UPDATES in app.js).
        import os, re
        v = os.environ.get('VERSION_NAME', '')
        if re.fullmatch(r'\d+(\.\d+)*', v) and not test:
            pwa += '<script>const APP_VERSION="' + v + '"</script>\n'
    out = out.replace('</head>', pwa + '</head>', 1)
    out = out.replace('rel="apple-touch-icon" href="data:', 'rel="apple-touch-icon-legacy" href="data:', 1)
    out = out.replace('</head>', '<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">\n</head>', 1)

if test:
    # The test app: no cloud database (so nothing it holds reaches the real one), and on first open the same demo bench
    # the tests use (tests/e2e/seed2.cjs), written before the app reads its storage.
    db = "const FIREBASE_DB_URL='https://brew-bench-default-rtdb.europe-west1.firebasedatabase.app';"
    assert db in out, 'FIREBASE_DB_URL in app.js changed; update build.py'
    out = out.replace(db, "const FIREBASE_DB_URL='';", 1)
    seed = (root / 'tests' / 'e2e' / 'seed2.cjs').read_text(encoding='utf-8')
    assert 'module.exports=demo;' in seed, 'seed2.cjs changed shape; update build.py'
    seed = seed.replace('module.exports=demo;', '')
    pre = ('<script>window.BB_TEST=true;try{if(!localStorage.getItem("bb-test-seeded")){' + seed.replace('</', '<\\/')
           + ';if(!localStorage.getItem("bb-beans"))demo();localStorage.setItem("bb-test-seeded","1")}}catch(e){}</script>\n')
    out = out.replace('<head>', '<head>\n' + pre, 1)

if artifact:
    # The PDF engine loads when it's first needed (see loadPDF in app.js).
    out = out.replace(JSPDF_CDN, '<script>const JSPDF_SRC="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"</script>', 1)
    target = root / 'dist' / 'brew-bench-artifact.html'
elif app:
    target = root / 'dist' / 'app' / 'index.html'
else:
    target = root / 'index.html'
target.parent.mkdir(parents=True, exist_ok=True)
out = address(out)
# The styles' comments are for whoever edits template.html; the app doesn't need them (about 20 KB). Only comments in
# <style> blocks are taken out, whole, so no rule or string is touched.
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + re.sub(r'/\*.*?\*/', '', m.group(2), flags=re.S) + m.group(3), out, flags=re.S)
# Rules ending in :is(.a,.b) written out as plain selectors the browser can file by class (see tools/cssbucket.py).
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import cssbucket
# Declarations a later rule with the same selector always overrides are dropped (see tools/cssdedupe.py). All the
# <style> blocks are one cascade, so they're handled together and split back afterwards.
import cssdedupe
# What the app ever puts on <html> or <body> (a superset: any receiver named like them counts), plus the classes set
# in <head> (app, droid, thx) and Z: selectors starting with any other class can't match those two elements.
_src_js = ''.join(p.read_text(encoding='utf-8') for p in (root / 'src').glob('*.js')) + ''.join(re.findall(r'<script[^>]*>(.*?)</script>', (root / 'src' / 'template.html').read_text(encoding='utf-8'), flags=re.S))
cssdedupe.ROOT_CLASSES = set(re.findall(r"\b(?:document\.documentElement|document\.body|h|html|body|DE|R|de|b)\.classList\.(?:add|toggle|remove|replace)\(\s*['\"]([\w-]+)['\"]", _src_js)) | {'app', 'droid', 'thx', 'Z'}
assert {'sheeting', 'locked'} <= cssdedupe.ROOT_CLASSES, 'the html/body class scan found too little'
# The dark look's twin rules (picked in Settings / the phone's dark mode) become one rule on <html>.zdk (tools/cssdark.py;
# the class is set in <head>), so the browser checks one copy against every element instead of two.
import cssdark
assert "h.classList.toggle('zdk'" in (root / 'src' / 'template.html').read_text(encoding='utf-8'), 'the dk class must be set in <head>'
_blocks = re.findall(r'(<style[^>]*>)(.*?)(</style>)', out, flags=re.S)
_SEP = '\n/*@@BLOCK@@*/\n'
_dk = cssdark.transform(_SEP.join(b[1] for b in _blocks))
print('cssdark: dark twins merged', cssdark.transform.stats[0])
_done = cssdedupe.transform(_dk).split(_SEP)
assert len(_done) == len(_blocks), 'a style block boundary was lost'
print('cssdedupe: dropped rules/selectors/declarations', cssdedupe.transform.stats)
_it = iter(_done)
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + next(_it) + m.group(3), out, flags=re.S)
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + cssbucket.transform(m.group(2)) + m.group(3), out, flags=re.S)
# Long runs of :root (each one more step of specificity, so a later override wins) are a fifth of the page's size. The
# root element always carries class Z, so :root followed by .Z repeated has exactly the same specificity and matches
# the same element, in under half the characters: less to download and parse at every start.
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + re.sub(r'(?::root){2,}', lambda r: ':root' + '.Z' * (len(r.group(0)) // 5 - 1), m.group(2)) + m.group(3), out, flags=re.S)
assert '<html lang="en" data-tab="dial" class="Z">' in out, 'the root element must carry class Z for the :root runs above'
# Rules no screen uses are left out (tools/cssdead.txt, found by tools/cssusage.py): fewer rules for the browser to
# check every element against on every tap. NOPRUNE=1 builds with all of them (to find the unused ones again).
import cssprune, os
# A "/*" with no "*/" before the next "/*" swallows the rules after it, without a word from the browser (#329).
for _m in re.finditer(r'<style[^>]*>(.*?)</style>', re.sub(r'<script.*?</script>', '', (root / 'src' / 'template.html').read_text(encoding='utf-8'), flags=re.S), flags=re.S):
    _c, _i = _m.group(1), 0
    while (_a := _c.find('/*', _i)) >= 0:
        _b, _n = _c.find('*/', _a + 2), _c.find('/*', _a + 2)
        assert _b >= 0 and not (0 <= _n < _b), 'unclosed /* in the styles: ' + repr(_c[_a:_a + 80])
        _i = _b + 2
# A stray "}" (a declaration left behind when a rule was cut) makes the browser drop the next rule without a word.
for _css in re.findall(r'<style[^>]*>(.*?)</style>', out, flags=re.S):
    _bad = [s[:80] for s, _ in cssprune.rules(re.sub(r'/\*.*?\*/', '', _css, flags=re.S)) if s and '}' in s]
    assert not _bad, 'stray } in the stylesheet before: ' + repr(_bad[:3])
_dead_f = root / 'tools' / 'cssdead.txt'
if _dead_f.exists() and not os.environ.get('NOPRUNE'):
    _dead = set(l for l in _dead_f.read_text(encoding='utf-8').split('\n') if l)
    _src = ''.join(f.read_text(encoding='utf-8') for f in sorted((root / 'src').glob('*.js')))
    _src += re.sub(r'<style[^>]*>.*?</style>', '', (root / 'src' / 'template.html').read_text(encoding='utf-8'), flags=re.S)
    _dead = cssprune.provably_unused(_dead, _src)
    out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + cssprune.transform(m.group(2), _dead) + m.group(3), out, flags=re.S)

# Each rule that blurs gets an Android twin that turns the blur off, in place of html.droid * (see tools/cssdroid.py).
import cssdroid
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + cssdroid.transform(m.group(2)) + m.group(3), out, flags=re.S)
print('cssdroid: blurs given an Android twin', cssdroid.transform.count)
assert not re.search(r'\.droid(?:\.Z|:root)*\s+\*(?::not\([^)]*\))?\s*[,{]', out), 'an html.droid * rule is back: it is tried on and applied to every element'
# Every ::before/::after rule gets its own box-sizing:inherit, in place of a *::before rule (see tools/csspseudo.py).
import csspseudo
out = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + csspseudo.transform(m.group(2)) + m.group(3), out, flags=re.S)
print('csspseudo: ::before/::after rules given box-sizing', csspseudo.transform.count)
# No class the app toggles on a page, a sheet or the document may be followed by a target with no class, id or tag:
# toggling it would restyle everything inside (see tools/cssinval.py).
import cssinval
_bad = cssinval.offenders(''.join(re.findall(r'<style[^>]*>(.*?)</style>', out, re.S)))
assert not _bad, 'toggling these classes restyles everything inside them: ' + repr(_bad[:5])
assert not re.search(r'\*::?(?:before|after)\s*[,{]', re.sub(r'\[data-motion="reduced"\][^{]*\{', '{', out)), 'a *::before/*::after rule is back: it makes every element work out two more styles'

if not artifact:
    # The build stamp: the website compares it with the copy its service worker has saved, to offer a reload; the site and the
    # Android app both use it to tell a new version (pages drawn ahead again, pictures kept from the last version let go).
    import hashlib
    out = out.replace('</head>', '<script>const BUILD_ID="' + hashlib.sha1(out.encode('utf-8')).hexdigest()[:12] + '"</script>\n</head>', 1)
target.write_text(out, encoding='utf-8')
print(f'Built {target.relative_to(root)} ({len(out)//1024} KB) for {site_url}')

if site:
    if site.exists():
        shutil.rmtree(site)
    site.mkdir(parents=True)
    shutil.copy(target, site / 'index.html')
    for name in SITE_FILES:
        if app and name == 'sw.js':
            continue
        p = root / name
        if p.suffix == '.html':
            (site / name).write_text(address(p.read_text(encoding='utf-8')), encoding='utf-8')
        else:
            (shutil.copytree if p.is_dir() else shutil.copy)(p, site / name)
    print(f'Copied site to {site.relative_to(root) if site.is_relative_to(root) else site}')
