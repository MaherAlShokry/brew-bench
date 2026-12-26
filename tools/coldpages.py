"""Helper for coldopens.sh (#476). coldpages.py WWW writes our page in parts beside index.html, for bisecting what blocks a
first opening; coldpages.py --trace FILE PID prints the longest things each thread of the app did in an atrace."""
import re, sys

if sys.argv[1] == '--trace':
    open_, spans = {}, []
    names = {}
    for line in open(sys.argv[2], errors='replace'):
        m = re.match(r'\s*(.+)-(\d+)\s+\(\s*(\d+|-+)\)\s+\[\d+\]\s+\S+\s+([\d.]+): tracing_mark_write: ([BE])(?:\|(\d+)(?:\|(.*))?)?', line)
        if not m: continue
        name, tid, _, t, kind, pid, what = m.groups(); t = float(t); names[tid] = name
        if kind == 'B': open_.setdefault(tid, []).append((what or '', t, pid))
        elif open_.get(tid):
            what, t0, pid = open_[tid].pop(); spans.append((t - t0, t0, tid, pid, what))
    t0 = min((s[1] for s in spans if s[3] == sys.argv[3]), default=0)
    print('trace: %d spans' % len(spans))
    for d, s, tid, pid, what in sorted(spans, reverse=True)[:45]:
        if d > .15: print('trace: %6.0f ms at %6.0f  %-16s %s %s' % (d * 1000, (s - t0) * 1000, names[tid], 'app' if pid == sys.argv[3] else pid, what[:90]))
    sys.exit()

www = sys.argv[1]; page = open(www + '/index.html', encoding='utf8').read()
def out(name, html): open('%s/%s.html' % (www, name), 'w', encoding='utf8').write(html)
def style(css): return page + '<style>' + css + '</style>'
styles = ''.join(re.findall(r'<style[^>]*>.*?</style>', page, re.S)); view = '<meta name="viewport" content="width=device-width">'
out('blank', view + '<h1>Hello</h1>')
out('ours', page)
out('no-scripts', re.sub(r'<script[^>]*>.*?</script>', '', page, flags=re.S))
out('styles-only', view + styles + '<h1>Hello</h1>')
out('no-layout', style('body>*{display:none!important}'))
out('no-card', page + '<script>bcDraw=function(){throw new Error("no card")}</script>')
out('no-motion', style('*,*::before,*::after{animation:none!important;transition:none!important;will-change:auto!important}'))
