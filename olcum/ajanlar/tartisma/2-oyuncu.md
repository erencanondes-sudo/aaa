# Oyuncu, 1. tur

**Kısa cevabım:** Puan dönüşsün ama yalnız farklı dildeki düelloda ve oyun bitince. Kazananı belirleyen puan büyük yazılsın, ham puan altında dursun. Dengeci'nin ekranında bu ters; tek büyük itirazım bu.

*Hisler benim tahminim; gerçek oyunculara sorulmadı. Kaynaklar: [1] `1-dengeci.md`, [S] `sayilar.md`, [K] kod, [H] benim hesabım.*

## Öneriler tek tek

| Dengeci'nin önerisi | Kararım | Neden |
|---|---|---|
| 1. Tek katsayı, dondurulsun | Şartla | "Türkçenin çarpanı şu" öğrenilir. Ama düello Çetrefilli; Klasik sayısı orada kullanılmasın. |
| 2. Puan dönüşsün, kimseninki düşmesin | Şartla | Büyüyen puan daha az can yakar. Büyük yazılan sayı kazananı göstermeli. |
| 2b. Yüzdelik olmasın | Hoşuma gider | "Ben %71, o %68" bana puan gibi gelmez; kendim hesaplayamam. |
| 3. Seviyeye göre katsayı olmasın | Hoşuma gider | Geliştikçe çarpanım düşse ceza gibi gelir. |
| 3b. Çevirme çizgisi yedekte | İstemem (şimdilik) | Çarpan her oyunda değişir, "neden bu sefer az?" derim. |
| 4. Klasik açılışları eşleştirilmesin | Hoşuma gider | Göremediğim bir ayar güven vermez. |
| 5. Katsayı seyrek ve küçük adımla değişsin | Şartla | Süren ve biten düelloların sonucu hiç değişmesin; değişiklik duyurulsun. |
| Çetrefilli'nin kendi katsayısı | Hoşuma gider | Oynadığım mod bu. |
| Önce gizli çalıştırma | Şartla | Oyuncuya sonradan "aslında kazanmıştın" denmesin. |
| Geçici katsayılar | Şartla | Sınanmadı [1]. Açılırsa ekranda "deneme" yazsın. |
| Açılışta en az 60 kelime | Hoşuma gider | Fakir açılışta oyun baştan kaybedilmiş gibi gelir. Türkçe açılışların %21'i böyle [S-D]. |

## Kazandığını sanıp kaybeden oyuncu
En kırıcı an bu: "1350 yaptım, o 900 yaptı, ben kaybettim" (örnek). Büyüten çarpan da bunu tam çözmez; benim puanım düşmez ama rakibinki büyür. Yumuşatmanın yolları:

- **Önceden söylemek:** Düello sayfasında, oynamadan önce "Farklı diller: puanlar oyun sonunda eşitlenir" yazsın.
- **Hemen göstermek:** Oyunum bitince, rakip daha oynamamışken bile dönüşmüş puanımı göreyim. Sürpriz rakibin sonucuyla birlikte gelmesin.
- **Nedenini söylemek:** "Her dilde kelime bulmak aynı kolaylıkta değil; puanlar buna göre eşitlendi." "Bonus" sözü kullanılmasın, kayırma gibi duruyor.

Çetrefilli'de fark daha çok göze batar: geçici değerlerle Türkçenin çarpanı 1,61 olur (1 ÷ 0,62) [H], Klasik'te 1,42 [1].

## Sorulara cevaplar
- **Büyüten mi, küçülten mi?** Büyüten. Emeğimin silindiğini görmek istemem.
- **Oyun sırasında mı, sonda mı?** Sonda. Oyunda 5 harf hep 55 olmalı; 120 saniyede çarpan düşünmem.
- **Aynı dilde oynayanlar?** Dönüşüm gerekmez, iki tarafın çarpanı aynı. Bugünkü ekran aynen kalsın.
- **Ortalama ve rekor:** Ham kalsın, kendimle yarışıyorum. Kodda rekor ekranı bulamadım. Profildeki ortalama da ham [K]; başka dildeki arkadaşla karşılaştırınca yanıltabilir, yanında dil yazsın.
- **Günlük ve haftalık turnuva:** Her dilin turnuvası ayrı [K]; dönüşüm gerekmez.
- **Kişisel turnuva:** Herkes kendi dilinde oynuyor ama sıralama ham toplamla [K]. Düello dönüşüp burası dönüşmezse aynı arkadaşı birinde yener, ötekinde yenilirim. İkisi birlikte açılsın.
- **Bilgisayar rakip:** Her dilde sabit 1000 [S-F], yani Türkçede yenmek daha zor. Bilgisayar "senin dilinde oynuyor" sayılsın, puanı dile göre ayarlansın; ekranda çarpan çıkmasın. Kaç olacağı kullanıcının kararı.

## Bugünkü ekranda dikkat edilecekler [K]
- SIRALAMA ham toplama göre diziliyor. Yalnız sunucudaki hesap değişirse kazanan ikinci sırada görünebilir.
- Geçmiş kartındaki skor sunucunun karşılaştırma puanından, ayrıntı sayfası ham puandan geliyor. İkisi farklı sayı gösterir.
- Üçlü düelloda kazananı galibiyet sayısı belirliyor, SIRALAMA toplam puana göre. Bu çelişki bugün de olabilir; "2-1" yazılması iyi olur.

## Sonuç ekranı taslakları
Bütün puanlar **örnek**. Çarpanlar Dengeci'nin sınanmamış geçici değerlerinden: TR 1,61, ES 1,02 [H].

**Seçenek A: ham puan büyük (Dengeci'nin fikri)**
```
SIRALAMA
1  Sen  TR                 Puan  900
                dil dengesiyle: 1449
2  Rakip  ES               Puan 1350
                dil dengesiyle: 1377
```

**Seçenek B: eşitlenmiş puan büyük**
```
🎉 Kazandın
SIRALAMA                  (eşitlenmiş puan)
1  Sen  TR                 Puan 1449
   oyunda 900 × 1,61
2  Rakip  ES               Puan 1377
   oyunda 1350 × 1,02
ⓘ Her dilde kelime bulmak aynı kolaylıkta
  değil; puanlar buna göre eşitlendi.

OYUN BİLGİSİ
1. Oyun
Senin Puanın: 900  → 1449
Rakip Puanı: 1350  → 1377
```

**Seçimim B.** A'da büyük yazıyla 900 birinci, 1350 ikinci görünüyor; ilk bakışta hata sanırım. B'de sıra ve büyük sayılar uyuşuyor, ham puanım da kaybolmuyor. B'nin eksiği: oyunda gördüğüm 900 birden 1449 oluyor. Bu yüzden "oyunda 900" satırı şart.

## Dengeci'ye sorularım
1. B'yi kabul ediyor musun?
2. Kişisel turnuva ve bilgisayar rakip katsayıyla birlikte mi açılacak?

**Sınama:** A ve B'yi birkaç oyuncuya gösterip "kim kazandı, neden?" diye sormak yeter.
