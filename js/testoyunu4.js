/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Test 4" (ekli Türkçe denemesi, Çetrefilli; dil dengesi denemesi için).
   Silmek için bu dosyayı ve index.html'deki <script src="js/testoyunu4.js"> satırını kaldırmak yeter.
   "Test 2"nin (testoyunu2.js) aynısı; harf paketi ve sözlükler Test 3'ün EkliTurkce'sinden (js/testoyunu3.js):
   oyuncunun oyun dili ne olursa olsun Türkçe harflerle, ekli listeyle ve ekli Türkçenin harf sıklığıyla ("trek") oynanır.
   Sonuçta iki puan (Normal Türkçe / Ekli Türkçe); kopyalanan metinde ekli kelimelerin sonunda +, olası iki listeye göre.

   Düellodaki Çetrefilli'nin aynısı: tahta, harf sırası, canlar, joker ve sesli/sessiz kuralları düellonun kodundan
   (tur.js motorKur, shared/oyun.js); tohum telefonda üretilir, zorluk düellodaki dağılımla çekilir. Süre 120 sn.
   Sunucuya hiçbir şey gitmez (oyun sonunda düello motoru kapatılır), düello/turnuva/istatistik etkilenmez.
   Oyun süre dolunca ya da "Oyunu bitir" ile biter; düğmeye basmadan çıkılan oyun kaydedilmez.
   Biten oyunlar yalnız bu telefonda (localStorage: konfetiTest4Oyunlari) kalıcı saklanır.
   Aynı tohum ve zorlukla ("trek" paketiyle), kelimelerin taş yerleri sırayla oynanınca oyun birebir yeniden üretilir.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiTest4Oyunlari";
const SURE=120;

let aktif=false;     // şu anki oyun Test 4 mü
let kayit=null;      // süren oyunun kaydı; yarım bırakılınca null
let ilkHarf=null;    // yazılan kelimenin ilk harfine dokunulan an (sn); kelime boşalınca sıfırlanır
let bitis=null;      // {tur:"kendi"|"hepsi", sn}; null = süre doldu
let cekilen=null;    // kelime yazılırken sıradan gelen yeni taşlar
let kontrolde=false; // kelime kontrol ediliyor (bütün kelimeler bulununca oyun kontrolün içinde biter)
let bekleyenPuan=null; // kontrolün içinde biten oyunun puanı: kelime kaydedildikten sonra oyun kaydedilir

function kayitlar(){
try{ return JSON.parse(localStorage.getItem(ANAHTAR)) || []; }catch(e){ return []; }
}

/* Oyun başından geçen süre, saniyenin onda biriyle */
function gecenSaniye(){
return Math.round(Math.max(0,Math.min(SURE,SURE-(gameEndTime-Date.now())/1000))*10)/10;
}

function taslar(){
return aktifMotor.tahta.taslar.map(function(t){ return [t.harf,t.can]; });
}

/* Taşların ekrandaki sırası: soldan sağa, yukarıdan aşağıya (4 sütun), satırlar " / " ile; joker ★ */
function dizilis(){
let harfler=wordTiles.map(function(t){ return t.letter; }), satirlar=[];
for(let i=0;i<harfler.length;i+=4)satirlar.push(harfler.slice(i,i+4).join(" "));
return satirlar.join(" / ");
}

/* ---------- Serüven sayfasındaki kart: Test 3 kartının altında ---------- */

function kartEkle(){
let kutu=document.getElementById("seruvenKisimlar");
if(!kutu || document.getElementById("test4Kart"))return;
let kart=document.createElement("div");
kart.id="test4Kart";
kart.className="seruven-kart";
kart.onclick=test4Menu;
kart.innerHTML="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,#64748b,#334155);\">🧪</div>"
+"<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">Test 4</div></div>"
+"<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();test4Menu()\"><i class=\"fa-solid fa-play\"></i></button>";
kutu.appendChild(kart);
}
new MutationObserver(kartEkle).observe(document.getElementById("seruvenKisimlar"),{childList:true});

