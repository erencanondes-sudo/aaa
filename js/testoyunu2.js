/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Test 2" (Çetrefilli, bot ayarı için). Silmek için bu dosyayı ve
   index.html'deki <script src="js/testoyunu2.js"> satırını kaldırmak yeter. Test Oyunu'ndan (testoyunu.js) bağımsızdır.

   Düellodaki Çetrefilli'nin aynısı: tahta, harf sırası, canlar, joker ve sesli/sessiz kuralları düellonun kodundan
   (tur.js motorKur, shared/oyun.js); tohum telefonda üretilir, zorluk düellodaki dağılımla çekilir. Süre 120 sn.
   Sunucuya hiçbir şey gitmez (oyun sonunda düello motoru kapatılır), düello/turnuva/istatistik etkilenmez.
   Oyun süre dolunca ya da "Oyunu bitir" ile biter; düğmeye basmadan çıkılan oyun kaydedilmez.
   Biten oyunlar yalnız bu telefonda (localStorage: konfetiTest2Oyunlari) kalıcı saklanır.
   Aynı tohum, zorluk ve dille, kelimelerin taş yerleri sırayla oynanınca oyun birebir yeniden üretilir.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiTest2Oyunlari";
const SURE=120;

let aktif=false;     // şu anki oyun Test 2 mi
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

/* ---------- Serüven sayfasındaki kart: Test Oyunu kartının altında ---------- */

function kartEkle(){
let kutu=document.getElementById("seruvenKisimlar");
if(!kutu || document.getElementById("test2Kart"))return;
let kart=document.createElement("div");
kart.id="test2Kart";
kart.className="seruven-kart";
kart.onclick=test2Menu;
kart.innerHTML="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,#64748b,#334155);\">🧪</div>"
+"<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">Test 2</div></div>"
+"<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();test2Menu()\"><i class=\"fa-solid fa-play\"></i></button>";
kutu.appendChild(kart);
}
new MutationObserver(kartEkle).observe(document.getElementById("seruvenKisimlar"),{childList:true});

window.test2Menu=function(){
openDetailModal("<p class=\"screen-title\">Test 2 (Çetrefilli)</p><p>Kayıtlı test: "+kayitlar().length+"</p>"
+"<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"closeDetailModal();test2Baslat()\"><div class=\"menu-copy\"><b>Yeni test</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test2Kopyala(this,10)\"><div class=\"menu-copy\"><b>Son 10'u kopyala</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"test2Kopyala(this)\"><div class=\"menu-copy\"><b>Tümünü kopyala</b></div></button>");
};

/* ---------- Oyun ---------- */

/* Düellodaki zorluk dağılımı (sunucu duelloOdasi.js zorlukCek): oyunların %80'i 0–60, %20'si 60–100 */
function zorlukCek(){
return Math.random()<0.8 ? Math.floor(Math.random()*61) : 60+Math.floor(Math.random()*41);
}

