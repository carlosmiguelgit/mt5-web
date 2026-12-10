package com.carlos.exnessapp;

import android.app.Service;
import android.content.Intent;
import android.os.IBinder;

/* Fechar o Exness (lista de recentes) encerra a sessao: o MT5 volta para 20,00
   e a tela abre limpa na proxima vez. Minimizar nao faz nada. */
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
        try {
            MainActivity.encerrou();
        } catch (Exception ignored) {
        }
        stopSelf();
        super.onTaskRemoved(raiz);
    }
}