"""Helper for coldopens.sh (#476): coldpages.py WWW writes our page with parts taken out beside index.html, for finding what
a first opening spends its time on."""
import sys

www = sys.argv[1]; page = open(www + '/index.html', encoding='utf8').read()
def out(name, html): open('%s/%s.html' % (www, name), 'w', encoding='utf8').write(html)
# In before anything is drawn (at the end of the page it came after the first frame, and told us nothing), and heavy
# enough to win over the app's own !important rules.
R = ':root' * 110
def style(*rules): return page.replace('<style', '<style>' + ''.join(R + ' ' + r for r in rules) + '</style><style', 1)
def every(what): return ','.join((R + ' ' if i else '') + 'body :is(*,#zz)' + p for i, p in enumerate(('', '::before', '::after'))) + '{' + what + '}'
shadow, drawing = every('box-shadow:none!important'), 'svg:is(svg,#zz){visibility:hidden!important}'
out('blank', '<meta name="viewport" content="width=device-width"><h1>Hello</h1>')
out('ours', page)
out('unseen', style(every('visibility:hidden!important')))
out('no-shadows-or-drawings', style(shadow, drawing))
# The app's first screen joining all at once, as it did before #476: what the steps in the page's head are worth.
STEPS = '||[])[1]<110)(function(){var R='
assert page.count(STEPS) == 1, 'the steps for old web views moved: update coldpages.py'
out('all-at-once', page.replace(STEPS, STEPS.replace('<110', '<0')))