window.test4Menu=function(){
openDetailModal("<p class=\"screen-title\">Test 4 (Çetrefilli, ekli Türkçe)</p><p>Kayıtlı test: "+kayitlar().length+"</p>"
+"<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"pencereyiKapatGec();test4Baslat()\"><div class=\"menu-copy\"><b>Yeni test</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test4Kopyala(this,5)\"><div class=\"menu-copy\"><b>Son 5'i kopyala</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test4Kopyala(this)\"><div class=\"menu-copy\"><b>Tümünü kopyala</b></div></button>");
};

/* ---------- Oyun ---------- */

/* Düellodaki zorluk dağılımı (sunucu duelloOdasi.js zorlukCek): oyunların %80'i 0–60, %20'si 60–100 */
function zorlukCek(){
return Math.random()<0.8 ? Math.floor(Math.random()*61) : 60+Math.floor(Math.random()*41);
}

// Sözlükler hazırlanırken "Kelimeler yükleniyor" görünür; bu arada oyun ekranından çıkılırsa oyun açılmaz, yazı kalkar
let baslatNo=0, hazirlaniyor=false;
// elleTohum, elleZorluk: "Tohum girerek oyna"dan (js/testtohum.js); verilmezse yeni tohum ve zorluk
window.test4Baslat=function(elleTohum,elleZorluk){
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
let oyunAlani=document.getElementById("playArea");
if(oyunAlani.style.display!=="block"){
hideAllScreens();
oyunAlani.style.display="block";
}
let elle=typeof elleTohum==="string";
let tohum=elle ? elleTohum : window.KonfetiOyun.yeniTohum(), zorluk=elle ? elleZorluk : zorlukCek();
let no=++baslatNo, yukleniyor=document.getElementById("dictionaryLoading");
yukleniyor.style.display="flex";
hazirlaniyor=true;
EkliTurkce.hazirla().then(function(){
// Düellodaki gibi kurulur (tur.js motorKur); çıkış hakkı yok, sunucuya bağlanmaz
return motorKur("test4",0,{dil:EkliTurkce.dil,liste:EkliTurkce.liste,tohum:tohum,acilisTohumu:tohum,zorluk:zorluk,turnuva:false,hamleler:[],cikisHakki:false,kalanSaniye:SURE},false);
}).then(function(){
if(no!==baslatNo){
if(aktifMotor && !aktifMotor.test4 && aktifMotor.oyunId==="test4")aktifMotor=null;   // kurulan ama açılmayan tahta bırakılır
return;
}
hazirlaniyor=false;
yukleniyor.style.display="none";
let m=aktifMotor;
m.tahta.jokerEnAz=TEST_JOKER_EN_AZ;   // Test 4'te jokerli kelime 4 harften itibaren
m.tahta.jokerSabit=true;             // joker hiç bitmez: canı bitince aynı yere 9 canlı joker
m.tahta.puanTablosu=TEST_PUAN_TABLOSU;
m.test4={tohum:tohum,zorluk:zorluk,elle:elle,acilis:taslar()};
// Sıradan gelen yeni taşlar kaydedilir
["al","serbestAl"].forEach(function(ad){
let eski=m.sira[ad].bind(m.sira);
m.sira[ad]=function(){
let t=eski.apply(null,arguments);
if(t && cekilen)cekilen.push([t.harf,t.can]);
return t;
};
});
newGame({motor:true,yeniTur:true,resumeTime:SURE});
});
};

let eskiNewGame=newGame;
window.newGame=function(presetData){
aktif=!!(presetData && presetData.motor && aktifMotor && aktifMotor.test4);
kayit=aktif ? {dil:aktifMotor.liste,tohum:aktifMotor.test4.tohum,zorluk:aktifMotor.test4.zorluk,elle:aktifMotor.test4.elle,acilis:aktifMotor.test4.acilis,
dizilis:"-",karistirma:[],kelimeler:[],gecersiz:[]} : null;
ilkHarf=null;
bitis=null;
document.body.classList.toggle("test4-oyunu",aktif);
let panel=document.getElementById("test4Sonuc");
if(panel)panel.remove();
bitirDugmesi(aktif);
return eskiNewGame.apply(this,arguments);
};

