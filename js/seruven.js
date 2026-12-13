/* Kelime Serüveni: kısımlar, seviyeler, ilerleme (yalnızca bu telefonda) ve seviye oyunu.
   Seviyeler Çetrefilli oyun ekranında oynanır; hedef kelimeler js/seruven-kelimeler.js içinde. */

/* Harf Avı, Bomba Taşları, Yayılan Taş: 2-4 harfli kelime yazılabilir ama yalnız harfleri yeniler, işaretli taşlara etki etmez.
   İşaretler tahtadaki harflere konur, harfler değişmez. Her kısımda 5 seviyede bir yeni kural gelir. sure: saniye */

/* Harf Avı: hedef = tahtadaki av sayısı (hiç aşılmaz; avlanan avın yerine bir tane gelir), toplam = avlanacak toplam, can = avın canı,
   vurus = kelime avdan 5 harfliyse 1, 6 harfliyse 2, 7 harfliyse 3 can götürür (yoksa her kelime 1),
   bas = av kelimenin ilk harfiyse tek vuruşta avlanır, dev = vurulup avlanmayan av başka taşa kaçar,
   denge = gizli: seviye başında tahtada yazılabilen 5+ harfli kelime azsa avların canı 1-2 azalır.
   Gizli yardımlar (her seviyede): av, yaygın bir kelimede kullanılabilen harfe konur; avla yaygın kelime kurulamıyorsa
   seviye başında ve kelimeden sonra yenilenen taşa gelen harf buna göre seçilir; 6 sn yine kurulamazsa bir taşın harfi değişir. */
function seruvenAv(a){ return Object.assign({hedef:1,toplam:1,can:1,vurus:false,bas:false,dev:false,denge:false,sure:60},a); }
const SERUVEN_AV_SEVIYELERI=[
// 1-5: av zinciri (5: can 2, uzun vuruşa köprü)
seruvenAv({hedef:2,toplam:6,sure:57}),seruvenAv({hedef:3,toplam:9,sure:69}),seruvenAv({hedef:2,toplam:8,sure:74}),seruvenAv({hedef:3,toplam:10,sure:74}),seruvenAv({hedef:2,toplam:4,can:2,sure:73}),
// 6-10: uzun vuruş
seruvenAv({hedef:2,toplam:4,can:2,vurus:true,sure:56}),seruvenAv({hedef:2,toplam:5,can:2,vurus:true,sure:76}),seruvenAv({hedef:2,toplam:3,can:3,vurus:true,sure:76}),seruvenAv({hedef:2,toplam:4,can:3,vurus:true,sure:78}),seruvenAv({hedef:3,toplam:6,can:2,vurus:true,sure:59}),
// 11-15: ilk harf avı
seruvenAv({hedef:3,toplam:4,can:2,bas:true,sure:51}),seruvenAv({hedef:2,toplam:4,can:2,bas:true,sure:56}),seruvenAv({hedef:3,toplam:6,can:2,bas:true,sure:71}),seruvenAv({hedef:2,toplam:6,can:2,bas:true,sure:85}),seruvenAv({hedef:3,toplam:7,can:2,bas:true,sure:73}),
// 16-20: dev av
seruvenAv({hedef:2,toplam:2,can:4,vurus:true,dev:true,denge:true,sure:36}),seruvenAv({hedef:2,toplam:3,can:4,vurus:true,dev:true,denge:true,sure:58}),seruvenAv({hedef:1,toplam:1,can:5,vurus:true,dev:true,denge:true,sure:38}),seruvenAv({hedef:2,toplam:2,can:5,vurus:true,dev:true,denge:true,sure:38}),seruvenAv({hedef:1,toplam:1,can:7,vurus:true,dev:true,denge:true,sure:56})
];
const SERUVEN_AV_SEYREK="ĞJFV";   // gizli: başka seçenek varsa av bu harflere konmaz

/* Bomba Taşları: bomba = başlangıçtaki bomba sayısı, tavan = tahtada aynı anda en çok bomba,
   sayac = patlamaya kalan saniye (saniyeli değilse kelime), saniyeli = sayaç saniyeyle mi kelimeyle mi düşer,
   kelsn = kelime bombasında sayaç ayrıca her bu kadar saniyede 1 düşer,
   yeni = en geç kaç saniyede bir yeni bomba gelir (tahtada bomba kalmazsa hemen; saniyeli bölümlerde en erken 7 saniyede bir),
   toplam = çözülecek toplam bomba, aktar = çözülen bombanın kalan saniyesi öteki bombalara eklenir,
   sirali = bombalar sırayla çözülür, yalnız sıradakinin saati işler, sırası gelmeyen kullanılırsa patlar.
   Gizli yardımlar Harf Avı'ndakilerle aynı: bomba yaygın kelimede kullanılabilen harfe konur, harf yönlendirmesi, son güvence. */
function seruvenBomba(a){ return Object.assign({bomba:1,tavan:1,sayac:25,saniyeli:true,kelsn:0,yeni:25,toplam:5,aktar:false,sirali:false,sure:120},a); }
const SERUVEN_BOMBA_SEVIYELERI=[
// 1-5: saatli bomba
seruvenBomba({sayac:32,toplam:4,sure:105}),seruvenBomba({sayac:34,toplam:5,sure:134}),seruvenBomba({sayac:32,toplam:5,sure:132}),seruvenBomba({sayac:34,toplam:6,sure:162}),seruvenBomba({sayac:33,toplam:6,sure:163}),
// 6-10: aktarma
seruvenBomba({bomba:2,tavan:3,sayac:27,yeni:4,aktar:true,toplam:8,sure:74}),seruvenBomba({bomba:2,tavan:3,sayac:27,yeni:4,aktar:true,toplam:9,sure:87}),seruvenBomba({bomba:2,tavan:3,sayac:28,yeni:4,aktar:true,toplam:10,sure:102}),seruvenBomba({bomba:2,tavan:3,sayac:27,yeni:4,aktar:true,toplam:11,sure:106}),seruvenBomba({bomba:2,tavan:3,sayac:28,yeni:4,aktar:true,toplam:12,sure:115}),
// 11-15: saatli kelime bombası
seruvenBomba({sayac:3,saniyeli:false,kelsn:10,toplam:7,sure:184}),seruvenBomba({sayac:3,saniyeli:false,kelsn:9,toplam:5,sure:128}),seruvenBomba({sayac:3,saniyeli:false,kelsn:9,toplam:6,sure:152}),seruvenBomba({sayac:3,saniyeli:false,kelsn:9,toplam:7,sure:178}),seruvenBomba({sayac:3,saniyeli:false,kelsn:9,toplam:8,sure:203}),
// 16-20: sıralı bombalar
seruvenBomba({bomba:2,tavan:2,sayac:25,yeni:20,sirali:true,toplam:5,sure:124}),seruvenBomba({bomba:2,tavan:2,sayac:26,yeni:20,sirali:true,toplam:6,sure:154}),seruvenBomba({bomba:2,tavan:2,sayac:26,yeni:20,sirali:true,toplam:6,sure:152}),seruvenBomba({bomba:2,tavan:2,sayac:26,yeni:20,sirali:true,toplam:7,sure:179}),seruvenBomba({bomba:2,tavan:2,sayac:25,yeni:20,sirali:true,toplam:7,sure:178})
];
const SERUVEN_BOMBA_EN_ERKEN=7;

/* Yayılan Taş: tahta dalga kez tamamen temizlenince seviye biter; her temizlikten sonra gri kadar yeni gri (ya da buz) gelir.
   Bütün taşlar gri ya da buz olursa seviye kaybedilir. Gri taş 5+ harfli kelimede kullanılınca silinir.
   buz = gelen taşlar buzlu: kullanılamaz, yanındaki taşı kullanan 5+ harfli kelime kırar,
   saniye = kaç saniyede bir yayılır, aralik = kaç kelimede bir yayılır (ikisi de 0 ise yayılmaz),
   tavan = tahtadaki en çok buz (buz bölümünde dolunca yayılma durur; donan gride fazlası, en eski buzdan başlayarak griye döner),
   dondur = her yayılışta en eski gri buza döner,
   bulas = grinin yanındaki taş griyle aynı kelimede kullanılmazsa gri o taşa bulaşır,
   kenet = gri ancak yanındaki bütün grilerle aynı kelimede kullanılınca silinir,
   yardim = gizli: buz, yanındaki taşlarla kurulabilen kelimesi çok olan taşa konur.
   Her bölümde gizli çıkış yardımı: 6 saniye 5+ harfli kelime kurulamazsa bir buz erir, buz yoksa bir taşın harfi değişir. */
function seruvenYayilan(a){ return Object.assign({gri:1,buz:false,saniye:0,aralik:0,tavan:0,dondur:false,bulas:false,kenet:false,yardim:false,dalga:3,sure:100},a); }
const SERUVEN_YAYILAN_SEVIYELERI=[
// 1-5: buz
seruvenYayilan({gri:1,buz:true,yardim:true,saniye:12,tavan:3,dalga:2,sure:50}),seruvenYayilan({gri:2,buz:true,yardim:true,saniye:14,tavan:3,dalga:2,sure:61}),seruvenYayilan({gri:1,buz:true,yardim:true,saniye:10,tavan:3,dalga:3,sure:97}),seruvenYayilan({gri:2,buz:true,yardim:true,saniye:11,tavan:3,dalga:2,sure:66}),seruvenYayilan({gri:2,buz:true,yardim:true,saniye:10,tavan:3,dalga:3,sure:105}),
// 6-10: bulaşma (10: ayrıca saniyeyle yayılır)
seruvenYayilan({gri:3,bulas:true,sure:72}),seruvenYayilan({gri:4,bulas:true,sure:94}),seruvenYayilan({gri:4,bulas:true,dalga:4,sure:127}),seruvenYayilan({gri:3,bulas:true,dalga:4,sure:88}),seruvenYayilan({gri:4,bulas:true,saniye:22,sure:116}),
// 11-15: donan gri
seruvenYayilan({gri:5,dondur:true,saniye:12,tavan:2,dalga:2,sure:83}),seruvenYayilan({gri:3,dondur:true,saniye:8,tavan:2,sure:94}),seruvenYayilan({gri:4,dondur:true,saniye:9,tavan:2,sure:110}),seruvenYayilan({gri:2,dondur:true,saniye:7,tavan:2,dalga:4,sure:110}),seruvenYayilan({gri:3,dondur:true,saniye:7,tavan:2,sure:94}),
// 16-20: kenet
seruvenYayilan({gri:4,kenet:true,aralik:2,sure:69}),seruvenYayilan({gri:5,kenet:true,aralik:2,sure:88}),seruvenYayilan({gri:5,kenet:true,aralik:1,sure:88}),seruvenYayilan({gri:4,kenet:true,aralik:1,sure:65}),seruvenYayilan({gri:5,kenet:true,aralik:1,sure:86})
];
const SERUVEN_CIKIS_SANIYE=6;   // gizli çıkış yardımı: bu kadar saniye 5+ harfli kelime kurulamazsa devreye girer
const SERUVEN_BUZ_KELIME=30;   // gizli buz yardımı: buzun yanındaki taşlarla en az bu kadar kelime kurulabilsin

