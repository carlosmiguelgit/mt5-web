package com.carlos.ewus;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ComponentName;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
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

/** EWUS - Earn While You Sleep: painel do bot (pasta EWUS do projeto). */
public class MainActivity extends Activity {

    private static final String HOME = "https://carlosmiguelgit.github.io/mt5-web/EWUS/?v=16";
    private static android.content.Context appCtx;

    /* Fecharam o EWUS: encerra a sessao no MT5 (volta para 20,00) e deixa o
       painel marcado para abrir limpo da proxima vez. */
    public static void encerrou() {
        android.util.Log.i("EWUSRESET", "encerrou() chamado, ctx=" + (appCtx != null));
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
                        android.util.Log.i("EWUSRESET", "mandando reset para a ponte");
                        c = (HttpURLConnection) new URL("http://127.0.0.1:7510/cmd?acao=reset&x="
                                + System.currentTimeMillis()).openConnection();
                        c.setConnectTimeout(800);
                        c.setReadTimeout(800);
                        c.setRequestProperty("Cache-Control", "no-store");
                        android.util.Log.i("EWUSRESET", "ponte respondeu " + c.getResponseCode());
                    } catch (Exception ignored) {
                    } finally {
                        if (c != null) {
                            c.disconnect();
                        }
                    }
                }
            }, "ewus-reset");
            t.setDaemon(true);
            t.start();
        } catch (Exception ignored) {
        }
    }
    private WebView wv;

    /* Saldo e ordens que o app MT5 serve no proprio aparelho (127.0.0.1).
       Vai pela ponte nativa para nao esbarrar em CORS ou conteudo misto. */
    private class Ponte {
        @android.webkit.JavascriptInterface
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

        /* Conta escolhida no painel: grava na ponte o numero novo. O MT5 le
           junto do /estado e passa a mostrar a mesma conta. */
        @android.webkit.JavascriptInterface
        public String conta(String numero) {
            HttpURLConnection c = null;
            try {
                String q = URLEncoder.encode(String.valueOf(numero), "UTF-8");
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/conta?n=" + q + "&x=" + System.currentTimeMillis()).openConnection();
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

        /* Start/Stop do EWUS: manda o comando para o MetaTrader pelo mesmo
           servidor local da ponte (http://127.0.0.1:7510/cmd?acao=...). */
        @android.webkit.JavascriptInterface
        public String comando(String acao) {
            HttpURLConnection c = null;
            try {
                String q = URLEncoder.encode(String.valueOf(acao), "UTF-8");
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/cmd?acao=" + q + "&x=" + System.currentTimeMillis()).openConnection();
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

        /* Start/Pause com token: o token novo e o que solta a meta batida no
           MT5. Reenvios do mesmo Start levam o mesmo token, entao nunca soltam
           uma pausa que o bot ganhou sozinho. */
        @android.webkit.JavascriptInterface
        public String comandoTok(String acao, String tok) {
            HttpURLConnection c = null;
            try {
                String q = URLEncoder.encode(String.valueOf(acao), "UTF-8");
                String k = URLEncoder.encode(tok == null ? "" : tok, "UTF-8");
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/cmd?acao=" + q + "&tok=" + k
                        + "&x=" + System.currentTimeMillis()).openConnection();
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

        /* O MT5 esta de pe? A ponte responde no 127.0.0.1:7510 (app aberto,
           mesmo em segundo plano). Porta fechada = app fechado de verdade. */
        private boolean mt5Vivo() {
            HttpURLConnection c = null;
            try {
                c = (HttpURLConnection) new URL("http://127.0.0.1:7510/estado").openConnection();
                c.setConnectTimeout(600);
                c.setReadTimeout(600);
                c.setRequestProperty("Cache-Control", "no-store");
                return c.getResponseCode() == 200;
            } catch (Exception e) {
                return false;
            } finally {
                if (c != null) {
                    c.disconnect();
                }
            }
        }

        /* Gatilho do Start: se o MT5 ja esta aberto, nao abre de novo — o
           start ja foi mandado ao painel (comandoTok) e basta ele comecar a
           operar onde esta. Se esta fechado, abre o MetaTrader do projeto
           ja com o comando, para ele comecar mesmo com a ponte ainda de pe
           (mesmo padrao do Parada no Stop). */
        @android.webkit.JavascriptInterface
        public void abrirMT5(String acao) {
            if (mt5Vivo()) {
                return;
            }
            try {
                Intent i = new Intent();
                i.setComponent(new ComponentName("com.carlos.mt5web", "com.carlos.mt5web.MainActivity"));
                if (acao != null && acao.length() > 0) {
                    i.putExtra("acao", acao);
                }
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
                startActivity(i);
            } catch (Exception e) { }
        }

        @android.webkit.JavascriptInterface
        public void abrirMT5() {
            abrirMT5("");
        }

        /* Stop do EWUS: comanda o MT5 -> Exness -> fecha os dois. */
        @android.webkit.JavascriptInterface
        public String pararTudo() {
            Parada.iniciar(MainActivity.this);
            return Parada.estado();
        }

        @android.webkit.JavascriptInterface
        public String parada() {
            return Parada.estado();
        }
    }

    /* Girar o celular: o WebView mantem a largura da tela anterior (a
       atividade nao recria por causa do configChanges), entao o painel
       voltava miniatura em pe. Recarrega a pagina para ele renascer com a
       largura certa; o painel restaura o estado (ewus_rot). */
    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        if (wv != null) {
            wv.postDelayed(new Runnable() {
                @Override
                public void run() {
                    wv.evaluateJavascript("sessionStorage.setItem('ewus_rot','1')",
                        new android.webkit.ValueCallback<String>() {
                            @Override
                            public void onReceiveValue(String v) {
                                wv.reload();
                            }
                        });
                }
            }, 80);
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.parseColor("#070B10"));
            getWindow().setNavigationBarColor(Color.parseColor("#070B10"));
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#070B10"));

        wv = new WebView(this);
        wv.setBackgroundColor(Color.parseColor("#070B10"));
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
        if (Build.VERSION.SDK_INT >= 21) {
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
        s.setUserAgentString(s.getUserAgentString().replace("; wv", "") + " EWUSWebView/1.0");

        wv.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url != null && url.startsWith("http")) {
                    view.loadUrl(url);
                    return true;
                }
                return true;
            }
        });
        wv.setWebChromeClient(new WebChromeClient());
        wv.addJavascriptInterface(new Ponte(), "EWUS");
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            android.webkit.WebView.setWebContentsDebuggingEnabled(true);
        }

        root.addView(wv, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        /* Fechou o app na ultima vez: reabre sem nada guardado. */
        appCtx = getApplicationContext();
        boolean limpo = false;
        try {
            android.content.SharedPreferences pp2 = getSharedPreferences("ewus", 0);
            limpo = pp2.getInt("limp", 0) == 1;
            if (limpo) {
                pp2.edit().putInt("limp", 0).apply();
            }
        } catch (Exception ignored) {
        }
        if (state != null && !limpo) {
            wv.restoreState(state);
        } else {
            /* ?t= novo a cada abertura: o WebView não reaproveita HTML velho em cache. */
            wv.loadUrl(HOME + (limpo ? "&fresh=1" : "") + "&t=" + System.currentTimeMillis());
        }
        /* Vigia o "fechar" pela lista de recentes. */
        try {
            startService(new Intent(this, Vigia.class));
        } catch (Exception ignored) {
        }

        /* Um Stop interrompido (EWUS fechado no meio) recomeca ao abrir, mas so
           se for recente: um pedido velho nao pode abrir o MetaTrader na cara
           do usuario toda vez que ele abre o EWUS. */
        try {
            android.content.SharedPreferences pp = getSharedPreferences("ewus_parada", 0);
            String tk = pp.getString("tok", "");
            long ts = pp.getLong("ts", 0);
            if (tk.length() > 0) {
                if (ts > 0 && System.currentTimeMillis() - ts < 180000) {
                    Parada.iniciar(this);
                } else {
                    pp.edit().remove("tok").remove("fase").remove("ts").apply();
                }
            }
        } catch (Exception ignored) {
        }

        /* Sinal de vida para o MetaTrader: enquanto o EWUS estiver rodando -
           mesmo minimizado - o bot pode operar. Fechou o EWUS (ou o aparelho
           reiniciou), o MT5 para sozinho e nao comeca nada. */
        Thread hb = new Thread(new Runnable() {
            @Override
            public void run() {
                while (true) {
                    HttpURLConnection c = null;
                    try {
                        c = (HttpURLConnection) new URL("http://127.0.0.1:7510/hb?x=" + System.currentTimeMillis()).openConnection();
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
        }, "ewus-hb");
        hb.setDaemon(true);
        hb.start();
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
        if (wv != null) {
            wv.destroy();
            wv = null;
        }
        super.onDestroy();
    }
}