let eskiStartWordRound=startWordRound;
window.startWordRound=function(){
let sonuc=eskiStartWordRound.apply(this,arguments);
if(aktif && kayit)kayit.dizilis=dizilis();   // oyun başındaki diziliş
return sonuc;
};

// Oyundan çıkılırsa (sayfa değişirse) yarım oyun kaydedilmez
let eskiHideAllScreens=hideAllScreens;
window.hideAllScreens=function(){
baslatNo++;   // sözlükler ya da tahta hazırlanırken çıkıldıysa oyun açılmaz
if(hazirlaniyor){
hazirlaniyor=false;
document.getElementById("dictionaryLoading").style.display="none";
}
if(aktif && !resultRecorded)kayit=null;
return eskiHideAllScreens.apply(this,arguments);
};

// Test 4 harf kaydına (🧪 Harf kaydı) yazılmaz
let eskiHarfLogAdd=harfLogAdd;
window.harfLogAdd=function(){
if(aktif)return;
return eskiHarfLogAdd.apply(this,arguments);
};

// İlk harfe dokunma anı: yazılan kelime boşken ilk harf gelince alınır; kelime silinip boşalınca yeniden alınır
let eskiUpdateWordOperationText=updateWordOperationText;
window.updateWordOperationText=function(){
if(aktif && kayit){
if(!wordSequence.length)ilkHarf=null;
else if(ilkHarf===null)ilkHarf=gecenSaniye();
}
return eskiUpdateWordOperationText.apply(this,arguments);
};

// Karıştırma tuşu: her basıştan sonraki diziliş, basıldığı saniyeyle
let eskiShuffleWordTiles=shuffleWordTiles;
window.shuffleWordTiles=function(){
let sonuc=eskiShuffleWordTiles.apply(this,arguments);
if(aktif && kayit && !resultRecorded)kayit.karistirma.push([gecenSaniye(),dizilis()]);
return sonuc;
};

let eskiCheckWord=checkWord;
window.checkWord=function(){
// Sıradaki taşlar hazır değilse düello kodu bekleyip yeniden dener; o deneme kaydedilir
if(!aktif || resultRecorded || !wordSequence.length || !aktifMotor || !aktifMotor.sira.yeterli())return eskiCheckWord.apply(this,arguments);

let kelime=wordSequence.map(function(s){ return s.value; }).join("");
let yerler=wordSequence.map(function(s){ return wordTiles[s.index].id; });
let zatenVardi=wordFound.has(kelime);
let onceki=wordFound.size;
let oncekiPuan=score;
let sn=gecenSaniye();
let ilk=(ilkHarf===null) ? sn : ilkHarf;
ilkHarf=null;   // kontrol edilince yazılan kelime boşalır
cekilen=[];
kontrolde=true;

try{ eskiCheckWord.apply(this,arguments); }
finally{ kontrolde=false; }

let yeni=cekilen;
cekilen=null;
if(kayit){
if(wordFound.size>onceki)kayit.kelimeler.push({k:kelime,ilk:ilk,sn:sn,yerler:yerler,yeni:yeni,tahta:taslar(),ekli:EkliTurkce.ekliMi(kelime) ? 1 : 0,puan:score-oncekiPuan});
else if(!zatenVardi)kayit.gecersiz.push([kelime,ilk,sn]);
}
if(bekleyenPuan!==null){
let p=bekleyenPuan;
bekleyenPuan=null;
aktifMotor=null;
kaydet(p);
}
};

// Oyun sonunda düellonun puan penceresi yerine test sonucu görünür
let eskiAnimate=animateFinalWordScoreCountUp;
window.animateFinalWordScoreCountUp=function(){
if(aktif)return;
return eskiAnimate.apply(this,arguments);
};

let eskiRecordGameEnd=recordGameEnd;
window.recordGameEnd=function(finalScore){
// Test 4'ün düello motoru oyun sonu işlemlerinde yok sayılır: düello sonu (sunucuya gönderme) hiç çalışmaz
let m=(aktifMotor && aktifMotor.test4) ? aktifMotor : null;
if(m)aktifMotor=null;
if(aktif && !bitis && time>0)bitis={tur:"hepsi",sn:Math.floor(gecenSaniye())};   // bütün kelimeler bulundu (düello kuralı)
eskiRecordGameEnd.apply(this,arguments);
if(aktif)bitirDugmesi(false);
// Kelime kontrolünün içinde bittiyse kontrol düello kuralıyla tamamlanır, oyun sonra kaydedilir
if(m && kontrolde){
aktifMotor=m;
bekleyenPuan=finalScore;
return;
}
kaydet(finalScore);
};

