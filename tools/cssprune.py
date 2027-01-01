"""Leaves out style rules no screen uses (see tools/cssusage.py, which finds them across the tests and a crawl of every
screen in every look). Only plain top-level rules whose selector text is on the list exactly are dropped: @media,
@supports, @keyframes and the rest are kept whole, and a rule added or changed later isn't on the list, so it stays."""
def rules(css):
    """Splits a stylesheet into its top-level pieces, as (selector or None, full text)."""
    out, i, n = [], 0, len(css)
    while i < n:
        j, depth, q = i, 0, None
        while j < n:
            ch = css[j]
            if q:
                if ch == '\\': j += 1
                elif ch == q: q = None
            elif ch in '"\'': q = ch
            elif ch == '{': depth += 1
            elif ch == '}':
                depth -= 1
                if depth == 0: j += 1; break
            j += 1
        piece = css[i:j]
        k = piece.find('{')
        head = piece[:k].strip() if k >= 0 else None
        out.append((None if head is None or head.startswith('@') else head, piece))
        i = j
    return out

def _split(sel):
    out, d, cur = [], 0, ''
    for ch in sel:
        if ch in '([': d += 1
        elif ch in ')]': d -= 1
        if ch == ',' and d == 0: out.append(cur); cur = ''
        else: cur += ch
    return out + [cur]


def provably_unused(dead, src):
    """The listed selectors that can't match anything: every selector of the rule names a class or id that the app's
    code and markup (src, without the styles) never write, whole or as the start of a joined name ('k-'+kind).
    The list alone isn't enough: it came from the tests, which never reach every state (dark mode, an opened card, a
    pressed button...), and rules still in use were cut (#325-#328)."""
    import re
    def used(tok):
        if tok in src: return True
        for i in range(len(tok) - 1, 0, -1):
            if tok[i] in '-_' and re.search(re.escape(tok[:i + 1]) + r"['\"`]", src): return True
        return False
    def gone(one):
        s = re.sub(r':not\((?:[^()]|\([^()]*\))*\)', '', one)  # what :not() names needn't exist
        return any(not used(t) for t in re.findall(r'[.#]((?:[\w-]|\\.)+)', s))
    return {d for d in dead if all(gone(x) for x in _split(d))}


def transform(css, dead):
    kept = [p for s, p in rules(css) if s is None or s not in dead]
    return ''.join(kept)

if __name__ == '__main__':
    css = 'a{color:red}@media (x){a{color:blue}}b,c{x:"}"}d{y:1}'
    assert transform(css, {'a', 'd'}) == '@media (x){a{color:blue}}b,c{x:"}"}', transform(css, {'a', 'd'})
    assert transform(css, set()) == css
    assert provably_unused({'.a i,.b', '.zz', '.k-x', '.q:not(.nope)'}, "x='a b' y='k-'+z q") == {'.zz'}
    print('ok')
