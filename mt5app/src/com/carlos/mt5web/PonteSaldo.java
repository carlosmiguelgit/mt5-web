package com.carlos.mt5web;

import android.content.Context;

import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;

/* Guarda o saldo que a pagina publica e serve para a XNS no proprio aparelho,
   em http://127.0.0.1:7510/estado. Sem internet, sem cadastro e sem limite. */
public final class PonteSaldo {

    private static final int PORTA = 7510;
    /* O comando NAO expira sozinho, mas o bot so OPERA com o app central
       (EWUS) aberto: o EWUS manda um sinal de vida a cada 5 s e, se ele parar
       de chegar, o estado vira "hold" (parado na mesma hora, sem zerar nada).
       Assim abrir o MetaTrader sozinho nunca comeca uma operacao. */
    private static final long EWUS_VIVO = 120000;   /* 2 min sem sinal */
    /* Fecharam o app central (EWUS/Exness): 25 s sem sinal de vida = encerrou.
       Minimizar mantem o sinal, porque o app continua rodando. */
    /* Tempo sem sinal de vida para considerar o app FECHADO. Era 25 s, e com
       isso trocar de app (abrir o Exness, o EWUS ir para segundo plano e o
       Android estrangular os timers da pagina) ja disparava o reset: o Meta
       Trader voltava zerado, como se nunca tivesse ligado. App em segundo
       plano continua sendo app aberto, entao a folga e grande; fechar de
       verdade continua zerando na hora (onTaskRemoved/onDestroy). */
    private static final long EWUS_FECHOU = 900000;

    private static volatile String conta = "751017730";
    /* Conta escolhida no painel do EWUS. Vale para o MT5 e para o EWUS; vazia
       = a conta normal (751017730). */
    private static volatile String contaAlt = "";
    private static volatile double saldo = 0;
    private static volatile long quando = 0;
    /* Lucro fechado desde o Start do bot e flutuante das ordens abertas.
       Vao junto do /estado: e disso que o Performance do Exness tira o
       Net Profit / Loss (o que o bot fez desde que comecou). */
    private static volatile double lucroBot = 0;
    private static volatile double flutBot = 0;
    /* Sem comando nenhum (aparelho novo, dados limpos) o bot fica em "hold":
       parado, sem zerar nada. "stop" so vale quando o EWUS manda de verdade,
       senao uma instalacao nova apagava o dia que estava no aparelho. */
    private static volatile String comando = "hold";
    /* Token do Start mandado pelo EWUS: cada Start de verdade vem com um token
       novo e so ele solta a pausa da meta do dia. Sem isso um "run" antigo
       reabria o bot sozinho quando o EWUS/painel era aberto. */
    private static volatile String startTok = "";
    /* 1 = fechar o app pediu limpeza: a pagina apaga o que guardou e volta com
       20,00. Fica gravado para valer tambem na proxima abertura. */
    private static volatile int limpar = 0;
    /* Quando a ultima limpeza foi feita. Ex.: o bot mandou ordens DEPOIS de
       fecharem o app central? Entao ele nao fechou de verdade. */
    private static volatile long ultimaLimpeza = 0;
    private static volatile long ewusEm = 0;      /* ultimo sinal de vida do EWUS */
    private static volatile long xnsEm = 0;       /* ultimo sinal de vida do Exness */
    private static volatile boolean xnsPend = false;
    private static volatile long ultGrav = 0;     /* ultima gravacao do saldo */
    private static volatile String dia = "";      /* dia do saldo gravado */
    /* Ultimo sinal de vida do MT5 aberto (so informativo: /estado e o vivo). */
    private static volatile long vivoEm = 0;
    private static volatile long comandoEm = 0;
    /* Stop vindo do EWUS: token do pedido (vai junto do estado publicado pela
       pagina quando o reset e aplicado) e a confirmacao do Exness. */
    private static volatile String rst = "";
    private static volatile String exack = "";
    /* Ordens abertas e fechadas de hoje, em JSON, publicadas pela pagina do
       MT5. O EWUS le junto do /estado para mostrar o que esta aberto e o que
       fechou no dia. */
    private static volatile String posJson = "[]";
    private static volatile String histJson = "[]";
    private static volatile android.app.Activity ativa;
    /* Saques feitos no app da Exness (valor + hora). Ficam guardados aqui e a
       pagina do MT5 desconta do saldo e mostra no History; o que ja foi
       aplicado nao volta (a pagina guarda o ultimo id usado). */
    private static final java.util.List<String> saques = new java.util.ArrayList<String>();
    private static volatile long saqSeq = 0;
    private static Context ctx;
    private static ServerSocket servidor;