function kaydet(finalScore){
if(!aktif || !kayit)return;
let ekran=document.getElementById("wordGameContent");
if(!ekran || ekran.offsetParent===null){ kayit=null; return; }   // oyun ekranı açık değilse yarım sayılır
// Ekli puan: ekrandaki puan (bütün kelimeler); normal puan: ondan ekli kelimelerin puanı çıkınca kalan
let ekliKelimePuani=0;
kayit.kelimeler.forEach(function(k){ if(k.ekli)ekliKelimePuani+=k.puan; });
let oyun=Object.assign(kayit,{sure:SURE,puan:finalScore,puanTablosu:2,joker4:true,normalPuan:finalScore-ekliKelimePuani,bitis:bitis,tarih:Date.now(),surum:document.getElementById("surumAdi").textContent || "-"});
kayit=null;
let hepsi=kayitlar();
hepsi.push(oyun);
try{ localStorage.setItem(ANAHTAR,JSON.stringify(hepsi)); }catch(e){}
sonucGoster(oyun,hepsi.length);
};

/* ---------- "Oyunu bitir": Test 2'dekiyle aynı yer ve kurallar ---------- */

function bitirDugmesi(goster){
let kutu=document.getElementById("test4BitirKutu");
if(!goster){ if(kutu)kutu.remove(); return; }
if(kutu)return;
kutu=document.createElement("div");
kutu.id="test4BitirKutu";
kutu.className="bottom-buttons";
kutu.innerHTML="<button class=\"equal word-check-btn\" id=\"test4Bitir\" onclick=\"test4Bitir()\">Oyunu bitir</button>";
document.querySelector("#wordGameContent .bottom-buttons").after(kutu);
}

/* Süresi dolmuş gibi biter (aynı puan ve kayıt), yalnız nasıl bittiği farklı yazılır */
window.test4Bitir=function(){
if(!aktif || !kayit || resultRecorded)return;
bitis={tur:"kendi",sn:Math.floor(gecenSaniye())};
clearInterval(timer);
let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);
document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";
recordGameEnd(finalScore);
};

/* ---------- Sonuç ve kopyalama ---------- */

/* İki sonuç alt alta, eşit büyüklükte (Test 3'ün görünümüyle): normal kelimeler / bütün kelimeler */
function sonucGoster(oyun,no){
let normal=oyun.kelimeler.filter(function(k){ return !k.ekli; }).length;
let ekliler=oyun.kelimeler.filter(function(k){ return k.ekli; });   // yalnız ekli listede olanlar, yazılış sırasıyla
let panel=document.createElement("div");
panel.id="test4Sonuc";
panel.innerHTML="<b>Test4 "+no+"</b>"
+"<p class=\"t34-sonuc\">Normal Türkçe: "+oyun.normalPuan+" puan · "+normal+" kelime</p>"
+"<p class=\"t34-sonuc\">Ekli Türkçe: "+oyun.puan+" puan · "+oyun.kelimeler.length+" kelime</p>"
+"<p>Kelimeler ("+oyun.kelimeler.length+"): "+(oyun.kelimeler.map(function(k){ return k.k; }).join(", ") || "-")+"</p>"
+"<p>Ekli kelimeler ("+ekliler.length+"): "+(ekliler.map(function(k){ return k.k; }).join(", ") || "-")+"</p>"
+"<div><button onclick=\"test4Kopyala(this,5)\">Son 5'i kopyala</button><button onclick=\"test4Kopyala(this)\">Tümünü kopyala</button><button onclick=\"test4Baslat()\">Yeni test</button></div>";
document.querySelector("#wordGameContent .word-info").after(panel);
}

