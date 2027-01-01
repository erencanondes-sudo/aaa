
/* Koyu/Açık mod: sayfa ilk çizilmeden önce kaydedilmiş tercih uygulanıyor */
(function(){
let savedTheme=localStorage.getItem("konfetiTheme")||"light";
if(savedTheme==="dark"){
document.body.classList.add("dark-mode");
}
})();

function updateThemeToggleUI(mode){

let lightBtn=document.getElementById("themeLightBtn");
let darkBtn=document.getElementById("themeDarkBtn");

if(!lightBtn || !darkBtn)return;

lightBtn.classList.toggle("active",mode!=="dark");
darkBtn.classList.toggle("active",mode==="dark");

}

function applyThemeMode(mode){

if(mode==="dark"){
document.body.classList.add("dark-mode");
}
else{
document.body.classList.remove("dark-mode");
}

updateThemeToggleUI(mode);

}

function setTheme(mode){

localStorage.setItem("konfetiTheme",mode);
applyThemeMode(mode);

}

(function(){

let gameEl=document.querySelector(".game");
let playAreaEl=document.getElementById("playArea");

function syncPlayingClass(){

if(playAreaEl.style.display==="none" || playAreaEl.style.display===""){
gameEl.classList.remove("playing");
}
else{
gameEl.classList.add("playing");
}

}

syncPlayingClass();

new MutationObserver(syncPlayingClass).observe(playAreaEl,{attributes:true,attributeFilter:["style"]});

let adMenuScreenIds=["homeScreen","seruvenScreen","seruvenSeviyeScreen","historyScreen","profileScreen","friendsScreen","settingsScreen","infoScreen","tournamentDetailScreen","challengeTypeScreen","rastgeleTurScreen","randomWaitScreen","challengeFriendScreen","challengeFormatScreen","challengeDoneScreen","challengeDetailScreen","sakinGaleriScreen","sakinTakvimScreen","sakinTumuScreen"];

// iPhone/iPad: sistem gezinme çubuğu yok; alt menü ana ekran çizgisinin alanının yalnız dörtte birini kullanır (--alt-guvenli).
const IOS_CIHAZ=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
if(IOS_CIHAZ){document.documentElement.classList.add("ios");}

function deviceHasSystemNavBar(){

if(IOS_CIHAZ){
return false;
}

try{

let testEl=document.createElement("div");
testEl.style.position="fixed";
testEl.style.bottom="0";
testEl.style.height="0";
testEl.style.paddingBottom="env(safe-area-inset-bottom)";
document.body.appendChild(testEl);

let safeAreaVal=parseFloat(getComputedStyle(testEl).paddingBottom) || 0;

document.body.removeChild(testEl);

// Büyük bir safe-area değeri klasik 3 tuşlu/çubuklu gezinmeyi işaret eder.
// Jest (gesture) navigasyonunda bazı cihaz/tarayıcılarda (ör. Samsung Internet)
// küçük ama sıfırdan farklı bir değer dönebiliyor; bunu "çubuk var" saymamak
// için eşik yükseltildi.
if(safeAreaVal>30){
return true;
}

if(window.screen && window.screen.height && window.innerHeight){

let fark=window.screen.height-window.innerHeight;

if(fark>60){
return true;
}

}

return false;

}catch(e){

return false;

}

}

let hasSystemNavBar=deviceHasSystemNavBar();

function updateSystemNavBarDetection(){

hasSystemNavBar=deviceHasSystemNavBar();
syncAdBanner();

}

window.addEventListener("resize",updateSystemNavBarDetection);
window.addEventListener("orientationchange",function(){
setTimeout(updateSystemNavBarDetection,300);
});
window.addEventListener("load",function(){
setTimeout(updateSystemNavBarDetection,300);
});

function refreshOnlineDependentScreens(){

let historyScreenEl=document.getElementById("historyScreen");
if(historyScreenEl && historyScreenEl.style.display!=="none"){
renderOngoingList();
renderHistoryList();
renderChallengesList();
}

}

window.addEventListener("online",refreshOnlineDependentScreens);
window.addEventListener("offline",refreshOnlineDependentScreens);

/* ===== EKRAN ÖLÇEĞİ (zoom) =====
   Referans: kullanılabilir yükseklik 806.2 px (oran 8.062), o zamanki reklam payı 100 px.
   Reklam alanı (--ad-h) sabit; altındaki uygulama adı alanı (--serit-h) ve geri kalan her şey aynı çarpanla ölçeklenir.
   Çarpan ad alanının eski boyuna (50 birim) göredir: alan 32'ye inince yazılar ve düğmeler büyümesin, yer sayfalara kalsın.
   (Sayfanın 14 birimlik üst boşluğu ad alanına geçti: ölçeklenen toplam 706.2 - 14)
   Çarpan = (kullanılabilir yükseklik - reklam alanı) / (referanstaki ölçeklenen toplam + ad alanı) */
const UI_REF_SCALABLE=692.2;
const UI_REF_SERIT=50;
const UI_REF_NAV=56;
const UI_K_MIN=0.7;
const UI_K_MAX=1.35;
const UI_ZOOM_IDS=["detailModalOverlay","wordScoreBanner","bottomNav"];

window.uiK=1; // global: oyun içi kodlar da kullanıyor
let uiScaleWidth=0;

function measureUsableHeight(){

let probe=document.createElement("div");
probe.style.cssText="position:fixed;left:0;width:0;visibility:hidden;pointer-events:none;top:env(safe-area-inset-top, 0px);bottom:var(--alt-guvenli);";
document.body.appendChild(probe);
let h=probe.getBoundingClientRect().height;
document.body.removeChild(probe);

return h || window.innerHeight;

}

function applyUiScale(){

let usable=measureUsableHeight();
let total=hasSystemNavBar ? (UI_REF_SCALABLE-UI_REF_NAV) : UI_REF_SCALABLE;

let reklamPayi=document.getElementById("reklamAlani").offsetHeight;
let k=(usable-reklamPayi)/(total+UI_REF_SERIT);
k=Math.min(UI_K_MAX,Math.max(UI_K_MIN,k));
k=Math.round(k*1000)/1000;

uiScaleWidth=window.innerWidth;

document.documentElement.style.setProperty("--k",k);

let gameEl=document.querySelector(".game");
if(gameEl)gameEl.style.zoom=k;

UI_ZOOM_IDS.forEach(function(id){
let el=document.getElementById(id);
if(el)el.style.zoom=k;
});

uiK=k;

listeYuksekligi();

}

function isEditingText(){

let a=document.activeElement;
return !!a && (a.tagName==="INPUT" || a.tagName==="TEXTAREA" || a.isContentEditable);

}

// Klavye açılınca (yalnızca yükseklik değişir, bir yazı alanı odaktadır) çarpan değişmez.
window.addEventListener("resize",function(){
if(window.innerWidth!==uiScaleWidth || !isEditingText()){
applyUiScale();
}
});
window.addEventListener("orientationchange",function(){
setTimeout(applyUiScale,350);
});
window.addEventListener("load",function(){
setTimeout(applyUiScale,350);
});

applyUiScale();


/* ===== ANA SAYFA YERLEŞİMİ =====
   Panel1'in üst kenarı sabit; Panel2'nin alt kenarı alt menünün üst kenarında biter (sayfanın 20 birimlik alt boşluğunun tamamı kullanılır).
   6 oyun kartı aynı boyda (--kart-h): en uzun kartın içerik boyu. Arada kalan yer önce 3 kart satırına eşit eklenir (kart boyunun en fazla
   ANA_SATIR_EK_MAX katı kadar), artanı öğeler arasındaki 4 boşluğa (--ara-ek, sınırlı). Boşluklar en dardayken bile sığmıyorsa
   ana sayfa bütün olarak küçültülür (üstten ortalı). Ölçüler ekran px'inden sayfa birimine çevrilir. */
/* Ana sayfa kartlarındaki durum hapları (ana sayfa her görününce):
   Kelime Serüveni: geçilen seviye / toplam, ilerleme çubuğu ve madalya (0-49 bronz, 50-79 gümüş, 80+ altın; seruven.js ile aynı);
   Haftalık Turnuva: pazartesi 00:00'a (oyun dilinin turnuva saatiyle: Türkçe Türkiye saati, İngilizce UTC) kalan gün.
   Oyunlarım'ın hapı oyun listeleri yazılınca yazılır (duello.js). */
const ANA_SERUVEN_TOPLAM=100; // 5 kısım × 20 seviye
const GUN_MS=86400000;
function anaSayfaDurumlari(){

let s=document.getElementById("anaSeruvenDurum");
if(s){
let v={},n=0;
try{ v=JSON.parse(localStorage.getItem(seruvenAnahtari())||"{}")||{}; }catch(e){}
Object.keys(v).forEach(function(k){ if(Array.isArray(v[k]))n+=v[k].filter(function(y){ return y>0; }).length; });
s.textContent=n+" / "+ANA_SERUVEN_TOPLAM;
document.getElementById("anaSeruvenCubuk").style.width=Math.min(100,n*100/ANA_SERUVEN_TOPLAM)+"%";
document.getElementById("anaSeruvenMadalya").textContent=n>=80 ? "🥇" : n>=50 ? "🥈" : "🥉";
}

sakinKartDurumu();

let h=document.getElementById("anaHaftalikDurum");
if(h){
let simdi=Date.now();
// Haftalık turnuva pazartesi UTC 00:00'da başlar (bütün dünyada tek)
let gun=Math.floor(simdi/GUN_MS)*GUN_MS;
let bitis=gun-((new Date(gun).getUTCDay()+6)%7)*GUN_MS+7*GUN_MS;
let kalan=bitis-simdi;
h.textContent=kalan>=GUN_MS ? Math.ceil(kalan/GUN_MS)+" gün kaldı" : Math.max(1,Math.ceil(kalan/3600000))+" saat kaldı";
}

}

/* Gizli Tablo kartı: resmi hep aynı (images/sakin/ilk.webp). Telefondaki son galeri listesine göre (sakinmod.js; ana sayfa sunucuya
   sormaz) bugünün resmi bitmişse "Gör", değilse "Oyna". Kart her iki durumda galeriyi açar. */
function sakinKartDurumu(){
let l=null, biten={};
try{ l=JSON.parse(localStorage.getItem("konfetiSakinGaleri")||"null"); biten=JSON.parse(localStorage.getItem("konfetiSakinBitenler")||"{}")||{}; }catch(e){}
let bugun=new Date(Date.now()+3*3600000).toISOString().slice(0,10);   // Türkiye günü (sunucuyla aynı)
let t=l && l.bugun===bugun && l.resimler.find(function(r){ return r.id===l.bugunId; });
document.getElementById("anaSakinHap").textContent=t && biten[t.id] ? "Gör" : "Oyna";
}

/* Gizli Tablo'nun kodu (js/sakinmod.js) bir kez yüklenir: uygulama açıldıktan sonra arkada (sayfalariOncedenCiz) ya da karta
   dokununca. Karta dokununca galeri açılır; yükleme sürerken ikinci dokunuş bir şey yapmaz. */
let sakinYukleniyor=null, sakinBekleniyor=false;
function sakinKoduYukle(){
if(!sakinYukleniyor){
sakinYukleniyor=konfetiOyunHazir().then(function(){ return betikYukle("js/sakinmod.js",false,"sakinGaleriAc"); });
sakinYukleniyor.catch(function(){});
}
return sakinYukleniyor;
}
// Kod açılamadıysa sayfa bir kez yenilenip galeri kendiliğinden açılır; yine olmazsa bildirim
function sakinKartAc(el){
if(window.sakinGaleriAc){ animatedNav(el,sakinGaleriAc); return; }
if(sakinBekleniyor)return;
sakinBekleniyor=true;
sakinKoduYukle().then(function(){
sakinBekleniyor=false;
animatedNav(el,sakinGaleriAc);
},function(){
sakinBekleniyor=false;
kodAcilmadi("galeri","Gizli Tablo açılamadı, tekrar dene.");
});
}
window.sakinKartAc=sakinKartAc;   // kartın onclick'i için (bu bölüm kapalı bir işlevin içinde)
window.sakinKoduYukle=sakinKoduYukle;
window.sakinKartDurumu=sakinKartDurumu;   // galeri listesi gelince kart yenilenir (sakinmod.js)

const ANA_ARA_EK_MIN=-2;
const ANA_ARA_EK_MAX=24;
const ANA_OLCEK_MIN=0.8;
const ANA_ALT_PAY=20;
const ANA_PANEL_EK=18; // Panel1'in üstündeki boşluk (style.css --panel-ek): küçültme hesabına girmez, içindekiler yerinden oynamaz
const ANA_SATIR_EK_MAX=0.5; // bir kart satırı içerik boyunun en fazla %50'si kadar uzar
let anaAraEk=0,anaKartH=0,anaOlcek=1;

function anaSayfaYerlestir(){

let ana=document.getElementById("homeScreen");
let game=document.querySelector(".game");
if(!ana || !game || ana.style.display==="none")return;

let k=uiK||1;
let kartlar=ana.querySelectorAll(".ana-kart"),panel=ana.querySelector(".welcome");
if(!kartlar.length)return;

// Ölçüm eklemesiz yapılır: kartlar içerik boylarında, boşluklar eklemesiz, küçültme yok
ana.style.setProperty("--kart-h","0px");
ana.style.setProperty("--ara-ek","0px");
panel.style.removeProperty("--panel-ek");
ana.style.transform="";
ana.style.transformOrigin="";
ana.style.marginBottom="";
let icerik=0;
kartlar.forEach(function(e){ icerik=Math.max(icerik,e.getBoundingClientRect().height/k); });
ana.style.setProperty("--kart-h",icerik+"px");

let ilk=ana.firstElementChild,son=ana.lastElementChild;
let asil=(son.getBoundingClientRect().bottom-ilk.getBoundingClientRect().top)/k;
let st=getComputedStyle(game);
let kullanilir=game.clientHeight-parseFloat(st.paddingTop)-parseFloat(st.paddingBottom)+ANA_ALT_PAY;

let ek,satirEk=0,olcek=1;
let bos=kullanilir-asil;
if(bos>=4*ANA_ARA_EK_MIN){
// Önce kart satırları uzar, artanı boşluklara
satirEk=Math.max(0,Math.min(icerik*ANA_SATIR_EK_MAX,(bos-4*ANA_ARA_EK_MIN)/3));
ek=Math.min(ANA_ARA_EK_MAX,(bos-3*satirEk)/4);
}
else{
ek=ANA_ARA_EK_MIN;
olcek=Math.max(ANA_OLCEK_MIN,(kullanilir-ANA_PANEL_EK)/(asil-ANA_PANEL_EK+4*ANA_ARA_EK_MIN));
}
let kartH=Math.round((icerik+satirEk)*10)/10;
ek=Math.round(ek*10)/10;
olcek=Math.round(olcek*1000)/1000;

anaAraEk=ek;anaKartH=kartH;anaOlcek=olcek;
ana.style.setProperty("--ara-ek",ek+"px");
ana.style.setProperty("--kart-h",kartH+"px");
if(olcek<1){
panel.style.setProperty("--panel-ek",ANA_PANEL_EK/olcek+"px");
ana.style.transform="scale("+olcek+")";
ana.style.transformOrigin="50% 0";
// Küçülen kısmın yeri boş kaydırma bırakmasın
ana.style.marginBottom=(-ANA_ALT_PAY-(1-olcek)*(asil-ANA_PANEL_EK+ANA_PANEL_EK/olcek+4*ANA_ARA_EK_MIN))+"px";
}
}

if(window.ResizeObserver){
let anaGozcu=new ResizeObserver(function(){ anaSayfaDurumlari(); anaSayfaYerlestir(); clcAdlariKisalt(); });
anaGozcu.observe(document.querySelector(".game"));
anaGozcu.observe(document.getElementById("homeScreen"));
}
window.addEventListener("load",function(){ setTimeout(anaSayfaYerlestir,400); });
if(document.fonts && document.fonts.ready)document.fonts.ready.then(anaSayfaYerlestir);


function syncAdBanner(){

let anyMenuVisible=adMenuScreenIds.some(function(id){
let el=document.getElementById(id);
return el.style.display!=="none" && el.style.display!=="";
});

let bottomNavEl=document.getElementById("bottomNav");

if(anyMenuVisible){

if(!hasSystemNavBar){
bottomNavEl.classList.add("bn-visible");
}

}
else{

bottomNavEl.classList.remove("bn-visible");

}

}

adMenuScreenIds.forEach(function(id){
let el=document.getElementById(id);
new MutationObserver(syncAdBanner).observe(el,{attributes:true,attributeFilter:["style"]});
});

})();


/* Yapay reklam (deneme, gerçek AdMob gelene kadar): sayfa açıldıktan sonra GitHub'dan istenir (uygulamada ve telefonda kopyası
   tutulmaz), 30 saniyede bir yenisi istenir. İnternet yoksa ya da gelmezse alan boş (ana renkte) kalır, varsa önceki reklam durur.
   Reklamlar reklam/ klasöründe (reklamlar.json ve resimler); markalar uydurmadır. */
const YAPAY_REKLAM_ADRESI="https://erencanondes-sudo.github.io/aaa/reklam/";
let yapayReklamSira=Math.floor(Math.random()*1000);
let yapayReklamBasladi=false;

function yapayReklamIste(){
fetch(YAPAY_REKLAM_ADRESI+"reklamlar.json?t="+Date.now(),{cache:"no-store"}).then(function(y){ return y.json(); }).then(function(v){
let liste=v.reklamlar||[];
if(!liste.length)return;
let src=YAPAY_REKLAM_ADRESI+liste[yapayReklamSira++%liste.length];
let img=new Image();
img.className="yapay-reklam";
img.alt="Reklam";
img.onload=function(){ let alan=document.getElementById("reklamAlani"); alan.innerHTML=""; alan.appendChild(img); };
img.src=src;
}).catch(function(){});
}

function yapayReklamBaslat(){
if(yapayReklamBasladi)return;
yapayReklamBasladi=true;
yapayReklamIste();
setInterval(yapayReklamIste,30000);
}


const firebaseConfig={
apiKey:"AIzaSyD9IQO8387frW2ujk5QPAEiwicHaGongS8",
authDomain:"eren-63abb.firebaseapp.com",
projectId:"eren-63abb",
storageBucket:"eren-63abb.firebasestorage.app",
messagingSenderId:"750087041131",
appId:"1:750087041131:web:070444f7eacdfbd88f812e",
measurementId:"G-W1BJ8P6GQ8"
};

let firebaseReady=false;
let kayitSuruyor=false;
let sunucuDurumu=null;   // son açılışın sonucu: liste, oyunlar, giden davetler, arkadaşlar, düello oyuncu listesi
let auth=null;

let firebaseHatali=false;

/* Firebase kütüphaneleri uygulamanın içinden (lib/firebase), sayfa çizildikten sonra yüklenir; ilk çizimi bekletmez */
// sirali: aynı anda iner ama eklendiği sırayla çalışır
/* Betik yüklenir. Çalışırken hata verirse ya da beklenen işlev (beklenen) tanımlanmadıysa başarısız sayılır (onload gelse de). */
function betikYukle(src,sirali,beklenen){
return new Promise(function(tamam,hata){
let b=document.createElement("script"), hatali=false;
let dinle=function(e){ if(e.filename && e.filename.indexOf(src)!==-1)hatali=true; };
addEventListener("error",dinle);
b.src=src;
if(sirali)b.async=false;
b.onload=function(){
removeEventListener("error",dinle);
if(hatali || (beklenen && typeof window[beklenen]!=="function"))hata(new Error(src+" çalışmadı"));
else tamam();
};
b.onerror=function(){ removeEventListener("error",dinle); hata(new Error(src+" yüklenemedi")); };
document.head.appendChild(b);
});
}

/* Sonradan yüklenen kod açılamadı: sayfa bir kez yenilenir (is: yenilenince kendiliğinden açılacak iş); yine olmazsa bildirim.
   Kod yeniden yüklenmez (yarım çalışmış kod ikinci kez çalışmasın). */
var yenilenenIs=sessionStorage.getItem("konfetiYenile");
function kodAcilmadi(is,mesaj){
if(yenilenenIs!==is){ sessionStorage.setItem("konfetiYenile",is); location.reload(); return; }
sessionStorage.removeItem("konfetiYenile");
showTopNotification(mesaj);
}
// Yenilenme sonrası iş başarıyla açıldı
function yenilemeBitti(is){
if(yenilenenIs===is)sessionStorage.removeItem("konfetiYenile");
}

/* shared/oyun.js (window.KonfetiOyun) hazır olunca (index.html'deki modül "konfetioyun" olayını gönderir); 10 sn'de gelmezse başarısız */
function konfetiOyunHazir(){
if(window.KonfetiOyun)return Promise.resolve();
return new Promise(function(tamam,hata){
addEventListener("konfetioyun",tamam,{once:true});
setTimeout(function(){ window.KonfetiOyun ? tamam() : hata(new Error("oyun.js yüklenemedi")); },10000);
});
}

/* Firebase oturumu ilk kez kontrol edince (ya da yüklenemeyince) bekleyen istekler devam eder */
let firebaseCevapVerdi=false;
let firebaseBekleyenler=[];

function firebaseCevabiniBekle(){
return new Promise(function(tamam){
if(firebaseCevapVerdi)tamam();
else firebaseBekleyenler.push(tamam);
});
}

function firebaseCevapGeldi(){
firebaseCevapVerdi=true;
firebaseBekleyenler.splice(0).forEach(function(f){ f(); });
}

function firebaseBaslat(){

firebase.initializeApp(firebaseConfig);
auth=firebase.auth();
firebaseReady=true;

auth.onAuthStateChanged(function(user){

firebaseCevapGeldi();

if(user){
if(!kayitSuruyor)girisSonrasi();
}
else{
try{
localStorage.removeItem("konfetiSonGiris");
localStorage.removeItem("konfetiBelge");
}catch(e){}
// Kayıtlı profille hızlı açılmıştı ama oturum yok: tekrar giriş istenir
if(currentUser && !currentUser.isGuest){
erkenOturumuKapat();
document.getElementById("loginError").innerHTML="Tekrar giriş yapman gerekiyor.";
}
yuklemeEkraniniKapat();
document.getElementById("authScreen").style.display="block";
}

});

}

function firebaseYukle(){

let firebaseHazir=betikYukle("lib/firebase/firebase-app-compat.js").then(function(){
return betikYukle("lib/firebase/firebase-auth-compat.js");
}).then(firebaseBaslat);

firebaseHazir.catch(function(e){

console.error("Firebase başlatılamadı:",e);
firebaseHatali=true;
firebaseCevapGeldi();

if(!currentUser){
yuklemeEkraniniKapat();
document.getElementById("authScreen").style.display="block";
}

});

// Analytics (aktif kullanıcı, ülke, cihaz vb. otomatik toplanır). Giriş hazır olduktan sonra yüklenir; yüklenemezse uygulama etkilenmez.
firebaseHazir.then(function(){
return betikYukle("lib/firebase/firebase-analytics-compat.js");
}).then(function(){
firebase.analytics();
}).catch(function(e){
console.warn("Analytics başlatılamadı:",e);
});

}

/* Düello ve turnuva kodu ana ekran çizildikten sonra yüklenir; ona ihtiyaç duyan işler yüklenince çalışır */
let ekKodYuklendi=false, ekKodHatali=false;
let ekKodBekleyen=[];

function ekKodla(f){
if(ekKodYuklendi)f();
else ekKodBekleyen.push(f);
}

function ekKodYukle(){
betikYukle("js/duello.js",false,"oyunlariYenile").then(function(){
return betikYukle("js/turnuva.js",false,"showTournaments");
}).then(function(){
ekKodYuklendi=true;
yenilemeBitti("ek");
ekKodBekleyen.splice(0).forEach(function(f){ f(); });
}).catch(function(e){
ekKodHatali=true;   // sayfaya basılınca (animatedNav) sayfa bir kez yenilenir
console.error("Kod yüklenemedi:",e);
});
}

