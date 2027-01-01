package io.github.maheralshokry.brewbench;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.graphics.Typeface;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Quick brew, Word of the day and Coffee passport, drawn whole in the shelf card's look (see ShelfArt), every line placed
 * from the widget's own size so nothing is cut or out of line. Only Quick brew's running clock is a live view (it
 * ticks by itself): its place is worked out here and handed back, and its buttons get tap areas over them.
 * All measures in dp.
 */
final class WidgetArt {
    private WidgetArt() { }

    static final float PAD = ShelfArt.PAD, BTN = 40;

    static float top(boolean head) { return head ? ShelfArt.HEAD : 14; }

    /**
     * A round-ended button as in the app: the main one (main) in the deep colour or cream with its icon on an accent disc
     * at its start, the other a frosted pill. Its label sits beside the icon (1 play, 2 pause, 3 next), the pair centred.
     */
    static void button(Canvas c, ShelfArt.Theme th, RectF r, boolean main, String label, int icon) {
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        f.setColor(main ? th.btn() : th.chip());
        c.drawRoundRect(r, r.height() / 2, r.height() / 2, f);
        if (!main) {
            Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
            e.setStyle(Paint.Style.STROKE);
            e.setStrokeWidth(1);
            e.setColor(th.edge());
            c.drawRoundRect(r, r.height() / 2, r.height() / 2, e);
        }
        int ink = main ? th.btnInk() : th.ink;
        Paint t = ShelfArt.text(ink, 14.5f, 800);
        float dz = icon > 0 ? r.height() - 10 : 0, gap = icon > 0 ? 9 : 0, tw = t.measureText(label);
        float x = r.centerX() - (tw + dz + gap) / 2;
        Paint.FontMetrics fm = t.getFontMetrics();
        float by = r.centerY() - (fm.ascent + fm.descent) / 2;
        if (icon > 0) {
            Paint d = new Paint(Paint.ANTI_ALIAS_FLAG);
            d.setColor(main ? th.acc : th.discBg());
            c.drawCircle(x + dz / 2, r.centerY(), dz / 2, d);
            float s = dz * .38f;
            icon(c, icon, x + dz / 2 - s * (icon == 2 ? .5f : .38f), r.centerY(), s, main ? th.deep() : th.discInk());
        }
        c.drawText(label, x + dz + gap, by, t);
    }

