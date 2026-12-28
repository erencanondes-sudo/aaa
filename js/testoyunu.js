/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Test Oyunu" (bot ayarı için). Silmek için bu dosyayı ve
   index.html'deki <script src="js/testoyunu.js"> satırını kaldırmak yeter.

   Klasik modun aynısı (aynı harf üretimi, kelime ve puan kuralları), şu farklarla:
   harfler oyun boyunca sabit, süre 120 sn, oyun süre dolunca ya da "Oyunu bitir" ile biter, "kelimeleri göster" yok.
   Sunucuya, serüven ilerlemesine, madalyaya, istatistiğe hiçbir şey yazılmaz.
   Biten oyunlar yalnız bu telefonda (localStorage: konfetiTestOyunlari) kalıcı saklanır; uygulama kapanınca ya da
   yeni sürüm gelince silinmez, test numarası kaldığı yerden sürer. Yarım bırakılan oyun kaydedilmez.
   App.js'teki işlevler bu dosyada sarılır; app.js'te değişiklik yoktur.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiTestOyunlari";
const SURE=120;

let testAktif=false;   // şu anki oyun test oyunu mu
let kayit=null;        // süren test oyunu: {kelimeler:[[kelime,ilk harf sn,kabul sn]], gecersiz:[...], dizilis, karistirma:[[sn,diziliş]]}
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
if(!kutu || document.getElementById("testOyunuKart"))return;
let kart=document.createElement("div");
kart.id="testOyunuKart";
kart.className="seruven-kart";
kart.onclick=testOyunuMenu;
kart.innerHTML="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,#64748b,#334155);\">🧪</div>"
+"<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">Test Oyunu</div></div>"
+"<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();testOyunuMenu()\"><i class=\"fa-solid fa-play\"></i></button>";
kutu.appendChild(kart);
}
new MutationObserver(kartEkle).observe(document.getElementById("seruvenKisimlar"),{childList:true});

/* Karta basınca: yeni test ya da kayıtlı testleri kopyalama (oyun oynamadan da kopyalanabilir) */
window.testOyunuMenu=function(){
openDetailModal("<p class=\"screen-title\">Test Oyunu</p><p>Kayıtlı test: "+kayitlar().length+"</p>"
+"<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"pencereyiKapatGec();testOyunuBaslat()\"><div class=\"menu-copy\"><b>Yeni test</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"testOyunuKopyala(this,5)\"><div class=\"menu-copy\"><b>Son 5'i kopyala</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"testOyunuKopyala(this)\"><div class=\"menu-copy\"><b>Tümünü kopyala</b></div></button>");
};

/* ---------- Oyun ---------- */

window.testOyunuBaslat=function(){
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
let oyunAlani=document.getElementById("playArea");
if(oyunAlani.style.display!=="block"){
hideAllScreens();
oyunAlani.style.display="block";
}
newGame({testOyunu:true});
};

let eskiNewGame=newGame;
window.newGame=function(presetData){
testAktif=!!(presetData && presetData.testOyunu);
kayit=testAktif ? {kelimeler:[],gecersiz:[],dizilis:"-",karistirma:[]} : null;
ilkHarf=null;
bitis=null;
document.body.classList.toggle("test-oyunu",testAktif);
let panel=document.getElementById("testOyunuSonuc");
if(panel)panel.remove();
bitirDugmesi(testAktif);
return eskiNewGame.apply(this,arguments);
};

// Harfler Klasik'teki gibi üretilir (generateWordGameData)
let eskiStartWordRound=startWordRound;
window.startWordRound=function(presetData){
let sonuc=eskiStartWordRound.call(this,(presetData && presetData.testOyunu) ? null : presetData);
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
if(wordFound.size>onceki)kayit.kelimeler.push([kelime,ilk,sn]);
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
let oyun={dil:sozlukDili(aktifDil),sure:SURE,puan:finalScore,puanTablosu:2,joker4:true,harfler:wordBaseLetters.slice(),kelimeler:kayit.kelimeler,gecersiz:kayit.gecersiz,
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
let kutu=document.getElementById("testOyunuBitirKutu");
if(!goster){ if(kutu)kutu.remove(); return; }
if(kutu)return;
kutu=document.createElement("div");
kutu.id="testOyunuBitirKutu";
kutu.className="bottom-buttons";
kutu.innerHTML="<button class=\"equal word-check-btn\" id=\"testOyunuBitir\" onclick=\"testOyunuBitir()\">Oyunu bitir</button>";
document.querySelector("#wordGameContent .bottom-buttons").after(kutu);
}

/* Süresi dolmuş gibi biter (aynı puan ve kayıt), yalnız nasıl bittiği farklı yazılır */
window.testOyunuBitir=function(){
if(!testAktif || !kayit || resultRecorded)return;
bitis=Math.floor(gecenSaniye());
clearInterval(timer);
let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);
document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";
recordGameEnd(finalScore);
};

