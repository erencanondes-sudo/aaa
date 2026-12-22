# Dengeci, 2. tur

**En önemli düzeltme:** "Klasik katsayısı taşınamaz" sözümü geri alıyorum. O sonuç, botun zengin tahtada hızlandığı varsayımına bağlıydı; kayıttaki oyuncu hızlanmıyor. Ama "taşınır" da diyemem. Bugün ikisi de kanıtlanmış değil.

Kaynaklar: [S] `sayilar.md`, [K] kod, [H] benim hesabım.

## 1. İtirazlara cevaplar

| İtiraz | Cevabım |
|---|---|
| Geçici değerlerim PT ve ES için fazla sert | **Kabul, geri çektim.** |
| Onların yerine "yarı bağlı" kullanılsın | **Etmedim.** O da kayda uymuyor: zengin tahtada bot 1,4 sn'de buluyor, oyuncu 2,2 sn'de [S-G]. Ortayı öneriyorum, aşağıda. |
| Klasik katsayısı "ölçüldü" değil "geçici" | **Kabul.** Aynı varsayım orada da var. |
| ±%5 hata 47–53'e yetmez | **Kabul.** Çetrefilli için yaklaşık ±%3,2 gerekir: benzer seviyede dil başına yaklaşık 720, karışık seviyede 1.600 düello [H]. |
| "Benzer seviye" tanımsız, iki dilliler yanıltır | **Kabul.** Ana dil sorulsun. Temiz çözümüm yok; düellolar önce yalnız büyük hataları yakalar. |
| Dil başına iki kişiden katsayı çıkmaz | **Kabul.** Zaten yalnız davranışa bakmak içindi. |
| Sahte puan | **Kabul,** ama ayrı bir güvenlik işi. Gerçek düelloyla ayardan önce yapılmalı. |
| B ekranı (eşitlenmiş puan büyük) | **Kabul.** Büyük sayı kazananı göstermeli; benim ekranım yanlıştı. |
| Çevirme çizgisini istemem | **Yarı kabul.** Önermiyorum, ama çok iyi seviyede tek katsayı tutmazsa elimizdeki tek hazır yol o. |

## 2. Klasik önerileri

1. **Tek katsayı kalsın, "geçici" yazılsın, düelloda kullanılmasın.** Değerler ilk yazımdaki gibi. Arama varsayımı netleşince yeniden hesaplansın.
2. **Bot, süre tablosunu da tutturacak biçimde yeniden ayarlansın.** Önce eldeki 20 Klasik kayıtta aynı tabloya bakılsın; yeni oyun gerekmez. "Hiç bağlı değil" ayarı bu kayıtlara uydurulmadı (636 bekliyor, gerçek 812 [S-G]).
3. **Zengin Türkçe tahta testi Klasik'te yapılsın** (bölüm 3).
4. **Puan dönüşsün, kimseninki düşmesin; B ekranı.** Aynı dilde dönüşüm yok. "Bonus" denmesin. Eşitlenmiş puan tam sayıya yuvarlansın ve kazanan o sayıyla belirlensin; yoksa ekranda eşit görünen iki puandan biri kazanabilir.
5. **Seviyeye göre katsayı ve açılış eşleştirme yok.** İtiraz gelmedi.
6. **Katsayı seyrek değişsin,** duyurulsun; süren ve biten düellolar etkilenmesin.

## 3. Çetrefilli yolu

### Adımlar
1. **60 kelime kuralına karar ver.** Ölçüm beklentimi doğruladı: Türkçe 932→964, Almanca 1155→1197; katsayılar en çok 0,03 yükseliyor [S-G].
2. **Zengin Türkçe testi: 10 Klasik oyun.** 5'i 440'tan zengin, 5'i 100–200 kelimelik; karışık sırada, hangisi olduğu söylenmeden.
   - **Eleştirmen'den ayrıldığım yer:** O, Çetrefilli'de zengin tohum öneriyor. Orada zenginlik uzun sürmüyor: 307, 324 ve 371 kelimeyle açılan oyunlarında tahta ortalaması 132, 142 ve 191'e indi [H]. Klasik'te harfler sabit kalır.
   - Sınırı: Portekizcenin ortanca açılışı 1054 kelime [S-D]. Türkçe test oraya kadar uzanmaz.
