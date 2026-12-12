package com.carlos.mt5web;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.PixelFormat;
import android.graphics.Shader;
import android.graphics.drawable.BitmapDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;

public class MainActivity extends Activity {

    private static final String HOME = "https://carlosmiguelgit.github.io/mt5-web/?app=1&v=92";
    private WebView wv;
    private FrameLayout root;
    private FrameLayout splashLayer;
    private boolean splashGone;
    private WindowManager janela;
    private boolean naSobreposicao;
    private class BootBridge {
        /* A Membrana avisa o saldo da conta: usado pela ponte MT5 -> XNS.
           bal = saldo, flut = flutuante das ordens abertas,
           lucro = lucro fechado desde o Start do bot (vai para o
           Net Profit / Loss do Performance no Exness). */
        @JavascriptInterface
        public void saldo(String conta, String valor) {
            try {
                PonteSaldo.publicar(conta, Double.parseDouble(valor));
            } catch (Exception ignored) {
            }
        }

        /* Publicacao completa: o Performance do Exness usa o lucro. */
        @JavascriptInterface
        public void saldo(String conta, String valor, String flut, String lucro) {
            try {
                PonteSaldo.publicar(conta,
                        Double.parseDouble(valor),
                        Double.parseDouble(flut),
                        Double.parseDouble(lucro));
            } catch (Exception ignored) {
            }
        }

        /* Ordens abertas e fechadas de hoje (JSON) para o EWUS mostrar a
           lista do painel junto do saldo. */
        @JavascriptInterface
        public void ordens(String pos, String hist) {
            PonteSaldo.ordens(pos, hist);
        }

        /* Conta escolhida no painel do EWUS (vazia = a padrao). A pagina adota
           esse numero e passa a publicar com ele. */
        @JavascriptInterface
        public String conta() {
            return PonteSaldo.getConta();
        }

        /* Estado do bot pedido pelo EWUS: run / stop / pause. */
        @JavascriptInterface
        public String comando() {
            return PonteSaldo.getComando();
        }

        /* Token do ultimo Start do EWUS: o Start novo traz token novo, e so
           ele solta a pausa da meta do dia. */
        @JavascriptInterface
        public String tok() {
            return PonteSaldo.getStartTok();
        }

        /* 1 = fecharam o app: a pagina apaga o que guardou e recomeca do zero. */
        @JavascriptInterface
        public String limpar() {
            return String.valueOf(PonteSaldo.limpezaPendente());
        }

        @JavascriptInterface
        public void limpou() {
            PonteSaldo.limpo();
        }

        /* A pagina bateu a meta do dia (1.000): o bot pausa sozinho. O pedido
           fica guardado como se viesse do app central, entao fechar/abrir o
           MetaTrader nao solta a pausa. */
        @JavascriptInterface
        public void pausar() {
            PonteSaldo.definir("pause");
        }

        /* A pagina diz que o MT5 esta aberto (uma vez por segundo). */
        @JavascriptInterface
        public void vivo() {
            PonteSaldo.vivo();
        }

        /* Saldo que ficou guardado da ultima vez que o MT5 rodou: reabrir o
           app continua exatamente no valor que o EWUS e a XNS mostram. */
        @JavascriptInterface
        public String saldoGuardado() {
            return String.format(java.util.Locale.US, "%.2f", PonteSaldo.getSaldo());
        }

        /* Dia (A-M-D) a que esse saldo pertence. */
        @JavascriptInterface
        public String diaGuardado() {
            return PonteSaldo.getDia();
        }

        /* Saques feitos no app da Exness (JSON). A pagina desconta do saldo
           e mostra no History. */
        @JavascriptInterface
        public String saques() {
            return PonteSaldo.getSaques();
        }

        /* Token do Stop pedido pelo EWUS (vazio quando nao ha Stop pendente). */
        @JavascriptInterface
        public String rst() {
            return PonteSaldo.getRst();
        }

