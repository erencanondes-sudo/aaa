/* ==========================================================================
   GİZLİ TABLO (dosya, kayıt ve işlev adlarında eski adıyla "sakin"): süre, puan ve rakip yok.
   Oyuncu kelime buldukça boş tuvalde gizli bir tablo parça parça açılır.
   Giriş ana sayfadaki Gizli Tablo kartı; bu dosya karta ilk dokunuşta yüklenir (app.js sakinKartAc).
   Açılma türü: net, puslu (açılan yer puslu resimden, images/sakin/<ad>-pus.webp) ya da karma (önce net yayılır,
   0,6 sn sonra 1,6 sn'de puslanır). Puslu resim seçili görünüm ve orandan (images/sakin/<ad>-sade2.webp gibi). Her kelime, harf sayısına göre tablonun ALAN_ORANI × kat yüzdesini açar; tablo, seçilen
   aralıkta (varsayılan %70–75) tabloya özel rastgele bir yüzdeye ulaşınca o kelimeyle tamamlanır.
   Bu modda jokerin canı yok: hiç bitmez; jokerli kelime 2 harften itibaren geçerli. Joker penceresinde "Harfleri değiştir".

   Oyun ekranı, harfler ve kurallar oyunun kendisinden: harfler düellonun motoruyla (tur.js motorKur, shared/oyun.js),
   tohum telefonda, zorluk 0–30. Oyun dili değişince yarım tablo yeni dilde yeni harflerle sürer (açılan yerler kalır). Taşlar, kutu, düğmeler, joker klavyesi ve mesajlar oyundaki gibi; taşların inmesi, renk damlaları, bitiş gösterisi ve sesler bu modun kendisinin (aşağıda "Gösteri ve sesler").
   Bu dosya oyunun işlevlerini dışarıdan sarar; bu modda süre, puan gösterimi ve oyun sonu kaydı çalışmaz.
   Sunucuya hiçbir şey gitmez; istatistiğe ve oyun listesine yazılmaz.
   Yarım kalan tablo telefonda saklanır (localStorage: konfetiSakinMod): dil, tohum, zorluk, kelimelerin taş yerleri,
   açılan yerler, tablo. Dönüşte motor kelimeleri aynı sırayla yeniden oynar, tahta aynen kurulur.
   Ana sayfa kartı için moddan çıkarken ve uygulama arka plana geçerken iki küçük kayıt birlikte yazılır:
   konfetiSakinKart (yüzde, bitti) ve konfetiSakinResim (tablonun o anki görünen hâli, 360×288 WebP, keten zeminle).
   Son biten tablonun küçük resmi ayrıca saklanır (konfetiSakinBiten): yarım tablo bırakılıp yenisi boşken kart onu gösterir.
   Yeni gelen harf düellonun harf sırasından (HarfSirasi) seçilir; tıkanma kuralı eklenecekse yeri sakinMotorHazir().
   ========================================================================== */
(function(){

const ANAHTAR="konfetiSakinMod";
// Kelimenin açtığı alan, 1 katta tablonun yüzdesi olarak (harf sayısına göre; oyunun puan tablosundan bağımsız)
const ALAN_ORANI={2:.75,3:1.25,4:2,5:3.25,6:4.25,7:5,8:6};
const SURUM=2;           // kayıt sürümü: 2'den eski yarım tablolar sınırlı joker kuralıyla oynanmıştır, harfleri yenilenir
// Ayarlar (deneme menüsünden değiştirilebilir): açılma türü, bitiş aralığının başı (+0–5), açılan alanın katı,
// pus görünümü (pus: kare kare, sade: çizgisiz) ve pus oranı (1 en az, 5 en çok puslu): images/sakin/<ad>-<görünüm><oran>.webp
const ayar={tur:"karma",bit:70,kat:2,gorunum:"sade",oran:2};
try{ Object.assign(ayar,JSON.parse(localStorage.getItem("konfetiSakinAyar")||"{}")); }catch(e){}
/* Tablolar (sırası kayıtlardaki tablo numarasıdır; yeni tablo listenin sonuna eklenir). Her biri: ad (images/sakin/<ad>.webp,
   <ad>-pus1..5, <ad>-sade1..5), canli (bitince resimdeki hafif hareket; alan: [x1,y1,x2,y2] resme oranla), varsa baslik ve hikaye
   (yalnız Türkçe; bitiş ekranında resmin altında). TABLO_SETI: tablo listesi baştan değişince artar, eski kayıtlar geçersiz sayılır. */
const TABLO_SETI=2;
/* Mercan çıkıp 26 tablo eklenmeden önceki listenin sırası: eski kayıtlardaki tablo numaraları (d.liste yoksa) adlarıyla
   yeni listeye taşınır (yukle) */
const ESKI_LISTE=["koy","mercan","balkon","sonbahar","kar","lavanta","gol","tramvay","pazar","meksika","japonya","hollanda","isvicre","kore","italya","penguen","vietnam","kanada","misir","izlanda","kizak","dut","hali","yastik","bencildev","mutluprens","heidi","martineden","sonada","tomsawyer","sonyaprak"];
const RESIM_SURUMU="?s="+TABLO_SETI;   // aynı adlı eski resim telefonun ara belleğinden gelmesin
const TABLOLAR=[
{ad:"koy",canli:{t:"pirilti",renk:"255,226,150",alan:[[0.77,0.42,0.99,0.5],[0.93,0.55,0.99,0.74]]}},
{ad:"balkon",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"sonbahar",canli:{t:"yaprak",renkler:["#e8501c","#f28a1c","#d9301a","#f7b52b"],n:4,b:0.034,akca:1}},
{ad:"kar",canli:{t:"kar"}},
{ad:"lavanta",canli:{t:"kelebek"}},
{ad:"gol",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.5,0.36,0.76,0.46],[0.5,0.46,0.72,0.62]]}},
{ad:"tramvay",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"pazar",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"meksika",canli:{t:"yok"},
baslik:"Avluda Sabah",
hikaye:"Yer: Oaxaca, Meksika\nEski Meksika evlerinde hayat avluda geçer. Kalın duvarlar ve gölgeli veranda, günün en sıcak saatinde bile serin bir köşe bırakır."},
{ad:"japonya",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.34,0.52,0.54,0.59],[0.34,0.52,0.54,0.59]]},
baslik:"Bahçeye Açılan Oda",
hikaye:"Yer: Japonya\nGeleneksel Japon evlerinde kâğıt kapılar kenara kayar, oda bahçeyle birleşir. Ayakkabılar taş basamakta kalır, içeride hasırların üstüne minderle oturulur."},
{ad:"hollanda",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.08,0.82,0.4,0.95],[0.46,0.72,0.7,0.8]]},
baslik:"Yolu Olmayan Köy",
hikaye:"Yer: Giethoorn, Hollanda\nBu köyün eski kısmında araba yolu yoktur. Evler küçük adaların üstündedir. Köylüler yakacak turba çıkarmak ve taşımak için kanallar kazmış, sonra her işlerini tekneyle görmüş."},
{ad:"isvicre",canli:{t:"kelebek"}},
{ad:"kore",canli:{t:"yok"}},
{ad:"italya",canli:{t:"yok"},
baslik:"Güneşlenen Kemanlar",
hikaye:"Yer: Cremona, İtalya\nCremona yüzyıllardır keman ustalarının şehridir. Ünlü usta Stradivari'nin de kemanlarını evinin çatısındaki terasta, güneşte kuruttuğu anlatılır."},
{ad:"penguen",canli:{t:"yok"}},
{ad:"vietnam",canli:{t:"yok"},
baslik:"Güneşte Pirinç Yufkası",
hikaye:"Yer: Vietnam\nVietnam böreklerinin incecik yufkası pirinçten yapılır. Yufkalar bambu tepsilere tek tek serilir ve güneşte kurutulur."},
{ad:"kanada",canli:{t:"yok"},
baslik:"Ağaçtan Gelen Şurup",
hikaye:"Yer: Quebec, Kanada\nKış biterken gece ayaz, gündüz güneş olunca akçaağaçların özsuyu akmaya başlar. Kovalarda damla damla biriken özsu kulübede kaynatılır. Bir litre şurup için yaklaşık kırk litre özsu gerekir."},
{ad:"misir",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.05,0.51,0.3,0.58],[0.36,0.78,0.6,0.9]]},
baslik:"Rüzgârla Git, Akıntıyla Dön",
hikaye:"Yer: Asvan, Mısır\nNil kuzeye akar, rüzgâr ise çoğunlukla güneye eser. Bu yüzden yelkenliler binlerce yıldır güneye rüzgârla, kuzeye akıntıyla gider."},
{ad:"izlanda",canli:{t:"yok"}},
{ad:"kizak",canli:{t:"yok"}},
{ad:"dut",canli:{t:"yok"}},
{ad:"hali",canli:{t:"yok"}},
{ad:"yastik",canli:{t:"yok"}},
{ad:"bencildev",canli:{t:"yok"},
baslik:"Bencil Dev",
hikaye:"Oscar Wilde'ın Bencil Dev öyküsünden. Bir devin bahçesine yıllardır bahar gelmez. Çünkü orada oynayan çocukları kovmuş, etrafına da yüksek bir duvar örmüştür. Bir sabah çocuklar duvardaki delikten gizlice girer, ağaçlar çiçek açar. Yalnız bir taraf hâlâ kıştır."},
{ad:"mutluprens",canli:{t:"yok"},
baslik:"Mutlu Prens",
hikaye:"Altın kaplı heykelin üstü yavaş yavaş soyuluyor. Çünkü prens, yüksek sütunundan şehirdeki bütün yoksulları görüyor ama yerinden kıpırdayamıyor. Altınlarını tek tek küçük kırlangıca verip onlara yolluyor."},
{ad:"heidi",canli:{t:"yok"},
baslik:"Heidi",
hikaye:"Dağlardan büyük şehre getirilen Heidi, sofradaki yumuşak ekmekleri gizlice dolabında biriktiriyor. Çünkü dağda, sert ekmeği çiğneyemeyen kör bir büyükanne var. Heidi bir gün geri dönüp ekmekleri ona götürecek."},
{ad:"martineden",canli:{t:"yok"},
baslik:"Martin Eden",
hikaye:"Jack London'ın Martin Eden romanından. Burası Martin'in küçücük pansiyon odası. Yatağın üstünde tavana asılı bir bisiklet, aynanın kenarlarında kelime listeleri var. Çünkü okula pek gidememiş bu genç denizci, yazar olmaya karar vermiştir. Tıraş olurken, yemek yaparken bile yeni kelimeler ezberler. Yazdıkları ise bir bir geri gelmektedir."},
{ad:"sonada",canli:{t:"yok"},
baslik:"Son Ada",
hikaye:"Bu resim, Zülfü Livaneli'nin Son Ada romanından esinlendi. Emekli bir general, adada martılara savaş açmış, yumurtalarını kırdırıyordu. Bakkalın sessiz oğlu ise yumurtaları gizlice kümese taşıdı, tavukların altına koydu. Yavrular büyüdü. Bir gün gökyüzüne karıştıklarında, dünyanın en mutlu çocuğu oydu."},
{ad:"tomsawyer",canli:{t:"yok"},
baslik:"Tom Sawyer",
hikaye:"Çiti boyama cezası aslında Tom'un. Ama o gölgede elma yiyor, arkadaşları ise boyamak için sıraya girmiş. Üstelik sıra gelsin diye ona elmalarını, uçurtmalarını, bilyelerini veriyorlar. Çünkü Tom bu işi öyle keyifle yapıyormuş gibi göstermiştir ki herkes onu bir ceza değil, kaçırılmayacak bir eğlence sanır."},
{ad:"sonyaprak",canli:{t:"yok"},
baslik:"Son Yaprak",
hikaye:"Yaşlı bir ressam, soğuk bir gecede duvara tek bir yaprak çiziyor. Çünkü karşı evde yatan hasta genç kız, sarmaşığın son yaprağı düşünce kendisinin de öleceğine inanmıştır. Sabah perde açılır. Bütün gece rüzgâr esmiştir, ama yaprak hâlâ yerindedir."},
{ad:"pinokyo",canli:{t:"yok"},
baslik:"Pinokyo",
hikaye:"Carlo Collodi'nin Pinokyo romanından. Dışarıda kar yağıyor, Geppetto eve gömlekle dönüyor. Elinde yeni bir kitap var. Pinokyo ceketini sorunca \"Sattım, çok sıcak tutuyordu\" diyor. Oysa üşüyor. Çünkü o ceketi, okula gidecek olan Pinokyo'ya okuma kitabı almak için sattı."},
{ad:"delidumrul",canli:{t:"yok"},
baslik:"Deli Dumrul",
hikaye:"Dede Korkut hikâyelerinden. Deli Dumrul kuru bir çayın üstüne köprü yaptırmış. Geçenden otuz üç akçe alıyor, geçmeyenden döve döve kırk akçe. Çünkü derdi para değil. Kendisinden daha güçlü biri varsa çıkıp karşısına gelsin istiyor."},
{ad:"kaplumbaga",canli:{t:"yok"},
baslik:"Kaplumbağa ve İki Kaz",
hikaye:"Kelile ve Dimne'den. İki kaz bir değneğin uçlarını tutmuş, kaplumbağa da ortasından ağzıyla asılmış. Çünkü yaşadıkları göl kuruyor, göç etmek zorundalar ve kaplumbağa uçamıyor. Yalnız bir sorun var: bu üç yakın arkadaş göç boyunca konuşmamalı."},
{ad:"ayakkabici",canli:{t:"yok"},
baslik:"Ayakkabıcı ve Cinler",
hikaye:"Grimm Masalları'ndan. Karı koca perdenin arkasına saklanmış, tezgâhta dans eden iki minik adamı izliyor. Çünkü her sabah hazır buldukları ayakkabıları kimin diktiğini merak etmişlerdi. Meğer onlarmış, üstelik soğukta giysisiz çalışıyorlarmış. Karı koca da bu gece tezgâha deri değil, minik giysiler ve ayakkabılar bıraktı."},
{ad:"frankenstein",canli:{t:"yok"},
baslik:"Frankenstein",
hikaye:"Mary Shelley'nin Frankenstein romanından. Dev yaratık, geceleri ormandan topladığı odunları bir kulübenin kapısına bırakıyor. Çünkü saklandığı yerden, evin gencinin bütün gün odun taşıdığını görmüş. Sabah kapıyı açan aile çok şaşırıyor. Bunu yapanın iyi bir ruh olduğunu düşünüyorlar."},
{ad:"gulliver",canli:{t:"yok"},
baslik:"Gulliver",
hikaye:"Jonathan Swift'in Gulliver'in Gezileri'nden. Gulliver diz çökmüş, minik terziler merdivenle boynuna çıkıp ceketinin boyunu ölçüyor. Çünkü Lilliput'ta insanlar bir karıştan kısa. Kralın emriyle tam üç yüz terzi çalışıyor. Kumaşları da minicik olduğu için ceket, küçük parçalardan dikilmiş bir yorgana benziyor."},
{ad:"midas",canli:{t:"yok"},
baslik:"Midas'ın Berberi",
hikaye:"Kral Midas'ın sarığının altında eşek kulakları var. Bunu bir tek berberi biliyor. Söylemeye korkuyor, içinde de tutamıyor. O da toprağa bir çukur kazıp fısıldıyor."},
{ad:"satranc",canli:{t:"yok"},
baslik:"Satranç",
hikaye:"Stefan Zweig'ın Satranç kitabından. Dr. B.'ye kimse vurmuyor. Yalnızca boş bir odada, aylarca tek başına bırakıyorlar. Çünkü bildiği sırrı söylesin istiyorlar. Bir gün gizlice bir kitap aldı, içinden satranç oyunları çıktı. Kareli örtüyü tahta yaptı, ekmeği taş. Aklını böyle korudu."},
{ad:"cakilpenguen",canli:{t:"yok"},
baslik:"Penguen",
hikaye:"Erkek penguen, beğendiği dişiye bir çakıl taşı getirir. Çünkü yuva taştan yapılır, iyi taş da zor bulunur. O, en güzelini ararken komşusu yuvasından taş çalıyor."},
{ad:"samur",canli:{t:"yok"},
baslik:"Deniz Samuru",
hikaye:"Anne samur dalmadan önce yavrusunu yosuna sarar. Çünkü yavru henüz dalamaz, suyun üstünde mantar gibi yüzer. Yosun dipteki kayalara tutunur, akıntı onu götüremez."},
{ad:"caretta",canli:{t:"yok"},
baslik:"Caretta",
hikaye:"Yavru caretta kumdan çıkar çıkmaz denize koşar. Çünkü gecenin en aydınlık yeri orasıdır, ay suda parlar. Dişiler yıllar sonra yumurtlamak için doğdukları kıyılara geri döner."},
{ad:"bitkikonser",canli:{t:"yok"},
baslik:"Bitkilere Konser",
hikaye:"Barselona, 2020. Opera salonu salgın yüzünden aylarca kapalı kaldı. Açıldığı gün 2.292 koltuğun hepsi doluydu: her birinde bir bitki vardı. Dört müzisyen onlara çaldı, sonra eğilip selam verdi. Konserden sonra her bitki bir sağlık çalışanına armağan edildi."},
{ad:"dikiskutuphane",canli:{t:"yok"},
baslik:"Dikiş Makineli Kütüphane",
hikaye:"Kütüphaneye dikiş makinesi kondu. Çünkü kadınlar kitap için gelmiyordu. Dikiş sırası beklerken okumaya başladılar."},
{ad:"madalya",canli:{t:"yok"},
baslik:"İkiye Kesilen Madalyalar",
hikaye:"1936 Olimpiyatları, sırıkla atlama. İki Japon arkadaş, Nishida ve Oe, ikinciliği paylaştı. Aralarında bir yarış daha istemediler. Yine de birine gümüş, birine bronz madalya verildi. Ülkelerine dönünce bir kuyumcuya gittiler, madalyaları ortadan kestirip yarımlarını birleştirdiler. Artık ikisinde de aynı madalya vardı: yarısı gümüş, yarısı bronz."},
{ad:"peynir",canli:{t:"yok"},
baslik:"Peyniri Gömen Adam",
hikaye:"Londra, 1666. Şehir üç gündür yanıyor, alevler Samuel Pepys'in evine yaklaşıyor. Pepys bahçeye bir çukur kazıyor. İçine şarabını koyuyor, bir de parmesan peynirini. Çünkü o yıllarda parmesan çok değerliydi. Akşam bunu günlüğüne de yazdı. Evi yangından kurtuldu."},
{ad:"ruzgartelefonu",canli:{t:"yok"},
baslik:"Rüzgâr Telefonu",
hikaye:"Bu telefon hiçbir yere bağlı değil. Yine de insanlar uzaklardan gelip arıyor. Çünkü aradıkları kişi artık yok."},
{ad:"weinsberg",canli:{t:"yok"},
baslik:"Weinsberg Kadınları",
hikaye:"Anlatılır ki 1140'ta Weinsberg Kalesi düşünce kral kadınlara izin verdi: \"Sırtınızda ne taşıyabilirseniz alıp gidin.\" Kapı açıldı. Kadınlar eşyalarını bırakmış, kocalarını sırtlamıştı. Kral gülümsedi ve sözünü tuttu."},
{ad:"maraton",canli:{t:"yok"},
baslik:"54 Yıllık Maraton",
hikaye:"Stockholm, 1912. Japon koşucu Kanakuri maratonda bitkin düştü. Yol üstünde bir bahçede insanların meyve suyu içtiğini gördü, yanlarına oturdu. Sonra kimseye haber vermeden ülkesine döndü. İsveç onu yıllarca kayıp diye aradı. Sonunda bulup geri çağırdılar. Çünkü yarışı hâlâ bitmemişti. 1967'de, 75 yaşında, ipi göğüsledi. Derecesi: 54 yıl, 8 ay, 6 gün."},
{ad:"zilcaldi",canli:{t:"yok"},
baslik:"Zil Çaldı",
hikaye:"Zil çaldı. Öğretmenler bağıra çağıra koridora fırladı. Öğrenciler donakaldı. Çünkü ilk kez kendilerini dışarıdan gördüler."},
{ad:"zorluegitim",canli:{t:"yok"},
baslik:"Zorlu Şartlarda Eğitim",
hikaye:"Zorlu şartlarda eğitim."},
{ad:"gemiyakmak",canli:{t:"yok"},
baslik:"Gemileri Yakmak",
hikaye:"Anlatılır ki Tarık bin Ziyad, İspanya kıyısına çıkınca bütün gemilerini yaktırdı. Çünkü kimsenin aklında geri dönmek kalsın istemedi. Sonra askerlerine seslendi: \"Arkanızda düşman gibi deniz, önünüzde deniz gibi düşman!\" Çıktığı dağ bugün onun adını taşıyor: Cebelitarık."},
{ad:"yengec",canli:{t:"yok"},
baslik:"Keşiş Yengeci",
hikaye:"Keşiş yengeçleri boş bir kabuk bulunca boy sırasına girer. Çünkü büyüdükçe kabukları dar gelir. En büyük yeni kabuğa geçer, arkasındaki onun eskisine, sonraki de onunkine. Birkaç saniyede herkes taşınır."},
{ad:"toprak",canli:{t:"yok"},
baslik:"İnsana Ne Kadar Toprak Lazım?",
hikaye:"Güneş batmadan çevresini dolaştığı bütün toprak onun olacak. Her dönemeçte bir çukur kazdı: buraya kadar benim. Sabah yürüyordu, şimdi koşuyor. Çünkü biraz ötesi hep daha güzeldi. Paltosunu attı, çizmelerini attı, küreği atmadı.\nTolstoy, İnsana Ne Kadar Toprak Lazım?"},
{ad:"sarimercedes",canli:{t:"yok"},
baslik:"Sarı Mercedes",
hikaye:"Köyüne bu arabayla dönmek için yıllarca çalıştı. Sonunda yola çıktı. Yolda araba çizildi, ezildi, Bayram yine vazgeçmedi. Çünkü köyde herkes ona bakacaktı. Vardığında köy boşalmıştı, arabayı gösterecek kimse kalmamıştı.\nAdalet Ağaoğlu'nun Fikrimin İnce Gülü romanından esinlenildi."},
{ad:"victorhugo",canli:{t:"yok"},
baslik:"Victor Hugo",
hikaye:"Victor Hugo, Notre-Dame'ın Kamburu'nu yazıyor. Üstünde baştan ayağa inen kalın bir şal var, bütün giysileri dolapta kilitli. Çünkü roman çok gecikmiş, dışarı çıkmayı kendine yasaklamış. Yazmaya bir şişe mürekkeple başlıyor. Mürekkep, romanın son satırında bitiyor."},
{ad:"yesilinkizi",canli:{t:"yok"},
baslik:"Yeşilin Kızı Anne",
hikaye:"L. M. Montgomery'nin Yeşilin Kızı Anne romanından. Utangaç Matthew, Noel sabahı Anne'e kabarık kollu bir elbise uzatıyor. Çünkü bir akşam, onun arkadaşlarından farklı giyindiğini fark etmiş. Elbiseyi almaya gidince söylemeye çekinmiş, eve bir tırmık ve torba torba şekerle dönmüş. Sonunda komşusundan yardım istemiş."}
];
function tabloAdresi(i,ek){ return "images/sakin/"+TABLOLAR[i].ad+(ek||"")+".webp"+RESIM_SURUMU; }
const ras=function(n){ return Math.floor(Math.random()*n); };
const hareketAz=matchMedia("(prefers-reduced-motion: reduce)").matches;

