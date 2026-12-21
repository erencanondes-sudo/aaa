package com.konfeti.deneme;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;

/* Açılış: Android'in açılış ekranı (siyah zemin, logo) ve altında uygulamanın kendi aynı görünüşteki logo katmanı.
   Bazı telefonlar (Xiaomi/Poco gibi) Android'in açılış ekranını erken kapatır; katman o zaman da ekranı örter.
   Sayfa ana sayfayı ya da giriş ekranını çizip ekrana oturunca window.konfetiCizildi=true yapar (uygulama 0,1 saniyede bir sorar);
   katman, sayfanın o görüntüsü ekrana basılmaya hazır olunca yumuşakça kalkar. Sayfa 6 saniyede haber vermezse yine kalkar. */
public class MainActivity extends BridgeActivity {
    private volatile boolean hazir = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private FrameLayout katman;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Koşul, Capacitor kurulduktan sonra verilir: önce verilirse pencere erken oluşur ve uygulama kapanır
        SplashScreen acilis = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        katmanKoy();
        acilis.setKeepOnScreenCondition(() -> !hazir);
        handler.postDelayed(() -> {
            hazir = true;
            katmanKaldir();
        }, 6000);
        handler.post(new Runnable() {
            @Override
            public void run() {
                if (hazir) return;
                WebView webView = bridge.getWebView();
                webView.evaluateJavascript("window.konfetiCizildi===true", (sonuc) -> {
                    if (hazir || !"true".equals(sonuc)) return;
                    hazir = true;
                    webView.postVisualStateCallback(0, new WebView.VisualStateCallback() {
                        @Override
                        public void onComplete(long istek) {
                            katmanKaldir();
                        }
                    });
                });
                handler.postDelayed(this, 100);
            }
        });
    }

    /* Siyah zemin, ortada açılış ekranındakiyle aynı boyda logo (Android 12 ve sonrasında simge alanı 288dp) */
    private void katmanKoy() {
        katman = new FrameLayout(this);
        katman.setBackgroundColor(0xFF000000);
        katman.setClickable(true);
        ImageView logo = new ImageView(this);
        logo.setImageResource(R.drawable.acilis_logo);
        int boy = Math.round(288 * getResources().getDisplayMetrics().density);
        katman.addView(logo, new FrameLayout.LayoutParams(boy, boy, Gravity.CENTER));
        ((ViewGroup) getWindow().getDecorView()).addView(katman, new ViewGroup.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    /* Katman 0,15 saniyede kaybolur; sayfaya haber verilir (bekleyen açılış konfetisi başlar) */
    private void katmanKaldir() {
        if (katman == null) return;
        FrameLayout giden = katman;
        katman = null;
        bridge.getWebView().evaluateJavascript("window.acilisBitti&&acilisBitti()", null);
        giden.animate().alpha(0f).setDuration(150).withEndAction(() -> ((ViewGroup) getWindow().getDecorView()).removeView(giden));
    }
}
