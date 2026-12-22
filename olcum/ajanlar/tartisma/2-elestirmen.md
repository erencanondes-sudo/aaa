# Eleştirmen, 1. tur

**Kısa hükmüm:** Yön doğru: tek katsayı, puan dönüştürme, Çetrefilli'ye ayrı ölçüm. En büyük açık şu: taslak bot zengin tahtada hızlanıyor, kayıttaki oyuncu hızlanmıyor. Bu yüzden Portekizce ve İspanyolca geçici katsayıları büyük olasılıkla fazla sert.

Kaynaklar: [S] `sayilar.md`, [K] oyunun kodu, [E] benim hesabım.

## Aritmetik denetimi

- **Tutanlar:** Katsayı ortalamaları, en küçüğe bölünmüş tablo, geçici değerler, 385 oyuncu, 300/650 düello, 80 oyun, 60–40 ile 68–32. 188 kelimelik tablo da yeniden hesapta yaklaşık 0,1 farkla çıktı.
- **Eksik kalanlar:**
  - ±%5 hata ortadaki 47–53 hedefine yetmez; 54,0 yapar [S-B]. Hedef için yaklaşık ±%3,75 gerekir: 300 yerine 525, 650 yerine 1.160 düello [E].
  - On yeni oyunla bilinen ±%10 değil, ±%11–12'dir; sapma da yalnız 7 oyundan tahmin ediliyor [E].

## Önerilere hüküm

| Öneri | Hüküm | Neden, ne düzelirse kabul |
|---|---|---|
| 1. Klasik'te tek katsayı, dondur | **Şartla** | Düelloda Klasik yok, dondurmak zararsız. Ama "ölçüldü" değil "geçici" yazılmalı: aynı hızlanma varsayımı Klasik botta da var. |
| 2. Puanı dönüştür, kimseninki düşmesin | **Şartla** | Yön iyi. Ama Çetrefilli geçici değerleriyle Türkçe çarpanı 1,42 değil **1,61** olur: 950 puan 1.532 görünür [E]. "Kazanan değişmez" sözü bilgisayara karşı yanlış: puanı sabit 1000, dili yok [K]. Önce bilgisayar kuralı yazılmalı. |
| 3. Seviyeye göre katsayı yok | **Kabul** | Bilerek kötü oynama kapısını kapatıyor. |
| 4. Klasik açılışını eşleştirme | **Kabul** | İtirazım yok. |
| 5. Gerçek düelloyla seyrek ayar | **Şartla** | Oyunda seviye bilgisi yok; rastgele eşleşme seviyeye bakmıyor [K]. "Benzer seviye" önce tanımlanmalı. İki dilde oynayanlar da yanıltır: ikinci dillerinde zayıf olabilirler (tahmin). Ana dil sorulmalı. |
| Açılışta en az 60 kelime | **Kabul** | Türkçe ve Almancadaki kötü şansı azaltır, sömürülecek yanını görmedim. Yeniden çekim tohumdan hesaplanmalı ki aynı dildeki iki oyuncu aynı tahtayı görsün. |
| Önce gizli çalıştır | **Kabul** | En iyi fikirlerden biri; açılmadan önce şart olmalı. |
| Geçici Çetrefilli değerleri | **Bu hâliyle ret** | Aşağıda. |

**Atlanan yer:** Kişisel turnuvada da herkes kendi dilinde oynuyor ve ham puanlar toplanıyor [K]. Katsayı yalnız düelloya konursa orada dengesizlik sürer.

## Çetrefilli yolu

Dengeci "bot aynı tabloyu veriyor mu, bakılmadı" demiş. Baktım: aynı 7 tohum, bot her ayarda yaklaşık 950 puana getirildi [E]. Süre, bir kelimenin bitişinden ötekinin bitişine kadardır.

