"""Gives every ::before/::after rule its own `box-sizing:inherit`, so the stylesheet needs no `*::before,*::after` rule (#223).

A rule for `*::before` (or `*::after`) matches every element, and the browser then works out a ::before and an ::after
style for each one to see whether it draws anything: two extra style passes per element on every restyle, about a
sixth of all style time here. Only pseudo-elements that some rule gives content are drawn, and each of those is matched
by its own rule, so putting `box-sizing:inherit` in those rules gives every drawn pseudo-element the same value as the
universal rule did. A rule that sets box-sizing itself keeps its own value; it must be !important, so that the value
added to another rule matching the same pseudo-element can't win over it (checked here)."""
import re
from cssprune import rules

_PE = re.compile(r'::?(?:before|after)\s*$')
_AT = re.compile(r'\s*@(?:media|supports|container|layer)\b')
_BS = re.compile(r'(?:^|[;{\s])box-sizing\s*:([^;}]*)')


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
        parts = _split_top(sel)
        pe = [p for p in parts if _PE.search(p.strip())]
        if not pe:
            out.append(piece)
            continue
        body = piece[k + 1:]
        m = _BS.search(body)
        if m:
            assert '!important' in m.group(1), 'a ::before/::after rule sets box-sizing without !important: ' + sel[-90:]
            out.append(piece)
        elif len(pe) == len(parts):
            out.append(piece[:k + 1] + 'box-sizing:inherit;' + body)
        else:
            out.append(','.join(pe) + '{box-sizing:inherit}' + piece)
        transform.count += 1
    return ''.join(out)


transform.count = 0