    static void icon(Canvas c, int kind, float x, float cy, float s, int col) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(col);
        Path path = new Path();
        if (kind == 1 || kind == 3) {
            path.moveTo(x, cy - s / 2);
            path.lineTo(x + s * (kind == 3 ? .7f : .9f), cy);
            path.lineTo(x, cy + s / 2);
            path.close();
            c.drawPath(path, p);
            if (kind == 3) c.drawRoundRect(new RectF(x + s * .78f, cy - s / 2, x + s, cy + s / 2), 1.2f, 1.2f, p);
        } else {
            c.drawRoundRect(new RectF(x, cy - s / 2, x + s * .36f, cy + s / 2), 1.2f, 1.2f, p);
            c.drawRoundRect(new RectF(x + s * .64f, cy - s / 2, x + s, cy + s / 2), 1.2f, 1.2f, p);
        }
    }

    static float lineH(Paint p) { Paint.FontMetrics fm = p.getFontMetrics(); return fm.descent - fm.ascent; }

    /** Draws a line with its top at y (not its baseline). */
    static void at(Canvas c, String s, float x, float y, Paint p) { c.drawText(s, x, y - p.getFontMetrics().ascent, p); }

    // ---------- Quick brew ----------

    /** What Quick brew shows. */
    static final class Quick {
        boolean brewing, run, done, hasNext, startable = true, empty;
        String label = "Quick brew", right = "", name = "", line = "", step = "", next = "", beanTitle = "", beanPhoto = "";
        String[] vals = {"", "", ""};
        float frac = 0;
        int stepAt = 0, steps = 0;
        String time = "";
    }

    /** Where things landed, for the live views and tap areas laid over the picture. */
    static final class Places {
        boolean button, twoButtons, clock, side;
        float clockTop, clockSize, clockLeft;
    }

    static Bitmap quick(Context ctx, ShelfArt.Theme t, Quick q, float w, float h, Places out) {
        Canvas[] cc = new Canvas[1];
        Bitmap bm = ShelfArt.canvas(ctx, w, h, cc);
        Canvas c = cc[0];
        ShelfArt.background(c, t, w, h);
        // While brewing, a short widget gives the clock the heading's room: its label and the recipe go on one small line.
        boolean head = h >= (q.brewing ? 170 : 100);
        if (head) ShelfArt.head(c, t, w, q.label, q.right);
        float top = top(head);
        boolean btnRoom = h >= 120;
        RectF btn = new RectF(PAD, h - PAD - BTN, w - PAD, h - PAD);
        if (q.brewing) {
            // Buttons along the foot: pause or resume and next while it runs, Log this brew once it's done.
            float bottom = h - PAD;
            if (btnRoom) {
                // The dock: Pause or Resume as its cream button and Next as the round one at its end; Log this brew when done.
                if (q.done) { startDock(ctx, c, t, w, h, "Log this brew", "Rate it, note the taste", 4, 0, 0, q.time.isEmpty() ? null : q.time, "brewed"); out.button = true; }
                else { startDock(ctx, c, t, w, h, q.run ? "Pause" : "Resume", q.name, q.run ? 1 : 0, q.hasNext ? 1 : 0, 2); out.twoButtons = true; }
                bottom = h - PAD - ShelfArt.DOCK - 10;
            }
            if (!head) {
                // No heading: the recipe's name sits small at the top.
                Paint nm = ShelfArt.text(t.muted(), 11.5f, 700);
                at(c, ShelfArt.fit(nm, q.label + " · " + q.name, w - 2 * PAD), PAD, top, nm);
                top += 16;
            }
            float room = bottom - top;
            if (q.done) {
                // Done: the coffee on its ringed disc (its photo, or the latte), "Enjoy your coffee" and the recipe.
                float r = Math.max(14, Math.min(34, room / 2 - 2)), cy = top + room / 2;
                ShelfArt.Bag bb = new ShelfArt.Bag();
                bb.photo = q.beanPhoto;
                ShelfArt.disc(c, ctx, t, bb, PAD + r, cy, r);
                float tx = PAD + 2 * r + 14, tw = w - PAD - tx;
                Paint d = ShelfArt.text(t.ink, Math.min(20, r * .7f + 6), 800), m = ShelfArt.text(t.muted(), 12.5f, 600);
                String sub = q.name + (q.beanTitle.isEmpty() ? "" : " · " + q.beanTitle);
                boolean subOn = room >= lineH(d) + lineH(m) + 2;
                float block = lineH(d) + (subOn ? lineH(m) + 2 : 0), y = cy - block / 2;
                at(c, ShelfArt.fit(d, "Enjoy your coffee", tw), tx, y, d);
                if (subOn) at(c, ShelfArt.fit(m, sub, tw), tx, y + lineH(d) + 2, m);
                return bm;
            }
            // With room: a ring of how far the brew has gone with the step's number in it, the clock beside it (a live
            // view laid over the picture) and under the clock the step now and the next.
            if (room >= 64 && w >= 220) {
                float r = Math.min(room / 2 - 2, 36), rcx = PAD + r, rcy = top + room / 2;
                Paint rp = new Paint(Paint.ANTI_ALIAS_FLAG);
                rp.setStyle(Paint.Style.STROKE);
                rp.setStrokeCap(Paint.Cap.ROUND);
                rp.setStrokeWidth(Math.max(4, r * .16f));
                rp.setColor(ShelfArt.a(t.ink, .12f));
                RectF o = new RectF(rcx - r, rcy - r, rcx + r, rcy + r);
                c.drawArc(o, 0, 360, false, rp);
                rp.setColor(t.acc);
                if (q.frac > 0) c.drawArc(o, -90, Math.max(6, 360 * Math.min(1, q.frac)), false, rp);
                Paint sn = ShelfArt.text(t.ink, Math.min(18, r * .5f), 800), sl = ShelfArt.text(t.muted(), Math.min(10.5f, r * .3f), 600);
                sn.setTextAlign(Paint.Align.CENTER);
                sl.setTextAlign(Paint.Align.CENTER);
                if (q.steps > 0) {
                    String sv = q.stepAt + "/" + q.steps;
                    c.drawText(sv, rcx, rcy + (r > 24 ? -1 : 0) - (sn.getFontMetrics().ascent + sn.getFontMetrics().descent) / 2 - (r > 24 ? 6 : 0), sn);
                    if (r > 24) c.drawText("step", rcx, rcy + 13, sl);
                } else c.drawText(Math.round(100 * q.frac) + "%", rcx, rcy - (sn.getFontMetrics().ascent + sn.getFontMetrics().descent) / 2, sn);
                float tx = rcx + r + 16, tw = w - PAD - tx;
                float size = Math.max(24, Math.min(38, room * .42f));
                Paint clk = ShelfArt.text(t.ink, size, 700);
                float clkH = lineH(clk) * .86f;
                Paint st = ShelfArt.text(t.ink, 14, 800), nx = ShelfArt.text(t.muted(), 12, 600);
                String[] ls = ShelfArt.wrap(st, q.step, tw, room >= clkH + 4 + 2 * lineH(st) + lineH(nx) ? 2 : 1);
                boolean nextOn = !q.next.isEmpty() && room >= clkH + 4 + ls.length * lineH(st) + lineH(nx) + 2;
                float block = clkH + 4 + ls.length * lineH(st) + (nextOn ? lineH(nx) + 2 : 0), y = top + (room - block) / 2;
                out.clock = true;
                out.clockSize = size;
                out.clockLeft = tx;
                out.clockTop = y;
                y += clkH + 4;
                for (String l : ls) { at(c, l, tx, y, st); y += lineH(st); }
                if (nextOn) at(c, ShelfArt.fit(nx, q.next, tw), tx, y + 2, nx);
                return bm;
            }
            // Short: the clock and the step beside it.
            float size = Math.max(22, Math.min(40, room * .62f));
            Paint clk = ShelfArt.text(t.ink, size, 700);
            float clkH = lineH(clk) * .86f, clkW = clk.measureText("00:00");
            Paint st = ShelfArt.text(t.ink, 14, 800);
            out.clock = true;
            out.clockSize = size;
            out.clockLeft = PAD;
            out.clockTop = top + (room - clkH) / 2;
            float tx = PAD + clkW + 12, tw = w - PAD - tx;
            String[] ls = ShelfArt.wrap(st, q.step, tw, 2);
            float y = top + (room - ls.length * lineH(st)) / 2;
            for (String l : ls) { at(c, l, tx, y, st); y += lineH(st); }
            return bm;
        }
        // Your go-to recipe: its name (and the coffee you're drinking, with room), the numbers as tiles each with its icon
        // on a disc, and along the foot the dock as on the coffee's page: a cream Start brew with play on an accent disc.
        boolean dockOn = h >= 120;
        float bottom = dockOn ? h - PAD - ShelfArt.DOCK - 10 : h - PAD;
        if (dockOn) { startDock(ctx, c, t, w, h, q.empty ? "Recipes" : "Start brew", q.empty ? "Pick a recipe to brew" : q.beanTitle.isEmpty() ? "Runs on your phone" : "With " + q.beanTitle, q.empty ? 3 : 0, q.empty ? 0 : -1, 3); out.button = true; out.side = !q.empty; }
        Paint title = ShelfArt.text(t.ink, 20, 800);
        if (!dockOn) {
            // Small: the name and a round play button beside it.
            float r = Math.min(20, (h - 2 * PAD) / 2), cx = w - PAD - r, cy = h / 2 + (head ? (top - PAD) / 2 : 0);
            Paint pl = new Paint(Paint.ANTI_ALIAS_FLAG);
            pl.setColor(t.light ? t.cream() : ShelfArt.a(t.ink, .12f));
            c.drawCircle(cx, cy, r, pl);
            pl.setColor(t.acc);
            c.drawCircle(cx, cy, r - 3, pl);
            playIcon(c, cx, cy, r * .42f, t.deep());
            String[] ls = ShelfArt.whole(title, q.name, w - 2 * PAD - 2 * r - 10, h - top - PAD, 18, 13, 2);
            Paint.FontMetrics nf = title.getFontMetrics();
            float lh = nf.descent - nf.ascent, y = top + (h - top - PAD - ls.length * lh) / 2;
            for (String l : ls) { c.drawText(l, PAD, y - nf.ascent, title); y += lh; }
            return bm;
        }
        at(c, ShelfArt.fit(title, q.name, w - 2 * PAD), PAD, top, title);
        float y = top + lineH(title) + 6, area = bottom - y;
        if (q.empty || area < 40) {
            Paint ln = ShelfArt.text(t.muted(), 13, 500);
            String[] ls = ShelfArt.wrap(ln, q.line, w - 2 * PAD, Math.max(1, Math.min(2, (int) (area / lineH(ln)))));
            for (String l : ls) { if (y + lineH(ln) > bottom + 2) break; at(c, l, PAD, y, ln); y += lineH(ln); }
            return bm;
        }
        // The numbers in three columns on the card itself, hairlines between: an icon on a disc, the value, a label.
        String[] labs = {"Coffee", "Water", "Temp"};
        float th = Math.min(bottom - y, 96), ty = y + (bottom - y - th) / 2, cw = (w - 2 * PAD) / 3;
        RectF panel = new RectF(PAD, ty, w - PAD, ty + th);
        boolean icons = th >= 74;
        Paint dv = new Paint(Paint.ANTI_ALIAS_FLAG);
        dv.setColor(ShelfArt.a(t.ink, .1f));
        for (int i = 0; i < 3; i++) {
            float cx = PAD + cw * i + cw / 2;
            if (i > 0) c.drawRect(PAD + cw * i - .5f, ty + th * .22f, PAD + cw * i + .5f, ty + th * .78f, dv);
            Paint v = ShelfArt.text(t.ink, Math.min(20, th * .26f), 800), l = ShelfArt.text(t.muted(), 11.5f, 600);
            l.setTextAlign(Paint.Align.CENTER);
            v.setTextAlign(Paint.Align.CENTER);
            String val = q.vals[i].isEmpty() ? "–" : q.vals[i];
            float dz = icons ? 28 : 0, vh = lineH(v) * .86f, lh = lineH(l), block = (icons ? dz + 6 : 0) + vh + 2 + lh, by = ty + th / 2 - block / 2;
            if (icons) { factIcon(c, t, i, cx, by + dz / 2, dz / 2); by += dz + 6; }
            c.drawText(ShelfArt.fit(v, val, cw - 10), cx, by - v.getFontMetrics().ascent * .86f, v);
            at(c, labs[i], cx, by + vh + 2, l);
        }
        return bm;
    }

    /** A play triangle, centred at (cx, cy) with half-height r. */
    static void playIcon(Canvas c, float cx, float cy, float r, int col) {
        android.graphics.Path p = new android.graphics.Path();
        p.moveTo(cx - r * .7f, cy - r);
        p.lineTo(cx + r, cy);
        p.lineTo(cx - r * .7f, cy + r);
        p.close();
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        f.setColor(col);
        c.drawPath(p, f);
    }

    /** A number's icon on a disc tinted with the accent: a bean (coffee), a drop (water), a thermometer (temperature). */
    static void factIcon(Canvas c, ShelfArt.Theme t, int i, float cx, float cy, float r) {
        Paint d = new Paint(Paint.ANTI_ALIAS_FLAG);
        d.setColor(ShelfArt.blend(t.light ? 0xFFFFFFFF : t.bg1, t.acc, t.light ? .2f : .28f));
        c.drawCircle(cx, cy, r, d);
        int ink = t.light ? ShelfArt.blend(t.acc, t.ink, .35f) : ShelfArt.blend(t.acc, t.ink, .2f);
        if (i == 0) { ShelfArt.bean(c, cx, cy, r * 1.05f, ink, d.getColor()); return; }
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(ink);
        android.graphics.Path path = new android.graphics.Path();
        float s = r * .62f;
        if (i == 1) {
            path.moveTo(cx, cy - s);
            path.cubicTo(cx + s * .9f, cy - s * .05f, cx + s * .8f, cy + s, cx, cy + s);
            path.cubicTo(cx - s * .8f, cy + s, cx - s * .9f, cy - s * .05f, cx, cy - s);
            c.drawPath(path, p);
        } else {
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(1.6f, r * .16f));
            p.setStrokeCap(Paint.Cap.ROUND);
            c.drawLine(cx, cy - s, cx, cy + s * .25f, p);
            p.setStyle(Paint.Style.FILL);
            c.drawCircle(cx, cy + s * .55f, s * .38f, p);
            p.setStyle(Paint.Style.STROKE);
            p.setStrokeWidth(Math.max(1.2f, r * .1f));
            c.drawLine(cx + s * .32f, cy - s * .55f, cx + s * .6f, cy - s * .55f, p);
            c.drawLine(cx + s * .32f, cy - s * .15f, cx + s * .6f, cy - s * .15f, p);
        }
    }

    /** Small glyphs for the dock: 0 play, 1 pause, 2 next, 3 a recipe card, 4 a check. */
    static void glyph(Canvas c, int k, float cx, float cy, float r, int col) {
        if (k == 0) { playIcon(c, cx + r * .08f, cy, r, col); return; }
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(col);
        if (k == 1) {
            c.drawRoundRect(new RectF(cx - r * .72f, cy - r, cx - r * .18f, cy + r), r * .2f, r * .2f, p);
            c.drawRoundRect(new RectF(cx + r * .18f, cy - r, cx + r * .72f, cy + r), r * .2f, r * .2f, p);
            return;
        }
        if (k == 2) {
            playIcon(c, cx - r * .25f, cy, r * .85f, col);
            c.drawRoundRect(new RectF(cx + r * .55f, cy - r * .85f, cx + r * .9f, cy + r * .85f), r * .15f, r * .15f, p);
            return;
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1.6f, r * .2f));
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        if (k == 3) {
            c.drawRoundRect(new RectF(cx - r * .75f, cy - r, cx + r * .75f, cy + r), r * .2f, r * .2f, p);
            c.drawLine(cx - r * .35f, cy - r * .4f, cx + r * .35f, cy - r * .4f, p);
            c.drawLine(cx - r * .35f, cy, cx + r * .35f, cy, p);
            c.drawLine(cx - r * .35f, cy + r * .4f, cx + r * .1f, cy + r * .4f, p);
            return;
        }
        android.graphics.Path q = new android.graphics.Path();
        q.moveTo(cx - r * .75f, cy);
        q.lineTo(cx - r * .2f, cy + r * .55f);
        q.lineTo(cx + r * .8f, cy - r * .5f);
        c.drawPath(q, p);
    }

    /** A dripper on a light disc: the brewer, at the end of the dock's button (as the coffee page's Brew it). */
    static void dripper(Canvas c, ShelfArt.Theme t, float cx, float cy, float r) {
        Paint d = new Paint(Paint.ANTI_ALIAS_FLAG);
        d.setColor(ShelfArt.blend(t.tint(0xFFFFF8EE, 0), t.acc, .2f));
        c.drawCircle(cx, cy, r, d);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(0xFF2A1C14);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(Math.max(1.4f, r * .11f));
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setStrokeCap(Paint.Cap.ROUND);
        float s = r * .55f;
        android.graphics.Path q = new android.graphics.Path();
        q.moveTo(cx - s, cy - s * .7f);
        q.lineTo(cx + s, cy - s * .7f);
        q.lineTo(cx + s * .22f, cy + s * .25f);
        q.lineTo(cx - s * .22f, cy + s * .25f);
        q.close();
        c.drawPath(q, p);
        c.drawLine(cx - s * .55f, cy + s * .75f, cx + s * .55f, cy + s * .75f, p);
        c.drawLine(cx, cy + s * .25f, cx, cy + s * .75f, p);
        c.drawLine(cx + s, cy - s * .55f, cx + s * 1.25f, cy - s * .2f, p);
    }

    /**
     * The dock along a widget's foot, as on the coffee's page: a deep bar; in it a round button (side: -1 at the left,
     * 1 at the right, 0 none) and the cream button: its glyph on an accent disc, the action and a short line under it,
     * and the dripper at its end when there's room.
     */
    static RectF startDock(Context ctx, Canvas c, ShelfArt.Theme t, float w, float h, String label, String sub, int glyph, int side, int sideGlyph) {
        return startDock(ctx, c, t, w, h, label, sub, glyph, side, sideGlyph, null, null);
    }

    /** As above, with a figure and its word on the bar's dark end (as Drinking now's grams left): "3:24", "brewed". */
    static RectF startDock(Context ctx, Canvas c, ShelfArt.Theme t, float w, float h, String label, String sub, int glyph, int side, int sideGlyph, String info, String infoSub) {
        float H = ShelfArt.DOCK;
        RectF d = new RectF(PAD, h - PAD - H, w - PAD, h - PAD);
        Paint dp = new Paint(Paint.ANTI_ALIAS_FLAG);
        dp.setColor(t.deep());
        c.drawRoundRect(d, H / 2, H / 2, dp);
        float sr = H / 2 - 5;
        boolean infoOn = info != null && !info.isEmpty() && side == 0;
        float gw = infoOn ? 84 : 0;
        RectF btn = new RectF(d.left + 5 + (side < 0 ? 2 * sr + 6 : 0), d.top + 5, d.right - 5 - (side > 0 ? 2 * sr + 6 : 0) - gw, d.bottom - 5);
        if (infoOn) {
            Paint gv = ShelfArt.text(t.cream(), 15, 800), gu = ShelfArt.text(ShelfArt.a(t.cream(), .62f), 10.5f, 600);
            float gx = btn.right + 14;
            c.drawText(info, gx, d.centerY() - 1, gv);
            if (infoSub != null) c.drawText(infoSub, gx, d.centerY() + 12, gu);
        }
        if (side != 0) {
            float scx = side < 0 ? d.left + 5 + sr : d.right - 5 - sr;
            Paint sp = new Paint(Paint.ANTI_ALIAS_FLAG);
            sp.setColor(ShelfArt.a(t.cream(), .12f));
            c.drawCircle(scx, d.centerY(), sr, sp);
            glyph(c, sideGlyph, scx, d.centerY(), sr * .42f, t.cream());
        }
        Paint bp = new Paint(Paint.ANTI_ALIAS_FLAG);
        bp.setColor(t.cream());
        c.drawRoundRect(btn, btn.height() / 2, btn.height() / 2, bp);
        float dr = btn.height() / 2 - 4, dcx = btn.left + 4 + dr;
        bp.setColor(t.acc);
        c.drawCircle(dcx, btn.centerY(), dr, bp);
        glyph(c, glyph, dcx, btn.centerY(), dr * .42f, t.deep());
        boolean art = !infoOn && btn.width() >= 200;
        if (art) ShelfArt.latte(c, t, btn.right - 4 - dr, btn.centerY(), dr, 0xFF8A5A3B);
        float tx = btn.left + 2 * dr + 14, tw = btn.right - (art ? 2 * dr + 14 : 14) - tx;
        Paint bt = ShelfArt.text(t.deep(), 15, 800), bs = ShelfArt.text(ShelfArt.a(t.deep(), .6f), 11.5f, 600);
        Paint.FontMetrics bf = bt.getFontMetrics(), sf = bs.getFontMetrics();
        String sl = sub == null ? "" : ShelfArt.fit(bs, sub, tw);
        if (sl.isEmpty()) c.drawText(ShelfArt.fit(bt, label, tw), tx, btn.centerY() - (bf.ascent + bf.descent) / 2, bt);
        else {
            float th = (bf.descent - bf.ascent) * .9f + (sf.descent - sf.ascent), y = btn.centerY() - th / 2;
            c.drawText(ShelfArt.fit(bt, label, tw), tx, y - bf.ascent * .95f, bt);
            c.drawText(sl, tx, y + (bf.descent - bf.ascent) * .9f - sf.ascent, bs);
        }
        return d;
    }

    // ---------- Word of the day ----------

    /**
     * The word of the day at the widget's size, nothing ever cut mid-word. Small: the word alone, whole (smaller or over
     * more lines before it would be cut), with its part of coffee under it when there's room. Bigger: the heading, the
     * word, its colour, and the meaning as large as the room allows (when it can't all show, it stops at a whole word
     * with "…", and needs two lines at least); tall enough, its part of coffee and Read more along the foot.
     */
    static Bitmap word(Context ctx, ShelfArt.Theme t, String word, String text, String cat, int catCol, float w, float h) {
        Canvas[] cc = new Canvas[1];
        Bitmap bm = ShelfArt.canvas(ctx, w, h, cc);
        Canvas c = cc[0];
        ShelfArt.background(c, t, w, h);
        if (word.isEmpty()) { word = "Open Brew Bench"; text = "Today's coffee word appears here."; cat = ""; }
        boolean head = h >= 100 && w >= 180, tight = w < 180 || h < 100;
        float side = tight ? 12 : PAD, tw = w - 2 * side;
        if (head) ShelfArt.head(c, t, w, "Word of the day", new SimpleDateFormat("EEE d MMM", Locale.getDefault()).format(new Date()));
        float y = head ? top(true) : tight ? 12 : PAD;
        boolean foot = h >= 160 && w >= 200;
        float FH = 30, bottom = foot ? h - PAD - FH - 10 : h - (tight ? 12 : PAD);
        // Small and tall enough: a quiet label over the word (whole, or none).
        if (!head && h >= 100) {
            Paint lb = ShelfArt.text(t.muted(), 11.5f, 700);
            for (String v : new String[] {"Word of the day", "Today's word"}) if (lb.measureText(v) <= tw) { at(c, v, side, y, lb); y += lineH(lb) + 2; break; }
        }
        // The word, whole: the largest size it fits at, over two lines at most (three on a narrow one).
        float maxZ = h >= 300 ? 32 : h >= 230 ? 30 : h >= 130 ? 26 : 22;
        Paint wd = ShelfArt.text(t.ink, maxZ, 800);
        // One line if it can stay big enough (it leaves room for the meaning), else over more lines.
        String[] wl = ShelfArt.whole(wd, word, tw, bottom - y, maxZ, Math.max(17, maxZ * .72f), 1);
        if (wl.length == 0 || wl[wl.length - 1].endsWith("…")) wl = ShelfArt.whole(wd, word, tw, bottom - y, maxZ, 12, w < 180 ? 3 : 2);
        Paint.FontMetrics wf = wd.getFontMetrics();
        float wlh = (wf.descent - wf.ascent) * .96f;
        for (String l : wl) { c.drawText(l, side, y - wf.ascent, wd); y += wlh; }
        if (h >= 150) {
            Paint r = new Paint(Paint.ANTI_ALIAS_FLAG);
            r.setColor(catCol);
            c.drawRoundRect(new RectF(side, y + 4, side + 30, y + 7), 1.5f, 1.5f, r);
            y += 14;
        } else y += 4;
        // The meaning, as large as fits whole; else as many lines as fit, ending on a whole word.
        Paint tx = ShelfArt.text(ShelfArt.a(t.ink, t.light ? .8f : .78f), 14, 500);
        float room = bottom - y;
        boolean said = false;
        for (float z = h >= 300 ? 19 : h >= 230 ? 17 : 15; z >= 12.5f && !said; z -= .5f) {
            tx.setTextSize(z);
            float lh = lineH(tx) * 1.1f;
            int lines = (int) (room / lh);
            String[] ls = words(tx, text, tw, lines, false);
            if (ls != null) { for (String l : ls) { at(c, l, side, y, tx); y += lh; } said = true; }
        }
        if (!said) {
            tx.setTextSize(13.5f);
            float lh = lineH(tx) * 1.1f;
            int lines = (int) (room / lh);
            if (lines >= 2) { for (String l : words(tx, text, tw, lines, true)) { at(c, l, side, y, tx); y += lh; } said = true; }
        }
        // No meaning and no foot: its part of coffee under the word, whole, when there's room.
        if (!said && !foot && !cat.isEmpty() && bottom - y >= 16) {
            Paint cp = ShelfArt.text(t.muted(), 12, 700);
            if (cp.measureText(cat) + 14 <= tw) {
                Paint d = new Paint(Paint.ANTI_ALIAS_FLAG);
                d.setColor(catCol);
                Paint.FontMetrics fm = cp.getFontMetrics();
                float cy = y + (fm.descent - fm.ascent) / 2;
                c.drawCircle(side + 4, cy, 4, d);
                c.drawText(cat, side + 14, cy - (fm.ascent + fm.descent) / 2, cp);
            }
        }
        if (foot) {
            // Read more as the main button (an arrow on an accent disc at its end) and, when its whole name fits
            // beside it, the word's part of coffee as a frosted pill with its colour on a disc.
            float fy = h - PAD - FH, dz = FH - 8;
            Paint mt = ShelfArt.text(t.btnInk(), 12.5f, 800);
            float mw = 12 + mt.measureText("Read more") + 8 + dz + 4;
            RectF more = new RectF(w - PAD - mw, fy, w - PAD, fy + FH);
            Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
            f.setColor(t.btn());
            c.drawRoundRect(more, FH / 2, FH / 2, f);
            Paint.FontMetrics mf = mt.getFontMetrics();
            c.drawText("Read more", more.left + 12, fy + FH / 2 - (mf.ascent + mf.descent) / 2, mt);
            float ax = more.right - 4 - dz / 2;
            f.setColor(t.acc);
            c.drawCircle(ax, fy + FH / 2, dz / 2, f);
            Paint ar = new Paint(Paint.ANTI_ALIAS_FLAG);
            ar.setStyle(Paint.Style.STROKE);
            ar.setStrokeWidth(1.8f);
            ar.setStrokeCap(Paint.Cap.ROUND);
            ar.setColor(t.deep());
            float as = dz * .2f;
            c.drawLine(ax - as * .4f, fy + FH / 2 - as, ax + as * .6f, fy + FH / 2, ar);
            c.drawLine(ax + as * .6f, fy + FH / 2, ax - as * .4f, fy + FH / 2 + as, ar);
            Paint cp = ShelfArt.text(t.ink, 12, 700);
            float need = 4 + dz + 7 + cp.measureText(cat) + 12;
            if (!cat.isEmpty() && need <= more.left - 8 - PAD) {
                RectF chip = new RectF(PAD, fy, PAD + need, fy + FH);
                f.setColor(t.chip());
                c.drawRoundRect(chip, FH / 2, FH / 2, f);
                Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
                e.setStyle(Paint.Style.STROKE);
                e.setStrokeWidth(1);
                e.setColor(t.edge());
                c.drawRoundRect(chip, FH / 2, FH / 2, e);
                f.setColor(catCol);
                c.drawCircle(PAD + 4 + dz / 2, fy + FH / 2, dz / 2, f);
                ShelfArt.bean(c, PAD + 4 + dz / 2, fy + FH / 2, dz * .5f, 0xFFFFFFFF, catCol);
                Paint.FontMetrics fm = cp.getFontMetrics();
                c.drawText(cat, PAD + 4 + dz + 7, fy + FH / 2 - (fm.ascent + fm.descent) / 2, cp);
            }
        }
        return bm;
    }

    /**
     * Text wrapped at whole words into at most `lines` lines: all of it, or null when it doesn't fit (cut false); or as
     * much as fits, the last line ending on a whole word and "…" (cut true). A word wider than the line is never split.
     */
    static String[] words(Paint p, String s, float w, int lines, boolean cut) {
        if (lines < 1) return cut ? new String[0] : null;
        String[] ws = (s == null ? "" : s.trim()).split("\\s+");
        java.util.ArrayList<String> out = new java.util.ArrayList<>();
        String cur = "";
        int i = 0;
        for (; i < ws.length; i++) {
            String tr = cur.isEmpty() ? ws[i] : cur + " " + ws[i];
            if (p.measureText(tr) <= w) { cur = tr; continue; }
            if (cur.isEmpty()) return cut ? out.toArray(new String[0]) : null;
            out.add(cur);
            cur = ws[i];
            if (p.measureText(cur) > w) return cut ? end(p, out, w) : null;
            if (out.size() == lines) break;
        }
        if (i >= ws.length) { if (!cur.isEmpty()) out.add(cur); if (out.size() <= lines) return out.toArray(new String[0]); }
        if (!cut) return null;
        while (out.size() > lines) out.remove(out.size() - 1);
        return end(p, out, w);
    }

    /** The last line of a cut text: whole words and "…", fitting the width. */
    private static String[] end(Paint p, java.util.ArrayList<String> out, float w) {
        if (out.isEmpty()) return new String[0];
        String last = out.get(out.size() - 1);
        while (p.measureText(last + "…") > w && last.contains(" ")) last = last.substring(0, last.lastIndexOf(' '));
        last = last.replaceAll("[,;:·\\-]+$", "");
        out.set(out.size() - 1, last + "…");
        return out.toArray(new String[0]);
    }

    // ---------- Coffee passport ----------

    /**
     * The coffee passport at the widget's size. Small: the count of origins and a ring of the share had. Wider or taller:
     * the world as dots (sea left out, land faint, each growing country in its region's colour, bright where you've had a
     * coffee from it), the count in the heading. Large: the count and ring above the map, a key of the regions with how
     * many of each you've had under it, and the next origin to try along the foot.
     */
    static Bitmap passport(Context ctx, ShelfArt.Theme t, JSONObject d, float w, float h) {
        Canvas[] cc = new Canvas[1];
        Bitmap bm = ShelfArt.canvas(ctx, w, h, cc);
        Canvas c = cc[0];
        ShelfArt.background(c, t, w, h);
        int n = d == null ? 0 : d.optInt("n"), total = d == null ? 0 : d.optInt("total"), pct = d == null ? 0 : d.optInt("pct");
        JSONObject map = d == null ? null : d.optJSONObject("map");
        JSONArray regs = d == null ? null : d.optJSONArray("regs"), next = d == null ? null : d.optJSONArray("next");
        boolean head = h >= 100;
        if (total == 0) {
            if (head) ShelfArt.head(c, t, w, "Coffee passport", null);
            float y = top(head);
            Paint a = ShelfArt.text(t.ink, 16, 800), b = ShelfArt.text(t.muted(), 12.5f, 500);
            at(c, ShelfArt.fit(a, "Your coffee passport", w - 2 * PAD), PAD, y, a);
            at(c, ShelfArt.fit(b, "Open Brew Bench to start it", w - 2 * PAD), PAD, y + lineH(a) + 2, b);
            return bm;
        }
        boolean mapOn = map != null && map.optString("g", "").length() > 0 && w >= 180 && h >= 100;
        boolean big = mapOn && h >= 230;
        if (!mapOn && !head) {
            // Small: what it is, the count with "of 51 origins" under it, and the ring of the share had.
            float ringR = Math.min((h - 28) / 2, Math.min(26, w * .15f)), rcx = w - PAD - ringR, rcy = h / 2;
            float tw = rcx - ringR - 10 - PAD;
            Paint lb = ShelfArt.text(t.muted(), 11, 700), num = ShelfArt.text(t.ink, Math.min(34, h * .36f), 800), of = ShelfArt.text(t.muted(), 11.5f, 600);
            String ofS = "of " + total + " origins";
            if (of.measureText(ofS) > tw) ofS = "of " + total;
            float block = lineH(lb) + lineH(num) * .86f + lineH(of), y = (h - block) / 2;
            at(c, lb.measureText("Coffee passport") <= tw ? "Coffee passport" : "Passport", PAD, y, lb);
            y += lineH(lb);
            c.drawText(String.valueOf(n), PAD - 1, y - num.getFontMetrics().ascent * .86f, num);
            y += lineH(num) * .86f;
            if (of.measureText(ofS) <= tw) at(c, ofS, PAD, y, of);
            Paint rp = new Paint(Paint.ANTI_ALIAS_FLAG);
            rp.setStyle(Paint.Style.STROKE);
            rp.setStrokeCap(Paint.Cap.ROUND);
            rp.setStrokeWidth(Math.max(4, ringR * .18f));
            rp.setColor(ShelfArt.a(t.ink, .12f));
            RectF o = new RectF(rcx - ringR, rcy - ringR, rcx + ringR, rcy + ringR);
            c.drawArc(o, 0, 360, false, rp);
            rp.setColor(t.acc);
            if (pct > 0) c.drawArc(o, -90, Math.max(4, pct * 3.6f), false, rp);
            Paint pc = ShelfArt.text(t.ink, Math.min(13, ringR * .48f), 800);
            pc.setTextAlign(Paint.Align.CENTER);
            c.drawText(pct + "%", rcx, rcy - (pc.getFontMetrics().ascent + pc.getFontMetrics().descent) / 2, pc);
            return bm;
        }
        if (!mapOn) {
            if (head) ShelfArt.head(c, t, w, "Coffee passport", null);
            float y = top(head), rowH = Math.min(60, Math.max(40, h - y - PAD - (h >= 115 ? 22 : 0)));
            countRow(c, t, n, total, pct, y, rowH, w);
            if (h >= 115) nextPill(c, t, next, w, h);
            return bm;
        }
        ShelfArt.head(c, t, w, "Coffee passport", big ? null : n + " of " + total);
        float y = ShelfArt.HEAD, bottom = h - PAD;
        if (big) { float rowH = 48; countRow(c, t, n, total, pct, y - 4, rowH, w); y += rowH + 4; }
        // What goes under the map, from the foot up: the next origin, then the regions' key.
        if (big && next != null && next.length() > 1 && h >= 300) bottom = nextPill(c, t, next, w, h) - 10;
        float keyH = 0;
        if (big && regs != null && regs.length() > 0) {
            int rows = (regs.length() + 1) / 2;
            keyH = rows * 20 + 6;
            if (bottom - keyH - y >= 70) { regionKey(c, t, regs, PAD, bottom - keyH + 6, w - 2 * PAD); bottom -= keyH; }
        }
        dots(c, t, map, regs, new RectF(PAD - 2, y + 2, w - PAD + 2, bottom - 4));
        return bm;
    }

    /** The count, "of N origins" on its baseline, and the ring of the share had at the right. */
    static void countRow(Canvas c, ShelfArt.Theme t, int n, int total, int pct, float y, float rowH, float w) {
        float ringR = rowH / 2 - 3, cy = y + rowH / 2;
        Paint num = ShelfArt.text(t.ink, Math.min(42, rowH * .74f), 800), of = ShelfArt.text(t.muted(), 14, 600);
        Paint.FontMetrics nf = num.getFontMetrics();
        float base = cy - (nf.ascent + nf.descent) / 2;
        String ns = String.valueOf(n);
        c.drawText(ns, PAD - 1, base, num);
        float ox = PAD - 1 + num.measureText(ns) + 8;
        // Never cut: "of 51 origins", else "of 51", else nothing.
        float room = w - PAD - ringR * 2 - 12 - ox;
        for (String v : new String[] {"of " + total + " origins", "of " + total}) if (of.measureText(v) <= room) { c.drawText(v, ox, base, of); break; }
        float rcx = w - PAD - ringR;
        Paint rp = new Paint(Paint.ANTI_ALIAS_FLAG);
        rp.setStyle(Paint.Style.STROKE);
        rp.setStrokeCap(Paint.Cap.ROUND);
        rp.setStrokeWidth(Math.max(4, ringR * .18f));
        rp.setColor(ShelfArt.a(t.ink, .12f));
        RectF o = new RectF(rcx - ringR, cy - ringR, rcx + ringR, cy + ringR);
        c.drawArc(o, 0, 360, false, rp);
        rp.setColor(t.acc);
        if (pct > 0) c.drawArc(o, -90, Math.max(4, pct * 3.6f), false, rp);
        Paint pc = ShelfArt.text(t.ink, Math.min(14, ringR * .5f), 800);
        pc.setTextAlign(Paint.Align.CENTER);
        c.drawText(pct + "%", rcx, cy - (pc.getFontMetrics().ascent + pc.getFontMetrics().descent) / 2, pc);
    }

    /** The next origin to try as a frosted pill along the foot (flag on a disc, "Next to discover", the country); its top. */
    static float nextPill(Canvas c, ShelfArt.Theme t, JSONArray next, float w, float h) {
        if (next == null || next.length() < 2) return h - PAD;
        float ph = 28, py = h - PAD - ph, dz = ph - 6;
        Paint lb = ShelfArt.text(t.muted(), 12, 600), nm = ShelfArt.text(t.ink, 12.5f, 800);
        String nmS = next.optString(1, "");
        float pw = Math.min(w - 2 * PAD, 3 + dz + 8 + lb.measureText("Next to discover ") + nm.measureText(nmS) + 12);
        RectF pr = new RectF(PAD, py, PAD + pw, py + ph);
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        f.setColor(t.chip());
        c.drawRoundRect(pr, ph / 2, ph / 2, f);
        Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
        e.setStyle(Paint.Style.STROKE);
        e.setStrokeWidth(1);
        e.setColor(t.edge());
        c.drawRoundRect(pr, ph / 2, ph / 2, e);
        f.setColor(t.light ? 0xFFFFFFFF : ShelfArt.a(t.ink, .12f));
        c.drawCircle(PAD + 3 + dz / 2, py + ph / 2, dz / 2, f);
        Paint fl = ShelfArt.text(t.ink, dz * .56f, 500);
        fl.setTextAlign(Paint.Align.CENTER);
        Paint.FontMetrics ff = fl.getFontMetrics(), fm = nm.getFontMetrics();
        c.drawText(next.optString(0, ""), PAD + 3 + dz / 2, py + ph / 2 - (ff.ascent + ff.descent) / 2, fl);
        float tx = PAD + 3 + dz + 8, by = py + ph / 2 - (fm.ascent + fm.descent) / 2;
        c.drawText("Next to discover ", tx, by, lb);
        c.drawText(ShelfArt.fit(nm, nmS, pr.right - 12 - tx - lb.measureText("Next to discover ")), tx + lb.measureText("Next to discover "), by, nm);
        return py;
    }

    /** The regions' key: two columns, each a dot in the region's colour, its name and how many of its origins you've had. */
    static void regionKey(Canvas c, ShelfArt.Theme t, JSONArray regs, float x0, float y0, float w) {
        float colW = (w - 14) / 2;
        for (int i = 0; i < regs.length(); i++) {
            JSONArray r = regs.optJSONArray(i);
            if (r == null) continue;
            float x = x0 + (i % 2) * (colW + 14), yy = y0 + (i / 2) * 20;
            Paint dp = new Paint(Paint.ANTI_ALIAS_FLAG);
            dp.setColor(ShelfArt.col(r.optString(3, ""), t.acc));
            c.drawCircle(x + 5, yy + 7, 4.5f, dp);
            Paint lt = ShelfArt.text(t.ink, 11.5f, 600), lc = ShelfArt.text(t.muted(), 11.5f, 800);
            lc.setTextAlign(Paint.Align.RIGHT);
            String cnt = r.optInt(1) + "/" + Math.max(1, r.optInt(2, 1));
            c.drawText(ShelfArt.fit(lt, r.optString(0, ""), colW - 16 - lc.measureText(cnt) - 6), x + 15, yy + 11, lt);
            c.drawText(cnt, x + colW, yy + 11, lc);
        }
    }

    /**
     * The world as dots in a box, keeping its shape and centred: land faint, each growing country in its region's colour,
     * paler where you haven't had a coffee from it yet and full, a touch larger, where you have.
     */
    static void dots(Canvas c, ShelfArt.Theme t, JSONObject map, JSONArray regs, RectF box) {
        int cols = map.optInt("c", 64), rows = map.optInt("r", 28);
        String g = map.optString("g", "");
        if (g.length() < cols * rows || box.width() < 20 || box.height() < 20) return;
        // Only the part with land, so the map fills its box (no rows of open sea above and below).
        int x0 = cols, x1 = -1, y0 = rows, y1 = -1;
        for (int y = 0; y < rows; y++) for (int x = 0; x < cols; x++) if (g.charAt(y * cols + x) != '.') {
            x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        }
        if (x1 < 0) return;
        int vc = x1 - x0 + 1, vr = y1 - y0 + 1;
        float cell = Math.min(box.width() / vc, box.height() / vr);
        float ox = box.centerX() - cell * vc / 2 - x0 * cell, oy = box.centerY() - cell * vr / 2 - y0 * cell;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        int land = ShelfArt.a(t.ink, t.light ? .16f : .2f);
        float r0 = cell * .34f, r1 = cell * .42f;
        for (int y = 0; y < rows; y++) for (int x = 0; x < cols; x++) {
            char ch = g.charAt(y * cols + x);
            if (ch == '.') continue;
            float cx = ox + (x + .5f) * cell, cy = oy + (y + .5f) * cell;
            if (ch == '-') { p.setColor(land); c.drawCircle(cx, cy, r0, p); continue; }
            boolean had = ch >= 'A' && ch <= 'Z';
            int ri = had ? ch - 'A' : ch - 'a';
            JSONArray r = regs == null ? null : regs.optJSONArray(ri);
            int rc = ShelfArt.col(r == null ? "" : r.optString(3, ""), t.acc);
            p.setColor(had ? rc : ShelfArt.a(rc, t.light ? .38f : .42f));
            c.drawCircle(cx, cy, had ? r1 : r0, p);
        }
    }
}
