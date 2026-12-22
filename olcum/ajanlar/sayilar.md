# Bu turda çıkarılan sayılar

Betikler `denemeler/` içinde; hepsi `olcum-v2` klasöründen çalışır (önce `siklik.py` sıklık listelerini indirmeli). Botun iyi seviyesi tek oyuncunun Türkçe kayıtlarına dayanır; öteki seviyeler ve öteki diller varsayımdır.

## A. Kayıtlar (denemeler/kayit-oku.py)

| | Oyun | Ortalama | Oyundan oyuna sapma | Ortalamanın hatası |
|---|---|---|---|---|
| Klasik | 20 | 812 | 365 | ±82 |
| Klasik 16–20 | 5 | 951 | 447 | ±200 |
| Çetrefilli | 7 | 950 | 153 | ±58 |
| Çetrefilli, zorluk 90+ | 3 | 847 | 183 | ±106 |
| Çetrefilli, zorluk 7–32 | 4 | 1028 | 78 | ±39 |

- İstek metnindeki Klasik ortalaması 830; dosyadan 812 çıkıyor (olcum-v2 raporunda da 812).
- Çetrefilli–Klasik farkı 138, bu farkın hatası yaklaşık ±100: kesin değil.
- Zorluk farkı 181; yedi oyun rastgele 3–4 bölünse 35 bölünmenin 6'sında en az bu kadar fark çıkar: kesin değil.
- 5+ harfli kelimelerin puandaki payı: Klasik %72, Çetrefilli %76. 5+ harflilerin çoğu jokerli: Klasik 180/201, Çetrefilli 67/91.
- Zincirle gelen kelime payı: Klasik 89/367 (%24), Çetrefilli 16/166 (%10).
- 30 saniyelik dilimlerde puan: Klasik 253/223/172/165 (düşüyor), Çetrefilli 224/258/240/229 (düşmüyor).
- 2 harfli kelime: Klasik oyun başına 7,9 (sonda blok halinde), Çetrefilli 3,1 (araya dağılmış, ortalama 50. sn).
- Çetrefilli'de oyun başına 24–39 yeni harf geliyor, 7–13 jokerli kelime yazılmış.

## B. Klasik'te yöntemlerin karşılaştırması (denemeler/yontem.py)

Dil başına 3000 tahta, yarısında kuruldu, yarısında sınandı. Hücre: hedef dışı çift / 36 (en uç kazanma %). Hedef ortada 47–53, ötekilerde 45–55.

| Yöntem | kötü | orta | iyi | çok iyi | ortanın iyiyi yenmesi % |
|---|---|---|---|---|---|
| ham | 26 (72,4) | 32 (77,4) | 30 (82,2) | 29 (84,7) | 19,2 |
| tek katsayı (orta) | 0 (53,9) | 1 (53,6) | 3 (55,6) | 9 (60,2) | 17,6 |
| tek katsayı (orta ile iyinin ortası) | 0 (54,2) | 3 (54,1) | 0 (54,1) | 9 (58,2) | 17,6 |
| seviyeye göre katsayı | 0 (52,8) | 1 (53,6) | 0 (53,8) | 0 (54,1) | 17,2 |
| çevirme çizgisi (4 noktalı) | 0 (53,0) | 3 (53,6) | 0 (53,7) | 0 (54,4) | 17,6 |
| yüzdelik (oyuncu karışımı 20/50/25/5) | 0 (53,7) | 6 (53,3) | 0 (53,7) | 0 (54,7) | 17,6 |
| yüzdelik (karışım 5/25/50/20) | 0 (53,9) | 9 (54,9) | 0 (53,8) | 0 (53,8) | 17,6 |
| tahtaya göre (puan ÷ o tahtada orta botun ortalaması) | 0 (53,1) | 0 (51,6) | 2 (55,4) | 11 (61,0) | 11,7 |

- 1500 tahtayla sınandığı için ortada 47–53'ün 0,3–1 puan dışına taşmalar ölçüm gürültüsü sayılır (v2'nin 10.000 tahtasında tek katsayı ortada 0/36).
- "Çevirme çizgisi": oyuncunun seviyesini bilmeden, yalnız puandan Türkçe karşılığını veren tablo. Dört seviyenin ortalama puanları (kötü/orta/iyi/çok iyi): TR 338/610/897/1186, EN 391/725/1064/1390, ES 467/853/1232/1594, DE 410/767/1118/1473, FR 434/793/1158/1512, IT 418/778/1136/1478, PT 484/870/1241/1597, NL 378/701/1017/1345, PL 378/694/1031/1362.
- Katsayı hatasının bedeli (eşit iki oyuncuda %50 yerine): %5 hata → ortada 54,0, iyide 55,4; %10 → 57,8 / 60,4; %15 → 61,4 / 65,1.
- v1 katsayıları v2 botuyla sınanınca ortada 31/36 çift hedef dışı; en uç İtalyanca–Lehçe 25,4.
- Karşılaştırma için: iki komşu seviyede (aynı dil) zayıf olan %12–22 kazanıyor.
- Aynı tahtayı oynayan iki orta botun puanları 0,29–0,41 ilişkili: puan farkının yaklaşık üçte biri tahtadan geliyor.

