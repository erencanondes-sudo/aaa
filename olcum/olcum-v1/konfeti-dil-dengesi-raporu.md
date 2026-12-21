# Konfeti – dil dengesi ölçümü (Klasik)

Oyun sürümü: depo `1e2bf2b` (21 Aralık 2026). Dil başına 10.000 tahta, tohum `konfeti-1`, süre 120 sn. Bot ayarları henüz tahmindir; gerçek oyuncu kaydıyla ayarlanmadı.

## Sonuç

- **Ham puanla diller eşit değil.** Orta seviyede 36 dil çiftinin 30'u %47–53 dışında. İspanyolca Türkçeyi %72, Lehçeyi %80 yeniyor.
- **Sözlük boyu tek başına belirleyici değil.** En büyük sözlük Lehçede, ama en düşük puanı da Lehçe alıyor: kelimelerinin çoğu seyrek çekim, oyuncu bunları bilmiyor.
- **Dil katsayısı orta seviyeyi düzeltiyor:** 36 çiftin hepsi hedefte (en uç %51,2).
- **Aynı katsayı öteki seviyelere tam uymuyor.** Kötüde Lehçe geride kalıyor. İyide ve çok iyide Lehçe öne geçiyor; çok iyide Türkçe de geride kalıyor.
- **Katsayılar henüz oyuna konmamalı.** Düelloda Klasik mod kodu yok; tahtanın nasıl üretileceği katsayıları %6–15 değiştiriyor (aşağıda "Tahta seçimi").

## Kelime sayıları

"Geçerli kelime": o tahtada jokerle birlikte kurulabilen bütün sözlük kelimeleri. "Bulduğu": botun 120 saniyede yazdığı ortalama kelime.

| Dil | Sözlük | Tahtadaki geçerli kelime (ortalama; ortanca) | kötü: bulduğu | orta: bulduğu | iyi: bulduğu | çok iyi: bulduğu |
|---|---|---|---|---|---|---|
| Türkçe | 32956 | 183; 158 | 7.7 | 12.4 | 18.4 | 24.7 |
| İngilizce | 104829 | 503; 413 | 7.4 | 12.5 | 19.4 | 26.6 |
| İspanyolca | 145337 | 744; 611 | 8.6 | 13.7 | 20.6 | 28.0 |
| Almanca | 65547 | 292; 240 | 7.5 | 12.4 | 18.8 | 25.6 |
| Fransızca | 103708 | 521; 422 | 8.1 | 13.1 | 19.8 | 27.0 |
| İtalyanca | 76764 | 403; 333 | 8.4 | 13.3 | 19.9 | 27.0 |
| Portekizce | 337213 | 1360; 1104 | 8.7 | 13.7 | 20.5 | 27.9 |
| Felemenkçe | 66687 | 315; 267 | 7.3 | 12.3 | 19.0 | 26.1 |
| Lehçe | 466193 | 517; 426 | 5.3 | 10.2 | 16.6 | 24.3 |

## Puanlar

**Ortalama** ± standart sapma (en düşük %10'un sınırı / ortanca / en yüksek %10'un sınırı)

| Dil | kötü | orta | iyi | çok iyi |
|---|---|---|---|---|
| Türkçe | **284** ± 134 (120 / 270 / 470) | **469** ± 179 (250 / 455 / 710) | **718** ± 235 (430 / 700 / 1035) | **987** ± 287 (625 / 970 / 1370) |
| İngilizce | **273** ± 145 (90 / 260 / 470) | **480** ± 202 (220 / 470 / 750) | **758** ± 276 (400 / 755 / 1120) | **1079** ± 343 (630 / 1070 / 1525) |
| İspanyolca | **376** ± 163 (175 / 370 / 590) | **629** ± 220 (350 / 625 / 915) | **963** ± 289 (590 / 965 / 1335) | **1345** ± 355 (885 / 1345 / 1795) |
| Almanca | **340** ± 165 (135 / 330 / 555) | **586** ± 222 (300 / 575 / 880) | **912** ± 296 (530 / 905 / 1305) | **1277** ± 358 (810 / 1270 / 1745) |
| Fransızca | **332** ± 167 (120 / 320 / 555) | **558** ± 228 (260 / 550 / 860) | **874** ± 310 (460 / 870 / 1275) | **1235** ± 375 (740 / 1240 / 1715) |
| İtalyanca | **366** ± 159 (170 / 355 / 580) | **604** ± 209 (340 / 595 / 875) | **936** ± 276 (585 / 930 / 1300) | **1311** ± 338 (885 / 1295 / 1750) |
| Portekizce | **349** ± 161 (145 / 340 / 560) | **583** ± 219 (305 / 580 / 865) | **894** ± 291 (520 / 895 / 1265) | **1258** ± 358 (800 / 1260 / 1710) |
| Felemenkçe | **276** ± 146 (95 / 265 / 475) | **485** ± 202 (230 / 470 / 750) | **769** ± 275 (420 / 755 / 1135) | **1101** ± 341 (655 / 1095 / 1550) |
| Lehçe | **194** ± 125 (40 / 180 / 365) | **389** ± 187 (155 / 380 / 635) | **662** ± 265 (325 / 650 / 1010) | **1022** ± 339 (585 / 1015 / 1465) |

