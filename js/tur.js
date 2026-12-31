/* Düello ve kişisel turnuva turu: harfler sunucunun verdiği tohumdan, oyunun ortak kurallarıyla (shared/oyun.js)
   telefonda üretilir. Puanı telefon hesaplar; tur sonunda puan ve kelimeler sunucuya gider.
   Kelime kaydı yalnızca çıkış hakkından dönüşte tahtayı yeniden kurmak için tutulur. */

let aktifMotor=null;   // {oyunId, idx, tahta, sira, hamleler, duraklatildi, duello}

/* Kişisel turnuva: sunucudan turu başlatır (ya da çıkış hakkından döner) ve tahtayı hazırlar */
async function duelloTuruHazirla(oyunId,idx){
let v=await sunucu("tur/basla",{id:oyunId,idx:idx,dil:oyunDili()});
return motorKur(oyunId,idx,v,false);
}

/* Düello: sıradaki oyunu (ya da yarım kalanı) sunucu seçer; tohum yalnız bu cevapta gelir */
async function duelloOyunuHazirla(oyunId){
let v=await sunucu("duello/basla",{id:oyunId,dil:oyunDili()});
return motorKur(oyunId,v.idx,v,true);
}

/* v.dil: bu oyunun dili (sunucu kaydeder; oyuncu sonradan oyun dilini değiştirse de oyun kendi dilinde sürer) */
async function motorKur(oyunId,idx,v,duello){

let O=window.KonfetiOyun;
let dil=v.dil || "tr";
// kişisel turnuvada oyunun dilinin listesi; düelloda ve diğerlerinde oyuncunun (Türkçe 2); Test 4 listeyi kendisi verir
let liste=v.liste || (v.turnuva ? dil : sozlukDili(dil));
let sozluk=await sozlukYukle(liste);

let sira=new O.HarfSirasi(v.tohum,v.zorluk,dil);
let acilis=await O.acilisTahtasi(v.acilisTohumu,v.zorluk,v.turnuva,dil);
// Ayrıntıda gösterilen açılış harfleri (joker hariç)
let acilisHarfleri=acilis.map(function(t){ return t.harf; }).filter(function(h){ return h!==O.JOKER; });
let tahta=new O.Tahta(acilis,sira,dil);

// Çıkıştan dönüşte o ana kadarki kelimeler aynı sırayla yeniden oynanır
for(let h of v.hamleler){
await sira.hazirla(8);
tahta.kelimeYaz(h.yerler,h.joker,sozluk);
}
await sira.hazirla(8);

aktifMotor={oyunId:oyunId,idx:idx,tahta:tahta,sira:sira,hamleler:v.hamleler.slice(),duraklatildi:false,cikisHakki:v.cikisHakki,harfler:acilisHarfleri,
duello:duello,n:v.n,acik:v.acik,bitis:v.bitis,dil:dil,liste:liste,sozluk:sozluk};

return v.kalanSaniye;

}

/* Tahtadaki taşlar ekrandaki karolara yazılır. Her karonun id'si tahtadaki yerini gösterir;
   karıştırınca yalnızca ekrandaki sıra değişir. Joker her zaman sağ altta durur. */
function motorTahtayiUygula(){

let taslar=aktifMotor.tahta.taslar;
wordTiles.forEach(function(t){
t.letter=taslar[t.id].harf;
t.life=taslar[t.id].can;
});

let j=wordTiles.findIndex(function(t){ return t.letter==="★"; });
if(j!==-1 && j!==7){
let a=wordTiles[7];
wordTiles[7]=wordTiles[j];
wordTiles[j]=a;
}

}

function motorKarolari(){
return aktifMotor.tahta.taslar.map(function(t,i){
return {letter:t.harf,used:false,id:i,life:t.can};
});
}

/* Geçerli kelime: kurallar dosyası taşların canını düşürür, biten taşların yerine yenisini koyar.
   Değişen karoların id'leri döner. */
function motorKelimeYaz(){

let yerler=wordSequence.map(function(s){ return wordTiles[s.index].id; });
let jokerAdim=wordSequence.find(function(s){ return s.isJoker; });
let joker=jokerAdim ? jokerAdim.value : null;

let sonuc=aktifMotor.tahta.kelimeYaz(yerler,joker,aktifMotor.sozluk);
if(!sonuc.tamam)return null;

motorTahtayiUygula();

if(aktifMotor.sunucuda){
// Günlük ve haftalık turnuva: kelime sunucuya gider
aktifMotor.yolda++;
aktifMotor.baglanti.gonder({t:"kelime",idx:aktifMotor.idx,yerler:yerler,joker:joker});
return sonuc.degisen;
}

aktifMotor.hamleler.push({yerler:yerler,joker:joker});

// Sıradaki kelime için taşlar önceden hazırlanır
aktifMotor.sira.hazirla(8);

return sonuc.degisen;

}

