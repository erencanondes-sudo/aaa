package com.konfeti.deneme;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

/* Android'in açılış ekranı (siyah zemin, simge) sayfa tamamen yüklenene kadar ekranda kalır;
   böylece açılışta tek, kesintisiz bir logo ekranı görünür. Sayfa 4 saniyede yüklenmezse yine kapanır. */
public class MainActivity extends BridgeActivity {
    private volatile boolean hazir = false;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Koşul, Capacitor kurulduktan sonra verilir: önce verilirse pencere erken oluşur ve uygulama kapanır
        SplashScreen acilis = SplashScreen.installSplashScreen(this);
        super.onCreate(savedInstanceState);
        acilis.setKeepOnScreenCondition(() -> !hazir);
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) {
                hazir = true;
            }
        });
        new Handler(Looper.getMainLooper()).postDelayed(() -> hazir = true, 4000);
    }
}
