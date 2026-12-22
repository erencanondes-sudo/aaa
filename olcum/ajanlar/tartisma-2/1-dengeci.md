# Dengeci, ikinci tur

Kaynaklar: [2-A…E] `sayilar-2.md`, [R] `olcum-v2/rapor.md`, [H] benim hesabım.

## En önemli bulgu
**Asıl soru kısa kelime ezberi değil, çekimler: kökü bilen, her çekimini de bilir mi?** Bu, beklentinle kısmen çelişiyor.

| Neyi değiştirince | Orta katsayı ne kadar oynuyor [2-D] |
|---|---|
| 2 harflilerde "oran" yerine "adet" | Hiç |
| Bütün uzunluklarda "oran" yerine "adet" | Lehçe +0,05, Portekizce +0,04, ötekiler en çok +0,02 |
| "Yalnız yazılan biçim sayılır" yerine "kökü bilen her çekimi bilir" | Lehçe 0,91→0,74, Portekizce 0,74→0,57, İtalyanca 0,77→0,64, İspanyolca 0,71→0,59, Fransızca 0,76→0,65, Almanca 0,77→0,67 |

Bugünkü ölçümde bir tutarsızlık da var: Türkçe kelimeler köküyle, öteki diller yalnız yazılan biçimiyle sayılıyor. Yani diller aynı kuralla ölçülmüyor.

## 1. Model mantıklı mı? Hangi uzunluklarda?
**Evet, ama iki katman yetmiyor; üçüncüsü çekim.** Ezber her uzunlukta olmalı: 20 Klasik oyununda ezberi yalnız 3–4 harfe koymak, hiç koymamaktan daha iyi uymadı (−2272,6 ve −2272,5). Her uzunluğa koymak daha iyi (−2267,6) [2-B].

Kısa kelimeler konusunda haklı olduğun yer: 2 harflilerde sıklığın etkisi görünmüyor. Çok seyreklerden 8 fırsatın 7'sini yazmışsın [2-B].

### Önerdiğim tek model (her dilde aynı)

| Katman | Kural | Dayanağı |
|---|---|---|
| **Çekirdek** | Kelime ne kadar sık geçiyorsa o kadar olası bilinir. Eğri her dilde aynı | "İyi" için kayıttan; öteki dillere taşınması ve öteki seviyeler tahmin |
| **Çekim** | Kökü bilinen seyrek bir çekim, belli bir payla bilinir. Pay her dilde aynı; Türkçe de aynı kurala girer | **Tahmin.** Geçici olarak yarı pay |
| **Ezber, 2 harfli** | Kötü/orta/iyi/çok iyi: %10/%50/%100/%100 | "İyi" kayıttan, ötekiler tahmin |
| **Ezber, 3+ harfli** | Seyreklerin %0/%5/%11/%22'si | "İyi" kayıttan, ötekiler tahmin |
| **Ezber sınırı** | Oran değil **adet**: her dilde en çok Türkçedeki kadar kelime | Senin fikrin; tahmin. Türkçe kayıt bunu sınayamaz |

Adet'i seçiyorum, çünkü sözlük büyüdü diye insanın belleği büyümez. Bu, akla yatkınlığa dayanan bir seçim; kanıt değil.

Senin kayıtların kök fikrini destekliyor (12 puan daha iyi uyum), ama Türkçe için: "gelmek" kelimesini "geldi"den tanımak. İspanyolcada seyrek bir çekimi 120 saniyede akla getirmek aynı şey olmayabilir.

