/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Test 3" (ekli Türkçe denemesi, Klasik; dil dengesi denemesi için).
   Silmek için bu dosyayı, js/testoyunu4.js'i (Test 4 buradaki EkliTurkce'yi kullanır) ve index.html'deki
   iki <script> satırını kaldırmak yeter.

   "Test Oyunu"nun (testoyunu.js) aynısı: harfler oyun boyunca sabit, süre 120 sn, "Oyunu bitir", aynı puan ve joker kuralı.
   Fark: oyuncunun oyun dili ne olursa olsun Türkçe harflerle, ekli listeyle (diller/tr2-kelimeler.js) ve ekli Türkçenin
   harf sıklığıyla ("trek" paketi; DILLER'de yok, dil seçeneklerinde ve sunucuda görünmez) oynanır.
   Oyun sırasında normal/ekli ayrımı gösterilmez; sonuçta iki puan: Normal Türkçe (diller/tr-kelimeler.js'teki kelimeler)
   ve Ekli Türkçe (bütün kelimeler). Kopyalanan metinde ekli kelimelerin sonunda +.
   Sunucuya, serüven ilerlemesine, madalyaya, istatistiğe hiçbir şey yazılmaz.
   Biten oyunlar yalnız bu telefonda (localStorage: konfetiTest3Oyunlari) saklanır. Yarım bırakılan oyun kaydedilmez.
   ========================================================================== */

/* Ekli Türkçe (Test 3 ve Test 4 ortak): harf paketi ve iki sözlük */
window.EkliTurkce={
dil:"trek",
liste:"tr2",
ad:"Türkçe ekli",
SIKLIK:{A:114,B:18,C:14,Ç:14,D:20,E:75,F:10,G:12,Ğ:5,H:13,I:46,İ:75,J:2,K:57,L:83,M:45,N:41,O:25,Ö:8,P:14,R:50,S:82,Ş:19,T:50,U:32,Ü:21,V:11,Y:20,Z:20},
normal:null,   // diller/tr-kelimeler.js
ekli:null,     // diller/tr2-kelimeler.js
/* "trek" paketi: Türkçenin aynısı (canlar, sesliler, zor harfler…), yalnız harf sıklığı farklı. İki sözlük de yüklenir;
   oyuncunun listesi başka olsa da bu deneme boyunca ikisi de elde tutulur (oyun ekli listeyle açılır). */
hazirla:function(){
let O=window.KonfetiOyun, bu=this;
if(O.paket("trek").kod!=="trek"){
let tr=O.DILLER.tr, tablo={};
Object.keys(tr.harfTablosu).forEach(function(h){ tablo[h]=Object.assign({},tr.harfTablosu[h],{freq:bu.SIKLIK[h]}); });
O.paketEkle(Object.assign({},tr,{kod:"trek",ad:"Türkçe ekli",harfTablosu:tablo}));
}
if(bu.normal && bu.ekli){
SOZLUKLER.tr2=bu.ekli;
return Promise.resolve(bu);
}
return sozlukYukle("tr").then(function(s){ bu.normal=s; return sozlukYukle("tr2"); }).then(function(s){ bu.ekli=s; return bu; });
},
ekliMi:function(kelime){ return !this.normal.has(kelime); }
};

(function(){

const ANAHTAR="konfetiTest3Oyunlari";
const SURE=120;

let testAktif=false;   // şu anki oyun test oyunu mu
let kayit=null;        // süren test oyunu: {kelimeler:[[kelime,ilk harf sn,kabul sn,ekli 1/0,kelimenin puanı]], gecersiz:[[kelime,ilk,kabul]], dizilis, karistirma:[[sn,diziliş]]}
let ilkHarf=null;      // yazılan kelimenin ilk harfine dokunulan an (sn); kelime silinince sıfırlanır
let bitis=null;        // oyun nasıl bitti: null = süre doldu, sayı = o saniyede "Oyunu bitir"e basıldı

function kayitlar(){
try{ return JSON.parse(localStorage.getItem(ANAHTAR)) || []; }catch(e){ return []; }
}

/* Oyun başından geçen süre, saniyenin onda biriyle */
function gecenSaniye(){
return Math.round(Math.max(0,Math.min(SURE,SURE-(gameEndTime-Date.now())/1000))*10)/10;
}

/* ---------- Serüven sayfasının en altındaki kart (sayfa her çizildiğinde yeniden eklenir) ---------- */

function kartEkle(){
let kutu=document.getElementById("seruvenKisimlar");
if(!kutu || document.getElementById("test3Kart"))return;
let kart=document.createElement("div");
kart.id="test3Kart";
kart.className="seruven-kart";
kart.onclick=test3Menu;
kart.innerHTML="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,#64748b,#334155);\">🧪</div>"
+"<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">Test 3</div></div>"
+"<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();test3Menu()\"><i class=\"fa-solid fa-play\"></i></button>";
kutu.appendChild(kart);
}
new MutationObserver(kartEkle).observe(document.getElementById("seruvenKisimlar"),{childList:true});

/* Karta basınca: yeni test ya da kayıtlı testleri kopyalama (oyun oynamadan da kopyalanabilir) */
window.test3Menu=function(){
openDetailModal("<p class=\"screen-title\">Test 3 (Klasik, ekli Türkçe)</p><p>Kayıtlı test: "+kayitlar().length+"</p>"
+"<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"pencereyiKapatGec();test3Baslat()\"><div class=\"menu-copy\"><b>Yeni test</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test3Kopyala(this,5)\"><div class=\"menu-copy\"><b>Son 5'i kopyala</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test3Kopyala(this)\"><div class=\"menu-copy\"><b>Tümünü kopyala</b></div></button>");
};

/* ---------- Oyun ---------- */

// Sözlükler hazırlanırken "Kelimeler yükleniyor" görünür; bu arada oyun ekranından çıkılırsa oyun açılmaz, yazı kalkar
let baslatNo=0, hazirlaniyor=false;
window.test3Baslat=function(){
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
let oyunAlani=document.getElementById("playArea");
if(oyunAlani.style.display!=="block"){
hideAllScreens();
oyunAlani.style.display="block";
}
let no=++baslatNo, yukleniyor=document.getElementById("dictionaryLoading");
yukleniyor.style.display="flex";
hazirlaniyor=true;
EkliTurkce.hazirla().then(function(){
if(no!==baslatNo)return;
hazirlaniyor=false;
yukleniyor.style.display="none";
if(oyunAlani.style.display!=="block")return;
newGame({testOyunu3:true,dil:EkliTurkce.dil,liste:EkliTurkce.liste});
});
};

let eskiNewGame=newGame;
window.newGame=function(presetData){
testAktif=!!(presetData && presetData.testOyunu3);
kayit=testAktif ? {kelimeler:[],gecersiz:[],dizilis:"-",karistirma:[]} : null;
ilkHarf=null;
bitis=null;
document.body.classList.toggle("test3-oyunu",testAktif);
let panel=document.getElementById("test3Sonuc");
if(panel)panel.remove();
bitirDugmesi(testAktif);
return eskiNewGame.apply(this,arguments);
};

// Harfler Klasik'teki gibi üretilir (generateWordGameData)
let eskiStartWordRound=startWordRound;
window.startWordRound=function(presetData){
let sonuc=eskiStartWordRound.call(this,(presetData && presetData.testOyunu3) ? null : presetData);
if(testAktif && kayit)kayit.dizilis=dizilis();   // oyun başındaki diziliş
return sonuc;
};

/* Taşların ekrandaki sırası: soldan sağa, yukarıdan aşağıya (4 sütun), satırlar " / " ile; joker ★ */
function dizilis(){
let harfler=wordTiles.map(function(t){ return t.letter; }), satirlar=[];
for(let i=0;i<harfler.length;i+=4)satirlar.push(harfler.slice(i,i+4).join(" "));
return satirlar.join(" / ");
}

// Karıştırma tuşu: her basıştan sonraki diziliş, basıldığı saniyeyle
let eskiShuffleWordTiles=shuffleWordTiles;
window.shuffleWordTiles=function(){
let sonuc=eskiShuffleWordTiles.apply(this,arguments);
if(testAktif && kayit && !resultRecorded)kayit.karistirma.push([gecenSaniye(),dizilis()]);
return sonuc;
};

// Oyundan çıkılırsa (sayfa değişirse) yarım oyun kaydedilmez
let eskiHideAllScreens=hideAllScreens;
window.hideAllScreens=function(){
baslatNo++;   // sözlükler hazırlanırken çıkıldıysa oyun açılmaz
if(hazirlaniyor){
hazirlaniyor=false;
document.getElementById("dictionaryLoading").style.display="none";
}
if(testAktif && !resultRecorded)kayit=null;
return eskiHideAllScreens.apply(this,arguments);
};

// Test oyunu harf kaydına (🧪 Harf kaydı) yazılmaz
let eskiHarfLogAdd=harfLogAdd;
window.harfLogAdd=function(){
if(testAktif)return;
return eskiHarfLogAdd.apply(this,arguments);
};

// İlk harfe dokunma anı: yazılan kelime boşken ilk harf gelince alınır; kelime silinip boşalınca yeniden alınır
let eskiUpdateWordOperationText=updateWordOperationText;
window.updateWordOperationText=function(){
if(testAktif && kayit){
if(!wordSequence.length)ilkHarf=null;
else if(ilkHarf===null)ilkHarf=gecenSaniye();
}
return eskiUpdateWordOperationText.apply(this,arguments);
};

let eskiCheckWord=checkWord;
window.checkWord=function(){
if(!testAktif || resultRecorded || !wordSequence.length)return eskiCheckWord.apply(this,arguments);

let kelime=wordSequence.map(function(s){ return s.value; }).join("");
let zatenVardi=wordFound.has(kelime);
let onceki=wordFound.size;
let oncekiPuan=score;
let sn=gecenSaniye();
let ilk=(ilkHarf===null) ? sn : ilkHarf;
ilkHarf=null;   // kontrol edilince yazılan kelime boşalır

// Harfler sabit: taşların canı bu kelimede bitmesin diye geçici olarak yükseltilir, sonra geri konur
let canlar=wordTiles.map(function(t){ return t.life; });
wordTiles.forEach(function(t){ t.life=99; });
// Erken bitiş yok: son kelime bulunacaksa "hepsi bulundu" koşulu geçici bir boş kayıtla engellenir
let sonKelime=wordFound.size+1>=wordAchievable.length;
if(sonKelime)wordAchievable.push("");

eskiCheckWord.apply(this,arguments);

wordTiles.forEach(function(t,i){ t.life=canlar[i]; });
if(sonKelime){
wordAchievable.pop();
updateWordTarget();
}

if(!kayit)return;
if(wordFound.size>onceki)kayit.kelimeler.push([kelime,ilk,sn,EkliTurkce.ekliMi(kelime) ? 1 : 0,score-oncekiPuan]);
else if(!zatenVardi)kayit.gecersiz.push([kelime,ilk,sn]);
};

// Süre dolunca Klasik'in puan penceresi yerine test sonucu görünür
let eskiAnimate=animateFinalWordScoreCountUp;
window.animateFinalWordScoreCountUp=function(){
if(testAktif)return;
return eskiAnimate.apply(this,arguments);
};

let eskiRecordGameEnd=recordGameEnd;
window.recordGameEnd=function(finalScore){
eskiRecordGameEnd.apply(this,arguments);
if(testAktif)bitirDugmesi(false);
if(!testAktif || !kayit)return;
let ekran=document.getElementById("wordGameContent");
if(!ekran || ekran.offsetParent===null){ kayit=null; return; }   // oyun ekranı açık değilse yarım sayılır
// Ekli puan: ekrandaki puan (bütün kelimeler); normal puan: ondan ekli kelimelerin puanı çıkınca kalan
let ekliKelimePuani=0;
kayit.kelimeler.forEach(function(k){ if(k[3])ekliKelimePuani+=k[4]; });
let oyun={dil:EkliTurkce.liste,sure:SURE,puan:finalScore,puanTablosu:2,joker4:true,normalPuan:finalScore-ekliKelimePuani,harfler:wordBaseLetters.slice(),kelimeler:kayit.kelimeler,gecersiz:kayit.gecersiz,
dizilis:kayit.dizilis,karistirma:kayit.karistirma,tarih:Date.now(),surum:document.getElementById("surumAdi").textContent || "-",bitis:bitis};
kayit=null;
let hepsi=kayitlar();
hepsi.push(oyun);
try{ localStorage.setItem(ANAHTAR,JSON.stringify(hepsi)); }catch(e){}
sonucGoster(oyun,hepsi.length);
};

/* ---------- "Oyunu bitir" ---------- */

/* Kontrol Et'in altında, arada o düğmenin boyunun iki katı boşlukla; yalnız süren test oyununda */
function bitirDugmesi(goster){
let kutu=document.getElementById("test3BitirKutu");
if(!goster){ if(kutu)kutu.remove(); return; }
if(kutu)return;
kutu=document.createElement("div");
kutu.id="test3BitirKutu";
kutu.className="bottom-buttons";
kutu.innerHTML="<button class=\"equal word-check-btn\" id=\"test3Bitir\" onclick=\"test3Bitir()\">Oyunu bitir</button>";
document.querySelector("#wordGameContent .bottom-buttons").after(kutu);
}

/* Süresi dolmuş gibi biter (aynı puan ve kayıt), yalnız nasıl bittiği farklı yazılır */
window.test3Bitir=function(){
if(!testAktif || !kayit || resultRecorded)return;
bitis=Math.floor(gecenSaniye());
clearInterval(timer);
let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);
document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";
recordGameEnd(finalScore);
};

/* ---------- Sonuç ve kopyalama ---------- */

/* Kelime ve zamanlar "ilk harf-kabul" (KALEM 0.9-2.1); arti verilirse ekli kelimenin sonunda + (KEDİS+ 0.9-2.1) */
function liste(dizi,arti){
return dizi.length ? dizi.map(function(k){
return k[0]+(arti && k[3] ? "+" : "")+" "+k[1].toFixed(1)+"-"+k[2].toFixed(1);
}).join(", ") : "-";
}

function tarihYaz(t){
if(!t)return "-";
let d=new Date(t), iki=function(n){ return (n<10 ? "0" : "")+n; };
return iki(d.getDate())+"."+iki(d.getMonth()+1)+"."+d.getFullYear()+" "+iki(d.getHours())+":"+iki(d.getMinutes());
}

function karistirmaYaz(o){
return "Diziliş: 0.0 "+o.dizilis+"\nKarıştırma: "+o.karistirma.length+" kez"
+o.karistirma.map(function(k){ return "\n"+k[0].toFixed(1)+" "+k[1]; }).join("");
}

function bitisYaz(o){
return o.bitis===null ? "süre doldu" : o.bitis+". saniyede kendisi bitirdi";
}

/* İki sonuç alt alta, eşit büyüklükte: normal kelimeler / bütün kelimeler */
function sonucGoster(oyun,no){
let normal=oyun.kelimeler.filter(function(k){ return !k[3]; }).length;
let ekliler=oyun.kelimeler.filter(function(k){ return k[3]; });   // yalnız ekli listede olanlar, yazılış sırasıyla
let panel=document.createElement("div");
panel.id="test3Sonuc";
panel.innerHTML="<b>Test3 "+no+"</b>"
+"<p class=\"t34-sonuc\">Normal Türkçe: "+oyun.normalPuan+" puan · "+normal+" kelime</p>"
+"<p class=\"t34-sonuc\">Ekli Türkçe: "+oyun.puan+" puan · "+oyun.kelimeler.length+" kelime</p>"
+"<p>Harfler: "+oyun.harfler.join(" ")+"</p>"
+"<p>Kelimeler ("+oyun.kelimeler.length+"): "+liste(oyun.kelimeler)+"</p>"
+"<p>Ekli kelimeler ("+ekliler.length+"): "+liste(ekliler)+"</p>"
+"<div><button onclick=\"test3Kopyala(this,5)\">Son 5'i kopyala</button><button onclick=\"test3Kopyala(this)\">Tümünü kopyala</button><button onclick=\"test3Baslat()\">Yeni test</button></div>";
document.querySelector("#wordGameContent .word-info").after(panel);
}

/* Kelime sayısı, toplam ve harf sayısına göre: "33 (2 harfli 16, 3 harfli 5, ...)" */
function sayilar(kelimeler){
let say={};
kelimeler.forEach(function(k){ say[k.length]=(say[k.length]||0)+1; });
let boylar=Object.keys(say).map(Number).sort(function(a,b){ return a-b; });
return kelimeler.length+(boylar.length ? " ("+boylar.map(function(n){ return n+" harfli "+say[n]; }).join(", ")+")" : "");
}

/* Olası: o harfler ve bir jokerle oyunun kurallarına göre yazılabilen bütün kelimeler (kopyalarken hesaplanır) */
// enAz: jokerli kelimenin en az harfi (yeni kayıtlarda 4; eski kayıtlarda bugünkü gibi kurulabilir'in kuralı)
function olasiKelimeler(sozluk,harfler,enAz){
let sonuc=[];
sozluk.forEach(function(k){ if(window.KonfetiOyun.kurulabilir(k,harfler,1,enAz))sonuc.push(k); });
return sonuc;
}

/* son verilirse son o kadar oyun (azsa hepsi), verilmezse hepsi; test numaraları kayıttaki sırayla */
window.test3Kopyala=function(dugme,son){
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
metin=secilen.map(function(o,i){
return "Test3 "+(bas+i+1)+" | "+EkliTurkce.ad+" | "+o.sure+" sn | normal puan "+o.normalPuan+" | ekli puan "+o.puan+" | "+tarihYaz(o.tarih)+" | "+(o.surum || "-")+(o.puanTablosu===2 ? " | puan tablosu 2" : "")+(o.joker4 ? " | joker 4+ sabit" : "")+"\n"
+"Bitiş: "+bitisYaz(o)+"\n"
+"Harfler: "+o.harfler.join(" ")+"\n"
+karistirmaYaz(o)+"\n"
+"Bulunan: "+sayilar(o.kelimeler.map(function(k){ return k[0]; }))+"\n"
+"Olası: normal "+sayilar(olasiKelimeler(E.normal,o.harfler,(o.joker4 ? TEST_JOKER_EN_AZ : undefined)))+" / ekli "+sayilar(olasiKelimeler(E.ekli,o.harfler,(o.joker4 ? TEST_JOKER_EN_AZ : undefined)))+"\n"
+"Kelimeler: "+liste(o.kelimeler,true)+"\n"
+"Geçersiz: "+liste(o.gecersiz);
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

/* ---------- Görünüm ---------- */

let stil=document.createElement("style");
stil.textContent=
// Harfler sabit olduğu için taş canları ve "kelimeleri göster" düğmesi gizli
"body.test3-oyunu #wordCards .tile-life,body.test3-oyunu #showWordsBtn{visibility:hidden!important;}"
// Test 3'te "🧪 Harf kaydı" görünmez
+"body.test3-oyunu #harfLogBtn,body.test3-oyunu #harfLogPanel{display:none!important;}"
// "Oyunu bitir": Kontrol Et ile aynı boyda ve görünümde, altında; arada Kontrol Et'in boyunun iki katı boşluk
+"#wordGameContent #test3BitirKutu{margin-top:calc(var(--oyun-g) * 0.4);}"
// Harf sayısına göre kelime dağılımı görünmez (kalan kelime sayısı görünür)
+"body.test3-oyunu #wordDagilimBolumu,body.test3-oyunu #wordLengthBreakdown{visibility:hidden!important;}"
+"#test3Bitir{grid-column:2;background:#e74c3c;box-shadow:0 calc(var(--oyun-g) * 0.012) 0 #b03a2e;}"
+"#test3Sonuc{margin:0.8em auto;padding:0.8em 1em;width:85%;background:#fff;border-radius:0.8em;color:#1e293b;font-size:0.8em;text-align:left;box-shadow:0 0.1em 0.4em rgba(15,23,42,.15);}"
+"#test3Sonuc p{margin:0.4em 0;line-height:1.4;word-break:break-word;}"
// İki sonuç alt alta, eşit büyüklükte (Test 4 de kullanır)
+".t34-sonuc{padding:0.45em 0.7em;border-radius:0.5em;background:#f1f5f9;font-weight:800;}"
+"#test3Sonuc div{display:flex;gap:0.6em;margin-top:0.6em;}"
+"#test3Sonuc button{flex:1;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}";
document.head.appendChild(stil);

})();