/* Harf Defteri: tahtaya işaret konmaz, 5+ harfli kelimelerin harfleri deftere yazılır (jokerin yerine geçtiği harf de sayılır);
   kısa kelimeler yalnız harfleri yeniler, deftere hiç dokunmaz.
   kural = defter (her yeni harf yazılır) | yigin (kelime k yeni harf getirirse k·(k+1)/2 puan) |
   cift (harf ancak art arda iki kelimede kullanılınca yazılır) | unut (kullanılan harfler sona geçer, her kelimeden sonra baştaki düşer),
   hedef = defterde olması gereken farklı harf sayısı (yigin'de puan) */
function seruvenDefter(a){ return Object.assign({kural:"defter",hedef:10,sure:60},a); }
const SERUVEN_DEFTER_SEVIYELERI=[
// 1-5: defter
seruvenDefter({hedef:9,sure:60}),seruvenDefter({hedef:10,sure:75}),seruvenDefter({hedef:11,sure:83}),seruvenDefter({hedef:9,sure:59}),seruvenDefter({hedef:10,sure:71}),
// 6-10: toplu kayıt
seruvenDefter({kural:"yigin",hedef:24,sure:78}),seruvenDefter({kural:"yigin",hedef:26,sure:88}),seruvenDefter({kural:"yigin",hedef:28,sure:90}),seruvenDefter({kural:"yigin",hedef:30,sure:100}),seruvenDefter({kural:"yigin",hedef:32,sure:119}),
// 11-15: çift kayıt
seruvenDefter({kural:"cift",hedef:4,sure:48}),seruvenDefter({kural:"cift",hedef:5,sure:66}),seruvenDefter({kural:"cift",hedef:6,sure:79}),seruvenDefter({kural:"cift",hedef:5,sure:60}),seruvenDefter({kural:"cift",hedef:5,sure:58}),
// 16-20: unutkan defter
seruvenDefter({kural:"unut",hedef:10,sure:73}),seruvenDefter({kural:"unut",hedef:11,sure:90}),seruvenDefter({kural:"unut",hedef:11,sure:83}),seruvenDefter({kural:"unut",hedef:11,sure:79}),seruvenDefter({kural:"unut",hedef:12,sure:99})
];

/* Hedef Kelimeler: tur = tek (tek hedef) | zincir (hedefler sırayla açılır) | secmeli (hepsi baştan açık, istediğin sırayla)
   | zor (zincir; son hedef en uzunu),
   kelimeler = hedeflerin harf sayıları (hedef havuzdan rastgele, en az 1 harfi tahtada eksik),
   artis = gizli yardım: 5+ harfli kelimeden sonra gelen her yeni harfte eksik harfin gelme şansı bu kadar artar
   (eksik harf gelince başa döner; bir kelimede en fazla 1 yardım harfi, kısa kelimede hiç) */
function seruvenHedef(a){ return Object.assign({tur:"tek",kelimeler:[3],artis:0.3,sure:120},a); }
const SERUVEN_HEDEF_SEVIYELERI=[
// 1-5: tek hedef
seruvenHedef({kelimeler:[3],artis:0.2,sure:105}),seruvenHedef({kelimeler:[3],artis:0.2,sure:95}),seruvenHedef({kelimeler:[4],artis:0.2,sure:130}),seruvenHedef({kelimeler:[4],artis:0.2,sure:125}),seruvenHedef({kelimeler:[5],artis:0.2,sure:130}),
// 6-10: hedef zinciri
seruvenHedef({tur:"zincir",kelimeler:[3,4],artis:0.175,sure:195}),seruvenHedef({tur:"zincir",kelimeler:[4,4],artis:0.175,sure:230}),seruvenHedef({tur:"zincir",kelimeler:[4,5],artis:0.175,sure:230}),seruvenHedef({tur:"zincir",kelimeler:[5,5],artis:0.175,sure:215}),seruvenHedef({tur:"zincir",kelimeler:[5,6],artis:0.175,sure:300}),
// 11-15: seçmeli hedef
seruvenHedef({tur:"secmeli",kelimeler:[4,4],artis:0.175,sure:265}),seruvenHedef({tur:"secmeli",kelimeler:[4,5],artis:0.175,sure:195}),seruvenHedef({tur:"secmeli",kelimeler:[5,5],artis:0.175,sure:230}),seruvenHedef({tur:"secmeli",kelimeler:[5,6],artis:0.175,sure:365}),seruvenHedef({tur:"secmeli",kelimeler:[4,4,5],artis:0.175,sure:375}),
// 16-20: zor kelime
seruvenHedef({tur:"zor",kelimeler:[4,5],artis:0.15,sure:215}),seruvenHedef({tur:"zor",kelimeler:[4,6],artis:0.15,sure:285}),seruvenHedef({tur:"zor",kelimeler:[5,6],artis:0.15,sure:265}),seruvenHedef({tur:"zor",kelimeler:[3,4,6],artis:0.15,sure:330}),seruvenHedef({tur:"zor",kelimeler:[4,5,6],artis:0.15,sure:385})
];
const SERUVEN_YARDIM_BASLANGIC=0.04;

/* Klasik (harflerin canı yok, tahta hiç değişmez) ve Çetrefilli (normal oyun): puan = bulunan kelime sayısı.
   sayim = serbest (her kelime 1) | uzun (5+ harfli kelime 2, kısa 1) | zincir (kelime bir öncekinin son harfiyle
   başlarsa sayılır; ilk kelime serbest) | bes (yalnız 5+ harfli kelime sayılır), hedef = ulaşılacak sayı */
function seruvenSayi(a){ return Object.assign({sayim:"serbest",hedef:8,sure:90},a); }
const SERUVEN_KLASIK_SEVIYELERI=[
// 1-5: serbest
seruvenSayi({hedef:8,sure:90}),seruvenSayi({hedef:10,sure:90}),seruvenSayi({hedef:12,sure:95}),seruvenSayi({hedef:14,sure:100}),seruvenSayi({hedef:15,sure:100}),
// 6-10: uzun kelime iki sayılır
seruvenSayi({sayim:"uzun",hedef:12,sure:100}),seruvenSayi({sayim:"uzun",hedef:14,sure:100}),seruvenSayi({sayim:"uzun",hedef:16,sure:110}),seruvenSayi({sayim:"uzun",hedef:18,sure:110}),seruvenSayi({sayim:"uzun",hedef:20,sure:120}),
// 11-15: kelime zinciri
seruvenSayi({sayim:"zincir",hedef:5,sure:90}),seruvenSayi({sayim:"zincir",hedef:6,sure:100}),seruvenSayi({sayim:"zincir",hedef:7,sure:105}),seruvenSayi({sayim:"zincir",hedef:8,sure:115}),seruvenSayi({sayim:"zincir",hedef:9,sure:120}),
// 16-20: yalnız 5+ harfli
seruvenSayi({sayim:"bes",hedef:4,sure:90}),seruvenSayi({sayim:"bes",hedef:5,sure:100}),seruvenSayi({sayim:"bes",hedef:6,sure:105}),seruvenSayi({sayim:"bes",hedef:7,sure:115}),seruvenSayi({sayim:"bes",hedef:8,sure:120})
];
const SERUVEN_CETREFILLI_SEVIYELERI=[
// 1-5: serbest
seruvenSayi({hedef:8,sure:90}),seruvenSayi({hedef:10,sure:90}),seruvenSayi({hedef:12,sure:95}),seruvenSayi({hedef:14,sure:100}),seruvenSayi({hedef:15,sure:100}),
// 6-10: uzun kelime iki sayılır
seruvenSayi({sayim:"uzun",hedef:12,sure:100}),seruvenSayi({sayim:"uzun",hedef:14,sure:100}),seruvenSayi({sayim:"uzun",hedef:16,sure:110}),seruvenSayi({sayim:"uzun",hedef:18,sure:110}),seruvenSayi({sayim:"uzun",hedef:20,sure:120}),
// 11-15: kelime zinciri
seruvenSayi({sayim:"zincir",hedef:5,sure:90}),seruvenSayi({sayim:"zincir",hedef:6,sure:100}),seruvenSayi({sayim:"zincir",hedef:7,sure:105}),seruvenSayi({sayim:"zincir",hedef:8,sure:115}),seruvenSayi({sayim:"zincir",hedef:9,sure:120}),
// 16-20: yalnız 5+ harfli
seruvenSayi({sayim:"bes",hedef:4,sure:90}),seruvenSayi({sayim:"bes",hedef:5,sure:100}),seruvenSayi({sayim:"bes",hedef:6,sure:105}),seruvenSayi({sayim:"bes",hedef:7,sure:115}),seruvenSayi({sayim:"bes",hedef:8,sure:120})
];
const SERUVEN_KLASIK_EN_AZ=60;   // Klasik tahtasında kurulabilecek en az kelime (tahta değişmediği için)