/* ---------- Bildirimler (Firebase Cloud Messaging) ---------- */
const BILDIRIM_VAPID="BMb0NPlSXC0uhRLP3L3wg45y1W-JGe0eEKlV9bDR3zzZQdyc74mMrxhn-PgsvJjaFKQa68Ui_7thIjMWW0vXt6c";

function bildirimDesteklenir(){
return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}

/* İzin verilmişse telefonun bildirim anahtarı alınır; değiştiyse sunucuya kaydedilir */
function bildirimAnahtariKaydet(){
if(!bildirimDesteklenir() || Notification.permission!=="granted" || !currentUser || currentUser.isGuest)return;
let uid=currentUser.uid;
firebaseCevabiniBekle().then(function(){
if(!firebaseReady)throw new Error("Firebase hazır değil");
return firebase.messaging ? null : betikYukle("lib/firebase/firebase-messaging-compat.js");
}).then(function(){
return navigator.serviceWorker.ready;
}).then(function(kayit){
return firebase.messaging().getToken({vapidKey:BILDIRIM_VAPID,serviceWorkerRegistration:kayit});
}).then(function(token){
if(!token || !currentUser || currentUser.uid!==uid)return;
let kayitli=null;
try{ kayitli=localStorage.getItem("konfetiBildirim"); }catch(e){}
if(kayitli===uid+":"+token)return;
return sunucu("profil/bildirim",{token:token}).then(function(){
try{ localStorage.setItem("konfetiBildirim",uid+":"+token); }catch(e){}
});
}).catch(function(e){
console.warn("Bildirim anahtarı alınamadı:",e);
});
}

/* İzin yalnızca bir kez sorulur; düğmeye basılırken çağrılmalı (tarayıcı başka zaman sormaya izin vermiyor) */
function bildirimIzniIste(){
if(!bildirimDesteklenir() || Notification.permission!=="default")return Promise.resolve();
return Notification.requestPermission().then(function(izin){
if(izin==="granted")bildirimAnahtariKaydet();
});
}

/* Çıkışta bu telefona bildirim gelmesin */
function bildirimAnahtariniSil(){
let kayitli=null;
try{ kayitli=localStorage.getItem("konfetiBildirim"); localStorage.removeItem("konfetiBildirim"); }catch(e){}
if(!kayitli)return Promise.resolve();
return sunucu("profil/bildirim",{token:""}).catch(function(){});
}

/* Ayarlar: düğme, ayar açık ve izin verilmişse seçili görünür */
function bildirimAyarlariniCiz(){
let p=sunucuDurumu && sunucuDurumu.profil;
let goster=!!(p && currentUser && !currentUser.isGuest && bildirimDesteklenir());
document.getElementById("bildirimAyarlari").style.display=goster ? "block" : "none";
if(!goster)return;
let izin=Notification.permission==="granted";
document.getElementById("bildirimOyunBtn").classList.toggle("active",izin && p.notifyGame);
document.getElementById("bildirimMesajBtn").classList.toggle("active",izin && p.notifyMsg);
}

function bildirimAyariDegistir(tur){
let p=sunucuDurumu && sunucuDurumu.profil;
if(!p)return;
let alan=tur==="oyun" ? "notifyGame" : "notifyMsg";
let acik=true;
if(Notification.permission==="granted")acik=!p[alan];
else if(Notification.permission==="denied"){
showTopNotification("Bildirim izni kapalı. Telefonun ayarlarından bu site için bildirimlere izin verebilirsin.");
return;
}
let izinSozu=bildirimIzniIste();
let govde={};
govde[tur]=acik;
sunucu("profil/bildirim",govde).then(function(){
p[alan]=acik;
return izinSozu;
}).then(bildirimAyarlariniCiz).catch(function(e){
showTopNotification(hataMetni(e));
});
}

/* ---------- Kelime Serüveni ----------
   Kodu (js/seruven.js) uygulama açıldıktan sonra telefon boşta kalınca arka planda yüklenir; ilk tıklamada beklenmez.
   Hedef kelimeleri oyun dilinin paketinde (diller/). */
let seruvenYukleniyor=null;

function seruvenKoduYukle(){
if(!seruvenYukleniyor){
seruvenYukleniyor=betikYukle("js/seruven.js",true,"seruvenSayfasi");
seruvenYukleniyor.catch(function(){});
}
return seruvenYukleniyor;
}

(window.requestIdleCallback || function(f){ setTimeout(f,1500); })(function(){
// Kod açılamadığı için yenilendiyse Kelime Serüveni kendiliğinden açılır
if(yenilenenIs==="seruven")seruvenAc();
else seruvenKoduYukle();
},{timeout:4000});

/* İlk dokunuş hızlı olsun diye Gizli Tablo galerisi, Oyunlarım, Kelime Serüveni ve Düello Arenası sayfaları uygulama açıldıktan sonra
   telefon boşta kalınca bir kez görünmeden çizilip ölçülür (kod ısınır, yerleşim hesaplanır, resimler açılır). Açılışta yine güncel hâlleri çizilir.
   Gizli Tablo ilk sırada, girişi ve sunucu bilgisini beklemez (misafirde de); hazırlanamazsa öteki sayfalar yine hazırlanır. */
function sayfayiOncedenCiz(id,ciz){
let el=document.getElementById(id);
if(!el || (el.style.display && el.style.display!=="none"))return;
try{ if(ciz)ciz(); }catch(e){}
el.classList.add("onceden-ciz");
void el.offsetHeight;
el.querySelectorAll("img").forEach(function(r){ if(r.decode)r.decode().catch(function(){}); });
el.classList.remove("onceden-ciz");
}

function sayfalariOncedenCiz(deneme){
let bosta=window.requestIdleCallback || function(f){ setTimeout(f,1500); };
bosta(function(){
// Giriş ve sunucu bilgisi bekleniyor (misafirde sunucu bilgisi yok)
if(!currentUser || (!currentUser.isGuest && !sunucuDurumu)){
if(deneme<15)setTimeout(function(){ sayfalariOncedenCiz(deneme+1); },2000);
return;
}
// Sırayla, aralarda telefon boşta kalınca: Oyunlarım (yalnız Oyunlar sekmesi), Kelime Serüveni, Düello Arenası
ekKodla(function(){
sayfayiOncedenCiz("historyScreen",currentUser.isGuest ? null : function(){ oyunListeleriniCiz(true); });
seruvenKoduYukle().then(function(){ bosta(function(){
sayfayiOncedenCiz("seruvenScreen",seruvenKisimlariCiz);
bosta(function(){ sayfayiOncedenCiz("challengeTypeScreen",null); });
}); });
});
},{timeout:4000});
}
(window.requestIdleCallback || function(f){ setTimeout(f,1500); })(function(){
window.sakinKoduYukle().then(function(){
// Kod açılamadığı için yenilendiyse galeri kendiliğinden açılır
if(yenilenenIs==="galeri"){ yenilemeBitti("galeri"); return window.sakinGaleriAc(); }
sayfayiOncedenCiz("sakinGaleriScreen",window.sakinGaleriHazirla);
},function(){
if(yenilenenIs==="galeri")kodAcilmadi("galeri","Gizli Tablo açılamadı, tekrar dene.");
}).then(function(){ sayfalariOncedenCiz(0); });
},{timeout:4000});

function seruvenAc(){
seruvenKoduYukle().then(function(){ yenilemeBitti("seruven"); seruvenSayfasi(); }).catch(function(e){
console.error(e);
kodAcilmadi("seruven","Kelime Serüveni yüklenemedi. İnternet bağlantını kontrol et.");
});
}

/* Oyun ekranı: Serüven seviyesinde kelime dağılımı yerine görev bilgisi (hedef kelimeler, avlanacak harfler, bombalar, gri taşlar) görünür */
function seruvenGorunumu(acik){
document.getElementById("wordDagilimBolumu").style.display=acik ? "none" : "";
document.getElementById("seruvenHedefBolumu").style.display=acik ? "" : "none";
if(!acik)document.getElementById("wordTargetLabel").innerHTML="KALAN KELİME";
}

/* Açılış ekranı (logo) kapanır; açılan sayfa ekrana oturunca reklam istenmeye başlar
   ve uygulamaya (APK) doğrudan haber verilir: Android'in logo ekranı o ana kadar kalır */
function yuklemeEkraniniKapat(){
document.getElementById("sessionCheckScreen").style.display="none";
cizimOturunca(function(){
if(window.konfetiCizildi)return;
window.konfetiCizildi=true;
if(window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KonfetiAcilis)Capacitor.Plugins.KonfetiAcilis.hazir();
yapayReklamBaslat();
acilisSonrasi.splice(0).forEach(function(f){ f(); });
});
}

/* Telefonu yoran yüklemeler (Firebase, düello/turnuva kodu, sözlük) sayfa ekrana oturduktan sonra başlar */
const acilisSonrasi=[];
function acilistanSonra(f){
if(window.konfetiCizildi)f();
else acilisSonrasi.push(f);
}

/* Ekran kareleri düzenli akana kadar bekler (art arda 5 kare, her biri 25 ms'den kısa): telefon sayfayı boyamayı yetiştirmiş olur.
   En fazla 1 saniye bekler. */
function cizimOturunca(fn){
let bas=performance.now(), once=bas, duzgun=0;
requestAnimationFrame(function kare(t){
duzgun=(t-once<25) ? duzgun+1 : 0;
once=t;
if(duzgun>=5 || t-bas>=1000){ fn(); return; }
requestAnimationFrame(kare);
});
}

/* APK: uygulamanın logo katmanı kalkınca uygulama bunu çağırır; açılışta bekletilen ana sayfa konfetisi o zaman başlar */
let acilisKonfetisiBekliyor=false;
window.acilisBitti=function(){
window.acilisBitti=null;
if(acilisKonfetisiBekliyor){ acilisKonfetisiBekliyor=false; burstHomeConfetti(); }
};

/* Firebase hazır değilken giriş düğmelerine basılırsa */
function firebaseBekleMetni(){
return firebaseHatali ? "Bağlantı kurulamadı. İnternet bağlantını kontrol edip uygulamayı yeniden aç." : "Bağlanıyor, birkaç saniye sonra tekrar dene.";
}

/* Telefonda kayıtlı profil varsa ana ekran Firebase'i ve sunucuyu beklemeden, son kaydedilen
   oyunlarla açılır. Son alınan giriş belgesi hâlâ geçerliyse sunucu da Firebase'le aynı anda istenir;
   cevabı gelince bilgiler güncellenir. Firebase oturumu bulamazsa tekrar giriş istenir. */
document.addEventListener("DOMContentLoaded",function(){

let uid=null,kayitli=null;
try{
uid=localStorage.getItem("konfetiSonGiris");
if(uid)kayitli=JSON.parse(localStorage.getItem("konfetiProfil_"+uid)||"null");
}catch(e){}

if(uid && kayitli){
sunucuDurumu=kayitliDurum();
yuklemeEkraniniKapat();
onLoginSuccess(uid,kayitli,true);
if(kayitliBelge())acilisIste().then(function(v){ acilisUygula(uid,v); }).catch(function(){});
}

// Düello/turnuva kodu ve Firebase: kayıtlı girişte ana sayfa ekrana oturduktan sonra yüklenir;
// kayıt yoksa hemen (giriş ekranı Firebase'i bekler)
if(uid && kayitli){
acilistanSonra(ekKodYukle);
acilistanSonra(firebaseYukle);
}
else{
ekKodYukle();
firebaseYukle();
}

});

let timer;
let time=120;
let turSuresi=120;     // turun toplam süresi (süre çubuğu buna göre dolar)
let seruvenOyunu=null; // Kelime Serüveni seviyesi oynanıyorsa: {kisim, seviye, hedefler, bulunan}
let score=0;
let resultRecorded=false;
let gameActive=false;
let gameEndTime=null;


let currentUser=null;
let currentUserFriends=[];


function showLoginForm(){

document.getElementById("registerForm").style.display="none";
document.getElementById("forgotPasswordForm").style.display="none";
document.getElementById("loginForm").style.display="block";

}


function showRegisterForm(){

document.getElementById("loginForm").style.display="none";
document.getElementById("forgotPasswordForm").style.display="none";
document.getElementById("registerForm").style.display="block";

}


function showForgotPasswordForm(){

document.getElementById("loginForm").style.display="none";
document.getElementById("registerForm").style.display="none";
document.getElementById("forgotEmail").value="";
document.getElementById("forgotError").innerHTML="";
document.getElementById("forgotError").style.color="";
document.getElementById("forgotPasswordForm").style.display="block";

}


function sendPasswordReset(){

let errorEl=document.getElementById("forgotError");

if(!firebaseReady){
errorEl.style.color="";
errorEl.innerHTML=firebaseBekleMetni();
return;
}

let email=document.getElementById("forgotEmail").value.trim();

if(!email){
errorEl.style.color="";
errorEl.innerHTML="Lütfen e-posta adresini gir.";
return;
}

errorEl.style.color="#27ae60";
errorEl.innerHTML="Gönderiliyor...";

withTimeout(auth.sendPasswordResetEmail(email),15000).then(function(){

errorEl.style.color="#27ae60";
errorEl.innerHTML="Sıfırlama bağlantısı e-postana gönderildi. Gelen kutunu (ve spam klasörünü) kontrol et.";

}).catch(function(e){

errorEl.style.color="";
errorEl.innerHTML=firebaseErrorMessage(e);

});

}


function firebaseErrorMessage(e){

let code=e.code || "";

if(code==="auth/email-already-in-use")return "Bu e-posta zaten kayıtlı. Giriş yapmayı dene.";
if(code==="auth/invalid-email")return "Geçersiz e-posta adresi.";
if(code==="auth/weak-password")return "Şifre en az 6 karakter olmalı.";
if(code==="auth/user-not-found" || code==="auth/wrong-password" || code==="auth/invalid-credential")return "E-posta veya şifre hatalı.";
if(code==="timeout")return "Bağlantı zaman aşımına uğradı. İnternetini kontrol et veya bu dosyayı bir web sitesi olarak barındırmayı dene.";

return "Bir hata oluştu: "+e.message;

}


function withTimeout(promise,ms){

return Promise.race([

promise,

new Promise(function(resolve,reject){
setTimeout(function(){
reject({code:"timeout",message:"Bağlantı zaman aşımına uğradı. İnternetini kontrol et."});
},ms);
})

]);

}



/* Kullanıcı adı: her dilde aynı kural (İngilizce küçük harf a-z, rakam, alt çizgi).
   Türkçe harfler kendiliğinden çevrilir; küçük harfe çevirme dilden bağımsız. Sunucudaki kullaniciAdiCevir ile aynı. */
const TURKCE_HARF_KARSILIGI={"ç":"c","ğ":"g","ı":"i","ö":"o","ş":"s","ü":"u"};
const KULLANICI_ADI_HARF_HATASI="Kullanıcı adında yalnızca İngilizce harfler (a-z), rakam ve alt çizgi (_) kullanılabilir.";

function kullaniciAdiCevir(ad){
return String(ad||"").trim().replace(/İ/g,"i").toLowerCase().replace(/[çğıöşü]/g,function(h){ return TURKCE_HARF_KARSILIGI[h]; });
}

function kullaniciAdiHarfleriUygun(ad){
return /^[a-z0-9_]*$/.test(ad);
}

function registerUser(){

let errorEl=document.getElementById("authError");

if(!firebaseReady){
errorEl.innerHTML=firebaseBekleMetni();
return;
}

let name=document.getElementById("regName").value.trim();
let email=document.getElementById("regEmail").value.trim();
let username=kullaniciAdiCevir(document.getElementById("regUsername").value);
let country=document.getElementById("regCountry").value;
let gameLang=document.getElementById("regGameLang").value;
let password=document.getElementById("regPassword").value;
let passwordConfirm=document.getElementById("regPasswordConfirm").value;

if(!name || !email || !username || !country || !password || !passwordConfirm){
errorEl.innerHTML="Lütfen tüm alanları doldurun.";
return;
}

if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
errorEl.innerHTML="Geçerli bir e-posta adresi girin.";
return;
}

if(username.length<3){
errorEl.innerHTML="Kullanıcı adı en az 3 karakter olmalı.";
return;
}

if(!kullaniciAdiHarfleriUygun(username)){
errorEl.innerHTML=KULLANICI_ADI_HARF_HATASI;
return;
}

if(password.length<6){
errorEl.innerHTML="Şifre en az 6 karakter olmalı.";
return;
}

if(password!==passwordConfirm){
errorEl.innerHTML="Şifreler eşleşmiyor.";
return;
}

errorEl.innerHTML="Kayıt oluşturuluyor...";

document.getElementById("registerBtn").disabled=true;

kayitSuruyor=true;

withTimeout(auth.createUserWithEmailAndPassword(email,password),15000).then(function(cred){

return sunucu("profil/olustur",{username:username,name:name,country:country,gameLang:gameLang}).then(function(){

kayitSuruyor=false;
return girisSonrasi();

}).catch(function(e){

// Profil oluşmadıysa Firebase hesabı da silinir; oyuncu aynı e-postayla tekrar deneyebilir
return cred.user.delete().catch(function(){}).then(function(){ throw e; });

});

}).catch(function(e){

kayitSuruyor=false;
document.getElementById("registerBtn").disabled=false;
errorEl.innerHTML=(e instanceof SunucuHatasi) ? hataMetni(e) : firebaseErrorMessage(e);

});

}


function loginUser(){

let errorEl=document.getElementById("loginError");

if(!firebaseReady){
errorEl.style.color="";
errorEl.innerHTML=firebaseBekleMetni();
return;
}

let email=document.getElementById("loginEmail").value.trim();
let password=document.getElementById("loginPassword").value;

if(!email || !password){
errorEl.style.color="";
errorEl.innerHTML="Lütfen e-posta ve şifreni gir.";
return;
}

errorEl.style.color="#27ae60";
errorEl.innerHTML="Giriş yapılıyor...";

document.getElementById("loginBtn").disabled=true;

// Giriş başarılı olunca açılışı oturum dinleyicisi yapar
withTimeout(auth.signInWithEmailAndPassword(email,password),15000).catch(function(e){

document.getElementById("loginBtn").disabled=false;
errorEl.style.color="";
errorEl.innerHTML=firebaseErrorMessage(e);

});

}


/* Firebase girişi tamam: sunucudan açılış bilgisi alınır.
   İnternet yoksa son kaydedilen profille devam edilir. */
/* Açılış isteği bir kez gönderilir; hızlı açılışta başlatılan istek Firebase gelince de kullanılır */
let acilisSozu=null;

function acilisIste(){
if(!acilisSozu){
acilisSozu=acilis().catch(function(e){
acilisSozu=null;
throw e;
});
}
return acilisSozu;
}

/* Sunucunun cevabı ekrana işlenir (aynı cevap iki kez işlenmez) */
function acilisUygula(uid,v){

if(sunucuDurumu===v || !v.profil || !currentUser || currentUser.uid!==uid)return;
sunucuDurumu=v;

try{
localStorage.setItem("konfetiProfil_"+uid,JSON.stringify(v.profil));
localStorage.setItem("konfetiSonGiris",uid);
}catch(e){}

kullaniciyiKur(uid,v.profil);
bildirimAnahtariKaydet();

}

/* Kayıtlı profille açılmış oturum kapatılır (Firebase oturum bulamadı ya da kullanıcı farklı) */
function erkenOturumuKapat(){
if(ekKodYuklendi)sohbetKapat();
currentUser=null;
sunucuDurumu=null;
acilisSozu=null;
hideAllScreens();
}

/* Firebase girişi tamam: sunucudan açılış bilgisi alınır.
   İnternet yoksa son kaydedilen profille devam edilir. */
async function girisSonrasi(){

let uid=auth.currentUser.uid;
let kayitliAnahtar="konfetiProfil_"+uid;

// Kayıtlı profille başka bir kullanıcı açılmışsa kapatılır
if(currentUser && !currentUser.isGuest && currentUser.uid!==uid)erkenOturumuKapat();

// Ana ekran kayıtlı profille önceden açıldıysa yalnızca bilgiler güncellenir
let erkenAcik=!!(currentUser && currentUser.uid===uid);

try{

let v;
try{ v=await acilisIste(); }
catch(e){
// Hızlı açılışta gönderilen eski belge kabul edilmediyse Firebase'in belgesiyle bir kez daha
if(e.kod!=="giris-gerekli")throw e;
try{ localStorage.removeItem("konfetiBelge"); }catch(err){}
v=await acilisIste();
}
yuklemeEkraniniKapat();

if(!v.profil){
// Kayıt yarıda kalmış: profil yok
if(erkenAcik)erkenOturumuKapat();
try{ localStorage.removeItem("konfetiSonGiris"); }catch(e){}
await auth.signOut();
document.getElementById("authScreen").style.display="block";
document.getElementById("loginError").innerHTML="Kaydın tamamlanmamış, lütfen yeniden üye ol.";
return;
}

if(erkenAcik){
acilisUygula(uid,v);
acilisSozu=null;
return;
}

sunucuDurumu=v;
try{
localStorage.setItem(kayitliAnahtar,JSON.stringify(v.profil));
localStorage.setItem("konfetiSonGiris",uid);
}catch(e){}
onLoginSuccess(uid,v.profil);
acilisSozu=null;

}
catch(e){

console.error("Açılış bilgisi alınamadı:",e);
yuklemeEkraniniKapat();
if(erkenAcik)return;

let kayitli=null;
try{ kayitli=JSON.parse(localStorage.getItem(kayitliAnahtar)||"null"); }catch(err){}

if(kayitli)onLoginSuccess(uid,kayitli);
else document.getElementById("authScreen").style.display="block";

document.getElementById("loginBtn").disabled=false;

}

}


/* erken: kayıtlı profille sunucuyu beklemeden açılış (canlı liste sunucu cevabından sonra başlar) */
function onLoginSuccess(uid,profile,erken){

kullaniciyiKur(uid,profile);

document.getElementById("authScreen").style.display="none";
document.getElementById("homeScreen").style.display="block";
document.body.classList.add("home-active");

setBottomNavActive("home");

// APK'da açılış logosu kalkmadan konfeti başlamaz (logonun arkasında boşa gider, boyamayı da yavaşlatır)
if(window.Capacitor && window.acilisBitti)acilisKonfetisiBekliyor=true;
else burstHomeConfetti();

// Bildirime basılarak açıldıysa Oyunlarım gösterilir
if(location.search.indexOf("oyunlarim")>=0){
history.replaceState(history.state,"",location.pathname);
if(!currentUser.isGuest)ekKodla(goToHistoryFromChallengeDone);
}

}

/* Kullanıcı bilgileri ve ana ekrandaki yazılar (açılışta ve sunucu cevabı gelince) */
function kullaniciyiKur(uid,profile){

profile=profile||{};

let isGuest=!uid;

currentUser={uid:uid,isGuest:isGuest,name:profile.name||"",username:profile.username||"",email:(!isGuest && auth && auth.currentUser) ? (auth.currentUser.email||"") : "",country:profile.country||null,avatarEmoji:profile.avatar||"👤",challengeCount:profile.challengeCount||0,challengeWins:profile.challengeWins||0,wordScoreSum:profile.wordScoreSum||0,wordScoreCount:profile.wordScoreCount||0,foundWordsCount:profile.foundWordsCount||0,usernameChangedAt:profile.usernameChangedAt||null};
currentUserFriends=(sunucuDurumu && sunucuDurumu.arkadaslik) ? sunucuDurumu.arkadaslik.arkadaslar.map(function(a){ return a.username; }) : [];

let firstName=isGuest ? "misafir" : ((profile.name||"").trim().split(/\s+/)[0]||"");

document.getElementById("welcomeText").innerHTML="Hoş geldin, "+firstName+" 👋";
document.getElementById("homeAvatarIcon").innerHTML=avatarHtml(currentUser.avatarEmoji);

renderHomeStats();

ekKodla(function(){
renderHomeChallengeListCarousel();
if(!isGuest)oyunListeleriniCiz();
});

}


