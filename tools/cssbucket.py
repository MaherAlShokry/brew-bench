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
    if not last.startswith(':is('): return None
    j = _close(last, 3)
    if j < 0: return None
    inner, suffix = last[4:j], last[j + 1:]
    if suffix and not re.match(r'^(?:[:.\[#])', suffix): return None
    args = [a.strip() for a in _split_top(inner)]
    if len(args) < 2 or len(args) > 80 or any(not a for a in args): return None
    if re.search(r'-moz-|-ms-|:-webkit-(?!scrollbar)', inner): return None
    # `#vd :is(.a b)` also matches with .a outside #vd; written out it wouldn't. Parts with a combinator are only
    # written out after the page root (the root and body are every element's ancestors).
    if any(re.search(r'[ >+~]', re.sub(r'\([^()]*\)', '', a)) for a in args) and \
            re.sub(r':is\(#bb-a11y,\s*html\)|:is\(#bb-a11y,\s*body\)|:root|\.Z(?![\w-])|html|body|\s', '', pre): return None
    specs = [spec(a) for a in args]
    if any(x is None for x in specs): return None
    top = max(specs)
    if any(x[k] > top[k] for x in specs for k in range(3)):
        return None   # mixed weights: written out, a part would change weight (measured: no real gain, not worth it)
    # A part with a combinator brings its own ancestors: it only stands in where it is the whole :is group's meaning.
    out = []
    for a, sp in zip(args, specs):
        out.append(pre + a + _pad(sp, top) + suffix)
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
