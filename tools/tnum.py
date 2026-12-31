#!/usr/bin/env python3
"""Gives Albert Sans fixed-width digits (the 'tnum' feature behind font-variant-numeric: tabular-nums), which it
doesn't have: its "1" is half as wide as its "4", so a running clock would twitch. Each digit gets a copy centred in the
same width at every weight. Run by tools/vendor.mjs.   Usage: tnum.py FONT...   (needs fonttools and brotli)"""
import copy, sys
from fontTools.otlLib.builder import buildSingleSubstSubtable, buildLookup
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.varLib.hvar import add_HVAR
from fontTools.varLib.iup import iup_delta

W = 620  # per 1000: near the width of most of its digits


def add_tnum(f):
    glyf, hmtx, gvar, cmap = f['glyf'], f['hmtx'], f['gvar'], f.getBestCmap()
    order, subst = f.getGlyphOrder()[:], {}
    for d in '0123456789':
        g = cmap[ord(d)]
        t = subst[g] = g + '.tnum'
        adv, lsb = hmtx[g]
        at = round((W - adv) / 2)
        o = copy.deepcopy(glyf[g])
        o.coordinates.translate((at, 0))
        pts, ends = glyf[g].coordinates, glyf[g].endPtsOfContours
        tuples = []
        for v in gvar.variations.get(g, []):
            v = copy.deepcopy(v)
            n = len(pts)
            # Every point's own move (some are left out to save room), less half of how much the digit widens.
            # The last four are the glyph's edges: left, right, top, bottom.
            c = iup_delta(v.coordinates, list(pts) + [(0, 0)] * 4, ends)
            by = (c[n][0] + c[n + 1][0]) / 2
            v.coordinates = [(round(x - by), round(y)) for x, y in c[:n]] + [(0, 0)] * 4
            tuples.append(v)
        order.append(t)
        f.setGlyphOrder(order)
        glyf.glyphs[t] = o
        glyf.glyphOrder = order
        o.recalcBounds(glyf)
        hmtx.metrics[t] = (W, o.xMin)
        gvar.variations[t] = tuples
    f['maxp'].numGlyphs = len(order)
    gsub = f['GSUB'].table
    gsub.LookupList.Lookup.append(buildLookup([buildSingleSubstSubtable(subst)]))
    gsub.LookupList.LookupCount = len(gsub.LookupList.Lookup)
    rec = ot.FeatureRecord()
    rec.FeatureTag, rec.Feature = 'tnum', ot.Feature()
    rec.Feature.FeatureParams = None
    rec.Feature.LookupListIndex, rec.Feature.LookupCount = [gsub.LookupList.LookupCount - 1], 1
    fl = gsub.FeatureList
    old = fl.FeatureRecord[:]
    fl.FeatureRecord = sorted(old + [rec], key=lambda r: r.FeatureTag)
    fl.FeatureCount = len(fl.FeatureRecord)
    at = {i: next(k for k, r in enumerate(fl.FeatureRecord) if r is o) for i, o in enumerate(old)}
    new = next(k for k, r in enumerate(fl.FeatureRecord) if r is rec)
    for s in gsub.ScriptList.ScriptRecord:
        for ls in [s.Script.DefaultLangSys] + [l.LangSys for l in s.Script.LangSysRecord]:
            if ls:
                ls.FeatureIndex = sorted([at[i] for i in ls.FeatureIndex] + [new])
                ls.FeatureCount = len(ls.FeatureIndex)
    del f['HVAR']
    add_HVAR(f)


if __name__ == '__main__':
    from fontTools.varLib.instancer import instantiateVariableFont
    for p in sys.argv[1:]:
        f = TTFont(p)
        add_tnum(f)
        f.save(p)
        for w in (100, 400, 650, 900):  # every weight must give the same width, or the clock twitches again
            i = instantiateVariableFont(TTFont(p), {'wght': w})
            subst = i['GSUB'].table.LookupList.Lookup[-1].SubTable[0].mapping
            got = {i['hmtx'][g][0] for g in subst.values()}
            assert got == {W}, (w, got)
        print('tnum added to', p)
