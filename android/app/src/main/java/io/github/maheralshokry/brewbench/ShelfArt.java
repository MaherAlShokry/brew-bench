package io.github.maheralshokry.brewbench;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffColorFilter;
import android.graphics.RadialGradient;
import android.graphics.RectF;
import android.graphics.Shader;
import android.graphics.Typeface;
import android.graphics.drawable.Drawable;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Drinking now and Your shelf, drawn in the app's own look: its colours as it looks now (light or dark, the house or the
 * season's, flat, no glow), Albert Sans, a heading with the bean on a disc and its name in sentence case,
 * "Drinking now" in large type with "now" in the accent, counts as frosted pills, and a frosted panel with a row per bag
 * (its photo, name, roastery and origin, a freshness tag with its coloured dot, your rating in beans, and a ring for
 * what's left in the bag).
 *
 * Each picture is drawn at the widget's own size, in dp, with the same measures as the tap areas laid over it in
 * widget_bean.xml and widget_cabinet.xml (heading heights, the row band, the round buttons), so a tap lands on the row
 * or button drawn under the finger. Freshness is worked out here from the roast date each time, so it moves on daily.
 */
final class ShelfArt {
    private ShelfArt() { }

    /** The outer padding, the heading's band, and the extra bands for the count pills and the big title (dp). */
    static final float PAD = 16, HEAD = 44, PILLS = 34, TITLE = 34;
    /** A row's round log button: its centre is this far in from the panel's right edge (the tap area is 44dp wide). */
    static final float LOG_IN = 22, LOG_R = 14;

    static final int[] FRESH = {0xFF8FB3D6, 0xFF7CC48A, 0xFFE2B866, 0xFFD08A6A};
    static final String[] SHORT = {"Resting", "Peak", "Lovely", "Fading"};

    /** The card's colours. */
    static final class Theme {
        int bg0 = 0xFF211A16, bg1 = 0xFF211A16, bg2 = 0xFF211A16, glow = 0xFFEBA868, acc = 0xFFEBA868, ink = 0xFFFFF8EE, sv = 0xFF1C130D;
        /** The app's dock colours (--pop, --pop-ink): deep with cream on a light look, cream with deep on a dark one. */
        int pop = 0xFFF1E7DA, popInk = 0xFF16110E;
        /** The season when the look is Seasons ("winter"…, else empty) and its colour. */
        String ssn = "";
        int band = 0;
        boolean light = false;
        /** Sent as a light and a dark look (the app follows the phone): drawn for both, the phone shows the one it's in. */
        boolean dual = false;

        int muted() { return a(ink, light ? .66f : .64f); }
        /** Frosted panels and pills on the card, as in the app: white glass on the light card, cream glass on the dark. */
        int pane() { return light ? a(0xFFFFFFFF, .72f) : a(ink, .06f); }
        int chip() { return light ? a(0xFFFFFFFF, .86f) : a(ink, .09f); }
        int edge() { return light ? a(0xFFFFFFFF, .9f) : a(ink, .1f); }
        /** The dock's bar (always the deep one) and its button (always the light one), as the app's. */
        int deep() { return light ? pop : popInk; }
        int cream() { return light ? popInk : pop; }
        /** A house colour; in a season's look, white with a share of the season's colour instead. */
        int tint(int house, float share) { return ssn.isEmpty() ? house : blend(0xFFFFFFFF, acc, share); }
        /** What a dark tile starts from: the house's brown, or the season's own ground. */
        int ground() { return ssn.isEmpty() ? 0xFF2A211B : bg1; }
        /** An icon on a disc: the deep colour with the accent icon (light), the accent with a deep icon (dark). */
        int discBg() { return light ? pop : acc; }
        int discInk() { return light ? acc : popInk; }
        /** The main button: espresso with cream text (light), cream with espresso text (dark), its icon on an accent disc. */
        int btn() { return pop; }
        int btnInk() { return popInk; }

        static Theme of(String json) { return of(json, false); }

        /** The look for the phone's light (night false) or dark mode: one of the pair when both were sent. */
        static Theme of(String json, boolean night) {
            Theme t = new Theme();
            try {
                JSONObject o = new JSONObject(json == null || json.isEmpty() ? "{}" : json);
                JSONObject pair = o.optJSONObject(night ? "d" : "l");
                if (pair != null && o.has("l") && o.has("d")) { o = pair; t.dual = true; }
                JSONArray bg = o.optJSONArray("bg");
                if (bg != null && bg.length() >= 3) { t.bg0 = col(bg.optString(0), t.bg0); t.bg1 = col(bg.optString(1), t.bg1); t.bg2 = col(bg.optString(2), t.bg2); }
                t.glow = col(o.optString("glow"), t.glow);
                t.acc = col(o.optString("acc"), t.acc);
                t.ink = col(o.optString("ink"), t.ink);
                t.light = o.optBoolean("light", false);
                t.sv = col(o.optString("sv"), t.sv);
                t.pop = col(o.optString("pop"), t.light ? t.sv : 0xFFF1E7DA);
                t.popInk = col(o.optString("popInk"), t.light ? 0xFFF5EDE2 : 0xFF16110E);
                t.ssn = o.optString("ssn", "");
                t.band = col(o.optString("band"), 0);
            } catch (Exception ignored) { }
            return t;
        }
    }

    /** What a widget draws with a look (its whole picture). */
    interface Draw { Bitmap draw(Theme t); }

    /**
     * A widget's picture in the look the app sent: when it sent a light and a dark one (the app follows the phone), on
     * Android 12 and later both, and the phone shows the one for its mode, switching by itself; else the one for now.
     * Returns the look drawn for now (for the colours of anything else in the widget).
     */
    static Theme art(Context ctx, android.widget.RemoteViews v, int id, String json, Draw d) {
        boolean night = NotifViews.night(ctx);
        Theme now = Theme.of(json, night);
        try {
            if (now.dual && Build.VERSION.SDK_INT >= 31) {
                Theme day = night ? Theme.of(json, false) : now, dark = night ? now : Theme.of(json, true);
                v.setIcon(id, "setImageIcon", android.graphics.drawable.Icon.createWithBitmap(d.draw(day)), android.graphics.drawable.Icon.createWithBitmap(d.draw(dark)));
            } else v.setImageViewBitmap(id, d.draw(now));
        } catch (Exception ignored) { }
        return now;
    }

    static int col(String hex, int fallback) { return NotifViews.color(hex, fallback); }

    static int a(int c, float alpha) { return (Math.round(Color.alpha(c) * alpha) << 24) | (c & 0xFFFFFF); }

    /** The app's typeface, Albert Sans, at three weights (from res/font); the system's before Android 8. */
    private static android.content.res.Resources RES;
    private static final Typeface[] FACES = new Typeface[3];

    static Typeface face(int weight) {
        int k = weight >= 800 ? 2 : weight >= 600 ? 1 : 0;
        if (RES != null && Build.VERSION.SDK_INT >= 26) {
            try {
                if (FACES[k] == null) FACES[k] = RES.getFont(k == 2 ? R.font.albert_heavy : k == 1 ? R.font.albert_bold : R.font.albert_medium);
                return FACES[k];
            } catch (Exception ignored) { }
        }
        if (Build.VERSION.SDK_INT >= 28) return Typeface.create(Typeface.DEFAULT, weight, false);
        return Typeface.create("sans-serif", weight >= 600 ? Typeface.BOLD : Typeface.NORMAL);
    }

    /** A coffee for a picture: what its row shows. */
    static final class Bag {
        String id = "", title = "", sub = "", roastDate = "", win = "", photo = "";
        float rating = 0;
        int g = -1, bag = 0, rc = 0xFF8A5A3B;

        static Bag of(JSONObject o) {
            Bag b = new Bag();
            b.id = o.optString("id", "");
            b.title = o.optString("title", "");
            b.sub = o.optString("sub", "");
            b.roastDate = o.optString("roastDate", "");
            b.win = o.optString("win", "");
            b.photo = o.optString("ph", "");
            b.rating = (float) o.optDouble("rating", 0);
            b.g = o.optInt("g", -1);
            b.bag = o.optInt("bag", 0);
            b.rc = col(o.optString("rc", ""), 0xFF8A5A3B);
            return b;
        }
    }

    /** The scale (pixels per dp) for a picture of w × h dp: the screen's, held to about 1.6 million pixels. */
    static float scale(Context ctx, float w, float h) {
        float d = ctx.getResources().getDisplayMetrics().density;
        return Math.max(1f, Math.min(d, (float) Math.sqrt(1.6e6 / Math.max(1f, w * h))));
    }

    // ---------- The pieces, in dp (the canvas is scaled) ----------

    static void background(Canvas c, Theme t, float w, float h) {
        // One flat colour, the app's page (light) or card (dark), with a fine edge: no gradient, no glow.
        RectF r = new RectF(0, 0, w, h);
        float rad = 24;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(t.bg1);
        c.drawRoundRect(r, rad, rad, p);
        Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
        e.setStyle(Paint.Style.STROKE);
        e.setStrokeWidth(1);
        e.setColor(t.light ? a(t.ink, .06f) : a(t.ink, .08f));
        c.drawRoundRect(new RectF(.5f, .5f, w - .5f, h - .5f), rad, rad, e);
    }

    /** The app's bean mark. */
    static void bean(Canvas c, float cx, float cy, float s, int fill, int crease) {
        c.save();
        c.translate(cx, cy);
        c.rotate(-38);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(fill);
        c.drawOval(new RectF(-s * .36f, -s * .5f, s * .36f, s * .5f), p);
        Path cr = new Path();
        cr.moveTo(s * .02f, -s * .5f);
        cr.cubicTo(-s * .16f, -s * .2f, s * .16f, 0, 0, s * .18f);
        cr.cubicTo(-s * .1f, s * .32f, s * .06f, s * .42f, s * .02f, s * .5f);
        Paint l = new Paint(Paint.ANTI_ALIAS_FLAG);
        l.setStyle(Paint.Style.STROKE);
        l.setStrokeWidth(s * .07f);
        l.setColor(crease);
        c.drawPath(cr, l);
        c.restore();
    }

    /** The heading, as the app's section titles: the bean on a disc, the name in sentence case, something on the right. */
    static void head(Canvas c, Theme t, float w, String label, String right) {
        float cy = PAD + 8, r0 = 12;
        Paint d = new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean ssn = !t.ssn.isEmpty() && t.band != 0;
        d.setColor(ssn ? t.band : t.discBg());
        c.drawCircle(PAD + r0, cy, r0, d);
        // In the Seasons look, the season's own mark on its colour (as the app's season banner); else the bean.
        if (ssn) seasonMark(c, t.ssn, PAD + r0, cy, r0, 0xFFFFFFFF);
        else bean(c, PAD + r0, cy, 12, t.discInk(), t.discBg());
        Paint p = text(t.ink, 14, 800);
        Paint.FontMetrics fm = p.getFontMetrics();
        float tx = PAD + 2 * r0 + 9, by = cy - (fm.ascent + fm.descent) / 2;
        String lab = fit(p, label, w - PAD - tx);
        c.drawText(lab, tx, by, p);
        if (right != null && !right.isEmpty()) {
            Paint r = text(t.muted(), 12, 600);
            r.setTextAlign(Paint.Align.RIGHT);
            // What's on the right gives way to the label: cut to the room left beside it.
            float room = w - PAD - (tx + p.measureText(lab) + 12);
            if (room > 24) c.drawText(fit(r, right, room), w - PAD, by, r);
        }
    }

    /** A season's mark in a disc of radius r: a snowflake, a sprout, the sun or a falling leaf. */
    static void seasonMark(Canvas c, String ssn, float cx, float cy, float r, int ink) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(ink);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setStrokeWidth(Math.max(1.4f, r * .13f));
        p.setStyle(Paint.Style.STROKE);
        float s = r * .58f;
        switch (ssn) {
            case "winter":
                for (int i = 0; i < 3; i++) {
                    c.save();
                    c.rotate(i * 60, cx, cy);
                    c.drawLine(cx, cy - s, cx, cy + s, p);
                    for (int e = -1; e <= 1; e += 2) {
                        float ey = cy + e * s * .62f;
                        c.drawLine(cx, ey, cx - s * .26f, ey - e * s * .26f, p);
                        c.drawLine(cx, ey, cx + s * .26f, ey - e * s * .26f, p);
                    }
                    c.restore();
                }
                break;
            case "spring": {
                c.drawLine(cx, cy + s, cx, cy - s * .1f, p);
                p.setStyle(Paint.Style.FILL);
                for (int e = -1; e <= 1; e += 2) {
                    c.save();
                    c.rotate(e * 42, cx, cy - s * .1f);
                    c.drawOval(new RectF(cx - s * .26f, cy - s * .1f - s * .82f, cx + s * .26f, cy - s * .1f), p);
                    c.restore();
                }
                break;
            }
            case "summer": {
                p.setStyle(Paint.Style.FILL);
                c.drawCircle(cx, cy, s * .42f, p);
                p.setStyle(Paint.Style.STROKE);
                for (int i = 0; i < 8; i++) {
                    double an = Math.PI / 4 * i;
                    float cs = (float) Math.cos(an), sn = (float) Math.sin(an);
                    c.drawLine(cx + cs * s * .68f, cy + sn * s * .68f, cx + cs * s * .98f, cy + sn * s * .98f, p);
                }
                break;
            }
            default: {
                c.save();
                c.rotate(-38, cx, cy);
                Path l = new Path();
                l.moveTo(cx, cy - s);
                l.quadTo(cx + s * .78f, cy - s * .1f, cx, cy + s * .78f);
                l.quadTo(cx - s * .78f, cy - s * .1f, cx, cy - s);
                l.close();
                p.setStyle(Paint.Style.FILL);
                c.drawPath(l, p);
                p.setStyle(Paint.Style.STROKE);
                p.setStrokeWidth(Math.max(1.2f, r * .1f));
                c.drawLine(cx, cy + s * .7f, cx, cy + s * 1.02f, p);
                c.restore();
            }
        }
    }

    static void rule(Canvas c, Theme t, float x0, float y, float x1) {
        Paint l = new Paint(Paint.ANTI_ALIAS_FLAG);
        l.setColor(a(t.ink, .08f));
        c.drawRect(x0, y, x1, y + 1, l);
    }

    static Paint text(int color, float size, int weight) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.SUBPIXEL_TEXT_FLAG);
        p.setColor(color);
        p.setTextSize(size);
        p.setTypeface(face(weight));
        return p;
    }

    /** One line that fits the width, ending in "…" when cut. */
    static String fit(Paint p, String s, float w) {
        if (s == null) return "";
        if (p.measureText(s) <= w) return s;
        String x = s;
        while (x.length() > 1 && p.measureText(x + "…") > w) x = x.substring(0, x.length() - 1);
        return x.trim() + "…";
    }

    /**
     * The whole of a name in the room given: from the largest size down, the first that fits it in full on up to the
     * lines the height allows (never cut while a smaller size, no smaller than `min`, would show it all). Returns the
     * lines; the paint is left at the size chosen.
     */
    static String[] whole(Paint p, String s, float w, float maxH, float max, float min, int maxLines) {
        String[] best = null;
        for (float z = max; z >= min - .01f; z -= 1) {
            p.setTextSize(z);
            Paint.FontMetrics fm = p.getFontMetrics();
            int lines = Math.max(1, Math.min(maxLines, (int) (maxH / (fm.descent - fm.ascent))));
            String[] ls = wrap(p, s, w, lines);
            best = ls;
            if (!ls[ls.length - 1].endsWith("…")) return ls;
        }
        return best;
    }

    /** Roastery and origin, whole: both when they fit, the roastery alone when not, nothing rather than a cut line. */
    static String meta(Paint p, String sub, float w) {
        if (sub == null || sub.isEmpty() || p.measureText(sub) <= w) return sub == null ? "" : sub;
        String first = sub.split(" · ")[0];
        return p.measureText(first) <= w ? first : "";
    }

    /** Up to `max` lines that fit the width (the last cut with "…"). */
    static String[] wrap(Paint p, String s, float w, int max) {
        String[] words = (s == null ? "" : s.trim()).split("\\s+");
        java.util.ArrayList<String> out = new java.util.ArrayList<>();
        String cur = "";
        int i = 0;
        for (; i < words.length; i++) {
            String tryL = cur.isEmpty() ? words[i] : cur + " " + words[i];
            if (p.measureText(tryL) <= w || cur.isEmpty()) cur = tryL;
            else { out.add(cur); cur = words[i]; if (out.size() == max) break; }
        }
        if (out.size() < max && !cur.isEmpty()) { out.add(cur); i = words.length; }
        if (out.size() == max && i < words.length) out.set(max - 1, fit(p, out.get(max - 1) + " " + words[i], w));
        for (int k = 0; k < out.size(); k++) out.set(k, fit(p, out.get(k), w));
        return out.toArray(new String[0]);
    }

    /** A soft panel with a fine edge, as on the cards. */
    static void pane(Canvas c, Theme t, RectF r, float rad) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(t.pane());
        c.drawRoundRect(r, rad, rad, p);
        Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
        e.setStyle(Paint.Style.STROKE);
        e.setStrokeWidth(1);
        e.setColor(t.edge());
        c.drawRoundRect(r, rad, rad, e);
    }

    /** The counts as pills: the figure in the accent, the word after it. Returns how many fitted. */
    static int pills(Canvas c, Theme t, float x, float y, float maxX, String[][] list) {
        float h = 24, px = x;
        int n = 0;
        for (String[] it : list) {
            // A frosted pill: the figure on a small disc in the deep colour, the word beside it.
            Paint v = text(t.discInk(), 11.5f, 800), l = text(t.ink, 12, 700);
            float dz = h - 6, vw = Math.max(dz, v.measureText(it[0]) + 10), lw = l.measureText(it[1]), w = 3 + vw + 6 + lw + 10;
            if (px + w > maxX) break;
            RectF r = new RectF(px, y, px + w, y + h);
            Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
            f.setColor(t.chip());
            c.drawRoundRect(r, h / 2, h / 2, f);
            Paint s = new Paint(Paint.ANTI_ALIAS_FLAG);
            s.setStyle(Paint.Style.STROKE);
            s.setStrokeWidth(1);
            s.setColor(t.edge());
            c.drawRoundRect(r, h / 2, h / 2, s);
            Paint dsc = new Paint(Paint.ANTI_ALIAS_FLAG);
            dsc.setColor(t.discBg());
            c.drawRoundRect(new RectF(px + 3, y + 3, px + 3 + vw, y + h - 3), dz / 2, dz / 2, dsc);
            Paint.FontMetrics fv = v.getFontMetrics(), fl = l.getFontMetrics();
            v.setTextAlign(Paint.Align.CENTER);
            c.drawText(it[0], px + 3 + vw / 2, y + h / 2 - (fv.ascent + fv.descent) / 2, v);
            c.drawText(it[1], px + 3 + vw + 6, y + h / 2 - (fl.ascent + fl.descent) / 2, l);
            px += w + 6;
            n++;
        }
        return n;
    }

    /** A coffee's picture: its photo cropped square, or a tile in the card's colours with the bean mark. */
    /**
     * A coffee without a photo, as the app draws it: a latte from above on its saucer (cream rings, the cup's rim and the
     * crema tinted with the coffee's region colour, a heart in the foam), centred at (cx, cy) with radius r.
     */
    static void latte(Canvas c, Theme t, float cx, float cy, float r, int rc) {
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        float k = r / 47f;
        p.setColor(t.tint(0xFFF3ECE2, .14f)); c.drawCircle(cx, cy, 47 * k, p);
        p.setColor(t.tint(0xFFE6DCCE, .24f)); c.drawCircle(cx, cy, 39 * k, p);
        p.setColor(t.tint(0xFFFBF7F1, .05f)); c.drawCircle(cx, cy, 33 * k, p);
        p.setColor(blend(rc, 0xFF4A2A16, .65f)); c.drawCircle(cx, cy, 27.5f * k, p);
        p.setColor(blend(rc, 0xFFB5773F, .8f)); c.drawCircle(cx, cy, 24.5f * k, p);
        p.setColor(t.tint(0xFFF6E9D6, .12f));
        android.graphics.Path h = new android.graphics.Path();
        float x = cx - 50 * k, y = cy - 50 * k;
        h.moveTo(x + 50 * k, y + 66 * k);
        h.cubicTo(x + 41 * k, y + 60 * k, x + 35 * k, y + 54.5f * k, x + 35 * k, y + 47.8f * k);
        h.cubicTo(x + 35 * k, y + 43.2f * k, x + 38.5f * k, y + 39.8f * k, x + 42.6f * k, y + 39.8f * k);
        h.cubicTo(x + 45.8f * k, y + 39.8f * k, x + 48.2f * k, y + 41.7f * k, x + 50 * k, y + 44.4f * k);
        h.cubicTo(x + 51.8f * k, y + 41.7f * k, x + 54.2f * k, y + 39.8f * k, x + 57.4f * k, y + 39.8f * k);
        h.cubicTo(x + 61.5f * k, y + 39.8f * k, x + 65 * k, y + 43.2f * k, x + 65 * k, y + 47.8f * k);
        h.cubicTo(x + 65 * k, y + 54.5f * k, x + 59 * k, y + 60 * k, x + 50 * k, y + 66 * k);
        h.close();
        c.drawPath(h, p);
    }

    /** The freshness as a dot with a light ring, for a photo's corner. */
    static void freshDot(Canvas c, Theme t, Bag b, float cx, float cy, float r) {
        int[] f = fresh(b);
        if (f[0] < 0) return;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setColor(t.light ? 0xFFFFFFFF : t.bg1);
        c.drawCircle(cx, cy, r + Math.max(1.5f, r * .3f), p);
        p.setColor(FRESH[f[0]]);
        c.drawCircle(cx, cy, r, p);
    }

    static void pic(Canvas c, Context ctx, Theme t, Bag b, float x, float y, float s, float scale) {
        RectF r = new RectF(x, y, x + s, y + s);
        float rad = s * .22f;
        Bitmap src = decode(b.photo);
        if (src != null) {
            int m = Math.min(src.getWidth(), src.getHeight());
            Bitmap sq = Bitmap.createBitmap(src, (src.getWidth() - m) / 2, (src.getHeight() - m) / 2, m, m);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
            BitmapShader sh = new BitmapShader(sq, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            android.graphics.Matrix mx = new android.graphics.Matrix();
            mx.setScale(s / m, s / m);
            mx.postTranslate(x, y);
            sh.setLocalMatrix(mx);
            p.setShader(sh);
            c.drawRoundRect(r, rad, rad, p);
        } else {
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
            p.setColor(t.light ? blend(0xFFFFFFFF, b.rc, .14f) : blend(t.ground(), b.rc, .3f));
            c.drawRoundRect(r, rad, rad, p);
            latte(c, t, x + s / 2, y + s / 2, s * .42f, b.rc);
        }
        Paint e = new Paint(Paint.ANTI_ALIAS_FLAG);
        e.setStyle(Paint.Style.STROKE);
        e.setStrokeWidth(1);
        e.setColor(t.edge());
        c.drawRoundRect(r, rad, rad, e);
    }

    static int blend(int a, int b, float f) {
        return Color.rgb(Math.round(Color.red(a) + (Color.red(b) - Color.red(a)) * f), Math.round(Color.green(a) + (Color.green(b) - Color.green(a)) * f),
            Math.round(Color.blue(a) + (Color.blue(b) - Color.blue(a)) * f));
    }

    static Bitmap decode(String dataUrl) {
        if (dataUrl == null || dataUrl.isEmpty()) return null;
        try {
            int i = dataUrl.indexOf(',');
            byte[] b = android.util.Base64.decode(i >= 0 ? dataUrl.substring(i + 1) : dataUrl, android.util.Base64.DEFAULT);
            return android.graphics.BitmapFactory.decodeByteArray(b, 0, b.length);
        } catch (Exception e) { return null; }
    }

    /** Today's freshness: [stage (-1 without a roast date), day]. */
    static int[] fresh(Bag b) {
        int d = BrewWidget.daysSince(b.roastDate);
        return new int[] {BrewWidget.stage(d, BrewWidget.window(b.win)), d};
    }

    /** The freshness tag: a pill tinted in the stage's colour with its dot, "Day 12 · At its peak". Returns its width. */
    static float tag(Canvas c, Theme t, Bag b, float x, float y, float h, float maxW) {
        int[] f = fresh(b);
        String s = f[0] < 0 ? "No roast date" : "Day " + f[1] + " · " + BrewWidget.STAGES[f[0]];
        int fc = f[0] < 0 ? a(t.ink, .4f) : FRESH[f[0]];
        Paint tx = text(t.ink, h * .48f, 700);
        // Too long for the room: the stage's short word ("Day 14 · Peak") before cutting anything.
        if (f[0] >= 0 && tx.measureText(s) + h * 1.35f > maxW) s = "Day " + f[1] + " · " + SHORT[f[0]];
        float dotX = h * .5f, w = Math.min(maxW, tx.measureText(s) + h * 1.35f);
        s = fit(tx, s, w - h * 1.35f);
        RectF r = new RectF(x, y, x + w, y + h);
        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        bg.setColor(t.light ? blend(0xFFFFFFFF, fc, .2f) : a(fc, .2f));
        c.drawRoundRect(r, h / 2, h / 2, bg);
        Paint dot = new Paint(Paint.ANTI_ALIAS_FLAG);
        dot.setColor(fc);
        c.drawCircle(x + dotX, y + h / 2, h * .16f, dot);
        Paint.FontMetrics fm = tx.getFontMetrics();
        c.drawText(s, x + h * .9f, y + h / 2 - (fm.ascent + fm.descent) / 2, tx);
        return w;
    }

    /** Your rating as five beans (halves allowed), as on the cards. Returns the width. */
    static float rating(Canvas c, Theme t, float v, float x, float cy, float s) {
        for (int i = 1; i <= 5; i++) {
            float cx = x + (i - 1) * s * 1.18f + s / 2;
            float f = v >= i ? 1 : v >= i - .5f ? .5f : 0;
            bean(c, cx, cy, s, a(t.ink, .16f), 0);
            if (f > 0) {
                c.save();
                if (f < 1) c.clipRect(cx - s, cy - s, cx, cy + s);
                bean(c, cx, cy, s, t.acc, a(t.bg1, .6f));
                c.restore();
            }
        }
        return 5 * s * 1.18f;
    }

    /** The ring for what's left in the bag, the grams in its middle. */
    static void ring(Canvas c, Theme t, float cx, float cy, float r, int g, int bag) {
        float pc = bag > 0 ? Math.max(0, Math.min(1, g / (float) bag)) : 0;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeCap(Paint.Cap.ROUND);
        p.setStrokeWidth(Math.max(3, r * .17f));
        p.setColor(a(t.ink, t.light ? .1f : .12f));
        RectF o = new RectF(cx - r, cy - r, cx + r, cy + r);
        c.drawArc(o, 0, 360, false, p);
        if (pc > 0) { p.setColor(t.acc); c.drawArc(o, -90, 360 * pc, false, p); }
        Paint n = text(t.ink, r * .5f, 800), u = text(t.muted(), r * .32f, 700);
        String gs = String.valueOf(g);
        float nw = n.measureText(gs), uw = u.measureText(" g"), x0 = cx - (nw + uw) / 2, by = cy + r * .17f;
        c.drawText(gs, x0, by, n);
        c.drawText(" g", x0 + nw, by, u);
    }

    /** The round log button: a cup with a plus, on the card's chip colour. */
    static void logButton(Context ctx, Canvas c, Theme t, float cx, float cy, float r) {
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        f.setColor(t.discBg());
        c.drawCircle(cx, cy, r, f);
        Drawable d = ctx.getDrawable(R.drawable.wic_log);
        if (d != null) {
            d = d.mutate();
            d.setColorFilter(new PorterDuffColorFilter(t.discInk(), PorterDuff.Mode.SRC_IN));
            int z = Math.round(r * 1.1f);
            d.setBounds(Math.round(cx - z / 2f), Math.round(cy - z / 2f), Math.round(cx + z / 2f), Math.round(cy + z / 2f));
            d.draw(c);
        }
    }

    static String today() { return new SimpleDateFormat("d MMM", Locale.getDefault()).format(new Date()); }

    static Bitmap canvas(Context ctx, float w, float h, Canvas[] out) {
        if (RES == null) RES = ctx.getResources();
        float k = scale(ctx, w, h);
        Bitmap bm = Bitmap.createBitmap(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), Bitmap.Config.ARGB_8888);
        Canvas c = new Canvas(bm);
        c.scale(k, k);
        out[0] = c;
        return bm;
    }

    /** The colour for text on a button in the accent: the card's deep tone on a light accent, white on a deep one. */
    static int onAcc(Theme t) { return t.light ? t.pop : t.popInk; }

    // ---------- The app's newer pieces ----------

    /** A coffee's photo in a round disc with a thick frosted ring, as at the top of a coffee's page. */
    static void disc(Canvas c, Context ctx, Theme t, Bag b, float cx, float cy, float r) {
        Paint ring = new Paint(Paint.ANTI_ALIAS_FLAG);
        ring.setColor(t.light ? 0xFFFFFFFF : a(t.ink, .1f));
        c.drawCircle(cx, cy, r, ring);
        float ir = r - Math.max(4, r * .1f);
        Bitmap src = decode(b == null ? "" : b.photo);
        if (src != null) {
            int m = Math.min(src.getWidth(), src.getHeight());
            Bitmap sq = Bitmap.createBitmap(src, (src.getWidth() - m) / 2, (src.getHeight() - m) / 2, m, m);
            Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
            BitmapShader sh = new BitmapShader(sq, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP);
            android.graphics.Matrix mx = new android.graphics.Matrix();
            mx.setScale(2 * ir / m, 2 * ir / m);
            mx.postTranslate(cx - ir, cy - ir);
            sh.setLocalMatrix(mx);
            p.setShader(sh);
            c.drawCircle(cx, cy, ir, p);
        } else {
            if (b == null) {
                Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
                p.setColor(t.discBg());
                c.drawCircle(cx, cy, ir, p);
                bean(c, cx, cy, ir * .8f, t.discInk(), t.discBg());
            } else latte(c, t, cx, cy, ir, b.rc);
        }
    }

    /** The freshness as the app's dark pill: its coloured dot and "Peak · day 16". Returns its width. */
    static float freshPill(Canvas c, Theme t, Bag b, float x, float y, float h, float maxW) {
        int[] f = fresh(b);
        String s = f[0] < 0 ? "No roast date" : BrewWidget.STAGES[f[0]] + " · day " + f[1];
        int fc = FRESH[Math.max(0, f[0])];
        Paint tx = text(t.btnInk(), h * .5f, 800);
        // Too long for the room: the stage's short word, then that word alone, before cutting anything.
        if (f[0] >= 0 && tx.measureText(s) + h * 1.3f > maxW) s = SHORT[f[0]] + " · day " + f[1];
        if (f[0] >= 0 && tx.measureText(s) + h * 1.3f > maxW) s = SHORT[f[0]];
        float w = Math.min(maxW, (float) Math.ceil(tx.measureText(s) + h * 1.3f + 1));
        s = fit(tx, s, w - h * 1.3f + .5f);
        Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        bg.setColor(t.btn());
        c.drawRoundRect(new RectF(x, y, x + w, y + h), h / 2, h / 2, bg);
        Paint dot = new Paint(Paint.ANTI_ALIAS_FLAG);
        dot.setColor(f[0] < 0 ? a(t.btnInk(), .45f) : fc);
        c.drawCircle(x + h * .5f, y + h / 2, h * .17f, dot);
        Paint.FontMetrics fm = tx.getFontMetrics();
        c.drawText(s, x + h * .85f, y + h / 2 - (fm.ascent + fm.descent) / 2, tx);
        return w;
    }

    /** The freshness as a quiet line: its coloured dot, then "At its peak · day 16" (shorter if needed). Returns its width. */
    static float freshLine(Canvas c, Theme t, Bag b, float x, float cy, float size, float maxW, String after) {
        int[] f = fresh(b);
        Paint tx = text(t.muted(), size, 600);
        String s = f[0] < 0 ? "No roast date" : BrewWidget.STAGES[f[0]] + " · day " + f[1];
        if (f[0] >= 0 && tx.measureText(s) + size > maxW) s = SHORT[f[0]] + " · day " + f[1];
        if (f[0] >= 0 && tx.measureText(s) + size > maxW) s = SHORT[f[0]];
        if (after != null && !after.isEmpty() && tx.measureText(s + " · " + after) + size <= maxW) s = s + " · " + after;
        Paint dot = new Paint(Paint.ANTI_ALIAS_FLAG);
        dot.setColor(f[0] < 0 ? a(t.ink, .3f) : FRESH[f[0]]);
        float r = size * .3f;
        c.drawCircle(x + r, cy, r, dot);
        Paint.FontMetrics fm = tx.getFontMetrics();
        String fs = fit(tx, s, maxW - 2 * r - 6);
        c.drawText(fs, x + 2 * r + 6, cy - (fm.ascent + fm.descent) / 2, tx);
        return 2 * r + 6 + tx.measureText(fs);
    }

    /** A frosted tile (the app's glass card): a soft fill and a fine light edge. */
    static void tile(Canvas c, Theme t, RectF r, float rad) { pane(c, t, r, rad); }

    /** A cup with a plus, the log icon, on a disc. */
    static void logDisc(Context ctx, Canvas c, Theme t, float cx, float cy, float r, int fill, int ink) {
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        f.setColor(fill);
        c.drawCircle(cx, cy, r, f);
        Drawable d = ctx.getDrawable(R.drawable.wic_log);
        if (d != null) {
            d = d.mutate();
            d.setColorFilter(new PorterDuffColorFilter(ink, PorterDuff.Mode.SRC_IN));
            int z = Math.round(r * 1.1f);
            d.setBounds(Math.round(cx - z / 2f), Math.round(cy - z / 2f), Math.round(cx + z / 2f), Math.round(cy + z / 2f));
            d.draw(c);
        }
    }

    // ---------- Drinking now ----------

    /** The dock along the foot of Drinking now (dp): its height and the room left over it. */
    static final float DOCK = 48;

    /** Whether Drinking now has its dock (and the round log button otherwise): the dock from 150dp tall. */
    static boolean docked(float h) { return h >= 150; }

    /**
     * One coffee, as its page opens: its photo in a ringed disc, the freshness as a dark pill, the name large, roastery
     * and origin, your rating; along the foot (150dp and taller) a dock as on the coffee's page: "Log a brew" on a cream
     * button with its icon on an accent disc, and what's left in the bag as a small ring. Shorter, a round log button at
     * the top right; under 100dp, just the disc, the name and the freshness.
     */
    static Bitmap drinking(Context ctx, Theme t, Bag b, float w, float h) {
        Canvas[] cc = new Canvas[1];
        Bitmap bm = canvas(ctx, w, h, cc);
        Canvas c = cc[0];
        background(c, t, w, h);
        boolean compact = h < 100, dock = docked(h) && b != null;
        float pad = compact ? 12 : PAD, top = pad, bottom = h - pad - (dock ? DOCK + 10 : 0);
        if (b == null) {
            Paint n = text(t.ink, compact ? 15 : 19, 800), m = text(t.muted(), 13, 600);
            float r = Math.min((h - 2 * pad) / 2, 34), cy = h / 2;
            disc(c, ctx, t, null, pad + r, cy, r);
            float tx = pad + 2 * r + 14;
            c.drawText(fit(n, "Nothing on your shelf", w - tx - pad), tx, cy - 2, n);
            c.drawText(fit(m, "Add the bag you're drinking", w - tx - pad), tx, cy + 17, m);
            return bm;
        }
        // The smallest (narrow) size: the coffee's photo alone, in its ringed disc, filling the widget.
        if (w < 170) {
            float r = Math.min(w, h) / 2 - 8;
            disc(c, ctx, t, b, w / 2, h / 2, r);
            return bm;
        }
        boolean roundLog = !compact && !dock;
        float bodyH = bottom - top, r = Math.min(bodyH / 2, Math.min(w * (w < 300 ? .13f : .17f), 58));
        float cx = pad + r, cy = top + bodyH / 2;
        disc(c, ctx, t, b, cx, cy, r);
        // The text takes the width to the edge; only the freshness pill gives way to the round log button beside it.
        float tx = cx + r + (w < 300 ? 12 : 16), tw = w - pad - tx, pillW = tw - (roundLog ? 40 : 0);
        if (roundLog) logDisc(ctx, c, t, w - PAD - 15, PAD + 8, 15, t.discBg(), t.discInk());
        Paint name = text(t.ink, 19, 800), meta = text(t.muted(), compact ? 11.5f : 13, 600);
        float pillH = compact ? 18 : 24;
        String sub = compact ? "" : meta(meta, b.sub, tw);
        boolean metaOn = !compact && !sub.isEmpty();
        // The whole name, as large as fits: up to three lines, the roastery line giving way first if it needs the room.
        float room = bodyH - pillH - 8 - (metaOn ? 19 : 0);
        String[] lines = whole(name, b.title, tw, compact ? (bodyH - pillH - 4) : room, compact ? 15 : h >= 170 ? 21 : 19, compact ? 11.5f : 14, compact ? 2 : 3);
        if (metaOn && lines[lines.length - 1].endsWith("…")) { metaOn = false; lines = whole(name, b.title, tw, bodyH - pillH - 8, h >= 170 ? 21 : 19, 14, 3); }
        Paint.FontMetrics nf = name.getFontMetrics();
        float nameLh = (nf.descent - nf.ascent) * 1.0f;
        boolean rateOn = !compact && b.rating > 0 && bodyH - pillH - 8 - lines.length * nameLh - (metaOn ? 19 : 0) >= 20;
        float block = pillH + 8 + lines.length * nameLh + (metaOn ? 19 : 0) + (rateOn ? 20 : 0);
        float y = top + Math.max(0, (bodyH - block) / 2);
        if (compact) {
            y = top + (bodyH - (lines.length * nameLh + 4 + pillH)) / 2;
            for (String l : lines) { c.drawText(l, tx, y - nf.ascent, name); y += nameLh; }
            freshPill(c, t, b, tx, y + 4, pillH, tw);
            return bm;
        }
        freshPill(c, t, b, tx, y, pillH, pillW);
        y += pillH + 8;
        for (String l : lines) { c.drawText(l, tx, y - nf.ascent, name); y += nameLh; }
        if (metaOn) { c.drawText(sub, tx, y + 14, meta); y += 19; }
        if (rateOn) rating(c, t, b.rating, tx, y + 11, 13);
        if (dock) {
            // The dock: a deep pill holding the cream "Log a brew" button and what's left, as the coffee page's Brew it.
            RectF d = new RectF(PAD, h - PAD - DOCK, w - PAD, h - PAD);
            Paint dp = new Paint(Paint.ANTI_ALIAS_FLAG);
            dp.setColor(t.deep());
            c.drawRoundRect(d, DOCK / 2, DOCK / 2, dp);
            boolean left = b.g >= 0 && b.bag > 0;
            float gw = left ? 92 : 0;
            RectF btn = new RectF(d.left + 5, d.top + 5, d.right - 5 - gw, d.bottom - 5);
            Paint bp = new Paint(Paint.ANTI_ALIAS_FLAG);
            bp.setColor(t.cream());
            c.drawRoundRect(btn, btn.height() / 2, btn.height() / 2, bp);
            float dr = btn.height() / 2 - 4;
            logDisc(ctx, c, t, btn.left + 4 + dr, btn.centerY(), dr, t.acc, t.deep());
            Paint bt = text(t.deep(), 15, 800);
            Paint.FontMetrics bf = bt.getFontMetrics();
            c.drawText(fit(bt, "Log a brew", btn.right - 12 - (btn.left + 2 * dr + 16)), btn.left + 2 * dr + 16, btn.centerY() - (bf.ascent + bf.descent) / 2, bt);
            if (left) {
                float rr = 13, rcx = d.right - 5 - gw + 14 + rr, rcy = d.centerY();
                float pc = Math.max(0, Math.min(1, b.g / (float) b.bag));
                Paint rp = new Paint(Paint.ANTI_ALIAS_FLAG);
                rp.setStyle(Paint.Style.STROKE);
                rp.setStrokeWidth(3.5f);
                rp.setStrokeCap(Paint.Cap.ROUND);
                rp.setColor(a(t.cream(), .16f));
                RectF o = new RectF(rcx - rr, rcy - rr, rcx + rr, rcy + rr);
                c.drawArc(o, 0, 360, false, rp);
                rp.setColor(t.acc);
                if (pc > 0) c.drawArc(o, -90, 360 * pc, false, rp);
                Paint gv = text(t.cream(), 14, 800), gu = text(a(t.cream(), .62f), 10.5f, 600);
                float gx = rcx + rr + 8;
                c.drawText(b.g + " g", gx, rcy - 1, gv);
                c.drawText("left", gx, rcy + 12, gu);
            }
        }
        return bm;
    }

    // ---------- Your shelf ----------

    /** The heading tiers by height: 0 just the heading, 1 with the counts as tiles under it. */
    static int tier(float h) { return h >= 240 ? 1 : 0; }

    /** The band the count tiles take under the heading (dp), as the spacers in widget_cabinet.xml. */
    static final float STATS = 58;

    /** Where the rows start (dp from the top) for a tier: the same as the spacers in widget_cabinet.xml. */
    static float rowsTop(int tier) { return HEAD + (tier >= 1 ? STATS : 0); }

    /** How many rows fit: at least 48dp each, at most six. */
    static int fits(float paneH) { return Math.max(1, Math.min(6, (int) (paneH / 48))); }

    /**
     * How the shelf lays out at a size so that every bag shows: as rows with everything (photo, name, freshness, the log
     * button) when each gets a row of 48dp; else as cards of the photo over the name; else as the photos alone, as big
     * as the space allows. Only when even small photos can't all fit does the last tile count the rest. The widget lays
     * its tap areas from the same plan.
     */
    static final class Plan {
        int mode, cols = 1, rows, shown, more;
        boolean head, stats;
        float top, gap, side = PAD, bottom = PAD;
    }

    static Plan plan(int n, float w, float h) {
        Plan p = new Plan();
        p.head = h >= 96 && w >= 180;
        float pw = w - 2 * PAD;
        for (int st = 1; st >= 0; st--) {
            if (st == 1) continue;  // the counts are in the heading; no tiles under it
            p.stats = st == 1;
            p.top = p.head ? rowsTop(p.stats ? 1 : 0) : PAD;
            float ph = h - PAD - p.top;
            if (p.head && n > 0 && n <= 6 && ph / n >= 44) { p.mode = 0; p.rows = n; p.shown = n; return p; }
        }
        p.stats = false;
        boolean tight = w < 180 || h < 110;
        p.top = p.head ? HEAD : tight ? 10 : PAD;
        p.bottom = tight ? 10 : PAD;
        p.side = tight ? 10 : PAD;
        pw = w - 2 * p.side;
        float ph = h - p.bottom - p.top;
        if (n == 0) { p.mode = 0; return p; }
        // Cards: the photo over its name, the largest photo that keeps the name.
        float best = 0;
        int bc = 0;
        for (int cols = 1; cols <= n; cols++) {
            int rows = (n + cols - 1) / cols;
            float cw = (pw - (cols - 1) * 8f) / cols, ch = (ph - (rows - 1) * 8f) / rows, sz = Math.min(cw - 4, ch - 4 - 32);
            if (cw >= 76 && sz >= 34 && sz > best) { best = sz; bc = cols; }
        }
        if (bc > 0) { p.mode = 1; p.cols = bc; p.rows = (n + bc - 1) / bc; p.gap = 8; p.shown = n; return p; }
        // A short list in two columns: a small photo, the whole name beside it (a medium widget with many bags).
        if (p.head && pw >= 200) {
            int rows = (n + 1) / 2;
            float rh = (ph - (rows - 1) * 6f) / rows;
            if (rh >= 30) { p.mode = 3; p.cols = 2; p.rows = rows; p.gap = 6; p.shown = n; return p; }
        }
        // Photos alone.
        best = 0;
        for (int cols = 1; cols <= n; cols++) {
            int rows = (n + cols - 1) / cols;
            float sz = Math.min((pw - (cols - 1) * 6f) / cols, (ph - (rows - 1) * 6f) / rows);
            if (sz > best) { best = sz; bc = cols; }
        }
        p.mode = 2;
        p.gap = 6;
        if (best >= 18) { p.cols = bc; p.rows = (n + bc - 1) / bc; p.shown = n; return p; }
        int cols = Math.max(1, (int) ((pw + 6) / 24)), rows = Math.max(1, (int) ((ph + 6) / 24));
        p.cols = cols;
        p.rows = rows;
        p.shown = Math.max(1, cols * rows - 1);
        p.more = n - p.shown;
        return p;
    }

    /** A cell of the grid modes: its box in dp. */
    static RectF cell(Plan p, int i, float w, float h) {
        float pw = w - 2 * p.side, ph = h - p.bottom - p.top;
        float cw = (pw - (p.cols - 1) * p.gap) / p.cols, ch = (ph - (p.rows - 1) * p.gap) / p.rows;
        int r = i / p.cols, c = i % p.cols;
        // The last row, if short, sits centred.
        int inRow = Math.min(p.cols, (p.shown + (p.more > 0 ? 1 : 0)) - r * p.cols);
        float x0 = p.side + (pw - (inRow * cw + (inRow - 1) * p.gap)) / 2;
        float x = (inRow < p.cols && p.mode != 3 ? x0 : p.side) + c * (cw + p.gap), y = p.top + r * (ch + p.gap);
        return new RectF(x, y, x + cw, y + ch);
    }

    /** A bag's photo (or its bean on a disc) in a rounded square. */
    static void square(Canvas c, Context ctx, Theme t, Bag b, RectF r, float rad) { pic(c, ctx, t, b, r.left, r.top, r.width(), 1); }

    /**
     * Every bag on the shelf, at any size (see plan): the heading ("On my shelf" and today's date) and, tall enough, the
     * counts as three frosted tiles; then the bags as rows with everything, as cards (the photo, the name under it), or
     * as the photos alone.
     */
    static Bitmap shelf(Context ctx, Theme t, Bag[] bags, int[] stats, float w, float h) {
        Canvas[] cc = new Canvas[1];
        Bitmap bm = canvas(ctx, w, h, cc);
        Canvas c = cc[0];
        background(c, t, w, h);
        int n = bags.length;
        Plan pl = plan(n, w, h);
        if (pl.head) head(c, t, w, "On my shelf", n > 0 ? n + (n == 1 ? " bag" : " bags") : today());
        if (pl.stats && stats != null) {
            String[][] st = {{String.valueOf(stats[0]), stats[0] == 1 ? "bag open" : "bags open"}, {String.valueOf(stats[1]), stats[1] == 1 ? "roastery" : "roasteries"},
                {String.valueOf(stats[2]), stats[2] == 1 ? "origin" : "origins"}};
            float gap = 6, sw = (w - 2 * PAD - 2 * gap) / 3, sy = HEAD, sh = STATS - 10;
            for (int i = 0; i < 3; i++) {
                RectF r = new RectF(PAD + i * (sw + gap), sy, PAD + i * (sw + gap) + sw, sy + sh);
                tile(c, t, r, 16);
                Paint v = text(t.ink, 18, 800), l = text(t.muted(), 11, 600);
                v.setTextAlign(Paint.Align.CENTER);
                l.setTextAlign(Paint.Align.CENTER);
                c.drawText(st[i][0], r.centerX(), r.top + 22, v);
                c.drawText(fit(l, st[i][1], sw - 8), r.centerX(), r.top + 37, l);
            }
        }
        float top = pl.top, paneH = h - PAD - top;
        if (n == 0) {
            RectF pr = new RectF(PAD, top, w - PAD, h - PAD);
            tile(c, t, pr, 20);
            Paint a1 = text(t.ink, 15, 800), a2 = text(t.muted(), 12, 600);
            a1.setTextAlign(Paint.Align.CENTER);
            a2.setTextAlign(Paint.Align.CENTER);
            c.drawText(fit(a1, "No coffees here yet", w - 2 * PAD - 12), w / 2, pr.centerY() - 2, a1);
            c.drawText(fit(a2, "Tap to add the bag you're drinking", w - 2 * PAD - 12), w / 2, pr.centerY() + 16, a2);
            return bm;
        }
        if (pl.mode == 1) {
            for (int i = 0; i < n; i++) {
                RectF r = cell(pl, i, w, h);
                Paint name = text(t.ink, 12.5f, 800);
                name.setTextAlign(Paint.Align.CENTER);
                float sz = Math.min(r.width() - 4, r.height() - 4 - 32);
                // The whole name: one line if it fits, else two, smaller first (never cut short).
                String[] nl = whole(name, bags[i].title, r.width() - 4, r.height() - 4 - sz - 6, 13, 9.5f, 2);
                Paint.FontMetrics nf = name.getFontMetrics();
                float lh = nf.descent - nf.ascent, block = sz + 6 + nl.length * lh, y = r.centerY() - block / 2;
                square(c, ctx, t, bags[i], new RectF(r.centerX() - sz / 2, y, r.centerX() + sz / 2, y + sz), Math.min(14, sz * .24f));
                freshDot(c, t, bags[i], r.centerX() + sz / 2 - sz * .1f, y + sz * .1f, Math.max(3.5f, Math.min(6, sz * .09f)));
                y += sz + 6;
                for (String l : nl) { c.drawText(l, r.centerX(), y - nf.ascent, name); y += lh; }
            }
            return bm;
        }
        if (pl.mode == 3) {
            for (int i = 0; i < n; i++) {
                RectF r = cell(pl, i, w, h);
                float s = Math.min(r.height(), 40), px = r.left + (i % 2 == 1 ? 4 : 0);
                pic(c, ctx, t, bags[i], px, r.centerY() - s / 2, s, 1);
                freshDot(c, t, bags[i], px + s - s * .08f, r.centerY() - s / 2 + s * .08f, Math.max(3.5f, Math.min(5, s * .11f)));
                float tx = px + s + 8, tw = r.right - tx - 2;
                Paint name = text(t.ink, 12.5f, 800);
                String[] nl = whole(name, bags[i].title, tw, r.height(), 12.5f, 9.5f, 2);
                Paint.FontMetrics nf = name.getFontMetrics();
                float lh = nf.descent - nf.ascent, ty = r.centerY() - nl.length * lh / 2;
                for (String l : nl) { c.drawText(l, tx, ty - nf.ascent, name); ty += lh; }
            }
            return bm;
        }
        if (pl.mode == 2) {
            for (int i = 0; i < pl.shown; i++) {
                RectF r = cell(pl, i, w, h);
                float sz = Math.min(r.width(), r.height());
                RectF q = new RectF(r.centerX() - sz / 2, r.centerY() - sz / 2, r.centerX() + sz / 2, r.centerY() + sz / 2);
                square(c, ctx, t, bags[i], q, Math.min(14, sz * .24f));
                freshDot(c, t, bags[i], q.right - sz * .12f, q.top + sz * .12f, Math.max(3, Math.min(5.5f, sz * .09f)));
                // Big enough: the name along the photo's foot, on a dark band.
                if (sz >= 48) {
                    Paint nm = text(0xFFFFFFFF, Math.min(11, sz * .18f), 800);
                    nm.setTextAlign(Paint.Align.CENTER);
                    String[] nl = whole(nm, bags[i].title, sz - 6, sz * .5f, Math.min(11, sz * .19f), 8, 2);
                    // Only a whole name: one that would be cut is left to the photo (its tap opens the coffee).
                    if (nl.length == 0 || nl[nl.length - 1].endsWith("…")) continue;
                    Paint.FontMetrics nf = nm.getFontMetrics();
                    float lh = nf.descent - nf.ascent, bh = nl.length * lh + 6;
                    c.save();
                    android.graphics.Path clip = new android.graphics.Path();
                    clip.addRoundRect(q, Math.min(14, sz * .24f), Math.min(14, sz * .24f), android.graphics.Path.Direction.CW);
                    c.clipPath(clip);
                    Paint band = new Paint(Paint.ANTI_ALIAS_FLAG);
                    band.setColor(0xB31C130D);
                    c.drawRect(q.left, q.bottom - bh, q.right, q.bottom, band);
                    c.restore();
                    float ty = q.bottom - bh + 3;
                    for (String l : nl) { c.drawText(l, q.centerX(), ty - nf.ascent, nm); ty += lh; }
                }
            }
            if (pl.more > 0) {
                RectF r = cell(pl, pl.shown, w, h);
                float sz = Math.min(r.width(), r.height());
                RectF q = new RectF(r.centerX() - sz / 2, r.centerY() - sz / 2, r.centerX() + sz / 2, r.centerY() + sz / 2);
                tile(c, t, q, Math.min(14, sz * .24f));
                Paint m = text(t.ink, Math.min(13, sz * .36f), 800);
                m.setTextAlign(Paint.Align.CENTER);
                c.drawText("+" + pl.more, q.centerX(), q.centerY() - (m.getFontMetrics().ascent + m.getFontMetrics().descent) / 2, m);
            }
            return bm;
        }
        int shown = n;
        // Rows: a plain list in the card, hairlines between (no tile inside the tile): the photo, the name, the freshness
        // as a quiet line with the roastery, and a small log button at the end.
        float rowH = paneH / shown;
        for (int i = 0; i < shown; i++) {
            Bag b = bags[i];
            float ry = top + i * rowH, cy = ry + rowH / 2;
            if (i > 0) rule(c, t, PAD + 2, ry, w - PAD - 2);
            float s = Math.min(rowH - 10, 52), px = PAD + 2;
            pic(c, ctx, t, b, px, cy - s / 2, s, 1);
            float lr = Math.min(15, rowH / 2 - 6), logX = w - PAD - lr - 2;
            logDisc(ctx, c, t, logX, cy, lr, a(t.acc, t.light ? .18f : .26f), t.light ? blend(t.acc, t.ink, .4f) : blend(t.acc, t.ink, .2f));
            float tx = px + s + 12, tw = logX - lr - 10 - tx;
            Paint name = text(t.ink, 15, 800);
            String[] nl = whole(name, b.title, tw, rowH - 8 - 18, rowH >= 70 ? 16 : 15, 11, 2);
            Paint.FontMetrics nf = name.getFontMetrics();
            float nh = nf.descent - nf.ascent, block = nl.length * nh + 4 + 16, ty = cy - block / 2;
            for (String l : nl) { c.drawText(l, tx, ty - nf.ascent, name); ty += nh; }
            String ro = b.sub.contains(" · ") ? b.sub.substring(0, b.sub.indexOf(" · ")) : b.sub;
            freshLine(c, t, b, tx, ty + 4 + 8, 12, tw, ro);
        }
        return bm;
    }

}
