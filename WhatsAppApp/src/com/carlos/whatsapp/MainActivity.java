package com.carlos.whatsapp;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.view.ViewGroup;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

public class MainActivity extends Activity {
    private WebView web;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(Color.rgb(11, 20, 26));
        getWindow().setNavigationBarColor(Color.rgb(17, 27, 33));
        getWindow().getDecorView().setSystemUiVisibility(0);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.rgb(11, 20, 26));

        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(11, 20, 26));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface
            public void setBar(final boolean light) {
                new Handler(Looper.getMainLooper()).post(new Runnable() {
                    @Override public void run() {
                        getWindow().setStatusBarColor(light ? Color.rgb(0, 128, 105) : Color.rgb(11, 20, 26));
                        getWindow().setNavigationBarColor(light ? Color.WHITE : Color.rgb(17, 27, 33));
                        getWindow().getDecorView().setSystemUiVisibility(light ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR : 0);
                    }
                });
            }
        }, "WATheme");
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onBackPressed() {
        if (web != null) {
            web.evaluateJavascript(
                    "window.__waBack ? String(window.__waBack()) : 'false'",
                    new android.webkit.ValueCallback<String>() {
                        @Override
                        public void onReceiveValue(String v) {
                            if (v == null || !v.contains("true")) finish();
                        }
                    });
        } else {
            super.onBackPressed();
        }
    }
}
