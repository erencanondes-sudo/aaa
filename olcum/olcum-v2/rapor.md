# Konfeti – dil dengesi ölçümü, sürüm 2 (Klasik)

Bot, 20 gerçek oyuna (Türkçe, 120 sn, tek oyuncu) göre yenilendi ve eski ölçüm yinelendi: 9 dil, dil başına 10.000 tahta, aynı tohum, oyunun aynı sürümü (`1e2bf2b`; harf üretimi, sözlükler ve puan kuralı 22 Aralık'taki `29843be`'de de aynı).

## Sonuç

- **Tek katsayı artık üç seviyede tutuyor.** Kötü, orta ve iyide 36 dil çiftinin hepsi hedefte. Çok iyide 9 çift dışarıda; çoğunda Portekizce var.
- **En büyük değişiklik Lehçede:** 1,21'den 0,86'ya indi. Olası neden: eski bot seyrek kelimeleri hiç bilmiyordu, Lehçe sözlüğün %60'ı ise sıklık listesinde hiç yok.
- **Türkçe artık her seviyede en düşük puanı alan dil.** Bu yüzden bütün katsayılar 1'in altında.
- **Kontrol tutmadı:** 1–15 ile ayarlanan bot, 16–20 için ortalama 727 puan bekledi, gerçek 951 çıktı. Tahtaların sırasını doğru bildi, puanı düşük tahmin etti.

## Yeni katsayılar (puan × katsayı)

| Dil | Eski (orta) | **Yeni (orta)** | Yeni, kötüden | Yeni, iyiden | Yeni, çok iyiden |
|---|---|---|---|---|---|
| Türkçe | 1,00 | **1,00** | 1,00 | 1,00 | 1,00 |
| İngilizce | 0,98 | **0,84** | 0,85 | 0,84 | 0,85 |
| İspanyolca | 0,75 | **0,71** | 0,71 | 0,72 | 0,74 |
| Almanca | 0,80 | **0,79** | 0,81 | 0,79 | 0,80 |
| Fransızca | 0,84 | **0,76** | 0,77 | 0,77 | 0,79 |
| İtalyanca | 0,78 | **0,78** | 0,79 | 0,79 | 0,80 |
| Portekizce | 0,81 | **0,69** | 0,69 | 0,72 | 0,74 |
| Felemenkçe | 0,97 | **0,87** | 0,89 | 0,88 | 0,88 |
| Lehçe | 1,21 | **0,86** | 0,88 | 0,87 | 0,87 |

Son üç sütun, katsayı o seviyeden hesaplansaydı ne çıkacağını gösterir. Birbirine yakın olmaları iyi: eskiden Lehçe seviyeye göre 0,97 ile 1,46 arasında değişiyordu.

## Aynı seviyedeki botların yarışı

| Seviye | Hedef | Ham: hedef dışı | Katsayılı: hedef dışı | Eski ölçümde katsayılı |
|---|---|---|---|---|
| kötü | %45–55 | 26 / 36 | 0 / 36 | 8 / 36 |
| orta | %47–53 | 31 / 36 | 0 / 36 | 0 / 36 |
| iyi | %45–55 | 29 / 36 | 0 / 36 | 7 / 36 |
| çok iyi | %45–55 | 29 / 36 | 9 / 36 | 12 / 36 |

Çok iyide dışarıda kalanlar (ilk dilin kazanma yüzdesi): Türkçe–İspanyolca 56,0, Türkçe–Portekizce 57,9, İngilizce–Portekizce 56,7, İspanyolca–Felemenkçe 44,6, İspanyolca–Lehçe 43,5, Almanca–Portekizce 56,6, İtalyanca–Portekizce 55,7, Portekizce–Felemenkçe 42,7, Portekizce–Lehçe 41,5.

Orta seviye, satırdaki dilin kazanma yüzdesi, ham → katsayılı:

| | TR | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|---|
| **TR** | – | 36 → 49,6 | 23 → 49,0 | 32 → 49,8 | 29 → 49,4 | 29 → 49,2 | 21 → 48,8 | 39 → 49,9 | 38 → 49,6 |
| **EN** | 64 → 50,4 | – | 35 → 49,4 | 45 → 50,2 | 42 → 49,8 | 43 → 49,7 | 33 → 49,3 | 53 → 50,3 | 52 → 50,0 |
| **ES** | 77 → 51,0 | 65 → 50,6 | – | 60 → 50,7 | 57 → 50,3 | 59 → 50,2 | 48 → 49,8 | 68 → 50,9 | 67 → 50,5 |
| **DE** | 68 → 50,2 | 55 → 49,8 | 40 → 49,3 | – | 47 → 49,6 | 48 → 49,5 | 38 → 49,1 | 58 → 50,1 | 57 → 49,8 |
| **FR** | 71 → 50,6 | 58 → 50,2 | 43 → 49,7 | 53 → 50,4 | – | 52 → 49,9 | 42 → 49,6 | 61 → 50,5 | 61 → 50,2 |
| **IT** | 71 → 50,8 | 57 → 50,3 | 41 → 49,8 | 52 → 50,5 | 48 → 50,1 | – | 39 → 49,6 | 60 → 50,7 | 59 → 50,3 |
| **PT** | 79 → 51,2 | 67 → 50,7 | 52 → 50,2 | 62 → 50,9 | 58 → 50,4 | 61 → 50,4 | – | 69 → 51,0 | 69 → 50,7 |
| **NL** | 61 → 50,1 | 47 → 49,7 | 32 → 49,1 | 42 → 49,9 | 39 → 49,5 | 40 → 49,3 | 31 → 49,0 | – | 49 → 49,7 |
| **PL** | 62 → 50,4 | 48 → 50,0 | 33 → 49,5 | 43 → 50,2 | 39 → 49,8 | 41 → 49,7 | 31 → 49,3 | 51 → 50,3 | – |

## Zincirin puana kattığı

| Dil | kötü | orta | iyi | çok iyi | Orta katsayısı: zincir kapalı → açık |
|---|---|---|---|---|---|
| Türkçe | %10 | %10 | %9 | %9 | 1,00 → 1,00 |
| İngilizce | %14 | %15 | %14 | %14 | 0,88 → 0,84 |
| İspanyolca | %18 | %18 | %17 | %16 | 0,76 → 0,71 |
| Almanca | %20 | %18 | %17 | %16 | 0,85 → 0,79 |
| Fransızca | %16 | %16 | %16 | %15 | 0,80 → 0,76 |
| İtalyanca | %13 | %13 | %13 | %12 | 0,80 → 0,78 |
| Portekizce | %18 | %17 | %16 | %16 | 0,74 → 0,69 |
| Felemenkçe | %15 | %15 | %14 | %13 | 0,91 → 0,87 |
| Lehçe | %12 | %12 | %12 | %12 | 0,88 → 0,86 |

Zincir en az Türkçeye yarıyor. Olası neden: sözlükte çekimli biçim olmadığı için bir harfle ulaşılan kelime daha az.

## Puanlar

**Ortalama** (en düşük %10'un sınırı / ortanca / en yüksek %10'un sınırı) · bulduğu kelime

| Dil | kötü | orta | iyi | çok iyi |
|---|---|---|---|---|
| Türkçe | **335** (165 / 315 / 530) · 13 kelime | **605** (350 / 590 / 880) · 21 kelime | **895** (590 / 885 / 1210) · 28 kelime | **1184** (830 / 1180 / 1540) · 35 kelime |
| İngilizce | **392** (190 / 370 / 620) · 12 kelime | **722** (420 / 710 / 1035) · 22 kelime | **1060** (710 / 1060 / 1410) · 30 kelime | **1387** (1010 / 1395 / 1750) · 38 kelime |
| İspanyolca | **469** (230 / 450 / 730) · 12 kelime | **857** (515 / 850 / 1200) · 20 kelime | **1240** (870 / 1250 / 1595) · 28 kelime | **1594** (1215 / 1610 / 1960) · 35 kelime |
| Almanca | **416** (185 / 395 / 680) · 10 kelime | **767** (425 / 750 / 1125) · 17 kelime | **1126** (720 / 1125 / 1520) · 24 kelime | **1475** (1035 / 1490 / 1890) · 30 kelime |
| Fransızca | **435** (210 / 415 / 695) · 12 kelime | **797** (455 / 785 / 1145) · 20 kelime | **1157** (770 / 1165 / 1530) · 28 kelime | **1508** (1075 / 1525 / 1900) · 35 kelime |
| İtalyanca | **423** (205 / 405 / 665) · 11 kelime | **778** (470 / 775 / 1100) · 19 kelime | **1136** (790 / 1140 / 1475) · 26 kelime | **1482** (1115 / 1490 / 1835) · 33 kelime |
| Portekizce | **485** (245 / 470 / 745) · 12 kelime | **873** (535 / 875 / 1215) · 21 kelime | **1246** (890 / 1260 / 1590) · 30 kelime | **1600** (1225 / 1615 / 1960) · 37 kelime |
| Felemenkçe | **378** (180 / 355 / 605) · 13 kelime | **695** (390 / 680 / 1015) · 21 kelime | **1018** (660 / 1015 / 1375) · 29 kelime | **1345** (940 / 1350 / 1725) · 37 kelime |
| Lehçe | **381** (180 / 360 / 605) · 11 kelime | **700** (400 / 685 / 1015) · 19 kelime | **1030** (680 / 1035 / 1370) · 27 kelime | **1360** (970 / 1375 / 1720) · 34 kelime |