/* Kayıttaki bilgiler bozuk ya da eksik olabilir: okunamayan kısım "-" yazılır, metnin geri kalanı sürer */
function yaz(x){ return (x===undefined || x===null || x==="") ? "-" : String(x); }

/* Taşlar "A3 K1 ... ★9" (harf ve can) */
function tasYaz(liste){
if(!Array.isArray(liste) || !liste.length)return "-";
return liste.map(function(t){ return Array.isArray(t) ? yaz(t[0])+(typeof t[1]==="number" ? t[1] : "") : "-"; }).join(" ");
}

function sure(x){ return typeof x==="number" ? x.toFixed(1) : "-"; }

/* İlk harf ve kabul anı "3.1-5.0"; ikisi de yoksa "-" */
function zaman(ilk,kabul){ return (typeof ilk!=="number" && typeof kabul!=="number") ? "-" : sure(ilk)+"-"+sure(kabul); }

function tarihYaz(t){
if(typeof t!=="number")return "-";
let d=new Date(t), iki=function(n){ return (n<10 ? "0" : "")+n; };
return iki(d.getDate())+"."+iki(d.getMonth()+1)+"."+d.getFullYear()+" "+iki(d.getHours())+":"+iki(d.getMinutes());
}

function bitisYaz(b){
if(!b)return "süre doldu";
if(b.tur==="kendi")return yaz(b.sn)+". saniyede kendisi bitirdi";
if(b.tur==="hepsi")return yaz(b.sn)+". saniyede bütün kelimeler bulundu";
return "-";
}

/* Olası: tahtadaki harfler ve jokerlerle oyunun kurallarına göre yazılabilen bütün kelimeler (kopyalarken hesaplanır) */
// enAz: jokerli kelimenin en az harfi (yeni kayıtlarda 4; eski kayıtlarda bugünkü gibi kurulabilir'in kuralı)
function olasiSay(sozluk,tahta,onbellek,enAz){
if(!sozluk || !Array.isArray(tahta) || !tahta.length || !tahta.every(Array.isArray))return "-";
let harfler=tahta.filter(function(t){ return t[0]!=="★"; }).map(function(t){ return t[0]; });
let joker=tahta.length-harfler.length;
let anahtar=harfler.slice().sort().join("")+"|"+joker;
if(!(anahtar in onbellek)){
let n=0;
sozluk.forEach(function(k){ if(window.KonfetiOyun.kurulabilir(k,harfler,joker,enAz))n++; });
onbellek[anahtar]=n;
}
return onbellek[anahtar];
}

/* Her satır ayrı yazılır: bir satır hata verirse o satırın okunamayan kısmı "-" olur, metin sürer */
function satir(satirlar,uret){
try{ satirlar.push(uret()); }
catch(e){ satirlar.push("-"); }
}

function liste(x){ return Array.isArray(x) ? x : []; }

/* Olası iki listeye göre: "olası normal 12 / ekli 20" */
function olasiIki(E,tahta,onbellek,enAz){
return "olası normal "+olasiSay(E.normal,tahta,onbellek.normal,enAz)+" / ekli "+olasiSay(E.ekli,tahta,onbellek.ekli,enAz);
}