/* ---------- Sonuç ve kopyalama ---------- */

/* Kelime ve zamanlar: yeni kayıtta "ilk harf-kabul" (KALEM 0.9-2.1), ilk harf zamanı olmayan eski kayıtta yalnız kabul (KALEM 4) */
function liste(dizi){
return dizi.length ? dizi.map(function(k){
return k.length>2 ? k[0]+" "+k[1].toFixed(1)+"-"+k[2].toFixed(1) : k[0]+" "+k[1];
}).join(", ") : "-";
}

function tarihYaz(t){
if(!t)return "-";
let d=new Date(t), iki=function(n){ return (n<10 ? "0" : "")+n; };
return iki(d.getDate())+"."+iki(d.getMonth()+1)+"."+d.getFullYear()+" "+iki(d.getHours())+":"+iki(d.getMinutes());
}

/* Diziliş ve karıştırmalar; eski kayıtlarda bu bilgi yok ("-") */
function karistirmaYaz(o){
if(!("dizilis" in o))return "Diziliş: -\nKarıştırma: -";
return "Diziliş: 0.0 "+o.dizilis+"\nKarıştırma: "+o.karistirma.length+" kez"
+o.karistirma.map(function(k){ return "\n"+k[0].toFixed(1)+" "+k[1]; }).join("");
}

function bitisYaz(o){
if(!("bitis" in o))return "-";
return o.bitis===null ? "süre doldu" : o.bitis+". saniyede kendisi bitirdi";
}

function sonucGoster(oyun,no){
let panel=document.createElement("div");
panel.id="testOyunuSonuc";
panel.innerHTML="<b>Test "+no+" · puan "+oyun.puan+"</b>"
+"<p>Harfler: "+oyun.harfler.join(" ")+"</p>"
+"<p>Kelimeler ("+oyun.kelimeler.length+"): "+liste(oyun.kelimeler)+"</p>"
+"<div><button onclick=\"testOyunuKopyala(this,5)\">Son 5'i kopyala</button><button onclick=\"testOyunuKopyala(this)\">Tümünü kopyala</button><button onclick=\"testOyunuBaslat()\">Yeni test</button></div>";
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
window.testOyunuKopyala=function(dugme,son){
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
metin=secilen.map(function(o,i){
return "Test "+(bas+i+1)+" | "+sozlukDiliAdi(o.dil)+" | "+o.sure+" sn | puan "+o.puan+" | "+tarihYaz(o.tarih)+" | "+(o.surum || "-")+(o.puanTablosu===2 ? " | puan tablosu 2" : "")+(o.joker4 ? " | joker 4+ sabit" : "")+"\n"
+"Bitiş: "+bitisYaz(o)+"\n"
+"Harfler: "+o.harfler.join(" ")+"\n"
+karistirmaYaz(o)+"\n"
+"Bulunan: "+sayilar(o.kelimeler.map(function(k){ return k[0]; }))+"\n"
+"Olası: "+sayilar(olasiKelimeler(sozlukler[o.dil],o.harfler,(o.joker4 ? TEST_JOKER_EN_AZ : undefined)))+"\n"
+"Kelimeler: "+liste(o.kelimeler)+"\n"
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
"body.test-oyunu #wordCards .tile-life,body.test-oyunu #showWordsBtn{visibility:hidden!important;}"
// Test oyununda "🧪 Harf kaydı" görünmez (diğer oyunlarda olduğu gibi kalır)
+"body.test-oyunu #harfLogBtn,body.test-oyunu #harfLogPanel{display:none!important;}"
// "Oyunu bitir": Kontrol Et ile aynı boyda ve görünümde, altında; arada Kontrol Et'in boyunun iki katı boşluk
+"#wordGameContent #testOyunuBitirKutu{margin-top:calc(var(--oyun-g) * 0.4);}"
// Harf sayısına göre kelime dağılımı görünmez (kalan kelime sayısı görünür)
+"body.test-oyunu #wordDagilimBolumu,body.test-oyunu #wordLengthBreakdown{visibility:hidden!important;}"
+"#testOyunuBitir{grid-column:2;background:#e74c3c;box-shadow:0 calc(var(--oyun-g) * 0.012) 0 #b03a2e;}"
+"#testOyunuSonuc{margin:0.8em auto;padding:0.8em 1em;width:85%;background:#fff;border-radius:0.8em;color:#1e293b;font-size:0.8em;text-align:left;box-shadow:0 0.1em 0.4em rgba(15,23,42,.15);}"
+"#testOyunuSonuc p{margin:0.4em 0;line-height:1.4;word-break:break-word;}"
+"#testOyunuSonuc div{display:flex;gap:0.6em;margin-top:0.6em;}"
+"#testOyunuSonuc button{flex:1;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}";
document.head.appendChild(stil);

})();
