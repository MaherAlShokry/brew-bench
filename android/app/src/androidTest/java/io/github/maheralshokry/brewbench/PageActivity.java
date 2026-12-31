package io.github.maheralshokry.brewbench;

import android.app.Activity;
import android.os.Bundle;
import android.webkit.WebView;

/** Any page in a plain web view, with none of the app around it: what tools/coldopens.sh compares the app's first frame
 *  with (#476). In the test's own package, so it never ships. */
public class PageActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        WebView w = new WebView(this);
        w.getSettings().setJavaScriptEnabled(true);
        w.getSettings().setDomStorageEnabled(true);
        w.getSettings().setUseWideViewPort(true);
        setContentView(w);
        w.loadUrl(getIntent().getDataString());
    }
}