## Dil katsayısı (puan × katsayı)

Türkçe orta ortalaması ÷ dilin orta ortalaması:

| | Türkçe | İngilizce | İspanyolca | Almanca | Fransızca | İtalyanca | Portekizce | Felemenkçe | Lehçe |
|---|---|---|---|---|---|---|---|---|---|
| **Orta (kullanılan)** | **1.000** | **0.978** | **0.746** | **0.801** | **0.842** | **0.777** | **0.805** | **0.968** | **1.206** |
| kötü için ayrı hesaplansa | 1.000 | 1.038 | 0.755 | 0.835 | 0.854 | 0.776 | 0.812 | 1.029 | 1.461 |
| iyi için ayrı hesaplansa | 1.000 | 0.948 | 0.746 | 0.787 | 0.821 | 0.767 | 0.804 | 0.933 | 1.084 |
| çok iyi için ayrı hesaplansa | 1.000 | 0.915 | 0.734 | 0.773 | 0.799 | 0.753 | 0.785 | 0.897 | 0.966 |

## Aynı seviyedeki botların yarışı

| Seviye | Hedef | Ham: hedef dışı çift | Katsayılı: hedef dışı çift | Katsayılı en uç |
|---|---|---|---|---|
| kötü | %45–55 | 26 / 36 | 8 / 36 | %61.5 (IT–PL) |
| orta | %47–53 | 30 / 36 | 0 / 36 | %51.2 (ES–PL) |
| iyi | %45–55 | 28 / 36 | 7 / 36 | %42.2 (TR–PL) |
| çok iyi | %45–55 | 27 / 36 | 12 / 36 | %31.4 (TR–PL) |

Orta seviye, satırdaki dilin kazanma yüzdesi: ham → katsayılı

| | TR | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|---|
| **TR** | – | 48 → 49.8 | 28 → 48.9 | 34 → 49.5 | 38 → 49.5 | 31 → 49.1 | 34 → 49.0 | 48 → 50.0 | 62 → 50.5 |
| **EN** | 52 → 50.2 | – | 31 → 49.3 | 36 → 49.7 | 40 → 49.7 | 33 → 49.5 | 36 → 49.4 | 49 → 50.1 | 63 → 50.5 |
| **ES** | 72 → 51.1 | 69 → 50.7 | – | 56 → 50.5 | 59 → 50.4 | 53 → 50.3 | 56 → 50.1 | 69 → 50.9 | 80 → 51.2 |
| **DE** | 66 → 50.5 | 64 → 50.3 | 44 → 49.5 | – | 53 → 50.0 | 47 → 49.8 | 50 → 49.7 | 63 → 50.4 | 75 → 50.9 |
| **FR** | 62 → 50.5 | 60 → 50.3 | 41 → 49.6 | 47 → 50.0 | – | 44 → 49.8 | 47 → 49.7 | 59 → 50.4 | 71 → 50.8 |
| **IT** | 69 → 50.9 | 67 → 50.5 | 47 → 49.7 | 53 → 50.2 | 56 → 50.2 | – | 53 → 49.8 | 66 → 50.7 | 78 → 51.1 |
| **PT** | 66 → 51.0 | 64 → 50.6 | 44 → 49.9 | 50 → 50.3 | 53 → 50.3 | 47 → 50.2 | – | 63 → 50.8 | 75 → 51.1 |
| **NL** | 52 → 50.0 | 51 → 49.9 | 31 → 49.1 | 37 → 49.6 | 41 → 49.6 | 34 → 49.3 | 37 → 49.2 | – | 63 → 50.5 |
| **PL** | 38 → 49.5 | 37 → 49.5 | 20 → 48.8 | 25 → 49.1 | 29 → 49.2 | 22 → 48.9 | 25 → 48.9 | 37 → 49.5 | – |

