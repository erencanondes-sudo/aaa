# İkinci turun sayıları: botun kelime bilgisi

Betikler `denemeler/` içinde: `bilgi-uydur.py`, `bot-bilgi.mjs`, `bilgi-model.mjs`, `bilgi-ozet.py`, `kok-siklik.py`. Hepsi `olcum-v2` klasöründen çalışır; ara dosyalarını /tmp/o içine yazar. Her deneme 10 dakikanın altında.

"Seyrek": milyonda 1'den az geçen kelime. "Bilinen kelime" ve puanlar bot sonucudur.

## A. Senin tablon

Aynı yöntemle (tam listenin ilk 50.000 satırı) yeniden sayıldı: dokuz dilin bütün hücreleri birebir tuttu.

"Listede hiç yok" sütunu 50.000 sınırına bağlı. Tam listede (dil başına 156–735 milyon kelimelik metin) Türkçede 2 harflilerin hepsi, 3 harflilerin 22'si dışında hepsi en az bir kez geçiyor. Yani "listede yok" = "50.000'inciden sonra".

## B. Kayıtlar bilgi hakkında ne diyor? (Türkçe, 20 Klasik oyun)

Tahtada kurulabilen kelimelerin kaçı yazılmış (fırsat → yazılan):

| Milyonda kaç | 2 harfli | 3 harfli | 4 harfli | 5 harfli |
|---|---|---|---|---|
| 10 ve üstü | 159 → 124 (%78) | 149 → 66 (%44) | 69 → 22 (%32) | 492 → 57 (%12) |
| 1–10 | 35 → 27 (%77) | 110 → 34 (%31) | 79 → 17 (%22) | 513 → 55 (%11) |
| 0–1 | 8 → 7 (%88) | 48 → 14 (%29) | 73 → 10 (%14) | 798 → 50 (%6) |
| listede hiç yok | – | 4 → 1 | 28 → 2 | 468 → 7 (%1,5) |

- 2 harflilerde sıklığın etkisi yok; 5 harflilerde belirgin.
- Yazılmaması bilinmediğini göstermez (görmemiş ya da süre bitmiş olabilir).
- Senin 17 seyrek 2 harflinden 27 oyunda 9'u yazılmış: IR IS OD SÜ UT ÇE ÜF İD ŞE. Yazılmayan 8: MÖ PE PH UR ZE ÖD ÖK İĞ. Klasik'te tahtaya en az iki kez gelip hiç yazılmamış 2 harfli yok.

Hangi bilgi formülü kayda daha iyi uyuyor (3+ harfliler; uyum sayısı büyük = iyi, yaklaşık 2 puanlık fark anlamlı sayılır):

| Formül | Uyum |
|---|---|
| Yalnız sıklık, ezber yok | −2272,5 |
| Sıklık + seyreklerin %11'i (tek pay; v2) | **−2267,6** |
| Pay 3 harfte ve 4+ harfte ayrı | −2267,6 (paylar %13 ve %11) |
| Pay 3, 4 ve 5+ harfte ayrı | −2267,6 (%13, %12, %11) |
| Ezber 3–4 harfte var, 5+ harfte yok | −2272,6 |
| Tek pay, ama Türkçe sıklık köke toplanmadan (GELMEK yalnız "gelmek" yazılınca sayılır) | −2279,5 |

- İkinci katman (ezber) gerekiyor ve 5+ harfte de gerekiyor. 3+ harfte payın uzunluğa göre değiştiğine dair iz yok.
- Kelimeyi köküyle bilme varsayımı, yalnız yazılan biçimiyle saymaktan 12 puan daha iyi uyuyor.

## C. Açık kelime listeleri