## C. Klasik katsayının bot ayarına duyarlılığı (1000 tahta; klasik-ham.mjs)

En düşük–en yüksek (temel ayar + 9 değişiklik: joker, bilgi, zincir, 2 harfli, uzunluk; ayrıca "arama hızı kelime sayısına yarı bağlı"):

| | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| orta: temel | 0,86 | 0,71 | 0,80 | 0,77 | 0,79 | 0,71 | 0,88 | 0,89 |
| orta: 9 değişiklik | 0,84–0,90 | 0,68–0,76 | 0,79–0,83 | 0,74–0,81 | 0,77–0,81 | 0,68–0,76 | 0,86–0,91 | 0,85–0,92 |
| orta: arama yarı bağlı | 0,91 | 0,76 | 0,82 | 0,81 | 0,82 | 0,76 | 0,92 | 0,93 |
| iyi: temel | 0,85 | 0,73 | 0,81 | 0,78 | 0,79 | 0,72 | 0,88 | 0,88 |
| iyi: 9 değişiklik | 0,82–0,88 | 0,69–0,78 | 0,79–0,83 | 0,74–0,81 | 0,77–0,82 | 0,68–0,77 | 0,84–0,89 | 0,85–0,91 |
| iyi: arama yarı bağlı | 0,88 | 0,77 | 0,82 | 0,80 | 0,82 | 0,76 | 0,91 | 0,91 |


"Arama yarı bağlı": v2 botu tahtada bildiği kelime çoksa daha hızlı buluyor; bu varsayım yarıya indirilirse öteki dillerin üstünlüğü azalıyor. Bu varsayım yalnız 24–440 kelimeli Türkçe tahtalara ayarlı; İspanyolca ve Portekizcede tahtaların yarısından çoğu 440'ın üstünde.

## D. Çetrefilli açılış tahtaları (denemeler/cet-tahta.mjs; bot yok, düz sayım)

Oyunun kendi harf üretimi, zorluk sunucudaki dağılımla (%80 0–60, %20 60–100), dil başına 2000 açılış.

| Dil | ortanca olası | 60'tan az % | 30'dan az % | 5+ harfli 20'den az % | zorluk 0 ortanca | zorluk 100 ortanca | kayıp % |
|---|---|---|---|---|---|---|---|
| tr | 123 | 21,1 | 7,8 | 8,8 | 132 | 108 | 18 |
| en | 379 | 2,0 | 0,3 | 0,6 | 408 | 345 | 15 |
| es | 575 | 1,4 | 0,5 | 0,5 | 608 | 518 | 15 |
| de | 202 | 14,2 | 5,9 | 5,3 | 214 | 179 | 16 |
| fr | 381 | 3,5 | 0,9 | 1,0 | 420 | 339 | 19 |
| it | 299 | 3,9 | 0,7 | 0,5 | 330 | 257 | 22 |
| pt | 1054 | 0,2 | 0,1 | 0,1 | 1153 | 945 | 18 |
| nl | 234 | 6,0 | 1,4 | 2,3 | 256 | 211 | 18 |
| pl | 370 | 3,0 | 0,8 | 0,8 | 397 | 341 | 14 |

Aynı tohumun Türkçe ve öteki dildeki zenginliğinin ilişkisi (0 = ilgisiz, 1 = aynı): en 0,37, es 0,31, de 0,34, fr 0,39, it 0,42, pt 0,33, nl 0,35, pl 0,39

## E. Çetrefilli taslak botu (denemeler/cet-bot.mjs, cet-kayit.mjs, cet-olc.mjs, cet-duyarlilik.mjs)

**Taslaktır; 7 oyuna ayarlandı, ayrı oyunla sınanmadı. Katsayı olarak kullanılamaz.**

- 7 kayıt oyunun koduyla yeniden oynatıldı: 188 hamlenin 188'inde tahta ve "olası" sayısı birebir tuttu.
- Klasik botu ayarına dokunulmadan (yalnız 2 harfliler araya dağıtılarak) aynı 7 tohumda ortalama 578 yaptı; gerçek 950. Klasik ayarı Çetrefilli'ye geçmiyor.
- Ayar sonrası (düşünme süresi × 0,75; oyun ilerledikçe yavaşlama yok; 3–4 harflilere ilgi × 0,47): bot 950 puan, 26,7 kelime, 2'den 7'ye harf dağılımı 3,0/8,0/2,9/11,8/1,0/0,1 (gerçek 3,1/7,7/3,0/12,1/0,9/0). Yedi oyunun yedisi botun %10–%90 aralığında. Bot zor oyunlarda gerçekten düşük, kolay oyunlarda yüksek bekliyor.