let aktif=false;   // şu anki oyun sakin mod mu
let modAcik=false; // mod açıldı (kurulurken de); ikinci açılış yapılmaz
let d=null;        // tablo durumu: {surum,dil,tohum,zorluk,hamleler,tablo,gorulen,sinir,boya,bitti,kaydedildi}

/* ---------- Tablo ve bitiş ekranı ---------- */

let cerceve=document.createElement("div");
cerceve.id="sakinTablo";
cerceve.innerHTML="<canvas id=\"sakinRenk\" width=\"1050\" height=\"840\"></canvas>";
let oyunEkrani=document.getElementById("wordGameContent");
oyunEkrani.insertBefore(cerceve,oyunEkrani.querySelector(".word-info"));

// Tohumu kopyala: oyun ekranının altında, ekranda görünmez; aşağı kaydırınca çıkar (kontrol için)
let kopyala=document.createElement("button");
kopyala.id="sakinKopyala";
kopyala.textContent="Tohumu kopyala";
kopyala.onclick=function(){
if(!d)return;
let metin="Gizli Tablo | dil "+d.dil+" | zorluk "+d.zorluk+" | tohum "+d.tohum;
let bitti=function(){
kopyala.textContent="Kopyalandı";
setTimeout(function(){ kopyala.textContent="Tohumu kopyala"; },1500);
};
navigator.clipboard.writeText(metin).then(bitti,function(){});
};
oyunEkrani.after(kopyala);

let son=document.createElement("div");
son.id="sakinSon";
son.hidden=true;
son.innerHTML="<div class=\"orta\"><img class=\"arka\" alt=\"\"></div><img class=\"on\" alt=\"Tamamlanan tablo\"><canvas id=\"sakinCanli\"></canvas><span>Konfeti</span>"
+"<div class=\"sakin-alt\"><div class=\"sakin-hikaye\"><b></b><p></p></div></div>"
+"<div class=\"sakin-son-dugmeler\"><button class=\"sakin-kaydet\" onclick=\"sakinKaydet()\">Kaydet</button><button class=\"sakin-kapat\" onclick=\"sakinKapat()\">Kapat</button></div>";

// Tablo bitince oyun ekranında mesajın ve yenile düğmesinin yerinde (aynı yükseklikte) "Yeni tablo" ve "Kaydet"
let bittiSatiri=document.createElement("div");
bittiSatiri.id="sakinBittiSatiri";
bittiSatiri.innerHTML="<button class=\"sakin-yeni\" onclick=\"sakinYeniTablo()\">Yeni tablo</button><button class=\"sakin-kaydet\" onclick=\"sakinKaydet()\">Kaydet</button>"
+"<button class=\"sakin-hikaye-ac\" onclick=\"sakinHikayeAc()\" hidden>Hikâyesi</button>";
oyunEkrani.querySelector(".word-info-bottom").appendChild(bittiSatiri);
document.body.appendChild(son);

