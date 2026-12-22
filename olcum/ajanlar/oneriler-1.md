# Konfeti dil dengesi: ajan değerlendirmesi 1

Üç ajan (Dengeci, Eleştirmen, Oyuncu) üç tur yazıştı; yazdıkları `tartisma/` içinde. Bu dosya sonucu toplar.

Sayıların kaynağı parantez içinde: **[S-A … S-H]** `sayilar.md` bölümleri, **[R]** `olcum-v2/rapor.md`, **[D1] [D2]** Dengeci'nin iki yazısı, **[E1] [E2]** Eleştirmen'inkiler, **[O1] [O2]** Oyuncu'nunkiler. "Bot" ile biten her sonuç, senin Türkçe kayıtlarına ayarlı bir bilgisayar oyuncusunun tahminidir; öteki dillerde insan kaydı yok.

## Kısa sonuç

1. **Klasik'te yöntem belli:** dil başına tek katsayı. Seviyeye göre katsayı ve yüzdelik gerekmiyor.
2. **Çetrefilli katsayısı bugün bilinmiyor.** Portekizce için 0,54 ile 0,77 arası çıkıyor [S-G, orta seviye]. Farkı tek bir soru yaratıyor: Çetrefilli'de zengin tahta oyuncuyu hızlandırıyor mu?
3. **Senin kayıtların iki modda ters cevap veriyor.** Klasik'te zengin tahtada hızlanıyorsun (kelime başına 6,1 → 4,1 sn) [S-H]. Çetrefilli'de hızlanmıyorsun, daha uzun kelime buluyorsun [S-G].
4. **Farklı dil katsayısı henüz açılmamalı.** Önce Çetrefilli'de İspanyolca ya da Portekizce oyuncu kaydı gerekiyor.

İki düzeltme: Klasik ortalaman 830 değil 812 [S-A, R]. İspanyolcanın Türkçeyi yenme oranı %70 değil %77; %72 olan ilk ölçümdü [R, olcum-v1 raporu].

---

## 1. Klasik için öneriler

### 1) Dil başına tek katsayı

