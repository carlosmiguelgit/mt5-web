package com.carlos.ewus;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/* Fechar o EWUS (lista de recentes) encerra a sessao: o MT5 volta para 20,00 e
   o painel reabre limpo. So minimizar nao faz nada. */
public class Vigia extends Service {

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent raiz) {
        android.util.Log.i("EWUSRESET", "onTaskRemoved do EWUS");
        try {
            MainActivity.encerrou();
        } catch (Exception ignored) {
        }
        stopSelf();
        super.onTaskRemoved(raiz);
    }
}