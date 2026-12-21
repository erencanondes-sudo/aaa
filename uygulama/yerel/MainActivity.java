package com.konfeti.deneme;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

/* Android'in açılış ekranı (siyah zemin, logo) sayfa ana sayfayı ya da giriş ekranını çizene kadar kalır
   (sayfa window.konfetiCizildi=true yapar; uygulama bunu 0,1 saniyede bir sorar).
   Sayfa 6 saniyede haber vermezse açılış ekranı yine kapanır. */
public class MainActivity extends BridgeActivity {
    private volatile boolean hazir = false;
    private final Handler handler = new Handler(Looper.getMainLooper());

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Koşul, Capacitor kurulduktan sonra verilir: önce verilirse pencere erken oluşur ve uygulama kapanır
        SplashScreen acilis = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        acilis.setKeepOnScreenCondition(() -> !hazir);
        handler.postDelayed(() -> hazir = true, 6000);
        handler.post(new Runnable() {
            @Override
            public void run() {
                if (hazir) return;
                bridge.getWebView().evaluateJavascript("window.konfetiCizildi===true", (sonuc) -> {
                    if ("true".equals(sonuc)) hazir = true;
                });
                handler.postDelayed(this, 100);
            }
        });
    }
}
