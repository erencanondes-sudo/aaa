# Dengeci, 1. tur

**Kısa cevabım:** Klasik katsayısını bugünkü hâliyle donduralım, bundan sonraki emeği Çetrefilli'ye verelim. Düelloda yalnız Çetrefilli var (`server/src/duelloOdasi.js`), yani Klasik katsayısının şu an düelloda kullanılacağı yer yok.

Kaynaklar: [S] `sayilar.md`, [R] `olcum-v2/rapor.md`, [H] benim hesabım.

## 1. Klasik için öneriler

### 1) Tek katsayı kullanalım ve donduralım
- **Ne:** Orta ile iyi seviyenin ortası [H, R'deki iki sütundan]: TR 1, EN 0,84, ES 0,715, DE 0,79, FR 0,765, IT 0,785, PT 0,705, NL 0,875, PL 0,865.
- **Neden:** Hedef dışı çift sayısı kötüde 0, ortada 3, iyide 0, çok iyide 9 (her biri 36'da). Ortadaki 3 taşma ölçüm gürültüsü kadar. Ham puanda ortada 32 [S-B].
- **Oyuncu ne görür:** 2. öneride.
- **Risk:** Botun arama varsayımı yanlışsa katsayı 0,03–0,05 kayar [S-C]. %5 hata, eşit iki oyuncuyu 50–50 yerine 54–46 (orta) ya da 55–45 (iyi) yapar [S-B].
- **Nasıl sınanır:** Klasik için ayrıca sınamayalım; aynı varsayım Çetrefilli oyunlarında sınanacak.
- **İş:** Az.

### 2) Yüzdelik değil, puan dönüştürelim; kimsenin puanı düşmesin
- **Ne:** Bütün katsayıları en küçüğüne bölelim: PT 1,00, ES 1,01, FR 1,09, IT 1,11, DE 1,12, EN 1,19, PL 1,23, NL 1,24, TR 1,42 [H]. Kazanan değişmez, yalnız görünüş değişir.
- **Neden:** Yüzdelik daha iyi denge vermiyor (ortada 6–9 çift dışarıda [S-B]). Üstelik her dilde kalabalık ister ve bir dilin oyuncuları genelde güçlüyse onları haksız yere düşük gösterir.
- **Oyuncu ne görür:** Büyük yazıyla kendi puanı, altında küçük "dil dengesiyle: 860". Aynı dildeki düelloda bu satır çıkmaz. Rekorlar ham puanla kalır.
- **Risk:** "Türkçeye neden bonus?" sorusu. Bir cümlelik açıklama gerekir.
- **Nasıl sınanır:** Birkaç kişiye örnek sonuç ekranı gösterip kimin neden kazandığını sormak.
- **İş:** Az–orta.

### 3) Seviyeye göre katsayı olmasın; çevirme çizgisi yedekte dursun
- **Ne:** Çizgi, puanı seviye sormadan Türkçe karşılığına çeviren tablodur. Tek katsayı çok iyi oyuncularda tutmazsa ona geçeriz.
- **Neden:** İkisi de çok iyideki 9 dış çifti 0'a indiriyor [S-B]. Ama seviyeye göre katsayı, oyuncunun seviyesini bilmeyi ister; bilerek düşük oynayıp iyi katsayı almaya açıktır. Çizgide bu açık yok.
- **Oyuncu ne görür:** Şimdilik bir şey. Çizgiye geçilirse çarpan puana göre değişir, anlatması zorlaşır.
- **Risk:** Çizginin dört noktasından üçü (kötü, orta, çok iyi) kayda değil tahmine dayanıyor [R].
- **Nasıl sınanır:** Çok iyi oyuncuların gerçek düellolarıyla.
- **İş:** Orta.

### 4) Klasik açılışlarını diller arasında eşleştirmeyelim
- **Neden:** "Puanı tahtaya göre ayarla" yöntemi ortada en iyi sonucu veriyor (0 dış çift), ama çok iyide 11 çift dışarıda kalıyor [S-B] ve oyuncuya anlatması zor. Ölçülen Klasik tahtasında zaten "en az 60 kelime" koşulu var [R].
- **Oyuncu ne görür:** Değişiklik yok.
- **Risk:** Tahta şansı sürer; puan farkının yaklaşık üçte biri tahtadan geliyor [S-B].
- **Nasıl sınanır:** Ek ölçüm gerekmez.
- **İş:** Yok.

### 5) Katsayı yalnız belli zamanlarda ve gerçek düelloya bakarak değişsin
- **Ne:** Dil, ham puan ve zorluk saklansın; katsayı en çok birkaç ayda bir, küçük adımla değişsin.
- **Neden:** Lehçe ölçümden ölçüme 1,21'den 0,86'ya indi [R]. Oyuncu böyle sıçramalar görmemeli.
- **Oyuncu ne görür:** Süren düelloda katsayı değişmez.
- **Risk:** Bir dilin oyuncuları gerçekten iyiyse ham ortalama yanıltır. Bu yüzden iki dilde oynayanlar ve benzer seviyeler karşılaştırılmalı.
- **Nasıl sınanır:** Benzer seviyede, dil başına yaklaşık 300 düello katsayıyı ±%5 bilmeye yeter; seviyeler karışıksa yaklaşık 650 gerekir [H; oyundan oyuna %31, oyuncular arası %34 oynama kabulüyle].
- **İş:** Orta.

## 2. Çetrefilli'ye taşıma

### Klasik katsayısı taşınamaz
Taslak bota uygulanınca ortada 26/36 çift hedef dışı; Türkçe Portekizceyi yalnız %28 yeniyor [S-E]. **Çetrefilli kendi katsayısını almalı.** Klasik'ten taşınacak olan yöntem, bilgi ayarı ve 2. önerideki ekran.

Hata burada daha pahalı olabilir. Katsayıda %10 hata, eşit iyi oyuncuları Klasik'te 60–40 yapıyor [S-B]. Çetrefilli'de 60–40 ile 68–32 arası çıkıyor [H]. Alt uç taslak botun oynaması (yaklaşık %31, S-E'deki %28'den geri hesap), üst uç senin 7 oyunundaki oynama (153/950 = %16).

### Neyi ölçelim

| Konu | Karar |
|---|---|
| Harf sıklığı, canlar, yeni harfler, sesli/sessiz kuralı | Ayrıca ölçmeye gerek yok; taslak bot oyunun kendi kodunu kullanıyor ve 188 hamlede tahta birebir tuttu [S-E] |
| Zengin tahtada hızlanma | **En önemli bilinmeyen.** Portekizce 0,56 mı 0,68 mi, buna bağlı [S-E] |
| Joker | İkinci bilinmeyen. İki kat kolay ya da zor olunca İspanyolca 0,54–0,66 oynuyor [S-E] |
| Zorluk | Şimdilik ayrı katsayı gerekmez. 0'dan 100'e en büyük kayma Portekizcede (0,59→0,54) [S-E] |
| Takılma | İzlenmeli: Almancada %5,9, Türkçede %2,4 [S-E] |

### Bot nasıl oynamalı
- Kelimeyi puanına göre değil, görme kolaylığına göre seçsin. Tahta her kelimeden sonra oyunun koduyla değişsin.
- 2 harflileri sona saklamasın; senin oyunlarında araya dağılmışlar [S-A].
- Bilerek harf tüketme taslakta yok. Ayrı bir "taktikçi" bot olarak denensin. Yalnız 5+ harfli yazma taktiği hiçbir dilde belirgin kazandırmadı (en iyisi Portekizce, +%2 [S-E]).

### 7 oyundan ne çıkıyor
- **Klasik botu buraya uymuyor:** 578 bekledi, gerçek 950 [S-E].
- **Zorluğun etkisi kesin değil:** 181 puanlık fark, 35 bölünmenin 6'sında şansla da çıkıyor [S-A].
- **Yeni bulgu [H, `ben-test2.txt`, 188 kelime]:** Olası kelime çoğalınca daha çabuk bulmuyorsun, daha uzun kelime buluyorsun.

| Tahtadaki olası kelime | Kelime öncesi süre (ortanca) | Ortalama harf | Saniyede puan |
|---|---|---|---|
| 11–69 | 2,0 sn | 3,1 | 6,0 |
| 69–158 | 2,6 sn | 4,1 | 7,7 |
| 161–518 | 2,2 sn | 4,8 | 9,6 |

  Botun da aynı tabloyu verip vermediğine bakmalıyız; henüz bakılmadı.
- **Eksik:** 188 kelimenin yalnız 3'ü 440'tan zengin tahtada yazılmış [H]. Portekizcede ortanca açılış ise 1054 kelime [S-D]. Yani zengin diller için elimizde neredeyse hiç insan kaydı yok.

### Kaç oyun, hangi diller
Katsayıyı insan ortalamalarından çıkarmak gerçekçi değil: ±%5 için dil başına yaklaşık 385 oyuncu × 10 oyun gerekir [H; aynı kabul]. İnsan kaydı katsayıyı değil, **botun davranışını** sınamalı.

1. **Sen, 10 yeni Türkçe oyun.** Bot önce tahmin etsin, sonra oyna. Ortalaman yaklaşık ±%10 bilinir (1,96 × %16 / √10) [H]. 7 oyunla sapma belirsiz (yaklaşık 99–337 puan); bu hata da büyüyebilir.
2. **Orta seviye bir Türkçe oyuncu, 10 oyun.** Orta seviye bugün tahmine dayanıyor, oysa oyuncuların çoğu orta olacak.
3. **İspanyolca ya da Portekizce, Almanca, İngilizce: ikişer kişi, onar oyun.** İlki en zengin ve en belirsiz uç, Almanca Türkçeye en yakın olan. İngilizcede oyuncu bulmak kolay (tahmin).

Toplam 80 oyun. Bu, botun iki varsayımından hangisinin insana benzediğini seçmeye yarar; kesin katsayı vermez. Son ayar 5. önerideki gibi gerçek düellolarla yapılır.

### İzlenecek yol
1. Botun, yukarıdaki üç satırlık tabloyu tutturup tutturmadığına bak.
2. 80 oyunu topla, arama ve joker ayarını seç.
3. 9 dilde yeniden ölç, tek katsayı çıkar.
4. Önce gizli çalıştır: kazananı değiştirmeden "katsayılı olsa ne olurdu" diye kaydet, sonra aç.

Oyun bundan önce farklı dillere açılacaksa geçici değer olarak iki taslağın ortasını öneririm: EN 0,71, ES 0,63, DE 0,81, FR 0,70, IT 0,67, PT 0,62, NL 0,75, PL 0,755 [H]. İki taslak arasındaki belirsizlik Portekizcede ±%10. Ham puanda ise Portekizcenin üstünlüğü bunun çok üstünde. **Bunlar sınanmamış değerlerdir.**

## 3. Kural değişikliği önerisi (karar senin)

**Çetrefilli'de de açılışta en az 60 olası kelime olsun; azsa açılış yeniden çekilsin. Kural her dilde aynı.**
- **Gerekçe:** 60'ın altında açılış Türkçede %21, Almancada %14, Portekizcede %0,2 [S-D]. Katsayı ortalamayı düzeltir, tek oyundaki bu kötü şansı düzeltemez. Türkçede fakir açılışın ortalaması 827, ötekilerin 990 [S-E].
- **Etkisi:** Türkçe ortalaması yaklaşık %3 artar (959→990) [H]. Bu yüzden katsayı ölçülmeden **önce** karar verilmeli.
- **Risk:** Zor oyunun tadı biraz azalır.
- **Nasıl sınanır:** Aynı tohumlarla kurallı ve kuralsız bot ölçümü.
- **İş:** Orta.
