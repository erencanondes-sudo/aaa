# Konfeti dil dengesi: ajan değerlendirmesi 2

**Konu: botun kelime bilgisi nasıl kurulmalı?** Aynı üç ajan kaldığı yerden devam etti; yazışma `tartisma-2/` içinde.

Kaynaklar: **[2-A … 2-G]** `sayilar-2.md` bölümleri, **[D1] [D3]** Dengeci, **[E2] [E4]** Eleştirmen, **[O2] [O4]** Oyuncu yazıları. "Bot" sonuçları tahmindir; insan kaydı yalnız senin Türkçe oyunların.

## Kısa sonuç

1. **İki katmanlı modelin doğru yönde, ama bir katman eksik: çekim.** Kısa kelimeler sonucu neredeyse hiç oynatmıyor. Asıl soru şu: kökünü bilen oyuncu, kelimenin seyrek bir çekimini de oyunda yazar mı?
2. **Bu soru katsayıları yaklaşık %15–18 oynatıyor.** İspanyolca ortada 0,73 de olabilir 0,61 de [2-G].
3. **v2'de bir tutarsızlık bulundu:** Türkçede sıklık köke toplanıyor (GELDİ, GELİYOR → GELMEK), öteki dillerde her çekim ayrı sayılıyor. Yani diller aynı kuralla ölçülmemiş.
4. **"Çok iyi"deki taşan çiftler bu modelle düzelmiyor.**
5. **Katsayılar şimdi değişmesin.** v2 değerleri "geçici" kalsın. Çekim sorusunu kısa insan oyunları çözer.

Tablon aynı yöntemle yeniden sayıldı; bütün hücreler tuttu [2-A].

---

## 1. Model mantıklı mı? Yalnız kısa kelimelere mi?

**Mantıklı; ezber her uzunluğa uygulanmalı.** 20 Klasik oyunundan çıkanlar [2-B]:

- **2 harflilerde haklısın:** sıklığın etkisi görünmüyor. Sık olanların %78'ini, en seyreklerin 8 fırsattan 7'sini yazmışsın.
- **Uzun kelimelerde sıklık önemli ama yetmiyor.** Ezber hiç olmazsa ya da yalnız 3–4 harfliye konursa, model kayda belirgin biçimde daha kötü uyuyor.
- 3 ve daha uzun seyrek kelimelerde ezber payı yaklaşık %11. Uzunluğa göre değiştiğine dair iz yok.
- Senin 17 seyrek 2 harflinden 9'u 27 oyunda yazılmış: IR, IS, OD, SÜ, UT, ÇE, ÜF, İD, ŞE. Öteki 8'i için bir şey denemez; tahtaya az gelmişler.

### Ajanların uzlaştığı model (her dilde aynı)

| Katman | Kural | Dayanağı |
|---|---|---|
| **Çekirdek** | Ne kadar sık geçiyorsa o kadar olası bilinir. Sözlükteki temel biçim, kökünün sıklığıyla sayılır | Türkçe "iyi" için kayıt; ötekiler tahmin |
| **Oyun ezberi** | Seyrek 2 harfliler tek tek, uzunlarda seyrek **kökler**. Oran değil **adet**: her dilde en çok Türkçedeki kadar | Pay "iyi" için kayıttan; adet sınırı ve öteki seviyeler tahmin |
| **Çekim payı** | Kökü bilinen seyrek bir çekim, her dilde aynı payla akla gelir | **Bilinmiyor.** Türkçe kayıt gösteremez: Türkçe sözlükte çekim yok |

Senin "oransal olmasın" fikrin adet sınırı olarak modele girdi. Sınırın köke konmasını Eleştirmen istedi: insan EVLERİ kelimesini ayrı ezberlemez, EV'i ve kalıbı bilir. Dillerin seyrek kök sayıları birbirine yakın ya da Türkçeden az; sınır yalnız Lehçe ve Portekizcede devreye giriyor [2-G].