/* Tur bitti: puan ve bulunan kelimeler sunucuya gider */
function duelloTuruBitir(puan){

let m=aktifMotor;
aktifMotor=null;
if(m.baglanti)m.baglanti.kapat();

if(m.duello){
duelloOyunuBitti(m,puan);
return Promise.resolve();
}

// Kişisel turnuva: sonuç önce telefonda saklanır, gönderilince silinir; bağlantı yoksa sonra gider (düellodaki gibi)
if(!m.sunucuda){
let a=bekleyenEkle("tur/bitir",{id:m.oyunId,idx:m.idx,puan:puan,kelimeler:Array.from(m.tahta.bulunanlar),kalanSaniye:time,harfler:m.harfler});
return bekleyenGonder(a).then(function(r){
if(!r)return;
if(r.tamam)return oyunAyrintisi(m.oyunId);
showTopNotification(r.kalici ? hataMetni(r.hata) : "Sonuç bağlantı gelince gönderilecek.");
});
}

// Günlük ve haftalık turnuvada puanı sunucu hesaplar (bulunan kelimeler + kalan saniye)
let govde={id:m.oyunId,idx:m.idx,kalanSaniye:time};

return sunucu("tur/bitir",govde).then(function(v){

if(currentUser){
currentUser.wordScoreSum=(currentUser.wordScoreSum||0)+v.puan;
currentUser.wordScoreCount=(currentUser.wordScoreCount||0)+1;
}
return turnuvaSayfasiniYenile(m.oyunId);

}).catch(function(e){

console.error("Tur kaydedilemedi:",e);
showTopNotification(hataMetni(e));

});

}

/* Turdan çıkış: turda bir kez süre durur. İkinci çıkışta süre işlemeye devam eder. */
function duelloTuruCik(){

if(!aktifMotor || aktifMotor.duraklatildi || !aktifMotor.cikisHakki)return Promise.resolve(false);

let m=aktifMotor;
return sunucu(m.duello ? "duello/cik" : "tur/duraklat",{id:m.oyunId,idx:m.idx,hamleler:m.hamleler,puan:score,kelimeler:Array.from(m.tahta.bulunanlar),harfler:m.harfler}).then(function(v){
if(v.duraklatildi){
m.duraklatildi=true;
m.cikisHakki=false;
if(m.baglanti)m.baglanti.kapat();
}
return v.duraklatildi;
}).catch(function(){ return false; });

}

/* Tahtayı ekrana koyar: yeni turda harfler dağıtılır, çıkıştan dönüşte tahta olduğu gibi gelir */
function motorTuruGoster(yeniTur){

wordHistory=[];
wordSequence=[];
wordTiles=motorKarolari();
wordFound=new Set(aktifMotor.tahta.bulunanlar);
score=aktifMotor.tahta.puan;

wordBaseLetters=wordTiles.filter(function(t){ return t.letter!=="★"; }).map(function(t){ return t.letter; });
let jokerSayisi=wordTiles.filter(function(t){ return t.letter==="★"; }).length;
wordAchievable=Array.from(new Set([...computeAchievableWords(wordBaseLetters,jokerSayisi),...wordFound]));

document.getElementById("loading").style.display="none";
document.getElementById("wordGameContent").style.display="block";
document.getElementById("wordNewGameBtn").style.display="none";
document.getElementById("wordScoreValue").innerHTML=score;

playClickSoundNewgame();

if(yeniTur){
animateWordInitialDeal(wordTiles,wordAchievable.length,function(){ startWordTimerTick(); });
}
else{
renderWordCards();
updateWordTarget();
document.getElementById("wordMessage").innerHTML="Harflerden kelime türetiniz!";
startWordTimerTick();
}

}

/* ---------- Günlük ve haftalık turnuva turu ----------
   Harfleri sunucu üretir. Telefonun elinde her sıradan sıradaki 3 taş vardır; kelime yazılınca tahta hemen
   güncellenir, kelime anlık bağlantıyla sunucuya gider, sunucu doğrulayıp yeni taşları gönderir. */

