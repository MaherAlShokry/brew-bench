package io.github.maheralshokry.brewbench;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.os.Build;
import android.os.ParcelFileDescriptor;
import android.util.Log;
import android.webkit.WebView;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * How smooth the app is where it's really used, in Android's own WebView, on a bench full of photos: tabs, Explore's pages,
 * a coffee and a recipe, over and over (assets/speedlab.js), with one part of the app switched off at a time, and main's
 * build (www/main, put there by CI) in the same run: this build may not lose more frames than it. Desktop Chrome barely notices work that Android's WebView drops frames on, so speed is
 * judged here. Two measures: the page's own frames, and Android's (gfxinfo), which also sees the drawing. Results are in
 * the log ("SpeedLab"). The emulator draws in software: compare lines with each other, not with a phone.
 */
@RunWith(AndroidJUnit4.class)
public class SpeedLabTest {
    static final String TAG = "SpeedLab";
    private MainActivity act;

    private String js(String code) throws Exception {
        final String[] out = {null};
        final CountDownLatch done = new CountDownLatch(1);
        act.runOnUiThread(() -> {
            WebView w = act.getBridge().getWebView();
            w.evaluateJavascript("(function(){try{return " + code + "}catch(e){return 'ERR '+e.message}})()", r -> { out[0] = r; done.countDown(); });
        });
        assertTrue("the page answered", done.await(30, TimeUnit.SECONDS));
        String r = out[0];
        if (r == null || "null".equals(r)) return null;
        return r.startsWith("\"") ? new JSONArray("[" + r + "]").getString(0) : r;
    }

    private void waitFor(String cond, long ms) throws Exception {
        long t0 = System.currentTimeMillis();
        while (System.currentTimeMillis() - t0 < ms) {
            String r;
            try { r = js("!!(" + cond + ")"); } catch (AssertionError e) { r = null; }
            if ("true".equals(r)) return;
            Thread.sleep(250);
        }
        throw new AssertionError("timed out waiting for " + cond);
    }

