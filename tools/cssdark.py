"""Dark-mode rules are written twice: once for the dark look picked in Settings (`[data-theme="dark"] X`) and once
for the phone's own dark mode (`@media (prefers-color-scheme:dark){ :not([data-theme="light"]) X }`). The browser
checks both copies against every element. <html> carries class `zdk` whenever the app is dark either way (set in
<head>, kept up to date there), so where the two copies are the same rule, one copy written with `.zdk` does both
jobs: the explicit one is kept (`[data-theme="dark"]` -> `.zdk`, the same weight) and the media copy is dropped.
Copies that differ, or exist only once, are left as they are."""
import re

MEDIA = '@media (prefers-color-scheme:dark)'
EXP, MED = '[data-theme="dark"]', ':not([data-theme="light"])'


def _split_top(s):
    out, d, cur = [], 0, ''
    for ch in s:
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == ',' and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


def _parse(css, i=0, top=True):
    """Nodes: ('raw', text) | ('rule', prelude, body) | ('at', prelude, [nodes]). Returns (nodes, end)."""
    nodes, n = [], len(css)
    while i < n:
        j, k = css.find('{', i), css.find('}', i)
        if k != -1 and (j == -1 or k < j):
            if css[i:k].strip(): nodes.append(('raw', css[i:k]))
            assert top is False, 'stray } in the styles at ' + repr(css[max(0, k - 80):k + 1])
            return nodes, k + 1
        if j == -1:
            nodes.append(('raw', css[i:])); return nodes, n
        pre = css[i:j]
        bare = re.sub(r'/\*.*?\*/', '', pre, flags=re.S).strip()
        if bare.startswith('@'):
            if re.match(r'@(-webkit-)?keyframes|@font-face', bare):
                d, q = 0, j
                while q < n:
                    if css[q] == '{': d += 1
                    elif css[q] == '}':
                        d -= 1
                        if d == 0: break
                    q += 1
                nodes.append(('raw', css[i:q + 1])); i = q + 1; continue
            kids, i = _parse(css, j + 1, False)
            nodes.append(('at', pre, kids)); continue
        e = css.find('}', j)
        nodes.append(('rule', pre, css[j + 1:e])); i = e + 1
    return nodes, n


def _ser(nodes):
    out = []
    for nd in nodes:
        if nd[0] == 'raw': out.append(nd[1])
        elif nd[0] == 'rule': out.append(nd[1] + '{' + nd[2] + '}')
        else:
            body = _ser(nd[2])
            lead = re.match(r'\s*(?:/\*.*?\*/\s*)*', nd[1], re.S).group(0)
            if nd[1][len(lead):].strip() == MEDIA and not body.strip():
                out.append(lead); continue
            out.append(nd[1] + '{' + body + '}')
    return ''.join(out)


def _key(pre):
    return re.sub(r'\s+', ' ', re.sub(r'/\*.*?\*/', '', pre, flags=re.S).strip())


def _walk(nodes, ctx, fn):
    for nd in nodes:
        if nd[0] == 'rule': fn(nd, ctx)
        elif nd[0] == 'at': _walk(nd[2], ctx + (_key(nd[1]),), fn)


def transform(css):
    nodes, _ = _parse(css)
    exp, med = {}, {}
    norm = lambda d: re.sub(r'\s+', '', d)

    def collect(nd, ctx):
        dark = MEDIA in ctx
        c = tuple(x for x in ctx if x != MEDIA)
        for s in _split_top(re.sub(r'/\*.*?\*/', '', nd[1], flags=re.S)):
            s = s.strip()
            if dark and s.count(MED) == 1: med[(c, s.replace(MED, '\x00'))] = norm(nd[2])
            elif not dark and s.count(EXP) == 1: exp[(c, s.replace(EXP, '\x00'))] = norm(nd[2])
    _walk(nodes, (), collect)
    twins = {k for k in med if exp.get(k) == med[k]}
    stats = [0, 0]

    def rewrite(nodes, ctx):
        out = []
        for nd in nodes:
            if nd[0] == 'at':
                out.append(('at', nd[1], rewrite(nd[2], ctx + (_key(nd[1]),)))); continue
            if nd[0] != 'rule': out.append(nd); continue
            # A comment in front of the rule (the build's block markers) stays, whatever happens to the rule.
            lead = re.match(r'\s*(?:/\*.*?\*/\s*)*', nd[1], re.S).group(0)
            if lead.strip(): out.append(('raw', lead)); nd = ('rule', nd[1][len(lead):], nd[2])
            dark = MEDIA in ctx
            c = tuple(x for x in ctx if x != MEDIA)
            keep = []
            for s in _split_top(nd[1]):
                t = s.strip()
                if dark and t.count(MED) == 1 and (c, t.replace(MED, '\x00')) in twins:
                    stats[0] += 1; continue
                if not dark and t.count(EXP) == 1 and (c, t.replace(EXP, '\x00')) in twins:
                    stats[1] += 1; t = t.replace(EXP, '.zdk')
                keep.append(t)
            if keep: out.append(('rule', ','.join(keep), nd[2]))
        return out
    res = _ser(rewrite(nodes, ()))
    transform.stats = tuple(stats)
    return res


if __name__ == '__main__':
    t = (':root[data-theme="dark"] .a{color:red}' + MEDIA + '{:root:not([data-theme="light"]) .a{color:red}'
         ':root:not([data-theme="light"]) .b{color:blue}}[data-theme="dark"] .c{x:1}')
    r = transform(t)
    assert r == ':root.zdk .a{color:red}' + MEDIA + '{:root:not([data-theme="light"]) .b{color:blue}}[data-theme="dark"] .c{x:1}', r
    # Twins only match with the same selector apart from the marker (so the same weight) and the same declarations.
    assert transform(':root[data-theme="dark"] .a{color:red}' + MEDIA + '{:root:not([data-theme="light"]) .a{color:blue}}').count('.zdk') == 0
    print('ok', transform.stats)