function continueAsGuest(){

yuklemeEkraniniKapat();
onLoginSuccess(null,{});

}


function showMemberRequiredBanner(){

let html="";

html+="<div style=\"text-align:center;padding:6px 4px 2px 4px;\">";
html+="<div style=\"font-size:34px;margin-bottom:8px;\">⚠️</div>";
html+="<p style=\"font-size:16px;font-weight:800;color:#192a56;margin:0 0 16px 0;\">Üye girişi yapmanız gerekiyor</p>";
html+="<button class=\"menu-card new\" style=\"margin:0 auto 14px auto;\" onclick=\"goToSignupFromBanner()\">";
html+="<div class=\"menu-copy\" style=\"text-align:center;\"><b>Üye Ol</b></div>";
html+="</button>";
html+="<p style=\"font-size:12.5px;color:#57606f;line-height:1.5;margin:0;\">Üye girişi yaparak düello oyunlarına ve turnuvalara katılarak diğer kişilerle oynayabilir ve sohbet edebilirsin</p>";
html+="</div>";

openDetailModal(html);

}


function goToSignupFromBanner(){

hideDetailModal();

if(window.history.state && window.history.state.modal){
window.history.replaceState({app:true},"","");
}

hideAllScreens();
document.getElementById("authScreen").style.display="block";
showRegisterForm();

}


function requireMemberNav(el,callback){

if(currentUser && currentUser.isGuest){
showMemberRequiredBanner();
return;
}

requireOnlineNav(el,callback);

}


function burstHomeConfetti(){

launchMemConfetti("extra",false);
scheduleClcIntro();

}


let pendingChallenge={opponent:null,type:null};
let activeChallengeId=null;
let activeChallengeSide=null;
let activeChallengeGameIndex=null;
let returnToScreen=null;

const SCREEN_IDS=["homeScreen","seruvenScreen","sakinGaleriScreen","sakinTakvimScreen","sakinTumuScreen","seruvenSeviyeScreen","profileScreen","otherProfileScreen","friendsScreen","settingsScreen","infoScreen","challengeDetailScreen","challengeTypeScreen","rastgeleTurScreen","randomWaitScreen","challengeFriendScreen","challengeFormatScreen","challengeDoneScreen","historyScreen","tournamentDetailScreen","playArea","authScreen"];

let screenNavStack=[];
let suppressScreenPush=false;


const COUNTRY_LIST=[
{code:"TR",name:"Türkiye"},
{code:"DE",name:"Almanya"},
{code:"US",name:"Amerika Birleşik Devletleri"},
{code:"AZ",name:"Azerbaycan"},
{code:"BE",name:"Belçika"},
{code:"BG",name:"Bulgaristan"},
{code:"CA",name:"Kanada"},
{code:"CN",name:"Çin"},
{code:"DK",name:"Danimarka"},
{code:"EG",name:"Mısır"},
{code:"FI",name:"Finlandiya"},
{code:"FR",name:"Fransa"},
{code:"GE",name:"Gürcistan"},
{code:"GR",name:"Yunanistan"},
{code:"NL",name:"Hollanda"},
{code:"IN",name:"Hindistan"},
{code:"IQ",name:"Irak"},
{code:"IR",name:"İran"},
{code:"ES",name:"İspanya"},
{code:"SE",name:"İsveç"},
{code:"CH",name:"İsviçre"},
{code:"IT",name:"İtalya"},
{code:"JP",name:"Japonya"},
{code:"KZ",name:"Kazakistan"},
{code:"QA",name:"Katar"},
{code:"KE",name:"Kenya"},
{code:"KG",name:"Kırgızistan"},
{code:"KW",name:"Kuveyt"},
{code:"HU",name:"Macaristan"},
{code:"MD",name:"Moldova"},
{code:"NO",name:"Norveç"},
{code:"UZ",name:"Özbekistan"},
{code:"PK",name:"Pakistan"},
{code:"PL",name:"Polonya"},
{code:"PT",name:"Portekiz"},
{code:"RO",name:"Romanya"},
{code:"RU",name:"Rusya"},
{code:"SA",name:"Suudi Arabistan"},
{code:"RS",name:"Sırbistan"},
{code:"SY",name:"Suriye"},
{code:"TJ",name:"Tacikistan"},
{code:"TM",name:"Türkmenistan"},
{code:"UA",name:"Ukrayna"},
{code:"GB",name:"Birleşik Krallık"},
{code:"AE",name:"Birleşik Arap Emirlikleri"},
{code:"AU",name:"Avustralya"},
{code:"AT",name:"Avusturya"},
{code:"BA",name:"Bosna Hersek"},
{code:"BR",name:"Brezilya"},
{code:"CY",name:"Kıbrıs"},
{code:"CZ",name:"Çekya"},
{code:"AL",name:"Arnavutluk"},
{code:"MK",name:"Kuzey Makedonya"},
{code:"IE",name:"İrlanda"},
{code:"IL",name:"İsrail"},
{code:"JO",name:"Ürdün"},
{code:"KR",name:"Güney Kore"},
{code:"LB",name:"Lübnan"},
{code:"MA",name:"Fas"},
{code:"MX",name:"Meksika"},
{code:"MY",name:"Malezya"},
{code:"NZ",name:"Yeni Zelanda"},
{code:"SG",name:"Singapur"},
{code:"SK",name:"Slovakya"},
{code:"SI",name:"Slovenya"},
{code:"TN",name:"Tunus"},
{code:"ZA",name:"Güney Afrika"},
{code:"OTHER",name:"Diğer"},
{code:"XX",name:"Belirtmek istemiyorum"}
];

/* Bayrak: düz bayrak resmi (images/bayraklar, flag-icons, MIT). Emoji bayraklar Android'de dalgalı çiziliyor. */
function countryFlagHtml(code){

if(!code)return "";

if(code==="XX")return "🏳️";
if(code==="OTHER")return "🌐";

if(!/^[A-Z]{2}$/.test(code))return "";

return "<img class=\"bayrak\" src=\"images/bayraklar/"+code.toLowerCase()+".webp\" alt=\"\" decoding=\"async\">";

}


/* Kayıtta ülke seçilince oyun dili kendiliğinden seçilir (listede olmayan ülkeler İngilizce); oyuncu değiştirebilir.
   İsviçre Almanca, Belçika Felemenkçe (çoğunluk dili). Uygulama dili şimdilik yalnız Türkçe. */
const ULKE_OYUN_DILI={TR:"tr",CY:"tr",ES:"es",MX:"es",DE:"de",AT:"de",CH:"de",FR:"fr",IT:"it",PT:"pt",BR:"pt",NL:"nl",BE:"nl",PL:"pl"};
function kayitDilleriniSec(){
let ulke=document.getElementById("regCountry").value;
document.getElementById("regGameLang").value=ULKE_OYUN_DILI[ulke] || "en";
}

function getCountryName(code){

let found=COUNTRY_LIST.find(function(c){ return c.code===code; });
return found ? found.name : "";

}


(function populateCountrySelect(){

let sel=document.getElementById("regCountry");
if(!sel)return;

COUNTRY_LIST.forEach(function(c){
let opt=document.createElement("option");
opt.value=c.code;
opt.textContent=c.name;
sel.appendChild(opt);
});

})();


function recordGameEnd(finalScore){

gameActive=false;

stopWordTargetConfettiRain();

// Düello turu: kelime kaydı sunucuya gider, puanı sunucu onaylar
if(aktifMotor){
resultRecorded=true;
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
duelloTuruBitir(finalScore);
return;
}


resultRecorded=true;

}


/* Sayfa geçişi: yeni sayfa öncekinin üstüne alttan kayarak açılır.
   Önceki sayfanın kendisi kayma bitene kadar yerinde, akış dışında görünür kalır (kodun gözünde gizlidir: satır içi display:none).
   Ana sayfa dışındaki sayfaların zemini düz gri (CSS, .game'e verilir); kayarken kayan sayfaya da aynı zemin verilir (sayfa-zeminli),
   alttaki sayfanın kayan sayfanın arkasında kalan kısmını o örter. */
let sayfaAltTemizle=null;

function gorunenEkran(){
for(let i=0;i<SCREEN_IDS.length;i++){
let el=document.getElementById(SCREEN_IDS[i]);
if(el.style.display && el.style.display!=="none")return el;
}
return null;
}

function sayfayiAltaAl(el,ustte){
let game=document.querySelector(".game");
let ust=el.offsetTop,kaydirma=game.scrollTop;
el.style.setProperty("--alt-top",ust+"px");
el.style.setProperty("--alt-left",el.offsetLeft+"px");
el.style.setProperty("--alt-width",el.offsetWidth+"px");
el.style.setProperty("--alt-display",el.style.display||"block");
el.classList.add("sayfa-alt");
if(ustte)el.classList.add("sayfa-kapaniyor");
return {
el:el,
// Sayfa kaydırması değiştiyse ekranda aynı yerde kalsın
yerlestir:function(){ el.style.setProperty("--alt-top",(ust-kaydirma+game.scrollTop)+"px"); },
temizle:function(){
el.classList.remove("sayfa-alt","sayfa-kapaniyor");
["--alt-top","--alt-left","--alt-width","--alt-display"].forEach(function(d){ el.style.removeProperty(d); });
}
};
}

function sayfaAltindaBirak(){

if(sayfaAltTemizle){ sayfaAltTemizle(); sayfaAltTemizle=null; }
if(document.body.classList.contains("geri-gidiyor"))return;

let onceki=gorunenEkran();
if(!onceki || onceki.id==="playArea" || onceki.id==="authScreen")return;

let a=sayfayiAltaAl(onceki,false);
let yeni=null,bitti=false;
let bitir=function(e){
if(bitti || (e && e.target!==yeni))return;
bitti=true;
if(yeni){ yeni.removeEventListener("animationend",bitir); yeni.classList.remove("sayfa-zeminli"); }
a.temizle();
if(sayfaAltTemizle===bitir)sayfaAltTemizle=null;
};
sayfaAltTemizle=bitir;

let deneme=0;
let bekle=function(){
if(bitti)return;
yeni=gorunenEkran();
if(!yeni){
// Yeni sayfa biraz geç gösterilebilir (kod yükleniyor vb.)
if(++deneme<20){ requestAnimationFrame(bekle); return; }
bitir(); return;
}
if(!yeni.classList.contains("tam-sayfa") || yeni===onceki){ yeni=null; bitir(); return; }
a.yerlestir();
yeni.classList.add("sayfa-zeminli");
yeni.addEventListener("animationend",bitir);
setTimeout(function(){ bitir(); },450);
};
requestAnimationFrame(bekle);

}

function hideAllScreens(){

sayfaAltindaBirak();
document.querySelectorAll(".sayfa-sabit").forEach(function(e){ e.classList.remove("sayfa-sabit"); });

let playAreaEl=document.getElementById("playArea");

// Oyun ekranından çıkış: düello turunda bir kez süre durur; ikinci çıkışta süre işlemeye devam eder
if(playAreaEl && playAreaEl.style.display==="block" && aktifMotor && gameActive && !resultRecorded){
let m=aktifMotor;
duelloTuruCik().then(function(durdu){
if(durdu && aktifMotor===m){
clearInterval(timer);
gameActive=false;
aktifMotor=null;
activeChallengeId=null;
activeChallengeGameIndex=null;

}
});
}

// Biten oyunların bekleyen sonuçları ("Sonraki Oyun"a basılmadan oyun ekranından çıkıldı ya da gönderilemedi): hemen gider
if(playAreaEl && playAreaEl.style.display==="block" && bekleyenVar())bekleyenleriGonder();

// Kelime Serüveni seviyesinden çıkış: süre durur, seviye bırakılır
if(playAreaEl && playAreaEl.style.display==="block" && seruvenOyunu){
seruvenBirak();
}

if(!suppressScreenPush){

for(let i=0;i<SCREEN_IDS.length;i++){

let el=document.getElementById(SCREEN_IDS[i]);

if(el.style.display && el.style.display!=="none"){

let gameElForPush=document.querySelector(".game");
screenNavStack.push({id:SCREEN_IDS[i],display:el.style.display,scrollTop:gameElForPush?gameElForPush.scrollTop:0});
window.history.pushState({app:true},"","");

break;

}

}

}

// SCREEN_IDS'teki bütün sayfalar gizlenir (sonradan eklenen sayfa da)
SCREEN_IDS.forEach(function(id){ document.getElementById(id).style.display="none"; });
document.body.classList.remove("home-active");

// Ekrandan çıkınca düello sohbeti kapanır
if(ekKodYuklendi)sohbetKapat();

// İleri açılan her sayfa en üstten başlar (önceki sayfanın kaydırma yeri yukarıda kaydedildi; geri dönüşte o yer korunur)
if(!document.body.classList.contains("geri-gidiyor")){
document.querySelector(".game").scrollTop=0;
requestAnimationFrame(function(){
let yeni=gorunenEkran();
if(yeni)yeni.querySelectorAll("*").forEach(function(e){ if(e.scrollTop)e.scrollTop=0; });
});
}

}


/* Geri dönüş: önceki sayfa hemen altta açılır, kapanan sayfa onun üstünden aşağı kayarak gider.
   "geri-gidiyor" kayma bitince kalkar; yoksa önceki sayfa da alttan gelir. */
let geriSuruyor=false;
let geriBekleyen=[];

function geriAnimasyonu(devam){

if(geriSuruyor){
geriBekleyen.push(devam);
return;
}

let kapanan=null;
for(let i=0;i<SCREEN_IDS.length;i++){
let el=document.getElementById(SCREEN_IDS[i]);
if(el.style.display && el.style.display!=="none"){ kapanan=el; break; }
}

// Gizli Tablo oyunu da tam sayfa gibi aşağı kayar (galeri arkada sabit durur); öteki oyunlar değişmez
if(!kapanan || !(kapanan.classList.contains("tam-sayfa") || (kapanan.id==="playArea" && document.body.classList.contains("sakin-mod")))){
devam();
return;
}

geriSuruyor=true;
document.body.classList.add("geri-gidiyor");
if(sayfaAltTemizle){ sayfaAltTemizle(); sayfaAltTemizle=null; }

let k=sayfayiAltaAl(kapanan,true);
kapanan.classList.add("sayfa-zeminli");
devam();
k.yerlestir();
let acilan=gorunenEkran();
// Geri dönülen sayfa yeniden alttan gelmesin: açılış animasyonu sayfa gizlenene kadar kapalı kalır
if(acilan)acilan.classList.add("sayfa-sabit");

let bitti=false;
let bitir=function(e){
if(bitti || (e && e.target!==kapanan))return;
bitti=true;
kapanan.removeEventListener("animationend",bitir);
kapanan.classList.remove("sayfa-zeminli");
k.temizle();
requestAnimationFrame(function(){
requestAnimationFrame(function(){
document.body.classList.remove("geri-gidiyor");
geriSuruyor=false;
geriBekleyen.splice(0).forEach(function(f){ f(); });
});
});
};

kapanan.addEventListener("animationend",bitir);
// Animasyon çalışmazsa da sayfa bırakılır
setTimeout(function(){ bitir(); },450);

}


function setBottomNavActive(name){

document.querySelectorAll(".bn-item").forEach(function(el){
el.classList.remove("active");
});

let el=document.querySelector(".bn-"+name);
if(el)el.classList.add("active");

}


const SCREEN_PARENT_MAP={
historyScreen:"home",
profileScreen:"home",
friendsScreen:"home",
settingsScreen:"home",
infoScreen:"home",
seruvenScreen:"home",
tournamentDetailScreen:"home"
};

function syncBottomNavForScreen(screenId){

if(screenId==="homeScreen")setBottomNavActive("home");
else if(screenId==="historyScreen")setBottomNavActive("games");
else if(screenId==="tournamentDetailScreen")setBottomNavActive("tournament");
else if(screenId==="friendsScreen")setBottomNavActive("profile");
else{
document.querySelectorAll(".bn-item").forEach(function(el){
el.classList.remove("active");
});
}

}


function bottomNavBack(){

let currentScreenId=null;

for(let i=0;i<SCREEN_IDS.length;i++){
let el=document.getElementById(SCREEN_IDS[i]);
if(el.style.display && el.style.display!=="none"){
currentScreenId=SCREEN_IDS[i];
break;
}
}

if(currentScreenId==="homeScreen"){
window.close();
return;
}

let parent=SCREEN_PARENT_MAP[currentScreenId];

if(parent==="home"){
geriAnimasyonu(goHome);
return;
}

window.history.back();

}


function animatedNav(el,callback){

if(ekKodHatali)return kodAcilmadi("ek","Sayfa açılamadı, tekrar dene.");

el.classList.add("menu-card-pressed");

// Sayfa basılma efektiyle aynı anda açılır; düello/turnuva kodu henüz yüklenmediyse yüklenince açılır
ekKodla(callback);

setTimeout(function(){
el.classList.remove("menu-card-pressed");
},100);

}


let topNotifQueue=[];
let topNotifActive=[];
let topNotifPlaying=false;

function showTopNotification(text){

topNotifQueue.push(text);

if(topNotifQueue.length>10){
topNotifQueue.shift();
}

processTopNotifQueue();

}

function processTopNotifQueue(){

if(topNotifPlaying)return;
if(topNotifQueue.length===0)return;

topNotifPlaying=true;

let text=topNotifQueue.shift();

let container=document.getElementById("topNotifContainer");

if(!container){
topNotifPlaying=false;
return;
}

let banner=document.createElement("div");
banner.className="top-notif-banner";
banner.innerHTML=text;
container.appendChild(banner);

topNotifActive.push(banner);

if(topNotifActive.length>10){
let oldest=topNotifActive.shift();
if(oldest.parentNode){
oldest.parentNode.removeChild(oldest);
}
}

requestAnimationFrame(function(){
requestAnimationFrame(function(){
banner.classList.add("show");
});
});

setTimeout(function(){

banner.classList.remove("show");
banner.classList.add("hide");

setTimeout(function(){

if(banner.parentNode){
banner.parentNode.removeChild(banner);
}

let idx=topNotifActive.indexOf(banner);
if(idx>-1)topNotifActive.splice(idx,1);

},400);

},3500);

setTimeout(function(){
topNotifPlaying=false;
processTopNotifQueue();
},400);

}


function requireOnlineNav(el,callback){

if(!navigator.onLine){
showTopNotification("📡 İnternet bağlantısı olmadığı için devam edilemiyor.");
return;
}

animatedNav(el,callback);

}


function goHome(){

setBottomNavActive("home");

revealSessionToken++;

hideScoreBannerNow();
stopWordTargetConfettiRain();
stopAllSounds();
clearAllConfetti();

// Süren oyun (Kelime Serüveni) ana sayfaya dönünce kapanır
if(gameActive && !resultRecorded && !activeChallengeId){
time=0;
recordGameEnd(computeFinalWordScore(score,wordAchievable.length,wordShowListBonus));
clearInterval(timer);
}

if(!activeChallengeId){
activeChallengeId=null;
activeChallengeSide=null;
activeChallengeGameIndex=null;
}

hideAllScreens();

document.getElementById("homeScreen").style.display="block";
document.body.classList.add("home-active");

screenNavStack=[];

renderHomeStats();
ekKodla(function(){
updateChallengeBadge();
renderHomeChallengeListCarousel();
});

}


function goBackFromDetail(){
geriAnimasyonu(geriDon);
}

function geriDon(){

let dest=returnToScreen;
returnToScreen=null;

if(dest==="istekler"){
showHistory();
switchHistoryTab("challenges");
}
else if(dest==="ongoing"){
showHistory();
switchHistoryTab("ongoing");
}
else if(dest==="oyunlarim"){
showHistory();
}
else if(dest==="friends"){
showFriends();
}
else{
goHome();
}

}


let expandedTournamentDay={};
let lastRenderedTournament=null;


let activeTournamentRoundIndex=null;


let tournamentStatusData=null;


let activeTournamentChatId=null;

const TOURNAMENT_CHAT_COLORS=["#00d2ff","#ff6b6b","#ffd93d","#6bff8a","#c77dff","#ff9f43","#4ecdc4","#ff5da2","#a0e426","#7f9cf5"];
let tournamentChatUserColors={};
let tournamentChatColorIndex=0;


let pendingOpponentChoice=null;


function openChallengeType(){

hideAllScreens();
document.getElementById("challengeTypeScreen").style.display="block";

}

/* Rastgele Oyna: hangi oyun türüyle eşleşileceği seçilir (bekleyen istek varsa ekranda görünür) */
function openRastgeleTur(){

hideAllScreens();
document.getElementById("rastgeleTurScreen").style.display="block";
ekKodla(rastgeleEkraniCiz);

}

/* bicim: 1 (1 oyun), 3 (3 oyun), 0 (herhangi biri) */
function rastgeleDokun(bicim){
ekKodla(function(){ rastgeleSec(bicim); });
}


function openChallengeFriend(){

document.getElementById("challengeUsername").value="";
document.getElementById("challengeFriendError").innerHTML="";

hideAllScreens();
document.getElementById("challengeFriendScreen").style.display="block";

let listEl=document.getElementById("challengeFriendsList");

if(currentUserFriends.length===0){
listEl.innerHTML="<p>Henüz bir arkadaşın yok.</p>";
return;
}

// Arkadaşlar açılışta sunucudan avatarlarıyla gelir
let arkadaslar=(sunucuDurumu && sunucuDurumu.arkadaslik) ? sunucuDurumu.arkadaslik.arkadaslar : [];

listEl.innerHTML=arkadaslar.map(function(r){
return "<button class=\"menu-card white\" style=\"margin-top:8px;\" onclick=\"document.getElementById('challengeUsername').value='"+r.username+"';\"><div class=\"icon-circle\">"+avatarHtml(r.avatar)+"</div><div class=\"menu-copy\"><b>"+r.username+"</b></div><div class=\"arrow\">›</div></button>";
}).join("");

}


function confirmChallengeFriend(){

let username=kullaniciAdiCevir(document.getElementById("challengeUsername").value);

if(!username){

document.getElementById("challengeFriendError").innerHTML="Lütfen bir kullanıcı adı gir.";
return;

}

if(!kullaniciAdiHarfleriUygun(username)){

document.getElementById("challengeFriendError").innerHTML=KULLANICI_ADI_HARF_HATASI;
return;

}

if(username===currentUser.username){

document.getElementById("challengeFriendError").innerHTML="Kendine meydan okuyamazsın.";
return;

}

pendingChallenge={opponent:username,type:"friend"};

hideAllScreens();
document.getElementById("challengeFormatScreen").style.display="flex";

}


function challengeFromProfile(username,profileFrom){

if(username===currentUser.username){
alert("Kendine meydan okuyamazsın.");
return;
}

pendingOpponentChoice={type:"friend",opponent:username,profileFrom:profileFrom||null};

showModalChallengeStart();

}


function showModalChallengeStart(){

pendingChallenge={opponent:pendingOpponentChoice.opponent,type:pendingOpponentChoice.type};

openDetailModal("<p>Yükleniyor...</p>","challenge-modal");
showModalFormatPicker();

}


function modalBackCardHtml(onclickJs){

return "<button class=\"modal-back-btn\" onclick=\""+onclickJs+"\">‹ Geri</button>";

}


