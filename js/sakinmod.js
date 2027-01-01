/* ==========================================================================
   GİZLİ TABLO (dosya, kayıt ve işlev adlarında eski adıyla "sakin"): süre, puan ve rakip yok.
   Oyuncu kelime buldukça boş tuvalde gizli bir tablo parça parça açılır.
   Giriş ana sayfadaki Gizli Tablo kartı; bu dosya karta ilk dokunuşta yüklenir (app.js sakinKartAc).
   Açılan yerler hep net görünür. Her kelime, harf sayısına göre tablonun ALAN_ORANI × kat yüzdesini açar; tablo, seçilen
   aralıkta (varsayılan %70–75) tabloya özel rastgele bir yüzdeye ulaşınca o kelimeyle tamamlanır.
   Bu modda jokerin canı yok: hiç bitmez; jokerli kelime 2 harften itibaren geçerli.

   Oyun ekranı, harfler ve kurallar oyunun kendisinden: harfler düellonun motoruyla (tur.js motorKur, shared/oyun.js),
   tohum telefonda, zorluk 0–30. Taşlar, kutu, düğmeler, joker klavyesi ve mesajlar oyundaki gibi; taşların inmesi, renk damlaları, bitiş gösterisi ve sesler bu dosyada.
   Bu dosya oyunun işlevlerini dışarıdan sarar; bu modda süre, puan gösterimi ve oyun sonu kaydı çalışmaz.
   Tablo galeriden (bu dosyanın sonundaki GALERİ) resmin id'siyle seçilir. Yarım tablo saklanmaz: oyundan çıkınca ya da uygulama
   kapanınca sıfırlanır (uygulama arka plana geçip dönünce yerinde durur). Telefonda yalnız bitirilen resimler (id ve zaman,
   konfetiSakinBitenler) ve sunucudan son alınan galeri listesi (konfetiSakinGaleri, ana sayfa kartı da bunu okur) saklanır.
   Yeni gelen harf düellonun harf sırasından (HarfSirasi) seçilir; tıkanma kuralı eklenecekse yeri sakinMotorHazir().
   ========================================================================== */
(function(){

// Kelimenin açtığı alan, 1 katta tablonun yüzdesi olarak (harf sayısına göre; oyunun puan tablosundan bağımsız)
const ALAN_ORANI={2:.75,3:1.25,4:2,5:3.25,6:4.25,7:5,8:6};
// Ayarlar (deneme menüsünden değiştirilebilir): bitiş aralığının başı (+0–5), açılan alanın katı
const ayar={bit:70,kat:2};
try{ Object.assign(ayar,JSON.parse(localStorage.getItem("konfetiSakinAyar")||"{}")); }catch(e){}
/* Uygulamadaki 30 tablo (sunucudaki gömülü resimler): ad (images/sakin/<ad>.webp; küçük -k, puslu -p), sunucudaki id ve gün
   (sunucuya ulaşılamazsa galeri bunlarla açılır), canli (bitince resimdeki hafif hareket; alan: [x1,y1,x2,y2] resme oranla;
   sunucudan gelen resimler hareketsiz), varsa baslik ve hikaye (Türkçe; yalnız sunucuya ulaşılamazsa ve oyun dili Türkçeyse). */
const TABLOLAR=[
{ad:"koy",id:"rxf08muzz7gkiic8",gun:"2026-11-30",canli:{t:"pirilti",renk:"255,226,150",alan:[[0.77,0.42,0.99,0.5],[0.93,0.55,0.99,0.74]]}},
{ad:"balkon",id:"bduggrnaq5meupu0",gun:"2026-12-01",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"sonbahar",id:"z3iukx76ipic4cks",gun:"2026-12-02",canli:{t:"yaprak",renkler:["#e8501c","#f28a1c","#d9301a","#f7b52b"],n:4,b:0.034,akca:1}},
{ad:"kar",id:"ii8k7scvb02ghlnq",gun:"2026-12-03",canli:{t:"kar"}},
{ad:"lavanta",id:"piiouku4gz7fslyz",gun:"2026-12-04",canli:{t:"kelebek"}},
{ad:"gol",id:"krdc7h91t72tf7ko",gun:"2026-12-05",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.5,0.36,0.76,0.46],[0.5,0.46,0.72,0.62]]}},
{ad:"tramvay",id:"m867e6jh9tli403v",gun:"2026-12-06",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"pazar",id:"tisi394z1xrd0djf",gun:"2026-12-07",canli:{t:"yaprak",renkler:["#f06fb4","#e84a9c","#f79acb"],n:3,b:0.021}},
{ad:"meksika",id:"9dek42nczuh2fnxy",gun:"2026-12-08",canli:{t:"yok"},
baslik:"Avluda Sabah",
hikaye:"Yer: Oaxaca, Meksika\nEski Meksika evlerinde hayat avluda geçer. Kalın duvarlar ve gölgeli veranda."},
{ad:"japonya",id:"rc11z6n6dgti8arh",gun:"2026-12-09",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.34,0.52,0.54,0.59],[0.34,0.52,0.54,0.59]]},
baslik:"Bahçeye Açılan Oda",
hikaye:"Yer: Japonya\nGeleneksel Japon evlerinde kâğıt kapılar kenara kayar, oda bahçeyle birleşir."},
{ad:"hollanda",id:"m8169us4f2rsyvhv",gun:"2026-12-10",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.08,0.82,0.4,0.95],[0.46,0.72,0.7,0.8]]},
baslik:"Yolu Olmayan Köy",
hikaye:"Yer: Giethoorn, Hollanda\nBu köyün eski kısmında araba yolu yoktur. Evler küçük adaların üstündedir. Köylüler yakacak turba çıkarmak ve taşımak için kanallar kazmış, sonra her işlerini tekneyle görmüş."},
{ad:"isvicre",id:"aqxc2cv9iyfhl5y7",gun:"2026-12-11",canli:{t:"kelebek"}},
{ad:"kore",id:"wmxkm4c3rzq7vwn0",gun:"2026-12-12",canli:{t:"yok"}},
{ad:"italya",id:"twhp7v8be8z3151b",gun:"2026-12-13",canli:{t:"yok"},
baslik:"Güneşlenen Kemanlar",
hikaye:"Yer: Cremona, İtalya\nCremona yüzyıllardır keman ustalarının şehridir. Ünlü usta Stradivari'nin de kemanlarını evinin çatısındaki terasta, güneşte kuruttuğu anlatılır."},
{ad:"penguen",id:"rol6zt4rbbpx37d4",gun:"2026-12-14",canli:{t:"yok"}},
{ad:"vietnam",id:"xr3axqtcxzypx9jd",gun:"2026-12-15",canli:{t:"yok"},
baslik:"Güneşte Pirinç Yufkası",
hikaye:"Yer: Vietnam\nVietnam böreklerinin incecik yufkası pirinçten yapılır. Yufkalar bambu tepsilere tek tek serilir ve güneşte kurutulur."},
{ad:"kanada",id:"oypuz1pvaz78f6q4",gun:"2026-12-16",canli:{t:"yok"},
baslik:"Ağaçtan Gelen Şurup",
hikaye:"Yer: Quebec, Kanada\nKış biterken gece ayaz, gündüz güneş olunca akçaağaçların özsuyu akmaya başlar. Kovalarda damla damla biriken özsu kulübede kaynatılır. Bir litre şurup için yaklaşık kırk litre özsu gerekir."},
{ad:"misir",id:"7px5s70wrjr9bfoe",gun:"2026-12-17",canli:{t:"pirilti",renk:"255,255,255",alan:[[0.05,0.51,0.3,0.58],[0.36,0.78,0.6,0.9]]},
baslik:"Rüzgârla Git, Akıntıyla Dön",
hikaye:"Yer: Asvan, Mısır\nNil kuzeye akar, rüzgâr ise çoğunlukla güneye eser. Bu yüzden yelkenliler binlerce yıldır güneye rüzgârla, kuzeye akıntıyla gider."},
{ad:"izlanda",id:"27r7sz2a7c0smlx1",gun:"2026-12-18",canli:{t:"yok"}},
{ad:"kizak",id:"we1js54yeennbdec",gun:"2026-12-19",canli:{t:"yok"}},
{ad:"dut",id:"chpltdgjl41ojl8d",gun:"2026-12-20",canli:{t:"yok"}},
{ad:"hali",id:"ftigav8vg03mriz0",gun:"2026-12-21",canli:{t:"yok"}},
{ad:"yastik",id:"wvu40hy1b37wz0hr",gun:"2026-12-22",canli:{t:"yok"}},
{ad:"bencildev",id:"gr0j83lop5e7bf6h",gun:"2026-12-23",canli:{t:"yok"},
baslik:"Bencil Dev",
hikaye:"Oscar Wilde'ın Bencil Dev öyküsünden. Bir devin bahçesine yıllardır bahar gelmez. Çünkü orada oynayan çocukları kovmuş, etrafına da yüksek bir duvar örmüştür. Bir sabah çocuklar duvardaki delikten gizlice girer, ağaçlar çiçek açar. Yalnız bir taraf hâlâ kıştır."},
{ad:"mutluprens",id:"64uji06sd4hymqk3",gun:"2026-12-24",canli:{t:"yok"},
baslik:"Mutlu Prens",
hikaye:"Altın kaplı heykelin üstü yavaş yavaş soyuluyor. Çünkü prens, yüksek sütunundan şehirdeki bütün yoksulları görüyor ama yerinden kıpırdayamıyor. Altınlarını tek tek küçük kırlangıca verip onlara yolluyor."},
{ad:"heidi",id:"z3tent4apucnvazd",gun:"2026-12-25",canli:{t:"yok"},
baslik:"Heidi",
hikaye:"Dağlardan büyük şehre getirilen Heidi, sofradaki yumuşak ekmekleri gizlice dolabında biriktiriyor. Çünkü dağda, sert ekmeği çiğneyemeyen bir büyükanne var. Heidi bir gün geri dönüp ekmekleri ona götürecek."},
{ad:"martineden",id:"brbxrzovuhztb1yc",gun:"2026-12-26",canli:{t:"yok"},
baslik:"Martin Eden",
hikaye:"Jack London'ın Martin Eden romanından. Burası Martin'in küçücük pansiyon odası. Yatağın üstünde tavana asılı bir bisiklet, aynanın kenarlarında kelime listeleri var. Çünkü okula pek gidememiş bu genç denizci, yazar olmaya karar vermiştir. Tıraş olurken, yemek yaparken bile yeni kelimeler ezberler. Yazdıkları ise bir bir geri gelmektedir."},
{ad:"sonada",id:"k7wkz03w360yjeh4",gun:"2026-12-27",canli:{t:"yok"},
baslik:"Son Ada",
hikaye:"Bu resim, Zülfü Livaneli'nin Son Ada romanından esinlendi. Emekli bir general, adada martılara savaş açmış, yumurtalarını kırdırıyordu. Bakkalın sessiz oğlu ise yumurtaları gizlice kümese taşıdı, tavukların altına koydu. Yavrular büyüdü. Bir gün gökyüzüne karıştıklarında, dünyanın en mutlu çocuğu oydu."},
{ad:"tomsawyer",id:"g4udfhlflabjxtsk",gun:"2026-12-28",canli:{t:"yok"},
baslik:"Tom Sawyer",
hikaye:"Çiti boyama cezası aslında Tom'un. Ama o gölgede elma yiyor, arkadaşları ise boyamak için sıraya girmiş. Üstelik sıra gelsin diye ona elmalarını, uçurtmalarını, bilyelerini veriyorlar. Çünkü Tom bu işi öyle keyifle yapıyormuş gibi göstermiştir ki herkes onu bir ceza değil, kaçırılmayacak bir eğlence sanır."},
{ad:"sonyaprak",id:"aawt7j0kvx7rooud",gun:"2026-12-29",canli:{t:"yok"},
baslik:"Son Yaprak",
hikaye:"Yaşlı bir ressam, soğuk bir gecede duvara tek bir yaprak çiziyor. Çünkü karşı evde yatan hasta genç kız, sarmaşığın son yaprağı düşünce kendisinin de öleceğine inanmıştır. Sabah perde açılır. Bütün gece rüzgâr esmiştir, ama yaprak hâlâ yerindedir."},
];
// Resmin dosyası: ek "" büyük, "-k" küçük, "-p" puslu
function resimAdresi(t,ek){ return t.gomulu ? "images/sakin/"+t.gomulu+(ek||"")+".webp" : SUNUCU_ADRESI+"/resim/"+t.dosya+(ek||"-b")+".webp"; }
const gomuluTablo=function(t){ return t.gomulu && TABLOLAR.find(function(x){ return x.ad===t.gomulu; }); };
const ras=function(n){ return Math.floor(Math.random()*n); };
const hareketAz=matchMedia("(prefers-reduced-motion: reduce)").matches;