let stil=document.createElement("style");
stil.textContent=
"#sakinTablo{display:none;}"
/* Resim (eni --sakin-en, boyu 0.776 katı: 5:4 resmin üstünden ve altından toplam %3 kırpılır) sığmazsa ekran alttaki boşluktan en çok 3.7dvh uzar; o da yetmezse resim boydan kısalır */
+"body.sakin-mod #wordGameContent:not([style*=\"none\"]){--sakin-en:min(calc(var(--oyun-g) * 1.0625),calc(94.4vw / var(--k)));max-height:calc((103.7dvh - var(--ust-alan)) / var(--k) - 35px - env(safe-area-inset-bottom, 0px) / var(--k));box-sizing:border-box;padding-bottom:calc(var(--oyun-g) * 0.04);}"
+"body.sakin-mod #wordGameContent > *{flex:none;}"
+"#sakinJokerAlt{display:none;}"
+"body.sakin-mod #sakinJokerAlt{display:flex;justify-content:center;gap:0.8em;margin-top:1.6em;}"
+"#sakinJokerAlt button{padding:0.55em 1.2em;border-radius:0.7em;color:#fff;font-weight:800;font-size:0.9rem;}"
+"#sakinHarfYenile{background:#ff7a1a;box-shadow:0 0.2em 0 #c95500;}"
+"#sakinJokerKapat{background:#64748b;box-shadow:0 0.2em 0 #475569;}"
+"body.sakin-mod #sakinTablo{display:block;position:relative;flex:0 1 calc(var(--sakin-en) * 0.776);min-height:calc(var(--oyun-g) * 0.12);width:var(--sakin-en);align-self:center;border-radius:calc(var(--sakin-en) * 0.046);overflow:hidden;"
+"background:repeating-linear-gradient(0deg,#b9a98a1c 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#b9a98a1c 0 1px,transparent 1px 3px),#faf6ec;box-shadow:0 calc(var(--oyun-g) * 0.01) calc(var(--oyun-g) * 0.04) #203a6630;}"
+"body.sakin-mod #wordCards .card.joker .tile-life{display:none !important;}"
+"#sakinKopyala{display:none;}"
+"body.sakin-mod #sakinKopyala{display:block;margin:40dvh auto 2em;padding:0.4em 0.9em;border-radius:0.6em;background:#1e293b;color:#fff;font-size:0.75rem;font-weight:700;opacity:.85;}"
+"#sakinTablo canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}"
+"body.sakin-mod #wordInfoPanel,body.sakin-mod .word-info-bottom > div:not(#sakinBittiSatiri),body.sakin-mod #wordGameContent .btn-row,body.sakin-mod #wordsBox,body.sakin-mod #harfLogBtn{display:none !important;}"
+"body.sakin-mod #wordGameContent > .word-info{margin:calc(var(--oyun-g) * 0.015) 0 calc(var(--oyun-g) * 0.02);gap:0;width:100%;}"
+"body.sakin-mod .word-info-bottom{display:flex !important;align-items:center;margin-top:0 !important;width:100%;}"
+"body.sakin-mod #wordMessage{flex:1;align-self:center !important;top:0 !important;margin:0 calc(var(--oyun-g) * 0.17) !important;text-align:center;}"
+"#sakinSon{position:fixed;inset:0;z-index:10050;overflow:hidden;}"
+"#sakinSon .orta{position:absolute;inset:0;overflow:hidden;animation:sakinBelir 1.2s .45s ease backwards;}"
+"#sakinSon[hidden]{display:none;}"
+"#sakinSon .arka{position:absolute;inset:-22%;width:144%;height:144%;object-fit:cover;filter:blur(7vw) brightness(.85);}"
+"#sakinSon .on{position:absolute;object-fit:cover;box-shadow:0 .4em 1.6em #0006;}"
+"#sakinCanli{position:absolute;object-fit:cover;pointer-events:none;animation:sakinBelir 1.5s 1s ease backwards;}"
+"@keyframes sakinBelir{from{opacity:0;}}"
+"#sakinSon span{position:absolute;right:4vw;bottom:calc(env(safe-area-inset-bottom) + 1.5vh);color:#ffffffd9;font-weight:800;font-size:0.9rem;letter-spacing:.06em;animation:sakinBelir 1.1s ease;}"
+"#sakinSon .sakin-son-dugmeler{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 11vh);display:flex;justify-content:center;gap:4vw;animation:sakinCik .5s 2s ease backwards;}"
+"#sakinSon button{padding:.85em 1.6em;border-radius:.8em;font-weight:800;font-size:1.05rem;color:#fff;}"
+"#sakinSon .sakin-kaydet{background:#44bd32;box-shadow:0 .2em 0 #2f8a22;}"
+"#sakinSon .sakin-kapat{background:#ffffff2e;box-shadow:0 .2em 0 #00000040;}"
+"#sakinBittiSatiri{display:none;}"
+"body.sakin-kaydet-yok .sakin-kaydet{display:none !important;}"
+"body.sakin-mod .word-info-bottom{height:calc(var(--oyun-g) * 0.1175);}"
+"body.sakin-mod #wordOperation{box-sizing:border-box;height:calc(var(--oyun-g) * 0.1625);min-height:0;padding-top:0;padding-bottom:0;margin-top:0;margin-bottom:calc(var(--oyun-g) * 0.0375);white-space:nowrap;}"
+"body.sakin-mod #wordCards{margin-top:0;}"
+"#sakinMenuDugme,#sakinYenileDugme{display:none;}"
+"body.sakin-mod .word-info-bottom{position:relative;}"
+"body.sakin-mod #sakinMenuDugme,body.sakin-mod #sakinYenileDugme{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--oyun-g) * 0.011);position:absolute;left:0;top:0;width:calc(var(--oyun-g) * 0.17);height:100%;margin:0;padding:0;border:none;background:none;box-shadow:none;}"
+"#sakinMenuDugme span{display:block;width:calc(var(--oyun-g) * 0.06);height:calc(var(--oyun-g) * 0.009);border-radius:9em;background:#475569;}"
+"body.sakin-mod #sakinYenileDugme{left:auto;right:0;color:#0088ff;}"
+"#sakinYenileDugme svg{display:block;width:calc(var(--oyun-g) * 0.07);height:calc(var(--oyun-g) * 0.07);transition:transform .12s;}"
+"#sakinYenileDugme:active svg{transform:scale(.82);}"
+"body.sakin-tamam #sakinMenuDugme,body.sakin-tamam #sakinYenileDugme,body.sakin-bitti #sakinYenileDugme{display:none !important;}"
+"#sakinMenuPerde{position:fixed;inset:0;z-index:100001;}"
+"#sakinMenuPerde[hidden],#sakinMenu[hidden]{display:none;}"
+"#sakinMenu{position:fixed;z-index:100002;display:flex;flex-direction:column;overflow-y:auto;box-sizing:border-box;padding:0.35em;border-radius:0.8em;background:#fff;box-shadow:0 0.3em 1.2em #0f172a40;font-size:calc(var(--k) * 0.8rem);}"
+"#sakinMenu button{display:flex;justify-content:space-between;align-items:center;gap:1.2em;margin:0;padding:0.7em 0.8em;border:none;border-radius:0.55em;background:none;box-shadow:none;color:#1e293b;font-weight:700;font-size:1em;text-align:left;white-space:nowrap;}"
+"#sakinMenu button[data-m=puslu],#sakinMenu button[data-m=kapat]{border-top:0.08em solid #e2e8f0;border-radius:0;}"
+"#sakinMenu button.secili{color:#0088ff;}"
+"#sakinMenu button.secili::after{content:'✓';}"
/* "Yükleniyor..." yazısı (kaldırmak için bu üç satır silinir) */
+"body.sakin-yukleniyor .word-info-bottom{position:relative;}body.sakin-yukleniyor .word-info-bottom > *,body.sakin-yukleniyor #wordOperation{visibility:hidden !important;}"
+"body.sakin-yukleniyor .word-info-bottom::after{content:'Yükleniyor...';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-weight:700;color:#64748b;}"
+"body.sakin-bitti #wordMessage{display:none !important;}"
+"body.sakin-bitti .word-info-bottom > #sakinBittiSatiri{display:flex;flex:1;width:auto;height:100%;box-sizing:border-box;padding-left:calc(var(--oyun-g) * 0.17);flex-direction:row;align-items:center;justify-content:center;gap:calc(var(--oyun-g) * 0.03);}"
+"#sakinBittiSatiri button{height:calc(var(--oyun-g) * 0.105);padding:0 calc(var(--oyun-g) * 0.04);border-radius:calc(var(--oyun-g) * 0.03);font-weight:800;font-size:calc(var(--oyun-g) * 0.042);color:#fff;white-space:nowrap;}"
+"#sakinBittiSatiri .sakin-yeni{background:#44bd32;box-shadow:0 calc(var(--oyun-g) * 0.008) 0 #2f8a22;}"
+"#sakinBittiSatiri .sakin-kaydet{background:#0088ff;box-shadow:0 calc(var(--oyun-g) * 0.008) 0 #0066c2;}"
+"#sakinBittiSatiri .sakin-hikaye-ac{background:#8e5bd0;box-shadow:0 calc(var(--oyun-g) * 0.008) 0 #6a3fa6;}"
+"#sakinBittiSatiri .sakin-hikaye-ac[hidden]{display:none;}"
+"body.sakin-bitti .word-info-bottom > #sakinBittiSatiri.uclu{gap:calc(var(--oyun-g) * 0.016);}"
+"#sakinBittiSatiri.uclu button{padding:0 calc(var(--oyun-g) * 0.02);font-size:calc(var(--oyun-g) * 0.039);}"
/* Kaydet penceresi: tam ekran bitişin ve reklamın da üstünde; dışına dokunmak yalnız pencereyi kapatır */
+"#sakinKaydetPencere{position:fixed;inset:0;z-index:100003;display:flex;align-items:center;justify-content:center;background:#0f172a8c;}"
+"#sakinKaydetPencere[hidden]{display:none;}"
+"#sakinKaydetPencere.kapandi{background:none;}#sakinKaydetPencere.kapandi .skp-kutu{display:none;}"
+".skp-kutu{width:min(84vw,calc(var(--k) * 20rem));box-sizing:border-box;padding:calc(var(--k) * 1.1rem);border-radius:calc(var(--k) * 0.9rem);background:#fff;color:#1e293b;font-size:calc(var(--k) * 0.85rem);text-align:center;}"
+".skp-kutu p{margin:0 0 0.9em;font-weight:800;}"
+".skp-kutu label{display:flex;align-items:center;justify-content:center;gap:0.5em;margin:0 0 1em;font-weight:700;color:#334155;}"
+".skp-kutu label[hidden]{display:none;}"
+".skp-kutu input{width:1.2em;height:1.2em;margin:0;accent-color:#0088ff;}"
+".skp-dugmeler{display:flex;gap:0.6em;}"
+".skp-dugmeler button{flex:1;padding:0.65em 0;border-radius:0.6em;font-weight:800;font-size:1em;color:#fff;}"
+".skp-evet{background:#0088ff;box-shadow:0 0.15em 0 #0066c2;}"
+".skp-hayir{background:#94a3b8;box-shadow:0 0.15em 0 #64748b;}"
/* Hikâye: resmin altında yarı saydam açık kart; düşme bitince belirir, Kaydet ve Kapat 1 sn sonra kartın altında gelir.
   Sığmazsa yazı küçülür (kucuk), yine sığmazsa kartın içi kayar. tekrar: "Hikâyesi" ile açıldı (beklemeden belirir). */
+"#sakinSon .sakin-alt{position:absolute;display:none;flex-direction:column;align-items:center;gap:calc(var(--k) * 1rem);}"
+"#sakinSon.hikayeli .sakin-alt{display:flex;}"
+"#sakinSon .sakin-hikaye{flex:0 1 auto;min-height:0;overflow-y:auto;width:100%;box-sizing:border-box;padding:calc(var(--k) * 0.9rem) calc(var(--k) * 1.05rem);border-radius:calc(var(--k) * 0.85rem);background:#fffdf6e0;color:#2b2118;box-shadow:0 .3em 1.2em #0004;animation:sakinCik .8s 1.6s ease backwards;}"
+"#sakinSon .sakin-hikaye b{display:block;margin-bottom:.35em;font-size:calc(var(--k) * 1.05rem);font-weight:800;}"
+"#sakinSon .sakin-hikaye p{margin:0;font-size:calc(var(--k) * 0.92rem);line-height:1.45;font-weight:600;white-space:pre-line;}"
+"#sakinSon .sakin-hikaye.kucuk b{font-size:calc(var(--k) * 0.95rem);}"
+"#sakinSon .sakin-hikaye.kucuk p{font-size:calc(var(--k) * 0.8rem);line-height:1.38;}"
+"#sakinSon.hikayeli .sakin-son-dugmeler{position:static;flex:none;animation:sakinCik .5s 2.6s ease backwards;}"
+"#sakinSon.tekrar .sakin-hikaye,#sakinSon.tekrar.hikayeli .sakin-son-dugmeler{animation:sakinCik .4s ease backwards;}"
+"#sakinSon.tekrar .orta{animation:sakinBelir .4s ease backwards;}"
+"@keyframes sakinCik{from{opacity:0;visibility:hidden;}}"
+"body.sakin-mod #wordCards{position:relative;}"
+"body.sakin-mod #wordCards .new-letter-pop{animation:none;}"
+".sakin-olenler{position:absolute;display:block !important;pointer-events:none;z-index:5;}"
+".sakin-olenler .card{position:absolute !important;margin:0;}"
+".sakin-damla,.sakin-halka{position:fixed;z-index:10040;left:0;top:0;border-radius:50%;pointer-events:none;}"
+".sakin-damla{box-shadow:inset -.12em -.12em .25em #0003,0 .1em .3em #0003;}"
+".sakin-halka{border:3px solid #fffc;}"
+".sakin-kf{position:fixed;z-index:10060;left:0;top:0;pointer-events:none;}"
+"body.sakin-tamam #sakinTablo{animation:sakinParla 1.5s ease-out both;}"
+"@keyframes sakinParla{0%{box-shadow:0 0 0 0 #ffc93c,0 0 0 0 #ffc93c}14%{box-shadow:0 0 0 calc(var(--oyun-g) * .007) #ffc93c,0 0 calc(var(--oyun-g) * .12) calc(var(--oyun-g) * .04) #ffc93ccc}100%{box-shadow:0 0 0 calc(var(--oyun-g) * .004) #ffc93c,0 0 calc(var(--oyun-g) * .06) calc(var(--oyun-g) * .01) #ffc93c66}}"
+"body.sakin-tamam #wordCards .card{animation:sakinParlaTas 1.2s var(--gecen,0s) ease-out;}"
+"body.sakin-tamam #wordCards .card.joker{--alt:#c08a00;}"
+"@keyframes sakinParlaTas{18%,35%{filter:brightness(1.4);box-shadow:0 .18em 0 var(--alt,#0565aa),0 0 0 .045em #ffc93c,0 0 .5em .14em #ffc93cdd}}"
+"body.sakin-tamam #wordMessage{color:#b06a00;animation:sakinBuyu .5s ease-out both;}"
+"@keyframes sakinBuyu{0%{transform:scale(.7)}55%{transform:scale(1.55)}100%{transform:scale(1.35)}}"
+"@media (prefers-reduced-motion:reduce){#sakinSon .orta,#sakinSon span,#sakinCanli,#sakinSon .sakin-son-dugmeler,#sakinSon .sakin-hikaye,#sakinSon.hikayeli .sakin-son-dugmeler,#sakinSon.tekrar .sakin-hikaye,#sakinSon.tekrar.hikayeli .sakin-son-dugmeler,#sakinSon.tekrar .orta,body.sakin-tamam #sakinTablo,body.sakin-tamam #wordCards .card,body.sakin-tamam #wordMessage{animation:none;}}";
document.head.appendChild(stil);

/* ---------- Tablonun açılması: pürüzlü kenarlı suluboya yayılması ----------
   acik: açılmış yerler (kayıtlı). gercek: o an görünen açıklık (yayılırken artar). net: o an net görünen yerler (karma/bitiş). */

const MW=280,MH=224,N=MW*MH;
let tuval=document.getElementById("sakinRenk"), cx=tuval.getContext("2d");
let resim=new Image(), pus=new Image(), mt=document.createElement("canvas"), mx, ust=document.createElement("canvas"), ux=ust.getContext("2d");
mt.width=MW;
mt.height=MH;
ust.width=1050;
ust.height=840;
mx=mt.getContext("2d");
let acik=new Uint8Array(N), veri=mx.createImageData(MW,MH), gercek=new Float32Array(N), net=new Float32Array(N), dalga=[], netlik=0;
// Bitiş (ms): kalan yerler puslu dolar, kısa bekler, pus yavaşça kalkar. DAMLA: renk damlalarının tabloya varma süresi
// (5 harften başlayarak dalga olur, harf arttıkça büyür); resim damlalar varınca açılmaya başlar.
const DOLMA=975,BEKLE=225,NETLES=900,DAMLA=function(n){ return n<5?450:50+n*100; };

/* pürüzlü kenar için yumuşak gürültü */
function gurultu(){
const o=new Float32Array(N);
for(const [b,g] of [[38,.55],[15,.3],[6,.15]]){
const w=Math.ceil(MW/b)+2,h=Math.ceil(MH/b)+2,r=Float32Array.from({length:w*h},Math.random),s=function(t){ return t*t*(3-2*t); };
for(let y=0,i=0;y<MH;y++)for(let x=0;x<MW;x++,i++){
const X=x/b|0,Y=y/b|0,u=s(x/b-X),v=s(y/b-Y),k=Y*w+X;
o[i]+=g*((r[k]*(1-u)+r[k+1]*u)*(1-v)+(r[k+w]*(1-u)+r[k+w+1]*u)*v);
}
}
return o;
}

/* Maskedeki yerler resimden tuvale (kapalı yerlerde resim hiç görünmez) */
function katman(c,m,r){
c.globalCompositeOperation="source-over";
if(!r.naturalWidth){ c.clearRect(0,0,1050,840); return; }   // resim henüz yüklenmedi: boş kalır, kara leke görünmez
const a=veri.data;
for(let y=0,i=0;y<MH;y++)for(let x=0;x<MW;x++,i++){
const l=x?i-1:i,rr=x<MW-1?i+1:i,u=y?i-MW:i,b=y<MH-1?i+MW:i;
a[i*4+3]=255*(m[i]*2+m[l]+m[rr]+m[u]+m[b])/6;
}
mx.putImageData(veri,0,0);
c.globalCompositeOperation="source-over";
c.clearRect(0,0,1050,840);
c.imageSmoothingQuality="high";
c.drawImage(mt,0,0,1050,840);
c.globalCompositeOperation="source-in";
c.drawImage(r,0,0,1050,840);
}

/* Alttaki kat: açılan yerler (türe göre puslu ya da net). Üstteki kat: o an net görünen yerler. Biten tablo hep net. */
function ciz(){
if(ayar.tur==="net" || (d && d.bitti && !dalga.length))return katman(cx,gercek,resim);
katman(cx,gercek,pus);
if(net.some(function(v){ return v>0; })){
katman(ux,net,resim);
cx.globalCompositeOperation="source-over";
cx.drawImage(ust,0,0);
}
if(netlik && resim.naturalWidth){
cx.globalCompositeOperation="source-over";
cx.globalAlpha=netlik;
cx.drawImage(resim,0,0,1050,840);
cx.globalAlpha=1;
}
}

function kare(z){
dalga=dalga.filter(function(w){
if(w.t0===undefined)w.t0=z;
const g=Math.max(0,z-w.t0-w.gec),p=Math.min(1,g/w.sure),e=1-(1-p)**(w.son?1.6:2.4),s=w.r*.22+3,R=e*(w.r+s);
if(!w.tam)for(let k=0;k<w.n;k++){ const v=(R-w.uz[k])/s; gercek[w.i[k]]=v<0?0:v>1?1:v; }
if(w.son){
// Bitiş: kalan yerler puslu dolar, BEKLE kadar durur, sonra bütün resmin pusu NETLES sürede kalkar
w.tam=p===1;
if(ayar.tur==="net")return p<1;
if(hareketAz){ if(p<1)return true; netlik=1; return false; }
const q=Math.min(1,Math.max(0,(g-w.sure-BEKLE)/NETLES));
netlik=q*q*(3-2*q);
return q<1;
}
if(ayar.tur!=="karma"){
for(const i of w.i)net[i]=0;
return p<1;
}
// Karma: yayılırken net, 0,6 sn öyle kalır, 1,6 sn'de puslanır
w.tam=p===1;
const q=Math.min(1,Math.max(0,(g-w.sure-600)/1600)),f=1-q*q*(3-2*q);
for(const i of w.i)net[i]=gercek[i]*f;
return q<1;
});
ciz();
if(dalga.length)requestAnimationFrame(kare);
}

/* Tablonun d.boya yüzdesine kadar açılır. Başlangıç yarı yarıya ya tamamen rastgele bir kapalı nokta ya da farklı bir yer
   (açılmış yerlerden uzak kapalı bir nokta: 36 rastgele kapalı noktadan açık yerlere en uzak olanı).
   Uzun kelimede yayılma daha uzun sürer; tablo tamamlanırken kalan yerler DOLMA sürede açılır.
   taslar: kelimenin taşlarının ekrandaki yerleri; verilirse oradan damlalar uçar, resim damlalar varınca açılır. */
