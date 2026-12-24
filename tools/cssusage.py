"""Writes tools/cssdead.txt: the top-level style rules of index.html (built with NOPRUNE=1) that never matched anything
while the tests and the screen crawl ran with the coverage hook (their used selectors, as JSON lists, in the given
directory, see tools/csscov.cjs). Rules for a state a test can't easily reach are kept whatever: pressed, hovered, focused, checked or
disabled controls, selection, placeholders, scrollbars, print; so are ::before/::after rules, which coverage misses.
Usage: python3 tools/cssusage.py coverage-dir"""
import json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent)); import cssprune
root = pathlib.Path(__file__).resolve().parent.parent
page = (root / 'index.html').read_text(encoding='utf-8')
used = set()
for f in pathlib.Path(sys.argv[1]).glob('*.json'):
    used |= set(json.loads(f.read_text()))
KEEP = re.compile(r':(hover|active|focus|focus-visible|focus-within|checked|disabled|enabled|invalid|valid|required|indeterminate|placeholder-shown|autofill|read-only|target|visited|link|fullscreen|-webkit|-moz)|::?(before|after)|::(selection|placeholder|-webkit|-moz|marker|file-selector)')
dead, total = [], 0
for css in re.findall(r'<style[^>]*>(.*?)</style>', page, flags=re.S):
    for sel, _ in cssprune.rules(css):
        if sel is None: continue
        total += 1
        if sel not in used and not KEEP.search(sel): dead.append(sel)
(root / 'tools' / 'cssdead.txt').write_text('\n'.join(dict.fromkeys(dead)) + '\n', encoding='utf-8')
print(f'{total} top-level rules, {len(used)} selectors seen used, {len(dead)} never used -> tools/cssdead.txt')