| Dil | Oyundaki 2 harfli | Resmî Scrabble listesindeki 2 harfli | Resmî liste açık mı? | Açık seçenek |
|---|---|---|---|---|
| EN | 143 | Collins 127, NWL 107 (yourdictionary.com, theallusionist.org) | Hayır | ENABLE: kamu malı (SCOWL lisans notu); indirildi, 172.823 kelime |
| FR | 97 | ODS 9: 81 (laculturegenerale.com) | Hayır (Larousse; Eliot projesi "yasal nedenle" yayımlamıyor) | Bulunamadı |
| ES | 91 | 85 (languagelog, 2014 yorumu) | Açık lisansı bulunamadı (FISE) | Bulunamadı |
| DE | 42 | Bulunamadı | Hayır (Duden temelli) | enz/german-wordlist: CC0; indirildi |
| IT | 51 | Bulunamadı | Resmî liste var mı, kaynaklar çelişiyor (isc.ro: yok; wordplays: Zingarelli) | napolux/paroleitaliane indirildi; oyun listesi değil, genel liste; lisansı doğrulanamadı |
| NL | 104 | Bulunamadı | SWL (Scrabble Word List); açık lisansı bulunamadı | OpenTaal onaylı temel kelimeler; oyunun sözlüğüyle aynı kaynak |
| PL | 154 | Bulunamadı | OSPS; açık lisansı bulunamadı | SJP; oyunun sözlüğüyle aynı kaynak |
| PT | 105 | Bulunamadı | Bulunamadı | Bulunamadı |
| TR | 115 | Bulunamadı | Bulunamadı (Scrabble GO "Tureng 2021" yazıyor) | Bulunamadı |

GitHub'da ODS 8 gibi listelerin kopyaları var; yayın izinleri görünmediği için indirilmedi, kullanılmadı.

Oyunun **seyrek** kelimelerinden kaçı açık listede de var:

| Harf | EN (ENABLE) | DE (CC0) | IT (genel liste) | NL (OpenTaal onaylı) |
|---|---|---|---|---|
| 2 | 3/18 | 4/4 | 1/1 | 18/18 |
| 3 | 363/617 | 116/123 | 54/68 | 382/434 |
| 5 | 6030/8963 | 2956/3082 | 2302/2892 | 1976/3800 |
| 8 | 25637/34516 | 23640/26043 | 25732/32409 | 13076/24230 |

Listede olmak bilmeyi ayırmıyor: İngilizcede binlerce seyrek 8 harfli de listede.

## D. Klasik katsayılar, bilgi modeline göre

Her modelde önce Türkçe ayarlandı: iyi bot 20 kayıttaki ortalamaya (812), öteki seviyeler v2'nin oranlarına. Dil başına 2000 tahta (ilk iki satır 8000), tohum konfeti-1. Tablo **orta** seviyedir; bütün seviyeler aşağıda.

| Model | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| **v2** (8000) | 0,84 | 0,70 | 0,79 | 0,76 | 0,78 | 0,70 | 0,88 | 0,86 |
| **İki katman, adet** (8000): seyreklerden her dilde Türkçedeki kadar ADET bilinir | 0,87 | 0,73 | 0,80 | 0,78 | 0,79 | 0,76 | 0,89 | 0,95 |
| İki katman, oran: seyreklerin her dilde aynı ORANI bilinir | 0,85 | 0,72 | 0,79 | 0,77 | 0,79 | 0,72 | 0,88 | 0,90 |
| Adet sınırı yalnız 2 harflide | 0,85 | 0,72 | 0,79 | 0,77 | 0,79 | 0,72 | 0,88 | 0,90 |
| Adet, en sık geçenlerden başlayarak | 0,87 | 0,73 | 0,80 | 0,79 | 0,79 | 0,76 | 0,89 | 0,95 |
| Yalnız sıklık, ezber yok (2 harfli hariç) | 0,78 | 0,67 | 0,77 | 0,73 | 0,75 | 0,66 | 0,83 | 0,81 |
| Ezber yalnız 2–3 harflide, adetle | 0,79 | 0,68 | 0,79 | 0,73 | 0,76 | 0,67 | 0,84 | 0,82 |
| Ezber yalnız açık listedeki kelimelerde (1500) | 0,86 | – | 0,80 | – | 0,79 | – | 0,89 | – |
| **Köksüz:** Türkçe dahil her dilde yalnız yazılan biçim sayılır (adet) | 0,85 | 0,71 | 0,77 | 0,76 | 0,77 | 0,74 | 0,86 | 0,91 |
| **Yarı köklü:** biçim ile kök sıklığının ortası (adet) | – | 0,66 | 0,73 | 0,71 | 0,71 | 0,67 | – | 0,84 |
| **Köklü:** kökü bilen her çekimini bilir, her dilde (adet) | – | 0,59 | 0,67 | 0,65 | 0,64 | 0,57 | – | 0,74 |

Köklü modeller EN (SCOWL indirilemedi) ve NL (kaynakta madde başı yok) için yapılamadı. "Köklü" bir üst sınırdır: aynı yazılışlı sık bir kökü olan seyrek kelimeyi de bilinir sayar ve çekimi akla getirmenin zorluğunu saymaz.

