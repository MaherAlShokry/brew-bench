"""Drops style declarations that never win on any element the tests draw (tools/cssdecldead.txt, made by
tools/cssdecldead.py from a run of the tests with tools/cssdeclcov.cjs). A declaration is listed when it matched
elements in the tests but another declaration beat it every time: the stylesheet grew by redesigns overriding older
rules property by property, and the browser still applied every losing one on every restyle (#223).

The list belongs to one exact stylesheet: it starts with a fingerprint of the styles it was made from, and when the
styles have changed since (any edit), nothing is dropped until it's made again. So a rule edited later can't lose a
declaration that has started to matter.
Usage (making the list): NOPRUNE_DECL=1 python3 tools/build.py && DECLCOV=dir NODE_OPTIONS="--require $PWD/tools/cssdeclcov.cjs" \
  bash tests/run.sh; python3 tools/cssdecldead.py dir
"""
import hashlib
import re

_SH = {
    'background': ['background-color', 'background-image', 'background-position-x', 'background-position-y', 'background-size',
                   'background-repeat', 'background-attachment', 'background-origin', 'background-clip'],
    'margin': ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
    'padding': ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
    'inset': ['top', 'right', 'bottom', 'left'],
    'gap': ['row-gap', 'column-gap'],
    'overflow': ['overflow-x', 'overflow-y'],
    'flex': ['flex-grow', 'flex-shrink', 'flex-basis'],
    'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'],
    'place-items': ['align-items', 'justify-items'],
    'place-content': ['align-content', 'justify-content'],
    'place-self': ['align-self', 'justify-self'],
}


def fingerprint(css):
    return hashlib.sha1(css.encode('utf-8')).hexdigest()


def norm(sel):
    """A selector as plainly as the browser's own spelling and ours can both be brought to."""
    s = sel.lower()
    s = re.sub(r'::(before|after|first-line|first-letter)', r':\1', s)
    return re.sub(r'[\s"\']', '', s)


def walk(css):
    """Style rules in the order the browser numbers them, as (selector, body start, body end)."""
    out = []

    def block(i, end):
        while i < end:
            while i < end and css[i] in ' \t\r\n': i += 1
            if i >= end: break
            if css.startswith('/*', i):
                i = css.index('*/', i) + 2; continue
            # the prelude, up to { or ; (an @statement)
            j, q, d = i, None, 0
            while j < end:
                ch = css[j]
                if q:
                    if ch == '\\': j += 1
                    elif ch == q: q = None
                elif ch in '"\'': q = ch
                elif ch == '(': d += 1
                elif ch == ')': d -= 1
                elif d == 0 and ch in '{;': break
                j += 1
            if j >= end: break
            head = css[i:j].strip()
            if css[j] == ';': i = j + 1; continue
            # the matching }
            k, q, depth = j, None, 0
            while k < end:
                ch = css[k]
                if q:
                    if ch == '\\': k += 1
                    elif ch == q: q = None
                elif ch in '"\'': q = ch
                elif ch == '{': depth += 1
                elif ch == '}':
                    depth -= 1
                    if depth == 0: break
                k += 1
            if head.startswith('@'):
                name = re.match(r'@([\w-]+)', head).group(1).lower()
                if name in ('media', 'supports', 'container', 'layer', 'document', 'scope'):
                    block(j + 1, k)
                # @keyframes, @font-face, @property, @page...: no style rules the browser counts
            else:
                out.append((head, j + 1, k))
            i = k + 1

    block(0, len(css))
    return out


def _decls(body):
    """(name, start, end) of each declaration in a rule body, end after its ;"""
    out, i, n = [], 0, len(body)
    while i < n:
        j, q, d = i, None, 0
        while j < n:
            ch = body[j]
            if q:
                if ch == '\\': j += 1
                elif ch == q: q = None
            elif ch in '"\'': q = ch
            elif ch == '(': d += 1
            elif ch == ')': d -= 1
            elif ch == ';' and d == 0: break
            j += 1
        piece = body[i:j]
        m = re.match(r'\s*([-\w]+)\s*:', piece)
        if m: out.append((m.group(1).lower(), i, min(j + 1, n)))
        i = j + 1
    return out


def load(path):
    """(fingerprint, {rule#: (normalized selector, {dead longhands}), }, {rule#: {seen longhands}})"""
    lines = open(path, encoding='utf-8').read().split('\n')
    fp = lines[0].split()[1]
    dead, seen = {}, {}
    for l in lines[1:]:
        if not l: continue
        kind, rid, sel, props = l.split('\t')
        d = (dead if kind == 'D' else seen)
        d[int(rid)] = (sel, set(props.split(' ')))
    return fp, dead, seen


def transform(css, path):
    fp, dead, seen = load(path)
    if fingerprint(css) != fp:
        return css, 'stale list (styles changed since it was made): nothing dropped'
    rules = walk(css)
    cuts, n = [], 0
    for rid, (head, a, b) in enumerate(rules):
        if rid not in dead: continue
        sel, dprops = dead[rid]
        assert norm(head) == sel, 'rule %d is %r here but %r in the list' % (rid, head[:60], sel[:60])
        sprops = seen.get(rid, ('', set()))[1]
        for name, s, e in _decls(css[a:b]):
            longs = _SH.get(name, [name])
            # a shorthand goes only when every part of it was seen and lost
            if all(x in dprops for x in longs) and (name not in _SH or all(x in sprops for x in longs)):
                cuts.append((a + s, a + e)); n += 1
    out, last = [], 0
    for s, e in sorted(cuts):
        out.append(css[last:s]); last = e
    out.append(css[last:])
    res = ''.join(out)
    # a rule left empty goes too
    res = re.sub(r'(^|[{};])\s*[^{};@]+\{\s*\}', r'\1', res)
    return res, '%d declarations dropped' % n


if __name__ == '__main__':
    import tempfile, os
    css = 'a{color:red;margin:0}@media (x){b{color:blue}}@keyframes k{from{opacity:0}}c,d{gap:1px;color:x}'
    r = walk(css)
    assert [h for h, _, _ in r] == ['a', 'b', 'c,d'], r
    f = tempfile.NamedTemporaryFile('w', delete=False, suffix='.txt')
    f.write('fp ' + fingerprint(css) + '\nD\t0\ta\tcolor\nS\t0\ta\tcolor margin-top margin-right margin-bottom margin-left\nD\t2\tc,d\trow-gap column-gap color\nS\t2\tc,d\trow-gap column-gap color\n'); f.close()
    out, msg = transform(css, f.name)
    assert out == 'a{margin:0}@media (x){b{color:blue}}@keyframes k{from{opacity:0}}', (out, msg)
    assert transform(css + ' ', f.name)[0] == css + ' '
    os.unlink(f.name)
    print('ok')
