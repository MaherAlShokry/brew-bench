# Rules that make a class toggle restyle everything inside: a class the app toggles on whole pages or sheets, followed
# by a target with no class, id, tag or attribute (".warm >:nth-child(n+5)", ".vd-lite *"). Blink can't narrow which
# elements such a rule touches, so adding or removing the class restyles the whole subtree (a whole sheet at the end of
# its slide; whole pages as they were warmed). Used by build.py, which fails the build on any.
import re

# Classes the app puts on (or takes off) a page section, a sheet or the document while you use it.
# (.droid is left out: it's set once before the first frame, never toggled.)
BIG = {'warm', 'vd-lite', 'pgon', 'under', 'nav-in', 'nav-hold', 'nav-out', 'dlg-pre', 'dlg-mv', 'closing', 'covered',
       'dlg-open', 'deco-rest'}


def _split_top(s, seps):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch in '([':
            d += 1
        elif ch in ')]':
            d -= 1
        if d == 0 and ch in seps:
            out.append(cur)
            cur = ''
            continue
        cur += ch
    out.append(cur)
    return out


def _has_feature(c):
    x = c
    while True:  # :not(...) narrows nothing
        y = re.sub(r':not\((?:[^()]|\([^()]*\))*\)', '', x)
        if y == x:
            break
        x = y
    x = re.sub(r'::?(?:before|after|backdrop|marker|placeholder|first-line|first-letter|selection)\b', '', x)
    return bool(re.search(r'[.#\[]', x) or re.match(r'[a-zA-Z]', x) or re.search(r':(?:is|where)\(\s*[a-zA-Z]', x))


def offenders(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    bad = []
    for m in re.finditer(r'([^{}@;]+)\{', css):
        sels = m.group(1).strip()
        if not sels or re.match(r'^(from|to|[\d.%, ]+)$', sels):
            continue
        for s in _split_top(sels, ','):
            s2 = re.sub(r'\s*([>+~])\s*', r' \1 ', s.strip())
            cs = [p for p in _split_top(s2, ' ') if p and p not in '>+~']
            if len(cs) < 2 or _has_feature(cs[-1]):
                continue
            hit = BIG & set(re.findall(r'\.([\w-]+)', ' '.join(cs[:-1])))
            if hit:
                bad.append((sorted(hit)[0], s.strip()[:160]))
    return bad


# self-check
assert offenders('#vd.warm .b>:nth-child(n+5){x:1}') == [('warm', '#vd.warm .b>:nth-child(n+5)')]
assert offenders('#vd.vd-lite .vdh{x:1}') == [] and offenders('.warm *{x:1}') and offenders('.warm .a *{x:1}')
assert offenders('main section.pgon :where(h2):not(.x){x:1}') == [] and offenders('.pgon>:not(.a){x:1}')
assert offenders('.other *{x:1}') == [] and offenders('.pgon ::before{x:1}')