## İngilizce sözlük boyutu

| Boyut | Eski katsayı | Yeni katsayı | Orta puan | İyi puan |
|---|---|---|---|---|
| 60 | 0,90 | 0,87 | 693 | 1031 |
| 70 | 0,95 | 0,86 | 701 | 1034 |
| 95 (oyundaki) | 0,98 | 0,84 | 722 | 1060 |

Boyutun etkisi küçüldü; üçü de birbirine yakın.

## Kayıtlardan çıkan davranış

| Konu | Bulgu |
|---|---|
| Zincir | 3+ harfli kelimelerin %24'ü bir öncekinin tek harflik komşusu (367'de 89). Bilinen bir komşunun hemen yazılma olasılığı: sona ekleme %74, başa ya da ortaya ekleme %14, değiştirme %14, çıkarma %3. Düşünme ortanca 0,7 sn |
| 2 harfliler | Tek blokta, arka arkaya, kelime başına yaklaşık 1 sn. Tahtadakilerin %90'ı yazılıyor |
| Ne zaman 2 harfliye geçiliyor | Kalan kelime sayısına bağlı: 25 kelime kalınca yaklaşık 37., 100 kelimede 75., 400 kelimede 113. saniye (sapma ±13 sn) |
| Yazma süresi | 2 harf 0,4 · 3 harf 0,8 · 5 harf (jokerli) 2,1 · 7 harf (jokerli) 2,8 sn |
| Bilgi | Milyonda 0,7 geçen kelimeyi bilme olasılığı yaklaşık %55. Listede hiç olmayanlarda %11 |
| Joker | Jokerli kelimeyi görmek yaklaşık 5 kat daha zor: 5 harflilerde jokersizlerin %22'si, jokerlilerin %7'si bulunmuş |
| Tempo | Arama oyun ilerledikçe yavaşlıyor |

## "İyi" botun ayarı

| | Gerçek (20 test) | Bot, aynı tahtalarda |
|---|---|---|
| Ortalama puan | 812 | 811 |
| Ortalama kelime | 26,3 | 26,4 |
| 2 / 3 / 4 / 5 / 6 / 7 harfli | 7,9 / 5,8 / 2,5 / 8,4 / 1,3 / 0,3 | 7,6 / 5,9 / 2,8 / 8,7 / 1,1 / 0,2 |
| Puan, 30 saniyelik dilimlerde | 248 / 225 / 170 / 170 | 253 / 216 / 185 / 158 |
| Zincirle gelen kelime payı | %24 | %22 |
| 2 harflilerin ortalama anı | 83. sn | 87. sn |

20 testin 16'sı botun %10–%90 aralığında; beklenen de 16. Test başına ortalama sapma 132 puan.

**Kontrol (ayar 1–15, sınama 16–20):**

| Test | Gerçek | Bot | %10–%90 |
|---|---|---|---|
| 16 | 1000 | 788 | 590–985 |
| 17 | 780 | 599 | 435–770 |
| 18 | 390 | 338 | 220–460 |
| 19 | 1625 | 1197 | 925–1470 |
| 20 | 960 | 712 | 530–900 |

Beşte biri aralıkta. Beş oyunun beşi de tahminin %15–36 üstünde. Olası neden, son beş oyunun gerçekten daha iyi oynanması (alışma ya da günün formu); beş oyunla kesinleşmez. Dil katsayılarını etkilemiyor: yalnız 1–15 ile ayarlanan botun katsayıları son ayarınkinden en çok yaklaşık 0,01 farklı.

## Seviyeler (TAHMİN, kayda dayanmıyor)

| | kötü | orta | iyi | çok iyi |
|---|---|---|---|---|
| Türkçe puan hedefi | %37,5 | %67,5 | kayıttan | %132,5 |
| Çıkan Türkçe ortalama | 335 | 605 | 895 | 1184 |
| Kendi seviyesinde oynadığı oyun | %57,5 | %57,5 | %70 | %70 |
| Düşünme süresi çarpanı | 3,7 | 1,7 | 1 | 0,67 |

"İyi" bot senin 20 oyununun ortalamasına ayarlı. Sen seviyenin üst sınırı olduğun için bu bot tipik bir "iyi" oyuncudan güçlü olabilir.