---

## 2. Oyun ezberi nasıl tahmin edilir?

**Scrabble listesiyle değil, insanların oyunuyla.**

Açık listelerin durumu [2-C]:

| Dil | Durum |
|---|---|
| İngilizce | Resmî listeler (Collins, NWL) kapalı. **ENABLE** kamu malı; indirildi |
| Almanca | Resmî liste Duden temelli. **enz/german-wordlist** CC0; indirildi |
| Fransızca | Resmî liste (ODS) Larousse'un, açık değil. Açık seçenek bulunamadı |
| İspanyolca | FISE listesi var, açık lisansı bulunamadı |
| İtalyanca | Resmî liste olup olmadığı konusunda kaynaklar çelişiyor. Açık bir genel liste indirildi, lisansı doğrulanamadı |
| Felemenkçe, Lehçe | Resmî listelerin (SWL, OSPS) açık lisansı bulunamadı. Açık olanlar zaten oyunun kullandığı kaynaklar |
| Portekizce, Türkçe | Açık bir oyun listesi bulunamadı |

İnternette bazı resmî listelerin kopyaları var. Yayın izni görünmediği için indirilmedi.

Liste fikri iki nedenle işe yaramıyor:
- **Uzun kelimede ayırmıyor:** oyundaki seyrek 8 harflilerin Almancada %91'i, İngilizcede %74'ü listede. Hepsini kimse bilmez. (Kısa kelimede biraz ayırıyor: İngilizcede 18 seyrek 2 harfliden 3'ü listede.)
- **Sonucu değiştirmiyor:** denenen dört dilde katsayı en çok 0,01 oynadı [2-D].

Bir dilde kelime oyunlarının ne kadar yaygın olduğuna dair veri bulamadık. Oyunculara "kaç yıldır kelime oyunu oynuyorsun?" diye sorulmalı.

### Önerilen yol: 2 kısa oyun + 35 kelime

- **Kim:** Çekimli bir dilden 12 orta seviye oyuncu. İlk dil İspanyolca, sınama dili Portekizce.
- **Oyun:** Kişi başına 2 Klasik oyun, herkese farklı tahta. Tahtadaki sık kelimelerin, seyrek çekimlerin ve seyrek köklerin kaçta kaçını yazdığına bakılır.
- **Sınav:** Ardından 35 kelime, birkaçı uydurma. Yalnız üst sınır koyar: tanınmayan kelime akla da gelmez.
- **Süre:** Kişi başına yaklaşık 10 dakika (tahmin).
- **Ne kadar kesin:** Çekim payının iki ucunu ayırmaya yeter, son katsayıya yetmez. İspanyolca katsayısındaki hata yaklaşık ±0,055 olur; 24 kişiyle ±0,04 [E4; kişiler arası oynama kabulü tahmin].

---

## 3. Kimsenin bilmediği kelimeler dengeyi bozar mı?

**Kimse yazmıyorsa az bozar, çok olsalar bile.** Milyonda 0,01'den seyrek kelimeler sözlükten çıkarılınca [2-E]:

| | TR | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|---|
| Sözlük (bin) | 33→21 | 105→47 | 145→56 | 66→38 | 104→45 | 77→42 | 337→55 | 67→42 | 466→140 |
| Orta puan artışı | %4 | %0 | %1 | %2 | %3 | %1 | %2 | %1 | %2 |

- Küçük etki, harf sıklıkları sözlükten hesaplandığı için var.
- **Asıl zarar, botun o kelimeleri biliyor sanmasında.** v2'de "iyi" botun puanının Lehçede %63'ü, Portekizcede %62'si seyrek kelimelerden geliyor; Türkçede %29'u.
- Üç ajan da sözlük temizliği önermiyor. Oyuncu'ya göre bu bir moral konusu: "kalan kelime" sayacı şişiyor.

---

## 4. Klasik katsayıları ne kadar değişir?

**Orta seviye:**

| Model | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| Bugünkü (v2) | 0,84 | 0,70 | 0,79 | 0,76 | 0,78 | 0,70 | 0,88 | 0,86 |
| **Senin modelin** (iki katman, adetle) | 0,87 | 0,73 | 0,80 | 0,78 | 0,79 | 0,76 | 0,89 | 0,95 |
| Üç katman, çekim payı %0 | – | 0,73 | 0,81 | 0,79 | 0,80 | 0,74 | – | 0,94 |
| Üç katman, %50 | – | 0,69 | 0,77 | 0,74 | 0,75 | 0,68 | – | 0,87 |
| Üç katman, %100 | – | 0,61 | 0,69 | 0,67 | 0,67 | 0,62 | – | 0,77 |

İngilizce ve Felemenkçe için kök listesi yok; üç katman orada ölçülemedi.

**Senin modelin, dört seviye** (parantezde v2) [2-D]:

| | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| kötü | 0,89 (0,85) | 0,72 (0,70) | 0,80 (0,80) | 0,78 (0,77) | 0,79 (0,78) | 0,75 (0,69) | 0,90 (0,88) | 0,97 (0,87) |
| orta | 0,87 (0,84) | 0,73 (0,70) | 0,80 (0,79) | 0,78 (0,76) | 0,79 (0,78) | 0,76 (0,70) | 0,89 (0,88) | 0,95 (0,86) |
| iyi | 0,87 (0,85) | 0,74 (0,72) | 0,80 (0,79) | 0,79 (0,77) | 0,79 (0,78) | 0,77 (0,71) | 0,88 (0,87) | 0,93 (0,86) |
| çok iyi | 0,88 (0,86) | 0,76 (0,74) | 0,81 (0,80) | 0,81 (0,79) | 0,81 (0,80) | 0,79 (0,74) | 0,89 (0,88) | 0,93 (0,87) |

Okunuşu:
- Senin modelin Lehçeyi 0,06–0,10, Portekizceyi 0,05–0,06 yükseltiyor; ötekileri en çok 0,04.
- "Oran yerine adet" yalnız 2 harflilerde uygulanınca orta katsayı hiç değişmiyor. Farkı uzun kelimeler yapıyor.

**"Çok iyi"de taşan çiftler** (tek katsayı, 45–55 dışı):

| Model | Taşan | Hangileri |
|---|---|---|
| v2 | 4 / 36 | TR–PT, ES–NL, PT–NL, PT–PL |
| Senin modelin | 4 / 36 | ES–PL, FR–PL, IT–PL, PT–PL |
| Üç katman, %0 / %50 / %100 | 6 / 7 / 9 (21'de) | Çekim payı yükseldikçe Türkçeli çiftler artıyor |

Bilgi modeli bu sorunu çözmüyor, yalnız çiftleri değiştiriyor. İlk turdaki yedek yol (puana bakan çevirme tablosu) duruyor. v2 raporunda 9 olan sayı burada 4, çünkü katsayı yalnız ortadan değil, orta ile iyinin ortasından alındı.

---

## 5. Lehçe ve Portekizce (ayrı not)

- **Lehçe:** modele göre 0,77–0,95. En oynak dil.
- **Portekizce:** 0,62–0,76.
- Seyrek kök sayıları da büyük: Portekizce 85 bin, Lehçe 73 bin; Türkçe 23 bin [2-G].
- **Yöntem onlara göre kurulmadı.** Çekim etkisi İspanyolca, Almanca, Fransızca ve İtalyancada da aynı büyüklükte. İkisi hiç olmasaydı da aynı model önerilirdi.

---

## 6. Ana dili konuşan birine en çok nerede ihtiyaç var?

| Sıra | Dil | Neden |
|---|---|---|
| 1 | **İspanyolca** | Çekim payını ölçmek için ilk dil; Çetrefilli sorusu için de gerekliydi |
| 2 | **Portekizce** | Pay ikinci bir dilde de aynı mı? Sözlüğü de ayrıca bakılmalı |
| 3 | **Lehçe** | Aralığı en geniş; hem çekim hem ezber sınırı etkiliyor |
| 4 | İtalyanca, Fransızca, Almanca | Çekim etkisi %15 dolayında; pay iki dilde aynı çıkarsa bunlara gerek kalmayabilir |
| 5 | İngilizce, Felemenkçe | Çekim etkisi ölçülemedi. "Güvenli" demek değil |

Bu sıralama benim; ajanlar aralığa bakıp Lehçe ve Portekizceyi öne koymuştu, oyun için ise İspanyolcayla başlamakta anlaştılar.

---

## Ajanların anlaşamadığı noktalar

- **Sınavda çekim sorulsun mu?** *Dengeci:* Evet; düşük çıkarsa "herkes bütün çekimleri bilir" seçeneği elenir. *Oyuncu:* Herkes "biliyorum" der; kalacaksa kısa olsun. *Eleştirmen:* Kalabilir, ama yalnız üst sınır için.
- **Soru nasıl sorulsun?** *Oyuncu:* "Oyunda bu kelimeyi yazar mıydın?" *Eleştirmen:* Üst sınır isteniyorsa "Bu kelimeyi tanıyor musun?"
- **Bir dilin oyuncuları zamanla daha çok ezberlerse** *Oyuncu:* Katsayıları kısılmasın; dil dengelensin, emek değil. Ötekiler cevap vermedi.

## Güncellenen oyun planı

| Aşama | Kim | Oyun |
|---|---|---|
| 1 | Sen | 10 Klasik + 10 Çetrefilli |
| 1 | 12 İspanyolca oyuncu | 24 Klasik + sınav |
| 1 | Bu 12 kişiden ikisi | 20 Çetrefilli, birkaç güne bölünmüş |
| 1 | 5 orta seviye Türkçe oyuncu | 10 Çetrefilli |
| 2 | 12 Portekizce oyuncu | 24 Klasik + sınav |
| 2 | 2 İngilizce oyuncu | 20 Çetrefilli |

Birinci aşama 74, toplam 118 oyun [D3]. 12 kişi bulunamazsa 5–6 kişi yalnız çok büyük farkı gösterir.

## En zayıf 3 nokta

1. **Çekim payı hiç ölçülmedi.** Yabancı dilde tek oyun kaydı yok.
2. **Kötü, orta ve çok iyi seviyenin bilgi payları tahmin.** Kayıt yalnız "iyi" ve tek kişi.
3. **Sıklık film altyazısından geliyor.** Konuşma dili ağır basıyor; yazı dilinde bilinen kelimeler seyrek görünebilir (tahmin).

## Senin cevaplaman gereken sorular

1. **İspanyolca bilen kaç kişi bulabilirsin?** 12 hedef, 5–6 başlangıç için yeter.
2. **Test Oyunu ekranı İspanyolca oynanabilsin ve sonuna 35 kelimelik sınav eklensin mi?** Kod sohbetinin işi; istersen onun için kısa bir not yazarım.

## Notlar

- **Üç katmanlı model ajanların son yazısından sonra ölçüldü;** ajanlar o sayıları görmedi.
- **Sınanmayan:** Çetrefilli bu turda ölçülmedi. Hiçbir katsayı oyuna konacak durumda değil.
- **Benim verdiğim kararlar:** "Seyrek" sınırını milyonda 1 aldım. Seviyelerin ezber paylarını tahminle koydum (2 harfli %10/50/100/100, uzun %0/5/11/22). Çekim katmanını istemeden ekledim, çünkü denemede en büyük etki oradan çıktı.
- `denemeler/elestirmen-4-kok.py` ve `elestirmen-5-model.mjs` Eleştirmen'in kendi hesaplarıdır.