    private PonteSaldo() {}

    /* Guarda o estado do bot pedido pelo EWUS (run/stop/pause) para que o
       MetaTrader e o EWUS fiquem sempre sincronizados, mesmo depois de o
       MetaTrader ser fechado e aberto de novo. */
    public static void abrir(Context c) {
        if (c == null) {
            return;
        }
        ctx = c.getApplicationContext();
        try {
            /* Reabrir o MT5 (ou o proprio aparelho) nao muda o estado do bot. */
            android.content.SharedPreferences sp = ctx.getSharedPreferences("ewus", 0);
            String ultimo = sp.getString("cmd", "hold");
            if (ultimo.equals("run") || ultimo.equals("pause") || ultimo.equals("stop") || ultimo.equals("hold")) {
                comando = ultimo;
                comandoEm = sp.getLong("cmdT", System.currentTimeMillis());
            }
            /* Saldo que a pagina publicou: reabrir o MT5 continua desse valor. */
            try {
                saldo = Double.parseDouble(sp.getString("bal", "0"));
            } catch (Exception ignored2) {
            }
            dia = sp.getString("dia", "");
            rst = sp.getString("rst", "");
            contaAlt = sp.getString("contaAlt", "");
            startTok = sp.getString("stok", "");
            limpar = sp.getInt("limp", 0);
            ultimaLimpeza = sp.getLong("limpT", 0);
            /* Contas antigas de 8 numeros viram 9 (a conta de verdade tem 9). */
            if (contaAlt.length() == 8 && contaAlt.startsWith("7")) {
                contaAlt = contaAlt + "0";
                sp.edit().putString("contaAlt", contaAlt).apply();
            }
            saqSeq = sp.getLong("saqN", 0);
            String sj = sp.getString("saqL", "");
            if (sj != null && sj.length() > 2) {
                String[] partes = sj.split(";");
                for (int i = 0; i < partes.length; i++) {
                    if (partes[i] != null && partes[i].trim().length() > 0) {
                        saques.add(partes[i].trim());
                    }
                }
            }
        } catch (Exception ignored) {
        }
    }

    /* 1 = tem limpeza pedida (fecharam o app): volta do zero na proxima abertura. */
    public static int limpezaPendente() {
        return limpar;
    }

