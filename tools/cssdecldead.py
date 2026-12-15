"""Writes tools/cssdecldead.txt from a run of the tests with tools/cssdeclcov.cjs (see tools/cssdeclprune.py).
Usage: python3 tools/cssdecldead.py DIR   (DIR: where the run wrote its JSON files; index.html as built for that run)"""
import glob, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import cssdeclprune as P

root = pathlib.Path(__file__).resolve().parent.parent
SEP = '\n/*@@BLOCK@@*/\n'
html = (root / 'index.html').read_text(encoding='utf-8')
css = SEP.join(re.findall(r'<style[^>]*>(.*?)</style>', html, flags=re.S))
seen, won, sels = set(), set(), None
for f in glob.glob(sys.argv[1] + '/*.json'):
    try: d = json.load(open(f))
    except Exception: continue
    seen.update(d['seen']); won.update(d['won'])
    if d.get('sels') and (sels is None or len(d['sels']) > len(sels)): sels = d['sels']
assert sels, 'no run data in ' + sys.argv[1]
rules = P.walk(css)
# The browser's rule numbers onto ours: it leaves out a rule it can't read, so ours may run ahead.
mp, j = {}, 0
for i, s in enumerate(sels):
    ns = P.norm(s)
    k = j
    while k < len(rules) and k < j + 4 and P.norm(rules[k][0]) != ns: k += 1
    if k < len(rules) and P.norm(rules[k][0]) == ns:
        mp[i] = k; j = k + 1
unmapped = len(sels) - len(mp)
by = {}
for x in seen:
    rid, prop = x.split(':', 1); rid = int(rid)
    by.setdefault(rid, [set(), set()])[0].add(prop)
    if x not in won: by[rid][1].add(prop)
out = ['fp ' + P.fingerprint(css)]
nd = 0
for rid, (sp, dp) in sorted(by.items()):
    if rid not in mp: continue
    k = mp[rid]; sel = P.norm(rules[k][0])
    out.append('S\t%d\t%s\t%s' % (k, sel, ' '.join(sorted(sp))))
    if dp:
        out.append('D\t%d\t%s\t%s' % (k, sel, ' '.join(sorted(dp)))); nd += len(dp)
(root / 'tools' / 'cssdecldead.txt').write_text('\n'.join(out) + '\n', encoding='utf-8')
print('rules seen %d, unmapped %d of %d, dead longhands %d of %d seen' % (len(by), unmapped, len(sels), nd, len(seen)))