3. **Botu yeniden ayarla.** Kayıt, fakir tahtada hızlanan, zenginde hızlanmayan bir oyuncuya benziyor [S-G]. Bot da belli bir zenginlikten sonra hızlanmayı kessin.
4. **10 yeni Çetrefilli oyun,** bot önce tahmin etsin. Hem ortalama puan hem süre tablosu tutmalı.
5. **Başka oyuncular:** orta seviye bir Türkçe oyuncu (10 oyun), İspanyolca ya da Portekizce iki kişi (20), İngilizce iki kişi (20). **Almancayı çıkardım:** ortada her varsayımda 0,79–0,81 çıkıyor. İngilizce ise 0,67–0,88 oynuyor [S-G].
6. **9 dilde yeniden ölç, gizli çalıştır, sonra aç.**

Toplam 70 oyun; 20'si senden. İlk karar için yalnız 2. adımdaki 10 oyun yeter.

### Geçici değer verilmeli mi?
**Tercihim hayır:** 2–4. adımlar bitmeden açılmasın. Farklı dillere daha önce açılacaksa evet, çünkü ham puan her dilde daha kötü.

Önerim, orta seviyede "yarı bağlı" ile "hiç bağlı değil"in ortası [H]:

| | TR | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|---|
| Katsayı | 1 | 0,815 | 0,70 | 0,80 | 0,75 | 0,725 | 0,71 | 0,84 | 0,825 |
| Ekranda (en küçük = 1) | 1,43 | 1,16 | 1,00 | 1,14 | 1,07 | 1,04 | 1,01 | 1,20 | 1,18 |

Doğru değer bu iki varsayımdan biriyse, Türkçeye karşı en büyük hata şöyle [H]:

| Seçenek | En büyük hata |
|---|---|
| **Orta değer (önerim)** | yaklaşık %9 |
| Klasik katsayısı | yaklaşık %14 (İtalyanca) |
| Eleştirmen'in "yarı bağlı"sı | yaklaşık %15 (İngilizce) |
| Ham puan | yaklaşık %43 |

%9 hata eşit iki oyuncuyu 58–42 ile 65–35 arasına getirir [H]. Yani bu değerler **adil değil, ham puandan daha az haksız**. Ekranda "deneme" yazmalı. v2'nin tam hızlanma varsayımı doğru çıkarsa hata daha büyük olur.

### Kişisel turnuva
**Atlamışım, kabul.** Düelloyla aynı gün, aynı katsayıyla açılsın. Bir fark var: orada açılışta en az 4 harfin canı 1 [K], tahta daha çabuk değişiyor. Bot bu açılışla da kısaca ölçülmeli.

### Bilgisayar rakip
**Kabul; "kazanan değişmez" sözüm burada yanlıştı.** Bilgisayar oyuncunun dilinde oynuyor sayılsın, ekranda çarpan çıkmasın. Türkçede 1000 kalırsa, geçici değerlerle karşılığı 1000 ÷ katsayı: DE 1250, EN 1227, PT 1408, ES 1429 [H]. Bu, öteki dillerde bilgisayarı bugünkünden zorlaştırır. Taban sayı kullanıcının kararı.

## 4. Hâlâ katılmadıklarım

- **Geçici değer:** "Yarı bağlı" değil, orta değer (neden: yukarıdaki tablo).
- **Zengin tahta testi:** Çetrefilli'de değil, Klasik'te.
- **"Haksızlık yalnız yön değiştirir":** İlk değerlerim için haklıydı. Orta değer için doğru değil; hata iki yönde de ham puandan küçük.
- **Yabancı oyuncular vazgeçilmez.** Zengin Türkçe testi onlardan önce gelir, yerlerine geçmez.

**En zayıf yerim:** Hızlanmama bulgusu tek kişinin 7 oyunundan geliyor. Klasik testi tersini gösterirse geçici değerler de değişir.