"İyi" ortalaması kayıtta 812, ölçümde 895: ölçüm tahtaları kayıttakilerden biraz daha zengin (Klasik tahtada en az 60 kelime koşulu var, kayıttaki 8, 11 ve 18. testlerde 24–33 kelime vardı).

## Kontrol testi komutu

`olcum/olcum-v2` klasöründe (Node 22 gerekir): `node tahmin.mjs ../.. "A Ç S R Y E H"` → beklenen puan 823, %10–%90 aralığı 635–1015, beklenen kelime 34.

Her oyundan sonra yalnız harfleri vererek çalıştırılabilir; bot sonucu görmez. 10 oyunda yaklaşık 8'inin aralıkta kalması beklenir. Oyuncu 16–20'deki gibi oynarsa gerçek puanlar tahminin yaklaşık %20 üstünde çıkar; bu, "iyi" botun hızının artırılması gerektiğini gösterir.

## Dosyalar

- `tablolar.md`: bütün tablolar (dört seviyenin yarış tabloları dahil)
- `ayarlar.json`: son bot ayarları; `ayar-1-15.json`: yalnız 1–15 ile yapılan ayar
- `olc.mjs` ölçüm, `tahmin.mjs` tek tahta tahmini, `karsilastir.mjs` bot–kayıt karşılaştırması, `ayarla.py` ve `kalibre.mjs` ayar
- Ölçümü yinelemek için önce `python3 siklik.py ../..` (sıklık listelerini indirir), sonra `node olc.mjs ../..`
- Sıklık verisi (`veri/tr.tsv`): FrequencyWords, OpenSubtitles 2018, CC BY-SA 4.0; `olcum-v1`'deki yöntemle

## Kontrol edilenler

- 20 testin puanı oyunun puan kuralıyla yeniden toplandı, hepsi aynı. Yazılan kelimelerin hepsi sözlükte var ve o harflerle kuruluyor. Test 13–20'deki "Olası" sayıları da birebir tuttu.
- Aynı tohumla iki çalıştırma aynı sonucu verdi (200 tahta). Farklı tohumla 10.000 tahtada katsayılar en çok 0,01 oynadı.
- Emin olunmayan ayarlar tek tek değiştirildi (10 deneme, 2.000 tahta). Kötü, orta ve iyide her seferinde bütün çiftler hedefte kaldı. Katsayılar en çok 0,05 oynadı; en etkili olanlar joker zorluğu ve listede olmayan kelimelerin bilinme payı (Lehçe 0,85–0,92).
- Kayıt dosyası, oyun ve sürüm 1 klasörü değiştirilmedi. GitHub'a yalnız `olcum/olcum-v2/` yüklendi.

## Kontrol edilemeyenler

- Kayıtlar tek kişiden ve yalnız Türkçe. Öteki dillerde insanların zincir, bilgi ve joker davranışının aynı olduğu varsayıldı.
- Kötü, orta ve çok iyi seviyeler hiç kayda dayanmıyor.
- 440'tan çok kelimeli tahta kayıtta yok; İspanyolca ve Portekizcede tahtaların yarısından çoğu böyle.
- Düelloda Klasik'in tahtası farklı üretilirse katsayılar değişir (sürüm 1'de %6–15 fark çıkmıştı); bu sürümde yeniden ölçülmedi.

## Benim verdiğim kararlar

1. Jokerli kelimeleri görmeyi zorlaştırdım ve yazmasına ek süre koydum. İstenmemişti; bu olmadan harf sayısına göre dağılım tutmuyordu.
2. Oyun ilerledikçe aramayı yavaşlattım; bu olmadan ilk 30 saniye tutmuyordu.
3. Zincir yalnız son yazılan 3+ harfli kelimeye bakıyor; 2 harflilerde yok.
4. Bot 2 harflilere geçme anı gelince aramayı yarıda bırakıyor, onlar bitince süre sonuna kadar aramaya dönüyor. 416'dan çok kelime kalmışsa 416 sayılıyor.
5. 2 harfliler, sıklığı 100 kat fazlaymış gibi biliniyor (kayıtlarda çok seyrek olanlar da yazılmış).
6. "Biraz altında/üstünde" yarım kademe demek; altı ve üstü eşit olasılıklı. Çok iyi için de %70 aldım.
7. Seviyeler arasındaki bilgi farkını eski ölçümden aldım (kötü, iyiden 10 kat; orta 3 kat daha sık geçen kelimeleri bilir; çok iyi 5 kat daha seyrekleri). Puan hedefine düşünme süresiyle ulaştırdım; yazma hızı her seviyede aynı.
8. Bot geçersiz kelime denemiyor; kayıtta bunlara giden süre düşünme süresinin içinde.