    private static String sh(String cmd) throws Exception {
        ParcelFileDescriptor fd = InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(cmd);
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try (InputStream in = new ParcelFileDescriptor.AutoCloseInputStream(fd)) { byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); }
        return o.toString("UTF-8");
    }

    private static String asset() throws Exception {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try (InputStream in = InstrumentationRegistry.getInstrumentation().getContext().getAssets().open("speedlab.js")) { byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); }
        return o.toString("UTF-8");
    }

    /** What one line of the results adds up: the page's numbers per action, and Android's frame times. */
    private static class Sum {
        final Map<String, long[]> page = new LinkedHashMap<>();
        final TreeMap<Integer, Integer> frames = new TreeMap<>();

        void add(String json, String gfx) throws Exception {
            JSONObject o = new JSONObject(json);
            for (Iterator<String> k = o.keys(); k.hasNext(); ) {
                String n = k.next();
                JSONArray a = o.getJSONArray(n);
                long[] s = page.get(n);
                if (s == null) page.put(n, s = new long[4]);
                s[0] += a.getLong(0); s[1] += a.getLong(1); s[2] += a.getLong(2); s[3]++;
            }
            Matcher h = Pattern.compile("(?m)^HISTOGRAM: (.*)$").matcher(gfx);
            if (h.find()) {
                Matcher b = Pattern.compile("(\\d+)ms=(\\d+)").matcher(h.group(1));
                while (b.find()) { int n = Integer.parseInt(b.group(2)); if (n > 0) frames.merge(Integer.parseInt(b.group(1)), n, Integer::sum); }
            }
        }

        int pct(double p) { int all = 0, c = 0; for (int n : frames.values()) all += n; for (Map.Entry<Integer, Integer> e : frames.entrySet()) { c += e.getValue(); if (c >= all * p) return e.getKey(); } return 0; }

        /** Frame time lost per action, on average. */
        long lost() { long l = 0, n = 0; for (long[] v : page.values()) { l += v[0]; n += v[3]; } return n == 0 ? 0 : l / n; }

        String line() {
            StringBuilder s = new StringBuilder();
            for (Map.Entry<String, long[]> e : page.entrySet()) { long[] v = e.getValue(); s.append(' ').append(e.getKey()).append(' ').append(v[0] / v[3]).append('/').append(v[1] / v[3]).append('/').append(v[2] / v[3]); }
            int all = 0, late = 0; for (Map.Entry<Integer, Integer> e : frames.entrySet()) { all += e.getValue(); if (e.getKey() > 32) late += e.getValue(); }
            return "lost " + lost() + " ms an action |" + s + " | android frames " + all + ", over 32 ms " + (all == 0 ? 0 : late * 100 / all) + "%, half under " + pct(.5) + ", 90% under " + pct(.9) + ", 99% under " + pct(.99);
        }
    }

    private void run(Map<String, Sum> res, String name, String off, String what, Object arg) throws Exception {
        js("(lab.set([" + off + "]),1)");
        Thread.sleep(300);
        String pkg = act.getPackageName();
        sh("dumpsys gfxinfo " + pkg + " reset");
        js("labRun('" + what + "'," + arg + ")");
        waitFor("window.__labr", 60000);
        String r = js("window.__labr"), gfx = sh("dumpsys gfxinfo " + pkg);
        if (r == null || r.startsWith("ERR")) { Log.w(TAG, name + " " + what + ": " + r); return; }
        Sum s = res.get(name);
        if (s == null) res.put(name, s = new Sum());
        s.add(r, gfx);
        // Each run as it happens too: the emulator can go away mid-test, and the log so far is kept.
        Sum one = new Sum(); one.add(r, gfx); Log.i(TAG, "run | " + what + " | " + name + " | " + one.line());
        String why = js("window.labWhy()"); if (why != null && !why.isEmpty()) Log.i(TAG, "   slowest: " + why);
    }

    private void load(String url) throws Exception {
        js("(location.href='" + url + "',1)");
        Thread.sleep(2500);
        waitFor("window.BEANS_OK&&document.querySelector('.bottomnav [data-bn]')", 90000);
        js("((0,eval)(" + JSONObject.quote(asset()) + "),1)");
    }

    private void open(Map<String, Sum> first, String name, String url) throws Exception {
        load(url);
        // Once per build, the photos and this build's list copies of them; then a fresh start, as on a phone.
        if (!first.containsKey(name)) {
            js("labRun('photos')");
            waitFor("window.__labr", 240000);
            Log.i(TAG, name + ": coffees with photos " + js("window.__labr"));
            load(url);
        }
        Thread.sleep(4000);
        js("(document.querySelectorAll('dialog[open]').forEach(function(d){d.close()}),1)");
        js("(document.querySelector('.bottomnav [data-bn=\"dial\"]').click(),1)");
        Thread.sleep(1500);
        run(first, name, "", "tabs", 0);
        js("labRun('ready')");
        waitFor("window.__labr", 60000);
        Thread.sleep(6000);
        // Explore's pages and a coffee opened cold count as first visits: left to the first variant timed, they made it look
        // twice as slow as the others.
        run(first, name, "", "pages", "''"); run(first, name, "", "coffee", 0);
    }

    private static void scale(String v) throws Exception {
        for (String k : new String[]{"window_animation_scale", "transition_animation_scale", "animator_duration_scale"}) sh("settings put global " + k + " " + v);
    }

    @Test
    public void speed() throws Exception {
        scale("1");
        try (ActivityScenario<MainActivity> sc = ActivityScenario.launch(MainActivity.class)) {
            sc.onActivity(a -> act = a);
            // The first opening of a new version, as it happens: the scene, and how much was drawn behind it (bbHold).
            String was = "";
            for (long t0 = System.currentTimeMillis(), end = t0 + 60000; System.currentTimeMillis() < end; Thread.sleep(80)) {
                String now = js("(function(){try{var s=document.getElementById('splash'),h=document.documentElement;return [s?s.className:'gone',h.classList.contains('splashing'),matchMedia('(prefers-reduced-motion: reduce)').matches,typeof INKED==='undefined'?-1:INKED.size,typeof SHEETS_WARM==='undefined'?-1:SHEETS_WARM].join(' | ')}catch(e){return ''}})()");
                if (now == null || now.equals(was) || now.isEmpty()) continue;
                was = now;
                Log.i(TAG, "FIRST OPENING " + (System.currentTimeMillis() - t0) + " ms (page " + js("Math.round(performance.now())") + "): " + now);
                if (now.startsWith("gone") && now.contains("| false |") && !now.endsWith("| -1 | -1")) break;
            }
            waitFor("window.BEANS_OK", 90000);
            assertEquals("ok", js(AppFlowsTest.SEED));
            String[][] parts = {{"now", ""}, {"no moves", "'still'"}, {"no drawing ahead", "'idle'"}};
            Map<String, Sum> F = new LinkedHashMap<>(), T = new LinkedHashMap<>(), P = new LinkedHashMap<>(), C = new LinkedHashMap<>();
            boolean main = false;
            try (InputStream in = act.getAssets().open("public/main/index.html")) { main = true; } catch (Exception e) { Log.i(TAG, "no main build to compare with"); }
            for (int part = 0; part < 2; part++) {
                open(F, "now", "https://localhost/index.html");
                for (String[] v : parts) { run(T, v[0], v[1], "tabs", 0); run(C, v[0], v[1], "coffee", part * 2); }
                // (In one order, then the other.)
                for (int i = 0; i < parts.length; i++) { String[] v = parts[part == 0 ? i : parts.length - 1 - i]; run(P, v[0], v[1], "pages", "''"); }
                run(T, "now", "", "tabs", 0); run(C, "now", "", "coffee", part * 2 + 1);
                if (main) {
                    open(F, "MAIN", "https://localhost/main/index.html");
                    for (int i = 0; i < 2; i++) { run(T, "MAIN", "", "tabs", 0); run(C, "MAIN", "", "coffee", part * 2 + i); }
                    run(P, "MAIN", "", "pages", "''");
                }
            }
            Log.i(TAG, "Android " + Build.VERSION.SDK_INT + ", " + WebView.getCurrentWebViewPackage().versionName + ". Per action: frame time lost / longest gap / new screen up (ms)");
            for (Map.Entry<String, Sum> e : F.entrySet()) Log.i(TAG, "FIRST VISITS " + e.getKey() + ": " + e.getValue().line());
            for (Map.Entry<String, Sum> e : T.entrySet()) Log.i(TAG, "TABS " + e.getKey() + ": " + e.getValue().line());
            for (Map.Entry<String, Sum> e : P.entrySet()) Log.i(TAG, "EXPLORE PAGES " + e.getKey() + ": " + e.getValue().line());
            for (Map.Entry<String, Sum> e : C.entrySet()) Log.i(TAG, "COFFEE " + e.getKey() + ": " + e.getValue().line());
            // The guard: tabs, first visits, Explore's pages and coffees lose no more frame time here than main's do.
            if (main) for (Map<String, Sum> m : java.util.Arrays.asList(F, T, P, C)) assertTrue("no slower than main (see the SpeedLab lines in the log): " + m.get("now").line(), m.get("now").lost() <= m.get("MAIN").lost() * 1.15 + 20);
        } finally { scale("0"); }
    }
}