async function sunucuTuruHazirla(oyunId,idx){

// dil: ilk oyunda oyuncunun turnuva dili olarak kaydedilir; sonra sunucu kayıtlı dili döner (oyun dili değişse de)
let v=await sunucu("tur/basla",{id:oyunId,idx:idx,dil:oyunDili()});
let O=window.KonfetiOyun;
let dil=v.dil || "tr";
let sozluk=await sozlukYukle(dil);

let onden=new O.OndenSira();
onden.yenile(v.onden);
let tahta=new O.Tahta(v.taslar,onden,dil);
tahta.bulunanlar=new Set(v.kelimeler);
tahta.puan=v.puan;

let m={oyunId:oyunId,idx:idx,tahta:tahta,onden:onden,sunucuda:true,dil:dil,sozluk:sozluk,hamleler:[],yolda:0,duraklatildi:false,cikisHakki:v.cikisHakki,
sira:{yeterli:function(){ return true; },hazirla:function(){ return Promise.resolve(); }}};

m.baglanti=await oyunaBaglan(oyunId,function(c){
if(c.t==="kelime" && aktifMotor===m)sunucuCevabi(m,c);
});

aktifMotor=m;
return {kalan:v.kalanSaniye,yeni:v.kelimeler.length===0 && v.kalanSaniye>=120};

}

/* Sunucunun cevabı: yolda başka kelime yoksa tahta sunucununkiyle eşitlenir */
function sunucuCevabi(m,c){

m.yolda=Math.max(0,m.yolda-1);

if(c.hata==="sure-doldu"){
time=0;
return;
}

if(m.yolda>0 || !c.taslar)return;

m.tahta.taslar=c.taslar.map(function(t){ return {harf:t.harf,can:t.can}; });
if(c.onden)m.onden.yenile(c.onden);
motorTahtayiUygula();
renderWordCards();

}

/* ---------- Düello oyunu bitince ----------
   Sonuç telefonda saklanır (bekleyenler, sunucu.js). Sıradaki oyun açıksa "Sonraki Oyun" düğmesi çıkar: basılırsa bitiş ve yeni oyun tek istekle gider.
   Basılmazsa sonuç oyun ekranından çıkınca ya da uygulama arka plana geçince gider; uygulama kapanırsa açılışta gider.
   Rakibin listesine sonuç sunucuya ulaştığı anda yazılır. */

let sonrakiAnahtar=null;   // "Sonraki Oyun"un göndereceği (son biten oyunun) bekleyen sonucu

function duelloOyunuBitti(m,puan){

let sonuc={id:m.oyunId,idx:m.idx,puan:puan,kelimeler:Array.from(m.tahta.bulunanlar),harfler:m.harfler,kalanSaniye:time};
sonrakiAnahtar=bekleyenEkle("duello/bitir",sonuc);

if(currentUser){
currentUser.wordScoreSum=(currentUser.wordScoreSum||0)+puan;
currentUser.wordScoreCount=(currentUser.wordScoreCount||0)+1;
}

// Telefondaki ayrıntıya kendi sonucum işlenir (sunucunun yeni ayrıntısı gelince onun yerini alır)
let g=duelloAyrintisi(m.oyunId) || {id:m.oyunId,surum:0,durum:"suruyor",bitis:m.bitis,n:m.n,acik:m.acik,oyunlar:[]};
let o=g.oyunlar[m.idx]||{ben:null,rakip:null};
o.ben={bitti:true,puan:puan,kelimeler:sonuc.kelimeler,harfler:m.harfler};
g.oyunlar[m.idx]=o;
duelloAyrintisiKoy(g);

let biten=g.oyunlar.filter(function(x){ return x && x.ben && x.ben.bitti; }).length;
if(Date.now()<g.bitis && biten<(g.acik||g.n))duelloSonrakiGoster();
else bekleyenleriGonder();

}

function duelloSonrakiGoster(){
let kutu=document.getElementById("wordNewGameBtn");
if(!kutu || document.getElementById("duelloSonrakiBtn"))return;
kutu.insertAdjacentHTML("beforeend","<button class=\"yeni-oyun-btn\" id=\"duelloSonrakiBtn\" onclick=\"duelloSonrakiOyun()\"><span class=\"yeni-oyun-ikon\"></span>Sonraki Oyun</button>");
kutu.style.display="flex";
}

function duelloSonrakiGizle(){
let b=document.getElementById("duelloSonrakiBtn");
if(b)b.remove();
}

