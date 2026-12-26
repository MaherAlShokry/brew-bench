"""Helper for coldopens.sh (#476): coldpages.py WWW writes our page with parts taken out beside index.html, for finding what
a first opening spends its time on."""
import sys

www = sys.argv[1]; page = open(www + '/index.html', encoding='utf8').read()
# Each page tells the log its own times: its first frame on the screen, each step joining, the scene lifting, and the waits for a frame.
SAY = """<script>(function(){var T=Date.now(),say=function(s){console.log("BB "+(Date.now()-T)+" "+s)},l=performance.now(),h=document.documentElement;
requestAnimationFrame(function f(){var n=performance.now();if(n-l>300)say("waited "+Math.round(n-l)+" for a frame");l=n;requestAnimationFrame(f)});
new PerformanceObserver(function(es){es.getEntries().forEach(function(e){say(e.name+" "+Math.round(e.startTime))})}).observe({type:"paint",buffered:true});
new MutationObserver(function(ms){ms.forEach(function(m){m.removedNodes.forEach(function(n){if(n.id==="splash")say("scene gone");else if(n.dataset&&n.dataset.ov!=null)say("step")});
if(m.type==="attributes"&&m.target.id==="splash")say("scene: "+m.target.className)})}).observe(h,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]})})()</script>"""
def out(name, html): open('%s/%s.html' % (www, name), 'w', encoding='utf8').write(html.replace('<script>', SAY + '<script>', 1))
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
# Trials: the steps counted from the first frame on the screen; the scene a hair see-through, so what it covers is drawn as it
# joins; both; and no scene at all.
def swap(html, a, b):
    assert html.count(a) == 1, a
    return html.replace(a, b)
paint = swap(page, 'addEventListener("DOMContentLoaded",function(){next(8)})', 'addEventListener("DOMContentLoaded",function(){new PerformanceObserver(function(l,o){o.disconnect();next(8)}).observe({type:"paint",buffered:true})})')
thin = '<style>' + R + ' #splash{background:rgba(246,238,224,.996)!important}</style><style'
out('after-paint', paint)
out('see-through', page.replace('<style', thin, 1))
out('both', paint.replace('<style', thin, 1))
out('no-scene', swap(page, 'if((app||tab)&&m!=="reduced"', 'if(0&&(app||tab)&&m!=="reduced"'))
