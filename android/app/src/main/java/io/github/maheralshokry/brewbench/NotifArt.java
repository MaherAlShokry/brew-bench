package io.github.maheralshokry.brewbench;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import org.json.JSONArray;

/**
 * The notifications' words in the app's own type (Bricolage Grotesque) and colours. Android draws an app's notification
 * text in the phone's font whatever the layout asks for, so each block of text is drawn here as a picture at its natural
 * size (shown 1:1, never stretched), and the layout around it (frosted panels, discs, the dock) stays real views that fit
 * any phone. The clocks stay Android's own: they tick by themselves, the app running or not.
 */
final class NotifArt {
    private NotifArt() { }

    /**
     * The look for a notification: the app's colours when the app shows the same light or dark as the phone (the shade
     * follows the phone), else the house look for the phone's mode; your accent either way.
     */
    static ShelfArt.Theme theme(Context ctx) {
        boolean night = NotifViews.night(ctx);
        ShelfArt.Theme t = ShelfArt.Theme.of(BrewWidget.prefs(ctx).getString("theme", ""), night);
        if (t.light == night) {
            t = new ShelfArt.Theme();
            t.light = !night;
            t.ink = night ? 0xFFF1E7DA : 0xFF22190F;
            t.pop = t.sv = night ? 0xFFF1E7DA : 0xFF22190F;
            t.popInk = night ? 0xFF16110E : 0xFFF5EDE2;
            t.acc = DailyNotes.accentFor(ctx, night);
        }
        return t;
    }

    /** A label's colour: the accent, deepened on a light shade so small text stays readable. */
    static int label(ShelfArt.Theme t) { return t.light ? ShelfArt.blend(t.acc, t.ink, .35f) : t.acc; }

    /** The frosted panel's fill and its edge, as the app's (white glass on light, cream glass on dark). */
    static int frost(ShelfArt.Theme t) { return t.light ? ShelfArt.a(0xFFFFFFFF, .78f) : ShelfArt.a(t.ink, .07f); }

    /** The width the notification gives its content, in dp (the shade's card less its margins). */
    static float width(Context ctx) {
        int sw = ctx.getResources().getConfiguration().screenWidthDp;
        return Math.max(240, Math.min(sw, 520) - 64);
    }

    /** One run of text in a block: its size, weight, colour, how many lines at most, and the space above it. */
    static final class Line {
        final String s;
        final float z, gap;
        final int wt, col, max;
        Line(String s, float z, int wt, int col, int max, float gap) { this.s = s == null ? "" : s; this.z = z; this.wt = wt; this.col = col; this.max = max; this.gap = gap; }
    }

    /**
     * Lines of text as one picture, as wide as its widest line (at most maxW dp): each run wrapped at whole words, the
     * last line of a run cut at a whole word with "…" when it runs out of lines. Empty runs take no room. Null when
     * there is nothing to draw.
     */
    static Bitmap block(Context ctx, float maxW, Line... ls) {
        java.util.ArrayList<String[]> rows = new java.util.ArrayList<>();
        java.util.ArrayList<Paint> ps = new java.util.ArrayList<>();
        float w = 0, h = 0;
        boolean any = false;
        for (Line l : ls) {
            Paint p = ShelfArt.text(l.col, l.z, l.wt);
            String[] r = l.s.isEmpty() ? new String[0] : WidgetArt.words(p, l.s, maxW, l.max, true);
            if (r.length == 0 && !l.s.isEmpty()) r = new String[] {ShelfArt.fit(p, l.s, maxW)};
            rows.add(r);
            ps.add(p);
            if (r.length == 0) continue;
            Paint.FontMetrics fm = p.getFontMetrics();
            h += (any ? l.gap : 0) + r.length * (fm.descent - fm.ascent);
            for (String s : r) w = Math.max(w, p.measureText(s));
            any = true;
        }
        if (!any) return null;
        Canvas[] cc = new Canvas[1];
        Bitmap bm = ShelfArt.canvas(ctx, (float) Math.ceil(w) + 2, (float) Math.ceil(h) + 1, cc);
        float y = 0;
        boolean first = true;
        for (int i = 0; i < ls.length; i++) {
            String[] r = rows.get(i);
            if (r.length == 0) continue;
            Paint p = ps.get(i);
            Paint.FontMetrics fm = p.getFontMetrics();
            if (!first) y += ls[i].gap;
            first = false;
            for (String s : r) { cc[0].drawText(s, 0, y - fm.ascent, p); y += fm.descent - fm.ascent; }
        }
        return bm;
    }

    /**
     * The tasting notes (or a fact's tags) as frosted pills in a row, each a dot in its colour and the word; as many as
     * fit whole in the width. Null when there are none.
     */
    static Bitmap chips(Context ctx, ShelfArt.Theme t, JSONArray chips, float maxW) {
        if (chips == null || chips.length() == 0) return null;
        Paint tp = ShelfArt.text(t.ink, 12.5f, 700);
        float H = 28, gap = 6, x = 0;
        java.util.ArrayList<float[]> at = new java.util.ArrayList<>();
        java.util.ArrayList<String> ws = new java.util.ArrayList<>();
        java.util.ArrayList<Integer> cs = new java.util.ArrayList<>();
        for (int i = 0; i < chips.length() && ws.size() < 4; i++) {
            JSONArray c = chips.optJSONArray(i);
            if (c == null || c.optString(0).isEmpty()) continue;
            String s = c.optString(0);
            float cw = 10 + 8 + 7 + tp.measureText(s) + 12;
            if (x + cw > maxW) break;
            at.add(new float[] {x, cw});
            ws.add(s);
            cs.add(NotifViews.color(c.optString(1), 0xFFA59C93));
            x += cw + gap;
        }
        if (ws.isEmpty()) return null;
        Canvas[] cc = new Canvas[1];
        Bitmap bm = ShelfArt.canvas(ctx, x - gap + 1, H + 1, cc);
        Canvas c = cc[0];
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG), e = new Paint(Paint.ANTI_ALIAS_FLAG);
        e.setStyle(Paint.Style.STROKE);
        e.setStrokeWidth(1);
        e.setColor(t.light ? ShelfArt.a(0xFF1C130D, .06f) : ShelfArt.a(t.ink, .1f));
        Paint.FontMetrics fm = tp.getFontMetrics();
        for (int i = 0; i < ws.size(); i++) {
            float cx = at.get(i)[0], cw = at.get(i)[1];
            RectF r = new RectF(cx + .5f, .5f, cx + cw - .5f, H - .5f);
            f.setColor(t.light ? ShelfArt.a(0xFFFFFFFF, .9f) : ShelfArt.a(t.ink, .09f));
            c.drawRoundRect(r, H / 2, H / 2, f);
            c.drawRoundRect(r, H / 2, H / 2, e);
            f.setColor(cs.get(i));
            c.drawCircle(cx + 10 + 4, H / 2, 4, f);
            c.drawText(ws.get(i), cx + 10 + 8 + 7, H / 2 - (fm.ascent + fm.descent) / 2, tp);
        }
        return bm;
    }
}
