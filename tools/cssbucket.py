"""Makes the stylesheet cheaper for the browser to match, without changing what any rule means.

A rule whose last part is `:is(.a,.b,.c)` can't be filed under a class: the browser checks it against every element on
every restyle (hundreds of such rules, thousands of elements). Written out as `X .a, X .b, X .c` instead, each part is
filed under its class and only checked against elements that have it. Done only where the branches have the same
specificity (so which rule wins is unchanged) and contain no combinator, comma inside a function, or nesting.
"""
import re

def _split_top(s, sep=','):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == sep and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return out

def _last_compound_start(sel):
    d, last = 0, 0
    for i, ch in enumerate(sel):
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        elif d == 0 and ch in ' >+~': last = i + 1
    return last

def _spec(c):
    # (ids, classes/attrs/pseudo-classes, types) of a simple compound with no :is/:not/:where/:has inside
    if re.search(r':(is|not|where|has|nth-[\w-]+)\(', c): return None
    ids = len(re.findall(r'#[\w-]+', c))
    cls = len(re.findall(r'\.[\w-]+', c)) + len(re.findall(r'\[[^\]]*\]', c)) + len(re.findall(r'(?<!:):(?!:)[\w-]+', c))
    typ = 1 if re.match(r'^[a-zA-Z][\w-]*', c) else 0
    typ += len(re.findall(r'::[\w-]+', c))
    return (ids, cls, typ)

def _expand(sel):
    s = sel.strip()
    i = _last_compound_start(s)
    pre, last = s[:i], s[i:]
    m = re.match(r'^:is\((.*)\)((?:[:.\[][^ ]*)?)$', last)
    if not m: return None
    inner, suffix = m.group(1), m.group(2)
    # the :is(...) must close exactly where the group ends
    d = 0
    for j, ch in enumerate(last[4:], 4):
        if ch == '(': d += 1
        elif ch == ')':
            if d == 0:
                if last[:j + 1] != ':is(' + inner + ')': return None
                break
            d -= 1
    args = [a.strip() for a in _split_top(inner)]
    if len(args) < 2: return None
    specs = []
    for a in args:
        if not a or re.search(r'[ >+~]', a) or '(' in a: return None
        sp = _spec(a)
        if sp is None: return None
        specs.append(sp)
    if len(set(specs)) != 1: return None
    return [pre + a + suffix for a in args]

def transform(css):
    out, i, n = [], 0, len(css)
    depth_kf = []
    stack = []
    buf = ''
    count = 0
    pos = 0
    # Walk rule by rule: text up to '{' is a prelude; at-rule blocks are entered; keyframes are copied whole.
    while pos < n:
        j = css.find('{', pos); k = css.find('}', pos)
        if j == -1 or (k != -1 and k < j):
            if k == -1:
                out.append(css[pos:]); break
            out.append(css[pos:k + 1]); pos = k + 1; continue
        prelude = css[pos:j]
        p = prelude.strip()
        if p.startswith('@'):
            if re.match(r'@(-webkit-)?keyframes', p):
                d, q = 0, j
                while q < n:
                    if css[q] == '{': d += 1
                    elif css[q] == '}':
                        d -= 1
                        if d == 0: break
                    q += 1
                out.append(css[pos:q + 1]); pos = q + 1; continue
            out.append(css[pos:j + 1]); pos = j + 1; continue
        sels = _split_top(prelude)
        new = []
        changed = False
        for sel in sels:
            e = _expand(sel) if ':is(' in sel else None
            if e:
                new.extend(e); changed = True; count += 1
            else:
                new.append(sel)
        # The coffee page's look hangs on the sheet's data-bean. A still copy of the page (.vd-snap, used while the
        # Advent door zooms) carries data-bean itself, so the same rules also reach the copy once the sheet has moved on.
        if '#vd[data-bean]' in prelude:
            extra = [x.replace('#vd[data-bean]', '#vd>.vd-snap[data-bean]', 1) for x in new if '#vd[data-bean]' in x]
            new.extend(extra); changed = True
        lead = prelude[:len(prelude) - len(prelude.lstrip())]
        out.append(lead + ','.join(x.strip() for x in new) if changed else prelude)
        out.append('{'); pos = j + 1
    transform.count = count
    return ''.join(out)