const SERUVEN_KISIMLARI=[
{ad:"Hedef Kelimeler",tur:"hedef",ikon:"🎯",renk:"#4fa3f7,#1f6fd1",seviyeler:SERUVEN_HEDEF_SEVIYELERI},
{ad:"Harf Avı",tur:"av",ikon:"🔍",renk:"#5fd3a0,#1f9e6b",seviyeler:SERUVEN_AV_SEVIYELERI},
{ad:"Bomba Taşları",tur:"bomba",ikon:"💣",renk:"#ff9a6b,#e0532f",seviyeler:SERUVEN_BOMBA_SEVIYELERI},
{ad:"Yayılan Taş",tur:"yayilan",ikon:"🪨",renk:"#b28cf0,#7a4fd1",seviyeler:SERUVEN_YAYILAN_SEVIYELERI},
{ad:"Harf Defteri",tur:"defter",ikon:"📒",renk:"#f5c451,#d99a1c",seviyeler:SERUVEN_DEFTER_SEVIYELERI},
{ad:"Klasik",tur:"klasik",ikon:"🔤",renk:"#7fd1e8,#2a8fb3",seviyeler:SERUVEN_KLASIK_SEVIYELERI},
{ad:"Çetrefilli",tur:"cetrefilli",ikon:"🌀",renk:"#f28bb5,#d1457a",seviyeler:SERUVEN_CETREFILLI_SEVIYELERI}
];
const SERUVEN_SEVIYE_SAYISI=20;
const SERUVEN_RASTGELE_SEVIYE=20;   // kısım bitince oynanan rastgele oyun (21. oyun)
const SERUVEN_RASTGELE_SURE=120;

let seruvenAcikKisim=0;


/* ---------- İlerleme: her kısım için 20 seviyenin yıldızı (0 = geçilmedi) ---------- */

function seruvenIlerleme(){
try{
let v=JSON.parse(localStorage.getItem("konfetiSeruven")||"{}");
return (v && typeof v==="object") ? v : {};
}catch(e){ return {}; }
}

function seruvenYildizlar(k){
let v=seruvenIlerleme()[k];
let l=[];
for(let i=0;i<SERUVEN_SEVIYE_SAYISI;i++)l.push((v && v[i]) || 0);
return l;
}

function seruvenKaydet(k,s,yildiz){
let v=seruvenIlerleme();
let l=seruvenYildizlar(k);
l[s]=Math.max(l[s],yildiz);
v[k]=l;
try{ localStorage.setItem("konfetiSeruven",JSON.stringify(v)); }catch(e){}
}

/* Sıradaki seviye: geçilmemiş ilk seviye (hepsi geçildiyse 20 = rastgele oyun) */
function seruvenSiradakiSeviye(k){
let i=seruvenYildizlar(k).indexOf(0);
return i===-1 ? SERUVEN_RASTGELE_SEVIYE : i;
}

function seruvenToplamGecilen(){
let n=0;
for(let k=0;k<SERUVEN_KISIMLARI.length;k++){
n+=seruvenYildizlar(k).filter(function(y){ return y>0; }).length;
}
return n;
}


/* ---------- Kelime Serüveni sayfası: kısım kartları ve toplam ilerleme ---------- */

function seruvenSayfasi(){
hideAllScreens();
seruvenKisimlariCiz();
document.getElementById("seruvenScreen").style.display="block";
}

function seruvenKisimlariCiz(){

let h="";

SERUVEN_KISIMLARI.forEach(function(kisim,k){

let hazir=!!kisim.seviyeler;
let gecilen=seruvenYildizlar(k).filter(function(y){ return y>0; }).length;
let bitti=gecilen===SERUVEN_SEVIYE_SAYISI;
let yuzde=Math.round(gecilen/SERUVEN_SEVIYE_SAYISI*100);

h+="<div class=\"seruven-kart"+(hazir ? "" : " yakinda")+"\""+(hazir ? " onclick=\"seruvenSeviyeleriGoster("+k+")\"" : "")+">";
h+="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,"+kisim.renk+");\">"+kisim.ikon+"</div>";
h+="<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">"+kisim.ad+(bitti ? " <i class=\"fa-solid fa-check seruven-tik\"></i>" : "")+"</div>";
if(hazir){
h+="<div class=\"seruven-kart-ilerleme\"><div class=\"seruven-bar\"><div class=\"seruven-bar-dolu\" style=\"width:"+yuzde+"%;\"></div></div><span>"+gecilen+" / "+SERUVEN_SEVIYE_SAYISI+"</span></div>";
}
h+="</div>";

if(hazir){
h+="<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();seruvenOyna("+k+","+seruvenSiradakiSeviye(k)+")\"><i class=\"fa-solid fa-play\"></i></button>";
}
else if(kisim.ad!=="Yakında"){
h+="<div class=\"seruven-yakinda\">Yakında</div>";
}

h+="</div>";

});

document.getElementById("seruvenKisimlar").innerHTML=h;

// Toplam ilerleme ve madalya: 1-49 bronz, 50-79 gümüş, 80-100 altın
let toplam=seruvenToplamGecilen();
let enCok=SERUVEN_KISIMLARI.length*SERUVEN_SEVIYE_SAYISI;
let madalya=null;
if(toplam>=80)madalya=["🥇","Altın"];
else if(toplam>=50)madalya=["🥈","Gümüş"];
else if(toplam>=1)madalya=["🥉","Bronz"];

document.getElementById("seruvenOzet").innerHTML="<div class=\"seruven-ozet\"><div class=\"seruven-ozet-yildiz\">⭐</div>"
+"<div class=\"seruven-ozet-govde\"><b>Toplam İlerleme</b><div class=\"seruven-kart-ilerleme\"><div class=\"seruven-bar\"><div class=\"seruven-bar-dolu\" style=\"width:"+Math.round(toplam/enCok*100)+"%;\"></div></div><span>"+toplam+" / "+enCok+"</span></div></div>"
+(madalya ? "<div class=\"seruven-madalya\"><span>"+madalya[0]+"</span><small>"+madalya[1]+"</small></div>" : "")+"</div>";

}


/* ---------- Seviyeler sayfası: 20 seviye; geçilenler ve sıradaki açık ---------- */

function seruvenSeviyeleriGoster(k){
seruvenAcikKisim=k;
hideAllScreens();
seruvenSeviyeleriCiz();
document.getElementById("seruvenSeviyeScreen").style.display="block";
}

function seruvenSeviyeleriCiz(){

let k=seruvenAcikKisim;
let yildizlar=seruvenYildizlar(k);
let siradaki=seruvenSiradakiSeviye(k);

document.getElementById("seruvenSeviyeBaslik").innerHTML=SERUVEN_KISIMLARI[k].ad;

let h="<div class=\"seruven-seviyeler\">";
for(let s=0;s<SERUVEN_SEVIYE_SAYISI;s++){
let acik=s<=siradaki;
let y=yildizlar[s];
h+="<button class=\"seruven-seviye"+(acik ? "" : " kilitli")+(y ? " gecildi" : "")+"\""+(acik ? " onclick=\"seruvenOyna("+k+","+s+")\"" : " disabled")+">";
h+="<b>"+(s+1)+"</b><span>"+(y ? "★".repeat(y)+"☆".repeat(3-y) : "")+"</span></button>";
}
h+="</div>";

if(siradaki===SERUVEN_RASTGELE_SEVIYE){
h+="<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"seruvenOyna("+k+","+SERUVEN_RASTGELE_SEVIYE+")\"><div class=\"icon-circle\">🎲</div><div class=\"menu-copy\"><b>Rastgele Oyun</b><span>"+(SERUVEN_KISIMLARI[k].tur==="hedef" ? "Rastgele 2 kelime" : "Rastgele bir seviye")+"</span></div><div class=\"arrow\">›</div></button>";
}

h+="<button class=\"menu-card full-card white\" style=\"margin-top:1em;\" onclick=\"seruvenSifirlaSor("+k+")\"><div class=\"icon-circle\">🔄</div><div class=\"menu-copy\"><b>Sıfırla</b><span>Bu kısmın ilerlemesini sil</span></div><div class=\"arrow\">›</div></button>";

document.getElementById("seruvenSeviyeler").innerHTML=h;

}

function seruvenSifirlaSor(k){
openDetailModal("<p class=\"screen-title\">"+SERUVEN_KISIMLARI[k].ad+" ilerlemesi silinsin mi?</p>"
+"<button class=\"menu-card full-card red\" style=\"margin-top:1em;\" onclick=\"seruvenSifirla("+k+")\"><div class=\"menu-copy\"><b>Evet, sıfırla</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"closeDetailModal()\"><div class=\"menu-copy\"><b>Vazgeç</b></div></button>");
}

function seruvenSifirla(k){
let v=seruvenIlerleme();
delete v[k];
try{ localStorage.setItem("konfetiSeruven",JSON.stringify(v)); }catch(e){}
closeDetailModal();
seruvenKisimlariCiz();
seruvenSeviyeleriCiz();
}


/* ---------- Seviye oyunu ---------- */

function seruvenOyna(k,s){

let kisim=SERUVEN_KISIMLARI[k];
let ayar;
if(s===SERUVEN_RASTGELE_SEVIYE){
// Kısım bitince: Hedef Kelimeler'de 4-6 harfli rastgele 2 kelimelik zincir, diğerlerinde rastgele bir seviye
if(kisim.tur==="hedef"){
let n=function(){ return 4+Math.floor(Math.random()*3); };
ayar=seruvenHedef({tur:"zincir",kelimeler:[n(),n()],artis:0.025,sure:SERUVEN_RASTGELE_SURE});
}
else ayar=kisim.seviyeler[Math.floor(Math.random()*kisim.seviyeler.length)];
}
else ayar=kisim.seviyeler[s];

seruvenAcikKisim=k;
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;

// Oyun ekranındayken (Tekrar / Sonraki seviye) sayfa değişmez
let playAreaEl=document.getElementById("playArea");
if(playAreaEl.style.display!=="block"){
hideAllScreens();
playAreaEl.style.display="block";
}

seruvenOyunu={kisim:k,seviye:s,tur:kisim.tur,ayar:ayar,hedefler:[],bulunan:new Set(),yardimSans:SERUVEN_YARDIM_BASLANGIC,toplam:0,tamam:0,kelimeSayaci:0,gecen:0,kullanilan:[],olay:[],avDenge:0,bombaNo:0,sonBomba:0,griSira:0,buzSira:0,yenilenen:[],avImza:"",avVar:true,avSn:0,cikisSn:0,cikisImza:"",cikisVar:true,patladi:false,defter:[],yarim:[],puan:0,yardimHakki:false,sonHarf:null};

newGame({seruven:true,sure:ayar.sure});

}

/* Açılış harfleri rastgele (Hedef Kelimeler'de hedef, taşlar dağıtılınca tahtaya göre seçilir) */
function seruvenTahtasi(){
return generateWordGameData(seruvenOyunu.tur==="klasik" ? SERUVEN_KLASIK_EN_AZ : undefined);
}

/* Taşlar dağıtılmadan önce işaretler konur: avlanacak taşlar (farklı harfler), bombalar, gri ya da buzlu taşlar.
   Harfler değişmez, işaret rastgele taşlara gelir. */
