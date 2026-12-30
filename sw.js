const CACHE_NAME = "konfeti-v281";

/* Bir sürümün kod dosyaları: kurulurken hepsi birlikte bu sürümün önbelleğine iner; biri inmezse yeni sürüm kurulmaz, eskisi sürer.
   Yeni dosya eklenince buraya da yazılmalı. */
const KOD = [
  "./index.html", "./manifest.json", "./icon-192.png", "./icon-512.png", "./css/style.css",
  "./js/sunucu.js", "./js/tur.js", "./js/app.js", "./js/duello.js", "./js/turnuva.js", "./js/seruven.js", "./js/sakinmod.js",
  "./js/testoyunu.js", "./js/testoyunu2.js", "./js/testoyunu3.js", "./js/testoyunu4.js", "./js/testtohum.js", "./js/ceviritesti.js", "./js/avatartesti.js",
  "./shared/oyun.js",
  "./diller/tr.js", "./diller/en.js", "./diller/es.js", "./diller/de.js", "./diller/fr.js", "./diller/it.js", "./diller/pt.js", "./diller/nl.js", "./diller/pl.js",
  "./lib/firebase/firebase-app-compat.js", "./lib/firebase/firebase-auth-compat.js", "./lib/firebase/firebase-analytics-compat.js", "./lib/firebase/firebase-messaging-compat.js"
];

/* Yeni sürüm kurulunca bekler (eski sayfa eski sürümün dosyalarıyla sürer); sayfa uygun anda "devral" der (app.js surumDevral),
   ya da uygulama kapanınca devreye girer. Devreye girince eski önbellekler silinir. */
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.addAll(KOD.map(function (u) { return new Request(u, { cache: "no-cache" }); }));
    })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys
          .filter(function (key) {
            return key !== CACHE_NAME;
          })
          .map(function (key) {
            return caches.delete(key);
          })
      );
    })
  );
  self.clients.claim();
});

/* Sayfa ve kod/tasarım dosyaları yalnız bu sürümün önbelleğinden verilir (arkada tek tek yenilenmez); önbellekte yoksa internetten.
   Resimler, sözlükler (diller/*-kelimeler.js) ve kelime çevirileri (diller/ceviri/*-ceviri.js) seyrek değiştiği için
   yalnızca telefonda yoksa indirilip saklanır (çeviriler önceden yüklenmez; ilk kullanımda iner). */
self.addEventListener("fetch", function (event) {
  const url = new URL(event.request.url);

  // Sunucu, Firebase ve başka sitelere giden istekler, GET olmayan istekler, yapay reklamlar ve resim paneli (panel.html)
  // hiç karışmadan ağa gider.
  if (event.request.method !== "GET" || url.origin !== self.location.origin || url.pathname.indexOf("/reklam/") !== -1 || url.pathname.endsWith("/panel.html")) {
    return;
  }

  const sayfa = event.request.mode === "navigate";
  const anahtar = sayfa ? "./index.html" : event.request;
  const kod = sayfa || /\.(js|css|html)$/.test(url.pathname) && !url.pathname.endsWith("-kelimeler.js") && !url.pathname.endsWith("-ceviri.js");

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(anahtar, { ignoreSearch: kod }).then(function (kopya) {
        if (kopya) return kopya;
        // "no-cache": tarayıcının ara belleğindeki kopya (GitHub Pages 10 dk saklatıyor) sunucuya sorulmadan kullanılmaz
        return fetch(sayfa ? "./index.html" : event.request, { cache: "no-cache" }).then(function (yanit) {
          if (!kod && yanit.ok && !yanit.redirected) cache.put(anahtar, yanit.clone());
          return yanit;
        }).catch(function () {
          return Response.error();
        });
      });
    })
  );
});

/* Sayfa "sozlukler" mesajıyla bütün dillerin sözlüklerini ister: telefonda olmayanlar sırayla indirilip önbelleğe konur
   (belleğe yüklenmez; oyun dili değişince internet beklemeden açılır) */
self.addEventListener("message", function (event) {
  if (event.data && event.data.t === "devral") return self.skipWaiting();
  if (!event.data || event.data.t !== "sozlukler") return;
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      return event.data.diller.reduce(function (onceki, dil) {
        const adres = new URL("diller/" + dil + "-kelimeler.js", self.registration.scope).href;
        return onceki.then(function () {
          return cache.match(adres).then(function (kopya) {
            if (kopya) return;
            return fetch(adres, { cache: "no-cache" }).then(function (yanit) {
              if (yanit.ok && !yanit.redirected) return cache.put(adres, yanit);
            });
          }).catch(function () {});
        });
      }, Promise.resolve());
    })
  );
});

/* Bildirimler (Firebase Cloud Messaging). Bildirime basılınca uygulama Oyunlarım'da açılır. */
self.addEventListener("push", function (event) {
  let veri = {};
  try { veri = event.data.json(); } catch (e) {}
  const n = veri.notification || {};
  event.waitUntil(Promise.all([
    self.registration.showNotification(n.title || "Konfeti", {
      body: n.body || "",
      icon: "./icon-192.png"
    }),
    // Açık uygulama listesini yeniler (düello listesi yalnız açılışta ve bildirim gelince sunucudan alınır)
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (pencereler) {
      pencereler.forEach(function (p) { p.postMessage("yenile"); });
    })
  ]));
});

self.addEventListener("notificationclick", function (event) {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (pencereler) {
      if (pencereler.length) {
        pencereler[0].postMessage("oyunlarim");
        return pencereler[0].focus();
      }
      return self.clients.openWindow("./?oyunlarim");
    })
  );
});
