"""Android draws no frosted blur (html.droid): each rule that blurs gets its own twin that turns it off there (#223).

It used to be one `html.droid *` rule (two, with a padded copy) setting backdrop-filter:none on every element: the
two costliest rules in the stylesheet, tried on and applied to every element on every restyle (10-20% of all style
time). The twin has the rule's own selector with `.droid` on the root (or `html.droid ` in front) and !important, so
it beats the rule it shadows and any other blur matching the same element (each of those has its own twin)."""
import re
from cssprune import rules

_AT = re.compile(r'\s*@(?:media|supports|container|layer)\b')
_BLUR = re.compile(r'(?:^|[;{\s])(?:-webkit-)?backdrop-filter\s*:\s*(?!none\b)[^;}]')
_ROOT = re.compile(r'(?::root|html|:is\(#bb-a11y,html\))(?![\w-])')
_OFF = '{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}'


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


def _first_compound_end(sel):
    d = 0
    for i, ch in enumerate(sel):
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        elif d == 0 and ch in ' >+~': return i
    return len(sel)


def droid(sel):
    """The selector, matching only under html.droid, at a higher specificity."""
    sel = sel.strip()
    if _ROOT.match(sel):
        e = _first_compound_end(sel)
        head = sel[:e]
        k = head.find('::')
        return (head + '.droid' if k < 0 else head[:k] + '.droid' + head[k:]) + sel[e:]
    return 'html.droid ' + sel


def transform(css):
    out = []
    for sel, piece in rules(css):
        k = piece.find('{')
        if sel is None:
            if k >= 0 and _AT.match(piece):
                e = piece.rfind('}')
                piece = piece[:k + 1] + transform(piece[k + 1:e]) + piece[e:]
            out.append(piece)
            continue
        out.append(piece)
        if _BLUR.search(piece[k:]):
            out.append(','.join(droid(p) for p in _split_top(sel)) + _OFF)
            transform.count += 1
    return ''.join(out)


transform.count = 0

if __name__ == '__main__':
    assert droid(':root.Z #vd .x') == ':root.Z.droid #vd .x'
    assert droid(':is(#bb-a11y,html):root.Z body .x::before') == ':is(#bb-a11y,html):root.Z.droid body .x::before'
    assert droid('#scan .sx-eq::before') == 'html.droid #scan .sx-eq::before'
    assert droid('html.zdk .a') == 'html.zdk.droid .a'
    assert droid('.htmlish') == 'html.droid .htmlish'
    t = transform('.a{color:red}@media (x){.b,:root .c{backdrop-filter:blur(4px)}}.d{backdrop-filter:none}')
    assert t == '.a{color:red}@media (x){.b,:root .c{backdrop-filter:blur(4px)}html.droid .b,:root.droid .c' + _OFF + '}.d{backdrop-filter:none}', t
    print('ok')