function boya(harf,taslar){
let bos=[];
for(let i=0;i<N;i++)if(!acik[i])bos.push(i);
const hedefBos=Math.round(N*Math.max(0,1-d.boya/100)),n=bos.length-hedefBos;
if(n<=0)return;
/* Rastgele bir kapalı noktadan başlar; alan komşu komşu büyür (pürüzlü kenar gürültüsü adım maliyeti, öncelik kuyruğuyla).
   Açık yerlerin içinden geçip öbür yanından sürebilir; açık yerler alandan sayılmaz. uz: başlangıca uzaklık (yayılma sırası). */
const bas=bos[ras(bos.length)],g=gurultu(),uz=new Float32Array(N).fill(Infinity),gez=new Uint8Array(N),sec=[];
const ym=[],yn=[];   // ikili yığın: uzaklık, nokta
function koy(m,i){
let k=ym.length;
ym.push(m); yn.push(i);
while(k){ const u=(k-1)>>1; if(ym[u]<=m)break; ym[k]=ym[u]; yn[k]=yn[u]; k=u; }
ym[k]=m; yn[k]=i;
}
function cek(){
const i=yn[0],m=ym.pop(),j=yn.pop(),s=ym.length;
let k=0;
if(s){
for(;;){ let c=2*k+1; if(c>=s)break; if(c+1<s && ym[c+1]<ym[c])c++; if(ym[c]>=m)break; ym[k]=ym[c]; yn[k]=yn[c]; k=c; }
ym[k]=m; yn[k]=j;
}
return i;
}
uz[bas]=0;
koy(0,bas);
while(sec.length<n && ym.length){
const i=cek();
if(gez[i])continue;
gez[i]=1;
if(!acik[i])sec.push(i);
const x=i%MW,y=i/MW|0;
for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
const X=x+dx,Y=y+dy;
if((!dx && !dy) || X<0 || Y<0 || X>=MW || Y>=MH)continue;
const j=Y*MW+X;
if(gez[j])continue;
const t=uz[i]+(dx && dy ? 1.414 : 1)*(.45+1.1*g[j]);
if(t<uz[j]){ uz[j]=t; koy(t,j); }
}
}
sec.forEach(function(i){ acik[i]=1; });
const calisiyor=dalga.length,sonDalga=d.boya>=100;
const w={i:sec,n:n,uz:Float32Array.from(sec,function(i){ return uz[i]; }),r:uz[sec[n-1]],sure:hareketAz?1:(sonDalga?DOLMA:600+harf*260),son:sonDalga,gec:0};
if(taslar && renkler && !hareketAz){
w.gec=DAMLA(harf);
damlat(taslar,sec);
}
dalga.push(w);
if(!calisiyor)requestAnimationFrame(kare);
}

/* Tablo şu ayarlarla yüzde kaçta tamamlanır (aralığın başı + tabloya özel 0–5) */
function bitisYuzdesi(){ return ayar.bit+d.sinir; }

/* ---------- Kayıt ---------- */

function sakla(){
if(!d)return;
try{
if(aktifMotor && aktifMotor.sakin)d.hamleler=aktifMotor.hamleler.slice();
let s="";
for(let i=0;i<N;i+=8){
let b=0;
for(let k=0;k<8;k++)b|=(acik[i+k]||0)<<k;
s+=String.fromCharCode(b);
}
localStorage.setItem(ANAHTAR,JSON.stringify({set:TABLO_SETI,d:d,m:btoa(s)}));
}catch(e){}
}

function yukle(){
try{
let k=JSON.parse(localStorage.getItem(ANAHTAR));
// Eski tablo listesinin kaydı (numaralar başka tablolara karşılık gelir): yarım ve bitmiş kayıt, kart ve resimleri silinir
let kart=JSON.parse(localStorage.getItem("konfetiSakinKart")||"null");
if((k && k.set!==TABLO_SETI) || (kart && kart.set!==TABLO_SETI)){
["konfetiSakinKart","konfetiSakinResim","konfetiSakinBiten"].forEach(function(a){ localStorage.removeItem(a); });
if(k && k.set!==TABLO_SETI){
localStorage.removeItem(ANAHTAR);
return false;
}
}
if(!k || !k.d || !k.d.tohum)return false;
d=k.d;
// Eski listenin kaydı: numaralar adlarla taşınır; Mercan'daki (yarım ya da bitmiş) kayıt yeni bir tabloyla sürer, görülenler kalır
if(!d.liste){
let yeniNo=function(i){ return TABLOLAR.findIndex(function(t){ return t.ad===ESKI_LISTE[i]; }); };
d.gorulen=(d.gorulen||[]).map(yeniNo).filter(function(i){ return i>=0; });
d.tablo=yeniNo(d.tablo);
d.liste=2;
if(d.tablo<0)return false;
}
let s=atob(k.m);
for(let i=0;i<N;i++)acik[i]=s.charCodeAt(i>>3)>>(i&7)&1;
gercek.set(acik);
net.fill(d.bitti ? 1 : 0);
dalga=[];
netlik=0;
if(d.sinir===undefined)d.sinir=ras(6);   // eski kayıtlarda bitiş için %3–9 sınırı vardı
delete d.son;
return true;
}catch(e){ return false; }
}

/* İlk tablo da rastgele; sonra daha açılmamış bir tablo seçilir, hepsi açıldıysa baştan döner (az önceki hariç) */
function tabloSec(){
if(!d){
let t=ras(TABLOLAR.length);
return {tablo:t,gorulen:[t]};
}
let g=d.gorulen;
let onceki=d.tablo;
if(g.length>=TABLOLAR.length)g=[onceki];
let kalan=TABLOLAR.map(function(_,i){ return i; }).filter(function(i){ return !g.includes(i); });
let t=kalan[ras(kalan.length)];
return {tablo:t,gorulen:g.concat([t])};
}

function yeniDurum(){
let t=tabloSec();
d={surum:SURUM,liste:2,dil:oyunDili(),tohum:window.KonfetiOyun.yeniTohum(),zorluk:ras(31),hamleler:[],tablo:t.tablo,gorulen:t.gorulen,sinir:ras(6),boya:0,bitti:false};
acik.fill(0);
gercek.fill(0);
net.fill(0);
dalga=[];
netlik=0;
}

/* Ayar değişir ve telefonda saklanır (☰ menüsü ve deneme menüsü aynı ayarı kullanır). Açılma türü o an açık olan yerlere
   de hemen uygulanır; kat sonraki kelimeden itibaren geçerlidir. */
function ayarDegistir(a,v){
ayar[a]=v;
try{ localStorage.setItem("konfetiSakinAyar",JSON.stringify(ayar)); }catch(e){}
if(a==="tur" && d && !d.bitti){ net.fill(0); ciz(); }
if(a==="gorunum" || a==="oran")pusYukle();
}

/* Puslu resim: yalnız o anki tablonun seçili görünüm ve oranı yüklenir. Yüklenene kadar eski resim kalır (tablo boşalmaz). */
let pusAdresi="";
function pusYukle(){
let adres=tabloAdresi(d.tablo,"-"+ayar.gorunum+ayar.oran);
if(adres===pusAdresi)return Promise.resolve();
pusAdresi=adres;
let y=new Image();
y.src=adres;
return y.decode().then(function(){
if(pusAdresi!==adres)return;
pus=y;
ciz();
},function(){});
}

/* Tablonun net ve puslu resmi yüklenir (yalnız mod açılınca) */
function tabloAc(){
resim.src=tabloAdresi(d.tablo);
pus=new Image();
pusAdresi="";
renkler=null;
son.querySelectorAll("img").forEach(function(e){ e.src=resim.src; });
ciz();
return Promise.all([resim.decode(),pusYukle()]).then(function(){ renkHazirla(); ciz(); },ciz);
}

/* Damlaların rengi için tablonun küçük bir kopyası (maskeyle aynı ölçüde: bir nokta, maskenin bir noktası) */
let renkler=null;
function renkHazirla(){
if(!resim.naturalWidth)return;
let k=document.createElement("canvas");
k.width=MW;
k.height=MH;
let c=k.getContext("2d");
c.drawImage(resim,0,0,MW,MH);
renkler=c.getImageData(0,0,MW,MH).data;
}

/* Harfler yenilenir (yeni tohum, kelimeler sıfırlanır); tablo ve açılan yerler kalır */
function harfleriYenile(){
d.surum=SURUM;
d.dil=oyunDili();
d.tohum=window.KonfetiOyun.yeniTohum();
d.zorluk=ras(31);
d.hamleler=[];
sakla();
}

/* ---------- Giriş, yeni tablo, çıkış ---------- */

window.sakinModAc=function(){
if(modAcik)return;
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
let oyunAlani=document.getElementById("playArea");
if(oyunAlani.style.display!=="block"){
hideAllScreens();
oyunAlani.style.display="block";
}
modAcik=true;
motorBirak();   // önceki açılıştan kalan motor varsa hamleleri bu açılışın kaydına (harfler yenilenirken) yazılmasın
let kayitli=yukle();
if(!kayitli)yeniDurum();
// Oyun dili değiştiyse ya da yarım tablo eski joker kuralıyla başladıysa harfler yenilenir; tablo ve açılan yerler kalır
else if(!d.bitti && (d.dil!==oyunDili() || (d.surum||1)<SURUM))harfleriYenile();
tabloAc();
hazirlik();
// Bitmiş tablo da oyun ekranında açılır: tablo tam, mesajın yerinde "Yeni tablo" ve "Kaydet"
kur(!kayitli || !d.hamleler.length);
};

window.sakinYeniTablo=function(){
gosteriTemizle();
motorBirak();   // eski tablonun motoru bırakılır: hamleleri yeni tablonun kaydına yazılmasın
document.body.classList.remove("sakin-bitti");
if(d && d.bitti)kartKaydi();   // biten tablo kartta kalsın (yeni tabloda kelime bulunana kadar)
yeniDurum();
sakla();
tabloAc();
hazirlik();
kur(true);
};

/* Açılışta ve "Yeni tablo"da harfler hazırlanırken: oyun ekranı hemen görünür (tablo ve düğmeler yerinde, harflerin yeri boş),
   mesaj satırında "Yükleniyor..." yazar. Bu sırada düğmeler bir şey yapmaz (bekliyor()). Önceki oyunun bekleyen açılışı iptal edilir. */
function hazirlik(){
gameSessionToken++;
revealSessionToken++;
clearInterval(timer);
gameActive=false;
resultRecorded=true;
aktif=false;
wordTiles=[];
wordSequence=[];
stopWordTargetConfettiRain();
clearAllConfetti();
seruvenOyunu=null;
seruvenGorunumu(false);
document.getElementById("loading").style.display="none";
document.getElementById("wordGameContent").style.display="block";
document.getElementById("wordCards").innerHTML="";
document.getElementById("wordMessage").innerHTML="";
document.getElementById("showWordsBtn").style.display="none";
document.getElementById("wordsBox").innerHTML="";
document.body.classList.remove("sakin-bitti");
document.body.classList.add("sakin-mod","sakin-yukleniyor");
}

/* Harfler hazırlanırken (açılış, yeni tablo, harf yenileme) oyun düğmeleri bir şey yapmaz */
let yenileniyor=false;
function bekliyor(){
return yenileniyor || document.body.classList.contains("sakin-yukleniyor");
}

/* Bu modun motoru bırakılır (yeni motor hazır olana kadar kayıt eski hamleleri yazmaz) */
function motorBirak(){
if(aktifMotor && aktifMotor.sakin)aktifMotor=null;
}

/* Düellodaki gibi kurulur (tur.js motorKur): çıkış hakkı yok, sunucuya bağlanmaz. Kayıttan dönüşte kelimeler yeniden oynanır.
   Motor hazırlanırken moddan çıkıldıysa ya da yeni tablo açıldıysa bu motor kullanılmaz. */
let kurNo=0;
function kur(yeniTur){
jokerSinirsiz=true;
jokerEnAz=2;
const no=++kurNo;
motorKur("sakin",0,{dil:d.dil,tohum:d.tohum,acilisTohumu:d.tohum,zorluk:d.zorluk,turnuva:false,hamleler:d.hamleler,cikisHakki:false,kalanSaniye:0},false).then(function(){
if(no!==kurNo || !modAcik){
aktifMotor=null;
return;
}
aktifMotor.sakin=true;
sakinMotorHazir(aktifMotor);
document.body.classList.remove("sakin-yukleniyor");
yenileniyor=false;
newGame({motor:true,yeniTur:yeniTur,hemen:true});
// Mesaj satırı harfler inerken de görünür
let mesaj=document.getElementById("wordMessage");
mesaj.style.visibility="visible";
mesaj.innerHTML="Harflerden kelime türetiniz!";
// Yeni turda taşlar dağıtılırken iner (animateWordInitialDeal); kayıttan dönüşte tahta kurulunca iner
if(!yeniTur){
olcekOlc();
taslarInsin();
}
});
}

/* Bu modda jokerin canı yok: Gizli Tablo açıkken her kelimeden önce (kayıttan yeniden oynarken de) jokerin canı
   tükenmeyecek kadar yüksek tutulur; joker hiç bitmez, hep tahtada kalır. Öteki oyunlar etkilenmez (yalnız bu mod açıkken). */
let jokerSinirsiz=false;
const T=window.KonfetiOyun.Tahta.prototype, eskiKelimeYaz=T.kelimeYaz;
T.kelimeYaz=function(){
if(jokerSinirsiz){
this.taslar.forEach(function(t){ if(t.harf===window.KonfetiOyun.JOKER)t.can=1e9; });
this.jokerEnAz=2;   // bu modda jokerli kelime 2 harften itibaren (kayıttan yeniden oynatırken de)
}
return eskiKelimeYaz.apply(this,arguments);
};

/* Tıkanma kuralı eklenecek yer: yeni harfi seçen düellonun harf sırası (aktifMotor.sira). Şimdilik bir şey yapılmaz. */
function sakinMotorHazir(m){}

/* Ana sayfa kartı için küçük kayıtlar: yüzde/bitti ve tablonun görünen hâlinin küçük resmi birlikte yazılır.
   Biten tablonun resmi ayrıca saklanır (konfetiSakinBiten). Kelimesi olmayan tablo (yeni ya da bırakılıp yenisi açılmış):
   daha önce tablo bitirildiyse kartta son biten tablo görünür ("Yeni tablo"), hiç bitirilmediyse ilk hâl (iki kayıt silinir). */
function kartKaydi(){
if(!d)return;
try{
let resimYaz=function(r,kart){
localStorage.setItem("konfetiSakinResim",r);
kart.set=TABLO_SETI;
localStorage.setItem("konfetiSakinKart",JSON.stringify(kart));
};
if(!d.bitti && d.boya<=0){
let biten=localStorage.getItem("konfetiSakinBiten");
// Bu değişiklikten önce bitirilmiş tablo: kartta duran biten tablo resmi saklanır
if(!biten){
let k=JSON.parse(localStorage.getItem("konfetiSakinKart")||"null");
if(k && k.bitti)biten=localStorage.getItem("konfetiSakinResim");
if(biten)localStorage.setItem("konfetiSakinBiten",biten);
}
if(biten)resimYaz(biten,{yuzde:100,bitti:true});
else{
localStorage.removeItem("konfetiSakinKart");
localStorage.removeItem("konfetiSakinResim");
}
return;
}
let k=document.createElement("canvas");
k.width=360;
k.height=288;
let c=k.getContext("2d");
// Keten zemin (tablonun zemini gibi)
c.fillStyle="#faf6ec";
c.fillRect(0,0,360,288);
c.fillStyle="rgba(185,169,138,0.11)";
for(let i=0;i<360;i+=3)c.fillRect(i,0,1,288);
for(let i=0;i<288;i+=3)c.fillRect(0,i,360,1);
// Biten tablo bütünüyle net; yarımda tablonun görünen hâli (pusluysa puslu)
if(d.bitti && resim.naturalWidth)c.drawImage(resim,0,0,360,288);
else c.drawImage(tuval,0,0,360,288);
let r=k.toDataURL("image/webp",0.85);
resimYaz(r,{yuzde:Math.max(1,Math.floor(d.boya)),bitti:d.bitti});
if(d.bitti)localStorage.setItem("konfetiSakinBiten",r);
}catch(e){}
}