function seruvenTahtaHazirla(){

let o=seruvenOyunu;
let a=o.ayar;

if(o.tur==="hedef"){
// Seçmelide bütün hedefler baştan açılır
let n=o.ayar.tur==="secmeli" ? o.ayar.kelimeler.length : 1;
for(let i=0;i<n;i++)seruvenHedefSec();
}
else if(o.tur==="av"){
// Gizli denge: tahtada yazılabilen 5+ harfli kelime azsa avların canı azalır
if(a.denge){
let say=computeAchievableWords(seruvenTahtaHarfleri(-1),seruvenJokerSayisi()).filter(function(w){ return w.length>=5; }).length;
o.avDenge=say<70 ? -2 : (say<150 ? -1 : 0);
}
let n=0;
for(let i=0;i<a.hedef;i++){ if(seruvenAvKoy())n++; }
o.toplam=Math.max(a.toplam,n);
// Gizli: avla yaygın kelime kurulamıyorsa tahta görünmeden harf ayarlanır
if(!seruvenIsaretKullanilabilir())seruvenAvHarfiAyarla(wordTiles.filter(function(t){ return !t.av && t.letter!=='★'; }),true);
}
else if(o.tur==="bomba"){
let n=0;
for(let i=0;i<Math.min(a.bomba,a.tavan);i++){ if(seruvenBombaKoy())n++; }
o.toplam=Math.max(a.toplam,n);
if(!seruvenIsaretKullanilabilir())seruvenAvHarfiAyarla(wordTiles.filter(function(t){ return !seruvenIsaretli(t) && t.letter!=='★'; }),true);
}
else if(o.tur==="yayilan")seruvenDalgaKoy();

}

function seruvenJokerSayisi(){
return wordTiles.filter(function(t){ return t.letter==='★'; }).length;
}

/* ---------- Hedef Kelimeler: hedef seçimi ve gizli yardım ---------- */

/* Kelimenin tahtada eksik olan harfleri (harfler: tahtadaki harfler, joker hariç) */
function seruvenEksikHarfler(kelime,harfler){
let say={};
harfler.forEach(function(h){ say[h]=(say[h]||0)+1; });
let eksik=[];
for(let h of kelime){
if(say[h]>0)say[h]--;
else eksik.push(h);
}
return eksik;
}

function seruvenTahtaHarfleri(haric){
return wordTiles.filter(function(t,i){ return i!==haric && t.letter && t.letter!=='★'; }).map(function(t){ return t.letter; });
}

/* Açık (bulunmamış) hedefler: seçmelide hepsi, öteki türlerde yalnız sonuncusu */
function seruvenAcikHedefler(){
let o=seruvenOyunu;
let l=o.ayar.tur==="secmeli" ? o.hedefler : o.hedefler.slice(-1);
return l.filter(function(w){ return !o.bulunan.has(w); });
}

/* Sıradaki hedef havuzdan rastgele seçilir; tek koşul, o an tahtada hemen yazılabilir olmaması */
function seruvenHedefSec(){
let o=seruvenOyunu;
let n=o.ayar.kelimeler[o.hedefler.length];
let harfler=seruvenTahtaHarfleri(-1);
let joker=seruvenJokerSayisi();
let adaylar=(SERUVEN_KELIMELER[n]||[]).filter(function(w){ return !o.hedefler.includes(w); });
let uygun=adaylar.filter(function(w){ return !window.KonfetiOyun.kurulabilir(w,harfler,joker); });
let liste=uygun.length ? uygun : adaylar;
o.hedefler.push(liste[Math.floor(Math.random()*liste.length)]);
o.yardimSans=SERUVEN_YARDIM_BASLANGIC;
}

/* Gizli yardım: canı biten taşın yerine, hedefin eksik harflerinden biri gelebilir.
   Yalnız 5+ harfli kelimeden sonra ve kelime başına en fazla 1 kez. Şans başta düşük,
   eksik harf gelmedikçe bu kelimelerde gelen her yeni harfte artar, gelince başa döner.
   tur: sesli/sessiz zorunluluğu ("serbest" ise ikisi de olabilir); haric: yenilenen taşın yeri */
function seruvenYardimHarfi(tur,haric){
let o=seruvenOyunu;
if(!o || o.tur!=="hedef" || !o.yardimHakki)return null;
let harfler=seruvenTahtaHarfleri(haric);
let eksik=[];
seruvenAcikHedefler().forEach(function(w){ eksik=eksik.concat(seruvenEksikHarfler(w,harfler)); });
if(tur==="sesli")eksik=eksik.filter(function(h){ return VOWELS.includes(h); });
else if(tur==="sessiz")eksik=eksik.filter(function(h){ return !VOWELS.includes(h); });
if(!eksik.length)return null;
if(Math.random()<o.yardimSans){
o.yardimSans=SERUVEN_YARDIM_BASLANGIC;
o.yardimHakki=false;
return eksik[Math.floor(Math.random()*eksik.length)];
}
o.yardimSans+=o.ayar.artis;
return null;
}

/* İşaretsiz, joker olmayan taşların yerleri */
function seruvenBosYerler(){
return wordTiles.map(function(t,i){ return i; }).filter(function(i){
let t=wordTiles[i];
return t.letter!=='★' && t.letter!==null && !seruvenIsaretli(t);
});
}

/* Yeni av: başka bir avla aynı harfte olmayan rastgele boş taşa; başka seçenek varsa seyrek harflere konmaz.
   can: kaçan avın kalan canı (yoksa seviyenin canı), haric: av konmayacak taşlar. Taşın kendi canı saklanır. */
function seruvenAvKoy(can,haric){
let o=seruvenOyunu;
let avHarfleri=wordTiles.filter(function(t){ return t.av; }).map(function(t){ return t.letter; });
let yerler=seruvenBosYerler().filter(function(i){ return !(haric||[]).includes(wordTiles[i]) && !avHarfleri.includes(wordTiles[i].letter); });
let sik=yerler.filter(function(i){ return !SERUVEN_AV_SEYREK.includes(wordTiles[i].letter); });
if(sik.length)yerler=sik;
// Gizli: başka seçenek varsa av, yaygın bir 5+ harfli kelimede kullanılabilen harfe konur
let kelimeler=seruvenYayginKurulan();
let kullanilir=yerler.filter(function(i){ let h=wordTiles[i].letter; return kelimeler.some(function(w){ return w.includes(h); }); });
if(kullanilir.length)yerler=kullanilir;
if(!yerler.length)return false;
let t=wordTiles[yerler[Math.floor(Math.random()*yerler.length)]];
t.av=true;
t.avEski=t.life;
t.life=can || Math.max(1,o.ayar.can+o.avDenge);
return true;
}

/* Yeni bomba: rastgele boş taşa, sırası numarasıyla */
function seruvenBombaKoy(){
let o=seruvenOyunu;
let yerler=seruvenBosYerler();
if(!yerler.length)return false;
// Gizli: başka seçenek varsa seyrek harfe konmaz; yaygın bir 5+ harfli kelimede kullanılabilen harfe konur;
// sıralıda ayrıca sıradaki bombayı kullanılabilir bırakır
let sik=yerler.filter(function(i){ return !SERUVEN_AV_SEYREK.includes(wordTiles[i].letter); });
if(sik.length)yerler=sik;
let iyi=yerler.filter(function(i){
let t=wordTiles[i];
t.bomba=0;
t.bombaNo=o.bombaNo+1;
let tamam=seruvenIsaretKullanilabilir(t);
t.bomba=null;
return tamam;
});
if(iyi.length)yerler=iyi;
let t=wordTiles[yerler[Math.floor(Math.random()*yerler.length)]];
t.bomba=o.ayar.sayac;
t.bombaNo=++o.bombaNo;
t.bombaSn=o.gecen;
o.sonBomba=o.gecen;
return true;
}

/* Tahtadaki bombalar sıralarına göre (sıralı bölümde ilki sıradaki) */
function seruvenBombalar(){
return wordTiles.filter(function(t){ return typeof t.bomba==="number"; }).sort(function(x,y){ return x.bombaNo-y.bombaNo; });
}

function seruvenTahtadaki(f){
return wordTiles.filter(f).length;
}

/* Oyun ekranından çıkılınca seviye bırakılır */
function seruvenBirak(){
clearInterval(timer);
gameActive=false;
resultRecorded=true;
seruvenOyunu=null;
}


/* ---------- Görev bilgisi ve taş görünümü ---------- */

/* Harf, henüz bulunmamış bir hedef kelimede geçiyor mu (taş turuncu görünür) */
function seruvenHedefHarfi(harf){
return !!seruvenOyunu && seruvenAcikHedefler().some(function(w){ return w.includes(harf); });
}

function seruvenTasSinifi(t){
let o=seruvenOyunu;
if(!o)return "";
if(o.tur==="klasik")return " canisiz";
if(t.letter==='★')return "";
if(o.tur==="hedef")return seruvenHedefHarfi(t.letter) ? " hedef-harf" : "";
if(o.tur==="av")return t.av ? " av-tasi" : "";
if(o.tur==="bomba")return typeof t.bomba==="number" ? " bomba-tasi" : "";
if(o.tur==="yayilan"){
if(t.buz)return " buz-tas";
if(t.gri)return " gri-tas"+(o.ayar.dondur && t===seruvenDonacak(null) ? " donacak" : "");
if(o.ayar.bulas){
let i=wordTiles.indexOf(t);
if(seruvenKomsular(i).some(function(n){ return wordTiles[n].gri; }))return " gri-komsu";
}
}
return "";
}

function seruvenTasEki(t){
let o=seruvenOyunu;
if(!o || o.tur!=="bomba" || typeof t.bomba!=="number")return "";
let m;
if(!o.ayar.saniyeli)m="💣"+t.bomba;
else if(o.ayar.sirali){
let sira=seruvenBombalar().indexOf(t)+1;
m=sira===1 ? "⏱️"+t.bomba : "#"+sira;
}
else m="⏱️"+t.bomba;
return "<span class=\"bomba-sayac\">"+m+"</span>";
}