Seviyeye göre:

| | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| v2: kötü | 0,85 | 0,70 | 0,80 | 0,77 | 0,78 | 0,69 | 0,88 | 0,87 |
| v2: iyi | 0,85 | 0,72 | 0,79 | 0,77 | 0,78 | 0,71 | 0,87 | 0,86 |
| v2: çok iyi | 0,86 | 0,74 | 0,80 | 0,79 | 0,80 | 0,74 | 0,88 | 0,87 |
| adet: kötü | 0,89 | 0,72 | 0,80 | 0,78 | 0,79 | 0,75 | 0,90 | 0,97 |
| adet: iyi | 0,87 | 0,74 | 0,80 | 0,79 | 0,79 | 0,77 | 0,88 | 0,93 |
| adet: çok iyi | 0,88 | 0,76 | 0,81 | 0,81 | 0,81 | 0,79 | 0,89 | 0,93 |
| yarı köklü: kötü | – | 0,64 | 0,72 | 0,70 | 0,70 | 0,65 | – | 0,83 |
| yarı köklü: iyi | – | 0,69 | 0,76 | 0,74 | 0,74 | 0,69 | – | 0,84 |
| yarı köklü: çok iyi | – | 0,73 | 0,78 | 0,76 | 0,77 | 0,73 | – | 0,86 |

Seviyelerin ezber payı TAHMİN (yalnız "iyi" kayıttan): 2 harfli %10/%50/%100/%100, 3+ harfli %0/%5/%11/%22 (kötü/orta/iyi/çok iyi).

### Tek katsayıyla (orta ile iyinin ortası) taşan çiftler

| Model | kötü | orta | iyi | çok iyi |
|---|---|---|---|---|
| v2 (8000) | 0/36 | 0/36 | 0/36 | 4/36: TR–PT 56, ES–NL 45, PT–NL 44, PT–PL 44 |
| adet (8000) | 0/36 | 0/36 | 0/36 | 4/36: ES–PL 43, FR–PL 45, IT–PL 44, PT–PL 44 (en uç 57,1) |
| yarı köklü (6000, 7 dil) | 0/21 | 1/21 | 0/21 | 7/21; beşi Türkçeyle (56–59), ES–PL 43, PT–PL 44 |
| köksüz (6000, 9 dil) | 0/36 | 0/36 | 0/36 | 2/36: TR–ES 55, ES–PL 44 |
| köklü (2000, 7 dil) | 5/21 | 5/21 | 0/21 | 10/21; altısı Türkçeyle (58–66) |

Sayılar ilk dilin kazanma yüzdesi. 2000 tahtada taşan çift sayısı gürültülü: aynı "adet" modeli bir tohumda 2, başka tohumda 10 çift taşırdı. 8000 tahtalık satırlara güvenilmeli. v2 raporundaki 9 çift, yalnız orta katsayısıyla hesaplanmıştı; burada orta–iyi ortası kullanıldı.

## E. Sözlükte olup kimsenin bilmediği kelimeler

Milyonda 0,01'den seyrek kelimeleri kimse bilmiyor sayıldı. Bir ölçümde sözlükte bırakıldı, ötekinde çıkarıldı (harf tablosu ve "en az 60 kelime" koşulu da değişti). İyi bot, 2000 tahta:

| | TR | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|---|
| Sözlük → kalan (bin) | 33→21 | 105→47 | 145→56 | 66→38 | 104→45 | 77→42 | 337→55 | 67→42 | 466→140 |
| Puan artışı, orta | %4 | %0 | %1 | %2 | %3 | %1 | %2 | %1 | %2 |
| Puan artışı, iyi | %2 | %0 | %1 | %1 | %1 | %1 | %1 | %2 | %2 |

Yani bilinmeyen kelimeler, gerçekten kimse yazmıyorsa, dengeyi en çok birkaç puan oynatıyor (2000 tahtada ortalamaların kendi hatası yaklaşık %1). Asıl etki botun onları bilir sanmasında: v2'de seyrek kelimelerin puandaki payı (iyi) TR %29, DE %39, IT %41, NL %43, FR %47, EN %51, ES %51, PT %62, PL %63; adet modelinde PT %50, PL %54.

## F. Ajanların yazışmasından sonra eklenen notlar