        @JavascriptInterface
        public void ready() {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    hideSplash();
                }
            });
        }
    }

    private final Runnable hideSplashAction = new Runnable() {
        @Override
        public void run() {
            hideSplash();
        }
    };

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 21) {
            getWindow().setStatusBarColor(Color.BLACK);
            getWindow().setNavigationBarColor(Color.BLACK);
        }

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        this.root = root;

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
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        }
        String ua = s.getUserAgentString();
        s.setUserAgentString(ua + " MT5WebView/1.0");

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
        if ((getApplicationInfo().flags & android.content.pm.ApplicationInfo.FLAG_DEBUGGABLE) != 0) {
            android.webkit.WebView.setWebContentsDebuggingEnabled(true);
        }
        wv.addJavascriptInterface(new BootBridge(), "MT5Native");

        root.addView(wv, new FrameLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT,
                ViewGroup.LayoutParams.MATCH_PARENT));

        if (state == null) {
            splashLayer = buildSplash();
            root.addView(splashLayer, new FrameLayout.LayoutParams(
                    ViewGroup.LayoutParams.MATCH_PARENT,
                    ViewGroup.LayoutParams.MATCH_PARENT));
        }

        setContentView(root);

        PonteSaldo.abrir(this);
        PonteSaldo.setActivity(this);
        /* So reabre limpo quando o MT5 foi encerrado de verdade (lista de
           recentes, Stop no EWUS ou fechar pelo app). Minimizar nao zera nada:
           se o Android matar o processo em segundo plano enquanto outros apps
           estao na frente (Exness, EWUS), a proxima abertura continua do mesmo
           ponto, com o saldo e as ordens de antes. */
        boolean limpo = PonteSaldo.limpezaPendente() == 1;
        if (limpo) {
            PonteSaldo.pedirLimpeza();
            PonteSaldo.limpo();
        }
        /* O EWUS manda o comando no proprio Intent: vale tambem quando o MT5
           estava fechado na hora do Stop (o servidor local nao existia). */
        if (tratar(getIntent())) {
            return;
        }
        /* Ponte local direto na thread do processo (sem servico em primeiro
           plano): nada de notificacao "Saldo sincronizado com a XNS" na tela.
           A janela invisivel sobreposta mantem o processo vivo com o bot
           rodando por baixo. */
        PonteSaldo.iniciar();

        if (state != null && !limpo) {
            wv.restoreState(state);
        } else {
            /* &t= novo a cada abertura: o WebView nao reaproveita HTML velho do cache.
               &fresh=1 depois de encerrar o app: a pagina apaga o cache e volta com 20. */
            wv.loadUrl(HOME + (limpo ? "&fresh=1" : "") + "&t=" + System.currentTimeMillis());
            if (splashLayer != null) {
                splashLayer.postDelayed(hideSplashAction, 8000);
            }
        }
    }

    /* Comando entregue pelo EWUS no Intent (start/stop/pause + token do Stop).
       Devolve true quando o pedido foi "fechar". */
    private boolean tratar(Intent it) {
        if (it == null) {
            return false;
        }
        if (it.getBooleanExtra("fechar", false)) {
            finishAndRemoveTask();
            return true;
        }
        String acao = it.getStringExtra("acao");
        if (acao != null && acao.length() > 0) {
            PonteSaldo.definir(acao, it.getStringExtra("rst"));
        }
        return false;
    }

    @Override
    protected void onNewIntent(Intent it) {
        super.onNewIntent(it);
        setIntent(it);
        tratar(it);
    }

    private FrameLayout buildSplash() {
        FrameLayout layer = new FrameLayout(this);
        layer.setBackgroundColor(Color.BLACK);

        int size = Math.round(160f * getResources().getDisplayMetrics().density);
        ImageView logo = new ImageView(this);
        logo.setScaleType(ImageView.ScaleType.FIT_CENTER);
        logo.setImageDrawable(roundLogo(size));
        FrameLayout.LayoutParams lp = new FrameLayout.LayoutParams(size, size, Gravity.CENTER);
        layer.addView(logo, lp);
        logo.setTranslationY(-statusBarHeight() / 2f);
        return layer;
    }

    private BitmapDrawable roundLogo(int size) {
        Bitmap src = BitmapFactory.decodeResource(getResources(), R.drawable.splash_logo);
        if (src == null) {
            return null;
        }
        Bitmap scaled = Bitmap.createScaledBitmap(src, size, size, true);
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(out);
        Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        paint.setShader(new BitmapShader(scaled, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
        canvas.drawCircle(size / 2f, size / 2f, size / 2f, paint);
        return new BitmapDrawable(getResources(), out);
    }

    private int statusBarHeight() {
        int id = getResources().getIdentifier("status_bar_height", "dimen", "android");
        if (id > 0) {
            return getResources().getDimensionPixelSize(id);
        }
        return Math.round(24f * getResources().getDisplayMetrics().density);
    }

    private void hideSplash() {
        if (splashLayer == null || splashGone) {
            return;
        }
        splashGone = true;
        splashLayer.removeCallbacks(hideSplashAction);
        splashLayer.animate().alpha(0f).setStartDelay(300).setDuration(220).withEndAction(new Runnable() {
            @Override
            public void run() {
                if (splashLayer != null) {
                    splashLayer.setVisibility(View.GONE);
                }
            }
        }).start();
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
    protected void onStart() {
        super.onStart();
        voltarParaTela();
    }

    /* Reajuste completo da tela: layout novo + resize na pagina (o fitDev
       recalcula o desenho). Necessario ao voltar de minimizado, ao girar e
       ao entrar/sair do split-screen: sem isso a WebView mantem a superficie
       do tamanho anterior e o resto da tela fica preto. As repeticoes pegam
       o fim da animacao de redimensionamento, que demora mais que o normal. */
    private void reajustar() {
        try {
            if (root != null) {
                root.requestLayout();
            }
            if (wv != null) {
                wv.requestLayout();
                wv.invalidate();
                wv.evaluateJavascript("window.dispatchEvent(new Event('resize'))", null);
            }
        } catch (Exception ignored) {
        }
    }

    private void agendarReajustes() {
        android.view.View alvo = root != null ? root : wv;
        if (alvo == null) {
            return;
        }
        int[] tempos = {80, 350, 900, 1800};
        for (int t : tempos) {
            alvo.postDelayed(new Runnable() {
                @Override
                public void run() {
                    reajustar();
                }
            }, t);
        }
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration c) {
        super.onConfigurationChanged(c);
        agendarReajustes();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (wv != null) {
            try {
                wv.onResume();
            } catch (Exception ignored) {
            }
        }
        agendarReajustes();
    }

    @Override
    public void onWindowFocusChanged(boolean focado) {
        super.onWindowFocusChanged(focado);
        if (focado) {
            agendarReajustes();
        }
    }

    @Override
    protected void onStop() {
        super.onStop();
        if (!isFinishing() && !isChangingConfigurations()) {
            /* Minimizou: o app continua operando numa janela invisivel. Sair da
               tela NAO zera nada - so fechar de verdade zera. */
            manterRodando();
        }
    }

    /* O Android congela paginas que ficam escondidas; com a XNS na frente o bot
       pararia de operar. Para o app aberto continuar vivo, a pagina passa para
       uma janela invisivel (1% de opacidade, sem toque) enquanto ele esta fora
       da tela, e volta para a janela normal quando o app reaparece. */
    private void manterRodando() {
        if (naSobreposicao || wv == null || root == null) {
            return;
        }
        if (Build.VERSION.SDK_INT >= 23 && !android.provider.Settings.canDrawOverlays(this)) {
            return;
        }
        try {
            ViewGroup pai = (ViewGroup) wv.getParent();
            if (pai != null) {
                pai.removeView(wv);
            }
            if (janela == null) {
                janela = (WindowManager) getApplicationContext().getSystemService(WINDOW_SERVICE);
            }
            WindowManager.LayoutParams lp = new WindowManager.LayoutParams(
                    WindowManager.LayoutParams.MATCH_PARENT,
                    WindowManager.LayoutParams.MATCH_PARENT,
                    Build.VERSION.SDK_INT >= 26
                            ? WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
                            : WindowManager.LayoutParams.TYPE_PHONE,
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE
                            | WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
                            | WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
                    PixelFormat.TRANSLUCENT);
            lp.gravity = Gravity.TOP | Gravity.START;
            lp.alpha = 0.01f;
            lp.setTitle("MT5 ativo");
            janela.addView(wv, lp);
            naSobreposicao = true;
        } catch (Exception e) {
            voltarParaTela();
        }
    }

    private void voltarParaTela() {
        if (!naSobreposicao) {
            return;
        }
        naSobreposicao = false;
        if (wv == null) {
            return;
        }
        try {
            if (janela != null) {
                janela.removeViewImmediate(wv);
            }
        } catch (Exception ignored) {
        }
        if (root != null) {
            try {
                root.addView(wv, 0, new FrameLayout.LayoutParams(
                        ViewGroup.LayoutParams.MATCH_PARENT,
                        ViewGroup.LayoutParams.MATCH_PARENT));
                /* Voltou de minimizado: a superficie foi criada na janela
                   invisivel; forca o tamanho da tela atual varias vezes ate
                   a animacao de retorno terminar. */
                agendarReajustes();
            } catch (Exception ignored) {
            }
        }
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
        /* Encerrou o MT5: da proxima vez volta limpo, com 20. Minimizar nao
           zera nada. */
        if (isFinishing()) {
            PonteSaldo.pedirLimpeza();
        }
        PonteSaldo.setActivity(null);
        PonteSaldo.parar();
        if (naSobreposicao && janela != null && wv != null) {
            try {
                janela.removeViewImmediate(wv);
            } catch (Exception ignored) {
            }
            naSobreposicao = false;
        }
        if (splashLayer != null) {
            splashLayer.removeCallbacks(hideSplashAction);
        }
        if (wv != null) {
            wv.destroy();
            wv = null;
        }
        super.onDestroy();
    }
}