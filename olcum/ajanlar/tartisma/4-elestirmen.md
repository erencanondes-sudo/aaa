# Eleştirmen, son tur

Kaynaklar: [S] `sayilar.md`, [E] benim hesabım.

## a) Artık kabul ettiklerim

- **Zengin Türkçe testi Klasik'te yapılsın.** Çetrefilli önerimi geri çekiyorum: 400 tohumun hiçbirinde tahta, oyun boyunca ortalama 300 kelimeyi geçmedi (bot) [E].
- **Geçici değer verilecekse orta değer.** Benim "yarı bağlı" önerimden daha güvenli.
- **Almancayı çıkarmak** bu bütçeyle doğru: arama hızı sorusuna cevap vermez. Ama "Almanca güvenli" denmesin; 0,79–0,81 yalnız bu varsayıma göre sabit. Joker ayarı değişince 0,77–0,83 oluyor [S-E], kelime bilgisi de hiç sınanmadı.
- B ekranı, kişisel turnuva, bilgisayar kuralı ve "geçici" etiketi.

## b) Hâlâ katılmadıklarım

**Klasik testi tek başına karar verdiremez.** İki mod şimdiden ters cevap veriyor (`denemeler/klasik-davranis.mjs`, [S-G]):

| 3+ harfli kelime başına süre | Fakir tahta | Zengin tahta |
|---|---|---|
| Klasik kayıt (ilk 60 sn) | 6,1 sn | 4,1 sn |
| Klasik v2 botu | 5,6 sn | 3,8 sn |
| Çetrefilli kayıt | 3,4 sn | 5,2 sn |
| Çetrefilli taslak bot | 5,0 sn | 3,2 sn |

(Son iki satır [E]; zenginlik sınırları iki modda farklı.)

Yani oyuncu Klasik'te hızlanıyor, Çetrefilli'de hızlanmıyor. Sonuçlar:
- Klasik katsayısı sanıldığından sağlam; "hiç bağlı değil" Klasik'e uymuyor.
- Klasik testi, 440'tan sonra hızlanmanın durup durmadığını gösterir. Çetrefilli'yi göstermez.
- Çetrefilli'de zengin tahtayı ancak **İspanyolca ya da Portekizce oyuncu** gösterir. Bu 20 oyun 5. adımda beklemesin, 2. adımla birlikte toplansın.
- "İlk karar için 10 Klasik oyun yeter" sözü yalnız Klasik için doğru.

## c) Sayı denetimi

- **Tutanlar:** geçici değerler, ekran çarpanları, bilgisayar karşılıkları, 70 oyun (10+10+10+20+20), 720 ve 1.600 düello, 58–42 ile 65–35.
- **%9/%14/%15/%43 tutuyor,** ama logaritmik farktır. Ham puandaki %43, düz hesapla Portekizce ve İspanyolcaya yaklaşık %54 fazla puan demektir (1 ÷ 0,65).
- **Eksik satır:** v2 varsayımı Çetrefilli'de de doğruysa en büyük hata, aynı hesapla, orta değerde %27, benim önerimde %23, Klasik katsayısında %27, ham puanda %62 olur [E]. Orta değer yine ham puandan iyi.

**Son sözüm:** Çetrefilli'de "hızlanmıyor" bulgusu 2 harfliler çıkarılınca da sürüyor, ama tek kişinin 7 oyunu. Farklı diller katsayıyla açılmadan önce İspanyolca ya da Portekizce kayıt şart.