/* Saniyede bir değişen taşlar ekranı yeniden çizmeden güncellenir (sürükleme bozulmasın) */
function seruvenTaslariGuncelle(){
wordTiles.forEach(function(t){
let el=document.querySelector('#wordCards .card[data-id="'+t.id+'"]');
if(!el)return;
el.classList.remove("hedef-harf","av-tasi","bomba-tasi","gri-tas","buz-tas","donacak","gri-komsu");
seruvenTasSinifi(t).trim().split(" ").forEach(function(c){ if(c)el.classList.add(c); });
let can=el.querySelector(".tile-life");
if(can)can.innerHTML=t.life;
let eski=el.querySelector(".bomba-sayac");
if(eski)eski.remove();
let ek=seruvenTasEki(t);
if(ek)el.insertAdjacentHTML("beforeend",ek);
});
}

/* Seviyenin kuralı tek cümleyle (seviye başında görünür) */
function seruvenKuralMetni(){
let o=seruvenOyunu;
let a=o.ayar;
if(o.tur==="hedef"){
if(a.tur==="zincir")return "Hedefler birbiri ardına gelir: biri bulununca yenisi açılır!";
if(a.tur==="secmeli")return (a.kelimeler.length>2 ? "Hedefler birden açık" : "İki hedef birden açık")+": hangisini önce yazacağına sen karar ver!";
if(a.tur==="zor")return "Hedefler birbiri ardına gelir, sonuncusu en zoru!";
return "Başka kelimeler yazıp harfleri yenile, hedef kelimeyi yaz!";
}
if(o.tur==="klasik" || o.tur==="cetrefilli"){
let bas=o.tur==="klasik" ? "Harfler hiç değişmez. " : "";
if(a.sayim==="uzun")return bas+"5+ harfli kelime 2, kısa kelime 1 sayılır: "+a.hedef+" puan topla!";
if(a.sayim==="zincir")return bas+"Her kelime bir öncekinin son harfiyle başlarsa sayılır: "+a.hedef+" kelime bul!";
if(a.sayim==="bes")return bas+"Yalnız 5+ harfli kelimeler sayılır: "+a.hedef+" kelime bul!";
return bas+"Her kelime 1 sayılır: "+a.hedef+" kelime bul!";
}
if(o.tur==="defter"){
if(a.kural==="yigin")return "Bir kelimede ne kadar çok yeni harf, o kadar çok puan: "+a.hedef+" puan topla!";
if(a.kural==="cift")return "Bir harf ancak art arda iki kelimede kullanılınca deftere yazılır: "+a.hedef+" harf topla!";
if(a.kural==="unut")return "Kullandığın harfler defterin sonuna geçer, her kelimeden sonra en baştaki harf düşer: "+a.hedef+" harf topla!";
return "Kelimelerindeki her yeni harf deftere yazılır: "+a.hedef+" farklı harf topla!";
}
if(o.tur==="av"){
if(a.dev)return "Dev av: canı yüksek kırmızı taş her vuruşta kaçar, uzun kelimeyle vurursan daha çok can götürür!";
if(a.bas)return "İlk harf avı: kırmızı taş kelimenin ilk harfi olursa tek vuruşta avlanır!";
if(a.vurus)return "Uzun vuruş: kırmızı taşa 5 harfli kelime 1, 6 harfli 2, 7 harfli 3 can götürür!";
if(a.can>1)return "Kırmızı taşın üstündeki sayı avın canı: taşı her 5+ harfli kelimede kullanınca 1 can gider!";
return "En az 5 harfli kelimelerle kırmızı taşları kullanıp avla, avlandıkça yenisi gelir!";
}
if(o.tur==="bomba"){
if(a.sirali)return "Bombaları numara sırasıyla çöz: yalnız sıradakinin saati işler, sırası gelmeyeni kullanırsan patlar!";
if(!a.saniyeli)return "Bombanın sayacı her kelimede ve her "+a.kelsn+" saniyede bir düşer: 0 olmadan bombalı taşı kullan!";
if(a.aktar)return "Bombayı çözünce kalan saniyesi öteki bombalara geçer: çabuk çöz, ötekiler rahatlasın!";
return "Bombanın saati işliyor: patlamadan önce bombalı taşı en az 5 harfli bir kelimede kullan!";
}
let temizle="tahtayı "+a.dalga+" kez temizle!";
if(a.buz)return "Buzlu taş 5+ harfli kelimede kullanılamaz, yanındaki taşı 5+ harfli kelimede kullanınca kırılır; buz "+a.saniye+" saniyede bir yayılır ama en çok "+a.tavan+" olur, "+temizle;
if(a.bulas && a.saniye)return "Grinin yanındaki taşı griyle aynı kelimede kullanmazsan gri ona bulaşır, ayrıca gri "+a.saniye+" saniyede bir yayılır; "+temizle;
if(a.bulas)return "Grinin yanındaki taşı kullanırsan griyi de aynı kelimede kullan, yoksa gri o taşa bulaşır; "+temizle;
if(a.dondur)return "Gri "+a.saniye+" saniyede bir yayılır ve en eski gri buza döner; en çok "+a.tavan+" buz olur, fazlası yeniden griye döner, "+temizle;
return "Gri "+(a.aralik>1 ? "her "+a.aralik+" kelimede bir" : "her kelimeden sonra")+" yayılır; yan yana griler ancak aynı kelimede birlikte kullanılınca silinir, "+temizle;
}

function seruvenIsaretli(t){
return !!(t.av || typeof t.bomba==="number" || t.gri || t.buz);
}

function seruvenGorevCiz(){

let o=seruvenOyunu;
if(!o)return;
let a=o.ayar;

function satir(m){ return "<div class=\"seruven-hedef\">"+m+"</div>"; }
let baslik, liste, etiket, deger, oran;

if(o.tur==="hedef"){
let toplamHedef=a.kelimeler.length;
baslik=toplamHedef>1 ? "HEDEF KELİMELER" : "HEDEF KELİME";
liste=o.hedefler.map(function(w,i){
let bulundu=o.bulunan.has(w);
let zor=a.tur==="zor" && i===toplamHedef-1;
return "<div class=\"seruven-hedef"+(bulundu ? " bulundu" : "")+"\">"+(bulundu ? "✓ " : "")+w+(zor && !bulundu ? " (zor)" : "")+"</div>";
}).join("");
let sirada=toplamHedef-o.hedefler.length;
if(sirada>0)liste+=satir("Sırada "+sirada+" kelime");
etiket="BULUNAN";
deger=o.bulunan.size+"/"+toplamHedef;
oran=o.bulunan.size/toplamHedef;
}
else if(o.tur==="av"){
baslik="AVLANACAK HARFLER";
liste=wordTiles.filter(function(t){ return t.av; }).map(function(t){ return satir(t.letter+" ×"+t.life); }).join("");
let sirada=o.toplam-o.tamam-seruvenTahtadaki(function(t){ return t.av; });
if(sirada>0)liste+=satir("Sırada "+sirada+" av");
etiket="AVLANAN";
deger=o.tamam+"/"+o.toplam;
oran=o.toplam ? o.tamam/o.toplam : 1;
}
else if(o.tur==="bomba"){
baslik="BOMBALAR";
liste=seruvenBombalar().map(function(t,i){
let kelimeBombasi=a.kelsn ? "💣"+t.bomba+" · "+(a.kelsn-(o.gecen-t.bombaSn)%a.kelsn)+" sn" : "💣"+t.bomba;
return satir((a.sirali ? (i+1)+". " : "")+t.letter+" "+(a.saniyeli ? ((a.sirali && i>0) ? "" : "⏱️"+t.bomba) : kelimeBombasi));
}).join("");
let sirada=o.toplam-o.tamam-seruvenTahtadaki(function(t){ return typeof t.bomba==="number"; });
if(sirada>0)liste+=satir("Sırada "+sirada+" bomba");
etiket="ÇÖZÜLEN";
deger=o.tamam+"/"+o.toplam;
oran=o.toplam ? o.tamam/o.toplam : 1;
}
else if(o.tur==="defter"){
baslik="DEFTER";
liste="<div class=\"seruven-defter\">"+(o.defter.length ? o.defter.map(function(h,i){
return "<span"+(a.kural==="unut" && i===0 ? " class=\"dusecek\"" : "")+">"+h+"</span>";
}).join("") : "<small>Henüz harf yok</small>")+"</div>";
if(a.kural==="cift" && o.yarim.length)liste+=satir("Yarım: "+o.yarim.join(" "));
if(a.kural==="yigin"){
liste+=satir("Yeni harf: 1→1 · 2→3 · 3→6 · 4→10 puan");
etiket="PUAN";
deger=Math.min(o.puan,a.hedef)+"/"+a.hedef;
oran=Math.min(1,o.puan/a.hedef);
}
else{
etiket="HARF";
deger=o.defter.length+"/"+a.hedef;
oran=Math.min(1,o.defter.length/a.hedef);
}
}
else if(o.tur==="klasik" || o.tur==="cetrefilli"){
baslik="KELİMELER";
if(a.sayim==="uzun")liste=satir("5+ harf = 2 · kısa = 1");
else if(a.sayim==="zincir")liste=satir(o.sonHarf ? "Sıradaki harf: "+o.sonHarf : "İlk kelime serbest");
else if(a.sayim==="bes")liste=satir("Yalnız 5+ harfli sayılır");
else liste=satir("Her kelime 1 sayılır");
etiket=a.sayim==="uzun" ? "PUAN" : "KELİME";
deger=Math.min(o.puan,a.hedef)+"/"+a.hedef;
oran=Math.min(1,o.puan/a.hedef);
}
else{
let gri=seruvenTahtadaki(function(t){ return t.gri; });
let buz=seruvenTahtadaki(function(t){ return t.buz; });
baslik=a.buz ? "BUZLU TAŞLAR" : "GRİ TAŞLAR";
liste="";
if(!a.buz)liste+=satir("Gri: "+gri);
if(a.buz || a.dondur)liste+=satir("Buz: "+buz+(a.tavan ? " / en çok "+a.tavan : ""));
if(a.saniye)liste+=satir((a.saniye-o.gecen%a.saniye)+" sn sonra yayılır");
else if(a.aralik)liste+=satir(a.aralik>1 ? "Her "+a.aralik+" kelimede yayılır" : "Her kelimeden sonra yayılır");
etiket="TEMİZLİK";
deger=o.tamam+"/"+a.dalga;
oran=o.tamam/a.dalga;
}

document.getElementById("seruvenGorevBaslik").innerHTML=baslik;
document.getElementById("seruvenHedefler").innerHTML=liste;
document.getElementById("wordTargetLabel").innerHTML=etiket;
document.getElementById("wordTarget").innerHTML=deger;
document.getElementById("wordTargetBar").style.width=Math.round(oran*100)+"%";

}