/* "Sonraki Oyun": biten oyunun sonucu ve yeni oyunun başlangıcı tek istek */
function duelloSonrakiOyun(){

let a=sonrakiAnahtar;
let k=a && bekleyenler()[a];
if(!k)return;
let b=k.govde;
duelloSonrakiGizle();
document.getElementById("wordNewGameBtn").style.display="none";
document.getElementById("wordGameContent").style.display="none";
document.getElementById("loading").style.display="flex";

// Başka oyunların bekleyen sonuçları (varsa) önce gider; bu oyunun bitişi ve yeni oyun yine tek istekle
bekleyenleriGonder(false,a).then(function(){
return sunucu("duello/bitir",Object.assign({sonraki:true},b));
}).then(function(v){

bekleyenSil(a);
duelloSonucuIsle(b.id,v);
if(!v.sonraki)throw new SunucuHatasi("oyun-bitti");

return motorKur(b.id,v.sonraki.idx,v.sonraki,true).then(function(kalan){
activeChallengeId=b.id;
activeChallengeSide=null;
activeChallengeGameIndex=v.sonraki.idx;
newGame({motor:true,yeniTur:(kalan>=120 && aktifMotor.hamleler.length===0),resumeTime:kalan});
});

}).catch(function(e){

showTopNotification(hataMetni(e));
goHome();

});

}

/* Bekleyen sonuçlar sunucuya gider (açılışta, oyun ekranından çıkınca, arka plana geçerken, yeni oyundan önce).
   Hepsi aynı anda gider: biri gidemezse ötekileri beklemez. arkada: uygulama arka plana geçerken; haric: gönderilmeyecek olan. */
let bekleyenGonderimi=null;
let yoldakiler=new Set();

function bekleyenleriGonder(arkada,haric){

// Süren gönderim varsa bitince, o arada eklenenler için bir kez daha
if(bekleyenGonderimi)return bekleyenGonderimi.then(function(){ return bekleyenleriGonder(arkada,haric); });
let l=Object.keys(bekleyenler()).filter(function(a){ return a!==haric; });
if(!l.length)return Promise.resolve();
if(!haric)duelloSonrakiGizle();

bekleyenGonderimi=Promise.all(l.map(function(a){ return bekleyenGonder(a,arkada); })).then(function(){
bekleyenGonderimi=null;
});
return bekleyenGonderimi;

}

/* Sunucu sonucu kalıcı olarak kabul etmiyor (oyun yok, tur kapalı ya da bitmiş...): sonuç silinir, yeniden denenmez.
   Bağlantı yoksa, sunucu hatasında, giriş gerekince ya da çok hızlı denince saklı kalır. */
function kaliciRet(e){
return !!(e && e.durum>=400 && e.durum<500 && e.durum!==401 && e.durum!==429);
}

/* Tek bekleyen sonuç. Dönen: {tamam:true} | {hata, kalici} | null (yok ya da zaten yolda) */
function bekleyenGonder(a,arkada){

let k=bekleyenler()[a];
if(!k || yoldakiler.has(a))return Promise.resolve(null);
yoldakiler.add(a);

return sunucu(k.islem,k.govde,arkada).then(function(v){
bekleyenSil(a);
if(k.islem==="duello/bitir")duelloSonucuIsle(k.govde.id,v);
else if(currentUser){
currentUser.wordScoreSum=(currentUser.wordScoreSum||0)+v.puan;
currentUser.wordScoreCount=(currentUser.wordScoreCount||0)+1;
}
return {tamam:true};
}).catch(function(e){
let kalici=kaliciRet(e);
if(kalici)bekleyenSil(a);
return {hata:e,kalici:kalici};
}).then(function(r){
yoldakiler.delete(a);
return r;
});

}

/* Sunucunun cevabı: ayrıntı yenilenir; düello bittiyse liste kaydı da güncellenir */
function duelloSonucuIsle(id,v){
if(v.gorunum)duelloAyrintisiKoy(v.gorunum);
let e=sunucuDurumu && sunucuDurumu.duellolar && sunucuDurumu.duellolar.find(function(x){ return x.id===id; });
if(e && v.gorunum && v.gorunum.durum==="bitti"){
Object.assign(e,{d:"bitti",s:v.gorunum.sonuc,bz:Date.now(),gs:v.gorunum.surum});
durumKaydet(sunucuDurumu);
}
if(typeof oyunListeleriniCiz==="function")oyunListeleriniCiz();
}

/* Uygulama arka plana geçince bekleyen sonuç hemen gider */
document.addEventListener("visibilitychange",function(){
if(document.visibilityState==="hidden" && bekleyenVar())bekleyenleriGonder(true);
});
