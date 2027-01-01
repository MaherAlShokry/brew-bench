package io.github.maheralshokry.brewbench;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import android.graphics.Bitmap;
import android.os.Build;
import android.util.Log;
import android.webkit.WebView;
import androidx.activity.BackEventCompat;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import java.io.File;
import java.io.FileOutputStream;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.json.JSONArray;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * The app's everyday flows inside the real Android app (its WebView, its back handling), on a bench lived in for a year
 * (150 brews): the five tabs, a coffee opened and closed with Android's back, Settings > Brew log and back (no zoom-out,
 * the page where you left it), the timer waiting at the valve, and the predictive back gesture's drag and cancel.
 * Desktop Chrome hides Android-only problems (the GPU blur, the zoom on back); this runs where they happen. Each flow
 * leaves a picture in widget-shots/ (kept by CI), and how long each tab switch kept the page busy goes to the log.
 */
@RunWith(AndroidJUnit4.class)
public class AppFlowsTest {
    static final String TAG = "AppFlowsTest";
    private MainActivity act;

    /** Runs a script in the page and returns its result (JSON.stringify'd by the caller where it's an object). */
    private String js(String code) throws Exception {
        final String[] out = {null};
        final CountDownLatch done = new CountDownLatch(1);
        act.runOnUiThread(() -> {
            WebView w = act.getBridge().getWebView();
            w.evaluateJavascript("(function(){try{return " + code + "}catch(e){return 'ERR '+e.message}})()", r -> { out[0] = r; done.countDown(); });
        });
        assertTrue("the page answered", done.await(20, TimeUnit.SECONDS));
        String r = out[0];
        if (r == null || "null".equals(r)) return null;
        return r.startsWith("\"") ? new JSONArray("[" + r + "]").getString(0) : r;
    }

    private void waitFor(String cond, long ms) throws Exception {
        long t0 = System.currentTimeMillis();
        while (System.currentTimeMillis() - t0 < ms) {
            // A just-booted emulator can take over 20 s to load the page at all; keep asking until this wait's own limit.
            String r; try { r = js("!!(" + cond + ")"); } catch (AssertionError e) { r = null; }
            if ("true".equals(r)) return; Thread.sleep(300);
        }
        throw new AssertionError("timed out waiting for " + cond);
    }

    private void shot(String name) {
        try {
            Bitmap bm = InstrumentationRegistry.getInstrumentation().getUiAutomation().takeScreenshot();
            if (bm == null) return;
            File dir = new File(act.getExternalFilesDir(null), "widget-shots");
            dir.mkdirs();
            try (FileOutputStream o = new FileOutputStream(new File(dir, "flow-" + name + "-api" + Build.VERSION.SDK_INT + ".png"))) { bm.compress(Bitmap.CompressFormat.PNG, 100, o); }
        } catch (Exception e) { Log.w(TAG, "no picture: " + e); }
    }

    /** Marks where the test is in the log, so a crash (which ends the test without a message) shows which step it was. */
    private static void step(String s) { Log.i(TAG, "step: " + s); }

    private static void sh(String cmd) {
        try (java.io.InputStream in = new android.os.ParcelFileDescriptor.AutoCloseInputStream(InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand(cmd))) { while (in.read() >= 0) { } } catch (Exception e) { Log.w(TAG, cmd + ": " + e); }
    }

    /** A finger on the middle of an element (the keyboard only comes for a real tap). */
    private void tap(String sel) throws Exception {
        js("(document.querySelector('" + sel + "').scrollIntoView({block:'center'}),1)");
        // Once its sheet stands still: on a slow emulator it was still sliding up, and the tap landed on what had been below the field.
        String where = "", was;
        long t0 = System.currentTimeMillis();
        do { was = where; Thread.sleep(300); where = js("(function(){var e=document.querySelector('" + sel + "'),r=e.getBoundingClientRect();return e.closest('.dlg-pre,.dlg-mv,.closing')?'moving '+Date.now():r.left+' '+r.top})()"); } while (!where.equals(was) && System.currentTimeMillis() - t0 < 10000);
        String[] at = js("(function(){var r=document.querySelector('" + sel + "').getBoundingClientRect();return (r.left+r.width/2)/innerWidth+' '+(r.top+r.height/2)/innerHeight})()").split(" ");
        final int[] w = new int[4];
        act.runOnUiThread(() -> { android.view.View v = act.getBridge().getWebView(); int[] p = new int[2]; v.getLocationOnScreen(p); w[0] = p[0]; w[1] = p[1]; w[2] = v.getWidth(); w[3] = v.getHeight(); });
        InstrumentationRegistry.getInstrumentation().waitForIdleSync();
        sh("input tap " + Math.round(w[0] + Float.parseFloat(at[0]) * w[2]) + " " + Math.round(w[1] + Float.parseFloat(at[1]) * w[3]));
    }

