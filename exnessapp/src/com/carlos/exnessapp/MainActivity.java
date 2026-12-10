package com.carlos.exnessapp;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;

/** CÃ³pia do app: abre a tela de Contas (pasta XNS do projeto) com a abertura feita pelo prÃ³prio vÃ­deo. */
public class MainActivity extends Activity {

    private static final String HOME = "https://carlosmiguelgit.github.io/mt5-web/XNS/?inset=1&v=7";
    private static android.content.Context appCtx;

    /* Fecharam o Exness: encerra a sessao no MT5 (volta para 20,00) e a tela
       abre limpa da proxima vez. Minimizar nao faz nada. */
    public static void encerrou() {
        if (appCtx == null) {
            return;
        }
        try {
            appCtx.getSharedPreferences("ewus", 0).edit().putInt("limp", 1).apply();
        } catch (Exception ignored) {
        }
        try {
            Thread t = new Thread(new Runnable() {
                @Override
                public void run() {
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL("http://127.0.0.1:7510/cmd?acao=reset&x="
                                + System.currentTimeMillis()).openConnection();
                        c.setConnectTimeout(800);
                        c.setReadTimeout(800);
                        c.setRequestProperty("Cache-Control", "no-store");
                        c.getResponseCode();
                    } catch (Exception ignored) {
                    } finally {
                        if (c != null) {
                            c.disconnect();
                        }
                    }
                }
            }, "xns-reset");
            t.setDaemon(true);
            t.start();
        } catch (Exception ignored) {
        }
    }
    private WebView wv;
    private static volatile MainActivity ativa;

    /* O EWUS manda o Stop: a tela do Exness fecha (o dia ja fica zerado no
       aviso nativo, mesmo com o app fechado). */
    public static void fechar() {
        final MainActivity a = ativa;
        if (a == null) {
            return;
        }
        a.runOnUiThread(new Runnable() {
            @Override
            public void run() {
                a.finishAndRemoveTask();
            }
        });
    }

    /* Dia zerado pelo Stop (A-M-D), so quando e hoje; senao "". */
    private String diaParado() {
        String d = "";
        try {
            d = getSharedPreferences("xnsstop", 0).getString("dia", "");
        } catch (Exception ignored) {
        }
        if (d == null || d.length() == 0) {
            return "";
        }
        java.util.Calendar c = java.util.Calendar.getInstance();
        String hj = c.get(java.util.Calendar.YEAR) + "-" + c.get(java.util.Calendar.MONTH) + "-"
                + c.get(java.util.Calendar.DAY_OF_MONTH);
        return d.equals(hj) ? d : "";
    }

    /* Le o saldo que o app MT5 serve no proprio aparelho (127.0.0.1) e entrega
       pronto para a pagina. Vai pela ponte nativa para nao depender de CORS,
       de conteudo misto ou de rede externa. */
    private class EstadoBridge {
        /* Stop do dia avisado pelo EWUS: vale mesmo com o MT5 fechado. */
        @android.webkit.JavascriptInterface
        public String stopDia() {
            return diaParado();
        }

        /* O MT5 voltou a operar: o dia nao esta mais zerado. */
        @android.webkit.JavascriptInterface
        public void limparStop() {
            try {
                getSharedPreferences("xnsstop", 0).edit().remove("dia").apply();
            } catch (Exception ignored) {
            }
        }

        @android.webkit.JavascriptInterface
        public String estado() {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/estado").openConnection();
                c.setConnectTimeout(600);
                c.setReadTimeout(600);
                c.setRequestProperty("Cache-Control", "no-store");
                if (c.getResponseCode() != 200) {
                    return "";
                }
                InputStream in = c.getInputStream();
                try {
                    byte[] buf = new byte[262144];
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

    /* Avisa o app MT5 do saque concluido aqui (127.0.0.1:7510/saque). O MT5
       desconta do saldo, lanca o Withdraw no History e a pagina do MT5 segue
       publicando o saldo novo para este app. A "chave" evita saque repetido
       quando a pagina tenta avisar de novo. */
    private class SaqueBridge {
        @android.webkit.JavascriptInterface
        public String enviar(String valor, String metodo, String chave) {
            HttpURLConnection c = null;
            try {
                String u = "http://127.0.0.1:7510/saque?valor="
                        + URLEncoder.encode(String.valueOf(valor), "UTF-8")
                        + "&metodo=" + URLEncoder.encode(String.valueOf(metodo), "UTF-8")
                        + "&chave=" + URLEncoder.encode(String.valueOf(chave), "UTF-8")
                        + "&x=" + System.currentTimeMillis();
                c = (HttpURLConnection) new URL(u).openConnection();
                c.setConnectTimeout(900);
                c.setReadTimeout(900);
                c.setRequestProperty("Cache-Control", "no-store");
                if (c.getResponseCode() != 200) {
                    return "";
                }
                InputStream in = c.getInputStream();
                try {
                    byte[] buf = new byte[256];
                    int n = in.read(buf);
                    return n > 0 ? new String(buf, 0, n, "UTF-8") : "";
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

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        ativa = this;
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.parseColor("#F8F9F9"));
            getWindow().setNavigationBarColor(Color.parseColor("#FFFFFF"));
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#F8F9F9"));

        wv = new WebView(this);
        wv.setBackgroundColor(Color.TRANSPARENT);
        wv.setOverScrollMode(WebView.OVER_SCROLL_NEVER);

        WebSettings s = wv.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setMediaPlaybackRequiresUserGesture(false);
        if (Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "") + " ExnessWebView/1.0");

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("http://") || url.startsWith("https://")) {
                    return false;
                }
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {
                }
                return true;
            }
        });
        wv.setWebChromeClient(new WebChromeClient());
        wv.addJavascriptInterface(new EstadoBridge(), "XNSNative");
        wv.addJavascriptInterface(new SaqueBridge(), "XNSSaque");
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            android.webkit.WebView.setWebContentsDebuggingEnabled(true);
        }

        root.addView(wv, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));
        setContentView(root);

        /* Fechou o app na ultima vez: reabre sem nada guardado. */
        appCtx = getApplicationContext();
        boolean limpo = false;
        try {
            android.content.SharedPreferences pp = getSharedPreferences("ewus", 0);
            limpo = pp.getInt("limp", 0) == 1;
            if (limpo) {
                pp.edit().putInt("limp", 0).apply();
            }
        } catch (Exception ignored) {
        }
        try {
            startService(new Intent(this, Vigia.class));
        } catch (Exception ignored) {
        }
        /* Sinal de vida para a ponte: fechou o Exness, o MT5 zera sozinho. */
        Thread hb = new Thread(new Runnable() {
            @Override
            public void run() {
                while (true) {
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL("http://127.0.0.1:7510/hbx?x="
                                + System.currentTimeMillis()).openConnection();
                        c.setConnectTimeout(900);
                        c.setReadTimeout(900);
                        c.setRequestProperty("Cache-Control", "no-store");
                        c.getResponseCode();
                    } catch (Exception ignored) {
                    } finally {
                        if (c != null) {
                            c.disconnect();
                        }
                    }
                    try {
                        Thread.sleep(5000);
                    } catch (InterruptedException e) {
                        break;
                    }
                }
            }
        }, "xns-hb");
        hb.setDaemon(true);
        hb.start();
        if (state != null && !limpo) {
            wv.restoreState(state);
        } else {
            /* &t= novo a cada abertura: o WebView nao reaproveita HTML velho.
               &fresh=1 depois de encerrar o app: a pagina volta do zero. */
            wv.loadUrl(HOME + (limpo ? "&fresh=1" : "") + "&t=" + System.currentTimeMillis());
        }
    }

    @Override
    public boolean onKeyDown(int code, KeyEvent e) {
        if (code == KeyEvent.KEYCODE_BACK && wv != null && wv.canGoBack()) {
            wv.goBack();
            return true;
        }
        return super.onKeyDown(code, e);
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (wv != null) {
            wv.saveState(out);
        }
    }

    @Override
    protected void onDestroy() {
        /* Fechar o app (nao minimizar) encerra a sessao e zera o saldo. */
        if (isFinishing()) {
            encerrou();
        }
        if (ativa == this) {
            ativa = null;
        }
        if (wv != null) {
            wv.destroy();
            wv = null;
        }
        super.onDestroy();
    }
}