/* Kelime yazılmadan önce: buzlu taş 5+ harfli kelimede kullanılamaz (kısa kelimede kullanılabilir, etkisi olmaz) */
function seruvenEngel(yerler,kelime){
let o=seruvenOyunu;
if(!o || kelime.length<5)return null;
if(yerler.some(function(i){ return wordTiles[i].buz; }))return "Buzlu taş 5+ harfli kelimede kullanılamaz; yanındaki taşı kullanarak kır.";
return null;
}


/* ---------- Kelime yazılınca ---------- */

/* Harfler değişmeden önce: avlanan, çözülen bomba, kırılan buz, silinen ve bulaşan gri taşlar belirlenir
   (oyun, kelimedeki her taşın canını sonra 1 azaltır) */
function seruvenKelimeOncesi(yerler,kelime){
let o=seruvenOyunu;
if(!o)return;
let a=o.ayar;
o.kullanilan=yerler.map(function(i){ return wordTiles[i]; });
o.olay=[];
o.yardimHakki=o.tur==="hedef" && kelime.length>=5;

// Klasik: harflerin canı yok (oyun canı sonra 1 azaltır, önceden 1 artırılır), tahta değişmez
if(o.tur==="klasik"){
o.kullanilan.forEach(function(t){ t.life++; });
o.yenilenen=[];
return;
}

// Bu kelimeden sonra yeni harf gelecek taşlar (Harf Avı'nın gizli harf yönlendirmesi için)
o.yenilenen=o.kullanilan.filter(function(t){ return t.letter!=='★' && !seruvenIsaretli(t) && t.life<=1; });

// 2-4 harfli kelime işaretli taşlara etki etmez (canları da düşmez)
if(kelime.length<5 && o.tur!=="hedef" && o.tur!=="defter"){
if(o.kullanilan.some(seruvenIsaretli))o.olay.push("Kısa kelime işaretli taşları etkilemez.");
o.kullanilan.forEach(function(t){ if(seruvenIsaretli(t))t.life++; });
return;
}

if(o.tur==="av"){
let vurus=a.vurus ? kelime.length-4 : 1;
o.kullanilan.forEach(function(t,j){
if(!t.av)return;
let darbe=(a.bas && j===0) ? t.life : vurus;
if(t.life<=darbe){
t.av=false;
t.life=1;
o.tamam++;
o.olay.push("🎯 "+t.letter+" avlandı!");
return;
}
let kalan=t.life-darbe;
if(a.dev){
// Dev av kaçar; eski taş kendi canına döner
t.av=false;
t.life=t.avEski;
if(seruvenAvKoy(kalan,o.kullanilan))o.olay.push("💨 Av kaçtı! ×"+kalan);
else{ t.av=true; t.life=kalan+1; }
}
else t.life=kalan+1;
});
// Bu kelimeden sonra yeni harf gelecek taşlar (gizli harf yönlendirmesi için)
o.yenilenen=o.kullanilan.filter(function(t){ return t.letter!=='★' && !t.av && t.life<=1; });
}

else if(o.tur==="bomba"){
let siradaki=a.sirali ? seruvenBombalar()[0] : null;
let aktarilan=0;
o.kullanilan.forEach(function(t){
if(typeof t.bomba!=="number")return;
if(siradaki && t!==siradaki){ o.patladi=true; return; }
if(a.aktar)aktarilan+=t.bomba;
t.bomba=null;
o.tamam++;
o.olay.push("✂️ Bomba çözüldü!");
});
o.yenilenen=o.kullanilan.filter(function(t){ return t.letter!=='★' && !seruvenIsaretli(t) && t.life<=1; });
if(aktarilan && !o.patladi){
let digerleri=seruvenBombalar();
digerleri.forEach(function(t){ t.bomba=Math.min(a.sayac,t.bomba+aktarilan); });
if(digerleri.length)o.olay.push("⏱️ +"+aktarilan+" sn öteki bombalara!");
}
}

else if(o.tur==="yayilan"){
// Kullanılan taşın yanındaki (sağ, sol, üst, alt) buzlar kırılır
let kirilan=0;
yerler.forEach(function(i){
seruvenKomsular(i).forEach(function(n){
if(wordTiles[n].buz){ wordTiles[n].buz=false; kirilan++; }
});
});
if(kirilan)o.olay.push("🧊 "+kirilan+" buz kırıldı!");
// Kullanılan gri silinir (kenette yanındaki bütün griler de bu kelimedeyse)
let silinecek=yerler.filter(function(i){
if(!wordTiles[i].gri)return false;
return !a.kenet || seruvenKomsular(i).every(function(n){ return !wordTiles[n].gri || yerler.includes(n); });
});
silinecek.forEach(function(i){ wordTiles[i].gri=false; });
if(silinecek.length)o.olay.push("✨ "+silinecek.length+" gri taş silindi!");
// Bulaşma: kalan grinin yanında olup bu kelimede kullanılan taşlar griye döner
if(a.bulas){
let bulasan=yerler.filter(function(i){
let t=wordTiles[i];
return !t.gri && !t.buz && t.letter!=='★' && seruvenKomsular(i).some(function(n){ return wordTiles[n].gri; });
});
bulasan.forEach(function(i){ seruvenGriYap(wordTiles[i]); });
if(bulasan.length)o.olay.push("⚠️ Gri bulaştı!");
}
}
}

function seruvenKomsular(i){
let SUTUN=4;
let l=[];
if(i-SUTUN>=0)l.push(i-SUTUN);
if(i+SUTUN<wordTiles.length)l.push(i+SUTUN);
if(i%SUTUN>0)l.push(i-1);
if(i%SUTUN<SUTUN-1 && i+1<wordTiles.length)l.push(i+1);
return l;
}

/* Geçerli kelimeden sonra (harfler değişti): görev ilerler, seviye biter ya da kaybedilir */
function seruvenKelime(kelime){

let o=seruvenOyunu;
if(!o || resultRecorded)return;
let a=o.ayar;
let mesaj=o.olay.length ? o.olay.join(" ") : kelime+" geçerli, harfler yenilendi.";

if(o.tur==="hedef"){
if(seruvenAcikHedefler().includes(kelime)){
o.bulunan.add(kelime);
mesaj="🎯 "+kelime+" bulundu!";
if(o.bulunan.size>=a.kelimeler.length){ seruvenGorevCiz(); seruvenBitti(true); return; }
if(a.tur!=="secmeli"){
seruvenHedefSec();
mesaj+=" Sıradaki hedef: "+seruvenAcikHedefler()[0];
}
}
}
else if(o.tur==="klasik" || o.tur==="cetrefilli"){
mesaj=seruvenSay(kelime);
if(o.puan>=a.hedef){ seruvenGorevCiz(); seruvenBitti(true); return; }
}
else if(o.tur==="defter"){
// Kısa kelime yalnız harfleri yeniler, deftere dokunmaz
if(kelime.length<5){ document.getElementById("wordMessage").innerHTML=kelime+" geçerli, harfler yenilendi. Deftere yalnız 5+ harfli kelimeler yazılır."; seruvenGorevCiz(); return; }
mesaj=seruvenDefterYaz(kelime);
if((a.kural==="yigin" ? o.puan : o.defter.length)>=a.hedef){ seruvenGorevCiz(); seruvenBitti(true); return; }
if(a.kural==="unut" && o.defter.length){
mesaj+=" "+o.defter.shift()+" düştü.";
}
}
else if(o.tur==="av"){
// Avlanan avın yerine bir tane gelir: tahtada en çok "hedef" kadar av olur
let tahtada=function(){ return seruvenTahtadaki(function(t){ return t.av; }); };
while(tahtada()<a.hedef && o.tamam+tahtada()<o.toplam && seruvenAvKoy()){}
if(o.tamam>=o.toplam){ seruvenGorevCiz(); seruvenBitti(true); return; }
// Gizli: avla yaygın kelime kurulamıyorsa yeni gelen harf buna göre seçilir (joker gelen taşa dokunulmaz)
if(!seruvenIsaretKullanilabilir())seruvenAvHarfiAyarla(o.yenilenen.filter(function(t){ return t.letter!=='★' && !t.av; }),true);
}
else if(o.tur==="bomba"){
let patladi=o.patladi;
if(!a.saniyeli){
seruvenBombalar().forEach(function(t){
if(kelime.length>=5 && o.kullanilan.includes(t))return;
t.bomba--;
if(t.bomba<=0)patladi=true;
});
}
if(patladi){ seruvenGorevCiz(); seruvenBitti(false,o.patladi ? "Sırası gelmeyen bomba patladı 💥" : "Bomba patladı 💥"); return; }
if(o.tamam>=o.toplam){ seruvenGorevCiz(); seruvenBitti(true); return; }
// Gizli: bomba ya da tahta yaygın kelimeyle ilerleyemiyorsa yeni gelen harf buna göre seçilir
if(!seruvenIsaretKullanilabilir())seruvenAvHarfiAyarla(o.yenilenen.filter(function(t){ return t.letter!=='★' && !seruvenIsaretli(t); }),true);
}
else if(o.tur==="yayilan"){
if(!seruvenTahtadaki(function(t){ return t.gri || t.buz; })){
o.tamam++;
if(o.tamam>=a.dalga){ seruvenGorevCiz(); seruvenBitti(true); return; }
seruvenDalgaKoy();
mesaj+=" 🧹 Tahta temizlendi! Yeni dalga geldi.";
}
else if(a.aralik){
o.kelimeSayaci++;
if(o.kelimeSayaci>=a.aralik){
o.kelimeSayaci=0;
if(seruvenYay())mesaj+=a.buz ? " ⚠️ Buz yayıldı!" : " ⚠️ Gri yayıldı!";
}
}
if(seruvenHepsiGri()){ seruvenGorevCiz(); seruvenBitti(false,"Bütün taşlar kapandı"); return; }
}

document.getElementById("wordMessage").innerHTML=mesaj;
seruvenGorevCiz();

}

