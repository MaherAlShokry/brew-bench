// Records which style declarations ever win on an element while the tests run, for tools/cssdecldead.py (which writes
// tools/cssdecldead.txt: declarations that matched an element but never won there, so the build can drop them).
// Usage: NOPRUNE=1 python3 tools/build.py && DECLCOV=/some/dir NODE_OPTIONS="--require $PWD/tools/cssdeclcov.cjs" bash tests/run.sh
// Each test process writes one JSON file into $DECLCOV: {seen:[ids], won:[ids]}, an id being "rule#:longhand" with rule#
// the style rule's place in the page's stylesheets (in order, @media/@supports rules counted inside).
// Only plain cases are judged: a rule with a pseudo-element, a state the tests can't easily reach (hover, focus...)
// or :has() is never a loser here (its declarations are kept whatever) and never counts as a winner over others.
const dir = process.env.DECLCOV;
if (dir) {
  const fs = require('fs'), path = require('path'), seen = new Set(), won = new Set(); let sels = null;
  const save = () => { try { fs.writeFileSync(path.join(dir, path.basename(process.argv[1] || 'x', '.cjs') + '-' + process.pid + '.json'), JSON.stringify({ seen: [...seen], won: [...won], sels })) } catch (e) {} };
  process.on('exit', save);
  // Runs in the page: returns [seen ids, won ids] for every element now in the document.
  const sample = () => {
    const W = window;
    if (!W.__dcIdx) {
      const DYN = /:(hover|focus|focus-visible|focus-within|active|checked|indeterminate|placeholder-shown|autofill|target|visited|link|any-link|user-invalid|invalid|valid|open|popover-open|modal|fullscreen|default|disabled|enabled|read-only|read-write|required|optional|blank|empty|has|playing|paused|state|host|scope|defined)\b|::|:(before|after|first-line|first-letter|marker|selection|backdrop|placeholder)\b|:-webkit|:-moz/i;
      const split = s => { let d = 0, out = [], cur = ''; for (const ch of s) { if ('(['.includes(ch)) d++; if (')]'.includes(ch)) d--; if (ch === ',' && !d) { out.push(cur.trim()); cur = '' } else cur += ch } out.push(cur.trim()); return out };
      const spec = sel => { // [a,b,c]; :is/:not/:has take their most specific argument, :where none
        let a = 0, b = 0, c = 0, i = 0;
        const s = sel.replace(/"[^"]*"|'[^']*'/g, '""');
        while (i < s.length) {
          const ch = s[i];
          if (ch === '#') { a++; i++; while (i < s.length && /[\w\-\\]/.test(s[i])) i++; continue }
          if (ch === '.') { b++; i++; while (i < s.length && /[\w\-\\]/.test(s[i])) i++; continue }
          if (ch === '[') { b++; let d = 0; while (i < s.length) { if (s[i] === '[') d++; if (s[i] === ']') { d--; if (!d) { i++; break } } i++ } continue }
          if (ch === ':') {
            const m = /^::?([\w-]+)(\()?/.exec(s.slice(i)); if (!m) { i++; continue }
            const name = m[1].toLowerCase(); i += m[0].length;
            if (m[2]) { let d = 1, st = i; while (i < s.length && d) { if (s[i] === '(') d++; if (s[i] === ')') d--; i++ } const inner = s.slice(st, i - 1);
              if (name === 'where') {} else if (['is', 'not', 'has', 'matches'].includes(name)) { let best = [0, 0, 0]; for (const x of split(inner)) { const t = spec(x); if (t[0] > best[0] || t[0] === best[0] && (t[1] > best[1] || t[1] === best[1] && t[2] > best[2])) best = t } a += best[0]; b += best[1]; c += best[2] }
              else if (name === 'nth-child' || name === 'nth-last-child') { b++; const k = /\bof\b(.*)$/.exec(inner); if (k) { const t = spec(k[1]); a += t[0]; b += t[1]; c += t[2] } } else b++ }
            else if (m[0].startsWith('::')) c++; else b++;
            continue }
          if (/[a-zA-Z]/.test(ch)) { c++; while (i < s.length && /[\w-]/.test(s[i])) i++; continue }
          i++
        }
        return [a, b, c]
      };
      const rules = []; let n = 0;
      const walk = (list, conds) => { for (const r of list) {
        if (r.type === 1) { const id = n++; const sels = split(r.selectorText); const unsafe = sels.some(x => DYN.test(x));
          const props = []; for (let i = 0; i < r.style.length; i++) { const pr = r.style[i]; props.push([pr, r.style.getPropertyPriority(pr) ? 1 : 0, id + ':' + pr]) }
          rules.push({ id, sels: sels.map(x => ({ x, sp: spec(x) })), props, conds, unsafe }); continue }
        if (r.cssRules) walk(r.cssRules, r.conditionText != null || r.media ? conds.concat([{ kind: r.constructor.name, text: r.conditionText || (r.media && r.media.mediaText) }]) : conds) } };
      for (const sh of document.styleSheets) { try { walk(sh.cssRules, []) } catch (e) {} }
      // Index by the subject's id, class or tag (else universal) so each element tries only rules that could match.
      const key = x => { const last = x.replace(/\([^()]*(\([^()]*\))*[^()]*\)/g, '()').split(/[\s>+~]+/).pop() || '';
        let m = /#([\w-]+)/.exec(last); if (m) return '#' + m[1]; m = /\.([\w-]+)/.exec(last); if (m) return '.' + m[1];
        m = /^([a-zA-Z][\w-]*)/.exec(last); if (m) return m[1].toLowerCase(); return '*' };
      const idx = new Map(); const put = (k, v) => { let a = idx.get(k); if (!a) idx.set(k, a = []); a.push(v) };
      for (const r of rules) for (let k = 0; k < r.sels.length; k++) put(key(r.sels[k].x), [r, k]);
      W.__dcIdx = idx; W.__dcS = new Set(); W.__dcW = new Set(); W.__dcSel = rules.map(r => r.sels.map(x => x.x).join(','));
    }
    const idx = W.__dcIdx, S = W.__dcS, Wn = W.__dcW, seenL = [], wonL = [];
    const condOk = conds => conds.every(c => c.kind === 'CSSSupportsRule' ? CSS.supports(c.text) : c.kind === 'CSSMediaRule' ? matchMedia(c.text).matches : c.kind === 'CSSContainerRule' ? false : true);
    const cache = new Map();
    // Only what is drawn now (a hidden page is judged when a test shows it): ~10x fewer elements a sample.
    const selsOut = W.__dcSelSent ? null : (W.__dcSelSent = true, W.__dcSel);
    if (W.__dcClean) return [[], [], selsOut]; W.__dcClean = true;
    if (!W.__dcMO) { W.__dcMO = new MutationObserver(() => { W.__dcClean = false }); W.__dcMO.observe(document, { subtree: true, childList: true, attributes: true }) }
    for (const el of document.querySelectorAll('*')) {
      if (el.checkVisibility && !el.checkVisibility()) continue;
      const cand = new Set(); const add = k => { const a = idx.get(k); if (a) for (const v of a) cand.add(v) };
      if (el.id) add('#' + el.id); for (const c of el.classList) add('.' + c); add(el.localName); add('*');
      const hits = new Map(); // rule -> best specificity among its matching selectors
      for (const [r, k] of cand) {
        let ok = cache.get(r.conds); if (ok === undefined) { ok = condOk(r.conds); cache.set(r.conds, ok) } if (!ok) continue;
        let m = false; try { m = el.matches(r.sels[k].x) } catch (e) {} if (!m) continue;
        const sp = r.sels[k].sp, h = hits.get(r); if (!h || sp[0] > h[0] || sp[0] === h[0] && (sp[1] > h[1] || sp[1] === h[1] && sp[2] > h[2])) hits.set(r, sp) }
      if (!hits.size) continue;
      const best = new Map(); // longhand -> [important, spec, order, rule]
      for (const [r, sp] of hits) { for (const [p, imp, did] of r.props) {
        if (!r.unsafe && !S.has(did)) { S.add(did); seenL.push(did) }
        const cur = best.get(p), cand2 = [imp, sp, r.id, r];
        const beats = !cur || imp > cur[0] || imp === cur[0] && (sp[0] > cur[1][0] || sp[0] === cur[1][0] && (sp[1] > cur[1][1] || sp[1] === cur[1][1] && (sp[2] > cur[1][2] || sp[2] === cur[1][2] && r.id > cur[2])));
        // A rule for a state the tests can't reach never wins here: what it overrides may be what shows otherwise.
        if (beats && !r.unsafe) best.set(p, cand2) } }
      for (const [p, w] of best) { const did = w[3].id + ':' + p; if (!Wn.has(did)) { Wn.add(did); wonL.push(did) } }
    }
    return [seenL, wonL, selsOut];
  };
  const watch = async page => {
    const take = async () => { try { const [s, w, sl] = await page.evaluate(sample); if (sl && !sels) sels = sl; for (const x of s) seen.add(x); for (const x of w) won.add(x); save() } catch (e) {} };
    const iv = setInterval(take, 1500); iv.unref();
    const close = page.close.bind(page);
    page.close = async (...a) => { clearInterval(iv); await take(); return close(...a) };
    page.on('close', () => clearInterval(iv));
  };
  try {
    const pw = require(require.resolve('playwright', { paths: [process.cwd(), __dirname] }));
    for (const bt of [pw.chromium]) {
      const launch = bt.launch.bind(bt);
      bt.launch = async (...a) => { const b = await launch(...a); const nc = b.newContext.bind(b);
        b.newContext = async (...x) => { const c = await nc(...x); const np = c.newPage.bind(c); c.newPage = async (...y) => { const p = await np(...y); watch(p); return p }; c.on('page', p => { if (!p.__dc) { p.__dc = 1 } }); return c };
        const bp = b.newPage.bind(b); b.newPage = async (...y) => { const p = await bp(...y); watch(p); return p }; return b };
    }
  } catch (e) {}
}