let aktif=false;   // şu anki oyun sakin mod mu
let modAcik=false; // mod açıldı (kurulurken de); ikinci açılış yapılmaz
let d=null;        // tablo durumu: {t: galerideki resim, yazi: {ad, hikaye}, dil, tohum, zorluk, sinir, boya, bitti, kaydedildi}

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
+"<div class=\"sakin-sosyal\"><button class=\"sakin-begen\" aria-label=\"Beğen\"><svg viewBox=\"0 0 24 24\"><path d=\"M12 20.5s-7.6-4.6-9.5-9.3C1 7.6 3.3 4 6.9 4c2.1 0 3.6 1.2 5.1 3 1.5-1.8 3-3 5.1-3 3.6 0 5.9 3.6 4.4 7.2-1.9 4.7-9.5 9.3-9.5 9.3z\"/></svg><span></span></button>"
+"<button class=\"sakin-yorum\" aria-label=\"Yorumlar\"><svg viewBox=\"0 0 24 24\"><path d=\"M4.5 4.5h15a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H10l-5 4v-4h-.5A1.5 1.5 0 0 1 3 16V6a1.5 1.5 0 0 1 1.5-1.5z\"/></svg><span></span></button></div>"
+"<div class=\"sakin-alt\"><div class=\"sakin-hikaye\"><b></b><p></p></div></div>"
+"<div class=\"sakin-son-dugmeler\"><button class=\"sakin-kaydet\" onclick=\"sakinKaydet()\">Kaydet</button>"
+"<button class=\"sakin-kapat\" onclick=\"sakinKapat()\">Kapat</button></div>";

document.body.appendChild(son);

// Kutudaki "Harf seçiniz", mesajlar ve "Yükleniyor..." yazısının boyu; oyuncunun yazdığı kelimenin boyu (--oyun-g katı).
// Kutunun ölçüleri (em ile) kutunun kendi yazı boyuna bağlı kalır, değişmez.
const KUTU_YAZI=0.053, KUTU_KELIME=0.066;
let stil=document.createElement("style");
stil.textContent=
"#sakinTablo{display:none;}"
/* Resim (eni --sakin-en, boyu 0.776 katı: 5:4 resmin üstünden ve altından toplam %3 kırpılır) üstte; kutu, harfler ve düğmeler öteki
   oyunlarla aynı yerde (--harf-alt). Kısa ekranda önce alttaki boşluk, sonra resmin boyu azalır. */
+"body.sakin-mod #wordGameContent:not([style*=\"none\"]){--sakin-en:min(calc(var(--oyun-g) * 1.0625),calc(94.4vw / var(--k)));height:calc((100dvh - var(--ust-alan)) / var(--k) - 35px - env(safe-area-inset-bottom, 0px) / var(--k));}"
+"body.sakin-mod #wordGameContent::after{margin-top:0;min-height:0;flex:0 1000 max(0px, calc(var(--harf-alt) + var(--oyun-g) * 0.012 - 35px - env(safe-area-inset-bottom, 0px) / var(--k)));}"
+"body.sakin-mod #wordGameContent > *{flex:none;}"
+"#sakinJokerAlt{display:none;}"
+"body.sakin-mod #sakinJokerAlt{display:flex;justify-content:center;margin-top:1.6em;}"
+"#sakinJokerKapat{padding:0.55em 1.2em;border-radius:0.7em;color:#fff;font-weight:800;font-size:0.9rem;background:#64748b;box-shadow:0 0.2em 0 #475569;}"
+"body.sakin-mod #sakinTablo{display:block;position:relative;flex:0 1 calc(var(--sakin-en) * 0.776);min-height:calc(var(--oyun-g) * 0.12);width:var(--sakin-en);align-self:center;border-radius:calc(var(--sakin-en) * 0.046);overflow:hidden;"
+"background:repeating-linear-gradient(0deg,#b9a98a1c 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#b9a98a1c 0 1px,transparent 1px 3px),#faf6ec;box-shadow:0 calc(var(--oyun-g) * 0.01) calc(var(--oyun-g) * 0.04) #203a6630;}"
+"body.sakin-mod #wordCards .card.joker .tile-life{display:none !important;}"
+"#sakinKopyala{display:none;}"
+"body.sakin-mod #sakinKopyala{display:block;position:absolute;left:50%;transform:translateX(-50%);top:calc(100% + 40dvh);margin:0 0 2em;padding:0.4em 0.9em;border-radius:0.6em;background:#1e293b;color:#fff;font-size:0.75rem;font-weight:700;opacity:.85;}"
+"#sakinTablo canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}"
+"body.sakin-mod #wordInfoPanel,body.sakin-mod .word-info-bottom > div,body.sakin-mod #wordGameContent .btn-row,body.sakin-mod #wordsBox,body.sakin-mod #harfLogBtn{display:none !important;}"
/* Mesaj satırı yok: ☰, yenile ve bitiş düğmelerinin satırı kutunun satırına biner (kutu ikisinin arasında, daralmış) */
+"body.sakin-mod #wordGameContent > .word-info{margin:auto 0 calc(var(--oyun-g) * -0.1625);gap:0;width:100%;}"
+"body.sakin-mod .word-info-bottom{display:flex !important;align-items:center;margin-top:0 !important;width:100%;}"
+"body.sakin-mod #wordMessage{display:none !important;}"
+"#sakinSon{position:fixed;inset:0;z-index:10050;overflow:hidden;}"
+"#sakinSon .orta{position:absolute;inset:0;overflow:hidden;animation:sakinBelir 1.2s .45s ease backwards;}"
+"#sakinSon[hidden]{display:none;}"
+"#sakinSon .arka{position:absolute;inset:-22%;width:144%;height:144%;object-fit:cover;filter:blur(7vw) brightness(.85);}"
+"#sakinSon .on{position:absolute;object-fit:cover;box-shadow:0 .4em 1.6em #0006;}"
+"#sakinCanli{position:absolute;object-fit:cover;pointer-events:none;animation:sakinBelir 1.5s 1s ease backwards;}"
+"@keyframes sakinBelir{from{opacity:0;}}"
+"#sakinSon > span{position:absolute;right:4vw;bottom:calc(env(safe-area-inset-bottom) + 1.5vh);color:#ffffffd9;font-weight:800;font-size:0.9rem;letter-spacing:.06em;animation:sakinBelir 1.1s ease;}"
// Kaydet ve Kapat: eş genişlikte, birlikte ortalı (ölçüler --u: 360 genişlikte 1 birim; yeri sonYeri'nde)
+"#sakinSon .sakin-son-dugmeler{position:absolute;left:0;right:0;display:flex;align-items:center;justify-content:center;gap:calc(var(--u) * 16);animation:sakinCik .5s 2s ease backwards;}"
+"#sakinSon .sakin-son-dugmeler button{width:calc(var(--u) * 100);height:calc(var(--u) * 38);padding:0;border-radius:calc(var(--u) * 12);font-weight:800;font-size:calc(var(--u) * 16);color:#fff;}"
+"#sakinSon .sakin-kaydet{background:#44bd32;box-shadow:0 .2em 0 #2f8a22;}"
+"#sakinSon .sakin-kapat{background:#ffffff2e;box-shadow:0 .2em 0 #00000040;}"
// galeriden açılınca alttan kayarak gelir; kapanırken (ikisinde de) aşağı kayar
+"#sakinSon.gor{animation:sakinGel .3s ease;}#sakinSon.kapaniyor{animation:sakinGit .3s ease forwards;}"
+"@keyframes sakinGel{from{transform:translateY(100%);}}@keyframes sakinGit{to{transform:translateY(100%);}}"
+"body.sakin-kaydet-yok .sakin-kaydet{display:none !important;}"
+"body.sakin-mod .word-info-bottom{height:calc(var(--oyun-g) * 0.1625);}"
// kutu 0.144 boyunda; üstünde ve altında 0.009375 (harfler yerinden oynamaz: kutu bölgesi yine 0.2), ☰ ile yenilenin arasında
+"body.sakin-mod #wordOperation{box-sizing:border-box;height:calc(var(--oyun-g) * 0.144);min-height:0;padding-top:0;padding-bottom:0;margin:calc(var(--oyun-g) * 0.009375) calc(var(--oyun-g) * 0.155) calc(var(--oyun-g) * 0.046875);white-space:nowrap;}"
// mesaj tek satır, mesaj boyunda (sığmazsa kutuMesajiYaz küçültür); yazılan kelime (joker harfi dahil) KUTU_KELIME boyunda
+"body.sakin-mod #wordOperation .sakin-kelime{font-size:calc(var(--oyun-g) * "+KUTU_KELIME+");}"
+"body.sakin-mod #wordOperation .sakin-mesaj{font-size:calc(var(--oyun-g) * "+KUTU_YAZI+");letter-spacing:normal;}"
+"body.sakin-mod #wordCards{margin-top:0;}"
+"#sakinMenuDugme,#sakinYenileDugme{display:none;}"
+"body.sakin-mod .word-info-bottom{position:relative;}"
+"body.sakin-mod #sakinMenuDugme,body.sakin-mod #sakinYenileDugme{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:calc(var(--oyun-g) * 0.011);position:absolute;left:0;top:0;width:calc(var(--oyun-g) * 0.155);height:100%;margin:0;padding:0;border:none;background:none;box-shadow:none;}"
+"#sakinMenuDugme span{display:block;width:calc(var(--oyun-g) * 0.06);height:calc(var(--oyun-g) * 0.009);border-radius:9em;background:#475569;}"
+"body.sakin-mod #sakinYenileDugme{left:auto;right:0;color:#0088ff;}"
+"#sakinYenileDugme svg{display:block;width:calc(var(--oyun-g) * 0.097);height:calc(var(--oyun-g) * 0.097);}"
+"body.sakin-tamam #sakinMenuDugme,body.sakin-tamam #sakinYenileDugme{display:none !important;}"
+"#sakinMenuPerde{position:fixed;inset:0;z-index:100001;}"
+"#sakinMenuPerde[hidden],#sakinMenu[hidden]{display:none;}"
+"#sakinMenu{position:fixed;z-index:100002;display:flex;flex-direction:column;overflow-y:auto;box-sizing:border-box;padding:0.35em;border-radius:0.8em;background:#fff;box-shadow:0 0.3em 1.2em #0f172a40;font-size:calc(var(--k) * 0.8rem);}"
+"#sakinMenu button{display:flex;justify-content:space-between;align-items:center;gap:1.2em;margin:0;padding:0.7em 0.8em;border:none;border-radius:0.55em;background:none;box-shadow:none;color:#1e293b;font-weight:700;font-size:1em;text-align:left;white-space:nowrap;}"
+"#sakinMenu button[data-m=kapat]{border-top:0.08em solid #e2e8f0;border-radius:0;}"
+"#sakinMenu button.secili{color:#0088ff;}"
+"#sakinMenu button.secili::after{content:'✓';}"
/* "Yükleniyor..." kutunun içinde; ☰ ve yenile görünmez (kaldırmak için bu iki satır silinir) */
+"body.sakin-yukleniyor .word-info-bottom > *,body.sakin-yukleniyor #wordOperation > *,body.sakin-yukleniyor #wordGameContent .bottom-buttons{visibility:hidden !important;}"
// harfler hazırlanırken kutu görünmez (harflerle birlikte gelir); yerinde yalnız soluk, küçük, ince "Yükleniyor..."
+"body.sakin-yukleniyor #wordOperation{position:relative;color:transparent;background:none !important;border-color:transparent !important;box-shadow:none !important;}"
+"body.sakin-yukleniyor #wordOperation::after{content:'Yükleniyor...';position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:calc(var(--oyun-g) * 0.042);font-weight:400;letter-spacing:normal;color:#a3adbd;}"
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
/* Hikâye: resmin altında yarı saydam açık kart; düşme bitince belirir, Kaydet ve Kapat 1 sn sonra gelir (hep oyundaki alt düğmelerin hizasında).
   Sığmazsa yazı küçülür (kucuk), yine sığmazsa kartın içi kayar. tekrar: galeriden açıldı (beklemeden belirir). */