window.test2Baslat=function(){
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
let oyunAlani=document.getElementById("playArea");
if(oyunAlani.style.display!=="block"){
hideAllScreens();
oyunAlani.style.display="block";
}
let tohum=window.KonfetiOyun.yeniTohum(), zorluk=zorlukCek(), dil=oyunDili();
// Düellodaki gibi kurulur (tur.js motorKur); çıkış hakkı yok, sunucuya bağlanmaz
motorKur("test2",0,{dil:dil,tohum:tohum,acilisTohumu:tohum,zorluk:zorluk,turnuva:false,hamleler:[],cikisHakki:false,kalanSaniye:SURE},false).then(function(){
let m=aktifMotor;
m.test2={tohum:tohum,zorluk:zorluk,acilis:taslar()};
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
aktif=!!(presetData && presetData.motor && aktifMotor && aktifMotor.test2);
kayit=aktif ? {dil:aktifMotor.dil,tohum:aktifMotor.test2.tohum,zorluk:aktifMotor.test2.zorluk,acilis:aktifMotor.test2.acilis,
dizilis:"-",karistirma:[],kelimeler:[],gecersiz:[]} : null;
ilkHarf=null;
bitis=null;
document.body.classList.toggle("test2-oyunu",aktif);
let panel=document.getElementById("test2Sonuc");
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
if(aktif && !resultRecorded)kayit=null;
return eskiHideAllScreens.apply(this,arguments);
};

// Test 2 harf kaydına (🧪 Harf kaydı) yazılmaz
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
if(wordFound.size>onceki)kayit.kelimeler.push({k:kelime,ilk:ilk,sn:sn,yerler:yerler,yeni:yeni,tahta:taslar()});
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
// Test 2'nin düello motoru oyun sonu işlemlerinde yok sayılır: düello sonu (sunucuya gönderme) hiç çalışmaz
let m=(aktifMotor && aktifMotor.test2) ? aktifMotor : null;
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
let oyun=Object.assign(kayit,{sure:SURE,puan:finalScore,bitis:bitis,tarih:Date.now(),surum:document.getElementById("surumAdi").textContent || "-"});
kayit=null;
let hepsi=kayitlar();
hepsi.push(oyun);
try{ localStorage.setItem(ANAHTAR,JSON.stringify(hepsi)); }catch(e){}
sonucGoster(oyun,hepsi.length);
};

/* ---------- "Oyunu bitir": Test Oyunu'ndakiyle aynı yer ve kurallar ---------- */

function bitirDugmesi(goster){
let kutu=document.getElementById("test2BitirKutu");
if(!goster){ if(kutu)kutu.remove(); return; }
if(kutu)return;
kutu=document.createElement("div");
kutu.id="test2BitirKutu";
kutu.className="bottom-buttons";
kutu.innerHTML="<button class=\"equal word-check-btn\" id=\"test2Bitir\" onclick=\"test2Bitir()\">Oyunu bitir</button>";
document.querySelector("#wordGameContent .bottom-buttons").after(kutu);
}

/* Süresi dolmuş gibi biter (aynı puan ve kayıt), yalnız nasıl bittiği farklı yazılır */
window.test2Bitir=function(){
if(!aktif || !kayit || resultRecorded)return;
bitis={tur:"kendi",sn:Math.floor(gecenSaniye())};
clearInterval(timer);
let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);
document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";
recordGameEnd(finalScore);
};

/* ---------- Sonuç ve kopyalama ---------- */

function sonucGoster(oyun,no){
let panel=document.createElement("div");
panel.id="test2Sonuc";
panel.innerHTML="<b>Test2 "+no+" · puan "+oyun.puan+"</b>"
+"<p>Kelimeler ("+oyun.kelimeler.length+"): "+(oyun.kelimeler.map(function(k){ return k.k; }).join(", ") || "-")+"</p>"
+"<div><button onclick=\"test2Kopyala(this,10)\">Son 10'u kopyala</button><button onclick=\"test2Kopyala(this)\">Tümünü kopyala</button><button onclick=\"test2Baslat()\">Yeni test</button></div>";
document.querySelector("#wordGameContent .word-info").after(panel);
}

/* Taşlar "A3 K1 ... ★9" (harf ve can) */
function tasYaz(liste){
return liste.length ? liste.map(function(t){ return t[0]+t[1]; }).join(" ") : "-";
}

function sure(x){ return x.toFixed(1); }

function tarihYaz(t){
let d=new Date(t), iki=function(n){ return (n<10 ? "0" : "")+n; };
return iki(d.getDate())+"."+iki(d.getMonth()+1)+"."+d.getFullYear()+" "+iki(d.getHours())+":"+iki(d.getMinutes());
}

function bitisYaz(b){
if(!b)return "süre doldu";
if(b.tur==="kendi")return b.sn+". saniyede kendisi bitirdi";
return b.sn+". saniyede bütün kelimeler bulundu";
}

/* Olası: tahtadaki harfler ve jokerlerle oyunun kurallarına göre yazılabilen bütün kelimeler (kopyalarken hesaplanır) */
function olasiSay(sozluk,tahta,onbellek){
let harfler=tahta.filter(function(t){ return t[0]!=="★"; }).map(function(t){ return t[0]; });
let joker=tahta.length-harfler.length;
let anahtar=harfler.slice().sort().join("")+"|"+joker;
if(!(anahtar in onbellek)){
let n=0;
sozluk.forEach(function(k){ if(window.KonfetiOyun.kurulabilir(k,harfler,joker))n++; });
onbellek[anahtar]=n;
}
return onbellek[anahtar];
}