// Uygulama arka plana geçerken (mod açıkken) ilerleme ve kart kayıtları yazılır
document.addEventListener("visibilitychange",function(){
if(document.visibilityState==="hidden" && modAcik){
sakla();
kartKaydi();
}
});

/* Çıkış (Android geri tuşu dahil): ilerleme ve kart kayıtları saklanır, motor kapatılır */
function cik(){
anaMenuKapat(true);
kaydetPencereKapat(true);
gosteriTemizle();
sesSustur();
sakla();
kartKaydi();
modAcik=false;
aktif=false;
jokerSinirsiz=false;
jokerEnAz=5;
document.body.classList.remove("sakin-mod","sakin-bitti","sakin-yukleniyor");
yenileniyor=false;
son.hidden=true;
motorBirak();
gameSessionToken++;   // tahta açılmadan çıkıldıysa oyunun bekleyen açılışı (600 ms sonra) çalışmasın
gameActive=false;
clearInterval(timer);
}

/* ---------- Oyunun işlevleri: bu modda süre, puan ve oyun sonu yok ---------- */

let eskiNewGame=newGame;
window.newGame=function(presetData){
aktif=!!(presetData && presetData.motor && aktifMotor && aktifMotor.sakin);
document.body.classList.toggle("sakin-mod",aktif);
if(aktif)gameEndTime=null;   // önceki oyundan kalan bitiş zamanı bu modda süre saydırmasın
return eskiNewGame.apply(this,arguments);
};

// Oyun sonu kaydı (sunucuya gönderme dahil) bu modda hiç çalışmaz
let eskiRecordGameEnd=recordGameEnd;
window.recordGameEnd=function(){
if(!aktif)return eskiRecordGameEnd.apply(this,arguments);
resultRecorded=true;
gameActive=false;
};

let eskiHideAllScreens=hideAllScreens;
window.hideAllScreens=function(){
if(modAcik)cik();
return eskiHideAllScreens.apply(this,arguments);
};

// Süre işlemez: harfler dağıtılınca oyun başlar
let eskiStartWordTimerTick=startWordTimerTick;
window.startWordTimerTick=function(){
if(!aktif)return eskiStartWordTimerTick.apply(this,arguments);
if(wordRevealToken!==revealSessionToken)return;
challengeRoundReady=true;
clearInterval(timer);
gameEndTime=null;
let mesaj=document.getElementById("wordMessage");
mesaj.style.visibility="visible";
mesaj.innerHTML="Harflerden kelime türetiniz!";
if(d && d.bitti)bittiGoster();
};

/* Biten tablo oyun ekranında: kelime yazılamaz, mesaj satırında "Yeni tablo" ve "Kaydet" */
function bittiGoster(){
resultRecorded=true;
gameActive=false;
kaydetDugmeleri();
let h=hikayeVar();
bittiSatiri.querySelector(".sakin-hikaye-ac").hidden=!h;
bittiSatiri.classList.toggle("uclu",h);
document.body.classList.add("sakin-bitti");
}

/* Tam ekran kapanır, oyun ekranına dönülür */
window.sakinKapat=function(){
// "Hikâyesi" ile açıldıysa yalnız kapanır (taşlar düşmemişti)
if(son.classList.contains("tekrar")){
son.hidden=true;
son.classList.remove("tekrar");
return;
}
dusenler.forEach(function(a){ a.cancel(); });
dusenler=[];
son.hidden=true;
document.body.classList.remove("sakin-tamam");
bittiGoster();
taslarInsin(true);
};

/* Galeriye kaydetme APK'da Android 10 ve sonrasında çalışır; daha eskisinde Kaydet düğmesi hiç görünmez. Sitede indirme olarak. */
const eklenti=window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KonfetiResim;
const androidSurum=(navigator.userAgent.match(/Android (\d+)/)||[])[1];
if(eklenti && androidSurum && Number(androidSurum)<10)document.body.classList.add("sakin-kaydet-yok");

/* İki ekrandaki Kaydet düğmesi aynı durumu gösterir: kaydedilen tabloda "Kaydedildi ✓"; hep basılabilir (yeniden kaydedilebilir) */
function kaydetDugmeleri(){
let kayitli=!!(d && d.kaydedildi);
document.querySelectorAll(".sakin-kaydet").forEach(function(b){ b.textContent=kayitli ? "Kaydedildi ✓" : "Kaydet"; });
}

/* Dokunuşu yutan perde: perdeye basınca kapat() çalışır; perde dokunuş bitene kadar (ve 350 ms sonrasına kadar) kalır,
   basma, bırakma ve tıklama alttaki harfe, düğmeye, tabloya ya da reklama geçmez. acik(): kapanmadıysa perde kalkmaz. */
function perdeKur(el,kapat,acik){
let no=0;
["pointerdown","pointerup","pointercancel","mousedown","mouseup","touchstart","touchend","click","contextmenu"].forEach(function(ad){
el.addEventListener(ad,function(e){
if(e.target!==el)return;   // perdenin içindeki pencere kendi işini görür
e.stopPropagation();
if(e.cancelable)e.preventDefault();
if(ad==="pointerdown"){ kapat(); no++; }
if(ad==="pointerup" || ad==="pointercancel"){
let n=no;
setTimeout(function(){ if(n===no && !acik())el.hidden=true; },350);
}
},{passive:false});
});
}

/* Kaydet penceresi (iki Kaydet düğmesi de bunu açar). Hikâyeli tabloda "Açıklamayla birlikte" kutucuğu (her açılışta işaretsiz).
   Açılınca geçmişe bir kayıt eklenir: geri tuşu yalnız pencereyi kapatır; başka yolla kapanınca kayıt oyunun kaydına çevrilir. */
let kaydetPencere=document.createElement("div");
kaydetPencere.id="sakinKaydetPencere";
kaydetPencere.hidden=true;
kaydetPencere.innerHTML="<div class=\"skp-kutu\"><p>Tablo resmi telefonuna kaydedilsin mi?</p>"
+"<label><input type=\"checkbox\">Açıklamayla birlikte</label>"
+"<div class=\"skp-dugmeler\"><button class=\"skp-evet\">Kaydet</button><button class=\"skp-hayir\">Vazgeç</button></div></div>";
document.body.appendChild(kaydetPencere);
let kaydediliyor=false;
function kaydetPencereAcik(){ return !kaydetPencere.hidden && !kaydetPencere.classList.contains("kapandi"); }
function kaydetPencereKapat(geriden){
if(!kaydetPencereAcik())return false;
kaydetPencere.classList.add("kapandi");
if(!geriden && history.state && history.state.sakinKaydet)history.replaceState({app:true},"","");
if(geriden)kaydetPencere.hidden=true;
return true;
}
perdeKur(kaydetPencere,function(){ kaydetPencereKapat(false); },kaydetPencereAcik);
kaydetPencere.querySelector(".skp-hayir").onclick=function(){
kaydetPencereKapat(false);
kaydetPencere.hidden=true;
};
kaydetPencere.querySelector(".skp-evet").onclick=function(){
let aciklamali=hikayeVar() && kaydetPencere.querySelector("input").checked;
kaydetPencereKapat(false);
kaydetPencere.hidden=true;
kaydetYap(aciklamali);
};

window.sakinKaydet=function(){
if(!resim.naturalWidth || kaydediliyor || kaydetPencereAcik())return;
let kutucuk=kaydetPencere.querySelector("input");
kutucuk.checked=false;
kutucuk.parentNode.hidden=!hikayeVar();
kaydetPencere.classList.remove("kapandi");
kaydetPencere.hidden=false;
history.pushState({app:true,sakinKaydet:true},"","");
};

/* Tablo telefona indirilir (APK'da galeriye). Açıklamasız: JPEG, tablonun asıl boyunda, sağ alt köşede küçük yarı saydam "Konfeti".
   Açıklamalı: tam ekran bitişin görüntüsü (aciklamaliResim). Kayıt sürerken ikinci basış yok sayılır. */
function kaydetYap(aciklamali){
let k=aciklamali ? aciklamaliResim() : tabloResmi();
let veri=k.toDataURL("image/jpeg",0.92);
let ad="Konfeti-"+TABLOLAR[d.tablo].ad+(aciklamali ? "-hikaye" : "")+"-"+Date.now()+".jpg";
let kaydedildi=function(){
d.kaydedildi=true;
sakla();
kaydetDugmeleri();
};
if(eklenti){
kaydediliyor=true;
eklenti.kaydet({veri:veri.split(",")[1],ad:ad}).then(function(){
kaydediliyor=false;
kaydedildi();
showTopNotification("Tablo galeriye kaydedildi.");
},function(){
kaydediliyor=false;
showTopNotification("Tablo kaydedilemedi.");
});
return;
}
let a=document.createElement("a");
a.href=veri;
a.download=ad;
document.body.appendChild(a);
a.click();
a.remove();
kaydedildi();
}

function konfetiYaz(c,x,y,boy){
c.save();
c.font="800 "+boy+"px Nunito, sans-serif";
c.letterSpacing=(boy*0.06)+"px";
c.textAlign="right";
c.textBaseline="bottom";
c.fillStyle="rgba(255,255,255,0.85)";
c.shadowColor="rgba(0,0,0,0.35)";
c.shadowBlur=boy*0.3;
c.fillText("Konfeti",x,y);
c.restore();
}

function tabloResmi(){
let k=document.createElement("canvas");
k.width=resim.naturalWidth;
k.height=resim.naturalHeight;
let c=k.getContext("2d");
c.drawImage(resim,0,0);
konfetiYaz(c,k.width-k.width*0.035,k.height-k.height*0.03,Math.round(k.width*0.026));
return k;
}

/* Açıklamalı resim: tam ekran bitişin aynısı ekrandan değil, çizilerek (hangi düğmeden basılırsa basılsın aynı). Reklamın altından
   başlar, telefonun ekran oranında, eni en az 1080. Puslu arka plan, oyundaki yerinde tablo, altında başlık ve hikâyenin tamamı
   (sığmazsa resmin boyu uzar), sağ altta "Konfeti". Düğmeler, konfeti ve hareketli parçalar çizilmez. */
function aciklamaliResim(){
let kok=getComputedStyle(document.documentElement);
let K=parseFloat(kok.getPropertyValue("--k"))||1, rem=parseFloat(kok.fontSize)||16;
let reklam=document.getElementById("reklamAlani"), ust=reklam ? Math.max(0,reklam.getBoundingClientRect().bottom) : 0;
let W=document.documentElement.clientWidth, H=innerHeight-ust;
let o=Math.max(1080/W,Math.min(3,devicePixelRatio||1));
let t=kutu(cerceve);
let tx=t.left, ty=t.top-ust, tw=t.width, th=t.height;
// Kart: ekrandaki ölçülerle (küçültülmemiş yazı)
let pad1=0.9*K*rem, pad2=1.05*K*rem, bBoy=1.05*K*rem, pBoy=0.92*K*rem, satir=pBoy*1.45;
let yazi=getComputedStyle(son.querySelector(".sakin-hikaye p")).fontFamily;
let olcu=document.createElement("canvas").getContext("2d");
let kartX=tx, kartY=ty+th+tw*.04, kartW=tw, icW=kartW-2*pad2;
// açıklamadaki satır sonları (Yer:, kaynak satırı) resimde de yeni satır
function sar(metin,font){
olcu.font=font;
let sonuc=[];
metin.split("\n").forEach(function(paragraf){
let s="";
paragraf.split(/\s+/).forEach(function(k){
if(!k)return;
let dene=s ? s+" "+k : k;
if(s && olcu.measureText(dene).width>icW){ sonuc.push(s); s=k; }
else s=dene;
});
if(s)sonuc.push(s);
});
return sonuc;
}
let bFont="800 "+bBoy+"px "+yazi, pFont="600 "+pBoy+"px "+yazi;
let bSat=sar(TABLOLAR[d.tablo].baslik||"",bFont), pSat=sar(TABLOLAR[d.tablo].hikaye,pFont);
let kartH=pad1*2+bSat.length*bBoy*1.25+0.35*bBoy+pSat.length*satir;
let kBoy=0.9*rem, kAlt=innerHeight*.015, kSag=W*.04;
let gerekli=kartY+kartH+kAlt+kBoy*1.6+tw*.02;
H=Math.max(H,gerekli);
let k=document.createElement("canvas");
k.width=Math.round(W*o);
k.height=Math.round(H*o);
let c=k.getContext("2d");
c.scale(o,o);
// arka plan: tablonun bulanık hâli, ekrandaki gibi reklam dahil bütün ekrana göre %22 taşan, reklam boyu kadar yukarı kaymış;
// resim hikâye için uzadıysa altta da kaplar. Canvas'ta filter ve gölgeler ölçekten etkilenmediği için o ile çarpılır.
let ax=-W*.22, ay=-innerHeight*.22-ust, aw=W*1.44, ah=Math.max(innerHeight*1.44,H-ay+innerHeight*.22), r=Math.max(aw/resim.naturalWidth,ah/resim.naturalHeight);
let iw=resim.naturalWidth*r, ih=resim.naturalHeight*r;
c.fillStyle="#2b2118";
c.fillRect(0,0,W,H);
c.save();
c.filter="blur("+(W*.07*o)+"px) brightness(.85)";
c.drawImage(resim,ax+(aw-iw)/2,ay+(ah-ih)/2,iw,ih);
c.restore();
// tablo: yuvarlak köşeli, gölgeli
let kose=tw*.046;
c.save();
c.shadowColor="rgba(0,0,0,0.4)";
c.shadowBlur=1.6*rem*o;
c.shadowOffsetY=0.4*rem*o;
c.beginPath();
c.roundRect(tx,ty,tw,th,kose);
c.fillStyle="#000";
c.fill();
c.restore();
c.save();
c.beginPath();
c.roundRect(tx,ty,tw,th,kose);
c.clip();
let r2=Math.max(tw/resim.naturalWidth,th/resim.naturalHeight), iw2=resim.naturalWidth*r2, ih2=resim.naturalHeight*r2;
c.drawImage(resim,tx+(tw-iw2)/2,ty+(th-ih2)/2,iw2,ih2);
c.restore();
// hikâye kartı
c.save();
c.shadowColor="rgba(0,0,0,0.27)";
c.shadowBlur=1.2*rem*o;
c.shadowOffsetY=0.3*rem*o;
c.beginPath();
c.roundRect(kartX,kartY,kartW,kartH,0.85*K*rem);
c.fillStyle="rgba(255,253,246,0.88)";
c.fill();
c.restore();
c.fillStyle="#2b2118";
c.textBaseline="top";
let y=kartY+pad1;
c.font=bFont;
bSat.forEach(function(l){ c.fillText(l,kartX+pad2,y); y+=bBoy*1.25; });
y+=0.35*bBoy;
c.font=pFont;
pSat.forEach(function(l){ c.fillText(l,kartX+pad2,y+(satir-pBoy)/2); y+=satir; });
// "Konfeti" ölçeksiz tuvale gerçek boyda yazılır (gölgesi de ölçeğe uysun)
c.setTransform(1,0,0,1,0,0);
konfetiYaz(c,(W-kSag)*o,(H-kAlt)*o,kBoy*o);
return k;
}

// Puan gösterimi, kalan kelime konfetisi ve harf kaydı bu modda yok
["bumpWordScore","showWordFloatingPoints","startWordTargetConfettiRain","harfLogAdd"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(aktif)return;
return eski.apply(this,arguments);
};
});