function modalFirstStepBack(){

if(pendingOpponentChoice && pendingOpponentChoice.profileFrom){
viewUserProfile(pendingOpponentChoice.opponent,pendingOpponentChoice.profileFrom);
}
else{
closeDetailModal();
}

}


function showModalFormatPicker(){

let html="";

html+="<p class=\"screen-title\" style=\"margin-top:0;\">Kaç oyunluk meydan okuma göndermek istersin?</p>";
html+="<button class=\"menu-card full-card new\" style=\"margin-top:16px;\" onclick=\"createChallenge(1,true)\"><div class=\"icon-circle\">1️⃣</div><div class=\"menu-copy\"><b>Tek Oyun</b><span>24 saat içinde oynanır</span></div><div class=\"arrow\">›</div></button>";
html+="<button class=\"menu-card full-card orange\" style=\"margin-top:14px;\" onclick=\"createChallenge(3,true)\"><div class=\"icon-circle\">3️⃣</div><div class=\"menu-copy\"><b>3 Oyun</b><span>48 saat içinde oynanır</span></div><div class=\"arrow\">›</div></button>";
html+=modalBackCardHtml("modalFirstStepBack()");

document.getElementById("detailModalContent").innerHTML=html;

}


let randomQueueUnsubscribe=null;


function buildChallengeListUserHtml(u){

return "<div class=\"oy-card\">"
+"<div class=\"oy-avatar-col\">"
+"<div class=\"oy-avatar-ring\" onclick=\"viewUserProfile('"+u.username+"','challengeList')\"><div class=\"oy-avatar\">"+avatarHtml(u.avatarEmoji)+"</div></div>"
+"<div class=\"oy-word-count\">"+(typeof u.successPct==="number" ? "%"+u.successPct : "–")+"</div>"
+"</div>"
+"<div class=\"oy-content\">"
+"<div class=\"oy-card-header\">"
+"<div class=\"oy-user-info\"><span class=\"oy-dal-bayrak\">"+countryFlagHtml(u.country)+"</span><span class=\"clickable-name oy-username\" onclick=\"viewUserProfile('"+u.username+"','challengeList')\">"+u.username+"</span>"+(u.madalya ? "<span class=\"oy-dal-madalya\">"+madalyaEmoji(u.madalya).trim()+"</span>" : "")+dilEtiketi(u.dil)+"</div>"
+"</div>"
+"<div class=\"oy-actions\">"
+"<button class=\"oy-btn oy-btn-view\" onclick=\"viewUserProfile('"+u.username+"','challengeList')\"><i class=\"fa-solid fa-eye\"></i> Görüntüle</button>"
+"<button class=\"oy-btn oy-btn-brown\" onclick=\"challengeFromProfile('"+u.username+"')\">⚔️ Meydan Oku</button>"
+"</div>"
+"</div>"
+"</div>";

}


function shuffleArray(arr){

let a=arr.slice();

for(let i=a.length-1;i>0;i--){
let j=Math.floor(Math.random()*(i+1));
let tmp=a[i];
a[i]=a[j];
a[j]=tmp;
}

return a;

}



/* Şimdilik: düello listesindeki oyuncuların profil resmi kendi resimleri yerine avatars klasöründeki resimlerden rastgele biri.
   Her açılışta yeniden seçilir; açık kaldığı sürece aynı kart aynı resimle görünür. */
let panel2Secilen={};
function panel2Avatari(anahtar){
if(!(anahtar in panel2Secilen)){
panel2Secilen[anahtar]="img:avatar-"+(1+Math.floor(Math.random()*AVATAR_IMAGE_COUNT));
}
return panel2Secilen[anahtar];
}

/* Şimdilik: ülke (bayrak) da listeden rastgele; aynı kural */
const PANEL2_ULKELER=["DE","GB","US","CA","BR","PT","IT","FR","PL","TR","ES","BE","NL"];
let panel2Ulke={};
function panel2Ulkesi(anahtar){
if(!(anahtar in panel2Ulke)){
panel2Ulke[anahtar]=PANEL2_ULKELER[Math.floor(Math.random()*PANEL2_ULKELER.length)];
}
return panel2Ulke[anahtar];
}

/* Panel2 kartlarında sığmayan kullanıcı adı ".." ile kısalır (CSS yalnız "…" koyabiliyor).
   Tam ad data-ad'da durur; ana sayfa görünür değilken ölçülemediği için ana sayfa boyu değişince yeniden çalışır. */
function clcAdlariKisalt(){
document.querySelectorAll("#homeClcScroll .clc-username").forEach(function(el){
let tam=el.getAttribute("data-ad");
if(tam===null){ tam=el.textContent; el.setAttribute("data-ad",tam); }
el.textContent=tam;
if(!el.clientWidth || el.scrollWidth<=el.clientWidth)return;
let alt=0,ust=tam.length;
while(alt<ust){
let orta=Math.ceil((alt+ust)/2);
el.textContent=tam.slice(0,orta)+"..";
if(el.scrollWidth<=el.clientWidth)alt=orta; else ust=orta-1;
}
el.textContent=tam.slice(0,alt)+"..";
});
}

/* Şimdilik: düello listesindeki oyuncuların madalyası da rastgele (%70 bronz, %25 gümüş, %5 altın); her açılışta yeniden seçilir */
let panel2SecilenMadalya={};
function panel2Madalyasi(username){
if(!(username in panel2SecilenMadalya)){
let r=Math.random();
panel2SecilenMadalya[username]=r<0.70 ? 1 : (r<0.95 ? 2 : 3);
}
return panel2SecilenMadalya[username];
}

function buildHomeClcCardHtml(u){

let flag=countryFlagHtml(u.country);

return "<div class=\"clc-card\" onclick=\"viewUserProfile('"+u.username+"','home')\">"
+"<div class=\"clc-avatar\">"+avatarHtml(u.avatarEmoji)+"</div>"
+"<div class=\"clc-username-wrap\">"+(flag ? "<span class=\"clc-flag\">"+flag+"</span>" : "")+"<span class=\"clc-username\">"+u.username+"</span>"+(u.madalya ? "<span class=\"clc-madalya\">"+madalyaEmoji(u.madalya).trim()+"</span>" : "")+"</div>"
+"</div>";

}


function updateHomeClcArrow(){

let scrollEl=document.getElementById("homeClcScroll");
let arrowEl=document.querySelector("#homeClcPanel .clc-scroll-arrow");

if(!scrollEl || !arrowEl)return;

let atEnd=scrollEl.scrollLeft+scrollEl.clientWidth>=scrollEl.scrollWidth-4;

arrowEl.classList.toggle("clc-arrow-hidden",atEnd);

}


/* Panel2 profil resmi animasyonu: ekranda görünen kartlar sırayla hafifçe parlar (yerinde, dönme/kayma yok) */
const CLC_PARLAMA=[{filter:"brightness(1)",transform:"scale(1)"},{filter:"brightness(1.35)",transform:"scale(1.02)"},{filter:"brightness(1)",transform:"scale(1)"}];
const CLC_PARLAMA_SURE={duration:1400,easing:"ease-in-out"};

let clcReviveLastIndex=-1;
let clcReviveTimer=null;
let clcIntroScheduled=false;
let clcIntroDone=false;

function clcScheduleNext(ms){
clearTimeout(clcReviveTimer);
clcReviveTimer=setTimeout(clcReviveNext,ms);
}

// Açılışta (konfeti yağmuru bitmek üzereyken) ilk 3 kartın profil resmi birlikte parlar; sadece bir kez
function clcIntroSpin(attempt){

if(clcIntroDone)return;

let scrollEl=document.getElementById("homeClcScroll");
let cards=scrollEl ? Array.prototype.slice.call(scrollEl.querySelectorAll(".clc-card")).slice(0,3) : [];

// Kartlar henüz yüklenmediyse kısa aralıklarla birkaç kez daha dene
if(!cards.length){
if(attempt<6){
setTimeout(function(){ clcIntroSpin(attempt+1); },500);
}
else{
clcIntroDone=true;
clcScheduleNext(20000);
}
return;
}

clcIntroDone=true;

let reduceMotion=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if(!reduceMotion){
cards.forEach(function(card){
let avatar=card.querySelector(".clc-avatar");
if(avatar && avatar.animate)avatar.animate(CLC_PARLAMA,CLC_PARLAMA_SURE);
});
}

clcReviveLastIndex=cards.length-1;

// Sonrasında 20 sn'de bir sıradaki kart parlar
clcScheduleNext(20000);

}

function scheduleClcIntro(){
if(clcIntroScheduled)return;
clcIntroScheduled=true;
// Konfeti parçaları 1,8 - 3,2 sn arası düşüyor; 2,6 sn civarı yağmur bitmek üzere
setTimeout(function(){ clcIntroSpin(0); },2600);
}

function clcReviveNext(){

// Varsayılan: 1 sn sonra tekrar dene (ana sayfa kapalıysa, uygulama arka plandaysa vb.)
let nextDelay=1000;

let homeEl=document.getElementById("homeScreen");
let scrollEl=document.getElementById("homeClcScroll");
let reduceMotion=window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if(homeEl && homeEl.style.display!=="none" && !document.hidden && scrollEl && !reduceMotion){

let box=scrollEl.getBoundingClientRect();
let cards=Array.prototype.slice.call(scrollEl.querySelectorAll(".clc-card"));

// Sadece ekranda tam görünen kartlar
let visible=[];
cards.forEach(function(card,idx){
let r=card.getBoundingClientRect();
if(r.width>0 && r.left>=box.left-2 && r.right<=box.right+2)visible.push(idx);
});

if(visible.length){

let nextIdx=visible.find(function(idx){ return idx>clcReviveLastIndex; });
if(nextIdx===undefined)nextIdx=visible[0];

let avatar=cards[nextIdx].querySelector(".clc-avatar");

if(avatar && avatar.animate){

clcReviveLastIndex=nextIdx;

avatar.animate(CLC_PARLAMA,CLC_PARLAMA_SURE);

// Sıradaki kart 20 sn sonra
nextDelay=20000;

}

}

}

clcScheduleNext(nextDelay);

}

// Açılış animasyonu hiç tetiklenmezse (ör. konfeti gösterilmediyse) döngü yine de başlasın
setTimeout(function(){
if(!clcIntroScheduled)clcScheduleNext(0);
},8000);


function homeClcScrollNext(){

let scrollEl=document.getElementById("homeClcScroll");

if(!scrollEl)return;

scrollEl.scrollBy({left:220,behavior:"smooth"});

}


function pauseHomeClcForModal(){}

function resumeHomeClcAfterModal(){}


function openChallengeComputer(){

pendingChallenge={opponent:"Bilgisayar",type:"computer"};

hideAllScreens();
document.getElementById("challengeFormatScreen").style.display="flex";

}



/* Düellonun sıradaki turunu oynatır (açık olan ve henüz oynamadığım ilk tur) */
function playChallenge(id){
if(waitForDictionary(playChallenge,this,arguments))return;

if(aktifMotor && aktifMotor.oyunId===id && gameActive && !resultRecorded && challengeRoundReady){

hideAllScreens();
document.getElementById("playArea").style.display="block";
document.getElementById("wordGameContent").style.display="block";
document.getElementById("wordNewGameBtn").style.display="none";
return;

}

hideAllScreens();
document.getElementById("playArea").style.display="block";
document.getElementById("wordGameContent").style.display="none";
document.getElementById("loading").style.display="flex";

// Düello: sıradaki oyunu sunucu seçer (tek istek). Önce gönderilmemiş sonuçlar gider (varsa).
if(typeof duelloKaydi==="function" && duelloKaydi(id)){
bekleyenleriGonderSonraBasla(id).then(function(){ return duelloOyunuHazirla(id); }).then(function(kalan){
activeChallengeId=id;
activeChallengeSide=null;
activeChallengeGameIndex=aktifMotor.idx;
newGame({motor:true,yeniTur:(kalan>=120 && aktifMotor.hamleler.length===0),resumeTime:kalan});
}).catch(function(e){
showTopNotification(hataMetni(e));
goHome();
});
return;
}

let kayitli=sunucuDurumu && sunucuDurumu.oyunlar[id];

(kayitli ? Promise.resolve(kayitli) : oyunAyrintisi(id)).then(function(d){

let ben=d.oyuncular.find(function(o){ return o.ben; });
let idx=-1;
for(let i=0;i<d.oyun.acikOyun;i++){
let t=ben.turlar.find(function(x){ return x.idx===i; });
if(!t || !t.bitti){ idx=i; break; }
}

if(idx===-1){
goHome();
return;
}

return bekleyenleriGonderSonraBasla(id).then(function(){ return duelloTuruHazirla(id,idx); }).then(function(kalan){

activeChallengeId=id;
activeChallengeSide=null;
activeChallengeGameIndex=idx;

newGame({motor:true,yeniTur:(kalan>=120 && aktifMotor.hamleler.length===0),resumeTime:kalan});

});

}).catch(function(e){

showTopNotification(hataMetni(e));
goHome();

});

}


function showChangePasswordForm(){

document.getElementById("currentPassword").value="";
document.getElementById("newPassword").value="";
document.getElementById("newPasswordConfirm").value="";
document.getElementById("changePasswordError").innerHTML="";
document.getElementById("changePasswordError").style.color="";

document.getElementById("changePasswordForm").style.display="block";

}


function hideChangePasswordForm(){

document.getElementById("changePasswordForm").style.display="none";

}


function changePassword(){

let errorEl=document.getElementById("changePasswordError");

let currentPassword=document.getElementById("currentPassword").value;
let newPassword=document.getElementById("newPassword").value;
let newPasswordConfirm=document.getElementById("newPasswordConfirm").value;

if(!currentPassword || !newPassword || !newPasswordConfirm){
errorEl.style.color="";
errorEl.innerHTML="Lütfen tüm alanları doldur.";
return;
}

if(newPassword.length<6){
errorEl.style.color="";
errorEl.innerHTML="Yeni şifre en az 6 karakter olmalı.";
return;
}

if(newPassword!==newPasswordConfirm){
errorEl.style.color="";
errorEl.innerHTML="Yeni şifreler eşleşmiyor.";
return;
}

if(!auth || !auth.currentUser){
errorEl.style.color="";
errorEl.innerHTML=firebaseBekleMetni();
return;
}

errorEl.style.color="#27ae60";
errorEl.innerHTML="Güncelleniyor...";

let user=auth.currentUser;
let credential=firebase.auth.EmailAuthProvider.credential(currentUser.email,currentPassword);

withTimeout(user.reauthenticateWithCredential(credential),15000).then(function(){

return user.updatePassword(newPassword);

}).then(function(){

errorEl.style.color="#27ae60";
errorEl.innerHTML="Şifren güncellendi.";

document.getElementById("currentPassword").value="";
document.getElementById("newPassword").value="";
document.getElementById("newPasswordConfirm").value="";

}).catch(function(e){

errorEl.style.color="";
errorEl.innerHTML=firebaseErrorMessage(e);

});

}


function showChangeUsernameForm(){

document.getElementById("newUsername").value="";
document.getElementById("changeUsernameError").innerHTML="";
document.getElementById("changeUsernameError").style.color="";

document.getElementById("changeUsernameForm").style.display="block";

}


function hideChangeUsernameForm(){

document.getElementById("changeUsernameForm").style.display="none";

}


function changeUsername(){

let errorEl=document.getElementById("changeUsernameError");

let newUsername=kullaniciAdiCevir(document.getElementById("newUsername").value);

if(!newUsername){
errorEl.style.color="";
errorEl.innerHTML="Lütfen bir kullanıcı adı gir.";
return;
}

if(newUsername.length<3){
errorEl.style.color="";
errorEl.innerHTML="Kullanıcı adı en az 3 karakter olmalı.";
return;
}

if(!kullaniciAdiHarfleriUygun(newUsername)){
errorEl.style.color="";
errorEl.innerHTML=KULLANICI_ADI_HARF_HATASI;
return;
}

if(newUsername===currentUser.username){
errorEl.style.color="";
errorEl.innerHTML="Bu zaten mevcut kullanıcı adın.";
return;
}

errorEl.style.color="#27ae60";
errorEl.innerHTML="Kontrol ediliyor...";

sunucu("profil/ad",{username:newUsername}).then(function(v){

currentUser.username=v.username;
document.getElementById("profileUsername").innerHTML=v.username;

errorEl.style.color="#27ae60";
errorEl.innerHTML="Kullanıcı adın güncellendi.";

document.getElementById("newUsername").value="";

}).catch(function(e){

errorEl.style.color="";
errorEl.innerHTML=hataMetni(e);

});

}


function logoutUser(){

if(!auth)return;
try{
localStorage.removeItem("konfetiSonGiris");
localStorage.removeItem("konfetiBelge");
}catch(e){}
acilisSozu=null;

bildirimAnahtariniSil().then(function(){
return auth.signOut();
}).then(function(){

if(ekKodYuklendi)sohbetKapat();


currentUser=null;
sunucuDurumu=null;

hideAllScreens();

document.getElementById("loginBtn").disabled=false;

screenNavStack=[];

document.getElementById("registerForm").style.display="none";
document.getElementById("loginForm").style.display="block";
document.getElementById("loginEmail").value="";
document.getElementById("loginPassword").value="";
document.getElementById("loginError").innerHTML="";

document.getElementById("authScreen").style.display="block";

}).catch(function(e){

console.error("Çıkış yapılamadı:",e);

});

}


const AVATAR_EMOJI_CHOICES=["👤","😀","😎","🤓","🥳","😺","🐶","🦊","🐼","🐨","🦁","🐯","🐸","🐵","🦄","🐙","🦋","🌟","🔥","⚡","🎮","🎨","🎧","⚽","🏀","🎯","🚀","👑","🍀","🌈","😁","😅","🤩","🥸","🤠","🥷","🧙","🧛","🧟","👻","👽","🤖","🎃","💀","😇","🙃","🤪","😜","🐱","🐭","🐹","🐰","🦝","🐻","🐷","🐮","🐔","🐧","🐦","🦉","🦇","🐺","🦓","🦒","🐘","🦏","🦛","🐴","🐝","🦖","🐬","🐳","🐊","🐢","🦂","🕷️","🦀","🐠","🦈","🍉","🍕","🍔","🌮","🍩","🍿","🎲","🃏","🏆","🥇","🛸","🛹","🎸","🥁","🎬"];

/* Resimli profil simgeleri: dosyalar avatars/ klasöründe (ad.webp).
   Sunucuda "img:ad" olarak kaydedilir. */
const AVATAR_IMAGE_COUNT=53;
const AVATAR_IMAGE_CHOICES=Array.from({length:AVATAR_IMAGE_COUNT},function(_,i){ return "avatar-"+(i+1); });

/* Kelime Serüveni madalyası: 0 yok, 1 bronz, 2 gümüş, 3 altın */
function madalyaEmoji(m){
return ["","🥉 ","🥈 ","🥇 "][m]||"";
}

function avatarHtml(v){

v=v||"👤";

if(typeof v==="string" && v.indexOf("img:")===0){
let name=v.slice(4).replace(/[^a-zA-Z0-9_-]/g,"");
// Artık olmayan eski resim numaraları (AVATAR_IMAGE_COUNT'tan büyük) varsayılan simgeyle gösterilir
let no=/^avatar-(\d+)$/.exec(name);
if(!no || +no[1]<1 || +no[1]>AVATAR_IMAGE_COUNT)return "👤";
return "<img class=\"av-img\" src=\"avatars/"+name+".webp\" alt=\"\" loading=\"lazy\" decoding=\"async\">";
}

return v;

}

function openAvatarPicker(){

let html="";

html+="<p class=\"screen-title\" style=\"margin-top:0;\">Profil Simgesi Seç</p>";
html+="<div style=\"display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:10px;\">";

AVATAR_IMAGE_CHOICES.forEach(function(name){

html+="<button onclick=\"selectAvatarEmoji('img:"+name+"')\" style=\"background:#f1f2f6;border:0;border-radius:12px;padding:6px;cursor:pointer;aspect-ratio:1;\">"+avatarHtml("img:"+name)+"</button>";

});

AVATAR_EMOJI_CHOICES.forEach(function(emoji){

html+="<button onclick=\"selectAvatarEmoji('"+emoji+"')\" style=\"font-size:28px;background:#f1f2f6;border:0;border-radius:12px;padding:10px 0;cursor:pointer;\">"+emoji+"</button>";

});

html+="</div>";

openDetailModal(html);

}


function selectAvatarEmoji(emoji){

sunucu("profil/avatar",{avatar:emoji}).then(function(){

currentUser.avatarEmoji=emoji;

let profileIconEl=document.getElementById("profileIcon");
if(profileIconEl)profileIconEl.innerHTML=avatarHtml(emoji);

let homeAvatarEl=document.getElementById("homeAvatarIcon");
if(homeAvatarEl)homeAvatarEl.innerHTML=avatarHtml(emoji);

hideDetailModal();

}).catch(function(e){

console.error("Profil simgesi güncellenemedi:",e);

});

}


function showProfile(){

hideAllScreens();
document.getElementById("profileScreen").style.display="block";
document.getElementById("changePasswordForm").style.display="none";

document.getElementById("profileName").innerHTML=currentUser.name;
document.getElementById("profileUsername").innerHTML=currentUser.username;
document.getElementById("profileCountry").innerHTML=currentUser.country ? (countryFlagHtml(currentUser.country)+" "+getCountryName(currentUser.country)) : "-";
document.getElementById("profileEmail").innerHTML=currentUser.email;
document.getElementById("profileIcon").innerHTML=avatarHtml(currentUser.avatarEmoji);
document.getElementById("profileGreetName").innerHTML=currentUser.username||currentUser.name;

if(currentUser.isGuest){

document.getElementById("profileStatsRealSection").style.display="none";
document.getElementById("profileGuestPrompt").style.display="flex";

}
else{

document.getElementById("profileStatsRealSection").style.display="block";
document.getElementById("profileGuestPrompt").style.display="none";

// İstatistikler sunucudan gelir (bütün oyunlar üzerinden)
let avgWordScore=currentUser.wordScoreCount ? Math.round(currentUser.wordScoreSum/currentUser.wordScoreCount) : 0;
let successPct=currentUser.challengeCount ? Math.round((currentUser.challengeWins/currentUser.challengeCount)*100) : 0;

document.getElementById("profileSuccessPct").innerHTML="%"+successPct;
document.getElementById("profileAvgScoreWord").innerHTML=avgWordScore;
document.getElementById("profileFoundWordsCount").innerHTML=currentUser.foundWordsCount||0;

}

}


function viewUserProfile(username,from){

let isFromChallengeList=(from==="home" || from==="challengeList");

// Düello listesinden açılınca bilgiler listeden gelir, sunucuya sorulmaz
// (gece listesinde kelime sayısı yoksa, yani eski listeyse, sunucuya sorulur)
if(isFromChallengeList && typeof acikOyuncular==="function"){
let u=acikOyuncular().find(function(k){ return k.username===username; });
if(u && typeof u.foundWords==="number"){
openDetailModal("","profile-modal");
profilPenceresiCiz({username:u.username,country:u.country,avatar:u.avatarEmoji,successPct:u.successPct,avgScoreWord:u.avgScore,foundWordsCount:u.foundWords},from);
return;
}
}

openDetailModal("<p>Yükleniyor...</p>","profile-modal");

sunucu("kullanici/getir",{username:username}).then(function(v){

let k=v.kullanici;
profilPenceresiCiz({
username:k.username,country:k.country,avatar:k.avatar,arkadaslik:k.arkadaslik,
successPct:k.challengeCount ? Math.round((k.challengeWins/k.challengeCount)*100) : 0,
avgScoreWord:k.wordScoreCount ? Math.round(k.wordScoreSum/k.wordScoreCount) : 0,
foundWordsCount:k.foundWordsCount||0
},from);

}).catch(function(e){

document.getElementById("detailModalContent").innerHTML="<p>"+hataMetni(e)+"</p>";

});

}