    /* Fechou o app (MT5, EWUS ou Exness): zera tudo e manda a pagina recomecar. */
    public static synchronized void pedirLimpeza() {
        limpar = 1;
        comando = "stop";
        comandoEm = System.currentTimeMillis();
        saldo = 20.00;
        flutBot = 0;
        lucroBot = 0;
        quando = 0;
        vivoEm = 0;
        ewusEm = 0;
        rst = "";
        startTok = "";
        dia = diaDeHoje();
        /* Ordens tambem saem: sem isso o Exness abria com uma ordem "Open" da
           sessao passada pendurada na tela (o processo do MT5 ficava com a
           ultima lista publicada). */
        posJson = "[]";
        histJson = "[]";
        /* Saques do dia tambem saem: sem isso o MT5 reaplicava os saques
           antigos e o saldo caia para zero na reabertura. */
        saques.clear();
        saqSeq = 0;
        ultimaLimpeza = comandoEm;
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit()
                        .putInt("limp", 1).putLong("limpT", comandoEm)
                        .putString("cmd", "stop").putLong("cmdT", comandoEm)
                        .putString("bal", "20.00").putString("rst", "")
                        .putString("stok", "")
                        .putString("saqL", "").putLong("saqN", 0)
                        .putString("dia", dia).commit();
            }
        } catch (Exception ignored) {
        }
    }

    /* A pagina ja apagou o que tinha e vai recomecar. */
    public static synchronized void limpo() {
        limpar = 0;
        ultimaLimpeza = System.currentTimeMillis();
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit().putInt("limp", 0).putLong("limpT", ultimaLimpeza).apply();
            }
        } catch (Exception ignored) {
        }
    }

    /* Token do ultimo Start pedido pelo EWUS (vazio quando nunca houve Start). */
    public static String getStartTok() {
        return startTok;
    }

    public static String getComando() {
        /* Devolve sempre o ultimo comando mandado pelo app central. Abrir, fechar
           ou reiniciar o MT5 nao para o bot: so o Stop/Pause no app central para. */
        if (!"run".equals(comando)) {
            return comando;
        }
        return "run";
    }

    /* Sinal de vida do Exness - a cada 5 s. */
    public static synchronized void hbX() {
        long agora = System.currentTimeMillis();
        if (xnsEm > 0 && agora - xnsEm > EWUS_FECHOU) {
            pedirLimpeza();
        }
        xnsEm = agora;
        xnsPend = false;
    }

    /* Sinal de vida do app central (EWUS) - a cada 5 s. */
    public static synchronized void hb() {
        long agora = System.currentTimeMillis();
        /* Ficou mais de 25 s sem sinal: o app central estava fechado. Voltou,
           entao recomeca limpo. */
        if (ewusEm > 0 && agora - ewusEm > EWUS_FECHOU) {
            pedirLimpeza();
        }
        ewusEm = agora;
    }

    /* A pagina do MT5 avisa que esta aberta (chamada pelo MT5Native.vivo()). */
    public static void vivo() {
        vivoEm = System.currentTimeMillis();
    }

    public static void definir(String acao) {
        definir(acao, "");
    }

    public static void definir(String acao, String token) {
        definir(acao, token, "");
    }

    /* "token" identifica o Stop do EWUS. Fica guardado ate o proximo Start e a
       pagina o publica junto do estado, para o EWUS confirmar o reset.
       "startTok" identifica o Start: so um token novo solta a meta batida. */
    public static void definir(String acao, String token, String startTokNovo) {
        if (acao == null) {
            return;
        }
        String c = acao.trim().toLowerCase(java.util.Locale.US);
        if (c.equals("start") || c.equals("run")) {
            comando = "run";
            rst = "";
            if (startTokNovo != null && startTokNovo.trim().length() > 0) {
                startTok = startTokNovo.trim();
            }
        } else if (c.equals("stop")) {
            comando = "stop";
            if (token != null && token.trim().length() > 0) {
                rst = token.trim();
            }
        } else if (c.equals("pause")) {
            comando = "pause";
        } else {
            return;
        }
        comandoEm = System.currentTimeMillis();
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit()
                        .putString("cmd", comando).putLong("cmdT", comandoEm)
                        .putString("rst", rst).putString("stok", startTok).apply();
            }
        } catch (Exception ignored) {
        }
    }

    public static String getRst() {
        return rst;
    }

    /* O Exness avisa que ja zerou o dia dele (chega junto do token do Stop). */
    public static void exack(String token) {
        if (token != null && token.trim().length() > 0) {
            exack = token.trim();
        }
    }

    public static String getExack() {
        return exack;
    }

    /* Conta que o MT5 e o EWUS devem mostrar (a escolhida no painel ou a
       padrao). */
    /* Toda conta mostrada tem NOVE numeros comecando em 7. Sem isso a mesma
       conta aparecia como 75101773 numa leitura e 751017730 na seguinte, e o
       zero do fim ficava piscando na tela do Exness. */
    private static String nove(String n) {
        if (n == null) {
            return "";
        }
        StringBuilder d = new StringBuilder();
        for (int i = 0; i < n.length(); i++) {
            char ch = n.charAt(i);
            if (ch >= '0' && ch <= '9') {
                d.append(ch);
            }
        }
        if (d.length() == 0) {
            return "";
        }
        if (d.length() > 9) {
            d.setLength(9);
        }
        while (d.length() < 9) {
            d.append('0');
        }
        if (d.charAt(0) != '7') {
            d.setCharAt(0, '7');
        }
        return d.toString();
    }

    public static String getConta() {
        String c = (contaAlt != null && contaAlt.length() > 0) ? contaAlt : conta;
        return nove(c);
    }

    public static void definirConta(String n) {
        String c = nove(n);
        if (c.length() != 9) {
            return;
        }
        contaAlt = c;
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit().putString("contaAlt", c).apply();
            }
        } catch (Exception ignored) {
        }
    }

    /* JSON pronto (lista de ordens abertas / fechadas de hoje). null mantem o
       que ja estava: a pagina manda so o que mudou. */
    public static void ordens(String pos, String hist) {
        if (pos != null) {
            posJson = pos;
        }
        if (hist != null) {
            histJson = hist;
        }
    }

    /* Guarda a tela aberta para poder fecha-la no Stop. */
    public static void setActivity(android.app.Activity a) {
        ativa = a;
    }

    /* Fecha o app do MetaTrader (o EWUS manda "quit" depois de tudo zerado).
       Depois de tirar a tela, encerra o processo: sem isso o servidor local
       continuava de pe e o EWUS achava que o MT5 ainda estava aberto. */
    public static void sair() {
        final android.app.Activity a = ativa;
        if (a != null) {
            a.runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    a.finishAndRemoveTask();
                }
            });
        }
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                try {
                    Thread.sleep(700);
                } catch (InterruptedException ignored) {
                }
                android.os.Process.killProcess(android.os.Process.myPid());
            }
        }, "mt5-sair");
        t.setDaemon(true);
        t.start();
    }

    /* Fechar o MT5 de verdade (nao minimizar): encerra a sessao e volta ao saldo inicial. */
    public static synchronized void encerrarMt5() {
        comando = "stop";
        comandoEm = System.currentTimeMillis();
        saldo = 20.00;
        quando = comandoEm;
        conta = "751017730";
        vivoEm = 0;
        ewusEm = 0;
        rst = "";
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit()
                        .putString("cmd", "stop").putLong("cmdT", comandoEm)
                        .putString("bal", "20.00").putString("rst", "")
                        .putString("dia", diaDeHoje()).commit();
            }
        } catch (Exception ignored) {
        }
    }
    public static void publicar(String c, double s) {
        if (c != null && c.length() > 0) {
            conta = nove(c);
        }
        saldo = s;
        quando = System.currentTimeMillis();
        gravarSaldo();
    }

    /* Publicacao completa: saldo, flutuante e lucro desde o Start do bot.
       O Exness usa o lucro no Performance (Net Profit / Loss). */
    public static void publicar(String c, double s, double flut, double lucro) {
        flutBot = flut;
        lucroBot = lucro;
        publicar(c, s);
    }

    /* Guarda o saldo (e o dia dele) para o MT5 reabrir exatamente no mesmo
       valor que o EWUS e a XNS estao mostrando. Grava no maximo a cada 2 s. */
    private static void gravarSaldo() {
        long agora = System.currentTimeMillis();
        if (agora - ultGrav < 2000) {
            return;
        }
        ultGrav = agora;
        dia = diaDeHoje();
        try {
            if (ctx != null) {
                ctx.getSharedPreferences("ewus", 0).edit()
                        .putString("bal", String.format(java.util.Locale.US, "%.2f", saldo))
                        .putString("dia", dia).apply();
            }
        } catch (Exception ignored) {
        }
    }

    public static String diaDeHoje() {
        java.util.Calendar c = java.util.Calendar.getInstance();
        return c.get(java.util.Calendar.YEAR) + "-" + c.get(java.util.Calendar.MONTH) + "-"
                + c.get(java.util.Calendar.DAY_OF_MONTH);
    }

    public static double getSaldo() {
        return saldo;
    }

    public static String getDia() {
        return (dia == null || dia.length() == 0) ? diaDeHoje() : dia;
    }

    /* Saque feito no app da Exness: entra na fila e a pagina do MT5 desconta
       do saldo na hora em que ler (funciona tambem com o MT5 fechado).
       "chave" identifica o saque no app da Exness: se o aviso chegar duas vezes
       (tentativa repetida), o mesmo saque nao entra duas vezes na fila. */
    public static synchronized long registrarSaque(double valor, String metodo, String chave) {
        if (!(valor > 0)) {
            return 0;
        }
        String m = (metodo == null || metodo.length() == 0) ? "BinancePay" : metodo.replace("|", "/").replace(";", ",");
        String k = (chave == null) ? "" : chave.replace("|", "/").replace(";", ",");
        if (k.length() > 0) {
            for (int i = 0; i < saques.size(); i++) {
                String[] p = saques.get(i).split("\\|");
                if (p.length > 4 && k.equals(p[4])) {
                    try {
                        return Long.parseLong(p[0]);
                    } catch (Exception ignored4) {
                    }
                }
            }
        }
        saqSeq = saqSeq + 1;
        String reg = saqSeq + "|" + String.format(java.util.Locale.US, "%.2f", valor) + "|"
                + System.currentTimeMillis() + "|" + m + "|" + k;
        saques.add(reg);
        if (saques.size() > 60) {
            saques.remove(0);
        }
        try {
            if (ctx != null) {
                StringBuilder sb = new StringBuilder();
                for (int i = 0; i < saques.size(); i++) {
                    if (i > 0) {
                        sb.append(';');
                    }
                    sb.append(saques.get(i));
                }
                ctx.getSharedPreferences("ewus", 0).edit()
                        .putString("saqL", sb.toString()).putLong("saqN", saqSeq).apply();
            }
        } catch (Exception ignored) {
        }
        return saqSeq;
    }

    /* Lista dos saques em JSON, para a pagina do MT5 aplicar. */
    public static synchronized String getSaques() {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < saques.size(); i++) {
            String[] p = saques.get(i).split("\\|");
            if (p.length < 3) {
                continue;
            }
            if (sb.length() > 1) {
                sb.append(',');
            }
            sb.append("{\"id\":").append(p[0]).append(",\"v\":").append(p[1])
                    .append(",\"t\":").append(p[2]).append(",\"m\":\"")
                    .append(p.length > 3 ? p[3] : "").append("\"}");
        }
        return sb.append(']').toString();
    }

    public static synchronized void iniciar() {
        if (servidor != null && !servidor.isClosed()) {
            return;
        }
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                atender();
            }
        }, "ponte-http");
        t.setDaemon(true);
        t.start();
    }

    public static synchronized void parar() {
        try {
            if (servidor != null) {
                servidor.close();
            }
        } catch (Exception ignored) {
        }
        servidor = null;
    }

    private static void atender() {
        while (true) {
            ServerSocket ss = null;
            try {
                ss = new ServerSocket(PORTA, 16, InetAddress.getByName("127.0.0.1"));
                synchronized (PonteSaldo.class) {
                    servidor = ss;
                }
                while (!ss.isClosed()) {
                    Socket s = ss.accept();
                    try {
                        responder(s);
                    } catch (Exception ignored) {
                    }
                    try {
                        s.close();
                    } catch (Exception ignored) {
                    }
                }
            } catch (Exception e) {
                try {
                    Thread.sleep(800);
                } catch (InterruptedException ignored) {
                }
            } finally {
                try {
                    if (ss != null) {
                        ss.close();
                    }
                } catch (Exception ignored) {
                }
            }
        }
    }

    /* le um campo da url (?valor=1000&metodo=BinancePay) */
    private static String valor(String linha, String campo) {
        int i = linha.indexOf(campo);
        if (i < 0) {
            return "";
        }
        int f = i + campo.length(), e = f;
        while (e < linha.length()) {
            char ch = linha.charAt(e);
            if (ch == ' ' || ch == '&' || ch == '\r' || ch == '\n') {
                break;
            }
            e++;
        }
        return linha.substring(f, e);
    }

    /* decodifica o que veio na url (Binance+Pay -> Binance Pay) */
    private static String decodificar(String s) {
        if (s == null || s.length() == 0) {
            return "";
        }
        try {
            return java.net.URLDecoder.decode(s, "UTF-8");
        } catch (Exception e) {
            return s;
        }
    }

    /* acao=start / acao=stop / acao=pause na url do /cmd */
    private static String acao(String linha) {
        int i = linha.indexOf("acao=");
        if (i < 0) {
            return "";
        }
        int f = i + 5, e = f;
        while (e < linha.length()) {
            char ch = linha.charAt(e);
            if (ch == ' ' || ch == '&' || ch == '\r' || ch == '\n') {
                break;
            }
            e++;
        }
        return linha.substring(f, e);
    }

    private static void responder(Socket s) throws Exception {
        s.setSoTimeout(1500);
        InputStream in = s.getInputStream();
        StringBuilder pedido = new StringBuilder();
        int c;
        while ((c = in.read()) != -1) {
            pedido.append((char) c);
            int n = pedido.length();
            if (n >= 4 && pedido.charAt(n - 4) == '\r' && pedido.charAt(n - 3) == '\n'
                    && pedido.charAt(n - 2) == '\r' && pedido.charAt(n - 1) == '\n') {
                break;
            }
            if (n > 4096) {
                break;
            }
        }
        String linha = pedido.toString();
        boolean opcoes = pedido.length() > 0 && pedido.charAt(0) == 'O';
        /* O MT5 (a pagina) se apresenta uma vez por segundo: e assim que a
           ponte sabe que a tela esta aberta. Fechado o MT5, o estado volta a
           "stop" sozinho (abaixo) e o bot nao opera. */
        if (linha.indexOf("/vivo") >= 0) {
            vivoEm = System.currentTimeMillis();
        }
        /* App central fechado (sumiu sem avisar): zera tudo e para o bot. */
        if (ewusEm > 0 && System.currentTimeMillis() - ewusEm > EWUS_FECHOU) {
            pedirLimpeza();
        }
        /* Exness fechado: zera uma vez so (ate ele dar sinal de vida de novo). */
        if (xnsEm > 0 && System.currentTimeMillis() - xnsEm > EWUS_FECHOU && !xnsPend) {
            xnsPend = true;
            pedirLimpeza();
        }
        /* O app central avisa que esta aberto. */
        if (linha.indexOf("/hbx") >= 0 || linha.indexOf("acao=hbx") >= 0) {
            hbX();
        } else if (linha.indexOf("/hb") >= 0 || linha.indexOf("acao=hb") >= 0) {
            hb();
        }
        String corpo;
        if (linha.indexOf("/saques") >= 0) {
            corpo = getSaques();
        } else if (linha.indexOf("/saque") >= 0) {
            double v = 0;
            try {
                String q = valor(linha, "valor=");
                if (q.length() > 0) {
                    v = Double.parseDouble(q.replace(',', '.'));
                }
            } catch (Exception ignored3) {
            }
            long id = registrarSaque(v, decodificar(valor(linha, "metodo=")), decodificar(valor(linha, "chave=")));
            corpo = "{\"ok\":" + (id > 0 ? 1 : 0) + ",\"id\":" + id + "}";
        } else if (linha.indexOf("/exack") >= 0) {
            exack(decodificar(valor(linha, "t=")));
            corpo = "{\"ok\":1}";
        } else if (linha.indexOf("/conta") >= 0) {
            String n = decodificar(valor(linha, "n="));
            definirConta(n);
            corpo = "{\"ok\":1,\"conta\":\"" + getConta() + "\"}";
        } else if (linha.indexOf("/cmd") >= 0) {
            String a = acao(linha);
            if (a.equalsIgnoreCase("quit") || a.equalsIgnoreCase("sair")) {
                sair();
                corpo = "{\"ok\":1}";
            } else if (a.equalsIgnoreCase("reset") || a.equalsIgnoreCase("limpar")) {
                pedirLimpeza();
                corpo = "{\"ok\":1,\"limpar\":1}";
            } else {
                definir(a, decodificar(valor(linha, "rst=")), decodificar(valor(linha, "tok=")));
                corpo = "{\"ok\":1,\"cmd\":\"" + getComando() + "\"}";
            }
        } else {
            corpo = opcoes ? "" : ("{\"conta\":\"" + getConta() + "\",\"bal\":"
                    + String.format(java.util.Locale.US, "%.2f", saldo)
                    + ",\"flut\":" + String.format(java.util.Locale.US, "%.2f", flutBot)
                    + ",\"lucro\":" + String.format(java.util.Locale.US, "%.2f", lucroBot)
                    + ",\"pos\":" + posJson
                    + ",\"hist\":" + histJson
                    + ",\"cmd\":\"" + getComando() + "\""
                    + ",\"tok\":\"" + startTok + "\""
                    + ",\"limpar\":" + limpar
                    + ",\"limpT\":" + ultimaLimpeza
                    + ",\"hbAgo\":" + (ewusEm > 0 ? (System.currentTimeMillis() - ewusEm) : -1)
                    + ",\"hbxAgo\":" + (xnsEm > 0 ? (System.currentTimeMillis() - xnsEm) : -1)
                    + ",\"nota\":\"saldo zerado no app encerrado\""
                    + ",\"t\":" + quando
                    + ",\"exack\":\"" + exack + "\"}");
        }
        byte[] b = corpo.getBytes("UTF-8");
        String cab = "HTTP/1.1 200 OK\r\n"
                + "Content-Type: application/json; charset=utf-8\r\n"
                + "Access-Control-Allow-Origin: *\r\n"
                + "Access-Control-Allow-Methods: GET,OPTIONS\r\n"
                + "Access-Control-Allow-Headers: *\r\n"
                + "Access-Control-Allow-Private-Network: true\r\n"
                + "Cache-Control: no-store\r\n"
                + "Content-Length: " + b.length + "\r\n"
                + "Connection: close\r\n\r\n";
        OutputStream out = s.getOutputStream();
        out.write(cab.getBytes("UTF-8"));
        out.write(b);
        out.flush();
    }
}