let cizimBitisi=0;   // son kelimeden sonra taşların yeniden çizilmiş olacağı an
let eskiCheckWord=checkWord;
window.checkWord=function(){
if(!aktif)return eskiCheckWord.apply(this,arguments);
if(inis)return;
if(!d || d.bitti || resultRecorded || !wordSequence.length)return eskiCheckWord.apply(this,arguments);
let kelime=wordSequence.map(function(s){ return s.value; }).join("");
let onceki=wordFound.size;
// Taşlar oyun yeniden çizmeden önce ölçülür: damlaların çıkış yeri, canı biten taşın düşen kopyası
let kartlar=Array.from(document.querySelectorAll("#wordCards .card"));
let kullanilan=wordSequence.map(function(s){ return s.index; });
let yerler=kullanilan.map(function(i){ return kutu(kartlar[i]); });
let eskiler=kartlar.map(function(e){ return {e:e.cloneNode(true),sol:e.offsetLeft,ust:e.offsetTop,gen:e.offsetWidth,boy:e.offsetHeight,r:kutu(e)}; });
let canlar=wordTiles.map(function(t){ return t.life; });
let yenidenCizim=kullanilan.length*44+304;   // oyun taşları bu kadar sonra yeniden çizer (checkWord)
cizimBitisi=performance.now()+yenidenCizim+20;
// "Bütün kelimeler bulundu" bitişi olmasın: kontrol sırasında listeye boş bir kayıt eklenir
wordAchievable.push("");
eskiCheckWord.apply(this,arguments);
wordAchievable=wordAchievable.filter(function(k){ return k!==""; });
if(wordFound.size<=onceki)return;
document.getElementById("wordMessage").innerHTML=kelime+" buldun!";
d.boya+=ALAN_ORANI[Math.min(8,Math.max(2,kelime.length))]*ayar.kat;
// Seçilen aralıkta tabloya özel yüzdeye ulaşınca tablo bu kelimeyle tamamlanır
if(d.boya>=bitisYuzdesi())d.boya=100;
let tamam=d.boya>=100;
kelimeSesi(kelime.length);
boya(kelime.length,yerler);
// Joker hiç bitmez (canı her kelimede yüksek tutulur): düşmez, yenisi inmez, rengi ve yıldızı aynı kalır
let biten=kullanilan.filter(function(i){ return wordTiles[i].letter!=="★" && wordTiles[i].life!==canlar[i]-1; });
if(tamam){
// Tabloyu bitiren kelimede canı biten taş düşmez, yenisi gelmez: eski harf 0 canla yerinde durur (oyun yeniden çizse de),
// 3,5. saniyede hepsiyle birlikte düşer
tamamKartlari={};
biten.forEach(function(i){ tamamKartlari[i]=olenKarti(eskiler[i].e); });
sonra(function(){ document.body.style.setProperty("--gecen",(-yenidenCizim/1000)+"s"); },yenidenCizim+1);   // yeniden çizilen taşların parlaması kaldığı yerden sürer
}
else{
// Canı biten taş dönerek düşer, yenisi yukarıdan iner (oyunun yeni harf animasyonunun yerine): oyun taşları bir sonraki
// yeniden çizişinde iniş aynı anda başlar, yeni taş inişten önce hiç görünmez
inecekler=biten;
sonra(function(){ biten.forEach(function(i){ dusur(eskiler[i]); }); },yenidenCizim+1);
}
if(tamam)bitir(hareketAz || !renkler ? 0 : DAMLA(kelime.length));
sakla();
};

/* ==========================================================================
   GÖSTERİ VE SESLER (yalnız bu modda; süreler, eğriler, sayılar ve notalar Gizli Tablo örneğinden)
   - Açılış ve "Yeni tablo": taşlar yukarıdan düşüp seker, alt sıra önce oturur (oyunun harf dağıtma animasyonunun yerine).
   - Kelime: taşlardan tabloya açılacak yerin renginde damlalar uçar (5–8 harfte dalga ve halka); canı biten taş düşer.
   - Bitiş: altın parlama, kalan yerler dolar, pus kalkar; 3,5. saniyede taşlar, düğmeler, kutu ve mesaj satırı düşer,
     tablo yerinde kalır, çevresi tablonun bulanık hâliyle dolar, resimde hafif bir hareket başlar.
   Konum: uçan parçalar zoom'suz body'de, yerleri ekrandaki gerçek konumdan. Eski WebView'de zoom'lu elemanın ölçüsü
   zoom'suz gelir; mod açılınca bir kez ölçülür, gerekiyorsa konumlar --k (uiK) ile çarpılır. Zoom'lu elemanların
   kendi içindeki düşme ve inme mesafeleri uiK'ye bölünür.
   Ses: oyunun ses bağlamı (getAudioCtx), bu modun kendi ses düzeyi düğümünden geçer; çıkışta yalnız bu düğüm susar.
   ========================================================================== */

let zaman=[], dusenler=[], inis=false, eskiZoom=false, canliNo=0, olenKutu=null;
const sonra=function(f,t){ zaman.push(setTimeout(f,t)); };
const GOSTERI_SECICI="#wordCards .card,#wordGameContent .bottom-buttons button,#wordOperation,#wordGameContent .word-info-bottom";
const canli=document.getElementById("sakinCanli");

/* Zoom ölçümü: getBoundingClientRect genişliği, elemanın zoom'lu gerçek genişliğiyle karşılaştırılır */
function olcekOlc(){
let e=document.getElementById("wordCards");
let w=e.getBoundingClientRect().width;
if(!w || Math.abs(uiK-1)<0.01)return;
let gercekGen=e.offsetWidth*uiK;
eskiZoom=Math.abs(w*uiK-gercekGen)<Math.abs(w-gercekGen);
}
function kutu(e){
let r=e.getBoundingClientRect(),c=eskiZoom ? uiK : 1;
return {left:r.left*c,top:r.top*c,width:r.width*c,height:r.height*c,right:r.right*c,bottom:r.bottom*c};
}

/* ---------- Sesler: hepsi telefonda üretilir ---------- */
const DIZI=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880,1046.5,1318.51,1567.98];
// 2-8 harfte çalan yükselen ezgi; Kontrol Et'e basar basmaz başlar, damlalar tabloya varırken biter
const EZGI=[[5,7],[5,7,8],[5,7,8,10],[3,5,7,8,10],[2,3,5,7,8,10,11],[0,2,3,5,7,8,10,11],[0,2,3,4,5,7,8,10,11,12]];
let sesBaglam=null, sesDugum=null;
function sesHazir(){
if(!aktif)return null;
let c=getAudioCtx();
if(!c)return null;
if(c!==sesBaglam || !sesDugum){
sesBaglam=c;
sesDugum=c.createGain();
sesDugum.gain.value=.75;
let s=c.createDynamicsCompressor();
s.threshold.value=-6;
s.knee.value=6;
s.ratio.value=8;
sesDugum.connect(s);
s.connect(c.destination);
}
return c.state==="suspended" ? null : c;
}
function sesSustur(){
if(sesDugum){
try{
sesDugum.gain.cancelScheduledValues(0);
sesDugum.gain.setValueAtTime(0,sesBaglam.currentTime);
}catch(e){}
}
sesDugum=null;
}
function salla(c,tip,f1,f2,kay,v,uz,t,giris){
const gi=giris||.004;   // sesin giriş süresi
const o=c.createOscillator(),g=c.createGain();
o.type=tip;
o.frequency.setValueAtTime(f1,t);
if(f2!==f1)o.frequency.exponentialRampToValueAtTime(f2,t+kay);
g.gain.setValueAtTime(0,t);
g.gain.linearRampToValueAtTime(v,t+gi);
g.gain.setTargetAtTime(0,t+gi,uz/5);
o.connect(g);
g.connect(sesDugum);
o.start(t);
o.stop(t+uz*1.5+.05);
}
function nota(f,v,uz,gec,giris){
let c=sesHazir();
if(!c)return;
const t=c.currentTime+(gec||0);
salla(c,"sine",f,f,0,v,uz,t,giris);
salla(c,"sine",f*2,f*2,0,v*.14,uz*.5,t,giris);
}
// taşın oturması: kısa, kuru bir tık
function tok(v,gec){
let c=sesHazir();
if(!c)return;
const t=c.currentTime+(gec||0),p=560+Math.random()*120;
salla(c,"sine",p,p*.72,.03,v,.045,t);
}
// damla değince hafif su sesi
function su(v,gec,f){
let c=sesHazir();
if(!c)return;
salla(c,"sine",f,f*1.5,.06,v,.09,c.currentTime+gec);
}
function bip(l){
let c=sesHazir();
if(!c)return;
l.forEach(function(a){ salla(c,a[2],a[0],a[0],0,a[3]*.55,a[1],c.currentTime+a[4]); });
}
// her harfte bir nota yükselir; joker iki nota sayılır (basınca bir, harfi seçince bir)
// jokerde harf seçince: pencere kapanıp taşlar çizilirken geç kalıp birden girmesin diye 15 ms ileriye, 12 ms girişle, daha hafif
function harfSesi(ek,jokerSecimi){
let j=wordSequence.some(function(s){ return s.isJoker; }) ? 1 : 0;
let f=DIZI[Math.min(wordSequence.length+ek+j,12)];
if(jokerSecimi)nota(f,.12,.6,.015,.012);
else nota(f,.16,.6);
}
function kelimeSesi(m){
const ez=EZGI[Math.min(6,Math.max(0,m-2))],ara=Math.min(.12,DAMLA(m)/1000/ez.length);
ez.forEach(function(k,j){ nota(DIZI[k],.14,j===ez.length-1?1.4:.9,j*ara); });
}

// Bu modda geri al, karıştır, yanlış ve aynı kelime sesleri örnekteki şiddette; öteki oyunlarda değişmez
const BIP={
playUndoSound:[[500,.08,"sine",.4,0],[350,.09,"sine",.4,.06]],
playShuffleSound:[[300,.05,"triangle",.47,0],[400,.05,"triangle",.47,.05],[500,.05,"triangle",.47,.1],[350,.06,"triangle",.47,.15]],
playErrorSound:[[220,.13,"triangle",.42,0],[150,.22,"triangle",.42,.12]],
playAlreadyFoundSound:[[400,.09,"triangle",.3,0],[400,.09,"triangle",.3,.11]]
};
Object.keys(BIP).forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(!aktif)return eski.apply(this,arguments);
bip(BIP[ad]);
};
});
// Kelime bulma, kazanma ve yeni oyun sesleri bu modda çalmaz (yerlerine bu modun sesleri)
["playSuccessSound","playWinSound","playClickSoundNewgame"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(aktif)return;
return eski.apply(this,arguments);
};
});

let eskiTap=tapWordTile;
window.tapWordTile=function(i){
if(!aktif)return eskiTap.apply(this,arguments);
if(inis)return;
let once=wordSequence.length;
eskiTap.apply(this,arguments);
if(wordSequence.length>once)harfSesi(0);
else if(pendingJokerIndex===i)harfSesi(1);
};
let eskiJokerSec=pickJokerLetter;
window.pickJokerLetter=function(){
eskiJokerSec.apply(this,arguments);
if(aktif)harfSesi(0,true);
};
// Taşlar inerken oyun oynanmaz
["startWordTileDrag","wordUndo","shuffleWordTiles"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(aktif && inis)return;
return eski.apply(this,arguments);
};
});

/* ---------- Taşların inmesi ve düşmesi ---------- */

// taş yukarıdan iner, hafifçe seker (mesafe: elemanın kendi zoom'lu biriminde). Taş baştan sona tek katmanda kalır
// (katman değişince yazı yeniden çizilip bir an kaybolmasın diye)
function insin(e,mesafe,gec,sure,belir){
if(hareketAz)return;
if(e.offsetParent!==null)sonra(function(){ tok(.2); },gec+sure*.62);
e.style.willChange="transform,opacity";
e.animate([
{transform:"translateY("+(-mesafe)+"px)",opacity:belir?0:1,easing:"cubic-bezier(.5,0,.9,.6)"},
{transform:"none",opacity:1,offset:.62,easing:"ease-out"},
{transform:"translateY(-9%)",offset:.8,easing:"ease-in"},
{transform:"none"}
],{duration:sure,delay:gec,fill:"backwards",id:"sakin-inis"});
}

// açılış: alttakiler önce oturur. hepsi: düğmeler, kutu ve mesaj satırı da gelir (bitişte onlar da düştüyse)
function taslarInsin(hepsi){
if(hareketAz)return Promise.resolve();
inis=true;
let l=Array.from(document.querySelectorAll(hepsi ? GOSTERI_SECICI : "#wordCards .card")),h=innerHeight;
l.forEach(function(e){
let r=kutu(e);
insin(e,(r.bottom+20)/uiK,(1-r.top/h)*550+ras(110),620);
});
return new Promise(function(bitti){
sonra(function(){ inis=false; bitti(); },hepsi?1150:950);
});
}

// Oyun taşları yeniden çizince: tamamlanmada yerinde duran eski harfler geri konur, inecek yeni taşların inişi aynı anda başlar
let tamamKartlari=null, inecekler=null;
let eskiCiz=renderWordCards;
window.renderWordCards=function(){
// Süren inişler (taşın kimliğine göre) yeni çizilen taşta kaldığı yerden sürer: oyuncu başka harfe dokunsa da iniş kesilmez
let surenler={};
if(aktif)document.querySelectorAll("#wordCards .card").forEach(function(e){
e.getAnimations().forEach(function(a){
if(a.id==="sakin-inis" && a.playState==="running")surenler[e.dataset.id]={k:a.effect.getKeyframes(),z:a.effect.getTiming(),t:a.currentTime};
});
});
eskiCiz.apply(this,arguments);
if(!aktif)return;
let kartlar=document.querySelectorAll("#wordCards .card");
kartlar.forEach(function(e){
let s=surenler[e.dataset.id];
if(!s)return;
e.style.willChange="transform,opacity";
let a=e.animate(s.k,Object.assign({},s.z,{id:"sakin-inis"}));
a.currentTime=s.t;
});
if(tamamKartlari)Object.keys(tamamKartlari).forEach(function(i){
if(kartlar[i])kartlar[i].replaceWith(tamamKartlari[i].cloneNode(true));
});
if(inecekler){
let l=inecekler;
inecekler=null;
l.forEach(function(i){ if(kartlar[i])insin(kartlar[i],kartlar[i].offsetHeight*3,130+ras(80),560,true); });
}
};

// Canı biten taşın kopyası: seçili ya da işaret rengiyle değil, taşın normal mavi rengiyle, 0 canla
function olenKarti(e){
e.className="card";
let can=e.querySelector(".tile-life");
if(can)can.textContent=0;
return e;
}

// Taşlar oyun dağıtırken iner (oyunun harf dağıtma animasyonunun yerine); bitince oyun başlar
let eskiDagit=animateWordInitialDeal;
window.animateWordInitialDeal=function(tiles,kalan,bitince){
if(!aktif)return eskiDagit.apply(this,arguments);
renderWordCards();
updateWordOperationText();
olcekOlc();
if(yenilenenler){
// Harfleri değiştir: eski harfler düşer, yenileri iner; joker yerinde kalır
yenilenenler=false;
taslarYenile().then(bitince);
return;
}
taslarInsin().then(bitince);
};

/* ---------- Harfleri değiştir (joker penceresinde ve mesaj satırının sağındaki yenile düğmesinde) ----------
   Tablo ve açılan yerler kalır, harfler yeni tohumla baştan gelir, bulunan kelimeler sıfırlanır. Eski motor yeni kayda
   yazılmaz; yenileme hemen kaydedilir. */
