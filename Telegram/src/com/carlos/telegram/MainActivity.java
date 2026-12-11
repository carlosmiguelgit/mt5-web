package com.carlos.telegram;

import android.app.Activity;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.OvershootInterpolator;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;

import java.io.IOException;
import java.io.InputStream;

public class MainActivity extends Activity {
    private WebView web;
    private FrameLayout root;
    private FrameLayout startupSplash;
    private ImageView startupLogo;
    private boolean splashDismissalScheduled;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        int background = Color.rgb(30, 40, 52);
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        getWindow().getDecorView().setSystemUiVisibility(0);

        root = new FrameLayout(this);
        root.setBackgroundColor(background);

        web = new WebView(this);
        web.setBackgroundColor(background);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public void onPageFinished(WebView view, String url) {
                dismissStartupSplash();
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        root.addView(web, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        startupSplash = createStartupSplash(background);
        root.addView(startupSplash, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        startStartupAnimation();
        web.loadUrl("file:///android_asset/index.html");
    }

    private static final int SPLASH_BACKGROUND = 0xFF1E2834;

    private FrameLayout createStartupSplash(int background) {
        FrameLayout splash = new FrameLayout(this);
        splash.setBackgroundColor(SPLASH_BACKGROUND);
        splash.setClickable(true);

        ImageView logo = new ImageView(this);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setImageResource(R.drawable.splash_plane);
        splash.addView(logo, new FrameLayout.LayoutParams(dp(112), dp(112), Gravity.CENTER));
        startupLogo = logo;

        splash.setAlpha(0f);
        logo.setAlpha(0f);
        logo.setScaleX(0.55f);
        logo.setScaleY(0.55f);
        return splash;
    }

    private void startStartupAnimation() {
        getWindow().setStatusBarColor(SPLASH_BACKGROUND);
        getWindow().setNavigationBarColor(SPLASH_BACKGROUND);
        startupSplash.animate().alpha(1f).setDuration(150).start();
        startupLogo.animate()
                .alpha(1f)
                .scaleX(1f)
                .scaleY(1f)
                .setDuration(520)
                .setInterpolator(new OvershootInterpolator(0.18f))
                .start();
    }


    private void dismissStartupSplash() {
        if (startupSplash == null || splashDismissalScheduled) {
            return;
        }
        splashDismissalScheduled = true;
        startupSplash.postDelayed(new Runnable() {
            @Override
            public void run() {
                if (startupSplash == null) {
                    return;
                }
                startupSplash.animate()
                        .alpha(0f)
                        .setDuration(180)
                        .withEndAction(new Runnable() {
                            @Override
                            public void run() {
                                if (root != null && startupSplash != null) {
                                    root.removeView(startupSplash);
                                    startupSplash = null;
                                }
                                getWindow().setStatusBarColor(Color.rgb(30, 40, 52));
                                getWindow().setNavigationBarColor(Color.rgb(30, 40, 52));
                            }
                        })
                        .start();
            }
        }, 560);
    }

    private int dp(float value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override
    public void onBackPressed() {
        if (web != null) {
            web.evaluateJavascript(
                    "if(document.getElementById('group').classList.contains('active')){goHome();true}else{false}",
                    null);
        } else {
            super.onBackPressed();
        }
    }
}