    private void back() { act.runOnUiThread(() -> act.getOnBackPressedDispatcher().onBackPressed()); }

    // The bench: a few coffees and 150 brews with ratings, flavours, notes and dial-in snapshots, put in before a reload.
    static final String SEED = "(function(){var O=['ethiopia','kenya','colombia','panama','rwanda','yemen'],P=['washed','natural','honey'],B=[];"
        + "for(var i=0;i<12;i++)B.push({id:'af'+i+'x1234',name:'Lot '+(i+1),roaster:'Spirit Hub',origin:O[i%6],process:P[i%3],rating:4,shelf:i<3,img:true,flavours:'peach, jasmine, honey',bag:250});"
        + "localStorage.setItem('bb-beans',JSON.stringify(B));var L=[],now=Date.now();"
        + "for(var i=0;i<150;i++){var b=B[i%12],ts=now-(i+1)*2*864e5;L.push({id:'af'+i+'log',ts:ts,date:new Date(ts).toISOString(),coffee:b.name,settings:'Tetsu Kasuya 4:6, 15g : 250g, 93\\u00b0C',stars:2+i%4,brewer:'v60',taste:['sour','good','bitter'][i%3],"
        + "notes:i%4?'':'Sweet and clean.',fl:[['fruity.stone-fruit.peach',3],['floral.floral.jasmine',2]],snap:{b:'v60',dose:15,water:250,rec:'Tetsu Kasuya 4:6',g:'zp6',c:44,t:93,bean:{id:b.id}}})}"
        + "localStorage.setItem('bb-log',JSON.stringify(L));sessionStorage.setItem('bb-splashed','1');localStorage.setItem('bb-rodebug','1');localStorage.setItem('bb-tips','99');localStorage.setItem('bb-visits','5');return 'ok'})()";

    /** CI's emulator runs with system animations off, which the WebView reports as "reduce motion", and then the app
     *  rightly shows no drag preview. Animations go back on for this test (before the app starts, so the page sees it)
     *  and off again after. */
    private static void animScale(String v) {
        for (String k : new String[]{"window_animation_scale", "transition_animation_scale", "animator_duration_scale"}) {
            try { InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("settings put global " + k + " " + v).close(); } catch (Exception e) { Log.w(TAG, "no " + k + ": " + e); }
        }
    }

    /** Android ends a test whose app stops responding without saying where it was stuck (#476). This says it: the main
     *  thread's stack goes to the log once it hasn't answered for 2 s, and every second after. */
    private static Thread watchMain() {
        final android.os.Looper main = android.os.Looper.getMainLooper();
        final android.os.Handler h = new android.os.Handler(main);
        Thread t = new Thread(() -> {
            try {
                while (true) {
                    CountDownLatch seen = new CountDownLatch(1);
                    h.post(seen::countDown);
                    for (int s = 2; !seen.await(s == 2 ? 2 : 1, TimeUnit.SECONDS); s++) {
                        StringBuilder b = new StringBuilder("main thread stuck for " + s + " s:");
                        for (StackTraceElement e : main.getThread().getStackTrace()) b.append("\n  at ").append(e);
                        Log.w(TAG, b.toString());
                    }
                    Thread.sleep(200);
                }
            } catch (InterruptedException done) { }
        });
        t.setDaemon(true); t.start();
        return t;
    }

