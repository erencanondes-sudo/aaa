/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Test Oyunu" (bot ayarı için). Silmek için bu dosyayı ve
   index.html'deki <script src="js/testoyunu.js"> satırını kaldırmak yeter.

   Klasik modun aynısı (aynı harf üretimi, kelime ve puan kuralları), şu farklarla:
   harfler oyun boyunca sabit, süre 120 sn, oyun yalnız süre dolunca biter, "kelimeleri göster" yok.
   Sunucuya, serüven ilerlemesine, madalyaya, istatistiğe hiçbir şey yazılmaz.
   Biten oyunlar yalnız bu telefonda (localStorage: konfetiTestOyunlari) kalıcı saklanır; uygulama kapanınca ya da
   yeni sürüm gelince silinmez, test numarası kaldığı yerden sürer. Yarım bırakılan oyun kaydedilmez.
   App.js'teki işlevler bu dosyada sarılır; app.js'te değişiklik yoktur.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiTestOyunlari";
const SURE=120;

let testAktif=false;   // şu anki oyun test oyunu mu
let kayit=null;        // süren test oyununun kelimeleri: {kelimeler:[[kelime,sn]], gecersiz:[[kelime,sn]]}

function kayitlar(){
try{ return JSON.parse(localStorage.getItem(ANAHTAR)) || []; }catch(e){ return []; }
}

function gecenSaniye(){
return Math.max(0,Math.min(SURE,Math.round(SURE-(gameEndTime-Date.now())/1000)));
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
+"<button class=\"menu-card full-card new\" style=\"margin-top:1em;\" onclick=\"closeDetailModal();testOyunuBaslat()\"><div class=\"menu-copy\"><b>Yeni test</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"testOyunuKopyala(this,10)\"><div class=\"menu-copy\"><b>Son 10'u kopyala</b></div></button>"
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
kayit=testAktif ? {kelimeler:[],gecersiz:[]} : null;
document.body.classList.toggle("test-oyunu",testAktif);
let panel=document.getElementById("testOyunuSonuc");
if(panel)panel.remove();
return eskiNewGame.apply(this,arguments);
};

// Harfler Klasik'teki gibi üretilir (generateWordGameData)
let eskiStartWordRound=startWordRound;
window.startWordRound=function(presetData){
return eskiStartWordRound.call(this,(presetData && presetData.testOyunu) ? null : presetData);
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

let eskiCheckWord=checkWord;
window.checkWord=function(){
if(!testAktif || resultRecorded || !wordSequence.length)return eskiCheckWord.apply(this,arguments);

let kelime=wordSequence.map(function(s){ return s.value; }).join("");
let zatenVardi=wordFound.has(kelime);
let onceki=wordFound.size;
let sn=gecenSaniye();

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
if(wordFound.size>onceki)kayit.kelimeler.push([kelime,sn]);
else if(!zatenVardi)kayit.gecersiz.push([kelime,sn]);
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
if(!testAktif || !kayit)return;
let ekran=document.getElementById("wordGameContent");
if(!ekran || ekran.offsetParent===null){ kayit=null; return; }   // oyun ekranı açık değilse yarım sayılır
let oyun={dil:aktifDil,sure:SURE,puan:finalScore,harfler:wordBaseLetters.slice(),kelimeler:kayit.kelimeler,gecersiz:kayit.gecersiz};
kayit=null;
let hepsi=kayitlar();
hepsi.push(oyun);
try{ localStorage.setItem(ANAHTAR,JSON.stringify(hepsi)); }catch(e){}
sonucGoster(oyun,hepsi.length);
};

/* ---------- Sonuç ve kopyalama ---------- */

function liste(dizi){
return dizi.length ? dizi.map(function(k){ return k[0]+" "+k[1]; }).join(", ") : "-";
}

function sonucGoster(oyun,no){
let panel=document.createElement("div");
panel.id="testOyunuSonuc";
panel.innerHTML="<b>Test "+no+" · puan "+oyun.puan+"</b>"
+"<p>Harfler: "+oyun.harfler.join(" ")+"</p>"
+"<p>Kelimeler ("+oyun.kelimeler.length+"): "+liste(oyun.kelimeler)+"</p>"
+"<div><button onclick=\"testOyunuKopyala(this,10)\">Son 10'u kopyala</button><button onclick=\"testOyunuKopyala(this)\">Tümünü kopyala</button><button onclick=\"testOyunuBaslat()\">Yeni test</button></div>";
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
function olasiKelimeler(sozluk,harfler){
let sonuc=[];
sozluk.forEach(function(k){ if(window.KonfetiOyun.kurulabilir(k,harfler,1))sonuc.push(k); });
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
let paket=window.KonfetiOyun.DILLER[o.dil];
return "Test "+(bas+i+1)+" | "+(paket ? paket.ad : o.dil)+" | "+o.sure+" sn | puan "+o.puan+"\n"
+"Harfler: "+o.harfler.join(" ")+"\n"
+"Bulunan: "+sayilar(o.kelimeler.map(function(k){ return k[0]; }))+"\n"
+"Olası: "+sayilar(olasiKelimeler(sozlukler[o.dil],o.harfler))+"\n"
+"Kelimeler: "+liste(o.kelimeler)+"\n"
+"Geçersiz: "+liste(o.gecersiz);
}).join("\n\n");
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
+"#testOyunuSonuc{margin:0.8em auto;padding:0.8em 1em;width:85%;background:#fff;border-radius:0.8em;color:#1e293b;font-size:0.8em;text-align:left;box-shadow:0 0.1em 0.4em rgba(15,23,42,.15);}"
+"#testOyunuSonuc p{margin:0.4em 0;line-height:1.4;word-break:break-word;}"
+"#testOyunuSonuc div{display:flex;gap:0.6em;margin-top:0.6em;}"
+"#testOyunuSonuc button{flex:1;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}";
document.head.appendChild(stil);

})();
