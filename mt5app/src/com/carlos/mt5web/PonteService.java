package com.carlos.mt5web;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.os.Build;
import android.os.IBinder;

/* Mantem o app MT5 em primeiro plano enquanto ele esta aberto, para o WebView
   continuar rodando (e publicando o saldo na ponte) tambem quando a tela da XNS
   esta na frente. Nao faz mais nada: quem publica o saldo e a pagina. */
public class PonteService extends Service {

    private static final String CANAL = "ponte";
    private static final int ID = 7510;

    @Override
    public void onCreate() {
        super.onCreate();
        PonteSaldo.iniciar();
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
            if (nm != null) {
                NotificationChannel c = new NotificationChannel(CANAL, "Ponte MT5", NotificationManager.IMPORTANCE_MIN);
                c.setShowBadge(false);
                nm.createNotificationChannel(c);
            }
        }
        Notification.Builder b = (Build.VERSION.SDK_INT >= 26)
                ? new Notification.Builder(this, CANAL)
                : new Notification.Builder(this);
        b.setContentTitle("MetaTrader 5")
                .setContentText("Saldo sincronizado com a XNS")
                .setSmallIcon(R.drawable.splash_logo)
                .setOngoing(true);
        startForeground(ID, b.build());
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        return START_STICKY;
    }

    @Override
    public void onTaskRemoved(Intent rootIntent) {
        /* Fechar pela lista de recentes: zera tudo antes de parar a ponte. */
        PonteSaldo.pedirLimpeza();
        stopSelf();
        super.onTaskRemoved(rootIntent);
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        PonteSaldo.parar();
        super.onDestroy();
    }
}
