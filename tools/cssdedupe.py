"""Drops style declarations that can never win, so the browser has fewer rules to check on every restyle (#223).

The stylesheet grew in layers: each redesign added rules with the same selector and more `:root` in front (more
specificity), overriding the older rule property by property. The older declaration is then dead for every element:
whatever it matches, the later rule matches too and beats it. Removed here:
  - a declaration, when a later rule in the same or a looser @media/@supports, with the same selector (ignoring the
    leading :root/html runs), equal or higher specificity and equal or higher importance, sets the same property
    (or a shorthand that covers it);
  - a selector of a list, when all of that rule's properties are covered for it that way;
  - a rule left with no declarations or no selectors.
Nothing that can still apply to any element is touched, so which value wins is unchanged everywhere.
"""
import re

_IDENT = r'(?:[\w-]|\\.)+'
_LEGACY_PE = ('before', 'after', 'first-line', 'first-letter')
# shorthand -> longhands it resets (only the common ones the stylesheet uses)
_SH = {
    'background': ['background-color', 'background-image', 'background-position', 'background-size', 'background-repeat',
                   'background-attachment', 'background-origin', 'background-clip', 'background-position-x', 'background-position-y'],
    'margin': ['margin-top', 'margin-right', 'margin-bottom', 'margin-left'],
    'padding': ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'],
    'inset': ['top', 'right', 'bottom', 'left'],
    'border-radius': ['border-top-left-radius', 'border-top-right-radius', 'border-bottom-right-radius', 'border-bottom-left-radius'],
    'gap': ['row-gap', 'column-gap'],
    'overflow': ['overflow-x', 'overflow-y'],
    'flex': ['flex-grow', 'flex-shrink', 'flex-basis'],
    'transition': ['transition-property', 'transition-duration', 'transition-timing-function', 'transition-delay', 'transition-behavior'],
    'animation': ['animation-name', 'animation-duration', 'animation-timing-function', 'animation-delay', 'animation-iteration-count',
                  'animation-direction', 'animation-fill-mode', 'animation-play-state', 'animation-timeline', 'animation-range',
                  'animation-composition'],
    'outline': ['outline-color', 'outline-style', 'outline-width'],
    'text-decoration': ['text-decoration-line', 'text-decoration-color', 'text-decoration-style', 'text-decoration-thickness'],
    'place-items': ['align-items', 'justify-items'],
    'place-content': ['align-content', 'justify-content'],
    'place-self': ['align-self', 'justify-self'],
}


def _split_top(s, sep=','):
    out, d, cur, q = [], 0, '', None
    for ch in s:
        if q:
            cur += ch
            if ch == q: q = None
            continue
        if ch in '"\'': q = ch
        elif ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == sep and d == 0:
            out.append(cur); cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


def _close(s, i):
    d = 0
    for j in range(i, len(s)):
        if s[j] == '(': d += 1
        elif s[j] == ')':
            d -= 1
            if d == 0: return j
    return -1


def _spec(sel):
    """(ids, classes, types) of a complex selector, or None where it isn't plain enough to be sure."""
    a = b = c = 0
    i, n = 0, len(sel)
    while i < n:
        ch = sel[i]
        if ch in ' >+~*\n\t': i += 1; continue
        if ch in '&|': return None
        m = re.match(r'(::?)(' + _IDENT + r')(\()?', sel[i:])
        if m:
            colons, name, paren = m.group(1), m.group(2).lower(), m.group(3)
            if not paren:
                if colons == '::' or name in _LEGACY_PE: c += 1
                else: b += 1
                i += m.end(); continue
            j = _close(sel, i + m.end() - 1)
            if j < 0: return None
            arg = sel[i + m.end():j]
            if colons == '::': c += 1
            elif name in ('is', 'not', 'has', 'matches'):
                ss = [_spec(x.strip().lstrip('>+~ ')) for x in _split_top(arg)]
                if None in ss: return None
                x = max(ss); a += x[0]; b += x[1]; c += x[2]
            elif name == 'where': pass
            elif name.startswith('nth-') and ' of ' in arg: return None
            else: b += 1
            i = j + 1; continue
        m = re.match(r'#' + _IDENT, sel[i:])
        if m: a += 1; i += m.end(); continue
        m = re.match(r'\.' + _IDENT, sel[i:])
        if m: b += 1; i += m.end(); continue
        if ch == '[':
            j = sel.find(']', i)
            if j < 0: return None
            b += 1; i = j + 1; continue
        m = re.match(_IDENT, sel[i:])
        if m: c += 1; i += m.end(); continue
        return None
    return (a, b, c)


_ROOTRUN = re.compile(r'^(?:(?::root|html|body|\.Z|:is\(#bb-a11y, ?(?:html|body)\))+\s+)+')
# Classes the app ever puts on <html> or <body> (build.py fills this from the source). A selector whose first part
# names some other class, an id, or another element can't match <html> or <body> themselves, so an 'inside the page'
# prefix in front of it changes nothing about which elements it matches.
ROOT_CLASSES = set()
_TAGS_NOT_ROOT = re.compile(r'^(?!html\b|body\b)[a-z][a-z0-9]*')


def _not_root(rest):
    first = re.split(r'\s*[\s>+~]\s*', rest, 1)[0]
    plain = re.sub(r':(?:not|is|where|has)\((?:[^()]|\([^()]*\))*\)', '', first)
    if re.search(r'#(?!bb-a11y\b)[\w-]', plain) or _TAGS_NOT_ROOT.match(plain): return True
    cl = re.findall(r'\.([\w-]+)', plain)
    return bool(cl) and any(c not in ROOT_CLASSES for c in cl)