Katsayılıyken hedef dışında kalanlar (ilk dilin kazanma yüzdesi):

- **kötü:** TR–PL 60.7, EN–PL 57.1, ES–PL 61.0, DE–PL 58.6, FR–PL 59.6, IT–PL 61.5, PT–PL 60.8, NL–PL 57.0
- **iyi:** TR–PL 42.2, EN–PL 44.9, ES–PL 42.7, DE–PL 43.8, FR–PL 44.5, IT–PL 43.4, PT–PL 43.0
- **çok iyi:** TR–EN 43.7, TR–FR 44.6, TR–NL 42.9, TR–PL 31.4, EN–PL 37.2, ES–NL 44.9, ES–PL 32.5, DE–PL 34.1, FR–PL 35.9, IT–PL 33.4, PT–PL 33.6, NL–PL 37.7

Her seviye kendi katsayısını kullansaydı dört seviyede de hedef dışı çift kalmazdı.

## İngilizce sözlük boyutu

Orta seviye; "ham" sütunları İngilizcenin katsayısız kazanma yüzdesi:

| Boyut | Kelime | Orta: bulduğu | Orta: puan | Katsayı | ham, TR karşısında | ham, ES karşısında | ham, DE karşısında | ham, FR karşısında | ham, IT karşısında | ham, PT karşısında | ham, NL karşısında | ham, PL karşısında |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 60 | 42070 | 12.6 | 520 | 0.902 | 57.7 | 35.3 | 41.3 | 45.0 | 38.3 | 41.1 | 55.0 | 68.6 |
| 70 | 60579 | 12.6 | 493 | 0.951 | 53.5 | 32.1 | 37.9 | 41.5 | 34.8 | 37.7 | 51.1 | 64.8 |
| 95 (oyundaki) | 104829 | 12.5 | 480 | 0.978 | 51.7 | 30.8 | 36.5 | 40.0 | 33.5 | 36.3 | 49.4 | 62.8 |

Sözlük küçüldükçe İngilizcenin puanı artıyor. Olası neden: taş sıklıkları sözlükten hesaplanıyor ve küçük sözlükte bilinen kelimelere uygun harfler daha çok geliyor; bunu ayrıca sınamadım. Türkçeye en yakın olan 95.

## Tahta seçimi: katsayıyı en çok bu değiştiriyor

Bugün Klasik yalnız Kelime Serüveni'nde var; orada en az 60 kelime çıkmayan tahta yeniden çekiliyor. Türkçede çekilen beş tahtadan biri böyle eleniyor, Almancada dokuzda biri, öteki dillerde yirmide biri ya da daha azı. Düellonun bugünkü (Çetrefilli) açılış tahtasında bu koşul yok ve zor harf ayarı var. O tahta sabit tutulup ölçülünce Türkçe daha geride kalıyor ve katsayılar şöyle oluyor:

| Türkçe | İngilizce | İspanyolca | Almanca | Fransızca | İtalyanca | Portekizce | Felemenkçe | Lehçe |
|---|---|---|---|---|---|---|---|---|
| 1.000 | 0.848 | 0.647 | 0.755 | 0.738 | 0.684 | 0.688 | 0.869 | 1.064 |

Düello Klasik'inin harf üretimi kesinleşince ölçüm onunla yinelenmeli.

## Yöntem