/* Profil penceresinin içi (bilgiler listeden ya da sunucudan) */
function profilPenceresiCiz(profile,from){

let isFromChallengeList=(from==="home" || from==="challengeList");
let isMe=profile.username===currentUser.username;

// Arkadaşlık düğmesi: arkadaşsa çıkar, istek geldiyse kabul et, istek gönderildiyse bekliyor, yoksa istek gönder
let friendCardHtml="";
if(!isFromChallengeList && !isMe){
let stil="margin-bottom:22px;width:160px;padding:1px 6px;min-height:42px;justify-self:center;justify-content:center;";
if(profile.arkadaslik==="arkadas"){
friendCardHtml="<div class=\"settings-card\" style=\"background:linear-gradient(105deg,#ee483d,#e8342b);"+stil+"\" onclick=\"removeFriend('"+profile.username+"')\"><div class=\"card-icon\" style=\"background:transparent;width:auto;margin-right:3px;\">💔</div><div class=\"card-content\" style=\"flex:none;\"><div class=\"card-title\" style=\"color:#fff;font-size:13px;\">Arkadaşlıktan Çıkar</div></div></div>";
}
else if(profile.arkadaslik==="istek-gonderildi"){
friendCardHtml="<div class=\"already-friend\">⏳ İstek gönderildi</div>";
}
else{
let yazi=profile.arkadaslik==="istek-geldi" ? "İsteği Kabul Et" : "Arkadaş Ekle";
friendCardHtml="<div class=\"settings-card\" style=\"background:linear-gradient(105deg,#35b233,#209c2b);"+stil+"\" onclick=\"addFriend('"+profile.username+"',this)\"><div class=\"card-icon\" style=\"background:transparent;width:auto;margin-right:3px;\">➕</div><div class=\"card-content\" style=\"flex:none;\"><div class=\"card-title\" style=\"color:#fff;font-size:13px;\">"+yazi+"</div></div></div>";
}
}
let hasSecondCard=friendCardHtml!=="";

let countryHtml=profile.country ? ("<div class=\"profile-info-row\"><div class=\"profile-info-icon\" style=\"background:#7c9cf5;\">🌍</div><div class=\"profile-info-label\">Ülke</div><div class=\"profile-info-value\">"+countryFlagHtml(profile.country)+" "+getCountryName(profile.country)+"</div></div>") : "";

document.getElementById("detailModalContent").innerHTML=
"<div style=\"text-align:center;\">"+
"<div class=\"profile-icon\" style=\"margin:10px auto 8px;width:70px;height:70px;font-size:36px;\">"+avatarHtml(profile.avatar)+"</div>"+
"</div>"+
"<div class=\"profile-info-card\" style=\"margin-top:8px;\">"+
"<div class=\"profile-info-row\"><div class=\"profile-info-icon\" style=\"background:#8b5cf6;\">👤</div><div class=\"profile-info-label\">Kullanıcı Adı</div><div class=\"profile-info-value\">"+profile.username+"</div></div>"+
countryHtml+
"<div class=\"profile-info-row\"><div class=\"profile-info-icon\" style=\"background:#22c55e;\">📈</div><div class=\"profile-info-label\">Başarı Yüzdesi</div><div class=\"profile-info-value\">%"+profile.successPct+"</div></div>"+
"<div class=\"profile-info-row\"><div class=\"profile-info-icon\" style=\"background:#e8342b;\">⭐</div><div class=\"profile-info-label\">Puan Ortalaması</div><div class=\"profile-info-value\">"+profile.avgScoreWord+"</div></div>"+
"<div class=\"profile-info-row\"><div class=\"profile-info-icon\" style=\"background:#eab308;\">🔤</div><div class=\"profile-info-label\">Bulunan Benzersiz Kelime Sayısı</div><div class=\"profile-info-value\">"+(profile.foundWordsCount||0)+"</div></div>"+
"</div>"+
"<div class=\"settings-info-section\" style=\"grid-template-columns:"+(hasSecondCard ? "1fr 1fr" : "1fr")+";margin-top:0;\" onclick=\"event.stopPropagation();\">"+
(isMe ? "" : "<div class=\"friends-card\" style=\"background:#16a34a;margin-bottom:22px;width:160px;padding:1px 6px;min-height:42px;justify-self:center;justify-content:center;padding-right:14px;\" onclick=\"challengeFromProfile('"+profile.username+"','"+(from||"profile")+"')\"><div class=\"card-icon\" style=\"background:transparent;width:auto;margin-right:1px;\">⚔️</div><div class=\"card-content\" style=\"flex:none;\"><div class=\"card-title\" style=\"color:#fff;font-size:13px;\">Meydan Oku</div></div></div>")+
friendCardHtml+
"</div>"+
// Başka oyuncunun profilinde şikâyet ve engelleme
(isMe || !currentUser || currentUser.isGuest ? "" : "<div style=\"display:flex;justify-content:center;gap:24px;margin-top:-8px;font-size:13px;\">"+
"<button style=\"background:none;color:#e74c3c;font-weight:700;padding:6px;\" onclick=\"profilSikayet('"+profile.username+"')\">Şikâyet et</button>"+
"<button style=\"background:none;color:#64748b;font-weight:700;padding:6px;\" onclick=\"profilEngelle('"+profile.username+"')\">Engelle</button></div>");

}


function showFriends(){

setBottomNavActive("profile");

hideAllScreens();
document.getElementById("friendsScreen").style.display="block";

renderFriendsList();

}


function showSettings(){

hideAllScreens();
document.getElementById("settingsScreen").style.display="block";
updateThemeToggleUI(document.body.classList.contains("dark-mode") ? "dark" : "light");
oyunDiliAyariniCiz();
duelloListesiAyariniCiz();
bildirimAyarlariniCiz();
document.getElementById("engelAyari").style.display=currentUser && !currentUser.isGuest ? "block" : "none";

}

/* Ayarlar: engellenen oyuncular, "Engeli kaldır" */
function engellenenleriAc(){
openDetailModal("<p>Yükleniyor...</p>");
sunucu("arkadas/engelliler").then(function(v){
let el=document.getElementById("detailModalContent");
el.innerHTML="<h3 style=\"margin:0 0 12px;\">Engellenenler</h3>"+(v.adlar.length ? "" : "<p>Engellediğin kimse yok.</p>");
v.adlar.forEach(function(ad){
let satir=document.createElement("div");
satir.style.cssText="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 0;border-top:1px solid #e2e8f0;";
satir.innerHTML="<b></b><button style=\"padding:6px 12px;border-radius:10px;background:#64748b;font-size:13px;\">Engeli kaldır</button>";
satir.firstChild.textContent=ad;
satir.lastChild.onclick=function(){
sunucu("arkadas/engelle",{username:ad,kaldir:true}).then(function(){ satir.remove(); }).catch(function(e){ showTopNotification(hataMetni(e)); });
};
el.appendChild(satir);
});
}).catch(function(e){
document.getElementById("detailModalContent").innerHTML="<p>"+hataMetni(e)+"</p>";
});
}

/* Küçük seçim menüsü (sohbet mesajı, şikâyet nedeni, kurallar, profil): ortada; dışına dokununca ya da seçince kapanır.
   yazi: üstte açıklama (yoksa yalnız seçenekler); secenekler: [[yazı, işlev]].
   Aynı anda yalnız bir menü açık olur (Android'de basılı tutunca hem zamanlayıcı hem sağ tık gelebiliyor: ikincisi açılmaz).
   Açılınca geçmişe bir kayıt eklenir: geri tuşu yalnız menüyü kapatır (kucukMenuGeri); başka yolla kapanınca o kayıt da
   geri alınır (kaydiGeriAl). */
let acikKucukMenu=null;
function kucukMenuGeri(){
if(!acikKucukMenu)return false;
acikKucukMenu.remove();
acikKucukMenu=null;
return true;
}
function kucukMenu(yazi,secenekler){
if(acikKucukMenu)return;
let perde=document.createElement("div");
let kapat=function(){
if(acikKucukMenu!==perde)return;
kucukMenuGeri();
kaydiGeriAl("kucukMenu");
};
perde.style.cssText="position:fixed;inset:0;z-index:100005;display:flex;align-items:center;justify-content:center;background:#0f172a73;";
let kutu=document.createElement("div");
kutu.style.cssText="width:min(80vw,calc(var(--k) * 300px));box-sizing:border-box;padding:calc(var(--k) * 8px);border-radius:calc(var(--k) * 14px);background:#fff;color:#1e293b;font-family:Arial,sans-serif;font-size:calc(var(--k) * 15px);display:flex;flex-direction:column;gap:calc(var(--k) * 2px);";
if(yazi){
let p=document.createElement("p");
p.style.cssText="margin:calc(var(--k) * 8px);line-height:1.4;";
p.textContent=yazi;
kutu.appendChild(p);
}
secenekler.forEach(function(s){
let b=document.createElement("button");
b.style.cssText="padding:calc(var(--k) * 12px);border-radius:calc(var(--k) * 10px);background:none;color:#1e293b;font-size:1em;font-weight:700;text-align:"+(yazi ? "center" : "left")+";";
b.textContent=s[0];
b.onclick=function(){ kapat(); s[1](); };
kutu.appendChild(b);
});
perde.onclick=function(e){ if(e.target===perde)kapat(); };
perde.appendChild(kutu);
document.body.appendChild(perde);
acikKucukMenu=perde;
window.history.pushState({app:true,kucukMenu:true},"","");
}

const SIKAYET_NEDENLERI=[["kufur","Küfür ya da hakaret"],["cinsel","Cinsel içerik"],["tehdit","Tehdit ya da taciz"],["reklam","Reklam"],["ad","Uygunsuz ad ya da resim"]];
function sikayetNedeni(devam){
kucukMenu("Neden şikâyet ediyorsun?",SIKAYET_NEDENLERI.map(function(n){ return [n[1],function(){ devam(n[0]); }]; }));
}

function panoyaKopyala(metin){
let tamam=function(){ showTopNotification("Kopyalandı"); };
let eskiYol=function(){
let alan=document.createElement("textarea");
alan.value=metin;
document.body.appendChild(alan);
alan.select();
document.execCommand("copy");
alan.remove();
tamam();
};
if(navigator.clipboard && navigator.clipboard.writeText)navigator.clipboard.writeText(metin).then(tamam,eskiYol);
else eskiYol();
}

/* Profilden (mesajsız) şikâyet ve engelleme */
function profilSikayet(ad){
sikayetNedeni(function(neden){
sunucu("profil/sikayet",{username:ad,neden:neden}).then(function(){ showTopNotification("Şikâyetin iletildi"); }).catch(function(e){ showTopNotification(hataMetni(e)); });
});
}
function profilEngelle(ad){
if(!confirm(ad+" engellensin mi? Mesajlarını artık görmezsin."))return;
sunucu("arkadas/engelle",{username:ad}).then(function(){
if(currentUserFriends)currentUserFriends=currentUserFriends.filter(function(f){ return f!==ad; });
showTopNotification(ad+" engellendi");
}).catch(function(e){ showTopNotification(hataMetni(e)); });
}


/* Ayarlar: oyun dili (taşlar, sözlük, turnuvalar, Kelime Serüveni ilerlemesi); yalnız üyeler */
function oyunDiliAyariniCiz(){
let p=sunucuDurumu && sunucuDurumu.profil;
let goster=!!(p && currentUser && !currentUser.isGuest);
document.getElementById("oyunDiliAyari").style.display=goster ? "block" : "none";
if(!goster)return;
let tr2=turkce2();
Object.keys(window.KonfetiOyun.DILLER).forEach(function(d){
document.getElementById("oyunDili"+d.charAt(0).toUpperCase()+d.slice(1)+"Btn").classList.toggle("active",oyunDili()===d && !(d==="tr" && tr2));
});
document.getElementById("oyunDiliTr2Btn").classList.toggle("active",tr2);
}

/* dil "tr2": sunucuda oyun dili Türkçe, bu telefonda Türkçe 2 listesi */
function oyunDiliSec(dil){
let p=sunucuDurumu && sunucuDurumu.profil;
if(!p || !currentUser)return;
let tr2=dil==="tr2", hedef=tr2 ? "tr" : dil;
let listeyiYaz=function(){
try{
if(tr2)localStorage.setItem("konfetiTurkce2_"+currentUser.uid,"1");
else localStorage.removeItem("konfetiTurkce2_"+currentUser.uid);
}catch(e){}
oyunDiliAyariniCiz();
sozlukYukle(sozlukDili(oyunDili()));
};
if(oyunDili()===hedef){
if(tr2!==turkce2())listeyiYaz();
return;
}
sunucu("profil/oyun-dili",{dil:hedef}).then(function(v){
p.gameLang=v.gameLang;
durumKaydet(sunucuDurumu);
listeyiYaz();
}).catch(function(e){
showTopNotification(hataMetni(e));
});
}

/* Ayarlar: rastgele düello listesinde görünme (liste her gece yenilenir) */
function duelloListesiAyariniCiz(){
let p=sunucuDurumu && sunucuDurumu.profil;
let goster=!!(p && currentUser && !currentUser.isGuest);
document.getElementById("duelloListesiAyari").style.display=goster ? "block" : "none";
if(goster)document.getElementById("duelloListesiBtn").classList.toggle("active",p.duelOpen);
}


function showInfo(){

hideAllScreens();
document.getElementById("infoScreen").style.display="block";

}


/* Arkadaşlar ekranı: gelen istekler (kabul / reddet), arkadaşlar, gönderilen istekler */
function renderFriendsList(){

let list=document.getElementById("friendsList");
list.innerHTML="<p>Yükleniyor...</p>";

sunucu("arkadas/liste").then(function(v){

if(sunucuDurumu)sunucuDurumu.arkadaslik=v;
currentUserFriends=v.arkadaslar.map(function(a){ return a.username; });

let html="";

function kart(a,ek){
let h="<div class=\"oy-card\" style=\"cursor:pointer;\" onclick=\"viewUserProfile('"+a.username+"','friends')\">";
h+="<div class=\"oy-avatar\">"+avatarHtml(a.avatar)+"</div>";
h+="<div class=\"oy-content\">";
h+="<div class=\"oy-card-header\">";
h+="<div class=\"oy-user-info\" style=\"margin-left:5px;margin-top:2px;\">";
h+="<span class=\"oy-username\" style=\"position:relative;top:-1px;\">"+a.username+"</span>";
h+="<div class=\"friend-stats-row\">🏆 %"+a.basari+" <span class=\"friend-stats-sep\">|</span> 📊 <span style=\"position:relative;top:1px;\">"+a.ortalama+"</span></div>";
h+="</div>";
h+=ek||"";
h+="</div>";
h+="</div>";
h+="</div>";
return h;
}

if(v.gelen.length){
html+="<p class=\"screen-title\">Gelen İstekler</p>";
v.gelen.forEach(function(a){
html+=kart(a,"<div class=\"oy-actions\" onclick=\"event.stopPropagation();\"><button class=\"oy-btn-accept\" onclick=\"answerFriendRequest('"+a.username+"',true)\">Kabul</button><button class=\"oy-btn-decline\" onclick=\"answerFriendRequest('"+a.username+"',false)\">Reddet</button></div>");
});
}

if(v.arkadaslar.length){
if(v.gelen.length || v.giden.length)html+="<p class=\"screen-title\">Arkadaşlarım</p>";
v.arkadaslar.forEach(function(a){ html+=kart(a); });
}
else{
html+="<p>Henüz bir arkadaşın yok. Bir oyuncunun profilinden 'Arkadaş Ekle' diyerek istek gönderebilirsin.</p>";
}

if(v.giden.length){
html+="<p class=\"screen-title\">Gönderdiğim İstekler</p>";
v.giden.forEach(function(a){ html+=kart(a,"<div class=\"already-friend\">⏳ Bekliyor</div>"); });
}

list.innerHTML=html;

}).catch(function(e){

list.innerHTML="<p>"+hataMetni(e)+"</p>";

});

}


/* Arkadaşlık isteği gönderir; karşı taraf zaten istek gönderdiyse doğrudan arkadaş olunur */
function addFriend(username,btnEl){

sunucu("arkadas/istek",{username:username}).then(function(v){

if(v.durum==="arkadas" && !currentUserFriends.includes(username))currentUserFriends.push(username);
if(btnEl)btnEl.outerHTML=v.durum==="arkadas" ? "<div class=\"already-friend\">✓ Arkadaşın</div>" : "<div class=\"already-friend\">⏳ İstek gönderildi</div>";

}).catch(function(e){

showTopNotification(hataMetni(e));

});

}


function answerFriendRequest(username,kabul){

sunucu("arkadas/cevap",{username:username,kabul:kabul}).then(function(){

renderFriendsList();

}).catch(function(e){

showTopNotification(hataMetni(e));

});

}


function removeFriend(username){

if(!confirm(username+" adlı kullanıcıyı arkadaş listenden çıkarmak istediğine emin misin?")){
return;
}

let preservedReturn=returnToScreen;

sunucu("arkadas/sil",{username:username}).then(function(){

currentUserFriends=currentUserFriends.filter(function(f){ return f!==username; });
viewUserProfile(username,preservedReturn);

}).catch(function(e){

showTopNotification(hataMetni(e));

});

}


/* ===== DÜELLODAN YENİ TURNUVA OLUŞTURMA ===== */
// Düello olduğu gibi devam eder; ayrıca yeni bir turnuva oluşur.
// Turnuvada başta sadece oluşturan vardır; seçilen arkadaşa ve düellodaki rakibe davet gider.
let pendingDuelTournament={challengeId:null,format:2};


function goToHistoryFromChallengeDone(){

screenNavStack=[{id:"homeScreen",display:"block"}];

suppressScreenPush=true;
showHistory();
suppressScreenPush=false;

}


/* Oyunlarım sekmeleri ve Düelloya açık olanlar listesi alt menünün üst kenarına kadar uzar (sayfa açılınca ve ekran ölçüsü değişince) */
function listeYuksekligi(){

let game=document.querySelector(".game");
// Liste burada: işlev dosyanın başındaki ölçek kodundan da (bu satırlardan önce) çağrılır
[["historyScreen","historyTabsViewport"],["randomWaitScreen","challengeListUsersList"]].forEach(function(l){
let ekran=document.getElementById(l[0]);
if(!ekran || ekran.style.display!=="block")return;
let vp=document.getElementById(l[1]);
// Sayfanın içindeki yeri (kayma animasyonundan etkilenmez); alt sınır: sayfanın alt boşluğu (alt menü görünürken menünün boyu)
let ust=0;
for(let el=vp;el && el!==game;el=el.offsetParent)ust+=el.offsetTop;
let altBosluk=parseFloat(getComputedStyle(game).paddingBottom)||0;
vp.style.height=Math.max(0,game.clientHeight-altBosluk-ust)+"px";
});

}

function showHistory(){

setBottomNavActive("games");

hideAllScreens();
document.getElementById("historyScreen").style.display="block";
document.body.classList.add("home-active");

currentHistoryTab="ongoing";

let track=document.getElementById("historyTabsTrack");
track.classList.remove("animated");
track.style.transform="translateX(0%)";
void track.offsetWidth;
track.classList.add("animated");

document.getElementById("tabOngoingBtn").classList.add("active");
document.getElementById("tabGamesBtn").classList.remove("active");
document.getElementById("tabChallengesBtn").classList.remove("active");

listeYuksekligi();

// Üç liste tek çizimde (Oyunlar hemen, diğer ikisi boşta)
renderOngoingList();

}


let currentHistoryTab="ongoing";

let audioCtx=null;


function stopAllSounds(){

if(audioCtx){
try{
audioCtx.close();
}catch(e){}
audioCtx=null;
}

}


function clearAllConfetti(){

document.querySelectorAll(".mem-confetti").forEach(function(el){
el.remove();
});

}

const NEWGAME_SOUND_DURATION=1550;
const TARGET_ROLL_START_DELAY=1570;

function getAudioCtx(){

if(!audioCtx){
try{
audioCtx=new (window.AudioContext || window.webkitAudioContext)();
}catch(e){
return null;
}
}

if(audioCtx.state==="suspended"){
audioCtx.resume().catch(function(){});
}

return audioCtx;

}


function playTone(freq,duration,type,volume,delay){

let ctx=getAudioCtx();
if(!ctx)return;

try{

let startTime=ctx.currentTime+(delay||0);

let osc=ctx.createOscillator();
let gain=ctx.createGain();

osc.type=type||"sine";
osc.frequency.setValueAtTime(freq,startTime);

gain.gain.setValueAtTime(volume||0.225,startTime);
gain.gain.exponentialRampToValueAtTime(0.001,startTime+duration);

osc.connect(gain);
gain.connect(ctx.destination);

osc.start(startTime);
osc.stop(startTime+duration);

}catch(e){}

}


function playSuccessSound(){

playTone(523.25,0.12,"sine",0.45,0);
playTone(659.25,0.15,"sine",0.45,0.09);

}


function playErrorSound(){

playTone(220,0.13,"triangle",0.42,0);
playTone(150,0.22,"triangle",0.42,0.12);

}


function playAlreadyFoundSound(){

playTone(400,0.09,"triangle",0.3,0);
playTone(400,0.09,"triangle",0.3,0.11);

}


function playWinSound(){

playTone(523.25,0.13,"sine",0.54,0);
playTone(659.25,0.13,"sine",0.54,0.12);
playTone(783.99,0.13,"sine",0.54,0.24);
playTone(1046.5,0.3,"sine",0.54,0.36);

}


function playClickSoundBack(){

playTone(440,0.06,"sine",0.48,0);

}


function playClickSoundNewgame(){

playTone(392,0.09,"sine",0.12,0);
playTone(523.25,0.09,"sine",0.09,0);
playTone(523.25,0.09,"sine",0.12,0.08);
playTone(659.25,0.09,"sine",0.09,0.08);
playTone(659.25,0.09,"sine",0.12,0.17);
playTone(783.99,0.09,"sine",0.09,0.17);
playTone(523.25,0.08,"sine",0.105,0.27);
playTone(659.25,0.09,"sine",0.12,0.35);
playTone(783.99,0.09,"sine",0.09,0.35);
playTone(783.99,0.09,"sine",0.12,0.43);
playTone(987.77,0.09,"sine",0.09,0.43);
playTone(987.77,0.09,"sine",0.135,0.53);
playTone(1174.66,0.09,"sine",0.105,0.53);
playTone(783.99,0.08,"sine",0.105,0.63);
playTone(880,0.09,"sine",0.12,0.71);
playTone(1046.5,0.09,"sine",0.09,0.71);
playTone(987.77,0.09,"sine",0.12,0.80);
playTone(1174.66,0.09,"sine",0.09,0.80);
playTone(1046.5,0.10,"sine",0.135,0.90);
playTone(1318.51,0.10,"sine",0.105,0.90);
playTone(1174.66,0.09,"sine",0.12,1.01);
playTone(1396.91,0.09,"sine",0.09,1.01);
playTone(1318.51,0.4,"sine",0.195,1.12);
playTone(1567.98,0.4,"sine",0.15,1.12);

}


function computeFinalWordScore(rawScore,achievableCount,extraBonus){

extraBonus=extraBonus||0;

return Math.round(rawScore+extraBonus);

}


