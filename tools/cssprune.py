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

def transform(css, dead):
    kept = [p for s, p in rules(css) if s is None or s not in dead]
    return ''.join(kept)

if __name__ == '__main__':
    css = 'a{color:red}@media (x){a{color:blue}}b,c{x:"}"}d{y:1}'
    assert transform(css, {'a', 'd'}) == '@media (x){a{color:blue}}b,c{x:"}"}', transform(css, {'a', 'd'})
    assert transform(css, set()) == css
    print('ok')
