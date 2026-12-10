package com.carlos.ewus;

import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Calendar;

/* Stop de verdade: o EWUS comanda a sequencia inteira, sem depender de o
   MetaTrader estar aberto ou na tela.

   1. manda "stop" + token para a ponte do MT5 (se ela estiver viva);
   2. abre o MetaTrader com o mesmo pedido no Intent (funciona com ele fechado);
   3. espera o MT5 publicar o token junto do estado zerado (20,00, sem ordens);
   4. avisa o Exness para zerar o dia (broadcast nativo, funciona fechado) e
      espera a confirmacao dele na ponte;
   5. manda o MetaTrader fechar e o Exness fecha ao receber o aviso.

   Se algo falhar no meio, o token fica guardado: na proxima abertura do EWUS
   a sequencia recomeca de onde parou. */
public final class Parada {

    private static final String PONTE = "http://127.0.0.1:7510";
    private static volatile boolean rodando = false;
    private static volatile String etapa = "";

    private Parada() {}

    /* "parando:mt5" / "parando:exness" / "parado" */
    public static String estado() {
        return rodando ? ("parando:" + etapa) : "parado";
    }

    private static SharedPreferences sp(Context c) {
        return c.getSharedPreferences("ewus_parada", 0);
    }

    public static void iniciar(final Context c) {
        if (rodando || c == null) {
            return;
        }
        rodando = true;
        final Context app = c.getApplicationContext();
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    executar(app);
                } catch (Exception ignored) {
                } finally {
                    etapa = "";
                    rodando = false;
                }
            }
        }, "ewus-parada");
        t.setDaemon(true);
        t.start();
    }

    private static void executar(Context c) {
        String tok = sp(c).getString("tok", "");
        if (tok.length() == 0) {
            tok = String.valueOf(System.currentTimeMillis());
        }
        sp(c).edit().putString("tok", tok).putLong("ts", System.currentTimeMillis()).apply();

        boolean jaZerou = "exness".equals(sp(c).getString("fase", ""));
        if (!jaZerou) {
            etapa = "mt5";
            comando("stop", tok);
            /* Se a ponte responde, o pedido ja chegou: nao abre o MT5 na cara
               do usuario. So abre quando o MT5 esta fechado de verdade. */
            boolean mt5 = esperarMT5(tok, 12000);
            if (!mt5) {
                abrirMT5(c, tok);
                mt5 = esperarMT5(tok, 45000);
            }
            if (!mt5) {
                /* O MT5 nao confirmou: guarda o pedido e tenta de novo na
                   proxima abertura do EWUS. Nao mexe no Exness. */
                return;
            }
            sp(c).edit().putString("fase", "exness").apply();
        }

        etapa = "exness";
        for (int i = 0; i < 2; i++) {
            avisarExness(c, tok);
            if (esperarExness(tok, 6000)) {
                break;
            }
        }

        /* O dia do MT5 ja zerou: libera o token mesmo que o Exness nao tenha
           confirmado, senao a proxima abertura do EWUS repetiria o Stop (e
           abriria o MT5) para sempre. */
        sp(c).edit().remove("tok").remove("fase").remove("ts").apply();
        comando("quit", "");
    }

    private static String diaHoje() {
        Calendar c = Calendar.getInstance();
        return c.get(Calendar.YEAR) + "-" + c.get(Calendar.MONTH) + "-"
                + c.get(Calendar.DAY_OF_MONTH);
    }

    private static void abrirMT5(Context c, String tok) {
        try {
            Intent i = new Intent();
            i.setComponent(new ComponentName("com.carlos.mt5web", "com.carlos.mt5web.MainActivity"));
            i.putExtra("acao", "stop");
            i.putExtra("rst", tok);
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK
                    | Intent.FLAG_ACTIVITY_CLEAR_TOP
                    | Intent.FLAG_ACTIVITY_SINGLE_TOP
                    | Intent.FLAG_ACTIVITY_RESET_TASK_IF_NEEDED);
            c.startActivity(i);
        } catch (Exception ignored) {
        }
    }

    private static void avisarExness(Context c, String tok) {
        try {
            Intent i = new Intent("com.carlos.exnessapp.STOP");
            i.setComponent(new ComponentName("com.carlos.exnessapp", "com.carlos.exnessapp.StopReceiver"));
            i.putExtra("dia", diaHoje());
            i.putExtra("tok", tok);
            c.sendBroadcast(i);
        } catch (Exception ignored) {
        }
    }

    private static void comando(String acao, String tok) {
        String u = PONTE + "/cmd?acao=" + acao + "&x=" + System.currentTimeMillis();
        if (tok != null && tok.length() > 0) {
            u += "&rst=" + tok;
        }
        get(u, 900);
    }

    private static boolean esperarMT5(String tok, long ms) {
        long fim = System.currentTimeMillis() + ms;
        long ultimoAviso = 0;
        while (System.currentTimeMillis() < fim) {
            String j = get(PONTE + "/estado?x=" + System.currentTimeMillis(), 700);
            /* O dia esta zerado: marca do Stop de hoje, sem posicao aberta e
               saldo de volta em 20. Nao exige que o token seja o mesmo: um
               Stop repetido nao pode abrir o MT5 para sempre. */
            if (j != null
                    && j.indexOf("\"stp\":\"" + diaHoje() + "\"") >= 0
                    && j.indexOf("\"pos\":[]") >= 0
                    && j.indexOf("\"cmd\":\"run\"") < 0
                    && Math.abs(saldo(j) - 20.0) < 0.02) {
                return true;
            }
            /* insistiu? reenvia o comando a cada 15 s (a pagina pode ter
               recarregado e perdido o primeiro aviso) */
            long agora = System.currentTimeMillis();
            if (agora - ultimoAviso > 15000) {
                ultimoAviso = agora;
                comando("stop", tok);
            }
            dormir(350);
        }
        return false;
    }

    private static boolean esperarExness(String tok, long ms) {
        long fim = System.currentTimeMillis() + ms;
        while (System.currentTimeMillis() < fim) {
            String j = get(PONTE + "/estado?x=" + System.currentTimeMillis(), 700);
            if (j != null && j.indexOf("\"exack\":\"" + tok + "\"") >= 0) {
                return true;
            }
            dormir(300);
        }
        return false;
    }

    /* ultimo "bal" do estado (o que a pagina publicou na ponte) */
    private static double saldo(String j) {
        try {
            int i = j.lastIndexOf("\"bal\":");
            if (i < 0) {
                return -1;
            }
            int f = i + 6;
            int e = f;
            while (e < j.length()) {
                char ch = j.charAt(e);
                if (ch == ',' || ch == '}' || ch == ' ') {
                    break;
                }
                e++;
            }
            return Double.parseDouble(j.substring(f, e));
        } catch (Exception e) {
            return -1;
        }
    }

    private static String get(String url, int timeout) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(timeout);
            c.setReadTimeout(timeout);
            c.setRequestProperty("Cache-Control", "no-store");
            if (c.getResponseCode() != 200) {
                return null;
            }
            InputStream in = c.getInputStream();
            try {
                ByteArrayOutputStream out = new ByteArrayOutputStream();
                byte[] buf = new byte[8192];
                int n;
                while ((n = in.read(buf)) > 0) {
                    out.write(buf, 0, n);
                    if (out.size() > 524288) {
                        break;
                    }
                }
                return new String(out.toByteArray(), "UTF-8");
            } finally {
                in.close();
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (c != null) {
                c.disconnect();
            }
        }
    }

    private static void dormir(long ms) {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException ignored) {
        }
    }
}