+"#sakinSon .sakin-alt{position:absolute;display:none;flex-direction:column;}"
+"#sakinSon.hikayeli .sakin-alt{display:flex;}"
+"#sakinSon .sakin-hikaye{flex:0 1 auto;min-height:0;overflow-y:auto;width:100%;box-sizing:border-box;padding:calc(var(--k) * 0.9rem) calc(var(--k) * 1.05rem);border-radius:calc(var(--k) * 0.85rem);background:#fffdf6e0;color:#2b2118;box-shadow:0 .3em 1.2em #0004;animation:sakinCik .8s 1.6s ease backwards;}"
+"#sakinSon .sakin-hikaye b{display:block;margin-bottom:.35em;font-size:calc(var(--k) * 1.05rem);font-weight:800;}"
+"#sakinSon .sakin-hikaye p{margin:0;font-size:calc(var(--k) * 0.92rem);line-height:1.45;font-weight:600;white-space:pre-line;}"
+"#sakinSon .sakin-hikaye.kucuk b{font-size:calc(var(--k) * 0.95rem);}"
+"#sakinSon .sakin-hikaye.kucuk p{font-size:calc(var(--k) * 0.8rem);line-height:1.38;}"
+"#sakinSon.hikayeli .sakin-son-dugmeler{animation:sakinCik .5s 2.6s ease backwards;}"
+"#sakinSon.tekrar .sakin-hikaye,#sakinSon.tekrar .sakin-son-dugmeler{animation:sakinCik .4s ease backwards;}"
// Beğeni ve yorum: alttaki düğme sırasının hemen üstünde ortada iki eş krem beyaz hap (yeri ve boyu sonYeri'nde).
// Kalp kırmızı çizgili ve boş, beğenilmişse dolu; balon dolu mavi; sayı koyu (0 ise yalnız ikon ortada)
+"#sakinSon .sakin-sosyal{position:absolute;display:flex;justify-content:center;align-items:center;gap:.7em;animation:sakinCik .5s 2s ease backwards;}"
+"#sakinSon.tekrar .sakin-sosyal{animation:sakinCik .4s ease backwards;}#sakinSon.tekrar.hikayeli .sakin-sosyal{animation-delay:.25s;}#sakinSon.bekliyor .sakin-sosyal{display:none;}"
+"#sakinSon .sakin-sosyal button{display:flex;align-items:center;justify-content:center;gap:.4em;width:5.4em;height:100%;padding:0;border-radius:9em;background:#fffdf6;box-shadow:0 .15em .6em #0004;font-size:1em;font-weight:800;color:#2b2118;}"
+"#sakinSon .sakin-sosyal span:empty{display:none;}"
+"#sakinSon .sakin-sosyal svg{width:1.45em;height:1.45em;stroke-width:2;stroke-linejoin:round;}"
+"#sakinSon .sakin-begen svg{fill:none;stroke:#e0394a;}#sakinSon .sakin-begen.begendi svg{fill:#e0394a;}"
+"#sakinSon .sakin-yorum svg{fill:#2f80ed;stroke:#2f80ed;}"
// Yorum sayfası: reklam ve isim şeridinin altında; ölçüler --y biriminde (360 genişlikte 1 birim ≈ 1 px). Sohbet duello.js'nin
// sohbetidir (aynı işaretleme); burada balon görünüşü: başkasınınki solda açık gri (üstünde renkli ad), benimki sağda açık mavi
+"#sakinYorum{--y:calc(min(100vw, 560px) / 360);position:fixed;left:0;top:0;width:100%;height:var(--sy-h,100dvh);z-index:10070;box-sizing:border-box;padding-top:var(--ust-alan);background:#eaecf0;animation:sakinGel .3s ease;font-family:Arial,sans-serif;text-align:left;}"
+"#sakinYorum[hidden]{display:none;}#sakinYorum.kapaniyor{animation:sakinGit .3s ease forwards;}"
+"#sakinYorum .sy-ic{height:100%;max-width:calc(var(--y) * 520);margin:0 auto;box-sizing:border-box;padding:calc(var(--y) * 10) calc(var(--y) * 12) calc(var(--y) * 12 + env(safe-area-inset-bottom, 0px));display:flex;flex-direction:column;gap:calc(var(--y) * 10);}"
+"#sakinYorum .sy-ust{display:flex;align-items:center;gap:calc(var(--y) * 10);flex:none;}"
+"#sakinYorum .sy-ust img{width:calc(var(--y) * 56);height:calc(var(--y) * 45);object-fit:cover;border-radius:calc(var(--y) * 8);flex:none;}"
+"#sakinYorum .sy-ust div{flex:1;min-width:0;display:flex;flex-direction:column;gap:calc(var(--y) * 2);}"
+"#sakinYorum .sy-ust b{font-size:calc(var(--y) * 14);color:#1a2b52;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}"
+"#sakinYorum .sy-ust span{font-size:calc(var(--y) * 11);color:#8a94a6;}"
+"#sakinYorum .sy-ust button{flex:none;width:calc(var(--y) * 34);height:calc(var(--y) * 34);padding:0;border-radius:50%;background:none;box-shadow:none;color:#64748b;font-size:calc(var(--y) * 18);}"
+"#sakinYorum .td-chat-card{flex:1;min-height:0;display:flex;flex-direction:column;border-radius:calc(var(--y) * 16);background:#fff;padding:calc(var(--y) * 10);}"
+"#sakinYorum .td-chat-messages{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:calc(var(--y) * 8);font-size:calc(var(--y) * 15);}"
+"#sakinYorum .td-chat-msg{align-self:flex-start;max-width:80%;box-sizing:border-box;padding:calc(var(--y) * 7) calc(var(--y) * 11) calc(var(--y) * 4);border-radius:calc(var(--y) * 14);background:#eef1f5;}"
+"#sakinYorum .td-chat-msg.ben{align-self:flex-end;background:#dcebff;}"
+"#sakinYorum .td-chat-msg > div{overflow-wrap:anywhere;}"
+"#sakinYorum .td-chat-user{display:block;font-weight:700;font-size:calc(var(--y) * 13);margin-bottom:calc(var(--y) * 2);}"
+"#sakinYorum .td-chat-msg.ben .td-chat-user{display:none;}"
+"#sakinYorum .td-chat-text{color:#1e293b;line-height:1.35;}"
+"#sakinYorum .td-chat-time{display:block;text-align:right;font-size:calc(var(--y) * 9);color:#94a3b8;margin-top:calc(var(--y) * 2);}"
+"#sakinYorum .sohbet-bos{margin:auto;font-size:calc(var(--y) * 13) !important;}"
+"#sakinYorum .td-chat-input-container{display:flex;gap:calc(var(--y) * 8);margin-top:calc(var(--y) * 10);flex:none;}"
+"#sakinYorum .td-chat-input{flex:1;min-width:0;height:calc(var(--y) * 40);box-sizing:border-box;padding:0 calc(var(--y) * 14);border:0;border-radius:9em;background:#eef1f5;color:#1e293b;font-size:calc(var(--y) * 15);font-family:inherit;outline:none;}"
+"#sakinYorum .td-chat-input::placeholder{color:#94a3b8;}"
+"#sakinYorum .td-chat-send{flex:none;width:calc(var(--y) * 40);height:calc(var(--y) * 40);padding:0;border-radius:50%;background:#0088ff;box-shadow:none;color:#fff;font-size:calc(var(--y) * 16);}"
// koyu mod
+"body.dark-mode #sakinYorum{background:#1b273d;}body.dark-mode #sakinYorum .sy-ust b{color:#e2e8f0;}"
+"body.dark-mode #sakinYorum .td-chat-card{background:#24344f;}body.dark-mode #sakinYorum .td-chat-msg{background:#33466a;}"
+"body.dark-mode #sakinYorum .td-chat-msg.ben{background:#1e4f8c;}body.dark-mode #sakinYorum .td-chat-text{color:#e8edf5;}"
+"body.dark-mode #sakinYorum .td-chat-input{background:#33466a;color:#e8edf5;}"
+"#sakinSon.tekrar .orta,#sakinSon.tekrar > span{animation:none;}"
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
+"@media (prefers-reduced-motion:reduce){#sakinSon .orta,#sakinSon > span,#sakinCanli,#sakinSon .sakin-son-dugmeler,#sakinSon .sakin-sosyal,#sakinSon .sakin-hikaye,#sakinSon.hikayeli .sakin-son-dugmeler,#sakinSon.tekrar .sakin-hikaye,#sakinSon.tekrar .sakin-son-dugmeler,#sakinSon.tekrar .sakin-sosyal,#sakinSon.tekrar .orta,body.sakin-tamam #sakinTablo,body.sakin-tamam #wordCards .card{animation:none;}}";
document.head.appendChild(stil);

/* ---------- Tablonun açılması: pürüzlü kenarlı suluboya yayılması ----------
   acik: açılmış yerler. gercek: o an görünen açıklık (yayılırken artar). */

const MW=280,MH=224,N=MW*MH;
let tuval=document.getElementById("sakinRenk"), cx=tuval.getContext("2d");
let resim=new Image(), mt=document.createElement("canvas"), mx;
mt.width=MW;
mt.height=MH;
mx=mt.getContext("2d");
let acik=new Uint8Array(N), veri=mx.createImageData(MW,MH), gercek=new Float32Array(N), dalga=[];
// Bitiş (ms): kalan yerler DOLMA sürede dolar. DAMLA: renk damlalarının tabloya varma süresi
// (5 harften başlayarak dalga olur, harf arttıkça büyür); resim damlalar varınca açılmaya başlar.
const DOLMA=975,DAMLA=function(n){ return n<5?450:50+n*100; };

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

/* Açılan yerler resimden */
function ciz(){
katman(cx,gercek,resim);
}