let yenilenenler=false;   // harfler yenilendi: yeni harfler dağıtılırken iner
let yenileBasi=0;        // "Harfleri değiştir"e basılan an (iniş zamanlaması bu andan sayılır)
let jokerAlt=document.createElement("div");
jokerAlt.id="sakinJokerAlt";
jokerAlt.innerHTML="<button id=\"sakinHarfYenile\">Harfleri değiştir</button><button id=\"sakinJokerKapat\">Kapat</button>";
document.getElementById("miniKeyboard").after(jokerAlt);
document.getElementById("sakinHarfYenile").onclick=function(){ sakinHarfleriYenile(); };
document.getElementById("sakinJokerKapat").onclick=function(){ cancelJokerPick(); };
let yenileDugme=document.createElement("button");
yenileDugme.id="sakinYenileDugme";
yenileDugme.setAttribute("aria-label","Harfleri değiştir");
yenileDugme.innerHTML="<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"><path d=\"M4.1 10.6A8 8 0 0 1 18.1 6.9M19.9 13.4A8 8 0 0 1 5.9 17.1\"/>"
+"<path fill=\"currentColor\" stroke=\"none\" d=\"M21.2 10.6L21.6 4 14.7 9.7zM2.8 13.4L2.4 20 9.3 14.3z\"/></svg>";
oyunEkrani.querySelector(".word-info-bottom").appendChild(yenileDugme);
// Kelimeden hemen sonra oyun taşları yeniden çizene kadar (yarım saniye kadar) beklenir: eski çizim yeni harflere karışmasın
yenileDugme.onclick=function(){ if(!bekliyor() && performance.now()>cizimBitisi)sakinHarfleriYenile(); };

window.sakinHarfleriYenile=function(){
if(!aktif || !d || d.bitti || inis)return;
cancelJokerPick();
wordSequence=[];
wordTiles.forEach(function(t){ t.used=false; });
updateWordOperationText();
// Eski harfler basılır basılmaz düşer (kopyaları); asılları yeni harfler gelene kadar görünmez, yerleri boş kalmaz
yenileBasi=performance.now();
yenileniyor=true;
if(!hareketAz)inis=true;
Array.from(document.querySelectorAll("#wordCards .card")).filter(function(e){ return !e.classList.contains("joker"); }).forEach(function(e){
dusur({e:e.cloneNode(true),sol:e.offsetLeft,ust:e.offsetTop,gen:e.offsetWidth,boy:e.offsetHeight,r:kutu(e)});
e.style.visibility="hidden";
});
yenilenenler=true;
motorBirak();   // eski motorun hamleleri yeni harflere yazılmasın
d.tohum=window.KonfetiOyun.yeniTohum();
d.zorluk=ras(31);
d.hamleler=[];
ist().yenile=(ist().yenile||0)+1;
sakla();
kur(true);
};

// yeni harfler (joker hariç) yukarıdan iner; zamanlama basılan andan sayılır (eskiler o an düşmeye başladı)
function taslarYenile(){
if(hareketAz)return Promise.resolve();
inis=true;
let h=innerHeight, gecen=performance.now()-yenileBasi;
Array.from(document.querySelectorAll("#wordCards .card")).filter(function(e){ return !e.classList.contains("joker"); }).forEach(function(e){
let r=kutu(e);
insin(e,(r.bottom+20)/uiK,Math.max(0,300+(1-r.top/h)*550+ras(110)-gecen),620);
});
return new Promise(function(bitti){
sonra(function(){ inis=false; bitti(); },Math.max(0,1250-gecen));
});
}

/* ---------- ☰ menüsü (mesaj satırının solunda) ----------
   Sağa ve aşağı, harflerin üstüne açılır. Dışına dokunmak yalnız menüyü kapatır: dokunuşun tamamı (basma, bırakma, tıklama)
   perdede kalır, alttaki harfe, düğmeye, tabloya ya da reklama geçmez. Açılınca geçmişe bir kayıt eklenir: geri tuşu önce
   menüyü kapatır (sakinMenuGeri); başka yolla kapanınca o kayıt oyunun kaydına çevrilir (geri alınmaz). */
const MENU_SATIRLARI=[["kat3","Tabloyu hızlı aç"],["kat2","Tabloyu orta aç"],["kat1","Tabloyu düşük aç"],
["puslu","Tabloyu puslu yap"],["net","Tabloyu net yap"],["kapat","Menüyü kapat"]];
let menuDugme=document.createElement("button");
menuDugme.id="sakinMenuDugme";
menuDugme.setAttribute("aria-label","Menü");
menuDugme.innerHTML="<span></span><span></span><span></span>";
document.querySelector("#wordGameContent .word-info-bottom").appendChild(menuDugme);
let perde=document.createElement("div");
perde.id="sakinMenuPerde";
perde.hidden=true;
let anaMenu=document.createElement("div");
anaMenu.id="sakinMenu";
anaMenu.hidden=true;
anaMenu.innerHTML=MENU_SATIRLARI.map(function(a){ return "<button data-m=\""+a[0]+"\">"+a[1]+"</button>"; }).join("");
document.body.append(perde,anaMenu);

function anaMenuCiz(){
anaMenu.querySelectorAll("button").forEach(function(b){
let m=b.dataset.m;
b.classList.toggle("secili",(m==="kat3" && ayar.kat===3) || (m==="kat2" && ayar.kat===2) || (m==="kat1" && ayar.kat===1)
|| (m==="puslu" && ayar.tur!=="net") || (m==="net" && ayar.tur==="net"));
});
}
menuDugme.onclick=function(){
if(!aktif || !d || (d.boya>=100 && !d.bitti) || document.body.classList.contains("sakin-tamam") || bekliyor() || !anaMenu.hidden)return;
anaMenuCiz();
let r=kutu(menuDugme);
anaMenu.style.top=r.bottom+"px";
anaMenu.style.left=r.left+"px";
anaMenu.style.maxWidth=(document.documentElement.clientWidth-2*r.left)+"px";
anaMenu.style.maxHeight=(innerHeight-r.bottom-8)+"px";   // küçük ekranda taşmaz, içi kayar
perde.hidden=false;
anaMenu.hidden=false;
history.pushState({app:true,sakinMenu:true},"","");
};
// geriden: geri tuşuyla ya da ekrandan çıkarken (geçmiş kaydına dokunulmaz)
function anaMenuKapat(geriden){
if(anaMenu.hidden)return false;
anaMenu.hidden=true;
if(!geriden && history.state && history.state.sakinMenu)history.replaceState({app:true},"","");
if(geriden)perde.hidden=true;
return true;
}
// geri tuşu: açık olan Kaydet penceresini ya da ☰ menüsünü kapatır
window.sakinMenuGeri=function(){ return kaydetPencereKapat(true) || anaMenuKapat(true); };
anaMenu.onclick=function(e){
let b=e.target.closest("button");
if(!b)return;
let m=b.dataset.m;
anaMenuKapat(false);
perde.hidden=true;
if(m.indexOf("kat")===0)ayarDegistir("kat",Number(m.slice(3)));
else if(m==="puslu")ayarDegistir("tur","karma");
else if(m==="net")ayarDegistir("tur","net");
};
perdeKur(perde,function(){ anaMenuKapat(false); },function(){ return !anaMenu.hidden; });

// canı biten taşın kopyası dönerek aşağı düşer (oyun taşları yeniden çizse de sürsün diye taşların dışındaki bir kutuda)
function dusur(x){
if(hareketAz)return;
let alan=document.getElementById("wordCards");
if(!olenKutu){
olenKutu=document.createElement("div");
olenKutu.className="word-cards sakin-olenler";
}
oyunEkrani.appendChild(olenKutu);
olenKutu.style.left=alan.offsetLeft+"px";
olenKutu.style.top=alan.offsetTop+"px";
olenKutu.style.width=alan.offsetWidth+"px";
let e=olenKarti(x.e);
e.removeAttribute("data-id");
e.style.left=x.sol+"px";
e.style.top=x.ust+"px";
e.style.width=x.gen+"px";
e.style.height=x.boy+"px";
olenKutu.appendChild(e);
e.animate([{transform:"none"},{transform:"translateY("+((innerHeight-x.r.top+x.r.height)/uiK)+"px) rotate("+(ras(120)-60)+"deg)"}],
{duration:750,easing:"cubic-bezier(.5,-.25,.9,.6)",fill:"forwards"}).onfinish=function(){ e.remove(); };
}

/* ---------- Renk damlaları ---------- */
// kelimenin taşlarından tabloya, açılacak yerin kendi renklerinde damlalar uçar; değdikleri yerden resim açılır
// yerY: resimdeki yüksekliğin (0-1) ekrandaki yeri; kısa ekranda resim üstten ve alttan kırpıldığı için hesaba katılır
function damlat(taslar,sec){
const c=kutu(cerceve),yerY=function(o){ return c.top+Math.min(c.height,Math.max(0,c.height/2+(o-.5)*c.width*MH/MW)); },m=taslar.length,dalgali=m>4,ust=Math.min.apply(null,taslar.map(function(r){ return r.top; })),B=taslar[0].width,l=[];
if(dalgali)for(let k=0,n=[20,32,46,62][Math.min(3,m-5)];k<n;k++)l.push({x:c.left+(k+.5)/n*c.width,y:ust+B*.3+Math.sin(k/n*9.4)*B*.25,gec:k/n*230,b:B*(.1+m*.01+Math.random()*.16)});
else taslar.forEach(function(r){ for(let k=0;k<4;k++)l.push({x:r.left+r.width*(.25+Math.random()*.5),y:r.top+r.height*(.25+Math.random()*.5),gec:Math.random()*130,b:B*(.12+Math.random()*.13)}); });
const sure=DAMLA(m)-(dalgali?230:130);
l.forEach(function(a){
const x=a.x,y=a.y,b=a.b;
const i=sec[ras(Math.max(1,sec.length*(dalgali?.6:.3)|0))],e=document.createElement("i"),X=c.left+(i%MW+.5)/MW*c.width,Y=yerY(((i/MW|0)+.5)/MH),
ox=dalgali?x+(X-x)*.25:(x+X)/2+(Math.random()-.5)*c.width*.35,oy=dalgali?Math.min(y,Y)-(y-Y)*.12+b:(y+Y)/2,
T=function(x,y,s){ return "translate("+(x-b/2)+"px,"+(y-b/2)+"px) scale("+s+")"; };
e.className="sakin-damla";
e.style.cssText="width:"+b+"px;height:"+b+"px;font-size:"+b+"px;background:rgb("+renkler[i*4]+","+renkler[i*4+1]+","+renkler[i*4+2]+")";
document.body.appendChild(e);
e.animate([{transform:T(x,y,.3),easing:"cubic-bezier(.2,.6,.5,1)"},{transform:T(ox,oy,1.25),offset:dalgali?.6:.5,easing:"cubic-bezier(.5,0,.8,.5)"},{transform:T(X,Y,1),opacity:1,offset:.86},{transform:T(X,Y,2.4),opacity:0}],
{duration:sure/.86+60,delay:a.gec,fill:"backwards"}).onfinish=function(){ e.remove(); };
});
for(let k=0;k<2;k++)su(.04,sure/1000+k*.07,DIZI[3+ras(4)]);
if(dalgali){
// halka: 5 ve 6 harfte bir, 7'de iki, 8'de üç; harf arttıkça genişler
const v=DAMLA(m),i=sec[0],b=c.width*(.4+(m-5)*.2),Q="translate("+(c.left+(i%MW)/MW*c.width-b/2)+"px,"+(yerY((i/MW|0)/MH)-b/2)+"px)";
for(let k=0;k<Math.max(1,m-5);k++){
const h=document.createElement("i");
h.className="sakin-halka";
h.style.cssText="width:"+b+"px;height:"+b+"px";
document.body.appendChild(h);
h.animate([{transform:Q+" scale(.05)",opacity:.9},{transform:Q+" scale(1)",opacity:0}],{duration:800,delay:v+k*170,fill:"backwards",easing:"ease-out"}).onfinish=function(){ h.remove(); };
}
}
}

/* ---------- Bitiş ---------- */

function patlat(x,y,n,guc,tam){
if(hareketAz)return;
const r=["#e84118","#44bd32","#0984e3","#e67e22","#8e44ad","#f7c821","#ef5d98"];
for(let k=0;k<n;k++){
const e=document.createElement("i"),b=6+ras(6);
e.className="sakin-kf";
e.style.cssText="width:"+b+"px;height:"+(b*(Math.random()<.5?1:.55))+"px;background:"+r[ras(7)]+";border-radius:"+(Math.random()<.4?"50%":"2px");
document.body.appendChild(e);
const a=tam?-Math.PI/2+(Math.random()-.5)*2.4:-Math.PI/4+(Math.random()-.5)*1.5,u=guc*(.4+Math.random()*.8),X=x+Math.cos(a)*u,Y=y+Math.sin(a)*u,F=tam?innerHeight*.8:guc*.9;
e.animate([{transform:"translate("+x+"px,"+y+"px) rotate(0)",opacity:1,easing:"cubic-bezier(.1,.7,.4,1)"},{transform:"translate("+X+"px,"+Y+"px) rotate("+ras(500)+"deg)",opacity:1,offset:tam?.3:.4,easing:"cubic-bezier(.5,0,.9,.7)"},{transform:"translate("+(X+(Math.random()-.5)*70)+"px,"+(Y+F)+"px) rotate("+(400+ras(800))+"deg)",opacity:0}],
{duration:(tam?2600:900)+ras(700),fill:"both"}).onfinish=function(){ e.remove(); };
}
}

/* Tablo tamamlandı (Kontrol Et'e basıldığı an): parlama, yazı, ses, iki yandan küçük konfeti; damlalar varınca (gec) kalan yerler
   dolar, pus kalkar; 3,5. saniyede (uzun kelimede biraz sonra) taşlar ve düğmeler düşer, büyük konfeti */
function bitir(gec){
d.bitti=true;
resultRecorded=true;
gameActive=false;
document.getElementById("wordMessage").innerHTML="Tablo tamamlandı!";
document.body.classList.add("sakin-tamam");
document.body.style.setProperty("--gecen","0s");
[130.81,196,261.63].forEach(function(f,i){ nota(f,.13,2,i*.02); });
[8,10,12].forEach(function(k,i){ nota(DIZI[k],.09,1.4,.06+i*.08); });
const w=innerWidth,h=innerHeight,hazir=gec+(ayar.tur==="net"?DOLMA:DOLMA+BEKLE+NETLES),tam=Math.max(hazir-gec+1400,hazir+800);
sonra(function(){ [3,5].forEach(function(k,j){ nota(DIZI[k],.12,1.2,j*.14); }); },hazir);
sonra(function(){ if(aktif && d.bitti)sonAc(); },tam);
[[.2,.62,35,.4,0],[.8,.62,35,.4,0],[.05,.95,80,.85,tam],[.95,.95,80,.85,tam],[.5,.75,80,.65,tam+200]].forEach(function(a){
sonra(function(){ patlat(w*a[0],h*a[1],a[2],h*a[3],true); },a[4]);
});
}

// bitiş ekranındaki resim ve hareket katmanı tablonun tam üstünde (tablo yerinden oynamaz)
function sonYeri(){
let k=kutu(cerceve),o=son.querySelector(".on"),y=Math.min(2,devicePixelRatio||1);
let yer="left:"+k.left+"px;top:"+k.top+"px;width:"+k.width+"px;height:"+k.height+"px;border-radius:"+(k.width*.046)+"px;";
o.style.cssText=yer;
canli.style.cssText=yer;
canli.width=Math.round(k.width*y);
canli.height=Math.round(k.width*MH/MW*y);   // resmin tam boyu; ikisi de aynı kırpılır (object-fit)
if(son.classList.contains("hikayeli")){
// Kart resmin hemen altında, düğmeler kartın altında; hepsi köşedeki "Konfeti" yazısının üstünde kalır
let alt=son.querySelector(".sakin-alt"),kart=son.querySelector(".sakin-hikaye");
let ara=k.width*.04,ust=k.top+k.height+ara,sinir=son.querySelector("span").getBoundingClientRect().top-ara*.5;
alt.style.cssText="left:"+k.left+"px;top:"+ust+"px;width:"+k.width+"px;max-height:"+Math.max(0,sinir-ust)+"px;";
kart.classList.remove("kucuk");
if(kart.scrollHeight>kart.clientHeight+1)kart.classList.add("kucuk");
}
}

/* Hikâye yalnız hikâyesi olan tabloda ve oyun dili Türkçeyken (çeviriler sonra) */
function hikayeVar(){
return !!(d && TABLOLAR[d.tablo].hikaye && oyunDili()==="tr");
}