## 2. Oyun ezberi nasıl tahmin edilir?
**Scrabble listesiyle değil; doğrudan sorarak.**
- Resmî listelerin açık lisanslısı bulunamadı. Kullanılabilenler: İngilizce ENABLE (kamu malı) ve bir Almanca liste (CC0). İtalyanca listenin lisansı doğrulanamadı [2-C].
- Liste bileni bilmeyenden ayırmıyor. Seyrek 8 harflilerin İngilizcede %74'ü, Almancada %91'i zaten listede [2-C'den H].
- Sonucu da değiştirmiyor: listeyle EN 0,86, DE 0,80, IT 0,79, NL 0,89; listesiz adet modelinde 0,87, 0,80, 0,79, 0,89 [2-D].
- Bir dilde kelime oyunlarının ne kadar yaygın olduğuna dair verimiz yok. Uydurmak yerine sınavda "kaç yıldır kelime oyunu oynuyorsun?" diye soralım.

### Kelime sınavı
**İçerik: 70 kelime, "biliyorum / bilmiyorum", yaklaşık 5 dakika (tahmin).**

| Grup | Kelime |
|---|---|
| Sık kelime (dikkat denetimi) | 10 |
| Sık bir kökün seyrek çekimi | 20 |
| Kökü de seyrek, 4+ harfli | 15 |
| Seyrek 2–3 harfli | 10 |
| Uydurma, ama o dile benzeyen | 15 |

Uydurmaya "biliyorum" diyenin payı öteki cevaplarından düşülür. Kelimeler her kişiye havuzdan ayrı çekilir; sonuç birkaç kelimeye bağlı kalmaz.

**Kaç kişi:** Dil başına 12 orta seviye oyuncu. Çekim payı ±11 ile ±16 puan arası bilinir [H: 12 × 20 = 240 cevap, pay yaklaşık %50, kişiler arası oynama 15–25 puan kabulüyle; kabul tahmin]. Bu, katsayıyı yaklaşık ±%2–4 belirler [H; pay ile katsayı arası doğrusal sayılarak]. Uydurma kelime düzeltmesi hatayı biraz büyütür.

**Önce sen çöz, 5 dakika.** Sınav "tanıma"yı, oyun "akla getirme"yi ölçer. Senin sınavını 27 oyununla karşılaştırınca aradaki fark kabaca görülür. Bu yapılmadan sınav payı bota doğrudan konmamalı.

## 3. Kimsenin bilmediği kelimeler dengeyi bozar mı?
**Kimse yazmıyorsa çok az; sayısı çok olsa da.** Bu kelimeler çıkarılınca Lehçe sözlük 466 binden 140 bine, Portekizce 337 binden 55 bine iniyor, puan yalnız %2 artıyor. En büyük artış Türkçede: ortada %4 [2-E].

**Asıl zarar, botun onları biliyor sanması.** v2'de "iyi" botun puanının Portekizcede %62'si, Lehçede %63'ü seyrek kelimelerden geliyor; Türkçede %29'u [2-E].

Bu yüzden sözlük temizliği önermiyorum. Bir uyarı: kelime bulucu kullanan biri o kelimeleri de yazar (tahmin); bu ayrı bir hile sorunu.

## 4. Klasik katsayıları ne kadar değişir?

| Orta | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| v2 | 0,84 | 0,70 | 0,79 | 0,76 | 0,78 | 0,70 | 0,88 | 0,86 |
| Senin modelin (iki katman, adet) | 0,87 | 0,73 | 0,80 | 0,78 | 0,79 | 0,76 | 0,89 | 0,95 |
| Benim modelim (yarı çekim) | – | 0,66 | 0,73 | 0,71 | 0,71 | 0,67 | – | 0,84 |

[2-D; kötü, iyi ve çok iyi orada.] İki katman katsayıyı yükseltiyor, çekim düşürüyor. EN ve NL için çekim hesabı yapılamadı.

**Çok iyi seviye düzelmiyor.** Tek katsayıyla (orta–iyi ortası) v2'de 4/36, senin modelinde yine 4/36 çift taşıyor; yalnız çiftler değişiyor. v2'de TR–PT, ES–NL, PT–NL, PT–PL; yenisinde dördü de Lehçeyle. Yarı çekimde 7 dilin 21 çiftinden 8'i dışarıda, ama o ölçüm 2.000 tahtalık ve gürültülü [2-D]. Demek ki bilgi modeli bu sorunun çözümü değil; ilk turdaki yedek yol, puana bakan çevirme tablosu, duruyor.

**Karar önerim:** Katsayıları şimdi değiştirmeyelim. v2 "geçici" kalsın. Benim modelimin değerleri de konmasın, çünkü yarı pay bir varsayım.

## 5. Lehçe ve Portekizce
- **Lehçe:** Modele göre 0,74 ile 0,95 arasında oynuyor; en belirsiz dil.
- **Portekizce:** 0,57 ile 0,76 arasında.
- İkisi yöntemi belirlemedi. Çekim payı onlar yüzünden eklenmedi: aynı etki ES, FR, IT ve DE'de de 0,10–0,13. İkisi hiç olmasa da aynı modeli önerirdim.

## 6. Ana dili konuşan kontrolü en çok nerede gerekli?
1. **Lehçe** ve **Portekizce**: aralık en geniş.
2. **İspanyolca** ve **İtalyanca**: çekim varsayımı katsayıyı yaklaşık %18 oynatıyor [H].
3. **Fransızca** ve **Almanca**: %15 ve %14 [H].
4. **İngilizce** ve **Felemenkçe**: çekim etkisi ölçülemedi. Son sırada olmaları güvenli oldukları anlamına gelmez.

**Türkçe de sınava girmeli:** bütün katsayılar ona göre hesaplanıyor ve tek kaynağı sensin.

Başlangıç: sen, 12 orta seviye Türk, sonra 12 kişiyle Portekizce ya da İspanyolca. İlk turda istediğimiz Çetrefilli oyuncuları da aynı sınavı çözebilir. Çekim payı orada yarıdan çok farklı çıkarsa öteki dillere geçelim.

## En zayıf yerim
Çekim payının her dilde aynı olduğu bir varsayım. İki dilde sınav bunu gösterir; paylar çok ayrı çıkarsa model değişmeli.