function animateFinalWordScoreCountUp(toValue,options){

options=options||{};

let title=options.title!==undefined ? options.title : "PUAN";
let showRating=options.showRating!==undefined ? options.showRating : true;
let screenCheckId=options.screenCheckId;
let callback=options.callback;

if(screenCheckId){
let screenEl=document.getElementById(screenCheckId);
if(!screenEl || screenEl.style.display!=="block" || screenEl.offsetParent===null){
if(callback)callback();
return;
}
}

let bannerEl=document.getElementById("wordScoreBanner");
let bannerTitleEl=document.getElementById("wordScoreBannerTitle");
let bannerValueEl=document.getElementById("wordScoreBannerValue");
let bannerRatingEl=document.getElementById("wordScoreBannerRating");
let wordScoreEl=document.getElementById("wordScoreValue");

bannerTitleEl.innerHTML=title;

let steps=Math.min(50,Math.max(toValue,1));
let duration=toValue>=900 ? 1200 : toValue>=700 ? 1000 : toValue>=500 ? 800 : 600;
let stepTime=duration/steps;
let count=0;
let lastValue=0;
let ratingInfo=getWordScoreRatingInfo(toValue);
let myScoreToken=gameSessionToken;
let animationComplete=false;

bannerValueEl.innerHTML=0;
bannerRatingEl.innerHTML="";
if(wordScoreEl){
wordScoreEl.innerHTML=0;
}

bannerEl.classList.add("score-visible");

function dismissBanner(){
bannerEl.classList.remove("score-visible");
document.removeEventListener("click",skipOrDismiss,true);
document.removeEventListener("touchstart",skipOrDismiss,true);
}

function pulseBanner(){
bannerEl.classList.remove("banner-pulse");
void bannerEl.offsetWidth;
bannerEl.classList.add("banner-pulse");
}

function finalizeDisplay(){

clearInterval(roll);

bannerValueEl.innerHTML=toValue;
if(wordScoreEl){
wordScoreEl.innerHTML=toValue;
}

if(showRating && ratingInfo.threshold!==null){
bannerRatingEl.innerHTML=ratingInfo.text;
}

playCountTickSound();

animationComplete=true;

setTimeout(function(){
dismissBanner();
},3000);

if(callback)callback();

}

let lastTouchTime=0;

function skipOrDismiss(e){

if(e.type==="touchstart"){
lastTouchTime=Date.now();
}
else if(Date.now()-lastTouchTime<600){
return;
}

if(animationComplete){
dismissBanner();
return;
}

let nextStage=[300,500,700,900].find(function(t){return t>lastValue && t<toValue;});

if(nextStage===undefined){
finalizeDisplay();
return;
}

count=Math.ceil(nextStage*steps/toValue)-1;
tick();

}

setTimeout(function(){
document.addEventListener("click",skipOrDismiss,true);
document.addEventListener("touchstart",skipOrDismiss,true);
},50);

function tick(){

if(myScoreToken!==gameSessionToken){
clearInterval(roll);
clearAllConfetti();
dismissBanner();
return;
}

count++;

let displayValue=count>=steps ? toValue : Math.round((toValue/steps)*count);

bannerValueEl.innerHTML=displayValue;
if(wordScoreEl){
wordScoreEl.innerHTML=displayValue;
}

if(showRating && ratingInfo.threshold!==null && displayValue>=ratingInfo.threshold){
bannerRatingEl.innerHTML=ratingInfo.text;
}

if(checkScoreMilestones(lastValue,displayValue)){
pulseBanner();
}

lastValue=displayValue;

if(count>=steps){

finalizeDisplay();

}
else{

if(count%8===0){
playCountTickSound();
}

}

}

let roll=setInterval(tick,stepTime);

}


function getWordScoreRatingInfo(finalValue){

if(finalValue>=900){
return {threshold:900,text:"Mükemmel 🤩"};
}
if(finalValue>=700){
return {threshold:700,text:"Çok iyi 🥳"};
}
if(finalValue>=500){
return {threshold:500,text:"İyi 😊"};
}
if(finalValue>=300){
return {threshold:300,text:"Fena değil 🙂"};
}

return {threshold:null,text:""};

}


function checkScoreMilestones(fromValue,toValue){

if(fromValue<900 && toValue>=900){
launchMemConfetti("extra");
return true;
}
else if(fromValue<700 && toValue>=700){
launchMemConfetti("large");
return true;
}
else if(fromValue<500 && toValue>=500){
launchMemConfetti();
return true;
}
else if(fromValue<300 && toValue>=300){
launchMemConfetti("small");
return true;
}

return false;

}


let profilKapatSayac=0;

function openDetailModal(html,boxClass){

pauseHomeClcForModal();

let boxEl=document.querySelector("#detailModalOverlay .detail-modal-box");
if(boxEl){
boxEl.classList.remove("profile-modal","challenge-modal");
if(boxClass)boxEl.classList.add(boxClass);
}

let overlayEl=document.getElementById("detailModalOverlay");
// Kapanma animasyonu sürerken yeniden açılırsa kapanma iptal edilir
if(overlayEl.classList.contains("kapaniyor")){
clearTimeout(profilKapanmaZamanlayici);
overlayEl.classList.remove("kapaniyor");
overlayEl.style.display="none";
}
let alreadyOpen=overlayEl.style.display==="flex";

// Oyuncu profili penceresi 3 kapanış animasyonundan biriyle kapanır, her biri 5 kez üst üste (CSS'te data-kapat)
if(boxEl && !alreadyOpen){
if(boxClass==="profile-modal")boxEl.dataset.kapat=Math.floor(profilKapatSayac++/5)%3+1;
else delete boxEl.dataset.kapat;
}

document.getElementById("detailModalContent").innerHTML=html;
overlayEl.style.display="flex";

// Pencere zaten açıksa (içerik değişiyorsa) yeni geçmiş kaydı ekleme; aksi halde geri tuşu fazladan kayıtlar yüzünden ekran değiştirebiliyor
if(!alreadyOpen){
window.history.pushState({modal:true},"","");
}

}


let profilKapanmaZamanlayici=null;

function hideDetailModal(){

// Oyuncu profili penceresi animasyonla kapanır (arka plan da yavaşça aydınlanır)
let overlayEl=document.getElementById("detailModalOverlay");
if(overlayEl.querySelector(".detail-modal-box").classList.contains("profile-modal") && overlayEl.style.display==="flex"){
if(overlayEl.classList.contains("kapaniyor"))return;
overlayEl.classList.add("kapaniyor");
profilKapanmaZamanlayici=setTimeout(function(){
overlayEl.classList.remove("kapaniyor");
pencereyiGizle();
},{"1":400,"2":250,"3":200}[overlayEl.querySelector(".detail-modal-box").dataset.kapat]||250);
return;
}

pencereyiGizle();

}

function pencereyiGizle(){

document.getElementById("detailModalOverlay").style.display="none";
document.getElementById("detailModalContent").innerHTML="";

resumeHomeClcAfterModal();


}


let ignoreNextModalPopstate=false;

/* Menü ya da pencere geri tuşu dışında bir yolla kapanınca açarken eklenen geçmiş kaydı (anahtar: kaydın işareti) geri alınır;
   bu geri alma alttaki sayfayı kapatmaz. Ardından yeni menü açılırsa (pushState) geri alma onun yerine eskisinin kaydını kaldırır. */
function kaydiGeriAl(anahtar){
if(!window.history.state || !window.history.state[anahtar])return;
ignoreNextModalPopstate=true;
window.history.back();
}

/* Pencereden başka ekrana geçerken: pencere kapanır, geçmişteki pencere kaydı geri alınmaz, uygulama kaydına çevrilir.
   (Geri alma ile yeni ekranın geçmiş kaydı aynı anda olunca telefonda geçmiş karışıp geri tuşu uygulamayı kapatabiliyor.) */
function pencereyiKapatGec(){
hideDetailModal();
if(window.history.state && window.history.state.modal)window.history.replaceState({app:true},"","");
}

function closeDetailModal(){

let hasModalHistory=!!(window.history.state && window.history.state.modal);

// Pencereyi hemen kapat; geçmişteki pencere kaydını da geri al (o geri alma ekran değiştirmesin)
hideDetailModal();

if(hasModalHistory){
ignoreNextModalPopstate=true;
window.history.back();
}

}


function hideScoreBannerNow(){

let bannerEl=document.getElementById("wordScoreBanner");
if(bannerEl){
bannerEl.classList.remove("score-visible");
}

}


function playCountTickSound(){

playTone(720,0.035,"sine",0.21,0);

}


function playChallengeSentSound(){

let ctx=getAudioCtx();
if(!ctx)return;

try{

let startTime=ctx.currentTime;
let duration=0.6;

let bufferSize=Math.floor(ctx.sampleRate*duration);
let buffer=ctx.createBuffer(1,bufferSize,ctx.sampleRate);
let data=buffer.getChannelData(0);

for(let i=0;i<bufferSize;i++){
data[i]=Math.random()*2-1;
}

let noise=ctx.createBufferSource();
noise.buffer=buffer;

let filter=ctx.createBiquadFilter();
filter.type="bandpass";
filter.Q.value=1.1;
filter.frequency.setValueAtTime(3200,startTime);
filter.frequency.exponentialRampToValueAtTime(180,startTime+duration);

let gain=ctx.createGain();
gain.gain.setValueAtTime(0.001,startTime);
gain.gain.exponentialRampToValueAtTime(0.55,startTime+0.09);
gain.gain.exponentialRampToValueAtTime(0.001,startTime+duration);

noise.connect(filter);
filter.connect(gain);
gain.connect(ctx.destination);

noise.start(startTime);
noise.stop(startTime+duration);

}catch(e){}

}


function playWarningSound(){

playTone(330,0.09,"sine",0.24,0);
playTone(247,0.11,"sine",0.24,0.09);

}


// Yumuşak karıştır sesi (sine, art arda dört nota): şimdilik Gizli Tablo'da çalar; öteki oyunlarda da kullanılabilir
const KARISTIR_SESI={notalar:[262,330,294,349],ara:0.055,uz:0.16,siddet:0.11,giris:0.008};

function playShuffleSound(){

playTone(300,0.05,"triangle",0.4725,0);
playTone(400,0.05,"triangle",0.4725,0.05);
playTone(500,0.05,"triangle",0.4725,0.10);
playTone(350,0.06,"triangle",0.4725,0.15);

}


function playUndoSound(){

playTone(500,0.08,"sine",0.27,0);
playTone(350,0.09,"sine",0.27,0.06);

}


const HISTORY_TAB_ORDER=["ongoing","games","challenges"];

function switchHistoryTab(tab){

currentHistoryTab=tab;

let ongoingBtn=document.getElementById("tabOngoingBtn");
let gamesBtn=document.getElementById("tabGamesBtn");
let challengesBtn=document.getElementById("tabChallengesBtn");

ongoingBtn.classList.remove("active");
gamesBtn.classList.remove("active");
challengesBtn.classList.remove("active");

let idx=HISTORY_TAB_ORDER.indexOf(tab);

let track=document.getElementById("historyTabsTrack");
track.classList.add("animated");
track.style.transform="translateX(-"+(idx*33.3333)+"%)";

if(tab==="ongoing"){
ongoingBtn.classList.add("active");
}
else if(tab==="games"){
gamesBtn.classList.add("active");
}
else{
challengesBtn.classList.add("active");
}

}


function renderHomeStats(){

surumDevral();

let statsRowEl=document.getElementById("homeStatsRow");
let guestRowEl=document.getElementById("homeGuestPromptRow");
let foundWordsEl=document.getElementById("homeFoundWordsCount");

if(foundWordsEl){
foundWordsEl.innerHTML=currentUser.isGuest ? "" : (currentUser.foundWordsCount||0);
}

if(currentUser.isGuest){
statsRowEl.style.display="none";
guestRowEl.style.display="flex";
return;
}

statsRowEl.style.display="flex";
guestRowEl.style.display="none";

let successPct=currentUser.challengeCount? Math.round((currentUser.challengeWins/currentUser.challengeCount)*100) : 0;
let avgScoreWord=currentUser.wordScoreCount? Math.round(currentUser.wordScoreSum/currentUser.wordScoreCount) : 0;

document.getElementById("successPct").innerHTML="%"+successPct;
document.getElementById("avgScoreWord").innerHTML=avgScoreWord;

}


/* ---------- Oyun dili ----------
   Oyun dili (taşlar, sözlük, turnuvalar) uygulama dilinden ayrıdır; üyede sunucudaki profilden gelir, misafirde Türkçe.
   Oynanan oyunun dili aktifDil'dir: düelloda ve turnuvada oyunun kendi dili, diğer oyunlarda oyuncunun oyun dili. */
function oyunDili(){
let p=sunucuDurumu && sunucuDurumu.profil;
return (p && p.gameLang) || "tr";
}

/* Türkçe 2 (deneme dili): her şeyde Türkçe (sunucuda oyun dili "tr"), yalnız kelime listesi ayrı (diller/tr2-kelimeler.js).
   Seçim bu telefonda, oyuncu başına saklanır. Turnuvada Türkçe listesi geçerlidir. */
function turkce2(){
try{ return !!(currentUser && oyunDili()==="tr" && localStorage.getItem("konfetiTurkce2_"+currentUser.uid)==="1"); }catch(e){ return false; }
}

// Kelime listesinin dili: Türkçe 2 oyuncusunda Türkçe yerine Türkçe 2 listesi
function sozlukDili(dil){
return dil==="tr" && turkce2() ? "tr2" : dil;
}

// Kayıtlarda görünen dil adı (Türkçe 2 bir oyun paketi değil, yalnız kelime listesi)
function sozlukDiliAdi(dil){
if(dil==="tr2")return "Türkçe 2";
let p=window.KonfetiOyun.DILLER[dil];
return p ? p.ad : dil;
}

let aktifDil="tr";

function aktifPaket(){
return window.KonfetiOyun.paket(aktifDil);
}

/* Oyuncunun oyun dili etiketi (TR, EN); dil bilinmiyorsa boş */
function dilEtiketi(dil){
let p=dil && window.KonfetiOyun && window.KonfetiOyun.DILLER[dil];
return p ? "<span class=\"dil-etiketi\">"+p.kisaAd+"</span>" : "";
}

/* Dil menüsü (turnuva sayfaları, Düelloya açık olanlar): "Hepsi", oyuncunun oyun dili, öteki diller. Seçim telefonda (anahtar);
   değişince islev (adı) çağrılır. dilSecimi: seçili dil ya da "" (Hepsi) */
function dilSecimi(anahtar){
let d=null;
try{ d=localStorage.getItem(anahtar); }catch(e){}
return window.KonfetiOyun.DILLER[d] ? d : "";
}
function dilMenusuHtml(anahtar,islev){
let D=window.KonfetiOyun.DILLER, ben=oyunDili(), secili=dilSecimi(anahtar);
let diller=[ben].concat(Object.keys(D).filter(function(d){ return d!==ben; }));
return "<select class=\"dil-menu\" onchange=\"dilMenusuDegisti('"+anahtar+"',this.value,"+islev+")\"><option value=\"\">Hepsi</option>"
+diller.map(function(d){ return "<option value=\""+d+"\""+(d===secili ? " selected" : "")+">"+D[d].ad+"</option>"; }).join("")+"</select>";
}
function dilMenusuDegisti(anahtar,deger,islev){
try{ localStorage.setItem(anahtar,deger); }catch(e){}
islev();
}

/* Kelime Serüveni ilerlemesi oyun dili başına (Türkçe kayıt eski adıyla kalır) */
function seruvenAnahtari(){
let d=oyunDili();
return d==="tr" ? "konfetiSeruven" : "konfetiSeruven_"+d;
}

let DICTIONARY = new Set();   // oynanan oyunun sözlüğü (has ve forEach; sözlük gelene kadar boş)
const SOZLUKLER={};           // yüklenen sözlükler (dil → sıralı metin üzerinde arama, KonfetiOyun.sozlukHazirla)
const SOZLUK_YUKLENIYOR={};
let dictionaryPendingAction=null;

/* Bellekte yalnız oyuncunun kelime listesi ve istenen dilin (başka dilde süren oyun için) sözlüğü kalır; ötekiler bırakılır.
   Bırakılan sözlüğü kullanan oyun açıksa, o oyun bitene kadar bellekte kalır. */
function sozlukleriBirak(dil){
for(let d in SOZLUKLER){
if(d!==dil && d!==sozlukDili(oyunDili())){ delete SOZLUKLER[d]; delete SOZLUK_YUKLENIYOR[d]; }
}
}

/* Sözlük (diller/<dil>-kelimeler.js) bir kez indirilir; inemezse 3 saniyede bir yeniden denenir */
function sozlukYukle(dil){
sozlukleriBirak(dil);
if(SOZLUKLER[dil])return Promise.resolve(SOZLUKLER[dil]);
if(!SOZLUK_YUKLENIYOR[dil]){
SOZLUK_YUKLENIYOR[dil]=new Promise(function(tamam){
(function dene(){
let s=document.createElement("script");
s.src="diller/"+dil+"-kelimeler.js";
s.onload=function hazir(){
if(!window.KonfetiOyun){ setTimeout(hazir,20); return; }   // oyun modülü henüz yüklenmediyse bekler
SOZLUKLER[dil]=window.KonfetiOyun.sozlukHazirla(self.KONFETI_SOZLUK[dil]);
delete self.KONFETI_SOZLUK[dil];
s.remove();   // betiğin kaynağı da bellekten bırakılabilsin
tamam(SOZLUKLER[dil]);
};
s.onerror=function(){
s.remove();
setTimeout(dene,3000);
};
document.body.appendChild(s);
})();
});
}
return SOZLUK_YUKLENIYOR[dil];
}

/* Sözlük henüz gelmediyse işlemi bekletir, gelince son istenen işlemi çalıştırır (dil verilmezse oyuncunun kelime listesi) */
function waitForDictionary(fn,ctx,args,dil){
dil=dil || sozlukDili(oyunDili());
if(SOZLUKLER[dil])return false;
dictionaryPendingAction=function(){ fn.apply(ctx,args); };
document.getElementById("dictionaryLoading").style.display="flex";
sozlukYukle(dil).then(function(){
document.getElementById("dictionaryLoading").style.display="none";
let action=dictionaryPendingAction;
dictionaryPendingAction=null;
if(action)action();
});
return true;
}

/* Oyun dilinin sözlüğü açılış bitince yüklenir; gelince bütün dillerin sözlükleri arka planda telefona indirilir
   (service worker önbelleği). Uygulamada (APK) sözlükler zaten içinde olduğu için indirilmez. */
acilistanSonra(function(){
sozlukYukle(sozlukDili(oyunDili())).then(function(){
if(window.Capacitor || !navigator.serviceWorker)return;
navigator.serviceWorker.ready.then(function(k){
if(k.active)k.active.postMessage({t:"sozlukler",diller:Object.keys(window.KonfetiOyun.DILLER)});
});
});
});


// Harf seçiminde tarayıcının güçlü üreteci (crypto) kullanılır
function letterRandom(){
let a=new Uint32Array(1);
crypto.getRandomValues(a);
return a[0]/4294967296;
}

function randomLifeForLetter(letter){
let entry=aktifPaket().harfTablosu[letter];
if(!entry)return Math.floor(letterRandom()*5)+1;
return Math.floor(letterRandom()*(entry.max-entry.min+1))+entry.min;
}

/* ===== TEST: harf kaydı (geçici) ===== */
let harfLastPick=null;
let harfLog=[];
try{ harfLog=JSON.parse(localStorage.getItem("konfetiHarfLog")||"[]"); }catch(e){ harfLog=[]; }

function harfBoardText(){
return wordTiles.map(function(t){ return t.letter+(t.life===Infinity||t.life==null ? "" : t.life); }).join(" ");
}

function harfDupText(){
let c={};
wordTiles.forEach(function(t){ if(t.letter!=='★')c[t.letter]=(c[t.letter]||0)+1; });
let d=Object.keys(c).filter(function(k){ return c[k]>=2; }).map(function(k){ return k+"×"+c[k]; });
return d.length ? "  ⚠️ TEKRAR: "+d.join(", ") : "";
}

function harfLogAdd(text){
let now=new Date();
let ts=("0"+now.getHours()).slice(-2)+":"+("0"+now.getMinutes()).slice(-2)+":"+("0"+now.getSeconds()).slice(-2);
harfLog.push(ts+"  "+text);
if(harfLog.length>500)harfLog=harfLog.slice(-500);
try{ localStorage.setItem("konfetiHarfLog",JSON.stringify(harfLog)); }catch(e){}
if(document.getElementById("harfLogPanel").style.display!=="none")renderHarfLog();
}

function renderHarfLog(){
let el=document.getElementById("harfLogText");
el.textContent=harfLog.length ? harfLog.join("\n") : "Henüz kayıt yok. Çetrefilli modda bir oyun oyna.";
el.scrollTop=el.scrollHeight;
}

function openHarfLog(){ document.getElementById("harfLogPanel").style.display="block"; renderHarfLog(); }
function closeHarfLog(){ document.getElementById("harfLogPanel").style.display="none"; }
function clearHarfLog(){ harfLog=[]; try{ localStorage.removeItem("konfetiHarfLog"); }catch(e){} renderHarfLog(); }
function copyHarfLog(){
// sondan başlayarak en yeni satırlar; yapıştırma sınırına takılmasın diye en fazla ~18.000 karakter
let lines=[],len=0;
for(let i=harfLog.length-1;i>=0;i--){
if(len+harfLog[i].length+1>18000)break;
lines.unshift(harfLog[i]); len+=harfLog[i].length+1;
}
let txt=lines.join("\n");
if(navigator.clipboard){ navigator.clipboard.writeText(txt).then(function(){ alert("Son "+lines.length+" satır kopyalandı (toplam "+harfLog.length+")."); },function(){ alert("Kopyalanamadı."); }); }
}


function pickWeightedLetter(allowedLetters){
let pool=allowedLetters || Object.keys(aktifPaket().harfTablosu);
let totalWeight=0;
pool.forEach(function(l){ totalWeight+=(aktifPaket().harfTablosu[l] ? aktifPaket().harfTablosu[l].freq : 1); });
let rawRandom=letterRandom();
let r=rawRandom*totalWeight;
harfLastPick={raw:rawRandom,r:r,total:totalWeight,poolSize:pool.length};
for(let i=0;i<pool.length;i++){
let w=(aktifPaket().harfTablosu[pool[i]] ? aktifPaket().harfTablosu[pool[i]].freq : 1);
if(r<w)return pool[i];
r-=w;
}
return pool[pool.length-1];
}

function shuffleArray(arr){
let a=arr.slice();
for(let i=a.length-1;i>0;i--){
let j=Math.floor(Math.random()*(i+1));
[a[i],a[j]]=[a[j],a[i]];
}
return a;
}

/* Joker her zaman sağ altta (8. yerde) durur. Karoların kendisi yer değiştirir;
   böylece her karonun id'si tahtadaki yerini göstermeye devam eder. */
function ensureJokerAtBottomRight(){

let jokerIdx=wordTiles.findIndex(function(t){ return t.letter==='★'; });

if(jokerIdx===-1 || jokerIdx===7)return null;

let a=wordTiles[7];
wordTiles[7]=wordTiles[jokerIdx];
wordTiles[jokerIdx]=a;

return {idA:wordTiles[7].id,idB:wordTiles[jokerIdx].id};

}


function computeAchievableWords(baseLetters,jokerCount){
let joker=(jokerCount===undefined) ? 1 : jokerCount;
let result=[];
let enAz=testOyunuMu() ? TEST_JOKER_EN_AZ : 5;   // kalan kelime sayısı test oyunlarında da kendi joker kuralıyla
DICTIONARY.forEach(w=>{
if(window.KonfetiOyun.kurulabilir(w,baseLetters,joker,enAz))result.push(w);
});
return result;
}

function drawWordLetters(){

let allLetters=Object.keys(aktifPaket().harfTablosu);
let consonants=allLetters.filter(function(l){ return !aktifPaket().sesliler.includes(l); });

let result=[];

for(let i=0;i<2;i++){
result.push(pickWeightedLetter(aktifPaket().sesliler));
}

for(let i=0;i<3;i++){
result.push(pickWeightedLetter(consonants));
}

for(let i=0;i<2;i++){
result.push(pickWeightedLetter(allLetters));
}

return shuffleArray(result);

}