function oyunMetni(o,no,sozluk){
let paket=window.KonfetiOyun.DILLER[o.dil];
let onbellek={};
let satirlar=[
"Test2 "+no+" | "+(paket ? paket.ad : o.dil)+" | Çetrefilli | "+o.sure+" sn | puan "+o.puan+" | "+tarihYaz(o.tarih)+" | "+o.surum,
"Tohum: "+o.tohum+" | Zorluk: "+o.zorluk,
"Bitiş: "+bitisYaz(o.bitis),
"Açılış: "+tasYaz(o.acilis)+" | olası "+olasiSay(sozluk,o.acilis,onbellek)
];
// Her kelime: ilk harf-kabul, kullanılan taş yerleri (tahtadaki sıra, 0-7), sıradan gelen yeni taşlar, kelimeden sonraki tahta
satirlar.push("Kelimeler:"+(o.kelimeler.length ? "" : " -"));
o.kelimeler.forEach(function(k){
satirlar.push(k.k+" "+sure(k.ilk)+"-"+sure(k.sn)+" | yerler "+k.yerler.join(" ")+" → yeni: "+tasYaz(k.yeni)+" | tahta: "+tasYaz(k.tahta)+" | olası "+olasiSay(sozluk,k.tahta,onbellek));
});
satirlar.push("Geçersiz: "+(o.gecersiz.length ? o.gecersiz.map(function(g){ return g[0]+" "+sure(g[1])+"-"+sure(g[2]); }).join(", ") : "-"));
satirlar.push("Diziliş: 0.0 "+o.dizilis);
satirlar.push("Karıştırma: "+o.karistirma.length+" kez");
o.karistirma.forEach(function(k){ satirlar.push(sure(k[0])+" "+k[1]); });
return satirlar.join("\n");
}

/* son verilirse son o kadar oyun (azsa hepsi), verilmezse hepsi; test numaraları kayıttaki sırayla */
window.test2Kopyala=function(dugme,son){
let hepsi=kayitlar();
let bas=son ? Math.max(0,hepsi.length-son) : 0;
let secilen=hepsi.slice(bas);
let yazi=dugme.querySelector("b") || dugme;
let eskiYazi=yazi.textContent;
let metin="";
function tamam(){ yazi.textContent=metin ? "Kopyalandı" : "Kayıtlı test yok"; setTimeout(function(){ yazi.textContent=eskiYazi; },1500); }
if(!secilen.length){ tamam(); return; }
yazi.textContent="Hazırlanıyor…";
let diller=Array.from(new Set(secilen.map(function(o){ return o.dil; })));
let sozlukler={};
diller.reduce(function(onceki,dil){
return onceki.then(function(){ return sozlukYukle(dil); }).then(function(s){ sozlukler[dil]=s; });
},Promise.resolve()).then(function(){
metin=secilen.map(function(o,i){ return oyunMetni(o,bas+i+1,sozlukler[o.dil]); }).join("\n\n");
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

/* ---------- Görünüm (Test Oyunu'ndakiyle aynı) ---------- */

let stil=document.createElement("style");
stil.textContent=
"body.test2-oyunu #harfLogBtn,body.test2-oyunu #harfLogPanel{display:none!important;}"
+"#wordGameContent #test2BitirKutu{margin-top:calc(var(--oyun-g) * 0.4);}"
+"#test2Bitir{grid-column:2;background:#e74c3c;box-shadow:0 calc(var(--oyun-g) * 0.012) 0 #b03a2e;}"
+"#test2Sonuc{margin:0.8em auto;padding:0.8em 1em;width:85%;background:#fff;border-radius:0.8em;color:#1e293b;font-size:0.8em;text-align:left;box-shadow:0 0.1em 0.4em rgba(15,23,42,.15);}"
+"#test2Sonuc p{margin:0.4em 0;line-height:1.4;word-break:break-word;}"
+"#test2Sonuc div{display:flex;gap:0.6em;margin-top:0.6em;}"
+"#test2Sonuc button{flex:1;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}";
document.head.appendChild(stil);

})();