def _key(sel):
    """The selector with its leading root-only compounds dropped, plus whether it had them. Two selectors with the
    same key match the same elements when both had the prefix, or neither did, or the rest starts with an id (an id
    is never on the root element), since the root prefix only says 'inside the page'."""
    s = re.sub(r'\s+', ' ', sel.strip())
    m = _ROOTRUN.match(s)
    rest = s[m.end():] if m else s
    return rest, bool(m)


def _same_elements(ka, kb):
    (ra, pa), (rb, pb) = ka, kb
    if ra != rb: return False
    if pa == pb: return True
    return _not_root(ra)


def _decls(body):
    out = []
    for d in _split_top(body, ';'):
        if ':' not in d or not d.strip(): continue
        p, v = d.split(':', 1)
        p = p.strip().lower()
        if not re.match(r'^-?-?[\w-]+$', p): return None
        imp = bool(re.search(r'!\s*important\s*$', v, re.I))
        out.append([p if p.startswith('--') else p, d, imp])
    return out


def _covers(prop, bprops):
    """bprops: dict prop -> importance (True if any !important) of the later rule."""
    return prop in bprops or any(prop in _SH.get(s, ()) for s in bprops)


def transform(css):
    # Parse into a flat list of style rules (with their at-rule context) and opaque text chunks.
    items = []  # ('raw', text) | ('rule', ctx, prelude, body)
    stack = []
    pos, n = 0, len(css)
    while pos < n:
        j = css.find('{', pos); k = css.find('}', pos)
        if j == -1 or (k != -1 and k < j):
            if k == -1:
                items.append(('raw', css[pos:])); break
            items.append(('raw', css[pos:k + 1]))
            if stack: stack.pop()
            pos = k + 1; continue
        prelude = css[pos:j]
        p = prelude.strip()
        if p.startswith('@'):
            if re.match(r'@(media|supports)\b', p):
                stack.append(re.sub(r'\s+', ' ', p))
                items.append(('raw', css[pos:j + 1])); pos = j + 1; continue
            # keyframes, font-face, container, etc: copied whole
            d, q = 0, j
            while q < n:
                if css[q] == '{': d += 1
                elif css[q] == '}':
                    d -= 1
                    if d == 0: break
                q += 1
            items.append(('raw', css[pos:q + 1])); pos = q + 1; continue
        e = css.find('}', j)
        if e == -1 or '{' in css[j + 1:e]:
            items.append(('raw', css[pos:])); break
        items.append(['rule', tuple(stack), prelude, css[j + 1:e]])
        pos = e + 1

    rules = []
    for it in items:
        if it[0] != 'rule': continue
        sels = [s for s in _split_top(it[2])]
        ds = _decls(it[3])
        info = None
        if ds is not None and all(s.strip() for s in sels):
            ss = [(s, _key(s), _spec(s)) for s in sels]
            if all(x[2] is not None for x in ss):
                info = {'sels': ss, 'decls': ds, 'ctx': it[1]}
        it.append(info)
        rules.append(it)

    # Index later rules by key; walk backwards so each rule sees only rules after it.
    later = {}  # key-rest -> list of (ctx, key, spec, props dict)
    dropped_decl = dropped_sel = dropped_rule = 0
    for it in reversed(rules):
        info = it[4]
        if not info: continue
        ctx = info['ctx']
        alive = []
        for s, k, sp in info['sels']:
            cov = set()
            for (bctx, bk, bsp, bprops) in later.get(k[0], ()):
                if bctx != ctx[:len(bctx)] or not _same_elements(k, bk) or bsp < sp: continue
                for p, _, imp in info['decls']:
                    if p in cov: continue
                    if _covers(p, bprops) and (bprops.get(p, any(bprops.get(sh) for sh in _SH if p in _SH[sh])) or not imp):
                        cov.add(p)
            alive.append((s, k, sp, cov))
        props = [p for p, _, _ in info['decls']]
        keep_sels = [a for a in alive if not set(props) <= a[3]]
        dead_props = set(props)
        for a in keep_sels: dead_props &= a[3]
        if not keep_sels:
            dropped_rule += 1; it[0] = 'gone'
        else:
            dropped_sel += len(alive) - len(keep_sels)
            kept = [d for d in info['decls'] if d[0] not in dead_props]
            dropped_decl += len(info['decls']) - len(kept)
            if len(keep_sels) != len(alive) or len(kept) != len(info['decls']):
                lead = it[2][:len(it[2]) - len(it[2].lstrip())]
                it[2] = lead + ','.join(a[0].strip() for a in keep_sels)
                it[3] = ';'.join(d[1] for d in kept)
            info['decls'] = kept
            info['sels'] = [(a[0], a[1], a[2]) for a in keep_sels]
        # this rule now shadows earlier ones (its surviving selectors and declarations only)
        if it[0] == 'rule':
            bprops = {}
            for p, _, imp in info['decls']: bprops[p] = bprops.get(p, False) or imp
            for s, k, sp in info['sels']:
                later.setdefault(k[0], []).append((ctx, k, sp, bprops))

    out = []
    for it in items:
        if it[0] == 'raw': out.append(it[1])
        elif it[0] == 'rule': out.append(it[2] + '{' + it[3] + '}')
    transform.stats = (dropped_rule, dropped_sel, dropped_decl)
    return ''.join(out)