function generateWordGameData(minAchievable){

let threshold=minAchievable||6;
let tries=0;
let baseLetters,achievable;

do{
baseLetters=drawWordLetters();
achievable=computeAchievableWords(baseLetters);
tries++;
} while(achievable.length<threshold && tries<25);

return {baseLetters:baseLetters,achievable:achievable};

}


let wordBaseLetters=[];
let wordAchievable=[];
let wordShowListBonusGiven=false;
let wordShowListBonus=0;
let wordTiles=[];
let wordSequence=[];
let wordHistory=[];
let wordFound=new Set();
let pendingJokerIndex=null;

// Test oyunlarında puan tablosu 2 (Çetrefilli testlerde motor da aynısını kullanır); öteki oyunlarda shared/oyun.js'teki tablo
const TEST_PUAN_TABLOSU={2:10,3:20,4:30,5:45,6:60,7:80,8:100};
function scoreForWord(word,usedJoker){

if(testOyunuMu())return TEST_PUAN_TABLOSU[word.length] || 0;
return window.KonfetiOyun.kelimePuani(word);

}


function animateLetterRoll(el,finalLetter,duration,callback){

let steps=8;
let stepTime=duration/steps;
let count=0;

let roll=setInterval(function(){

count++;

if(count>=steps){

clearInterval(roll);
el.innerHTML=finalLetter==='★' ? "★" : finalLetter;
if(callback)callback();

}
else{

let alfabe=aktifPaket().jokerAlfabesi;
let randLetter=alfabe[Math.floor(Math.random()*alfabe.length)];
el.innerHTML=randLetter;

}

},stepTime);

}


function animateWordTargetRoll(finalValue,duration,callback){

let targetEl=document.getElementById("wordTarget");
let steps=Math.min(Math.max(finalValue,1),30);
let stepTime=duration/steps;
let count=0;
let lastValue=0;
let myToken=revealSessionToken;

launchMemConfetti("small");

let roll=setInterval(function(){

if(myToken!==revealSessionToken){
clearInterval(roll);
clearAllConfetti();
return;
}

count++;

let current=Math.round((finalValue/steps)*count);

if(count>=steps){

clearInterval(roll);
targetEl.innerHTML=finalValue;
playCountTickSound();
checkWordCountMilestones(lastValue,finalValue);
if(callback)callback();

}
else{

targetEl.innerHTML=current;
playCountTickSound();
checkWordCountMilestones(lastValue,current);
lastValue=current;

}

},stepTime);

}


function checkWordCountMilestones(fromValue,toValue){

if((fromValue<150 && toValue>=150) || (fromValue<300 && toValue>=300)){
launchMemConfetti("small",false);
}

}


function animateWordInitialDeal(tiles,remainingCount,onAllDone){

let area=document.getElementById("wordCards");
area.innerHTML="";

let cardEls=[];

tiles.forEach(function(t,i){

let c=document.createElement("div");

c.className="card card-pop"+(t.letter==='★' ? " joker" : "");
c.dataset.id=t.id;
c.innerHTML="?";

if(t.letter==='★'){
c.onclick=function(){ tapWordTile(i); };
}
else{
c.addEventListener("pointerdown",function(e){ startWordTileDrag(e,i,c); });
}

area.appendChild(c);
cardEls.push(c);

});

cardEls.forEach(function(c,i){

setTimeout(function(){

if(wordRevealToken!==revealSessionToken)return;

animateLetterRoll(c,tiles[i].letter,450,function(){
c.innerHTML+="<span class=\"tile-life"+(tiles[i].life===1 ? " tile-life-critical" : "")+"\">"+tiles[i].life+"</span>";
});

},i*110);

});

setTimeout(function(){

if(wordRevealToken!==revealSessionToken)return;

// Kelime Serüveni'nde kalan kelime sayısı yerine bulunan hedefler görünür
if(seruvenOyunu)onAllDone();
else animateWordTargetRoll(remainingCount,1000,onAllDone);

},TARGET_ROLL_START_DELAY);

}


function startWordTimerTick(){

if(wordRevealToken!==revealSessionToken)return;

challengeRoundReady=true;

clearInterval(timer);

document.getElementById("wordLengthBreakdown").style.visibility="visible";
document.getElementById("wordMessage").style.visibility="visible";
renderWordLengthBreakdown();

if(seruvenOyunu){
document.getElementById("wordMessage").innerHTML=seruvenKuralMetni();
seruvenGorevCiz();
renderWordCards();
}
else{
document.getElementById("wordMessage").innerHTML="Harflerden kelime türetiniz!";
startWordTargetConfettiRain(wordAchievable.length);
}

// Kelime Serüveni: süre, kurallar ve hedef penceresi kapanınca başlar
if(seruvenOyunu && !seruvenOyunu.basladi){
seruvenBilgiGoster();
return;
}

gameEndTime=Date.now()+time*1000;

timer=setInterval(()=>{

if(wordRoundStartToken!==gameSessionToken){
clearInterval(timer);
return;
}

time=Math.max(0,Math.round((gameEndTime-Date.now())/1000));

document.getElementById("wordTimeValue").innerHTML=time;
let timeBarEl=document.getElementById("wordTimeBar");
if(timeBarEl){
let timePct=Math.max(0,Math.min(100,(time/turSuresi)*100));
timeBarEl.style.width=timePct+"%";
}

if(time<=90 && !seruvenOyunu){
document.getElementById("showWordsBtn").style.display="inline-block";
}

// Kelime Serüveni: zamanla olanlar (kaçan av, saniyeli bomba, yayılan gri)
if(seruvenOyunu)seruvenSaniye();

if(time<=0 && !resultRecorded){

clearInterval(timer);

if(seruvenOyunu){
seruvenBitti(false);
return;
}

let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);

document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";

animateFinalWordScoreCountUp(finalScore,{title:"Oyun Sonlandı 🎉",screenCheckId:"wordGameContent"});

recordGameEnd(finalScore);

}

},1000);

}


function startWordRound(presetData){

wordRoundStartToken=gameSessionToken;
wordRevealToken=revealSessionToken;
wordShowListBonusGiven=false;
wordShowListBonus=0;

document.getElementById("wordScoreBanner").classList.remove("score-visible");
document.getElementById("wordLengthBreakdown").style.visibility="hidden";
document.getElementById("wordMessage").style.visibility="hidden";

// Düello turu: tahta ortak kurallardan gelir
if(presetData && presetData.motor){
motorTuruGoster(presetData.yeniTur);
return;
}

let data=(presetData && presetData.seruven) ? seruvenTahtasi() : (presetData ? presetData : generateWordGameData());

wordBaseLetters=data.baseLetters;
wordAchievable=data.achievable;
wordHistory=[];
wordSequence=[];

let restoredProgress=presetData && presetData.progress;

wordFound=restoredProgress ? new Set(restoredProgress.found) : new Set();

document.getElementById("loading").style.display="none";
document.getElementById("wordGameContent").style.display="block";

playClickSoundNewgame();

// Oyun sonundaki düğme alanı yalnız düelloda "Sonraki Oyun" için açılır
duelloSonrakiGizle();
let seruvenBilgiEl=document.getElementById("seruvenBilgi");
if(seruvenBilgiEl)seruvenBilgiEl.remove();
document.getElementById("wordNewGameBtn").style.display="none";

if(restoredProgress){

wordFound=new Set(restoredProgress.found);
wordTiles=restoredProgress.tiles.map(function(t,i){
let letter=(typeof t==="string") ? t : t.letter;
let life=(typeof t==="string") ? (letter==='★' ? 9 : randomLifeForLetter(letter)) : t.life;
return {letter:letter,used:false,id:i,life:life};
});
score=restoredProgress.score || 0;

harfLogAdd("──── KAYITTAN DEVAM ────");
harfLogAdd("Yüklenen tahta: "+harfBoardText()+harfDupText());

// Çetrefilli'de tahta oyun içinde değiştiği için kelime listesi başlangıç harflerine değil, güncel tahtaya göre hesaplanır
{
wordBaseLetters=wordTiles.filter(function(t){ return t.letter!=='★'; }).map(function(t){ return t.letter; });
let restoredJokerCount=wordTiles.filter(function(t){ return t.letter==='★'; }).length;
let restoredAchievable=computeAchievableWords(wordBaseLetters,restoredJokerCount);
wordAchievable=Array.from(new Set([...restoredAchievable,...wordFound]));
}

renderWordCards();
updateWordTarget();

document.getElementById("wordScoreValue").innerHTML=score;
document.getElementById("wordMessage").innerHTML="Harflerden kelime türetiniz!";

startWordTimerTick();

}
else{

wordFound=new Set();

let order=shuffleArray([...wordBaseLetters,'★']);
wordTiles=order.map((l,i)=>({letter:l,used:false,id:i,life:(l==='★' ? 9 : randomLifeForLetter(l))}));
ensureJokerAtBottomRight();
if(seruvenOyunu)seruvenTahtaHazirla();

harfLogAdd("════ YENİ TUR"+(activeChallengeId ? " (düello)" : "")+" ════");
harfLogAdd("Başlangıç tahtası: "+harfBoardText()+harfDupText());

animateWordInitialDeal(wordTiles,wordAchievable.length,function(){

startWordTimerTick();

});

}

}


let wordDragSrcIndex=null;
let wordDragMoved=false;

function renderWordCards(){

let area=document.getElementById("wordCards");
area.innerHTML="";

wordTiles.forEach((t,i)=>{

let c=document.createElement("div");

c.className="card"+(t.letter==='★' ? " joker" : "")+(t.used ? " used" : "")+(seruvenOyunu ? seruvenTasSinifi(t) : "");
c.dataset.id=t.id;
// Turnuvada taş sunucudan henüz gelmediyse karo bir an boş görünür
c.innerHTML=(t.letter===null ? "·" : (t.letter==='★' ? "★" : t.letter))+"<span class=\"tile-life"+(t.life===1 ? " tile-life-critical" : "")+"\">"+(t.letter===null ? "" : t.life)+"</span>"+(seruvenOyunu ? seruvenTasEki(t) : "");

if(t.letter==='★'){
c.onclick=function(){ tapWordTile(i); };
}
else{
c.addEventListener("pointerdown",function(e){ startWordTileDrag(e,i,c); });
}

area.appendChild(c);

});

}


function startWordTileDrag(e,index,el){

if(resultRecorded)return;

wordDragSrcIndex=index;
wordDragMoved=false;

let startX=e.clientX;
let startY=e.clientY;

let canDrag=!wordTiles[index].used && wordTiles[index].letter!=='★';
let hoverEl=null;

if(canDrag){
el.setPointerCapture(e.pointerId);
el.style.zIndex=50;
}

function clearHover(){

if(hoverEl){
hoverEl.classList.remove("drag-hover");
hoverEl=null;
}

}

function onMove(ev){

return;

}

function onUp(ev){

el.removeEventListener("pointermove",onMove);
el.removeEventListener("pointerup",onUp);
el.removeEventListener("pointercancel",onCancel);

clearHover();

if(canDrag){

el.style.transition="";
el.style.transform="";
el.style.zIndex="";

}

tapWordTile(index);

wordDragSrcIndex=null;
wordDragMoved=false;

}

function onCancel(){

el.removeEventListener("pointermove",onMove);
el.removeEventListener("pointerup",onUp);
el.removeEventListener("pointercancel",onCancel);

clearHover();

if(canDrag){
el.style.transition="";
el.style.transform="";
el.style.zIndex="";
el.classList.remove("tile-swap-color");
}

wordDragSrcIndex=null;
wordDragMoved=false;

}

el.addEventListener("pointermove",onMove);
el.addEventListener("pointerup",onUp);
el.addEventListener("pointercancel",onCancel);

}


function updateWordTarget(){

if(seruvenOyunu){
seruvenGorevCiz();
return;
}

let remaining=wordAchievable.length-wordFound.size;

document.getElementById("wordTarget").innerHTML=remaining;

let targetBarEl=document.getElementById("wordTargetBar");
if(targetBarEl){
let pct=wordAchievable.length? Math.max(0,Math.min(100,(remaining/wordAchievable.length)*100)) : 100;
targetBarEl.style.width=pct+"%";
}

let breakdownEl=document.getElementById("wordLengthBreakdown");
if(breakdownEl.style.visibility==="visible"){
renderWordLengthBreakdown();
}

}


function flashWordLengthLine(length){

let line=document.querySelector('#wordLengthBreakdown .word-length-line[data-length="'+length+'"]');

if(!line)return;

line.classList.add("flash-found");

setTimeout(function(){
line.classList.remove("flash-found");
},450);

}


function triggerWordScoreEmojiBurst(wordLength){

let el=document.getElementById("wordScoreEmoji");
if(!el)return;

let scale=1.2+Math.max(0,wordLength-2)*0.15;

el.style.setProperty("--burst-scale",scale);

el.classList.remove("bursting");
void el.offsetWidth;
el.classList.add("bursting");

setTimeout(function(){
scatterFromScoreEmoji(scale);
},200);

}


function scatterFromScoreEmoji(scale){

let el=document.getElementById("wordScoreEmoji");
if(!el)return;

let rect=el.getBoundingClientRect();
let cx=rect.left+rect.width/2;
let cy=rect.top+rect.height/2;

let colors=["#e84118","#44bd32","#0984e3","#e67e22","#8e44ad","#0097e6"];
let count=Math.round(14+scale*8);

for(let i=0;i<count;i++){

let piece=document.createElement("div");
piece.className="mem-confetti scatter-burst";

piece.style.top=cy+"px";
piece.style.left=cx+"px";
piece.style.background=colors[Math.floor(Math.random()*colors.length)];
piece.style.width="9px";
piece.style.height="9px";
piece.style.borderRadius=Math.random()>0.5 ? "50%" : "2px";
piece.style.boxShadow="0 1px 3px rgba(0,0,0,0.35)";

let baseAngle=-Math.PI/4;
let spread=Math.PI/2.2;
let angle=baseAngle+(Math.random()-0.5)*spread;
let riseDistance=(40+Math.random()*50)*scale;

let peakX=Math.cos(angle)*riseDistance;
let peakY=Math.sin(angle)*riseDistance;

let fallDistance=(50+Math.random()*40)*scale;
let endX=peakX+(Math.random()-0.5)*30;
let endY=peakY+fallDistance;

piece.style.setProperty("--peak-x",peakX+"px");
piece.style.setProperty("--peak-y",peakY+"px");
piece.style.setProperty("--end-x",endX+"px");
piece.style.setProperty("--end-y",endY+"px");
piece.style.setProperty("--spin",(Math.random()>0.5?360:-360)+"deg");

document.body.appendChild(piece);

setTimeout(function(){ piece.remove(); },1450);

}

}


function renderWordLengthBreakdown(){

let el=document.getElementById("wordLengthBreakdown");

let totalCounts={};

wordAchievable.forEach(function(w){
totalCounts[w.length]=(totalCounts[w.length]||0)+1;
});

let remainingCounts={};

wordAchievable.forEach(function(w){
if(!wordFound.has(w)){
remainingCounts[w.length]=(remainingCounts[w.length]||0)+1;
}
});

let lengths=Object.keys(totalCounts).map(Number).sort(function(a,b){ return b-a; });

if(lengths.length===0){

el.innerHTML="Kelime yok!";

}
else{

el.innerHTML=lengths.map(function(len){
let count=remainingCounts[len]||0;
return "<div class=\"dist-row word-length-line\" data-length=\""+len+"\"><span class=\"label\">"+len+" harfli</span><span class=\"arrow\">→</span><span class=\"count\">"+count+" adet</span></div>";
}).join("");

}

}


function tapWordTile(i){

// Turnuvada taşı henüz gelmemiş karo seçilemez
if(resultRecorded || wordTiles[i].letter===null)return;

if(wordTiles[i].used){

wordTiles[i].used=false;
wordSequence=wordSequence.filter(function(s){ return s.index!==i; });
renderWordCards();
updateWordOperationText();
return;

}

if(wordTiles[i].letter==='★'){
pendingJokerIndex=i;
openJokerKeyboard();
return;
}

wordTiles[i].used=true;
wordSequence.push({index:i,value:wordTiles[i].letter,isJoker:false});
renderWordCards();
updateWordOperationText();

}


let jokerEnAz=5;   // jokerli kelimenin en az harf sayısı (Gizli Tablo'da 2)
// Kelime Serüveni'ndeki dört test oyunu (Test Oyunu, Test 2, Test 3, Test 4) şu an oynanıyor mu
function testOyunuMu(){
let b=document.body.classList;
return b.contains("test-oyunu") || b.contains("test2-oyunu") || b.contains("test3-oyunu") || b.contains("test4-oyunu");
}
// Test oyunlarında jokerli kelime 4 harften itibaren (Çetrefilli testlerde joker de bitmez: motor jokerSabit)
const TEST_JOKER_EN_AZ=4;
function jokerEnAzSimdi(){
return testOyunuMu() ? TEST_JOKER_EN_AZ : jokerEnAz;
}

function cancelJokerPick(){

document.getElementById("jokerModal").style.display="none";
pendingJokerIndex=null;

}


function openJokerKeyboard(){

let kb=document.getElementById("miniKeyboard");
kb.innerHTML="";

aktifPaket().jokerAlfabesi.forEach(letter=>{

let b=document.createElement("button");
b.className="mini-key";
b.innerHTML=letter;
b.onclick=()=>pickJokerLetter(letter);
kb.appendChild(b);

});

document.getElementById("jokerModal").style.display="flex";

}

function pickJokerLetter(letter){

wordTiles[pendingJokerIndex].used=true;
wordSequence.push({index:pendingJokerIndex,value:letter,isJoker:true});
document.getElementById("jokerModal").style.display="none";
renderWordCards();
updateWordOperationText();
pendingJokerIndex=null;

}

function updateWordOperationText(){

let box=document.getElementById("wordOperation");

if(wordSequence.length===0){
box.innerHTML="Harf seçiniz";
return;
}

box.innerHTML=wordSequence.map(s=>{
return s.isJoker ? "<span class=\"joker-letter\">"+s.value+"</span>" : s.value;
}).join("");

}

function wordUndo(){

if(wordSequence.length===0){
playWarningSound();
return;
}

playUndoSound();

wordSequence=[];
wordTiles.forEach(t=>t.used=false);
renderWordCards();
updateWordOperationText();

}

function shuffleWordTiles(){

if(resultRecorded)return;

playShuffleSound();

let oldRects={};
document.querySelectorAll("#wordCards .card").forEach(el=>{
oldRects[el.dataset.id]=el.getBoundingClientRect();
});

wordSequence=[];
wordHistory=[];
wordTiles.forEach(t=>t.used=false);
wordTiles=shuffleArray(wordTiles);
ensureJokerAtBottomRight();
renderWordCards();
updateWordOperationText();

document.querySelectorAll("#wordCards .card").forEach(el=>{

let oldRect=oldRects[el.dataset.id];
if(!oldRect)return;

let newRect=el.getBoundingClientRect();
let dx=oldRect.left-newRect.left;
let dy=oldRect.top-newRect.top;

el.style.setProperty("--dx",(dx/uiK)+"px");
el.style.setProperty("--dy",(dy/uiK)+"px");
el.classList.add("hop");

setTimeout(()=>{
el.classList.remove("hop");
el.style.removeProperty("--dx");
el.style.removeProperty("--dy");
},450);

});

}

function flashWordCards(indices,className,duration,stagger){

stagger=stagger || 0;

let cardEls=document.querySelectorAll("#wordCards .card");

indices.forEach((i,order)=>{

let el=cardEls[i];
if(!el)return;

let delay=order*stagger;

setTimeout(()=>{
if(!el)return;
el.classList.add(className);
},delay);

});

}

function flashWordOperation(className,duration){

let opBox=document.getElementById("wordOperation");
opBox.classList.add(className);

setTimeout(()=>opBox.classList.remove(className),duration);

}

function bumpWordScore(){

let el=document.getElementById("wordScoreValue");
el.classList.remove("score-bump");
void el.offsetWidth;
el.classList.add("score-bump");

}

function showWordFloatingPoints(pts){

let container=document.getElementById("wordScoreItem");
if(!container)return;

let el=document.createElement("div");
el.className="floatpoints";
el.innerHTML="+"+pts;
container.appendChild(el);

setTimeout(()=>el.remove(),1000);

}

function spawnWordConfetti(count){

let container=document.querySelector(".game");
if(!container)return;

for(let i=0;i<count;i++){

let el=document.createElement("div");
el.className="confetti-piece";
el.innerHTML="🎉";
el.style.left=(Math.random()*70+10)+"%";
el.style.animationDelay=(Math.random()*0.25)+"s";
container.appendChild(el);

setTimeout(()=>el.remove(),1600);

}

}

function showWordsList(){

if(!wordShowListBonusGiven){

wordShowListBonusGiven=true;
wordShowListBonus=2*time;

}

let remaining=wordAchievable.filter(function(w){ return !wordFound.has(w); });

remaining.sort(function(a,b){ return b.length-a.length; });

let foundList=Array.from(wordFound);
foundList.sort(function(a,b){ return b.length-a.length; });

let box=document.getElementById("wordsBox");

let html="";

if(remaining.length===0){
html+="Zaten tüm kelimeleri buldun!";
}
else{
html+="<b>Bulunabilecek kelimeler:</b><br>"+remaining.join(", ");
}

if(foundList.length>0){
html+="<br><br><b>Bulunan kelimeler:</b><br>"+foundList.join(", ");
}

box.innerHTML=html;

if(!resultRecorded){

clearInterval(timer);

time=0;

document.getElementById("wordTimeValue").innerHTML=0;
document.getElementById("wordTimeBar").style.width="0%";

let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);

document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";

animateFinalWordScoreCountUp(finalScore,{title:"Oyun Sonlandı 🎉",screenCheckId:"wordGameContent"});

recordGameEnd(finalScore);

}

document.getElementById("showWordsBtn").style.display="none";

}