/* Saniyede bir: saatli bombalar, yeni bombalar, zamanla yayılan gri ve buz */
function seruvenSaniye(){

let o=seruvenOyunu;
if(!o || resultRecorded || (o.tur!=="bomba" && o.tur!=="yayilan" && o.tur!=="av"))return;
let a=o.ayar;
let gecen=turSuresi-time;
let degisti=false;

while(o.gecen<gecen && !resultRecorded){

o.gecen++;

if(o.tur==="av"){
if(seruvenIsaretCikis())degisti=true;
}

else if(o.tur==="bomba"){
let bombalar=seruvenBombalar();
if(a.saniyeli){
let isleyen=a.sirali ? bombalar.slice(0,1) : bombalar;
let patladi=false;
isleyen.forEach(function(t){
t.bomba--;
if(t.bomba<=0)patladi=true;
});
if(isleyen.length)degisti=true;
if(patladi){ seruvenTaslariGuncelle(); seruvenGorevCiz(); seruvenBitti(false,"Bomba patladı 💥"); return; }
}
else if(a.kelsn){
// Saatli kelime bombası: sayaç ayrıca her kelsn saniyede 1 düşer
let patladi=false;
bombalar.forEach(function(t){
if((o.gecen-t.bombaSn)%a.kelsn===0){ t.bomba--; if(t.bomba<=0)patladi=true; }
});
if(bombalar.length)degisti=true;
if(patladi){ seruvenTaslariGuncelle(); seruvenGorevCiz(); seruvenBitti(false,"Bomba patladı 💥"); return; }
}
let ara=o.gecen-o.sonBomba;
let bos=!bombalar.length && ara>=(a.saniyeli ? SERUVEN_BOMBA_EN_ERKEN : 0);
if(o.tamam+bombalar.length<o.toplam && bombalar.length<a.tavan && (bos || ara>=a.yeni) && seruvenBombaKoy()){
degisti=true;
document.getElementById("wordMessage").innerHTML="💣 Yeni bomba geldi!";
}
if(seruvenIsaretCikis())degisti=true;
}

else{
if(a.saniye){
if(o.gecen%a.saniye===0 && seruvenYay()){
document.getElementById("wordMessage").innerHTML=a.buz ? "⚠️ Buz yayıldı!" : "⚠️ Gri yayıldı!";
if(seruvenHepsiGri()){ seruvenTaslariGuncelle(); seruvenGorevCiz(); seruvenBitti(false,"Bütün taşlar kapandı"); return; }
}
degisti=true;   // geri sayım yazısı her saniye değişir
}
if(seruvenCikisYardimi())degisti=true;
}

}

if(degisti){
seruvenTaslariGuncelle();
seruvenGorevCiz();
}

}

/* ---------- Harf Avı ve Bomba Taşları: gizli yardımlar ---------- */

/* Tahtadaki harflerle (joker dahil) kurulabilen yaygın 5+ harfli kelimeler; haric: kullanılamayacak taşlar */
function seruvenYayginKurulan(haric){
let harfler=wordTiles.filter(function(t){ return t.letter && t.letter!=='★' && !(haric||[]).includes(t); }).map(function(t){ return t.letter; });
let joker=seruvenJokerSayisi();
let kur=window.KonfetiOyun.kurulabilir;
let l=[];
[5,6,7,8].forEach(function(n){
(SERUVEN_KELIMELER[n]||[]).forEach(function(w){ if(kur(w,harfler,joker))l.push(w); });
});
return l;
}

/* İşaretli taş (av ya da bomba) yaygın bir 5+ harfli kelimede kullanılabiliyor mu; kelime işaretin harfini içeriyorsa
   o taş kullanılabilir. Sıralıda yalnız sıradaki bomba sayılır ve öteki bombalar kullanılamaz.
   İşaretli taş yoksa tahtada yaygın bir 5+ harfli kelime olması yeter. ek: henüz konmamış, sayılacak bomba taşı. */
function seruvenIsaretKullanilabilir(ek){
let o=seruvenOyunu;
let isaretler, haric=[];
if(o.tur==="av")isaretler=wordTiles.filter(function(t){ return t.av; });
else{
let bombalar=seruvenBombalar();
if(ek && !bombalar.includes(ek))bombalar.push(ek);
if(o.ayar.sirali){ isaretler=bombalar.slice(0,1); haric=bombalar.slice(1); }
else isaretler=bombalar;
}
let kelimeler=seruvenYayginKurulan(haric);
if(!isaretler.length)return kelimeler.length>0;
return kelimeler.some(function(w){ return isaretler.some(function(t){ return w.includes(t.letter); }); });
}

/* Adaylardan birinin (gerekirse ikisinin) harfini, avı kullanılabilir yapan bir harfle değiştirir.
   Önce aynı türden (sesli/sessiz) harf denenir; Ğ, J, F, V kullanılmaz. Deneme sayısı sınırlı. */
function seruvenAvHarfiAyarla(adaylar,ayniTur){
if(!adaylar.length)return false;
let harfler=Object.keys(LETTER_TABLE).filter(function(h){ return !SERUVEN_AV_SEYREK.includes(h); });
let uygun=function(t){
let sesli=VOWELS.includes(t.letter);
return harfler.filter(function(h){ return !ayniTur || VOWELS.includes(h)===sesli; });
};
let dene=function(t,h){
let eski=t.letter;
t.letter=h;
if(seruvenIsaretKullanilabilir())return true;
t.letter=eski;
return false;
};
let karistir=function(l){ return l.slice().sort(function(){ return Math.random()-0.5; }); };
// Tek taş
let tekler=[];
adaylar.forEach(function(t){ uygun(t).forEach(function(h){ if(h!==t.letter)tekler.push([t,h]); }); });
let deneme=0;
for(let s of karistir(tekler)){
if(++deneme>300)break;
if(dene(s[0],s[1])){ s[0].life=randomLifeForLetter(s[1]); return true; }
}
// İki taş
for(let k=0;k<300 && adaylar.length>1;k++){
let ikili=karistir(adaylar).slice(0,2);
let e0=ikili[0].letter, e1=ikili[1].letter;
let h0=karistir(uygun(ikili[0]))[0], h1=karistir(uygun(ikili[1]))[0];
ikili[0].letter=h0;
if(dene(ikili[1],h1)){ ikili[0].life=randomLifeForLetter(h0); ikili[1].life=randomLifeForLetter(h1); return true; }
ikili[0].letter=e0;
ikili[1].letter=e1;
}
if(ayniTur)return seruvenAvHarfiAyarla(adaylar,false);
return false;
}

/* Saniyede bir: işaretli taş (av, bomba) 6 sn boyunca yaygın bir kelimede kullanılamazsa, seçili olmayan işaretsiz
   bir taşın harfi sessizce değişir. Hesap yalnız tahta değişince yapılır. Tahta değişti mi döner. */
function seruvenIsaretCikis(){
let o=seruvenOyunu;
let imza=wordTiles.map(function(t){ return t.letter+(t.av ? "*" : "")+(typeof t.bomba==="number" ? "#"+t.bombaNo : ""); }).join("");
if(imza!==o.avImza){ o.avImza=imza; o.avVar=seruvenIsaretKullanilabilir(); }
if(o.avVar){ o.avSn=0; return false; }
o.avSn++;
if(o.avSn<SERUVEN_CIKIS_SANIYE)return false;
let secili=wordSequence.map(function(s){ return s.index; });
let adaylar=wordTiles.filter(function(t,i){ return !seruvenIsaretli(t) && t.letter!=='★' && !secili.includes(i); });
if(!seruvenAvHarfiAyarla(adaylar,true))return false;
renderWordCards();
return true;
}

/* ---------- Klasik ve Çetrefilli: kelime sayımı ---------- */

/* Kelime sayıya eklenir; ekranda gösterilecek mesaj döner */
function seruvenSay(kelime){
let o=seruvenOyunu;
let a=o.ayar;
let n=1;
if(a.sayim==="uzun")n=kelime.length>=5 ? 2 : 1;
else if(a.sayim==="bes")n=kelime.length>=5 ? 1 : 0;
else if(a.sayim==="zincir")n=(!o.sonHarf || kelime.charAt(0)===o.sonHarf) ? 1 : 0;
o.sonHarf=kelime.charAt(kelime.length-1);
o.puan+=n;
if(n)return "✅ "+kelime+" +"+n;
if(a.sayim==="zincir")return kelime+" geçerli ama sayılmadı: "+o.sonHarf+" ile başlayan kelime yaz.";
return kelime+" geçerli ama sayılmadı: yalnız 5+ harfli kelimeler sayılır.";
}

/* ---------- Harf Defteri ---------- */

/* Kelimenin harfleri deftere işlenir; ekranda gösterilecek mesaj döner */
function seruvenDefterYaz(kelime){
let o=seruvenOyunu;
let a=o.ayar;
let harfler=Array.from(new Set(kelime.split("")));
let yeni=[];
if(a.kural==="cift"){
let yarim=[];
harfler.forEach(function(h){
if(o.defter.includes(h))return;
if(o.yarim.includes(h)){ o.defter.push(h); yeni.push(h); }
else yarim.push(h);
});
o.yarim=yarim;
}
else if(a.kural==="unut"){
harfler.forEach(function(h){
let i=o.defter.indexOf(h);
if(i>=0)o.defter.splice(i,1);
else yeni.push(h);
o.defter.push(h);
});
}
else{
harfler.forEach(function(h){
if(!o.defter.includes(h)){ o.defter.push(h); yeni.push(h); }
});
if(a.kural==="yigin"){
let k=yeni.length;
o.puan+=k*(k+1)/2;
if(k)return "📒 "+k+" yeni harf: +"+(k*(k+1)/2)+" puan";
}
}
return yeni.length ? "📒 Deftere yazıldı: "+yeni.join(" ") : kelime+" geçerli, deftere yeni harf gelmedi.";
}

/* ---------- Yayılan Taş ---------- */

function seruvenGriYap(t){
t.gri=true;
t.griSira=++seruvenOyunu.griSira;
}

/* Dalga: gri sayısı kadar boş taşa gri (buz bölümünde buz) gelir */
function seruvenDalgaKoy(){
let a=seruvenOyunu.ayar;
for(let n=0;n<a.gri;n++){
let yerler=seruvenBosYerler();
if(!yerler.length)return;
if(a.buz)seruvenBuzYap(wordTiles[seruvenBuzYeri(yerler)]);
else seruvenGriYap(wordTiles[yerler[Math.floor(Math.random()*yerler.length)]]);
}
}

function seruvenHepsiGri(){
return seruvenTahtadaki(function(t){ return t.gri || t.buz; })>=wordTiles.filter(function(t){ return t.letter!=='★'; }).length;
}