- "Yarı köklü", kelimelerin yarısını bilmek demek değil: her kelimenin sıklığı, biçimin ve kökün sıklığının (logaritmik) ortası sayıldı. Türkçe bütün modellerde (köksüz dışında) tam köklüdür, çünkü Türkçe sözlükte zaten yalnız madde başları var.
- Yarı köklü ve köksüz modeller 6000 tahtayla yinelendi. Yarı köklü orta: ES 0,65, DE 0,73, FR 0,71, IT 0,71, PT 0,66, PL 0,83. Köksüz orta: EN 0,84, ES 0,71, DE 0,77, FR 0,76, IT 0,77, PT 0,73, NL 0,86, PL 0,90. 2000 tahtalık değerlerden en çok 0,01 farklı.
- Eleştirmen'in düzeltmesi: "köklü" uçta eş yazılışlı kelimeler (PARIMOS–PARA gibi) sıklığı şişiriyor. Kaba düzeltmeyle ortada İspanyolca 0,59 → 0,61, Portekizce 0,56 → 0,60 (700 tahta, hata yaklaşık ±0,035; `denemeler/elestirmen-4-kok.py`, `elestirmen-5-model.mjs`).

## G. Ajanların uzlaştığı model (3. turdan sonra ölçüldü; ajanlar görmedi)

Kök: kendi sıklığıyla ya da ezberle bilinir; ezber, Türkçedeki seyrek kök adediyle sınırlı. Çekim: ya kendi sıklığıyla ya da kökü biliniyorsa "çekim payı" olasılığıyla bilinir. Birden çok köke bağlı biçimler kökün toplamına katılmadı. Dil başına 3000 tahta. EN ve NL kök listesi olmadığı için yok. Betik: `bilgi-model.mjs`, modeller kokpay0/25/50/100.

3 ve daha uzun seyrek kök sayısı: TR 22.815, ES 22.723, FR 21.817, DE 16.753, IT 7.750, PL 72.889, PT 85.185. Yani adet sınırı yalnız Lehçe ve Portekizcede devreye giriyor.

| Orta | ES | DE | FR | IT | PT | PL |
|---|---|---|---|---|---|---|
| v2 (8000) | 0,70 | 0,79 | 0,76 | 0,78 | 0,70 | 0,86 |
| çekim payı %0 | 0,73 | 0,81 | 0,79 | 0,80 | 0,74 | 0,94 |
| %25 | 0,72 | 0,80 | 0,77 | 0,78 | 0,72 | 0,91 |
| %50 | 0,69 | 0,77 | 0,74 | 0,75 | 0,68 | 0,87 |
| %100 | 0,61 | 0,69 | 0,67 | 0,67 | 0,62 | 0,77 |

| Öteki seviyeler | ES | DE | FR | IT | PT | PL |
|---|---|---|---|---|---|---|
| kötü, %0 / %50 / %100 | 0,71 / 0,67 / 0,59 | 0,80 / 0,76 / 0,67 | 0,77 / 0,72 / 0,64 | 0,79 / 0,73 / 0,63 | 0,74 / 0,67 / 0,59 | 0,95 / 0,86 / 0,74 |
| iyi, %0 / %50 / %100 | 0,75 / 0,71 / 0,66 | 0,82 / 0,79 / 0,72 | 0,80 / 0,76 / 0,70 | 0,82 / 0,78 / 0,71 | 0,77 / 0,72 / 0,65 | 0,93 / 0,87 / 0,78 |
| çok iyi, %0 / %50 / %100 | 0,78 / 0,75 / 0,70 | 0,84 / 0,82 / 0,76 | 0,82 / 0,79 / 0,74 | 0,84 / 0,80 / 0,75 | 0,79 / 0,75 / 0,70 | 0,93 / 0,89 / 0,82 |

Tek katsayıyla (orta–iyi ortası) taşan çift, 21'de: %0 → 0/0/0/6; %25 → 0/0/0/6; %50 → 0/1/0/7; %100 → 4/3/0/9 (kötü/orta/iyi/çok iyi). Çekim payı yükseldikçe çok iyide Türkçe öne geçiyor (%100'de Türkçe altı dilin hepsini %56–63 yeniyor); düşükken Lehçe öne geçiyor.

Not: `bilgi-model.mjs` ara dosyalarını /tmp/o'dan okur. Kök dosyalarını `kok-siklik.py` üretir. "Liste" ve "köksüz" modellerin ara dosyaları (açık listeler ve Türkçe biçim sıklıkları) elle hazırlandı; betiği klasörde yok.
