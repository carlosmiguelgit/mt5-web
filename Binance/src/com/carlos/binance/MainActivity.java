package com.carlos.binance;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.OvershootInterpolator;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.TextView;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

public class MainActivity extends Activity {
    private static final int BG = 0xFF0B0E11;
    private static final int YELLOW = 0xFFFCD535;
    private WebView web;
    private FrameLayout root;
    private FrameLayout startupSplash;
    private ImageView startupLogo;
    private TextView startupWord;
    private boolean splashDismissalScheduled;

    @Override
    public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        getWindow().getDecorView().setSystemUiVisibility(0);

        root = new FrameLayout(this);
        root.setBackgroundColor(BG);

        web = new WebView(this);
        web.setBackgroundColor(BG);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        web.addJavascriptInterface(new Ponte(), "BinancePonte");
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

        startupSplash = createStartupSplash();
        root.addView(startupSplash, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);
        startStartupAnimation();
        web.loadUrl("file:///android_asset/index.html");
    }

    /* Saques feitos no app da Exness: a ponte do MT5 guarda a fila em
       127.0.0.1:7510/saques. O nativo busca (sem CORS no meio) e a pagina
       transforma saque novo em aviso de deposito + saldo. */
    private class Ponte {
        @JavascriptInterface
        public String saques() {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/saques").openConnection();
                c.setConnectTimeout(800);
                c.setReadTimeout(800);
                c.setRequestProperty("Cache-Control", "no-store");
                if (c.getResponseCode() != 200) {
                    return "[]";
                }
                InputStream in = c.getInputStream();
                try {
                    byte[] buf = new byte[16384];
                    int n = 0, r;
                    while (n < buf.length && (r = in.read(buf, n, buf.length - n)) > 0) {
                        n += r;
                    }
                    return new String(buf, 0, n, "UTF-8");
                } finally {
                    in.close();
                }
            } catch (Exception e) {
                return "[]";
            } finally {
                if (c != null) {
                    c.disconnect();
                }
            }
        }

        /* Estado publicado pela ponte do MT5 (saldo, lucro do dia). A pagina
           usa o saldo no "Est. Total Value" e o lucro no "Today's PNL". */
        @JavascriptInterface
        public String estado() {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/estado").openConnection();
                c.setConnectTimeout(700);
                c.setReadTimeout(700);
                c.setRequestProperty("Cache-Control", "no-store");
                if (c.getResponseCode() != 200) {
                    return "";
                }
                InputStream in = c.getInputStream();
                try {
                    byte[] buf = new byte[8192];
                    int n = 0, r;
                    while (n < buf.length && (r = in.read(buf, n, buf.length - n)) > 0) {
                        n += r;
                    }
                    return new String(buf, 0, n, "UTF-8");
                } finally {
                    in.close();
                }
            } catch (Exception e) {
                return "";
            } finally {
                if (c != null) {
                    c.disconnect();
                }
            }
        }
    }

    private FrameLayout createStartupSplash() {
        FrameLayout splash = new FrameLayout(this);
        splash.setBackgroundColor(BG);
        splash.setClickable(true);

        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setGravity(Gravity.CENTER);

        ImageView logo = new ImageView(this);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setImageResource(R.drawable.ic_binance);
        box.addView(logo, new LinearLayout.LayoutParams(dp(126), dp(126)));

        TextView word = new TextView(this);
        word.setText("Binance");
        word.setTextColor(YELLOW);
        word.setTextSize(27f);
        word.setTypeface(Typeface.DEFAULT_BOLD);
        word.setLetterSpacing(0.012f);
        LinearLayout.LayoutParams wl = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT,
                ViewGroup.LayoutParams.WRAP_CONTENT);
        wl.topMargin = dp(5);
        box.addView(word, wl);

        splash.addView(box, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT, Gravity.CENTER));
        startupLogo = logo;
        startupWord = word;

        splash.setAlpha(0f);
        logo.setAlpha(0f);
        logo.setScaleX(0.55f);
        logo.setScaleY(0.55f);
        word.setAlpha(0f);
        word.setTranslationY(dp(10));
        return splash;
    }

    private void startStartupAnimation() {
        getWindow().setStatusBarColor(BG);
        getWindow().setNavigationBarColor(BG);
        startupSplash.animate().alpha(1f).setDuration(150).start();
        startupLogo.animate()
                .alpha(1f)
                .scaleX(1f)
                .scaleY(1f)
                .setDuration(520)
                .setInterpolator(new OvershootInterpolator(0.18f))
                .start();
        startupWord.animate()
                .alpha(1f)
                .translationY(0f)
                .setStartDelay(170)
                .setDuration(430)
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
                                getWindow().setStatusBarColor(BG);
                                getWindow().setNavigationBarColor(BG);
                            }
                        })
                        .start();
            }
        }, 560);
    }

    private int dp(float value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }
}