İyi bot, ortalama puan (dil başına 400 oyun, dört zorlukta da aynı 400 tohum):

| Dil | zorluk 0 | 30 | 60 | 100 | 0→100 kayıp |
|---|---|---|---|---|---|
| TR | 989 | 959 | 917 | 863 | %13 |
| EN | 1473 | 1416 | 1370 | 1349 | %8 |
| ES | 1637 | 1595 | 1583 | 1505 | %8 |
| DE | 1226 | 1189 | 1145 | 1061 | %13 |
| FR | 1481 | 1409 | 1374 | 1333 | %10 |
| IT | 1565 | 1504 | 1413 | 1361 | %13 |
| PT | 1690 | 1662 | 1646 | 1600 | %5 |
| NL | 1353 | 1298 | 1281 | 1248 | %8 |
| PL | 1357 | 1316 | 1276 | 1221 | %10 |

Türkçeye göre katsayı:

| | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| Klasik, orta (3000 tahta) | 0,84 | 0,72 | 0,80 | 0,77 | 0,78 | 0,70 | 0,87 | 0,88 |
| Çetrefilli taslak, orta (±0,02–0,04) | 0,67 | 0,57 | 0,80 | 0,66 | 0,62 | 0,54 | 0,73 | 0,72 |
| Çetrefilli taslak, iyi (±0,02–0,03) | 0,66 | 0,59 | 0,81 | 0,67 | 0,64 | 0,56 | 0,72 | 0,72 |
| Çetrefilli taslak, iyi, arama yarı bağlı (300 oyun) | 0,76 | 0,67 | 0,81 | 0,73 | 0,70 | 0,68 | 0,78 | 0,79 |
| Aynı, joker 2 kat kolay | 0,72 | 0,66 | 0,83 | 0,72 | 0,71 | 0,64 | 0,76 | 0,76 |
| Aynı, joker 2 kat zor | 0,62 | 0,54 | 0,77 | 0,62 | 0,59 | 0,52 | 0,67 | 0,69 |

- Klasik orta katsayısı Çetrefilli taslağına uygulanınca ortada 26/36 çift hedef dışı; en uç Türkçe–Portekizce, Türkçe %28. Kendi katsayısıyla ortada 0/36, iyide 6/36, çok iyide 23/36.
- Katsayı zorluğa göre az değişiyor (iyi, zorluk 0 → 100): EN 0,67→0,64, ES 0,60→0,57, DE 0,81→0,81, FR 0,67→0,65, IT 0,63→0,63, PT 0,59→0,54, NL 0,73→0,69, PL 0,73→0,71.
- Açılış zenginliği ile puan ilişkisi (iyi): Klasik 0,60–0,69; Çetrefilli 0,09–0,32. Türkçede 60'tan az kelimeli açılışta ortalama 827 (400 oyunun 76'sı), ötekilerde 990.
- Bilinen kelimenin tükenip botun takıldığı oyun (iyi): DE %5,9, TR %2,4, IT %1,7, ötekiler %1'in altında.
- Taktik denemesi (yalnız 5+ harfli yazmak, zorluk 30): TR −%18, DE −%16, NL ve PL −%13, FR −%9, EN −%8, ES −%5, IT −%3, PT +%2.

## F. Kodda görülenler

- Dil dengesi için hazır tek yer: `server/src/duelloOdasi.js` içindeki `karsilastirmaPuani(puan, dil)`; şimdi ham puanı döndürüyor, zorluk ve mod bilgisini almıyor. Ham puanlar ayrıca saklanıyor.
- Düello 1 ya da 3 oyun; üçlüde her oyunun galibi ayrı sayılıyor, eşitlikte toplam puan. Tohum iki oyuncuda aynı, zorluk düello başına bir kez.
- Oyuncunun dili düelloda ilk oyununu başlatınca kilitleniyor.
- Sonuç ekranında şimdi ham puanlar ("Senin Puanın", "Rakip Puanı") ve kelimeler görünüyor.
- Bilgisayar rakibin puanı her dilde sabit 1000.
- "Zor harf" dil başına 9; toplam payları zorluk 0'da DE %4,7 … IT %15,1; zorluk 100'de DE %9,0 … IT %26,2.

## G. En kritik varsayım: zengin tahtada kelime daha çabuk mu bulunur? (denemeler/cet-davranis.mjs, cet-duyarlilik.mjs)

Dengeci'nin ilk yazısından sonra ölçüldü. v2 botu, tahtada bildiği kelime çoksa daha çabuk buluyor. 7 Çetrefilli kayıttaki 188 kelime ve aynı 7 tohumda bot (tohum başına 60 oyun):