    @Test
    public void everydayFlows() throws Exception {
        animScale("1");
        Thread watch = watchMain();
        try { flows(); } finally { watch.interrupt(); animScale("0"); }
    }

    private void flows() throws Exception {
        try (ActivityScenario<MainActivity> sc = ActivityScenario.launch(MainActivity.class)) {
            sc.onActivity(a -> act = a);
            step("launched");
            // The screen runs at its fastest refresh (120 Hz where it has it): the window asks for the fastest mode at the
            // current resolution.
            final float[] hz = {0, -1};
            sc.onActivity(a -> {
                android.view.Display d = a.getWindowManager().getDefaultDisplay();
                android.view.Display.Mode cur = d.getMode();
                for (android.view.Display.Mode m : d.getSupportedModes()) {
                    if (m.getPhysicalWidth() == cur.getPhysicalWidth() && m.getPhysicalHeight() == cur.getPhysicalHeight()) hz[0] = Math.max(hz[0], m.getRefreshRate());
                    if (m.getModeId() == a.getWindow().getAttributes().preferredDisplayModeId) hz[1] = m.getRefreshRate();
                }
            });
            Log.i(TAG, "refresh: fastest " + hz[0] + " Hz, asked " + hz[1] + " Hz");
            assertEquals("the window asks for the screen's fastest refresh", hz[0], hz[1], 0.01f);
            waitFor("window.BEANS_OK", 60000);
            // Once the page has drawn, on Android 15+ its view votes high (or for the screen's fastest rate) while it draws:
            // the WebView's own vote is high only when it fills at least half the screen, so it must; a vote it has cast
            // must not be a low one.
            if (Build.VERSION.SDK_INT >= 35) {
                final float[] v = {0, 0};
                sc.onActivity(a -> {
                    android.view.View w = a.getBridge().getWebView();
                    android.util.DisplayMetrics dm = a.getResources().getDisplayMetrics();
                    v[0] = (float) w.getWidth() * w.getHeight() / ((float) dm.widthPixels * dm.heightPixels);
                    if (Build.VERSION.SDK_INT >= 35) v[1] = w.getRequestedFrameRate();
                });
                Log.i(TAG, "refresh: page covers " + v[0] + " of the screen, its vote " + v[1]);
                assertTrue("the page fills the screen, so the WebView votes high while it draws", v[0] >= 0.5f);
                assertTrue("the page's frame-rate vote is not a low one (" + v[1] + ")", Float.isNaN(v[1])
                    || v[1] == android.view.View.REQUESTED_FRAME_RATE_CATEGORY_HIGH || v[1] >= hz[0] - 0.5f);
            }
            assertEquals("ok", js(SEED));
            // Coffee photos as a phone keeps them (#381): a full-size photo per coffee, made on a canvas, with the list and
            // small copies the app makes once. Pop-ins on a phone are mostly pictures, so the bench needs real ones.
            step("photos");
            js("(window.__phd=0,Promise.all(JSON.parse(localStorage.getItem('bb-beans')).map(function(b,i){var c=document.createElement('canvas');c.width=1600;c.height=1200;var x=c.getContext('2d');"
                + "x.fillStyle='hsl('+(i*30)+',45%,45%)';x.fillRect(0,0,1600,1200);for(var k=0;k<900;k++){x.fillStyle='hsla('+((i*30+k*7)%360)+',50%,'+(30+k%40)+'%,.6)';x.fillRect(Math.random()*1600,Math.random()*1200,20+Math.random()*120,20+Math.random()*120)}"
                + "return BIMG.put(b.id,c.toDataURL('image/jpeg',.85)).then(function(){return BIMG.thumb(b.id)}).then(function(){return BIMG.small(b.id)})})).then(function(){__phd=1},function(e){__phd='ERR '+e}),1)");
            waitFor("window.__phd===1", 120000);
            step("seeded, reloading");
            js("(location.reload(),1)");
            Thread.sleep(1500);
            waitFor("window.BEANS_OK&&document.querySelector('main section.pgon')", 60000);
            js("(window.__errs=[],addEventListener('error',function(e){__errs.push(String(e.message))}),window.__lf=[],(function(){try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){__lf.push(e.duration)})}).observe({type:'long-animation-frame'})}catch(e){}})(),1)");
            step("reloaded, settling");
            Thread.sleep(4000);

            // Every move recorded on the screen, to be looked at frame by frame as a phone recording is (#381): the tabs
            // (first visits), a page inside Explore and back, a coffee, a recipe and Log a brew opened and closed. CI cuts
            // the recording into frames and prints them in the log; each move's time from the start is logged below.
            step("moves recorded");
            // A first run opens the tips sheet: closed first, so the moves start from the Brew page.
            js("(document.querySelectorAll('dialog[open]').forEach(function(d){d.close()}),1)");
            waitFor("!document.querySelector('dialog[open]')", 8000);
            Thread.sleep(1200);
            final long[] rec0 = {System.currentTimeMillis()};
            Thread mrec = new Thread(() -> {
                try { rec0[0] = System.currentTimeMillis(); InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("screenrecord --time-limit 60 /sdcard/Download/moves-api" + Build.VERSION.SDK_INT + ".mp4").close(); } catch (Exception e) { Log.w(TAG, "no recording: " + e); }
            });
            mrec.start();
            Thread.sleep(1500);
            String[][] moves = {
                {"tab recipes", "document.querySelector('.bottomnav [data-bn=\"recipes\"]').click()"},
                {"tab beans", "document.querySelector('.bottomnav [data-bn=\"beans\"]').click()"},
                {"tab explore", "document.querySelector('.bottomnav [data-bn=\"explore\"]').click()"},
                {"explore varieties", "document.querySelector('#explore [data-go=\"variety\"]').click()"},
                {"back", null},
                {"tab settings", "document.querySelector('.bottomnav [data-bn=\"settings\"]').click()"},
                {"tab brew", "document.querySelector('.bottomnav [data-bn=\"dial\"]').click()"},
                {"tab beans again", "document.querySelector('.bottomnav [data-bn=\"beans\"]').click()"},
                {"open a coffee", "openBean(BEANS[0].id)"},
                {"back", null},
                {"tab recipes again", "document.querySelector('.bottomnav [data-bn=\"recipes\"]').click()"},
                {"open a recipe", "openRecipe(0)"},
                {"back", null},
                {"log a brew", "openLogForm()"},
                {"back", null},
                {"tab explore again", "document.querySelector('.bottomnav [data-bn=\"explore\"]').click()"},
                {"explore origins map", "document.querySelector('#explore [data-go=\"map\"]').click()"},
                {"back", null},
                // The keyboard over a short sheet and over a full page: each comes up when its field is tapped and goes with back.
                {"a question with a number", "(window.__kb=[],window.__h0=innerHeight,window.__k0=window.bbKb,window.bbKb=function(s,m){__kb.push([s,m]);__k0(s,m)},askSheet({title:'How often have you bought it?',input:{value:2,unit:'times'}}))"},
                {"keyboard up", "tap:#ask-v"},
                {"keyboard away", "key:BACK"},
                {"back", null},
                {"log a brew for its keyboard", "openLogForm()"},
                {"keyboard up in log a brew", "tap:#l-coffee"},
                {"keyboard away in log a brew", "key:BACK"},
                {"back", null},
            };
            // (An emulator counts as having a real keyboard, so Android keeps its own away unless told.)
            sh("settings put secure show_ime_with_hard_keyboard 1");
            StringBuilder kbBad = new StringBuilder();
            for (String[] m : moves) {
                Log.i(TAG, "move at " + (System.currentTimeMillis() - rec0[0]) + " ms: " + m[0]);
                if (m[1] == null) back();
                else if (m[1].startsWith("key:")) sh("input keyevent KEYCODE_" + m[1].substring(4));
                else if (m[1].startsWith("tap:")) { js("(__kb.length=0,1)"); tap(m[1].substring(4)); }
                else js("(" + m[1] + ",1)");
                Thread.sleep(1700);
                if (m[0].startsWith("keyboard up")) {
                    for (int i = 0; i < 20 && "0".equals(js("String(__kb.length)")); i++) Thread.sleep(300);
                    String st = js("JSON.stringify({calls:__kb,h0:__h0,h:innerHeight,on:document.activeElement.id,sheet:(document.querySelector('dialog[open]')||{}).id||'',field:Math.round(document.activeElement.getBoundingClientRect().bottom)})");
                    Log.i(TAG, m[0] + ": " + st);
                    shot(m[0].replace(' ', '-'));
                    // The field sits above the keyboard, and the page kept its full height.
                    if (!"true".equals(js("String(innerHeight===__h0)"))) kbBad.append("\n" + m[0] + ": the page is cut short " + st);
                    if (!"true".equals(js("(function(){var k=__kb[__kb.length-1];return String(!!k&&k[0]>.15&&document.activeElement.getBoundingClientRect().bottom<=innerHeight*(1-k[0]))})()"))) kbBad.append("\n" + m[0] + ": the field isn't clear of the keyboard " + st);
                }
            }
            // The recording ends on its own; the strip recording further on can't start while it runs.
            while (System.currentTimeMillis() - rec0[0] < 62000) Thread.sleep(500);
            // (Said once the recording is whole, so a failure has its film.)
            assertEquals("the keyboard", "", kbBad.toString());
            // The page keeps clear of the camera once: what's above the web view and what the page leaves empty itself (a sheet: --cut-top) add up to its height.
            final float[] top = {0, 0, 1};
            sc.onActivity(x -> { int[] at = new int[2]; x.getBridge().getWebView().getLocationInWindow(at); top[0] = at[1];
                top[1] = androidx.core.view.WindowInsetsCompat.toWindowInsetsCompat(x.getWindow().getDecorView().getRootWindowInsets()).getInsets(androidx.core.view.WindowInsetsCompat.Type.displayCutout()).top; top[2] = x.getResources().getDisplayMetrics().density; });
            String[] own = js("(function(){var d=document.createElement('div'),o=['var(--sa-top)','var(--cut-top,0px)','env(safe-area-inset-top,0px)'].map(function(v){d.style.cssText='position:fixed;width:1px;height:'+v;document.body.appendChild(d);return d.offsetHeight});d.remove();return o.join(' ')})()").split(" ");
            String band = "web view at " + top[0] + " px, camera " + top[1] + " px, the page's own (all, sheets, env) " + String.join(" ", own) + " css px";
            Log.i(TAG, "top of the page: " + band);
            assertTrue("an empty band above the page: " + band, top[0] + Math.max(Float.parseFloat(own[0]), Float.parseFloat(own[1])) * top[2] <= top[1] + 4);
            js("(document.querySelectorAll('dialog[open]').forEach(function(d){d.close()}),1)");
            Thread.sleep(800);

            // The five tabs.
            for (String t : new String[]{"recipes", "beans", "explore", "settings", "dial"}) {
                step("tab " + t);
                js("(__lf=[],document.querySelector('.bottomnav [data-bn=\"" + t + "\"]').click(),1)");
                Thread.sleep(1200);
                assertEquals("on " + t, t, js("document.querySelector('main section.pgon').id"));
                Log.i(TAG, "tab " + t + ": busy " + js("Math.round(__lf.reduce(function(a,x){return a+Math.max(0,x-16)},0))") + " ms");
                shot("tab-" + t);
            }

            // Cards in sideways strips are drawn by the time they're on screen (#219: on a phone, cards at a strip's edge
            // came in blank and popped in a few frames later). Every frame for a second after each page opens, and while
            // the page's first strip is scrolled, any card that is on screen but not drawn yet is counted. A screen
            // recording of it is kept too (strips-apiNN.mp4), to look at frame by frame.
            step("strip cards drawn on time");
            Thread rec = new Thread(() -> {
                try { InstrumentationRegistry.getInstrumentation().getUiAutomation().executeShellCommand("screenrecord --time-limit 14 /sdcard/Download/strips-api" + Build.VERSION.SDK_INT + ".mp4").close(); } catch (Exception e) { Log.w(TAG, "no recording: " + e); }
            });
            rec.start();
            Thread.sleep(800);
            js("(window.__late=[],window.__probe=function(tag,n){var Q='.vcard,.pcard,.rcard,.ocard,.chwin';(function f(){var s=document.querySelector('main section.pgon');if(s)s.querySelectorAll(Q).forEach(function(e){var r=e.getBoundingClientRect();if(r.width&&r.right>0&&r.left<innerWidth&&r.bottom>0&&r.top<innerHeight&&e.checkVisibility&&!e.checkVisibility({contentVisibilityAuto:true}))__late.push(tag+':'+(e.dataset.v||e.dataset.p||e.dataset.r||e.dataset.o||e.dataset.bean||e.className))});if(--n>0)requestAnimationFrame(f)})()},1)");
            for (String t : new String[]{"variety", "process", "recipes", "map"}) {
                js("(scrollTo(0,0),showTab('" + t + "'),__probe('" + t + "',60),1)");
                Thread.sleep(1500);
                js("(function(){var st=[].slice.call(document.querySelectorAll('main section.pgon *')).find(function(e){return e.scrollWidth>e.clientWidth+40&&/auto|scroll/.test(getComputedStyle(e).overflowX)});if(!st)return 0;var k=0;__probe('" + t + "-scroll',90);(function f(){st.scrollLeft+=24;if(++k<80)requestAnimationFrame(f)})();return 1})()");
                Thread.sleep(1800);
                shot("strips-" + t);
            }
            rec.join(20000);
            String late = js("JSON.stringify(__late.slice(0,20))+' ('+__late.length+' frames with a card on screen not drawn yet)'");
            Log.i(TAG, "strip cards late: " + late);
            assertEquals("strip cards drawn by the time they're on screen: " + late, "0", js("String(__late.length)"));

            // A coffee opened, then closed with Android's back.
            step("open a coffee");
            js("(showTab('beans'),1)");
            Thread.sleep(900);
            // A first run on a fresh install opens the tips sheet: close whatever is open first, so the coffee opens on its own
            // (opened over tips, back rightly returns to the tips).
            js("(document.querySelectorAll('dialog[open]').forEach(function(d){d.close()}),1)");
            waitFor("!document.querySelector('dialog[open]')", 8000);
            Thread.sleep(600);
            js("(window.__pre=JSON.stringify([$('vd').open,VD_KEY,SHEETS_WARM,DSTACK.map(function(d){return d.id})]),openBean(BEANS[0].id),1)");
            Thread.sleep(1200);
            assertEquals("the coffee is open", "true", js("$('vd').open"));
            shot("coffee");
            // Trace what back does on the device: each call of the page's back and each history step, with the state then.
            js("(function(){var o=window.bbBack;window.__bbl=['open:'+JSON.stringify(history.state)];window.bbBack=function(){__bbl.push('bb:'+JSON.stringify(history.state));var r=o();__bbl.push('ret:'+r+':'+$('vd').open);return r};addEventListener('popstate',function(){__bbl.push('pop:'+JSON.stringify(history.state)+':'+$('vd').open)},true);return 1})()");
            back();
            // A slow emulator (Android 12 in CI) takes a few seconds to run the close: wait for it rather than a fixed pause.
            try { waitFor("!$('vd').open", 10000); } catch (AssertionError e) {
                // What the page knew when back didn't close it, then whether the page's own back closes it.
                String st = js("JSON.stringify({state:history.state,len:history.length,hash:location.hash,backing:BACKING,fab:!!FAB_OPEN,navd:NAVD,dstack:DSTACK.map(function(d){return d.id}),hedge:HEDGE,hblock:HBLOCK,bb:typeof bbBack,vdh:VD_HIST.length,vdb:!!VD_BACK,vdcur:!!VD_CUR,closing:$('vd').className,errs:window.__errs,fabb:FAB_BACKING,lst:typeof LST_AT!=='undefined'&&LST_AT,trace:window.__bbl,pre:window.__pre})");
                String direct = js("String(bbBack())");
                Thread.sleep(3000);
                throw new AssertionError("back didn't close the coffee; page " + st + "; bbBack() said " + direct + " and then open=" + js("$('vd').open"));
            }

            // Beans > Brew log > back: back returns to the coffees, the app never zooms out and Beans is where it was.
            step("brew log and back");
            js("(showTab('beans'),1)");
            Thread.sleep(900);
            js("(scrollTo(0,200),1)");
            Thread.sleep(400);
            String y0 = js("String(Math.round(scrollY))");
            js("(document.querySelector('#bg-views [data-v=\"log\"]').click(),1)");
            Thread.sleep(1200);
            assertEquals("the log is open", "log", js("BVIEW"));
            shot("log");
            js("(window.__ih=[],(function f(){__ih.push(innerHeight);if(__ih.length<60)requestAnimationFrame(f)})(),1)");
            back();
            waitFor("BVIEW==='coffees'", 10000);
            Thread.sleep(500);
            assertEquals("still in Beans", "beans", js("document.querySelector('main section.pgon').id"));
            assertEquals("never zoomed out on the way back", "1", js("String(new Set(__ih).size)"));
            assertEquals("Beans where you left it", y0, js("String(Math.round(scrollY))"));

            // The predictive back gesture (Android 14 and later report the drag): an Explore page follows the finger,
            // then springs back.
            if (Build.VERSION.SDK_INT >= 34) {
                js("(showTab('explore'),1)");
                Thread.sleep(900);
                js("(document.querySelector('#explore [data-go=\"variety\"]').click(),1)");
                Thread.sleep(1200);
                String pg = "document.querySelector('main section.pgon')";
                act.runOnUiThread(() -> {
                    act.getOnBackPressedDispatcher().dispatchOnBackStarted(new BackEventCompat(10f, 900f, 0f, BackEventCompat.EDGE_LEFT));
                    act.getOnBackPressedDispatcher().dispatchOnBackProgressed(new BackEventCompat(200f, 900f, 0.6f, BackEventCompat.EDGE_LEFT));
                });
                Thread.sleep(600);
                if ("true".equals(js("RM()"))) {
                    // Reduce motion on (the scale didn't take): no preview, the page stays put.
                    Log.i(TAG, "reduce motion is on: checking that the page stays put");
                    assertEquals("no drag preview with reduce motion", "false", js(pg + ".classList.contains('bk-drag')"));
                } else {
                    assertEquals("the page follows the drag", "true", js(pg + ".classList.contains('bk-drag')&&parseFloat(" + pg + ".style.getPropertyValue('--bk-s'))<1"));
                    shot("back-drag");
                }
                act.runOnUiThread(() -> act.getOnBackPressedDispatcher().dispatchOnBackCancelled());
                // The spring back is a 0.2 s ease and its clean-up a timer: on a busy emulator (the bench now has photos) that
                // timer can run late, so it's waited for rather than read at a fixed moment.
                try { waitFor("!" + pg + ".classList.contains('bk-drag')", 3000); } catch (AssertionError e) { /* reported below */ }
                assertEquals("…and springs back when you let it go", "false", js(pg + ".classList.contains('bk-drag')"));
                back();
                Thread.sleep(1200);
            }

            // The timer waits at the valve and carries on with Next.
            js("(openTimerNow(RECIPES.findIndex(function(r){return r.name==='New Hybrid (2025)'})),$('tm-go').click(),TM.t0-=46000,1)");
            Thread.sleep(1500);
            assertEquals("the clock holds at the valve", "Your move", js("$('tm-step').textContent"));
            shot("timer-hold");
            js("($('tm-skip').click(),1)");
            Thread.sleep(800);
            assertEquals("Next carries on", "true", js("TM.run&&TM.hold==null"));
            js("($('timer').close(),1)");

            // A resize loop names the watched elements it came from (the page's bb-rodebug aid, switched on by the seed).
            assertEquals("no page errors " + js("JSON.stringify((window.__rodbg||[]).filter(function(x){return x.indexOf('-1>')<0}).concat((window.__rodbg||[]).filter(function(x){return x.indexOf('-1>')>=0}).slice(0,12)))"), "[]", js("JSON.stringify(__errs)"));
        }
    }
}