- **Oyundan alınanlar:** harf çekimi, 60 kelime koşulu, jokerli kelime kuralı, kelime puanı ve 120 saniye oyunun kendi dosyalarından çalışıyor. Yalnız rastgele sayı kaynağı tohumlu olanla değiştirildi.
- **Doğrudan kullanılamayan:** Serüven'deki Klasik'in hedefleri (kelime sayma, 90–120 sn). Onun yerine kelime uzunluğu puanı ve düello süresi (120 sn) kullanıldı.
- **Sıklık:** FrequencyWords (Hermit Dave, OpenSubtitles 2018), tam listeler, commit `525f9b5`, içerik lisansı CC BY-SA 4.0. Yalnız ölçümde kullanıldı. Yazılışlar her dilin kendi betiğindeki kuralla çevrildi; aynı yazılışa düşenler toplandı.
- **Türkçe kökler:** biçimler zeyrek 1.1.0 (MIT ve Apache 2.0) ile çözümlendi. Biçim sözlükteyse sayısı kendisine, değilse sözlükteki en uzun gövdesine yazıldı (geldi → GELMEK, kitapçılar → KİTAPÇI). İki köke de uyan biçimlerin sayısı, köklerin sıklığıyla orantılı bölündü.
- **Türkçe hata payı:** 200 sık ve 200 seyrek örneği tek tek okudum; açık yanlış %2–3 (yüzden → YÜZ, yenileriz → YENİ gibi), tartışmalı olanlarla yaklaşık %5. Bu benim okumam, dil uzmanı denetimi değil. Listedeki kelimelerin %12'si hiçbir sözlük kelimesine bağlanmadı (özel adlar, "mı/da" ekleri, 8 harften uzun fiiller).

## Kontrol edilenler

- Aynı tohumla iki çalıştırma birebir aynı sonucu verdi (200 tahta). Hız için yapılan ön eleme kapatılınca da sonuç değişmedi.
- Farklı tohumla 10.000 tahta: katsayılar en çok yaklaşık %2 oynadı. Üçüncü ondalık kesin sayılmamalı.
- İngilizce 95, oyunun betiğiyle yeniden üretildi; oyundaki sözlükle aynı çıktı (104.829 kelime).
- Tahmini bot ayarları tek tek değiştirildi (10 deneme, 3.000 tahta). Orta her seferinde hedefte kaldı. Katsayılar çoğunlukla %1–4 oynadı; en çok %8 (Portekizce, yavaşlama kapalıyken). Lehçe ayrıksı: bilgi eşiğine göre 1,12–1,33.
- Oyun deposunda hiçbir dosya değişmedi, GitHub'a hiçbir şey yüklenmedi.

## Kontrol edilemeyenler

- Botların gerçek insanlara benzeyip benzemediği; oynanmış oyun kaydı gerekiyor.
- Jokerli kelimeyi görmek insan için daha zor olabilir; botlar için fark yok.
- Sıklık listesi film alt yazısından. Kişi adları da sayıldığı için ada benzeyen kelimeler olduğundan sık görünür.
- Türkçede çekimlerin sıklığı köke toplandı, öteki dillerde her çekim kendi sıklığıyla kaldı. Bu, Türkçe botu görece daha bilgili yapıyor olabilir; etkisi ayrıca ölçülmedi.

## Benim verdiğim kararlar

1. Bulma: verilen yüzde, 4 harfe kadar olan ve milyonda 100'den sık geçen kelimeler için geçerli. Her fazla harf 0,85 ile, sıklıktaki her 10 kat düşüş 0,80 ile çarpıyor.
2. Hız: verilen saniye başlangıç hızıdır; kolay kelimeler bittikçe en çok 4 katına uzuyor. Bu yüzden orta bot 120 saniyede yaklaşık 10–14 kelime yazıyor. Süreler rastgele dağılıyor.
3. Bot kolay kelimeleri öne alma eğiliminde; uzun kelimeyi puanı için özellikle aramıyor, yanlış kelime denemiyor.
4. Yarış tek oyunluk. Bir dilin her tahtası öteki dilin her tahtasıyla karşılaştırıldı; eşitlik yarım galibiyet. Katsayılı puan yuvarlanmadı.
5. Katsayı, ortalama puanların oranı.
6. Portekizcede Brezilya sıklık listesi kullanıldı (oyunun betiği de onu kullanıyor).
7. İngilizce 60 ve 70 için taş sıklıkları o boyuttan yeniden hesaplandı.
8. İstenmeyen iki ek ölçüm yaptım: düello tahtası ve ayar duyarlılığı.