/* Sıradaki donacak gri: en eski gri (haric: yeni yayılan gri) */
function seruvenDonacak(haric){
let griler=wordTiles.filter(function(t){ return t.gri && t!==haric; });
if(!griler.length)return null;
return griler.reduce(function(x,y){ return y.griSira<x.griSira ? y : x; });
}

/* Gri (ya da buz) yanındaki temiz taşa geçer; yanında temiz taş yoksa rastgele bir temiz taşa.
   Donan gride ardından en eski gri buza döner. */
function seruvenYay(){
let a=seruvenOyunu.ayar;
let temiz=function(i){ let t=wordTiles[i]; return t.letter!=='★' && !t.gri && !t.buz; };
let adaylar=[];
wordTiles.forEach(function(t,i){
if(!t.gri && !t.buz)return;
seruvenKomsular(i).forEach(function(n){ if(temiz(n) && !adaylar.includes(n))adaylar.push(n); });
});
if(!adaylar.length)adaylar=wordTiles.map(function(t,i){ return i; }).filter(temiz);
if(!adaylar.length)return false;
if(a.buz){
// Buz tavana ulaştıysa yayılmaz
if(a.tavan && seruvenTahtadaki(function(t){ return t.buz; })>=a.tavan)return false;
seruvenBuzYap(wordTiles[seruvenBuzYeri(adaylar)]);
return true;
}
let yeni=wordTiles[adaylar[Math.floor(Math.random()*adaylar.length)]];
seruvenGriYap(yeni);
if(a.dondur){
let donan=seruvenDonacak(yeni);
if(donan){ donan.gri=false; seruvenBuzYap(donan); }
// Tavanı aşan buzlar, en eskiden başlayarak yeniden griye döner
let buzlar=wordTiles.filter(function(t){ return t.buz; }).sort(function(x,y){ return x.buzSira-y.buzSira; });
buzlar.slice(0,Math.max(0,buzlar.length-a.tavan)).forEach(function(t){ t.buz=false; seruvenGriYap(t); });
}
return true;
}

function seruvenBuzYap(t){
t.buz=true;
t.buzSira=++seruvenOyunu.buzSira;
}

/* ---------- Gizli çıkış yardımı (Yayılan Taş) ---------- */

/* Buzsuz taşlarla (joker dahil) 5+ harfli kelime kurulabiliyor mu */
function seruvenKelimeVar(haricBuz){
let harfler=wordTiles.filter(function(t){ return t.letter && t.letter!=='★' && (!t.buz || t===haricBuz); }).map(function(t){ return t.letter; });
return computeAchievableWords(harfler,seruvenJokerSayisi()).some(function(w){ return w.length>=5; });
}

/* Saniyede bir: 6 sn boyunca 5+ harfli kelime kurulamazsa bir buz erir; buz yoksa işaretsiz bir taşın harfi,
   5+ harfli kelime kurduran bir harfle değişir. Hâlâ kurulamıyorsa her saniye yeniden. Tahta değişti mi döner. */
function seruvenCikisYardimi(){
let o=seruvenOyunu;
// Hesap yalnız tahta değişince yapılır
let imza=wordTiles.map(function(t){ return t.letter+(t.buz ? "*" : ""); }).join("");
if(imza!==o.cikisImza){ o.cikisImza=imza; o.cikisVar=seruvenKelimeVar(null); }
if(o.cikisVar){ o.cikisSn=0; return false; }
o.cikisSn++;
if(o.cikisSn<SERUVEN_CIKIS_SANIYE)return false;
let buzlar=wordTiles.filter(function(t){ return t.buz; });
if(buzlar.length){
let iyi=buzlar.filter(function(t){ return seruvenKelimeVar(t); });
let l=iyi.length ? iyi : buzlar;
l[Math.floor(Math.random()*l.length)].buz=false;
document.getElementById("wordMessage").innerHTML="💧 Bir buz eridi.";
return true;
}
if(seruvenHarfDegistir()){ renderWordCards(); return true; }
return false;
}

/* İşaretsiz bir taşın harfini, 5+ harfli kelime kurduran bir harfle değiştirir (Ğ, J, F, V hariç) */
function seruvenHarfDegistir(){
let joker=seruvenJokerSayisi();
let kur=window.KonfetiOyun.kurulabilir;
let secenekler=[];
wordTiles.forEach(function(t){
if(!t.letter || t.letter==='★' || t.gri || t.buz)return;
let kalan=wordTiles.filter(function(x){ return x!==t && x.letter && x.letter!=='★' && !x.buz; }).map(function(x){ return x.letter; });
// Bir harf eksik kelimeler: değişecek taş ek bir joker gibi sayılır
computeAchievableWords(kalan,joker+1).forEach(function(w){
if(w.length<5)return;
Array.from(new Set(w.split(""))).forEach(function(h){
if(SERUVEN_AV_SEYREK.includes(h) || !LETTER_TABLE[h])return;
if(kur(w,kalan.concat([h]),joker))secenekler.push({t:t,h:h});
});
});
});
if(!secenekler.length)return false;
let s=secenekler[Math.floor(Math.random()*secenekler.length)];
s.t.letter=s.h;
s.t.life=randomLifeForLetter(s.h);
return true;
}

/* Gizli buz yardımı: buz, yanındaki taşlarla en az 30 (yoksa 1) kelime kurulabilen taşa konur;
   o da yoksa en az 1 sesli ve 2 sessiz harfi serbest bırakan taşa. Yardım kapalıysa rastgele. */
function seruvenBuzYeri(adaylar){
let sec=function(l){ return l[Math.floor(Math.random()*l.length)]; };
if(!seruvenOyunu.ayar.yardim)return sec(adaylar);
let serbest=function(haric){
return wordTiles.filter(function(t){ return t.letter && t.letter!=='★' && !t.buz && !haric.includes(t); }).map(function(t){ return t.letter; });
};
let joker=seruvenJokerSayisi();
let taban=computeAchievableWords(serbest([]),joker).filter(function(w){ return w.length>=5; });
let kur=window.KonfetiOyun.kurulabilir;
let sayilar=adaylar.map(function(i){
let tas=wordTiles[i];
let harfler=serbest([tas]);
let kelimeler=taban.filter(function(w){ return kur(w,harfler,joker); });
let komsu=seruvenKomsular(i).map(function(n){ return wordTiles[n]; });
let komsusuz=serbest([tas].concat(komsu));
let komsuJoker=komsu.some(function(t){ return t.letter==='★'; }) ? 0 : joker;
return kelimeler.filter(function(w){ return !kur(w,komsusuz,komsuJoker); }).length;
});
let enCok=Math.max.apply(null,sayilar);
let esik=enCok>=SERUVEN_BUZ_KELIME ? SERUVEN_BUZ_KELIME : 1;
let uygun=adaylar.filter(function(i,j){ return sayilar[j]>=esik; });
if(!uygun.length){
uygun=adaylar.filter(function(i){
let kalan=serbest([wordTiles[i]]);
let sesli=kalan.filter(function(h){ return VOWELS.includes(h); }).length;
return sesli>=1 && kalan.length-sesli>=2;
});
}
return sec(uygun.length ? uygun : adaylar);
}


/* ---------- Seviye sonu ---------- */

function seruvenBitti(kazandi,sebep){

let o=seruvenOyunu;
if(!o)return;

clearInterval(timer);
gameActive=false;
resultRecorded=true;

let k=o.kisim;
let s=o.seviye;
let rastgele=s===SERUVEN_RASTGELE_SEVIYE;
let h;

if(kazandi){

// Yıldız: kalan süre yarıdan fazlaysa 3, dörtte birden fazlaysa 2, değilse 1
let oran=time/turSuresi;
let yildiz=oran>0.5 ? 3 : (oran>0.25 ? 2 : 1);

if(!rastgele){
seruvenKaydet(k,s,yildiz);
seruvenKisimlariCiz();
seruvenSeviyeleriCiz();
}

playWinSound();
launchMemConfetti("extra",false);

let sonraki=rastgele ? SERUVEN_RASTGELE_SEVIYE : seruvenSiradakiSeviye(k);

h="<p class=\"screen-title\">"+(rastgele ? "Tebrikler! 🎉" : (s+1)+". seviye geçildi! 🎉")+"</p>";
if(!rastgele)h+="<p class=\"seruven-sonuc-yildiz\">"+"★".repeat(yildiz)+"☆".repeat(3-yildiz)+"</p>";
h+="<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"closeDetailModal();seruvenOyna("+k+","+sonraki+")\"><div class=\"icon-circle\">▶️</div><div class=\"menu-copy\"><b>"+(sonraki===SERUVEN_RASTGELE_SEVIYE ? "Rastgele Oyun" : (sonraki+1)+". Seviye")+"</b></div><div class=\"arrow\">›</div></button>";

}
else{

playErrorSound();

h="<p class=\"screen-title\">"+(sebep || "Süre bitti ⏱️")+"</p>";
if(o.tur==="hedef")h+="<p>"+o.bulunan.size+" / "+o.ayar.kelimeler.length+" kelime bulundu.</p>";
else if(o.tur==="klasik" || o.tur==="cetrefilli")h+="<p>"+o.puan+" / "+o.ayar.hedef+(o.ayar.sayim==="uzun" ? " puan" : " kelime")+"</p>";
h+="<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"closeDetailModal();seruvenOyna("+k+","+s+")\"><div class=\"icon-circle\">🔁</div><div class=\"menu-copy\"><b>Tekrar</b></div><div class=\"arrow\">›</div></button>";

}

h+="<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"seruvenSeviyelereDon("+k+")\"><div class=\"icon-circle\">🗺️</div><div class=\"menu-copy\"><b>Seviyeler</b></div><div class=\"arrow\">›</div></button>";

openDetailModal(h);

}

/* Sonuç penceresinden seviyeler sayfasına (oyun ekranı geçmişten çıkarılır, geri tuşu kısımlar sayfasına gider) */
function seruvenSeviyelereDon(k){
closeDetailModal();
seruvenAcikKisim=k;
if(screenNavStack.length && screenNavStack[screenNavStack.length-1].id==="seruvenSeviyeScreen")screenNavStack.pop();
suppressScreenPush=true;
hideAllScreens();
suppressScreenPush=false;
seruvenSeviyeleriCiz();
document.getElementById("seruvenSeviyeScreen").style.display="block";
}