function oyunMetni(o,no,E){
o=o || {};

let enAz=(o.joker4 ? TEST_JOKER_EN_AZ : undefined);
let onbellek={normal:{},ekli:{}};
let satirlar=[];
satir(satirlar,function(){ return "Test4 "+no+" | "+EkliTurkce.ad+" | Çetrefilli | "+yaz(o.sure)+" sn | normal puan "+yaz(o.normalPuan)+" | ekli puan "+yaz(o.puan)+" | "+tarihYaz(o.tarih)+" | "+yaz(o.surum)+(o.puanTablosu===2 ? " | puan tablosu 2" : "")+(o.joker4 ? " | joker 4+ sabit" : "")+(o.elle ? " | elle tohum" : ""); });
satir(satirlar,function(){ return "Tohum: "+yaz(o.tohum)+" | Zorluk: "+yaz(o.zorluk); });
satir(satirlar,function(){ return "Bitiş: "+bitisYaz(o.bitis); });
satir(satirlar,function(){ return "Açılış: "+tasYaz(o.acilis)+" | "+olasiIki(E,o.acilis,onbellek,enAz); });
// Her kelime: ilk harf-kabul, kullanılan taş yerleri (tahtadaki sıra, 0-7), sıradan gelen yeni taşlar, kelimeden sonraki tahta
let kelimeler=liste(o.kelimeler);
satirlar.push("Kelimeler:"+(kelimeler.length ? "" : " -"));
kelimeler.forEach(function(k){
satir(satirlar,function(){
k=k || {};
return yaz(k.k)+(k.ekli ? "+" : "")+" "+zaman(k.ilk,k.sn)+" | yerler "+(Array.isArray(k.yerler) ? k.yerler.join(" ") : "-")+" → yeni: "+tasYaz(k.yeni)+" | tahta: "+tasYaz(k.tahta)+" | "+olasiIki(E,k.tahta,onbellek,enAz);
});
});
let gecersiz=liste(o.gecersiz);
satir(satirlar,function(){ return "Geçersiz: "+(gecersiz.length ? gecersiz.map(function(g){ return Array.isArray(g) ? yaz(g[0])+" "+zaman(g[1],g[2]) : "-"; }).join(", ") : "-"); });
satir(satirlar,function(){ return "Diziliş: 0.0 "+yaz(o.dizilis); });
let karistirma=liste(o.karistirma);
satirlar.push("Karıştırma: "+karistirma.length+" kez");
karistirma.forEach(function(k){ satir(satirlar,function(){ return sure(k[0])+" "+yaz(k[1]); }); });
return satirlar.join("\n");
}

/* son verilirse son o kadar oyun (azsa hepsi), verilmezse hepsi; test numaraları kayıttaki sırayla */
window.test4Kopyala=function(dugme,son){
let hepsi=kayitlar();
let bas=son ? Math.max(0,hepsi.length-son) : 0;
let secilen=hepsi.slice(bas);
let yazi=dugme.querySelector("b") || dugme;
let eskiYazi=yazi.textContent;
let metin="";
function tamam(){ yazi.textContent=metin ? "Kopyalandı" : "Kayıtlı test yok"; setTimeout(function(){ yazi.textContent=eskiYazi; },1500); }
if(!secilen.length){ tamam(); return; }
yazi.textContent="Hazırlanıyor…";
EkliTurkce.hazirla().then(function(E){
// Bir oyunun metni hata verse de sonraki oyunlarla sürer
metin=secilen.map(function(o,i){
try{ return oyunMetni(o,bas+i+1,E); }
catch(e){ return "Test4 "+(bas+i+1)+" | -"; }
}).reverse().join("\n\n");   // en yeni oyun başta: metin bir yerde kesilirse en eskiler kaybolur
kopyala();
});
function kopyala(){
function eskiYol(){
let alan=document.createElement("textarea");
alan.value=metin;
document.body.appendChild(alan);
alan.select();
document.execCommand("copy");
alan.remove();
tamam();
}
if(navigator.clipboard && navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(tamam,eskiYol);
else eskiYol();
}
};

/* ---------- Görünüm (Test 2'dekiyle aynı; iki sonucun görünümü Test 3'te) ---------- */

let stil=document.createElement("style");
stil.textContent=
"body.test4-oyunu #harfLogBtn,body.test4-oyunu #harfLogPanel{display:none!important;}"
+"#wordGameContent #test4BitirKutu{margin-top:calc(var(--oyun-g) * 0.4);}"
+"#test4Bitir{grid-column:2;background:#e74c3c;box-shadow:0 calc(var(--oyun-g) * 0.012) 0 #b03a2e;}"
+"#test4Sonuc{margin:0.8em auto;padding:0.8em 1em;width:85%;background:#fff;border-radius:0.8em;color:#1e293b;font-size:0.8em;text-align:left;box-shadow:0 0.1em 0.4em rgba(15,23,42,.15);}"
+"#test4Sonuc p{margin:0.4em 0;line-height:1.4;word-break:break-word;}"
+"#test4Sonuc div{display:flex;gap:0.6em;margin-top:0.6em;}"
+"#test4Sonuc button{flex:1;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}";
document.head.appendChild(stil);

})();