| | Tahtadaki olası | Kelime | Arama, ortanca sn | Ortalama harf | Saniyede puan |
|---|---|---|---|---|---|
| **Gerçek** | 0–68 | 60 | 2,2 | 3,0 | 5,7 |
| **Gerçek** | 69–160 | 65 | 2,5 | 4,1 | 7,8 |
| **Gerçek** | 161+ | 63 | 2,2 | 4,8 | 9,6 |
| Bot: hız kelime sayısına bağlı (v2 varsayımı) | 0–68 / 69–160 / 161+ | | 2,3 / 1,3 / 1,0 | 3,6 / 4,2 / 4,4 | 5,6 / 11,0 / 13,7 |
| Bot: yarı bağlı | 〃 | | 2,2 / 1,6 / 1,4 | 3,6 / 4,2 / 4,4 | 6,1 / 9,9 / 11,4 |
| Bot: hiç bağlı değil | 〃 | | 1,9 / 1,9 / 1,8 | 3,6 / 4,2 / 4,4 | 7,3 / 9,0 / 9,8 |

Üç bot da aynı tohumlarda 945–963 puan yapıyor; toplam puana bakarak ayırt edilemezler. Kayıt, zengin tahtada "hiç bağlı değil"e, fakir tahtada v2 varsayımına daha yakın.

Türkçeye göre katsayı (zorluk 30, 400 oyun):

| | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| Çetrefilli orta, bağlı (zorluk 0–100) | 0,67 | 0,57 | 0,80 | 0,66 | 0,62 | 0,54 | 0,73 | 0,72 |
| Çetrefilli orta, yarı bağlı | 0,75 | 0,65 | 0,79 | 0,71 | 0,68 | 0,65 | 0,79 | 0,78 |
| Çetrefilli orta, hiç bağlı değil | 0,88 | 0,75 | 0,81 | 0,79 | 0,77 | 0,77 | 0,89 | 0,87 |
| Çetrefilli iyi, hiç bağlı değil | 0,89 | 0,77 | 0,83 | 0,82 | 0,79 | 0,80 | 0,88 | 0,89 |
| Klasik orta, v2 varsayımı | 0,84 | 0,72 | 0,80 | 0,77 | 0,78 | 0,70 | 0,87 | 0,88 |
| Klasik orta, hiç bağlı değil | 0,93 | 0,79 | 0,83 | 0,83 | 0,86 | 0,80 | 0,94 | 0,94 |

- "Hiç bağlı değil" doğruysa Çetrefilli katsayıları v2'nin Klasik katsayılarına yakın çıkıyor (en çok 0,07 fark). "Klasik katsayısı Çetrefilli'ye geçmez" sonucu bu yüzden kesin değil; bu varsayıma bağlı.
- "Hiç bağlı değil" ayarı 20 Klasik kayda yeniden ayarlanmadı (bu hâliyle ortalama 636, gerçek 812); Klasik satırı yalnız yön gösterir.

"En az 60 kelimeyle açılış" kuralı, v2 varsayımlı taslak bot (60'ın altında açılan oyunlar çıkarılarak): iyi seviyede Türkçe ortalama 932 → 964, Almanca 1155 → 1197, öteki dillerde +1 ile +8. Katsayılar en çok 0,03 yükseliyor.

## H. Aynı kontrol Klasik'te (denemeler/klasik-davranis.mjs)

2. turun düzeltmesinden sonra ölçüldü; yalnız Eleştirmen son turda görebildi. 20 Klasik kayıt, ilk 60 saniye, 3+ harfli kelimeler. Üç bot da kayıttaki ortalama puana (812) ayarlandı.

| Tahtadaki kelime (oyun sayısı) | 0–100 (7) | 101–240 (5) | 241+ (8) |
|---|---|---|---|
| **Gerçek:** kelime başına sn / harf / saniyede puan | 6,1 / 4,0 / 5,6 | 4,3 / 4,2 / 8,5 | 4,1 / 4,7 / 11,3 |
| v2 botu (hız kelime sayısına bağlı) | 5,6 / 4,0 / 6,1 | 4,2 / 4,0 / 8,3 | 3,8 / 4,4 / 10,9 |
| Yarı bağlı | 5,1 / 4,1 / 6,8 | 4,2 / 4,0 / 8,2 | 3,9 / 4,4 / 10,4 |
| Hiç bağlı değil | 4,6 / 4,2 / 8,2 | 4,4 / 4,0 / 7,7 | 4,3 / 4,4 / 9,5 |

Klasik'te kayda en yakın olan v2'nin kendi varsayımı. Yani oyuncu Klasik'te zengin tahtada hızlanıyor, Çetrefilli'de (G bölümü) hızlanmıyor. Klasik'teki sınır: en zengin kayıt 440 kelime.
