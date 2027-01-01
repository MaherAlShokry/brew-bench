// Records which style rules ever match while the tests run, for tools/cssusage.py (which writes tools/cssdead.txt).
// Usage: NOPRUNE=1 python3 tools/build.py && CSSCOV=/some/dir NODE_OPTIONS="--require $PWD/tools/csscov.cjs" bash tests/run.sh
// Each test process writes one JSON list of the selectors it saw used into $CSSCOV.
const dir = process.env.CSSCOV;
if (dir) {
  const fs = require('fs'), path = require('path'), used = new Set();
  const save = () => { try { fs.writeFileSync(path.join(dir, path.basename(process.argv[1] || 'x', '.cjs') + '-' + process.pid + '.json'), JSON.stringify([...used])) } catch (e) {} };
  process.on('exit', save);
  const watch = async page => {
    try {
      const c = await page.context().newCDPSession(page), text = new Map();
      c.on('CSS.styleSheetAdded', e => { if (e.header.isInline) text.set(e.header.styleSheetId, null) });
      await c.send('DOM.enable'); await c.send('CSS.enable'); await c.send('CSS.startRuleUsageTracking');
      const take = async () => {
        const { coverage } = await c.send('CSS.takeCoverageDelta');
        for (const r of coverage) {
          if (!r.used || !text.has(r.styleSheetId)) continue;
          let t = text.get(r.styleSheetId);
          if (t == null) { t = (await c.send('CSS.getStyleSheetText', { styleSheetId: r.styleSheetId })).text; text.set(r.styleSheetId, t) }
          const k = t.indexOf('{', r.startOffset);
          if (k > 0) used.add(t.slice(r.startOffset, k).trim());
        }
        save();
      };
      const iv = setInterval(() => take().catch(() => {}), 700); iv.unref();
      const close = page.close.bind(page);
      page.close = async (...a) => { clearInterval(iv); await take().catch(() => {}); return close(...a) };
      page.on('close', () => clearInterval(iv));
      page.on('framenavigated', f => { if (f === page.mainFrame()) take().catch(() => {}) });
    } catch (e) {}
  };
  const pw = require('playwright');
  const launch = pw.chromium.launch.bind(pw.chromium);
  pw.chromium.launch = async (...a) => {
    const b = await launch(...a);
    const wrapCtx = ctx => { const np = ctx.newPage.bind(ctx); ctx.newPage = async (...x) => { const p = await np(...x); await watch(p); return p }; return ctx };
    const nc = b.newContext.bind(b); b.newContext = async (...x) => wrapCtx(await nc(...x));
    const np = b.newPage.bind(b); b.newPage = async (...x) => { const p = await np(...x); await watch(p); return p };
    const bc = b.close.bind(b); b.close = async (...x) => { for (const ctx of b.contexts()) for (const p of ctx.pages()) if (!p.isClosed()) await p.close().catch(() => {}); return bc(...x) };
    return b;
  };
}