| | Fakir tahta (69'dan az) | Zengin tahta (160 ve üstü) | Saniyede puan, fakir → zengin |
|---|---|---|---|
| **Kayıt** | 3,2 sn | 5,2 sn | 5,7 → 9,6 |
| Taslak bot | 5,2 sn | 3,2 sn | 5,6 → 13,7 |
| Hızlanma yarıya inik | 4,8 sn | 3,7 sn | 6,0 → 11,6 |
| Hızlanma yok | 4,1 sn | 4,4 sn | 7,1 → 9,9 |

Taslak bot 200 denemenin hiçbirinde kayıttaki süre artışını vermedi. En yakını "hızlanma yok", ama o da tam tutmuyor. Oyuncu zengin tahtada hızlanmıyor, daha uzun kelime arıyor gibi (yorum).

**Katsayıya etkisi** (iyi bot, zorluk 30, dil başına 200 oyun; kaba değer) [E]:

| | PT | ES | DE | PL |
|---|---|---|---|---|
| Taslak | 0,58 | 0,61 | 0,84 | 0,73 |
| Hızlanma yarım | 0,67 | 0,69 | 0,85 | 0,79 |
| Hızlanma yok | 0,77 | 0,78 | 0,85 | 0,87 |

Dengeci'nin Portekizce için verdiği 0,62, bu aralığın sert ucunda. Doğrusu 0,77 ise eşit iki oyuncuda Türkçe yaklaşık %69 kazanır; katsayısız oyunda Portekizcenin üstünlüğü %72 olurdu [E]. Yani haksızlık yalnız yön değiştirir.

**Ne düzelirse kabul:**
1. Bot, süre tablosunu da tutturacak biçimde yeniden ayarlanmalı.
2. O zamana kadar geçici değer gerekiyorsa [S-E]'deki "yarı bağlı" satırı kullanılmalı: EN 0,76, ES 0,67, DE 0,81, FR 0,73, IT 0,70, PT 0,68, NL 0,78, PL 0,79. Bunlar da sınanmamıştır.
3. Yabancı oyuncu beklenmeden **zengin Türkçe tahtalar** oynanmalı. 440'tan zengin açılış Türkçede 600'de 17 çıktı [E]; Test 2'ye böyle tohumlar seçilip verilebilir. Bu, 80 oyunluk plandan önce gelmeli.
4. Dil başına iki oyuncu katsayı için kullanılmamalı; yalnız "zengin tahtada hızlanıyor mu" sorusuna bakılmalı.

## Kötüye kullanım yolları

1. **Sahte puan (en ciddi).** Düelloda puanı telefon hesaplıyor. Sunucu yalnız 10.000 sınırına bakıyor; kelimeleri, dili ve bitiş süresini denetlemiyor [K]. Değiştirilmiş bir uygulama istediğini gönderebilir. Katsayı bunu yaratmaz, ama gerçek düelloyla ayarı (5. öneri) bozar. En azından kelimelerin o dilde olduğu ve puanla tuttuğu denetlenmeli.
2. **Kendine uygun dili seçmek.** Dil, düellonun ilk oyunu başlarken kilitleniyor; öncesinde serbestçe değişiyor [K]. İki dil bilen, katsayısı kendine en cömert olanı seçer. Katsayı yanlışsa kazanç o hata kadardır. Yasak önermem; dil değiştirenler ayar hesabına alınmasın.
3. **Süreyi durdurmak.** Her oyunda bir kez çıkılınca süre duruyor [K]. Oyuncu harfleri not edip dışarıda düşünebilir ya da kelime bulucuya yazabilir. Kelimesi bol dile daha çok yarar (tahmin).
4. **Kısa kelime ezberi.** 2 harfli sayısı Almancada 42, Lehçede 154 (istek metni). Kayıtta Çetrefilli'de oyun başına yalnız 3,1 tane var [S-A], yani bugün etkisi küçük. Ezberci bot denenmedi.
5. **Bilerek yavaş oynamak.** Bugün işe yaramaz, çünkü seviyeye göre eşleşme yok [K]. İleride gelirse ham ortalamayla yapılmamalı: İspanyol oyuncu olduğundan güçlü görünür.
6. **Rakibin puanını önceden görmek.** Kapalı: iki taraf bitirmeden puan ve kelimeler gönderilmiyor [K].

## Ölçümün en zayıf 3 noktası

1. **Zengin tahtadaki hız.** Portekizceyi 0,58 ile 0,77 arasında oynatıyor ve taslak botun varsayımı kayda uymuyor. Kendi sınamam da tek oyuncunun 7 oyununa dayanıyor.
2. **Tek kişi, tek dil.** Orta seviye bütünüyle tahmin, oysa oyuncuların çoğu orta olacak. Öteki dillerde kelime bilgisinin aynı işlediği de varsayım.
3. **Bağımsız sınama yok.** Çetrefilli botu aynı 7 oyuna ayarlandı ve onlarla denetlendi. Klasik'teki tek gerçek sınama ise tutmadı: 727 beklendi, 951 geldi. Ortalama puanın tutması yetmez; süre tablosu da tutmalı.