function kare(z){
dalga=dalga.filter(function(w){
if(w.t0===undefined)w.t0=z;
const g=Math.max(0,z-w.t0-w.gec),p=Math.min(1,g/w.sure),e=1-(1-p)**(w.son?1.6:2.4),s=w.r*.22+3,R=e*(w.r+s);
for(let k=0;k<w.n;k++){ const v=(R-w.uz[k])/s; gercek[w.i[k]]=v<0?0:v>1?1:v; }
return p<1;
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

/* Yeni tablo durumu: t resmiyle, yeni harflerle, boş tuval */
function yeniDurum(t,yazi){
d={t:t,yazi:yazi,dil:oyunDili(),tohum:window.KonfetiOyun.yeniTohum(),zorluk:ras(31),sinir:ras(6),boya:0,bitti:false};
acik.fill(0);
gercek.fill(0);
dalga=[];
}

/* Ayar değişir ve telefonda saklanır (☰ menüsü ve deneme menüsü aynı ayarı kullanır); kat sonraki kelimeden itibaren geçerlidir */
function ayarDegistir(a,v){
ayar[a]=v;
try{ localStorage.setItem("konfetiSakinAyar",JSON.stringify(ayar)); }catch(e){}
}

/* Tablonun resmi (sunucudan gelen resim canvas'a çizilip kaydedildiği için CORS izniyle) ve oyun dilindeki yazısı birlikte istenir.
   Yazı gelmezse uygulamadaki tablonun Türkçe yazısı yalnız oyun dili Türkçeyse kullanılır. Resim inmezse sonuç reddedilir. */
function resimGetir(t){
return Promise.all([netResim(t),yaziGetir(t)]);
}
// Yazı (gelmezse uygulamadaki Türkçesi ya da boş; hiç reddedilmez)
function yaziGetir(t){
let yazi=fetch(SUNUCU_ADRESI+"/api/galeri/yazi?id="+t.id+"&dil="+oyunDili()).then(function(y){ return y.ok ? y.json() : null; }).catch(function(){ return null; });
let yerel=gomuluTablo(t);
yazi=Promise.race([yazi,new Promise(function(b){ setTimeout(b,5000,null); })]).then(function(y){
if(y)return {ad:y.ad||"",hikaye:y.hikaye||"",begeni:y.begeni,yorum:y.yorum};
return yerel && oyunDili()==="tr" ? {ad:yerel.baslik||"",hikaye:yerel.hikaye||""} : {ad:"",hikaye:""};
});
return yazi;
}

/* Net resim (CORS izniyle). Bugünün resmi galeri açılınca arkada iner; Oyna'da aynı indirme kullanılır (sürüyorsa beklenir,
   olmadıysa yeniden indirilir). Öteki resimler basınca iner. */
let indirilen=null;   // {id, p}: bugünün resminin indirmesi
const inenler=new Set();   // bu açılışta net resmi inmiş resimler (görünüm doğrudan net resimle açılır)
function netResim(t){
if(indirilen && indirilen.id===t.id)return indirilen.p;
let r=new Image();
r.crossOrigin="anonymous";
r.src=resimAdresi(t);
let p=r.decode().then(function(){ inenler.add(t.id); return r; });
if(liste && t.id===liste.bugunId){
indirilen={id:t.id,p:p};
p.catch(function(){ if(indirilen && indirilen.p===p)indirilen=null; });
}
return p;
}

/* İnen resim tabloya konur */
function tabloAc(r){
resim=r;
son.querySelectorAll("img").forEach(function(e){ e.src=r.src; });
renkHazirla();
ciz();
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

/* ---------- Giriş, yeni tablo, çıkış ---------- */

/* Galeriden: t resmiyle oyun başlar. Oyun ekranı hemen açılır, kutunun yerinde "Yükleniyor..."; resim inmezse
   "Resim açılamadı, tekrar dene" ve gelinen sayfaya dönülür (boş tabloyla başlamaz). */
function oyunAc(t){
if(modAcik)return;
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
hideAllScreens();
document.getElementById("playArea").style.display="block";
modAcik=true;
tabloyaGec(t);
}

/* Galeriden bitirilen resim: oyun sayfası açılmaz; tam ekran görünüm bulunulan sayfanın üstüne alttan kayarak gelir. Net resim
   inene kadar küçük kopyası büyütülmüş durur, net resim gelince yumuşakça yerini alır; inmezse bildirim ve görünüm kapanır.
   Net resim daha önce indiyse geçiş olmaz, görünüm doğrudan net resimle açılır. Bulanık arka plan ve "Konfeti" ekranla birlikte
   tam görünür gelir; geçişte üstteki kopyanın gölgesi yoktur, alttaki net resim çizilmeye hazır olunca kopya kalkar.
   Kaydet ve Kapat hemen görünür; haplar yazı gelene kadar gizli (bekliyor). Yazı resmi beklemez: gelince önce hikâye kartı, hemen
   ardından haplar son yerlerinde belirir (hikâye yoksa haplar resmin altında); net resim sonradan gelince yalnız resim değişir.
   Geçmişe bir kayıt eklenir: Kapat ve geri tuşu görünümü aşağı kaydırarak kapatır (sakinMenuGeri), alttaki sayfa kımıldamaz. */
function gorAc(t){
if(!son.hidden || modAcik)return;
const resimP=netResim(t), yaziP=yaziGetir(t), istek=Promise.all([resimP,yaziP]);
istek.catch(function(){});   // resim inmezse aşağıda (resimP) ele alınır
d={t:t,yazi:{ad:"",hikaye:""},bitti:true,istek:istek};
resim=new Image();   // Kaydet net resim inince çalışır
son.classList.add("gor","tekrar","bekliyor");
const hazir=inenler.has(t.id);
son.querySelectorAll("img").forEach(function(e){ e.src=resimAdresi(t,"-k"); });
if(hazir)son.querySelector(".on").src=resimAdresi(t);
hikayeHazirla();
kaydetDugmeleri();
son.hidden=false;
sonYeri();
canlandir();
history.pushState({app:true,sakinGor:true},"","");
yaziP.then(function(y){
if(!d || d.istek!==istek || son.hidden)return;
d.yazi=y;
hikayeHazirla();
son.classList.remove("bekliyor");
sonYeri();
});
resimP.then(function(r){
if(!d || d.istek!==istek || son.hidden)return;
resim=r;
if(hazir)return;
let o=son.querySelector(".on"), n=o.cloneNode();
n.src=resim.src;
n.style.opacity=0;
n.style.boxShadow="none";
n.style.transition="opacity .5s";
o.after(n);
requestAnimationFrame(function(){ requestAnimationFrame(function(){ n.style.opacity=1; }); });
setTimeout(function(){
o.src=resim.src;
o.decode().catch(function(){}).then(function(){ n.remove(); });
},550);
},function(){
if(!d || d.istek!==istek || son.hidden)return;
showTopNotification("Resim açılamadı, tekrar dene");
history.back();
});
}
function gorKapat(){
if(son.hidden || !son.classList.contains("gor"))return false;
son.classList.add("kapaniyor");
setTimeout(function(){
if(!son.classList.contains("kapaniyor"))return;
son.hidden=true;
son.classList.remove("gor","tekrar","bekliyor","kapaniyor");
canliNo++;
},300);
return true;
}

/* Oyun ekranındayken t resmine geçilir (açılış, deneme menüsündeki "Yeni tablo"). t yoksa (galeri listesi gelmeden bugünün
   resminin Oyna'sı) liste beklenir; liste gelmezse galeriye dönülür, "İnternet yok". */
let acilisNo=0;
function tabloyaGec(t){
gosteriTemizle();
motorBirak();
hazirlik();
const no=++acilisNo;
gercek.fill(0);   // önceki tablo resim inene kadar görünmez
ciz();
(t ? Promise.resolve(t) : listeAl().then(function(){ return bugunku() || Promise.reject(); })).then(function(x){
t=x;
sonOynanan=t.id;
return d && d.t===t ? d.istek : resimGetir(t);
},function(){ throw "liste"; }).then(function(a){
if(no!==acilisNo || !modAcik)return;
yeniDurum(t,a[1]);
d.istek=Promise.resolve(a);
tabloAc(a[0]);
kur();
},function(e){
if(no!==acilisNo || !modAcik)return;
showTopNotification(e==="liste" ? "İnternet yok" : "Resim açılamadı, tekrar dene");
history.back();
});
}

/* Deneme menüsündeki "Yeni tablo": "Rastgele oyna" ile aynı */
window.sakinYeniTablo=function(){ tabloyaGec(rastgeleResim()); };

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
kutuMesaji="";
document.getElementById("showWordsBtn").style.display="none";
document.getElementById("wordsBox").innerHTML="";
document.body.classList.add("sakin-mod","sakin-yukleniyor");
}

/* Harfler hazırlanırken (açılış, yeni tablo, harf yenileme) oyun düğmeleri bir şey yapmaz */
let yenileniyor=false;
function bekliyor(){
return yenileniyor || document.body.classList.contains("sakin-yukleniyor");
}

/* Bu modun motoru bırakılır (eski motor yeni tabloya karışmaz) */
function motorBirak(){
if(aktifMotor && aktifMotor.sakin)aktifMotor=null;
}

/* Düellodaki gibi kurulur (tur.js motorKur): çıkış hakkı yok, sunucuya bağlanmaz.
   Motor hazırlanırken moddan çıkıldıysa ya da yeni tablo açıldıysa bu motor kullanılmaz. */
let kurNo=0;
function kur(){
jokerSinirsiz=true;
jokerEnAz=2;
const no=++kurNo;
motorKur("sakin",0,{dil:d.dil,tohum:d.tohum,acilisTohumu:d.tohum,zorluk:d.zorluk,turnuva:false,hamleler:[],cikisHakki:false,kalanSaniye:0},false).then(function(){
if(no!==kurNo || !modAcik){
aktifMotor=null;
return;
}
aktifMotor.sakin=true;
sakinMotorHazir(aktifMotor);
document.body.classList.remove("sakin-yukleniyor");
yenileniyor=false;
kutuMesaji="";
newGame({motor:true,yeniTur:true,hemen:true});
kutuMesajiYaz();   // newGame "Harf seçiniz"i kutuya doğrudan yazar: bu modda o da küçük ve aralıksız
});
}

/* Bu modda jokerin canı yok: Gizli Tablo açıkken her kelimeden önce jokerin canı
   tükenmeyecek kadar yüksek tutulur; joker hiç bitmez, hep tahtada kalır. Öteki oyunlar etkilenmez (yalnız bu mod açıkken). */
let jokerSinirsiz=false;
const T=window.KonfetiOyun.Tahta.prototype, eskiKelimeYaz=T.kelimeYaz;
T.kelimeYaz=function(){
if(jokerSinirsiz){
this.taslar.forEach(function(t){ if(t.harf===window.KonfetiOyun.JOKER)t.can=1e9; });
this.jokerEnAz=2;   // bu modda jokerli kelime 2 harften itibaren
}
return eskiKelimeYaz.apply(this,arguments);
};

/* Tıkanma kuralı eklenecek yer: yeni harfi seçen düellonun harf sırası (aktifMotor.sira). Şimdilik bir şey yapılmaz. */
function sakinMotorHazir(m){}

/* Çıkış (Android geri tuşu dahil): tablo sıfırlanır, motor kapatılır */
function cik(){
anaMenuKapat(true);
kaydetPencereKapat(true);
gosteriTemizle();
sesSustur();
acilisNo++;
d=null;
modAcik=false;
aktif=false;
jokerSinirsiz=false;
jokerEnAz=5;
// Geri dönüşte oyun sayfası aşağı kayarken görünümü bozulmasın: sınıflar kayma bitince kalkar
let siniflar=function(){ if(!modAcik)document.body.classList.remove("sakin-mod","sakin-yukleniyor"); };
if(document.body.classList.contains("geri-gidiyor"))setTimeout(siniflar,450);
else siniflar();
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
};

/* Kapat: geri tuşuyla aynı (sakinMenuGeri): galeriden açılan görünüm alttaki sayfaya, oyunda bitince açılan görünüm Gizli Tablo
   giriş sayfasına döner (bitmiş tablonun oyun ekranı görünmez) */
window.sakinKapat=function(){ history.back(); };

/* Oyunda bitince açılan görünüm kapanır: oyun ekranı görünmeden giriş sayfası (geçmişteki yeriyle) altta sabit açılır, görünüm aşağı
   kayar. Oyun bir galeri sayfasından açılmıştır (sayfa sırasında giriş sayfası var); takvim ya da tümüden açıldıysa onlar da atlanır. */
function bitisKapat(){
if(son.hidden || son.classList.contains("gor") || !modAcik)return false;
let i=screenNavStack.map(function(e){ return e.id; }).lastIndexOf("sakinGaleriScreen");
let hedef=i<0 ? screenNavStack.pop() : screenNavStack.splice(i)[0];
if(!hedef)return false;
suppressScreenPush=true;
hideAllScreens();   // oyundan çıkılır (cik görünümü gizler; kayarak gitmesi için yeniden gösterilir)
suppressScreenPush=false;
let e=document.getElementById(hedef.id);
e.classList.add("sayfa-sabit");
e.style.display=hedef.display;
document.querySelector(".game").scrollTop=hedef.scrollTop||0;
son.hidden=false;
son.classList.add("kapaniyor");
setTimeout(function(){
if(!son.classList.contains("kapaniyor"))return;
son.hidden=true;
son.classList.remove("kapaniyor");
},300);
return true;
}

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
if(!geriden)kaydiGeriAl("sakinKaydet");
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
let ad="Konfeti-"+(d.t.gomulu||d.t.id)+(aciklamali ? "-hikaye" : "")+"-"+Date.now()+".jpg";
let kaydedildi=function(){
d.kaydedildi=true;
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
let t=tabloYeri();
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
let bSat=sar(d.yazi.ad,bFont), pSat=sar(d.yazi.hikaye,pFont);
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
};

/* ==========================================================================
   GÖSTERİ VE SESLER (yalnız bu modda; süreler, eğriler, sayılar ve notalar Gizli Tablo örneğinden)
   - Açılış ve "Yeni tablo": taşlar yukarıdan düşüp seker, alt sıra önce oturur (oyunun harf dağıtma animasyonunun yerine).
   - Kelime: taşlardan tabloya açılacak yerin renginde damlalar uçar (5–8 harfte dalga ve halka); canı biten taş düşer.
   - Bitiş: altın parlama, kalan yerler dolar; 3,5. saniyede taşlar, düğmeler, kutu ve mesaj satırı düşer,
     tablo yerinde kalır, çevresi tablonun bulanık hâliyle dolar, resimde hafif bir hareket başlar.
   Konum: uçan parçalar zoom'suz body'de, yerleri ekrandaki gerçek konumdan. Eski WebView'de zoom'lu elemanın ölçüsü
   zoom'suz gelir; mod açılınca bir kez ölçülür, gerekiyorsa konumlar --k (uiK) ile çarpılır. Zoom'lu elemanların
   kendi içindeki düşme ve inme mesafeleri uiK'ye bölünür.
   Ses: oyunun ses bağlamı (getAudioCtx), bu modun kendi ses düzeyi düğümünden geçer; çıkışta yalnız bu düğüm susar.
   ========================================================================== */

let zaman=[], inis=false, eskiZoom=false, canliNo=0, olenKutu=null;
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
// düğmelerde çok hafif, yumuşak tık
function tik(){
let c=sesHazir();
if(c)salla(c,"sine",700,700,0,.05,.05,c.currentTime,.008);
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

// Bu modda yanlış ve aynı kelime sesleri örnekteki şiddette; öteki oyunlarda değişmez
const BIP={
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
// Geri al: o anki notadan kalan harf sayısının notasına yumuşakça iner (geri al hepsini siler: ilk nota)
let eskiGeriSesi=playUndoSound;
window.playUndoSound=function(){
if(!aktif)return eskiGeriSesi.apply(this,arguments);
let c=sesHazir();
if(!c)return;
let j=wordSequence.some(function(s){ return s.isJoker; }) ? 1 : 0;
salla(c,"sine",DIZI[Math.min(wordSequence.length+j,12)],DIZI[0],.12,.13,.4,c.currentTime,.008);
};
// Karıştır: KARISTIR_SESI (app.js) notaları art arda
let eskiKaristirSesi=playShuffleSound;
window.playShuffleSound=function(){
if(!aktif)return eskiKaristirSesi.apply(this,arguments);
let c=sesHazir(),k=KARISTIR_SESI;
if(c)k.notalar.forEach(function(f,i){ salla(c,"sine",f,f,0,k.siddet,k.uz,c.currentTime+i*k.ara,k.giris); });
};
// Kelime bulma, kazanma, yeni oyun ve genel tıklama sesleri bu modda çalmaz (yerlerine bu modun sesleri)
["playSuccessSound","playWinSound","playClickSoundNewgame","playClickSoundBack"].forEach(function(ad){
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
// Oyun ekranındaki düğmelerde hafif tık; joker harfi, alttaki üç düğme ve yenile kendi sesiyle
document.addEventListener("click",function(e){
let b=aktif && e.target.closest("#playArea button");
if(b && !b.closest("#wordCards,.bottom-buttons,#miniKeyboard,#sakinYenileDugme"))tik();
});
// Taşlar inerken oyun oynanmaz; seçili harf yokken geri al yalnız hafif tık
["startWordTileDrag","wordUndo","shuffleWordTiles"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(aktif && inis)return;
if(aktif && ad==="wordUndo" && !wordSequence.length)return tik();
return eski.apply(this,arguments);
};
});

/* ---------- Taşların inmesi ve düşmesi ---------- */

// taş yukarıdan iner, hafifçe seker (mesafe: elemanın kendi zoom'lu biriminde). Taş baştan sona tek katmanda kalır
// (katman değişince yazı yeniden çizilip bir an kaybolmasın diye)
function insin(e,mesafe,gec,sure,belir,sessiz){
if(hareketAz)return;
if(!sessiz && e.offsetParent!==null)sonra(function(){ tok(.2); },gec+sure*.62);
e.style.willChange="transform,opacity";
e.animate([
{transform:"translateY("+(-mesafe)+"px)",opacity:belir?0:1,easing:"cubic-bezier(.5,0,.9,.6)"},
{transform:"none",opacity:1,offset:.62,easing:"ease-out"},
{transform:"translateY(-9%)",offset:.8,easing:"ease-in"},
{transform:"none"}
],{duration:sure,delay:gec,fill:"backwards",id:"sakin-inis"});
}

// açılış: alttakiler önce oturur; düğmeler ve kutu satırı (☰ ve yenile dahil) da gelir, yalnız harfler ses çıkarır
function taslarInsin(){
if(hareketAz)return Promise.resolve();
inis=true;
let l=Array.from(document.querySelectorAll(GOSTERI_SECICI)),h=innerHeight;
l.forEach(function(e){
let r=kutu(e);
insin(e,(r.bottom+20)/uiK,(1-r.top/h)*550+ras(110),620,false,!e.classList.contains("card"));
});
return new Promise(function(bitti){
sonra(function(){ inis=false; bitti(); },1150);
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

/* ---------- Harfleri değiştir (kutunun sağındaki yenile düğmesi) ----------
   Tablo ve açılan yerler kalır, harfler yeni tohumla baştan gelir, bulunan kelimeler sıfırlanır. */
let yenilenenler=false;   // harfler yenilendi: yeni harfler dağıtılırken iner
let yenileBasi=0;        // yenileye basılan an (iniş zamanlaması bu andan sayılır)
let jokerAlt=document.createElement("div");
jokerAlt.id="sakinJokerAlt";
jokerAlt.innerHTML="<button id=\"sakinJokerKapat\">Kapat</button>";
document.getElementById("miniKeyboard").after(jokerAlt);
document.getElementById("sakinJokerKapat").onclick=function(){ cancelJokerPick(); };
/* Mesajlar ("KAR buldun!", "PAZ geçersiz" …) harf seçili değilken kutuda "Harf seçiniz" yerine yazar; ilk harfe basınca kalkar.
   "Harf seçiniz" ve mesajlar aynı boyda, tek satır; sığmazsa yalnız o yazı küçülür. Yazılan kelime daha küçük yazıyla. */
let kutuMesaji="";
function kutuMesajiYaz(){
let kutu=document.getElementById("wordOperation");
if(wordSequence.length){
if(!kutu.querySelector(".sakin-kelime"))kutu.innerHTML="<span class=\"sakin-kelime\">"+kutu.innerHTML+"</span>";
return;
}
kutu.innerHTML="<span class=\"sakin-mesaj\"></span>";
let y=kutu.firstChild, st=getComputedStyle(kutu), yer=kutu.clientWidth-parseFloat(st.paddingLeft)-parseFloat(st.paddingRight);
y.textContent=kutuMesaji || "Harf seçiniz";
if(y.offsetWidth>yer)y.style.fontSize="calc(var(--oyun-g) * "+(KUTU_YAZI*yer/y.offsetWidth).toFixed(4)+")";
}
let eskiIslemYazisi=updateWordOperationText;
window.updateWordOperationText=function(){
eskiIslemYazisi.apply(this,arguments);
if(!aktif)return;
if(wordSequence.length)kutuMesaji="";
kutuMesajiYaz();
};
new MutationObserver(function(){
if(!aktif)return;
let t=document.getElementById("wordMessage").textContent.trim();
if(!t || t==="Harflerden kelime türetiniz!")return;
kutuMesaji=t.replace(/ geçerli bir kelime değil\.$/," geçersiz");   // bu modda kısa
kutuMesajiYaz();
}).observe(document.getElementById("wordMessage"),{childList:true,characterData:true,subtree:true});

let yenileDugme=document.createElement("button");
yenileDugme.id="sakinYenileDugme";
yenileDugme.setAttribute("aria-label","Harfleri değiştir");
yenileDugme.innerHTML="<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"3\"><path d=\"M4.1 10.6A8 8 0 0 1 18.1 6.9M19.9 13.4A8 8 0 0 1 5.9 17.1\"/>"
+"<path fill=\"currentColor\" stroke=\"none\" d=\"M21.2 10.6L21.6 4 14.7 9.7zM2.8 13.4L2.4 20 9.3 14.3z\"/></svg>";
oyunEkrani.querySelector(".word-info-bottom").appendChild(yenileDugme);
// Kelimeden hemen sonra oyun taşları yeniden çizene kadar (yarım saniye kadar) beklenir: eski çizim yeni harflere karışmasın
// Basınca ikon bir kez döner (yavaşlayarak durur), alttan üste kayan yumuşak ses
let donus=null;
yenileDugme.onclick=function(){
if(!aktif || !d || d.bitti || bekliyor() || inis || performance.now()<=cizimBitisi)return;
if(donus)donus.cancel();
if(!hareketAz)donus=yenileDugme.firstChild.animate([{transform:"rotate(0)"},{transform:"rotate(360deg)"}],{duration:600,easing:"cubic-bezier(.2,.8,.3,1)"});
let c=sesHazir();
if(c)salla(c,"sine",330,560,.28,.10,.28,c.currentTime,.02);
harfDegistir();
};

function harfDegistir(){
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
ist().yenile=(ist().yenile||0)+1;
kur();
}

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
   menüyü kapatır (sakinMenuGeri); başka yolla kapanınca o kayıt da geri alınır (kaydiGeriAl). */
const MENU_SATIRLARI=[["kat3","Tabloyu hızlı aç"],["kat2","Tabloyu orta aç"],["kat1","Tabloyu düşük aç"],
["kapat","Menüyü kapat"]];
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
b.classList.toggle("secili",(m==="kat3" && ayar.kat===3) || (m==="kat2" && ayar.kat===2) || (m==="kat1" && ayar.kat===1));
});
}
menuDugme.onclick=function(){
if(!aktif || !d || (d.boya>=100 && !d.bitti) || document.body.classList.contains("sakin-tamam") || bekliyor() || inis || !anaMenu.hidden)return;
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
if(!geriden)kaydiGeriAl("sakinMenu");
if(geriden)perde.hidden=true;
return true;
}
// geri tuşu: açık olan Kaydet penceresini ya da ☰ menüsünü kapatır
window.sakinMenuGeri=function(){ return kaydetPencereKapat(true) || anaMenuKapat(true) || yorumKapat() || gorKapat() || bitisKapat(); };
anaMenu.onclick=function(e){
let b=e.target.closest("button");
if(!b)return;
let m=b.dataset.m;
anaMenuKapat(false);
perde.hidden=true;
if(m.indexOf("kat")===0)ayarDegistir("kat",Number(m.slice(3)));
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
   dolar; 3,5. saniyede (uzun kelimede biraz sonra) taşlar ve düğmeler düşer, büyük konfeti */
function bitir(gec){
d.bitti=true;
bitirildi(d.t);
resultRecorded=true;
gameActive=false;
document.getElementById("wordMessage").innerHTML="Tablo tamamlandı!";
document.body.classList.add("sakin-tamam");
document.body.style.setProperty("--gecen","0s");
[130.81,196,261.63].forEach(function(f,i){ nota(f,.13,2,i*.02); });
[8,10,12].forEach(function(k,i){ nota(DIZI[k],.09,1.4,.06+i*.08); });
const w=innerWidth,h=innerHeight,hazir=gec+DOLMA,tam=Math.max(hazir-gec+1400,hazir+800);
sonra(function(){ [3,5].forEach(function(k,j){ nota(DIZI[k],.12,1.2,j*.14); }); },hazir);
sonra(function(){ if(aktif && d.bitti)sonAc(); },tam);
[[.2,.62,35,.4,0],[.8,.62,35,.4,0],[.05,.95,80,.85,tam],[.95,.95,80,.85,tam],[.5,.75,80,.65,tam+200]].forEach(function(a){
sonra(function(){ patlat(w*a[0],h*a[1],a[2],h*a[3],true); },a[4]);
});
}

/* Tam ekran görünümün yerleşimi (oyunda bitince ve galeriden açılınca aynı), ekran genişliğine göre (u: 360 genişlikte 1 birim):
   resim isim şeridinin hemen altında; hikâye kartı resmin 14 birim altında; haplar kartın 15 birim altında (hikâye yoksa resmin
   14 birim altında); Kaydet ve Kapat ekranın altından 52 birim yukarıda sabit. Uzun hikâyede haplar düğmelerin en az 12 birim
   üstünde kalır: kart önce küçülür (kucuk), sonra içi kayar. */
function tabloYeri(){
let W=document.documentElement.clientWidth, w=Math.min(Math.min(W/uiK-40,520)*1.0625*uiK,W*.944);
return {left:(W-w)/2,top:document.getElementById("reklamSerit").getBoundingClientRect().bottom,width:w,height:w*.776};
}
function sonYeri(){
let k=tabloYeri(),o=son.querySelector(".on"),y=Math.min(2,devicePixelRatio||1),u=document.documentElement.clientWidth/360;
let yer="left:"+k.left+"px;top:"+k.top+"px;width:"+k.width+"px;height:"+k.height+"px;border-radius:"+(k.width*.046)+"px;";
o.style.cssText=yer;
canli.style.cssText=yer;
canli.width=Math.round(k.width*y);
canli.height=Math.round(k.width*MH/MW*y);   // resmin tam boyu; ikisi de aynı kırpılır (object-fit)
son.style.setProperty("--u",u+"px");
let du=innerHeight-52*u-38*u;
son.querySelector(".sakin-son-dugmeler").style.cssText="top:"+du+"px;height:"+38*u+"px;";
let hb=k.width*.1, ust=k.top+k.height+14*u, hu=ust;
if(son.classList.contains("hikayeli")){
let alt=son.querySelector(".sakin-alt"),kart=son.querySelector(".sakin-hikaye");
alt.style.cssText="left:"+k.left+"px;top:"+ust+"px;width:"+k.width+"px;max-height:"+Math.max(0,du-12*u-hb-15*u-ust)+"px;";
kart.classList.remove("kucuk");
if(kart.scrollHeight>kart.clientHeight+1)kart.classList.add("kucuk");
hu=ust+alt.offsetHeight+15*u;
}
son.querySelector(".sakin-sosyal").style.cssText="left:0;right:0;top:"+hu+"px;height:"+hb+"px;font-size:"+(k.width*.042)+"px;";
sosyalCiz();
}

/* ---------- Beğeni ve yorum (tam ekran görünümde) ----------
   Sayılar hikâyeyle birlikte gelir (galeri/yazi). Kendi beğenisi telefonda da saklanır (konfetiSakinBegeniler). Kalbe basınca
   hemen dolar, istek arkada gider; olmazsa geri döner. Misafir sayıları görür, basınca giriş yapması istenir. */
let begeniler={};
try{ begeniler=JSON.parse(localStorage.getItem("konfetiSakinBegeniler")||"{}")||{}; }catch(e){}
function begeniYaz(id,b){
if(b)begeniler[id]=1;
else delete begeniler[id];
try{ localStorage.setItem("konfetiSakinBegeniler",JSON.stringify(begeniler)); }catch(e){}
}
// 0 ise yalnız ikon; 1000 ve üstü "1,2 B"
const sayiYazi=function(n){ return !n ? "" : n<1000 ? String(n) : (Math.floor(n/100)/10).toLocaleString("tr")+" B"; };
function sosyalCiz(){
if(!d || !d.t)return;
let b=son.querySelector(".sakin-begen");
b.classList.toggle("begendi",!!begeniler[d.t.id]);
b.lastChild.textContent=sayiYazi(d.yazi.begeni);
son.querySelector(".sakin-yorum").lastChild.textContent=sayiYazi(d.yazi.yorum);
}
const uyeMi=function(){
if(currentUser && !currentUser.isGuest)return true;
showTopNotification("Bunun için giriş yapmalısın");
return false;
};
son.querySelector(".sakin-begen").onclick=function(){
if(!d || !uyeMi())return;
let t=d.t, y=d.yazi, b=!begeniler[t.id], eski=y.begeni;
begeniYaz(t.id,b);
if(eski!==undefined)y.begeni=Math.max(0,eski+(b ? 1 : -1));
sosyalCiz();
sunucu("galeri/begen",{id:t.id,begendi:b}).then(function(v){
y.begeni=v.begeni;
y.yorum=v.yorum;
begeniYaz(t.id,v.begendi);
sosyalCiz();
},function(){
begeniYaz(t.id,!b);
y.begeni=eski;
sosyalCiz();
});
};

/* Yorum sayfası: alttan kayarak açılır; üstte küçük resim ve adı (yoksa tarihi), altında turnuva sohbetinin aynısı (duello.js
   sohbetAc). Bağlantı yalnız sayfa açıkken. Geri tuşu aşağı kaydırarak kapatır (sakinMenuGeri); dönünce yorum sayısı yenilenir.
   Klavye açılınca sayfa görünen alana sığar, son mesajlar ve yazma kutusu görünür kalır. */
let yorum=document.createElement("div");
yorum.id="sakinYorum";
yorum.hidden=true;
yorum.innerHTML="<div class=\"sy-ic\"><div class=\"sy-ust\"><img alt=\"\"><div><b></b><span></span></div><button aria-label=\"Kapat\">✕</button></div>"
+"<div class=\"td-chat-card\" id=\"sakinYorumSohbet\"></div></div>";
document.body.appendChild(yorum);
// Çarpı da geri tuşu gibi kapatır
yorum.querySelector(".sy-ust button").onclick=function(){ history.back(); };
const yorumSayisi=function(){ yorum.querySelector(".sy-ust span").textContent=d.yazi.yorum ? d.yazi.yorum+" yorum" : ""; };
son.querySelector(".sakin-yorum").onclick=function(){
if(!d || !uyeMi() || !yorum.hidden)return;
let t=d.t;
yorum.querySelector("img").src=resimAdresi(t,"-k");
yorum.querySelector("b").textContent=d.yazi.ad || Number(t.gun.slice(8))+" "+AYLAR[t.gun.slice(5,7)-1]+" "+t.gun.slice(0,4);
yorumSayisi();
yorum.classList.remove("kapaniyor");
yorum.hidden=false;
history.pushState({app:true,sakinYorum:true},"","");
ekKodla(function(){
if(!yorum.hidden)sohbetAc(t.id,"sakinYorumSohbet",{adres:"resim="+encodeURIComponent(t.id),bos:"İlk yorumu sen yaz.",yazi:"Yorumunu yaz...",
renkler:["#b4232f","#0f766e","#6d28d9","#c2410c","#1d4ed8","#be185d","#15803d","#7c4a03","#0e7490","#4338ca"],
// yeni yorum gelince üstteki sayı ve tam ekrandaki sayı artar
yeni:function(){ if(d && d.t===t){ d.yazi.yorum=(d.yazi.yorum||0)+1; yorumSayisi(); sosyalCiz(); } }});
});
};
function yorumKapat(){
if(yorum.hidden || yorum.classList.contains("kapaniyor"))return false;
if(window.sohbetKapat)sohbetKapat();
yorum.classList.add("kapaniyor");
setTimeout(function(){ yorum.hidden=true; yorum.classList.remove("kapaniyor"); },300);
// Yorum sayısı güncellenir
let t=d && d.t;
if(t)fetch(SUNUCU_ADRESI+"/api/galeri/yazi?id="+t.id+"&dil="+oyunDili()).then(function(y){ return y.json(); }).then(function(v){
if(d && d.t===t && v.yorum!==undefined){ d.yazi.begeni=v.begeni; d.yazi.yorum=v.yorum; sosyalCiz(); }
}).catch(function(){});
return true;
}
// Klavye açılınca görünen alan küçülür: sayfa ona sığar, son mesajlar görünür kalır
function gorunenAlan(){
if(yorum.hidden)return;
yorum.style.setProperty("--sy-h",visualViewport.height+"px");
yorum.style.top=visualViewport.offsetTop+"px";
let m=document.getElementById("sohbetMesajlar");
if(m)m.scrollTop=m.scrollHeight;
}
if(window.visualViewport){
visualViewport.addEventListener("resize",gorunenAlan);
visualViewport.addEventListener("scroll",gorunenAlan);
}

/* Hikâye oyun dilinde (resimle birlikte gelir); o dilde yoksa hikâye bölümü ve düğmesi yok */
function hikayeVar(){
return !!(d && d.yazi.hikaye);
}

// Bitiş ekranı hikâyeli ya da hikâyesiz kurulur
function hikayeHazirla(){
let h=hikayeVar();
son.classList.toggle("hikayeli",h);
if(h){
son.querySelector(".sakin-hikaye b").textContent=d.yazi.ad;
son.querySelector(".sakin-hikaye p").textContent=d.yazi.hikaye;
}
}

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
a.e.animate([{transform:"none"},{transform:"translateY("+(innerHeight/uiK)+"px) rotate("+(ras(120)-60)+"deg)"}],
{duration:850+ras(350),delay:a.gec,easing:"cubic-bezier(.5,-.25,.9,.6)",fill:"forwards"});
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
document.querySelectorAll(GOSTERI_SECICI).forEach(function(e){ e.getAnimations().forEach(function(a){ a.cancel(); }); });
document.querySelectorAll(".sakin-damla,.sakin-halka,.sakin-kf").forEach(function(e){ e.remove(); });
if(olenKutu)olenKutu.innerHTML="";
canliNo++;
son.hidden=true;
son.classList.remove("tekrar","gor","kapaniyor");
document.body.classList.remove("sakin-tamam");
inis=false;
tamamKartlari=null;
inecekler=null;
}

/* Biten tabloda resme uygun hafif hareket (uygulamadaki tablonun canli bilgisi; sunucudan gelen resimler hareketsiz) */
const AKCA=[[0,-1],[.18,-.62],[.42,-.72],[.36,-.3],[.72,-.5],[.78,-.3],[1,-.22],[.66,.12],[.72,.3],[.28,.32],[.06,.42]];
function canlandir(){
const no=++canliNo;
if(hareketAz)return;
const A=(gomuluTablo(d.t)||{canli:{t:"yok"}}).canli;
if(A.t==="yok"){ canli.getContext("2d").clearRect(0,0,canli.width,canli.height); return; }   // hareketsiz tablo
const x=canli.getContext("2d"),R=Math.random,n=A.t==="kar"?12:A.t==="pirilti"?5:A.t==="kelebek"?1:A.n;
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
menu.querySelectorAll(".sd-cubuk").forEach(function(c){ c.value=ayar[c.dataset.a]; });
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


/* ==========================================================================
   GALERİ: giriş sayfası (bugünün resmi, son günler, koleksiyon, rastgele oyna), takvim ve tümü. Liste sunucudan (GET galeri,
   girişsiz, misafir de); son alınan liste telefonda saklanır (konfetiSakinGaleri), sayfa önce onunla açılır, arkada yenilenir.
   Hiç liste yoksa yalnız uygulamadaki 30 resim (TABLOLAR). Bugünün resmi bilinmezken kartta yer tutucu puslu resim (bencildev).
   Liste uygulama açıldıktan sonra arkada alınır (sakinGaleriHazirla); 5 dakikadan eskiyse ya da gün değiştiyse galeriye girince
   yeniden, alınamadıysa her girişte ve internet gelince yeniden istenir. Bitirilen resimler telefonda:
   konfetiSakinBitenler {id: bitirme zamanı}. Ölçüler --b biriminde (360 genişlikli ekranda 1 birim ≈ 1 px).
   Kapalı kartın tasarımı tek yerde: .sg-kart (sol alttan sağ üste çapraz bölünmüş 2 renk --r1, --r2; ortada beyaz daire içinde "?")
   ve KART_RENKLERI (8 hazır takım, resmin gününe göre sırayla: art arda günler hep farklı).
   ========================================================================== */
const KART_RENKLERI=[["#ACA3EC","#F5A3C1"],["#8FD9BA","#8CCDEE"],["#F8B48E","#F5A3C1"],["#98B6F2","#8FD9BA"],["#F39A90","#F9C09A"],["#CFA2E8","#98B6F2"],["#F5A3C1","#CFA2E8"],["#8CCDEE","#ACA3EC"]];
const AYLAR=["Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"];
function oku(a,v){ try{ return JSON.parse(localStorage.getItem(a))||v; }catch(e){ return v; } }
let liste=oku("konfetiSakinGaleri",null), taze=false, listeZamani=0, listeHatali=false, listeIstegi=null, bitenler=oku("konfetiSakinBitenler",{}), sonOynanan=null;
const yerel=TABLOLAR.map(function(t){ return {id:t.id,gun:t.gun,gomulu:t.ad}; }).sort(function(a,b){ return a.gun<b.gun ? 1 : -1; });
// Türkiye günü (sunucuyla aynı kural); telefondaki liste bugüne ait değilse bugünün resmi bilinmez
const bugunGun=function(){ return new Date(Date.now()+3*3600000).toISOString().slice(0,10); };
const resimler=function(){ return liste ? liste.resimler : yerel; };
const bitti=function(t){ return !!bitenler[t.id]; };
const kisaTarih=function(g){ return Number(g.slice(8))+" "+AYLAR[g.slice(5,7)-1].slice(0,3); };
function bugunku(){
if(!liste || (!taze && liste.bugun!==bugunGun()))return null;
return resimler().find(function(t){ return t.id===liste.bugunId; })||null;
}
function bitirildi(t){
bitenler[t.id]=Date.now();
try{ localStorage.setItem("konfetiSakinBitenler",JSON.stringify(bitenler)); }catch(e){}
galeriCiz();
}

/* Rastgele: bugünün resmi hariç, önce bitirilmemişlerden; hepsi bittiyse bitirilenlerden (az önce oynanan hariç) */
function rastgeleResim(){
let b=bugunku(), l=resimler().filter(function(t){ return t!==b; });
let k=l.filter(function(t){ return !bitti(t); });
if(!k.length)k=l.filter(function(t){ return t.id!==sonOynanan; });
if(!k.length)k=resimler();
return k[ras(k.length)];
}

/* Küçük resim: bitirilmişse küçük kopyası (ekrana gelince iner; inmezse kapalı kart kalır), değilse kapalı kart */
function kart(t){
let k=document.createElement("div");
k.className="sg-kart";
KART_RENKLERI[Math.round(Date.parse(t.gun)/864e5)%8].forEach(function(r,i){ k.style.setProperty("--r"+(i+1),r); });
if(bitti(t)){
let i=document.createElement("img");
i.loading="lazy";
i.alt="";
i.onerror=function(){ i.remove(); };
i.src=resimAdresi(t,"-k");
k.appendChild(i);
}
return k;
}
// Basınca: kapalı kartta o resimle oyun, bitirilen resimde tam ekran bitiş görünümü
function hucre(t,yazi,sinif){
let h=document.createElement("button");
h.className="sg-hucre"+(sinif||"");
h.append(kart(t),Object.assign(document.createElement("span"),{textContent:yazi}));
h.onclick=function(){ bitti(t) ? gorAc(t) : oyunAc(t); };
return h;
}

let giris=document.getElementById("sakinGaleriScreen"), takvim=document.getElementById("sakinTakvimScreen"), tumu=document.getElementById("sakinTumuScreen");
[giris,takvim,tumu].forEach(function(e){ e.classList.add("sg-sayfa"); });
giris.innerHTML="<div class=\"sg-bugun\"><div class=\"sg-bugun-yazi\"><b>Bugünün resmi</b><span></span></div><button class=\"sg-oyna\"></button></div>"
+"<div class=\"sg-baslik\" id=\"sgSonBaslik\"><b>Son günler</b><button id=\"sgTakvimAc\">Takvim ›</button></div><div class=\"sg-son\"></div>"
+"<div class=\"sg-baslik\"><b>Koleksiyon</b><button id=\"sgTumuAc\">Tümü ›</button></div><div class=\"sg-izgara sg-kol\"></div>"
+"<button class=\"sg-rastgele\">Rastgele oyna</button>";
takvim.innerHTML="<div class=\"sg-ay\"><button aria-label=\"Önceki ay\">‹</button><b></b><button aria-label=\"Sonraki ay\">›</button></div>"
+"<div class=\"sg-takvim\"></div>";
tumu.innerHTML="<div class=\"sg-baslik\"><b>Koleksiyon</b></div><div class=\"sg-izgara\"></div>";

/* Rastgele oyna: Koleksiyon'un son satırının altı ile alt menünün üstü (menü yoksa ekranın görünen altı) arasında dikey ortada, üstünde
   ve altında en az 6 birim (360 genişlikte 1 birim); düğmenin altındaki koyu kenar da boyuna sayılır (görünen boşluklar eşit).
   Sığıyorsa sayfa kaymaz: giriş sayfasının alt boşluğu tam kalan yer kadardır; sığmıyorsa düğme 6 birimle Koleksiyon'un altında, sayfa
   kayar ve en altta düğme ile menü arasında 6 birim kalır. Ölçüler ekranda (zoom'lu), yazılırken sayfanın ölçüsüne çevrilir (r).
   Sayfa alttan kayarak açılırken de doğru: Koleksiyon sayfanın üstüne uzaklığıyla, sayfanın üstü kayma (transform) çıkarılarak, yerleşmiş
   yerinden ölçülür. Sayfa görününce (çizilmeden önce), liste gelince ve ölçü değişince yeniden hesaplanır. */
function rastgeleYeri(){
if(giris.style.display!=="block" || giris.classList.contains("sayfa-alt") || !giris.offsetWidth)return;
let oyun=document.querySelector(".game"), g=oyun.getBoundingClientRect(), nav=document.getElementById("bottomNav"), b=giris.querySelector(".sg-rastgele");
let r=giris.getBoundingClientRect().width/giris.offsetWidth, u=document.documentElement.clientWidth/360;
let alt=Math.min(g.bottom,innerHeight), sinir=nav.classList.contains("bn-visible") ? nav.getBoundingClientRect().top : alt;
let sr=giris.getBoundingClientRect(), kayma=0;
try{ kayma=new DOMMatrix(getComputedStyle(giris).transform).m42; }catch(e){}
let icinde=b.previousElementSibling.getBoundingClientRect().bottom-sr.top;   // Koleksiyon'un altının sayfanın üstüne uzaklığı
let ust=sr.top-kayma*r+oyun.scrollTop*r+icinde;   // sayfa yerleşmiş ve en üstteyken
let golge=getComputedStyle(b).boxShadow.match(/(-?[\d.]+)px\s+(-?[\d.]+)px/), kenar=golge ? Math.max(0,Number(golge[2]))*r : 0;
let bosluk=Math.max(6*u,(sinir-ust-b.getBoundingClientRect().height-kenar)/2);
b.style.setProperty("margin-top",bosluk/r+"px","important");
giris.style.paddingBottom=Math.max(0,Math.floor((bosluk+kenar+alt-sinir)/r))+"px";
}
if(window.ResizeObserver){
let gozcu=new ResizeObserver(rastgeleYeri);
gozcu.observe(giris);
gozcu.observe(document.querySelector(".game"));
}

function sayfaAc(e){
hideAllScreens();
e.style.display="block";
document.querySelector(".game").scrollTop=0;
}
document.getElementById("sgTakvimAc").onclick=function(){ ay=bugunGun().slice(0,7); takvimCiz(); sayfaAc(takvim); };
document.getElementById("sgTumuAc").onclick=function(){ sayfaAc(tumu); };
giris.querySelector(".sg-rastgele").onclick=function(){ oyunAc(rastgeleResim()); };

/* Giriş sayfası */
// Bugünün kartının resmi: yenisi inince eskisinin üstünde yumuşakça belirir (kart zıplamaz)
function kartResmi(adres,pus){
let kutuB=giris.querySelector(".sg-bugun"), eski=kutuB.querySelectorAll("img");
if(eski.length && eski[eski.length-1].dataset.adres===adres)return;
let i=document.createElement("img");
i.alt="";
i.crossOrigin="anonymous";
i.dataset.adres=adres;
i.className=pus ? "sg-pus" : "";
i.src=adres;
kutuB.insertBefore(i,kutuB.querySelector(".sg-bugun-yazi"));
i.decode().then(function(){
i.classList.add("gorunur");
setTimeout(function(){ eski.forEach(function(e){ e.remove(); }); },700);
},function(){ i.remove(); });
}

/* Liste yeniden eskiye; n'li satırlara bölünür, satırların sırası aynı kalır, satır içinde tarih soldan sağa artar */
function satirSirasi(l,n){
let s=[];
for(let i=0;i<l.length;i+=n)s=s.concat(l.slice(i,i+n).reverse());
return s;
}

/* Giriş sayfası. Bugünün resmi bilinmiyorsa (liste gelmedi ya da bugüne resim yayınlanmadı) yer tutucu puslu resim, bugünün tarihi ve
   "Oyna": basınca oyun açılmaz, liste bir kez yeniden sorulur (aynı anda tek istek); resim geldiyse oyun açılır, yoksa "Bugün için
   resim yüklenmedi", liste alınamazsa "İnternet yok". */
function girisCiz(){
let b=bugunku(), g=!!b && bitti(b), kutuB=giris.querySelector(".sg-bugun");
kartResmi(b ? resimAdresi(b,g ? "" : "-p") : "images/sakin/bencildev-p.webp",!g);
kutuB.querySelector(".sg-bugun-yazi span").textContent=kisaTarih(b ? liste.bugun : bugunGun());
let o=kutuB.querySelector(".sg-oyna");
o.textContent=g ? "Gör" : "Oyna";
o.onclick=function(){
if(b)return g ? gorAc(b) : oyunAc(b);
listeAl().then(function(){
let y=bugunku();
if(giris.style.display!=="block")return;
if(!y)return showTopNotification("Bugün için resim yüklenmedi");
bitti(y) ? gorAc(y) : oyunAc(y);
},function(){
if(giris.style.display==="block")showTopNotification("İnternet yok");
});
};
// Bugünün resmi dışındaki bütün resimler yeniden eskiye; son günler ilk 4
let l=resimler().filter(function(t){ return t!==b; }), sonGunler=liste ? l.slice(0,4) : [], k=l.slice(sonGunler.length);
document.getElementById("sgSonBaslik").hidden=giris.querySelector(".sg-son").hidden=!sonGunler.length;
giris.querySelector(".sg-son").replaceChildren.apply(giris.querySelector(".sg-son"),satirSirasi(sonGunler,4).map(function(t){ return hucre(t,kisaTarih(t.gun)); }));
// Koleksiyon: bugünün resmi ve son günlerden sonraki resimler, 5'li satırlar; üstte bunlardan en son bitirilenin satırı (yoksa ilk
// satır), altında sonraki iki satır; yer yoksa son üç satır
let en=-1;
k.forEach(function(t,i){ if(bitti(t) && (en<0 || bitenler[t.id]>bitenler[k[en].id]))en=i; });
let satir=Math.max(0,Math.min(Math.floor(Math.max(en,0)/5),Math.ceil(k.length/5)-3));
let kol=giris.querySelector(".sg-kol");
kol.replaceChildren.apply(kol,satirSirasi(k.slice(satir*5,satir*5+15),5).map(function(t){ return hucre(t,kisaTarih(t.gun)); }));
}

/* Takvim: ay görünümü, pazartesiden başlar; ilk resmin ayından bu aya kadar */
let ay=null;   // YYYY-MM
const ayEkle=function(a,n){ let t=new Date(Date.UTC(a.slice(0,4),a.slice(5,7)-1+n,1)); return t.toISOString().slice(0,7); };
takvim.querySelectorAll(".sg-ay button").forEach(function(b,i){ b.onclick=function(){ ay=ayEkle(ay,i ? 1 : -1); takvimCiz(); }; });
function takvimCiz(){
if(!ay)return;
let l=resimler(), bugun=bugunGun(), ilk=l.length ? l[l.length-1].gun.slice(0,7) : bugun.slice(0,7), gunler={};
l.forEach(function(t){ gunler[t.gun]=t; });
let dugme=takvim.querySelectorAll(".sg-ay button");
dugme[0].disabled=ay<=ilk;
dugme[1].disabled=ay>=bugun.slice(0,7);
takvim.querySelector(".sg-ay b").textContent=AYLAR[ay.slice(5,7)-1]+" "+ay.slice(0,4);
let ilkGun=new Date(ay+"-01T00:00:00Z"), bos=(ilkGun.getUTCDay()+6)%7, son=new Date(Date.UTC(ay.slice(0,4),ay.slice(5,7),0)).getUTCDate();
let h=["Pt","Sa","Ça","Pe","Cu","Ct","Pz"].map(function(a){ return Object.assign(document.createElement("i"),{textContent:a}); });
for(let i=0;i<bos;i++)h.push(document.createElement("i"));
for(let n=1;n<=son;n++){
let g=ay+"-"+String(n).padStart(2,"0"), t=gunler[g], s=g===bugun ? " sg-bugungun" : "";
if(t && g<=bugun)h.push(hucre(t,n,s));
else h.push(Object.assign(document.createElement("div"),{className:"sg-bosgun"+s,textContent:n}));
}
takvim.querySelector(".sg-takvim").replaceChildren.apply(takvim.querySelector(".sg-takvim"),h);
}

function galeriCiz(){
girisCiz();
takvimCiz();
let iz=tumu.querySelector(".sg-izgara");
iz.replaceChildren.apply(iz,satirSirasi(resimler(),4).map(function(t){ return hucre(t,kisaTarih(t.gun)); }));
}

/* Galeri listesi (aynı anda tek istek). Gelince sayfalar ve ana sayfa kartı yeniden çizilir; giriş sayfası açıksa bugünün net resmi iner. */
function listeAl(){
if(listeIstegi)return listeIstegi;
let p=fetch(SUNUCU_ADRESI+"/api/galeri").then(function(y){ return y.ok ? y.json() : Promise.reject(); }).then(function(v){
liste={bugun:v.bugun,bugunId:v.bugunId,resimler:v.resimler};
taze=true;
listeZamani=Date.now();
listeHatali=false;
try{ localStorage.setItem("konfetiSakinGaleri",JSON.stringify(liste)); }catch(e){}
galeriCiz();
if(window.sakinKartDurumu)sakinKartDurumu();
if(giris.style.display==="block" && bugunku())netResim(bugunku());
},function(e){
listeHatali=true;
throw e;
});
listeIstegi=p;
p.then(function(){ listeIstegi=null; },function(){ listeIstegi=null; });
return p;
}
// Son 5 dakikada alınan, bugüne ait liste varsa yeniden istenmez
function gerekirseListeAl(){
if(!(taze && Date.now()-listeZamani<300000 && liste.bugun===bugunGun()))listeAl().catch(function(){});
}
addEventListener("online",function(){ if(listeHatali)listeAl().catch(function(){}); });

/* Uygulama açıldıktan sonra arkada (app.js sayfalariOncedenCiz): sayfalar görünmeden çizilir, liste alınır; net resim inmez */
window.sakinGaleriHazirla=function(){
galeriCiz();
gerekirseListeAl();
};

/* Ana sayfadaki karttan: önce telefondaki listeyle açılır; bugünün net resmi arkada iner */
window.sakinGaleriAc=function(){
galeriCiz();
sayfaAc(giris);
gerekirseListeAl();
if(bugunku())netResim(bugunku());
};

let galeriStil=document.createElement("style");
galeriStil.textContent=
".sg-sayfa{--b:calc(min(100vw / var(--k) - 40px, 520px) / 340);text-align:left;font-family:'Nunito',Arial,sans-serif;font-weight:800;color:#1a2b52;padding-bottom:calc(var(--b) * 10);}"
+".sg-sayfa button{margin:0;padding:0;border:0;box-shadow:none;font-family:inherit;font-weight:800;cursor:pointer;}"
/* Giriş sayfasının alt boşluğunu rastgeleYeri verir (sayfanın altındaki ek boşluk yok); Takvim ve Tümü'de sayfanın sonu öteki
   sayfalardaki gibi menünün üstünde kalır */
+"body .game:has(#sakinGaleriScreen:not(.sayfa-alt)[style*=\"display: block\"]){padding-bottom:0;}"
+".sg-bugun{position:relative;height:calc(var(--b) * 190);margin-top:calc(var(--b) * 10);border-radius:calc(var(--b) * 18);overflow:hidden;background:#cbd5e1;}"
+".sg-bugun > img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .6s;}.sg-bugun > img.gorunur{opacity:1;}"
+".sg-bugun > img.sg-pus{filter:blur(calc(var(--b) * 8));transform:scale(1.25);}"
+".sg-bugun-yazi{position:absolute;left:calc(var(--b) * 14);top:calc(var(--b) * 12);display:flex;flex-direction:column;gap:calc(var(--b) * 2);text-shadow:0 0 calc(var(--b) * 6) #0007;}"
+".sg-bugun-yazi b{color:#fff;font-size:calc(var(--b) * 15);}"
+".sg-bugun-yazi span{color:#e2e8f0;font-size:calc(var(--b) * 10);}"
+".sg-oyna{position:absolute;left:50%;bottom:calc(var(--b) * 14);transform:translateX(-50%);width:calc(var(--b) * 137);height:calc(var(--b) * 40);border-radius:calc(var(--b) * 14);background:#3d9c2e;box-shadow:0 calc(var(--b) * 3) 0 #2c7420 !important;color:#fff;font-size:calc(var(--b) * 15);}"
+".sg-baslik{display:flex;justify-content:space-between;align-items:center;margin:calc(var(--b) * 16) calc(var(--b) * 2) calc(var(--b) * 8);}"
+".sg-baslik b{font-size:calc(var(--b) * 15);}"
+".sg-baslik button{background:none;color:#2b6fd0;font-size:calc(var(--b) * 13);}"
+".sg-son{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--b) * 7);}"
+".sg-izgara{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--b) * 9) calc(var(--b) * 7);}.sg-kol{grid-template-columns:repeat(5,1fr);}"
+".sg-hucre{display:flex;flex-direction:column;align-items:center;gap:calc(var(--b) * 3);min-width:0;background:none;}"
+".sg-hucre > span{font-size:calc(var(--b) * 8.5);color:#94a3b8;font-weight:700;}"
// Kapalı kart (tek yer): zemin 2 renk, ortada beyaz daire içinde "?"; resim inince üstünü kaplar
+".sg-kart{position:relative;width:100%;aspect-ratio:5/4;border-radius:calc(var(--b) * 8);overflow:hidden;container-type:inline-size;background:linear-gradient(to bottom right,var(--r1) 50%,var(--r2) 50%);}"
+".sg-kart img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}"
+".sg-kart:not(:has(img))::after{content:'?';position:absolute;left:50%;top:50%;width:40cqw;height:40cqw;transform:translate(-50%,-50%);border-radius:50%;background:#fff;color:#6b7790;font:900 26cqw/40cqw Arial,sans-serif;text-align:center;}"
+".sg-rastgele{display:block;width:53%;height:calc(var(--b) * 40);margin:calc(var(--b) * 20) auto 0 !important;border-radius:calc(var(--b) * 14);background:#e08a1e;box-shadow:0 calc(var(--b) * 3) 0 #b86c12 !important;color:#fff;font-size:calc(var(--b) * 15);}"
+".sg-ay{display:flex;align-items:center;justify-content:space-between;margin:calc(var(--b) * 10) 0;}"
+".sg-ay b{font-size:calc(var(--b) * 13);}"
+".sg-ay button{width:calc(var(--b) * 34);height:calc(var(--b) * 34);border-radius:50%;background:#fff;color:#2b6fd0;font-size:calc(var(--b) * 17);}"
+".sg-ay button:disabled{opacity:.3;cursor:default;}"
+".sg-takvim{display:grid;grid-template-columns:repeat(7,1fr);gap:calc(var(--b) * 6) calc(var(--b) * 4);align-items:start;}"
+".sg-takvim > i{font-style:normal;text-align:center;font-size:calc(var(--b) * 8.5);color:#94a3b8;}"
+".sg-bosgun{aspect-ratio:5/4;display:flex;align-items:center;justify-content:center;border-radius:calc(var(--b) * 6);color:#c3cad6;font-size:calc(var(--b) * 10);}"
+".sg-bugungun .sg-kart,.sg-bosgun.sg-bugungun{outline:calc(var(--b) * 2) solid #2b6fd0;outline-offset:calc(var(--b) * 1);}"
+"body.dark-mode .sg-sayfa{color:#e2e8f0;}body.dark-mode .sg-ay button{background:#24364f;}";
document.head.appendChild(galeriStil);
})();