// Bitiş ekranı hikâyeli ya da hikâyesiz kurulur: hikâyeliyse Kaydet ve Kapat kartın altına geçer, değilse eski yerinde
function hikayeHazirla(){
let dugmeler=son.querySelector(".sakin-son-dugmeler"),h=hikayeVar();
son.classList.toggle("hikayeli",h);
if(h){
son.querySelector(".sakin-hikaye b").textContent=TABLOLAR[d.tablo].baslik;
son.querySelector(".sakin-hikaye p").textContent=TABLOLAR[d.tablo].hikaye;
son.querySelector(".sakin-alt").appendChild(dugmeler);
}
else son.appendChild(dugmeler);
}

/* Bitmiş tablo ekranındaki "Hikâyesi": aynı kart, düşme olmadan hemen */
window.sakinHikayeAc=function(){
if(!hikayeVar())return;
son.classList.add("tekrar");
hikayeHazirla();
kaydetDugmeleri();
son.hidden=false;
sonYeri();
canlandir();
};
addEventListener("resize",function(){ if(!son.hidden)sonYeri(); });

// harfler, düğmeler, kutu ve mesaj satırı dönerek düşer, arkadan tablonun kendi renklerinde pus gelir
function sonAc(){
son.classList.remove("tekrar");
hikayeHazirla();
kaydetDugmeleri();
son.hidden=false;
sonYeri();
if(!hareketAz){
let l=Array.from(document.querySelectorAll(GOSTERI_SECICI)).map(function(e){ return {e:e,gec:ras(350)}; }).sort(function(a,b){ return a.gec-b.gec; });
l.forEach(function(a,i){
dusenler.push(a.e.animate([{transform:"none"},{transform:"translateY("+(innerHeight/uiK)+"px) rotate("+(ras(120)-60)+"deg)"}],
{duration:850+ras(350),delay:a.gec,easing:"cubic-bezier(.5,-.25,.9,.6)",fill:"forwards"}));
sonra(function(){ nota(DIZI[Math.min(10,Math.floor(i*11/l.length))],.09,.6); },a.gec+120);
});
}
sonra(function(){ [261.63,392,587.33,659.25,783.99].forEach(function(f,i){ nota(f,.1,2.6,i*.06); }); },1700);
canlandir();
}

/* Gösterinin ortasında çıkış ya da yeni tablo: zamanlayıcılar, uçan parçalar ve düşenler temizlenir, düğmeler yerine döner */
function gosteriTemizle(){
zaman.forEach(clearTimeout);
zaman=[];
dusenler=[];
document.querySelectorAll(GOSTERI_SECICI).forEach(function(e){ e.getAnimations().forEach(function(a){ a.cancel(); }); });
document.querySelectorAll(".sakin-damla,.sakin-halka,.sakin-kf").forEach(function(e){ e.remove(); });
if(olenKutu)olenKutu.innerHTML="";
canliNo++;
son.hidden=true;
son.classList.remove("tekrar");
document.body.classList.remove("sakin-tamam");
inis=false;
tamamKartlari=null;
inecekler=null;
}

/* Biten tabloda resme uygun hafif hareket (TABLOLAR[i].canli) */
const AKCA=[[0,-1],[.18,-.62],[.42,-.72],[.36,-.3],[.72,-.5],[.78,-.3],[1,-.22],[.66,.12],[.72,.3],[.28,.32],[.06,.42]];
function canlandir(){
const no=++canliNo;
if(hareketAz)return;
if(TABLOLAR[d.tablo].canli.t==="yok"){ canli.getContext("2d").clearRect(0,0,canli.width,canli.height); return; }   // hareketsiz tablo
const x=canli.getContext("2d"),A=TABLOLAR[d.tablo].canli,R=Math.random,n=A.t==="kar"?12:A.t==="pirilti"?5:A.t==="kelebek"?1:A.n;
const l=Array.from({length:n},function(){ return {x:R(),y:R(),z:.5+R()*.5,f:R()*6.28,r:R(),a:R()*6.28,s:.6+R()*.8}; });
let once=0;
const yer=function(p){ const a=A.alan[R()<.75?0:1]; p.x=a[0]+R()*(a[2]-a[0]); p.y=a[1]+R()*(a[3]-a[1]); };
if(A.t==="pirilti")l.forEach(yer);
(function kare(z){
if(no!==canliNo || son.hidden)return;
requestAnimationFrame(kare);
if(!z)return;
const dt=Math.min(.05,(z-(once||z))/1000);
once=z;
const t=z/1000,W=canli.width,H=canli.height;
x.clearRect(0,0,W,H);
for(const p of l){
if(A.t==="kar"){
p.y+=dt*.07*p.z*p.s*1.4;p.x+=Math.sin(t*.7+p.f)*dt*.018;if(p.y>1.03){p.y=-.03;p.x=R();}
x.fillStyle="rgba(255,255,255,"+(.55+.4*p.z)+")";x.beginPath();x.arc(p.x*W,p.y*H,W*(.003+.005*p.z*p.r),0,7);x.fill();
}
else if(A.t==="pirilti"){
p.a+=dt*(1.1+p.s);if(p.a>6.283){p.a=0;yer(p);}
const g=Math.max(0,Math.sin(p.a/2))**6,b=W*(.007+.011*p.r)*g;
if(g>.02){
x.fillStyle="rgba("+A.renk+","+(.95*g)+")";x.beginPath();const X=p.x*W,Y=p.y*H;
x.moveTo(X-b*1.6,Y);x.quadraticCurveTo(X,Y,X,Y-b);x.quadraticCurveTo(X,Y,X+b*1.6,Y);x.quadraticCurveTo(X,Y,X,Y+b);x.quadraticCurveTo(X,Y,X-b*1.6,Y);x.fill();
}
}
else if(A.t==="yaprak"){
p.y+=dt*.075*p.s;p.x+=(Math.sin(t*1.1+p.f)*.05+.012)*dt;p.a+=dt*Math.sin(t*.9+p.f)*1.6;if(p.y>1.06){p.y=-.06;p.x=R();}
const b=W*A.b*(.7+.6*p.r);
x.save();x.translate(p.x*W,p.y*H);x.rotate(p.a);x.scale(1,.45+.55*Math.abs(Math.cos(t*1.2+p.f)));x.fillStyle=A.renkler[p.r*A.renkler.length|0];x.beginPath();
if(A.akca){
for(const y of [1,-1])for(const [u,v] of (y>0?AKCA:AKCA.slice().reverse()))x.lineTo(u*y*b,v*b);
x.closePath();x.fill();x.strokeStyle="#7a2a10";x.lineWidth=b*.07;x.beginPath();x.moveTo(0,-b*.45);x.lineTo(0,b*.95);x.stroke();
}
else{ x.moveTo(0,-b);x.quadraticCurveTo(b*.95,-b*.2,0,b);x.quadraticCurveTo(-b*.95,-b*.2,0,-b);x.fill(); }
x.restore();
}
else{
p.a+=dt*.35*p.s;
const X=(.52+.4*Math.sin(p.a+p.f)+.03*Math.sin(t*2.1+p.f))*W,Y=(.5+.24*Math.sin(p.a*1.7+p.f*2)+.025*Math.sin(t*3.3+p.f))*H,b=W*.021*(.8+.4*p.r),k=.25+.75*Math.abs(Math.sin(t*9+p.f));
x.save();x.translate(X,Y);x.rotate(Math.sin(t+p.f)*.5+.3);
for(const y of [-1,1]){
x.save();x.scale(y*k,1);x.fillStyle="#f08a1d";x.strokeStyle="#4a2410";x.lineWidth=b*.14;
x.beginPath();x.ellipse(b*.62,-b*.4,b*.68,b*.5,-.6,0,7);x.fill();x.stroke();
x.beginPath();x.ellipse(b*.48,b*.38,b*.45,b*.38,.6,0,7);x.fill();x.stroke();x.restore();
}
x.fillStyle="#3a1c0c";x.fillRect(-b*.07,-b*.55,b*.14,b*1.15);x.restore();
}
}
})();
}

/* ==========================================================================
   GEÇİCİ DENEME MENÜSÜ (karar verilince bu bölümün tamamı silinir; oyun varsayılan ayarlarla çalışır)
   Oyun sırasında tabloya dokununca açılır. Üstte bilgiler, altında ayarlar (hemen geçerli, telefonda saklanır:
   konfetiSakinAyar), en altta Kapat ve Yeni tablo. Süre yalnız burada görünür; uygulama arka plandayken ve menü
   açıkken saymaz. Bilgiler tablo kaydında (d.ist) durur.
   ========================================================================== */
function ist(){
if(!d.ist)d.ist={sure:0,ara:0,enAra:0,kelime:0,harf:0,yanlis:0,kar:0,yenile:0};
return d.ist;
}

let menu=document.createElement("div");
menu.id="sakinDeneme";
menu.hidden=true;
menu.innerHTML="<div class=\"sd-pencere\"><b>Deneme</b><dl id=\"sdBilgi\"></dl>"
+"<p>Açılma türü</p><div class=\"sd-ayar\" data-a=\"tur\"><button data-v=\"puslu\">Puslu</button><button data-v=\"karma\">Karma</button><button data-v=\"net\">Net</button></div>"
+"<p>Pus görünümü</p><div class=\"sd-ayar\" data-a=\"gorunum\"><button data-v=\"pus\">Kare kare</button><button data-v=\"sade\">Sade</button></div>"
+"<p>Pus oranı <b data-g=\"oran\"></b></p><input type=\"range\" class=\"sd-cubuk\" data-a=\"oran\" min=\"1\" max=\"5\" step=\"1\">"
+"<p>Tablo yüzde kaçta bitsin <b data-g=\"bit\"></b></p><input type=\"range\" class=\"sd-cubuk\" data-a=\"bit\" min=\"50\" max=\"100\" step=\"1\">"
+"<p>Kelimenin açtığı alan (kat) <b data-g=\"kat\"></b></p><input type=\"range\" class=\"sd-cubuk\" data-a=\"kat\" min=\"1\" max=\"4\" step=\"0.25\">"
+"<div class=\"sd-alt\"><button id=\"sdKapat\">Kapat</button><button id=\"sdYeni\">Yeni tablo</button></div></div>";
document.body.appendChild(menu);

let menuStil=document.createElement("style");
menuStil.textContent=
"#sakinDeneme{position:fixed;inset:0;z-index:10060;background:#0f172a99;display:flex;align-items:center;justify-content:center;}"
+"#sakinDeneme[hidden]{display:none;}"
+"#sakinDeneme .sd-pencere{width:min(88vw,24em);max-height:90dvh;overflow-y:auto;box-sizing:border-box;padding:1em 1.1em;border-radius:1em;background:#fff;color:#1e293b;font-size:0.85rem;}"
+"#sakinDeneme dl{display:grid;grid-template-columns:1fr auto;gap:0.25em 1em;margin:0.6em 0 0.4em;}"
+"#sakinDeneme dt{color:#64748b;}#sakinDeneme dd{margin:0;font-weight:800;text-align:right;}"
+"#sakinDeneme p{margin:0.7em 0 0.3em;font-weight:700;}"
+"#sakinDeneme .sd-ayar{display:flex;gap:0.3em;}"
+"#sakinDeneme .sd-ayar button{flex:1;padding:0.45em 0;border-radius:0.5em;background:#e2e8f0;color:#1e293b;font-weight:700;font-size:0.95em;}"
+"#sakinDeneme .sd-ayar button[aria-pressed=true]{background:#0088ff;color:#fff;}"
+"#sakinDeneme .sd-cubuk{display:block;width:100%;margin:0.2em 0 0;accent-color:#0088ff;}"
+"#sakinDeneme p b{color:#0088ff;}"
+"#sakinDeneme .sd-alt{display:flex;gap:0.5em;margin-top:1em;}"
+"#sakinDeneme .sd-alt button{flex:1;padding:0.6em 0;border-radius:0.6em;font-weight:800;font-size:1em;background:#e2e8f0;color:#1e293b;}"
+"#sakinDeneme #sdYeni{background:#44bd32;color:#fff;}";
document.head.appendChild(menuStil);

function sureYazi(sn){ return sn<60 ? sn+" sn" : Math.floor(sn/60)+" dk "+sn%60+" sn"; }

function menuCiz(){
let x=ist();
let satirlar=[
["Tablo","%"+Math.min(100,Math.round(d.boya))],
["Süre",sureYazi(x.sure)],
["Bulunan kelime",x.kelime],
["Ortalama kelime uzunluğu",x.kelime ? (x.harf/x.kelime).toFixed(1).replace(".",",") : "-"],
["İki kelime arası en uzun",sureYazi(Math.max(x.enAra,x.ara))],
["Geçersiz kelime",x.yanlis],
["Karıştıra basma",x.kar],
["Harf yenileme",x.yenile||0]
];
document.getElementById("sdBilgi").innerHTML=satirlar.map(function(a){ return "<dt>"+a[0]+"</dt><dd>"+a[1]+"</dd>"; }).join("");
menu.querySelectorAll(".sd-ayar").forEach(function(g){
g.querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-pressed",b.dataset.v===String(ayar[g.dataset.a])); });
});
menu.querySelectorAll(".sd-cubuk").forEach(function(c){ c.value=ayar[c.dataset.a]; });
menu.querySelector("[data-g=oran]").textContent=ayar.oran;
menu.querySelector("[data-g=bit]").textContent=ayar.bit>=100 ? "%100" : "%"+ayar.bit+"-"+Math.min(100,ayar.bit+5);
menu.querySelector("[data-g=kat]").textContent=String(ayar.kat).replace(".",",");
}

cerceve.addEventListener("click",function(){
if(!aktif || !d)return;
menuCiz();
menu.hidden=false;
});
document.getElementById("sdKapat").onclick=function(){ menu.hidden=true; };
document.getElementById("sdYeni").onclick=function(){
menu.hidden=true;
sakinYeniTablo();
};
menu.querySelectorAll(".sd-ayar").forEach(function(g){
g.onclick=function(e){
let b=e.target.closest("button");
if(!b)return;
let v=b.dataset.v;
ayarDegistir(g.dataset.a,isNaN(v) ? v : Number(v));
menuCiz();
};
});
menu.querySelectorAll(".sd-cubuk").forEach(function(c){
c.oninput=function(){
ayarDegistir(c.dataset.a,Number(c.value));
menuCiz();
};
});

// Süre: mod açık, tablo bitmemiş, uygulama önde ve menü kapalıyken sayar
setInterval(function(){
if(!aktif || !d || d.bitti || document.hidden || !menu.hidden)return;
let x=ist();
x.sure++;
x.ara++;
},1000);

// Kelime sayımları
let menuEskiCheckWord=window.checkWord;
window.checkWord=function(){
if(!aktif || !d || d.bitti || resultRecorded || !wordSequence.length)return menuEskiCheckWord.apply(this,arguments);
let kelime=wordSequence.map(function(q){ return q.value; }).join("");
let onceki=wordFound.size, zaten=wordFound.has(kelime);
menuEskiCheckWord.apply(this,arguments);
if(wordSequence.length)return;   // yeni harf bekleniyor; kontrol sonra yeniden çağrılır
let x=ist();
if(wordFound.size>onceki){
x.kelime++;
x.harf+=kelime.length;
x.enAra=Math.max(x.enAra,x.ara);
x.ara=0;
}
else if(!zaten)x.yanlis++;
};

let menuEskiShuffle=window.shuffleWordTiles;
window.shuffleWordTiles=function(){
if(aktif && d && !resultRecorded)ist().kar++;
return menuEskiShuffle.apply(this,arguments);
};

let menuEskiHide=window.hideAllScreens;
window.hideAllScreens=function(){
menu.hidden=true;
return menuEskiHide.apply(this,arguments);
};

/* ===== Deneme menüsü sonu ===== */

// Harfler hazırlanırken oyun düğmeleri ve taşlar bir şey yapmaz (en dıştaki sarmal; öteki oyunlarda bekliyor() hep yanlış)
["checkWord","wordUndo","shuffleWordTiles","tapWordTile","startWordTileDrag"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(bekliyor())return;
return eski.apply(this,arguments);
};
});

})();