function checkWord(){

if(resultRecorded)return;

// Sıradaki taşlar henüz hesaplanmadıysa bir an beklenir
if(aktifMotor && !aktifMotor.sira.yeterli()){
aktifMotor.sira.hazirla(8).then(checkWord);
return;
}

if(wordSequence.length===0){
playWarningSound();
return;
}

let guess=wordSequence.map(s=>s.value).join("");
let usedJoker=wordSequence.some(s=>s.isJoker);
let usedIndices=wordSequence.map(s=>s.index);

if(usedJoker && guess.length<jokerEnAzSimdi()){
document.getElementById("wordMessage").innerHTML="Joker sadece "+jokerEnAzSimdi()+" harf ve üzeri kelimelerde kullanılabilir.";
playErrorSound();
flashWordCards(usedIndices,"error",250);
flashWordOperation("error",250);
wordSequence=[];
wordTiles.forEach(t=>t.used=false);
setTimeout(function(){ renderWordCards(); updateWordOperationText(); },250);
return;
}

if(wordFound.has(guess)){
document.getElementById("wordMessage").innerHTML=guess+" zaten bulundu.";
playAlreadyFoundSound();
flashWordCards(usedIndices,"already-found",250);
flashWordOperation("already-found",250);
wordSequence=[];
wordTiles.forEach(t=>t.used=false);
setTimeout(function(){ renderWordCards(); updateWordOperationText(); },250);
return;
}

if(DICTIONARY.has(guess)){

wordFound.add(guess);
let pts=scoreForWord(guess,usedJoker);
score+=pts;
document.getElementById("wordScoreValue").innerHTML=score;
bumpWordScore();
showWordFloatingPoints(pts);
document.getElementById("wordMessage").innerHTML="🎉 "+guess+" buldun! +"+pts+" puan";
playSuccessSound();
flashWordCards(usedIndices,"success",256,44);
flashWordOperation("success",400);
updateWordTarget();
flashWordLengthLine(guess.length);
triggerWordScoreEmojiBurst(guess.length);

if(guess.length>=6){
spawnWordConfetti(10);
}

if(!(aktifMotor && aktifMotor.sunucuda) && !seruvenOyunu && wordAchievable.length && wordFound.size>=wordAchievable.length && !resultRecorded){

clearInterval(timer);

score+=1500;

let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);

document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";

playWinSound();

animateFinalWordScoreCountUp(finalScore,{title:"Oyun Sonlandı 🎉",screenCheckId:"wordGameContent"});

recordGameEnd(finalScore);

}

harfLogAdd("Kelime: "+guess);

if(seruvenOyunu)seruvenKelimeOncesi(usedIndices,guess);

let replacedIndices=[];
let decreasedIds=[];

if(aktifMotor){

decreasedIds=usedIndices.map(function(idx){ return wordTiles[idx].id; });
replacedIndices=motorKelimeYaz()||[];

wordBaseLetters=wordTiles.filter(function(t){ return t.letter!=='★'; }).map(function(t){ return t.letter; });
let motorJoker=wordTiles.filter(function(t){ return t.letter==='★'; }).length;
wordAchievable=Array.from(new Set([...computeAchievableWords(wordBaseLetters,motorJoker),...wordFound]));
updateWordTarget();

}
else usedIndices.forEach(function(idx){

let tile=wordTiles[idx];

tile.life--;

decreasedIds.push(tile.id);

if(tile.life<=0){

let otherLetters=wordTiles.filter(function(t,tIdx){ return tIdx!==idx && t.letter!=='★'; }).map(function(t){ return t.letter; });
let vowelsAfterRemoval=otherLetters.filter(function(l){ return aktifPaket().sesliler.includes(l); }).length;
let consonantsAfterRemoval=otherLetters.filter(function(l){ return !aktifPaket().sesliler.includes(l); }).length;

let jokerAlreadyExists=wordTiles.some(function(t,tIdx){ return t.letter==='★' && tIdx!==idx; });

let newLetter;
let harfReason;
let oldLetterForLog=tile.letter;
harfLastPick=null;

let harfTuru=(vowelsAfterRemoval<2) ? "sesli" : ((consonantsAfterRemoval<3) ? "sessiz" : "serbest");

// Kelime Serüveni – Hedef Kelimeler: gizli yardım (hedefin eksik harfi gelebilir)
let yardimHarfi=seruvenOyunu ? seruvenYardimHarfi(harfTuru,idx) : null;
if(yardimHarfi){
newLetter=yardimHarfi;
harfReason="serüven yardım";
}
else if(harfTuru==="sesli"){
newLetter=pickWeightedLetter(aktifPaket().sesliler);
harfReason="sesli zorunlu";
}
else if(harfTuru==="sessiz"){
newLetter=pickWeightedLetter(Object.keys(aktifPaket().harfTablosu).filter(function(l){ return !aktifPaket().sesliler.includes(l); }));
harfReason="sessiz zorunlu";
}
else if(!jokerAlreadyExists && letterRandom()<0.15){
newLetter='★';
harfReason="joker";
}
else{
newLetter=pickWeightedLetter(Object.keys(aktifPaket().harfTablosu));
harfReason="serbest";
}

tile.letter=newLetter;
tile.life=(newLetter==='★') ? 9 : randomLifeForLetter(newLetter);

harfLogAdd("   "+oldLetterForLog+" bitti → "+newLetter+tile.life+"  ["+harfReason+(harfLastPick ? ", sayı "+harfLastPick.raw.toFixed(4)+", r "+harfLastPick.r.toFixed(2)+"/"+harfLastPick.total : "")+"]");

replacedIndices.push(tile.id);

}

});

if(replacedIndices.length>0){

let swapInfo=ensureJokerAtBottomRight();
if(swapInfo){
replacedIndices.push(swapInfo.idA,swapInfo.idB);
}

wordBaseLetters=wordTiles.filter(function(t){ return t.letter!=='★'; }).map(function(t){ return t.letter; });
let currentJokerCount=wordTiles.filter(function(t){ return t.letter==='★'; }).length;
let recomputed=computeAchievableWords(wordBaseLetters,currentJokerCount);
wordAchievable=Array.from(new Set([...recomputed,...wordFound]));
updateWordTarget();

}

harfLogAdd("   Tahta: "+harfBoardText()+harfDupText());

if(seruvenOyunu)seruvenKelime(guess);

wordSequence=[];
wordTiles.forEach(t=>t.used=false);
setTimeout(function(){

renderWordCards();
updateWordOperationText();

replacedIndices.forEach(function(id){
let el=document.querySelector('#wordCards .card[data-id="'+id+'"]');
if(el)el.classList.add("new-letter-pop");
});

decreasedIds.forEach(function(id){
if(replacedIndices.includes(id))return;
let el=document.querySelector('#wordCards .card[data-id="'+id+'"] .tile-life');
if(el)el.classList.add("tile-life-drop");
});

},usedIndices.length*44+304);

}
else{

document.getElementById("wordMessage").innerHTML=guess+" geçerli bir kelime değil.";
playErrorSound();
flashWordCards(usedIndices,"error",250);
flashWordOperation("error",250);
wordSequence=[];
wordTiles.forEach(t=>t.used=false);
setTimeout(function(){ renderWordCards(); updateWordOperationText(); },250);

}

}


let wordConfettiRainInterval=null;


function startWordTargetConfettiRain(achievableCount){

stopWordTargetConfettiRain();

let piecesPerTick;

if(achievableCount<50){
piecesPerTick=2;
}
else if(achievableCount<100){
piecesPerTick=4;
}
else if(achievableCount<150){
piecesPerTick=6;
}
else if(achievableCount<200){
piecesPerTick=8;
}
else if(achievableCount<300){
piecesPerTick=11;
}
else{
piecesPerTick=15;
}

wordConfettiRainInterval=setInterval(function(){

if(resultRecorded){
stopWordTargetConfettiRain();
return;
}

let screenEl=document.getElementById("wordGameContent");
if(!screenEl || screenEl.style.display!=="block" || screenEl.offsetParent===null){
stopWordTargetConfettiRain();
return;
}

launchLocalConfettiLight("wordTarget",piecesPerTick);

},10000);

}


function stopWordTargetConfettiRain(){

if(wordConfettiRainInterval){
clearInterval(wordConfettiRainInterval);
wordConfettiRainInterval=null;
}

}


function launchLocalConfettiLight(elementId,pieceCount,options){

options=options||{};

let el=document.getElementById(elementId);
if(!el)return;

let rect=el.getBoundingClientRect();
let colors=["#e84118","#44bd32","#0984e3","#e67e22","#8e44ad","#0097e6"];

let widthScale=options.widthScale!==undefined ? options.widthScale : 1;
let usableWidth=rect.width*widthScale;
let leftOffset=rect.left+(rect.width-usableWidth)/2;

let minFall=options.minFall!==undefined ? options.minFall : 90;
let fallRange=options.fallRange!==undefined ? options.fallRange : 50;

for(let i=0;i<pieceCount;i++){

let c=document.createElement("div");
c.className="mem-confetti";

let color=colors[Math.floor(Math.random()*colors.length)];
c.style.background=color;

let startX=leftOffset+Math.random()*usableWidth;
let yOffset=options.yOffset!==undefined ? options.yOffset : 0;
let startY=rect.top-15-Math.random()*20+yOffset;

c.style.left=startX+"px";
c.style.top=startY+"px";

let fallDistance=minFall+Math.random()*fallRange;
let duration=2.0+Math.random()*0.3;

c.style.animationDuration=duration+"s";
c.style.setProperty("--fall",fallDistance+"px");
c.style.setProperty("--spin",(Math.random()>0.5?720:-720)+"deg");
c.style.borderRadius=Math.random()>0.5?"50%":"2px";
c.style.width="5px";
c.style.height="8px";
c.style.opacity="0.65";

document.body.appendChild(c);

setTimeout(function(){ c.remove(); },duration*1000+100);

}

}


function launchMemConfetti(size,shake){

shake=shake!==false;

let colors=["#e84118","#44bd32","#0984e3","#e67e22","#8e44ad","#0097e6"];
let count=size==="small" ? 35 : (size==="large" ? 90 : (size==="extra" ? 120 : 60));
let quick=size==="small";

for(let i=0;i<count;i++){

let c=document.createElement("div");
c.className="mem-confetti";

let color=colors[Math.floor(Math.random()*colors.length)];
c.style.background=color;
c.style.left=Math.random()*100+"vw";

let duration=quick ? (0.9+Math.random()*0.5) : (1.8+Math.random()*1.4);
c.style.animationDuration=duration+"s";
c.style.setProperty("--fall",(window.innerHeight+40)+"px");
c.style.setProperty("--spin",(Math.random()>0.5?720:-720)+"deg");

c.style.borderRadius=Math.random()>0.5?"50%":"2px";

if(size==="extra"){
c.style.width="10px";
c.style.height="16px";
}
else if(quick){
c.style.width="7px";
c.style.height="11px";
}

document.body.appendChild(c);

setTimeout(function(){ c.remove(); },duration*1000+100);

}

if(shake){
document.querySelector(".game").classList.remove("mem-win-shake");
void document.querySelector(".game").offsetWidth;
document.querySelector(".game").classList.add("mem-win-shake");
}

}


let userDocUnsubscribe=null;
let challengeSignalVersions={};


let gameSessionToken=0;
let challengeRoundReady=false;
let revealSessionToken=0;
let wordRoundStartToken=null;
let wordRevealToken=null;


function newGame(presetData){
let motorlu=!!(presetData && presetData.motor && aktifMotor);
// Test 3 dili ve listesi kendisi verir (ekli Türkçe denemesi); öteki oyunlar vermez
let dil=motorlu ? aktifMotor.dil : ((presetData && presetData.dil) || oyunDili());
let liste=motorlu ? (aktifMotor.liste || dil) : ((presetData && presetData.liste) || sozlukDili(dil));   // kelime listesi (Türkçe 2 ayrı liste)
if(waitForDictionary(newGame,this,arguments,liste))return;
aktifDil=dil;
DICTIONARY=SOZLUKLER[liste];

challengeRoundReady=false;

stopWordTargetConfettiRain();
stopAllSounds();
clearAllConfetti();

let existingBreakdown=document.getElementById("wordLengthBreakdown");
if(existingBreakdown)existingBreakdown.style.visibility="hidden";

let existingMessage=document.getElementById("wordMessage");
if(existingMessage)existingMessage.style.visibility="hidden";

// Önceki oyundan kalan Serüven kural penceresi yeni oyunun girişinde görünmesin (giriş boş ekranla başlar)
let eskiBilgi=document.getElementById("seruvenBilgi");
if(eskiBilgi)eskiBilgi.remove();

gameSessionToken++;
revealSessionToken++;
let mySessionToken=gameSessionToken;

clearInterval(timer);

turSuresi=(presetData && presetData.sure) ? presetData.sure : 120;
time=(presetData && presetData.resumeTime) ? presetData.resumeTime : turSuresi;
if(!(presetData && presetData.seruven))seruvenOyunu=null;
seruvenGorunumu(!!seruvenOyunu);
score=0;
resultRecorded=false;
gameActive=true;

let hemen=!!(presetData && presetData.hemen);   // yalnız Gizli Tablo verir: "Oyun hazırlanıyor" ekranı ve 600 ms bekleme yok
if(!hemen){
document.getElementById("wordGameContent").style.display="none";
document.getElementById("loading").style.display="flex";
}

document.getElementById("wordMessage").innerHTML="";
document.getElementById("wordOperation").innerHTML="Harf seçiniz";
document.getElementById("wordTarget").innerHTML="--";
document.getElementById("wordTargetBar").style.width="100%";
document.getElementById("wordScoreValue").innerHTML=0;
document.getElementById("wordTimeValue").innerHTML=time;
document.getElementById("wordTimeBar").style.width="100%";
document.getElementById("wordCards").innerHTML="";
document.getElementById("showWordsBtn").style.display="none";
document.getElementById("wordsBox").innerHTML="";

if(hemen){
startWordRound(presetData);
return;
}

setTimeout(()=>{

if(mySessionToken!==gameSessionToken)return;

startWordRound(presetData);

},600);

}


document.addEventListener("visibilitychange",function(){


if(document.visibilityState==="visible" && gameActive && !resultRecorded && gameEndTime){

time=Math.max(0,Math.round((gameEndTime-Date.now())/1000));

document.getElementById("wordTimeValue").innerHTML=time;
let timeBarEl=document.getElementById("wordTimeBar");
if(timeBarEl){
let timePct=Math.max(0,Math.min(100,(time/turSuresi)*100));
timeBarEl.style.width=timePct+"%";
}

if(time<=90 && !seruvenOyunu){
document.getElementById("showWordsBtn").style.display="inline-block";
}

// Kelime Serüveni: zamanla olanlar (kaçan av, saniyeli bomba, yayılan gri)
if(seruvenOyunu)seruvenSaniye();

if(time<=0){

if(wordRevealToken!==revealSessionToken){
clearInterval(timer);
return;
}

clearInterval(timer);

if(seruvenOyunu){
if(!resultRecorded)seruvenBitti(false);
return;
}

let finalScore=computeFinalWordScore(score,wordAchievable.length,wordShowListBonus);

document.getElementById("wordMessage").innerHTML=getWordScoreRatingInfo(finalScore).text || "Oyun bitti";

animateFinalWordScoreCountUp(finalScore,{title:"Oyun Sonlandı 🎉",screenCheckId:"wordGameContent"});

recordGameEnd(finalScore);

}

return;

}

});


let historyDragStartX=null;
let historyDragStartY=null;
let historyDragBaseOffset=0;
let historyDragCurrentOffset=0;
let historyDragging=false;
let historyDragLocked=null;

let historyTabsViewport=document.getElementById("historyTabsViewport");
let historyTabsTrackEl=document.getElementById("historyTabsTrack");

historyTabsViewport.addEventListener("touchstart",function(e){

historyDragStartX=e.touches[0].clientX;
historyDragStartY=e.touches[0].clientY;
historyDragBaseOffset=-(HISTORY_TAB_ORDER.indexOf(currentHistoryTab)*33.3333);
historyDragCurrentOffset=historyDragBaseOffset;
historyDragging=true;
historyDragLocked=null;

});

historyTabsViewport.addEventListener("touchmove",function(e){

if(!historyDragging)return;

let dx=e.touches[0].clientX-historyDragStartX;
let dy=e.touches[0].clientY-historyDragStartY;

if(historyDragLocked===null){

if(Math.abs(dx)<5 && Math.abs(dy)<5)return;

historyDragLocked=Math.abs(dx)>Math.abs(dy) ? "x" : "y";

if(historyDragLocked==="x"){
historyTabsTrackEl.classList.remove("animated");
}

}

if(historyDragLocked!=="x")return;

e.preventDefault();

let viewportWidth=historyTabsViewport.getBoundingClientRect().width;
let dxPercent=(dx/viewportWidth)*33.3333;

let idx=HISTORY_TAB_ORDER.indexOf(currentHistoryTab);
let minOffset=-(HISTORY_TAB_ORDER.length-1)*33.3333;

let newOffset=historyDragBaseOffset+dxPercent;

if(newOffset>0)newOffset=historyDragBaseOffset+(newOffset-historyDragBaseOffset)*0.3;
if(newOffset<minOffset)newOffset=minOffset+(newOffset-minOffset)*0.3;

historyDragCurrentOffset=newOffset;

historyTabsTrackEl.style.transform="translateX("+newOffset+"%)";

},{passive:false});

historyTabsViewport.addEventListener("touchend",function(){

if(!historyDragging)return;

historyDragging=false;

if(historyDragLocked!=="x"){
historyDragLocked=null;
return;
}

historyTabsTrackEl.classList.add("animated");

let idx=HISTORY_TAB_ORDER.indexOf(currentHistoryTab);
let moved=historyDragCurrentOffset-historyDragBaseOffset;
let threshold=33.3333/14;

if(moved<-threshold && idx<HISTORY_TAB_ORDER.length-1){

switchHistoryTab(HISTORY_TAB_ORDER[idx+1]);

}
else if(moved>threshold && idx>0){

switchHistoryTab(HISTORY_TAB_ORDER[idx-1]);

}
else{

historyTabsTrackEl.style.transform="translateX("+historyDragBaseOffset+"%)";

}

historyDragLocked=null;

});


let bildirimleYenile=false;   // arka plandayken bildirim geldi: öne gelince liste yenilenir

/* Bekleyen yeni sürüm (sw.js): ana sayfadayken ve açık pencere yokken devralır (sayfa yenilenir); başka yerdeyse ana sayfaya
   dönünce (renderHomeStats). Oyun ortasında hiç yenilenmez. */
var yeniSurum=null;   // var: renderHomeStats açılışta bu satırdan önce çağrılabilir
function surumDevral(){
if(!yeniSurum || document.getElementById("homeScreen").style.display!=="block")return;
if(Array.from(document.querySelectorAll(".modal-overlay,#detailModalOverlay,.oy-lp-overlay")).some(function(e){ return e.getClientRects().length; }))return;
yeniSurum.postMessage({t:"devral"});
yeniSurum=null;
}

if("serviceWorker" in navigator){

// Uygulama açıkken bildirime basılırsa Oyunlarım açılır; bildirim gelince liste sunucudan yenilenir
// (uygulama arka plandaysa öne gelince)
navigator.serviceWorker.addEventListener("message",function(e){
if(!currentUser || currentUser.isGuest)return;
if(e.data==="oyunlarim")ekKodla(goToHistoryFromChallengeDone);
else if(e.data==="yenile"){
if(document.visibilityState==="visible")ekKodla(function(){ oyunlariYenile(true); });
else bildirimleYenile=true;
}
});

document.addEventListener("visibilitychange",function(){
if(document.visibilityState==="visible" && bildirimleYenile && currentUser && !currentUser.isGuest){
bildirimleYenile=false;
ekKodla(function(){ oyunlariYenile(true); });
}
});

window.addEventListener("load",function(){

navigator.serviceWorker.register("sw.js").then(function(k){
// Yeni sürüm kurulunca bekler (eskisi sürer); uygun anda devralır
let bekle=function(w){ if(w)w.addEventListener("statechange",function(){ if(w.state==="installed" && k.waiting===w){ yeniSurum=w; surumDevral(); } }); };
if(k.waiting){ yeniSurum=k.waiting; surumDevral(); }
bekle(k.installing);
k.addEventListener("updatefound",function(){ bekle(k.installing); });
}).catch(function(e){

console.error("Service worker kaydedilemedi:",e);

});

});

// Yeni sürüm devreye girince sayfa bir kez yenilenir; ilk kurulumda (sayfa önceden bir sürüme bağlı değilken) yenilenmez
let surumVardi=!!navigator.serviceWorker.controller, surumYenilendi=false;
navigator.serviceWorker.addEventListener("controllerchange",function(){
if(!surumVardi || surumYenilendi)return;
surumYenilendi=true;
location.reload();
});

}


// Sürüm adı: yüklü önbelleğin adı (sw.js'deki CACHE_NAME), üstteki KONFETİ şeridinde; ilk açılışta önbellek kurulunca yazılır
if(window.caches && navigator.serviceWorker)navigator.serviceWorker.ready.then(function(){ return caches.keys(); }).then(function(adlar){
let s=adlar.filter(function(a){ return a.indexOf("konfeti-v")===0; }).sort(function(a,b){ return parseInt(a.slice(9))-parseInt(b.slice(9)); }).pop();
if(s)document.getElementById("surumAdi").textContent=s.slice(8);
}).catch(function(){});

window.history.pushState({app:true},"","");

document.addEventListener("click",function(e){

let btn=e.target.closest("button");

if(!btn)return;

// Tıklama sesi yalnızca oyun ekranındaki düğmelerde
if(!btn.closest("#playArea"))return;
if(btn.closest("#wordCards"))return;
if(btn.classList.contains("word-check-btn") || btn.classList.contains("equal"))return;
if(btn.classList.contains("undo") || btn.classList.contains("word-shuffle-btn"))return;

if(btn.id!=="wordNewGameBtn"){
playClickSoundBack();
}

});


/* Android geri tuşu (uygulamada): geçmiş varsa sayfadaki geri gibi çalışır. Geçmiş bitmişse (Android bazı geçmiş kayıtlarını
   atlayabiliyor) uygulama kapanmaz: açık pencere kapanır ya da ana sayfaya dönülür; yalnız ana sayfada uygulama kapanır. */
if(window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App){
window.Capacitor.Plugins.App.addListener("backButton",function(e){
if(e && e.canGoBack){
window.history.back();
return;
}
if(kucukMenuGeri())return;
let modalEl=document.getElementById("detailModalOverlay");
if(modalEl && modalEl.style.display==="flex"){
hideDetailModal();
return;
}
if(document.getElementById("homeScreen").style.display!=="block"){
geriAnimasyonu(goHome);
return;
}
window.Capacitor.Plugins.App.exitApp();
});
}

window.addEventListener("popstate",function(e){

if(ignoreNextModalPopstate){
ignoreNextModalPopstate=false;
return;
}

// Küçük menü açıksa geri tuşu yalnız menüyü kapatır
if(kucukMenuGeri())return;

// Gizli Tablo'nun ☰ menüsü açıksa geri tuşu yalnız menüyü kapatır
if(window.sakinMenuGeri && window.sakinMenuGeri())return;

let modalEl=document.getElementById("detailModalOverlay");

if(modalEl && modalEl.style.display==="flex"){
hideDetailModal();
return;
}

let lpOverlayEl=document.querySelector(".oy-lp-overlay");

if(lpOverlayEl){
lpOverlayEl.remove();
return;
}

revealSessionToken++;

hideScoreBannerNow();
stopWordTargetConfettiRain();
stopAllSounds();
clearAllConfetti();

let currentScreenId=null;

for(let i=0;i<SCREEN_IDS.length;i++){
let el=document.getElementById(SCREEN_IDS[i]);
if(el.style.display && el.style.display!=="none"){
currentScreenId=SCREEN_IDS[i];
break;
}
}

let targetId=null;
let targetDisplay="block";
let targetScrollTop=0;

if(currentScreenId && SCREEN_PARENT_MAP.hasOwnProperty(currentScreenId)){

targetId="homeScreen";
screenNavStack.length=0;

}
else{

if(screenNavStack.length===0){
return;
}

let prev=screenNavStack.pop();
targetId=prev.id;
targetDisplay=prev.display;
targetScrollTop=prev.scrollTop||0;

}

geriAnimasyonu(function(){

suppressScreenPush=true;
hideAllScreens();
suppressScreenPush=false;

document.getElementById(targetId).style.display=targetDisplay;

let restoreScrollTop=function(){
let gameElForPop=document.querySelector(".game");
if(gameElForPop)gameElForPop.scrollTop=targetScrollTop;
};

restoreScrollTop();
requestAnimationFrame(restoreScrollTop);

if(targetId==="homeScreen" || targetId==="historyScreen"){
document.body.classList.add("home-active");
}
else{
document.body.classList.remove("home-active");
}

syncBottomNavForScreen(targetId);

if(targetId==="homeScreen"){
renderHomeStats();
ekKodla(function(){
updateChallengeBadge();
renderHomeChallengeListCarousel();
});
}

if(targetId==="historyScreen"){

oyunlariYenile().then(restoreScrollTop);

}

if(targetId==="challengeDetailScreen" && ekKodYuklendi && acikAyrinti && sunucuDurumu && sunucuDurumu.oyunlar[acikAyrinti]){
ayrintiCiz(sunucuDurumu.oyunlar[acikAyrinti]);
}

});

});

