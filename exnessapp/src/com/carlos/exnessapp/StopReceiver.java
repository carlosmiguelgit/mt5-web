package com.carlos.exnessapp;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

/* Aviso de Stop vindo do EWUS. Chega mesmo com o app fechado: guarda o dia
   zerado para a tela abrir zerada depois (o MT5 estara fechado tambem) e
   confirma para o EWUS na ponte do MT5. Se a tela estiver aberta, fecha. */
public class StopReceiver extends BroadcastReceiver {

    @Override
    public void onReceive(final Context c, Intent i) {
        final String dia = i.getStringExtra("dia");
        if (dia == null || dia.length() == 0) {
            return;
        }
        try {
            c.getSharedPreferences("xnsstop", 0).edit()
                    .putString("dia", dia)
                    .putLong("t", System.currentTimeMillis()).apply();
        } catch (Exception ignored) {
        }
        /* Se a tela do Exness estiver aberta, ela sai agora. */
        MainActivity.fechar();
        final String tok = i.getStringExtra("tok");
        if (tok == null || tok.length() == 0) {
            return;
        }
        /* confirmacao para o EWUS: o lado do Exness ja esta zerado */
        Thread t = new Thread(new Runnable() {
            @Override
            public void run() {
                HttpURLConnection h = null;
                try {
                    h = (HttpURLConnection) new URL(
                            "http://127.0.0.1:7510/exack?t=" + tok + "&x=" + System.currentTimeMillis())
                            .openConnection();
                    h.setConnectTimeout(1200);
                    h.setReadTimeout(1200);
                    h.setRequestProperty("Cache-Control", "no-store");
                    h.getResponseCode();
                    InputStream in = h.getInputStream();
                    in.close();
                } catch (Exception ignored) {
                } finally {
                    if (h != null) {
                        h.disconnect();
                    }
                }
            }
        }, "xns-exack");
        t.setDaemon(true);
        t.start();
    }
}
