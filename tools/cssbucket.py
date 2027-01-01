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

def _close(s, i):
    """s[i] == '(': index of its matching ')'."""
    d = 0
    for j in range(i, len(s)):
        if s[j] == '(': d += 1
        elif s[j] == ')':
            d -= 1
            if d == 0: return j
    return -1

def spec(sel):
    """Specificity (ids, classes, types) of a selector, as the browser counts it; None if not understood."""
    best = None
    for part in _split_top(sel):
        t, i, s = [0, 0, 0], 0, part.strip()
        n = len(s)
        while i < n:
            ch = s[i]
            if ch in ' >+~': i += 1; continue
            if ch == '#':
                m = re.match(r'#(?:\\.|[\w-])+', s[i:]); t[0] += 1; i += len(m.group(0)); continue
            if ch == '.':
                m = re.match(r'\.(?:\\.|[\w-])+', s[i:]); t[1] += 1; i += len(m.group(0)); continue
            if ch == '[':
                j = s.find(']', i); t[1] += 1; i = j + 1; continue
            if s.startswith('::', i):
                m = re.match(r'::[\w-]+', s[i:]); t[2] += 1; i += len(m.group(0))
                if i < n and s[i] == '(': i = _close(s, i) + 1
                continue
            if ch == ':':
                m = re.match(r':[\w-]+', s[i:]); name = m.group(0)[1:].lower(); i += len(m.group(0))
                if name in ('before', 'after', 'first-line', 'first-letter'): t[2] += 1; continue
                if i < n and s[i] == '(':
                    j = _close(s, i); inner = s[i + 1:j]; i = j + 1
                    if name == 'where': continue
                    if name in ('is', 'not', 'has', 'matches'):
                        sp = spec(inner)
                        if sp is None: return None
                        t = [t[0] + sp[0], t[1] + sp[1], t[2] + sp[2]]; continue
                    if name.startswith('nth-') and ' of ' in inner:
                        sp = spec(inner.split(' of ', 1)[1])
                        if sp is None: return None
                        t = [t[0] + sp[0], t[1] + 1 + sp[1], t[2] + sp[2]]; continue
                    t[1] += 1; continue
                t[1] += 1; continue
            if ch == '*': i += 1; continue
            m = re.match(r'[a-zA-Z][\w-]*', s[i:])
            if not m: return None
            t[2] += 1; i += len(m.group(0))
        t = tuple(t)
        if best is None or t > best: best = t
    return best

def _pad(have, want):
    """Never-matching :not()s that lift `have` to `want` without changing what matches."""
    d = [want[k] - have[k] for k in range(3)]
    return ':not(#\\#)' * d[0] + ':not(.\\#)' * d[1] + ':not(zz-q)' * d[2]

def _expand(sel):
    s = sel.strip()
    i = _last_compound_start(s)
    pre, last = s[:i], s[i:]
    if not (last.startswith(':is(') or last.startswith(':where(')): return None
    wh = last.startswith(':where(')
    o = 6 if wh else 3
    j = _close(last, o)
    if j < 0: return None
    inner, suffix = last[o + 1:j], last[j + 1:]
    if suffix and not re.match(r'^(?:[:.\[#])', suffix): return None
    args = [a.strip() for a in _split_top(inner)]
    if len(args) < 2 or len(args) > 80 or any(not a for a in args): return None
    if re.search(r'-moz-|-ms-|:-webkit-(?!scrollbar)', inner): return None
    # Written out plainly only where nothing changes: `#vd :is(.a b)` also matches with .a outside #vd, `#vd .a b`
    # wouldn't (fine after the page root, every element's ancestor), and a part lighter than the group must be lifted.
    specs = [spec(a) for a in args]
    if any(x is None for x in specs): return None
    top = (0, 0, 0) if wh else max(specs)
    if wh: specs = [(0, 0, 0)] * len(args)
    plain = not any(re.search(r'[ >+~]', re.sub(r'\([^()]*\)', '', a)) for a in args) or \
        not re.sub(r':is\(#bb-a11y,\s*html\)|:is\(#bb-a11y,\s*body\)|:root|\.Z(?![\w-])|html|body|\s', '', pre)
    if wh or not plain or any(x[k] > top[k] for x in specs for k in range(3)):
        # Each part on its own as :where(part) (which matches exactly what :is(part) matches, ancestors and all, and
        # weighs nothing) plus never-matching :not()s worth the whole group's weight: same matches, same weight, and a
        # single-part :where() is filed by its last compound like any plain selector.
        return [pre + ':where(' + a + ')' + _pad((0, 0, 0), top) + suffix for a in args]
    out = []
    for a, sp in zip(args, specs):
        out.append(pre + a + _pad(sp, top) + suffix)
    return out