- **Ne:** Puan × katsayı. Orta ile iyi seviyenin ortası: TR 1 · EN 0,84 · ES 0,715 · DE 0,79 · FR 0,765 · IT 0,785 · PT 0,705 · NL 0,875 · PL 0,865 [D1, R'den hesap].
- **Neden:** Hedef dışı kalan dil çifti sayısı, her biri 36'da [S-B]:

  | Yöntem | kötü | orta | iyi | çok iyi |
  |---|---|---|---|---|
  | Ham puan | 26 | 32 | 30 | 29 |
  | **Tek katsayı** | 0 | 3 | 0 | 9 |
  | Seviyeye göre katsayı | 0 | 1 | 0 | 0 |
  | Yüzdelik (iki ayrı oyuncu karışımı) | 0 | 6–9 | 0 | 0 |

  Ortadaki 3 taşma küçük (en uç %54,1); çoğu ölçüm gürültüsü olabilir.
- **Oyuncu ne görür:** Şimdilik hiçbir şey. Düelloda Klasik yok [S-F].
- **Riski:** Bot ayarı değişince değerler oynuyor; ortada en geniş aralık İspanyolca ve Portekizcede 0,68–0,76 [S-C]. Çok iyi oyuncularda tam tutmuyor.
- **Nasıl sınanır:** 3. öneri.
- **İş:** Yok; değerler hazır. "Geçici" diye saklanmalı.

### 2) Puan dönüşsün, yüzdelik olmasın; kimsenin puanı düşmesin

- **Ne:** Çarpanlar en küçüğü 1 olacak biçimde büyütülür. Kazanan değişmez, yalnız görünüş değişir. Kazanan, ekrandaki yuvarlanmış puanla belirlenir.
- **Neden:** Yüzdelik dengeyi iyileştirmiyor, her dilde çok oyuncu istiyor. Bir dilin oyuncuları genelde güçlüyse onları haksız yere düşük gösterir [D1].
- **Oyuncu ne görür:** Yalnız farklı dildeki düelloda ve oyun bitince, eşitlenmiş puan büyük, oyundaki puan altında. Puanlar ve çarpanlar **örnek**:

  ```
  🎉 Kazandın
  1  Sen    TR      Puan 1170
     oyunda 900 × 1,30
  2  Rakip  ES      Puan 1100
     oyunda 1100 × 1,00
  ⓘ Her dilde kelime bulmak aynı kolaylıkta
    değil; puanlar buna göre eşitlendi.
  ```
- **Riski:** "Ben daha çok yaptım ama kaybettim" duygusu. Oynamadan önce de yazılmalı; "bonus" denmemeli [O1].
- **Nasıl sınanır:** Birkaç kişiye ekranı gösterip "kim kazandı, neden?" diye sormak.
- **İş:** Az–orta. Hesabın yeri sunucuda hazır. Ama yalnız orası değişirse sıralama ham puanı göstermeye devam eder ve kazanan ikinci sırada görünebilir [O1]; ekranlar birlikte değişmeli.

### 3) Zengin Türkçe tahtalarla 10 Klasik oyun

- **Ne:** 5'i 440'tan zengin, 5'i 100–200 kelimelik tahta; karışık sırada, hangisi olduğu söylenmeden.
- **Neden:** En zengin kaydın 440 kelime. İspanyolca ve Portekizce tahtaların yarısından çoğu bunun üstünde [R]. Botun oradaki davranışı görülmedi, yalnız varsayıldı.
- **Oyuncu ne görür:** Hiçbir şey.
- **Riski:** Portekizcenin ortancası 1104 kelime [olcum-v2/tablolar.md]; Türkçe test oraya uzanmaz.
- **Nasıl sınanır:** Bot önce tahmin eder; hem puan hem kelime başına süre tutmalı.
- **İş:** Senden 10 oyun, test ekranına tahta seçme eki.

### 4) Seviyeye göre katsayı olmasın

- **Neden:** Oyunda seviye bilgisi yok. Olsa, bilerek kötü oynayıp iyi katsayı almaya açık olurdu.
- **Yedek yol:** Çok iyilerde tek katsayı tutmazsa, seviye sormadan yalnız puana bakan bir çevirme tablosu var; o da çok iyideki 9 çifti 0'a indiriyor [S-B].
- **Oyuncu ne görür:** Hiçbir şey. Yedek yola geçilirse çarpan her oyunda değişir; anlatması zor.
- **Riski:** Çok iyilerde sapma sürer (en uç %58) [S-B].
- **Nasıl sınanır:** Çok iyi oyuncuların gerçek oyunlarıyla.
- **İş:** Yok.

### 5) Klasik açılışları diller arasında eşleştirilmesin

- **Neden:** Klasik'te zaten en az 60 kelime koşulu var. Puanı tahtaya göre ayarlamak ortada en iyi sonucu veriyor (0/36), ama çok iyide 11 çift dışarıda kalıyor [S-B].
- **Oyuncu ne görür:** Değişiklik yok.
- **Riski:** Tahta şansı sürer; puan farkının yaklaşık üçte biri tahtadan geliyor [S-B, bot].
- **Nasıl sınanır:** Gerekmez. **İş:** Yok.

### 6) Katsayı seyrek değişsin

- **Ne:** Birkaç ayda bir, küçük adımla ve duyurarak. Süren ve biten düellolar etkilenmez.
- **Neden:** Lehçe iki ölçüm arasında 1,21'den 0,86'ya indi [R].
- **Oyuncu ne görür:** Kısa bir duyuru.
- **Riski:** Gerçek düelloyla ayar için puanlara güvenmek gerekir. Bugün düelloda puanı telefon gönderiyor; sunucu kelimeleri denetlemiyor [E1].
- **Nasıl sınanır:** Benzer seviyede dil başına yaklaşık 720, karışık seviyede 1.600 düello [D2, E2 denetledi; oynama payı kabulüne dayanıyor].
- **İş:** Orta.

---

## 2. Çetrefilli'ye taşıma

### Klasik'teki denge olduğu gibi taşınır mı?

Bilinmiyor. Türkçeye göre orta seviye katsayıları [S-G]:

| Botun varsayımı | EN | ES | DE | FR | IT | PT | NL | PL |
|---|---|---|---|---|---|---|---|---|
| Zengin tahta hızlandırır | 0,67 | 0,57 | 0,80 | 0,66 | 0,62 | 0,54 | 0,73 | 0,72 |
| Yarı yarıya | 0,75 | 0,65 | 0,79 | 0,71 | 0,68 | 0,65 | 0,79 | 0,78 |
| Hızlandırmaz | 0,88 | 0,75 | 0,81 | 0,79 | 0,77 | 0,77 | 0,89 | 0,87 |
| *Klasik (karşılaştırma)* | 0,84 | 0,72 | 0,80 | 0,77 | 0,78 | 0,70 | 0,87 | 0,88 |

Üç bot da 7 oyununda 945–963 puan yapıyor; gerçek 950. Yani toplam puana bakarak hangisinin doğru olduğu anlaşılmıyor. Kelime başına süre ayırıyor ve en alttaki satıra daha yakın, ama bu tek kişinin 7 oyunu.

### Neyi ayrıca ölçmek gerekir?

| Konu | Cevap |
|---|---|
| Harf sıklıkları, canlar, sesli/sessiz kuralı, yeni harfler | Ayrı ölçüm gerekmez. Bot oyunun kendi kodunu kullanıyor; kayıtlarındaki 188 hamlenin 188'inde tahta aynı çıktı [S-E] |
| Zengin tahtada hız | **En önemlisi.** Yukarıdaki tablo |
| Joker | **İkincisi.** 5+ harfli kelimelerinin 91'inden 67'si jokerli [S-A]. Joker iki kat kolay ya da zor sayılınca İspanyolca 0,54–0,66 oynuyor [S-E] |
| Zorluk | Şimdilik ayrı katsayı gerekmez. 0'dan 100'e en büyük kayma Portekizcede: 0,59 → 0,54 [S-E]. Zorluğun düello başına bir kez çekilmesi iki oyuncuya da aynı uygulanıyor; sorun görünmüyor |
| Fakir açılış | Bölüm sonundaki kural önerisi |
| Kişisel turnuva | Herkes kendi dilinde oynuyor, puanlar ham toplanıyor. Açılışta en az 4 harfin canı 1 olduğu için kısaca ayrıca ölçülmeli [D2] |

### Bot nasıl oynamalı?

- Kelimeyi puanına göre değil, görme kolaylığına göre seçmeli. Kelimeden sonra tahta oyunun koduyla değişmeli.
- 2 harflileri sona saklamamalı: Klasik'te oyun başına 7,9 tane yazıp çoğunu sona bırakmışsın, Çetrefilli'de 3,1 tane ve araya dağılmış [S-A].
- Oyun ilerledikçe yavaşlamamalı: 30 saniyelik dilimlerde puanın Klasik'te 253'ten 165'e düşüyor, Çetrefilli'de düşmüyor (224, 258, 240, 229) [S-A].
- Harfleri bilerek tüketen taktikçi bot henüz yok, ayrıca denenmeli. Yalnız 5+ harfli yazma taktiği hiçbir dilde belirgin kazandırmadı (en iyisi Portekizce, +%2) [S-E].

### 7 oyunundan ne çıkıyor?

- **Klasik botu burada tutmuyor:** 578 bekledi, gerçek 950 [S-E].
- **Çetrefilli'de daha yüksek yaptığın kesin değil:** fark 138, bu farkın hatası yaklaşık ±100 [S-A].
- **Zorluğun etkisi kesin değil:** 847'ye karşı 1028. Yedi oyun rastgele bölünse 35 bölünmenin 6'sında en az bu kadar fark çıkıyor [S-A].
- **Zincir azalıyor:** kelimelerin %24'ü yerine %10'u zincirle geliyor [S-A]. Harfler değiştiği için olabilir (tahmin).

### Kaç oyun gerekir?

| Kim | Mod | Oyun | Ne için |
|---|---|---|---|
| **İspanyolca ya da Portekizce iki kişi** | Çetrefilli | 20 | En belirsiz soru: zengin tahtada hız |
| Sen | Klasik | 10 | 440 kelimenin üstü (öneri 3) |
| Sen | Çetrefilli | 10 | Botu, ayarında kullanılmamış oyunla sınamak |
| Orta seviye bir Türkçe oyuncu | Çetrefilli | 10 | Orta seviye bugün bütünüyle tahmin |
| İngilizce iki kişi | Çetrefilli | 20 | 0,67–0,88 ile ikinci büyük belirsizlik |

Toplam 70. Bu oyunlar katsayıyı doğrudan vermez; botun hangi varsayımının insana benzediğini gösterir. Katsayıyı doğrudan insan ortalamasından bulmak dil başına yaklaşık 385 oyuncu isterdi [D1, hesap].

### İzlenecek yol

1. Açılış kuralına karar ver (aşağıda). Türkçe ve Almanca ortalamasını değiştirdiği için ölçümden önce gelmeli.
2. İspanyolca/Portekizce oyunları ve senin 20 oyununu topla.
3. Botu hem puana hem kelime başına süreye ayarla, yeni oyunlarla sına.
4. Dokuz dilde ölç, tek katsayı çıkar.
5. Önce gizli çalıştır: kazananı değiştirmeden "katsayı olsaydı ne olurdu" diye kaydet.
6. Düello ve kişisel turnuvada aynı gün aç.

### Kural değişikliği önerisi (karar senin)

**Çetrefilli açılışında da en az 60 olası kelime olsun; azsa yeniden çekilsin.** Üç ajan da destekliyor.

- **Gerekçe:** 60'ın altında açılış Türkçede %21,1, Almancada %14,2, Portekizcede %0,2 [S-D]. Katsayı ortalamayı düzeltir, tek oyundaki bu şanssızlığı düzeltemez.
- **Etkisi:** İyi botta Türkçe 932 → 964, Almanca 1155 → 1197, öteki dillerde +1 ile +8 [S-G].
- **Dikkat:** Yeniden çekim tohumdan hesaplanmalı ki aynı dildeki iki oyuncu aynı tahtayı görsün.
- **İş:** Orta.

---

## 3. Ajanların anlaşamadığı noktalar

**Çetrefilli için geçici katsayı açılsın mı?**
- *Dengeci:* Tercihi beklemek. Farklı dillere daha önce açılacaksa açılsın, çünkü ham puan her dilde daha haksız. Değerleri: EN 0,815 · ES 0,70 · DE 0,80 · FR 0,75 · IT 0,725 · PT 0,71 · NL 0,84 · PL 0,825 [D2].
- *Oyuncu:* Açılmasın. "Deneme" yazan bir sayı yüzünden kaybetmek, çarpansız kaybetmekten daha kötü gelir [O2].
- *Eleştirmen:* Verilecekse Dengeci'nin değerleri. Ama ilk varsayım doğru çıkarsa hata büyür: bu değerlerde %27, ham puanda %62 [E2, logaritmik fark].

**Senin 10 Klasik oyunun ilk karar için yeter mi?**
- *Dengeci:* Yeter; yabancı oyuncular sonra gelir [D2].
- *Eleştirmen:* Yalnız Klasik için yeter. İki mod ters cevap verdiğine göre Çetrefilli'yi ancak İspanyolca ya da Portekizce oyuncu gösterir [E2]. Dengeci bu son ölçümü görmeden yazmıştı; yukarıdaki sıra Eleştirmen'inkidir.

**Bilgisayar rakibin puanı** (bugün her dilde 1000)
- *Dengeci:* Türkçede 1000 kalsın, öteki dillerde yükselsin: geçici değerlerle DE 1250, ES 1429 [D2].
- *Oyuncu:* Hiçbir dilde 1000'i geçmesin; dün yenilen rakip bir günde zorlaşmasın. Karşılığı, Türkçede bilgisayarın kolaylaşması [O2].

---

## 4. Ölçümdeki en zayıf 3 nokta

1. **Zengin tahtadaki hız.** Portekizceyi 0,54 ile 0,77 arasında oynatıyor.
   *Güçlendirme:* İspanyolca/Portekizce 20 Çetrefilli oyun; botu yalnız toplam puana değil, kelime başına süreye de ayarlamak.
2. **Tek kişi, tek dil.** Bütün kayıtlar senden ve Türkçe. Kötü, orta ve çok iyi seviyeler tahmin; oyuncuların çoğu ise orta olacak.
   *Güçlendirme:* Orta seviye bir Türkçe oyuncudan 10 oyun, sonra İngilizce.
3. **Tutan bir bağımsız sınama yok.** Klasik'te 727 beklendi, 951 geldi [R]. Çetrefilli botu ise aynı 7 oyuna hem ayarlandı hem onlarla denetlendi.
   *Güçlendirme:* Bundan sonra bot her oyundan önce tahmin etsin; ayara girmemiş 10 oyunda hem puan hem süre tutsun.

Ayrı bir iş olarak: düello puanını sunucunun denetlemesi. Dengeyi bozmuyor, ama gerçek düelloyla ayarı güvenilmez yapar.

Eleştirmen'in kodda bulduğu öteki açıklar: iki dil bilen, düello başlamadan katsayısı kendine uygun dili seçebilir; oyun başına bir kez süre durdurulup dışarıda düşünülebilir. Rakibin puanını önceden görmek ise kapalı [E1].

---

## 5. Senin cevaplaman gereken sorular

1. **Çetrefilli açılışına "en az 60 kelime" koşulu konsun mu?** Ölçümden önce kesinleşmeli.
2. **Katsayı hazır olana kadar farklı dildeki düellolar nasıl olsun?**
   - a) Ham puanla sürsün, "puanlar şimdilik eşitlenmiyor" yazsın. *(Önerim bu.)*
   - b) Dengeci'nin geçici katsayılarıyla açılsın.
   - c) Rastgele eşleşme yalnız aynı dilde yapılsın.
3. **İspanyolca ya da Portekizce bilen iki kişi bulabilir misin?** Çetrefilli katsayısını en çok bu kayıtlar netleştirir.

---

## Notlar

- **Yeni sınanan:** 27 kaydın puanları yeniden toplandı, hepsi tuttu.
- **Sınanmayan:** Çetrefilli botu taslaktır; hiçbir katsayısı oyuna konacak durumda değil. Kod okunarak söylenenler (sıralama, puan denetimi, eşleşme) çalıştırılarak denenmedi. Oyuncu ajanının "hisleri" tahmindir.
- **Benim verdiğim kararlar:** Ajanlar başlamadan önce ortak sayıları çıkardım (`sayilar.md`). Taslak Çetrefilli botunu istemeden önce yazdım, çünkü sorular onsuz cevaplanamıyordu. Rastgele eşleşmeyi aynı dille sınırlama seçeneğini (soru 2c) ben ekledim; ajanlar tartışmadı.
- `denemeler/elestirmen-*.mjs` Eleştirmen'in kendi hesaplarıdır; içlerindeki klasör yolları bu ölçümün yapıldığı bilgisayara aittir.