def _compounds(sel):
    """[(combinator before, compound)] at the top level; the first combinator is ''."""
    out, d, cur, comb = [], 0, '', ''
    i, n = 0, len(sel)
    while i < n:
        ch = sel[i]
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if d == 0 and ch in ' >+~':
            j = i
            while j < n and sel[j] in ' >+~': j += 1
            c = sel[i:j].strip() or ' '
            if cur: out.append((comb, cur)); cur = ''
            comb = c; i = j; continue
        cur += ch; i += 1
    if cur: out.append((comb, cur))
    return out

def _join(parts):
    s = ''
    for c, x in parts:
        s += ('' if not s else (' ' if c == ' ' else c)) + x
    return s

def _pad_last(parts, pad):
    c, x = parts[-1]
    m = re.search(r'::[\w-]+(?:\([^()]*\))?$', x)
    x = x[:m.start()] + pad + x[m.start():] if m else x + pad
    return parts[:-1] + [(c, x)]

def _expand_anc(sel):
    """`:is(.a,.b) .c x` written out as `.a .c x, .b .c x`: an :is() list among the ancestors gives the browser no
    names to rule a selector out by (its quick check of the element's ancestors), so every element with the last part's
    tag or class went through a full match. Written out, each part names its ancestors. Same matches (an :is() part
    describes the same element in the same tree), same weight (lighter parts get never-matching :not()s; a part that
    can't be lifted exactly stays as :where(part) with the group's full weight)."""
    s = sel.strip()
    parts = _compounds(s)
    if len(parts) < 2: return None
    idx = [k for k, (c, x) in enumerate(parts[:-1]) if x.startswith(':is(') and _close(x, 3) == len(x) - 1 and 'bb-a11y' not in x]
    if not idx: return None
    groups = []
    for k in idx:
        args = [a.strip() for a in _split_top(parts[k][1][4:-1])]
        if len(args) < 2 or any(not a or spec(a) is None for a in args): return None
        groups.append(args)
    total = 1
    for g in groups: total *= len(g)
    if total > 16: return None
    want = spec(s)
    if want is None: return None
    import itertools
    out = []
    for combo in itertools.product(*groups):
        p2 = list(parts)
        for k, a in zip(idx, combo): p2[k] = (p2[k][0], a)
        cand = _join(p2); sp = spec(cand)
        if sp is None: return None
        if all(sp[q] <= want[q] for q in range(3)):
            out.append(_join(_pad_last(p2, _pad(sp, want))))
        else:
            p3 = list(parts)
            for k, a in zip(idx, combo): p3[k] = (p3[k][0], ':where(' + a + ')')
            sp3 = spec(_join(p3))
            if sp3 is None or any(sp3[q] > want[q] for q in range(3)): return None
            out.append(_join(_pad_last(p3, _pad(sp3, want))))
    return out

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
        # (_expand_anc is kept off: writing ancestor lists out added more selectors to each tag's list than the quick
        # ancestor check saved, measured 255 -> 320 ms of selector work on a full restyle.)
        for sel0 in sels:
            for sel in [sel0]:
                e = _expand(sel) if (':is(' in sel or ':where(' in sel) else None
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
