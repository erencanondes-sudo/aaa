/* ==========================================================================
   SAKİN MOD: süre, puan ve rakip yok. Oyuncu kelime buldukça boş tuvalde gizli bir tablo parça parça açılır.
   Giriş ana sayfadaki Sakin Mod kartı; bu dosya karta ilk dokunuşta yüklenir (app.js sakinKartAc).

   Oyun ekranı, harfler ve kurallar oyunun kendisinden: harfler düellonun motoruyla (tur.js motorKur, shared/oyun.js),
   tohum telefonda, zorluk 0–30. Oyun dili değişince yarım tablo yeni dilde yeni harflerle sürer (açılan yerler kalır). Taşlar, kutu, düğmeler, joker klavyesi, animasyonlar, sesler ve mesajlar oyundaki gibi.
   Bu dosya oyunun işlevlerini dışarıdan sarar; bu modda süre, puan gösterimi ve oyun sonu kaydı çalışmaz.
   Sunucuya hiçbir şey gitmez; istatistiğe ve oyun listesine yazılmaz.
   Yarım kalan tablo telefonda saklanır (localStorage: konfetiSakinMod): dil, tohum, zorluk, kelimelerin taş yerleri,
   açılan yerler, tablo. Dönüşte motor kelimeleri aynı sırayla yeniden oynar, tahta aynen kurulur.
   Ana sayfa kartı için moddan çıkarken ve uygulama arka plana geçerken iki küçük kayıt birlikte yazılır:
   konfetiSakinKart (yüzde, bitti) ve konfetiSakinResim (tablonun o anki hâli, 360×288 WebP, keten zeminle).
   Yeni gelen harf düellonun harf sırasından (HarfSirasi) seçilir; tıkanma kuralı eklenecekse yeri sakinMotorHazir().
   ========================================================================== */
(function(){

const ANAHTAR="konfetiSakinMod";
const TABLO_PUANI=1400;   // tablonun tamamı bu kadar kelime puanı (oyunun kelimePuani tablosu)
const TABLOLAR=["koy","mercan","balkon","sonbahar","kar","lavanta","gol"].map(function(a){ return "images/sakin/"+a+".webp"; });
const ras=function(n){ return Math.floor(Math.random()*n); };
const hareketAz=matchMedia("(prefers-reduced-motion: reduce)").matches;

let aktif=false;   // şu anki oyun sakin mod mu
let modAcik=false; // mod açıldı (kurulurken de); ikinci açılış yapılmaz
let d=null;        // tablo durumu: {dil,tohum,zorluk,hamleler,tablo,gorulen,son,boya,bitti}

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
let metin="Sakin mod | dil "+d.dil+" | zorluk "+d.zorluk+" | tohum "+d.tohum;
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
son.innerHTML="<img class=\"arka\" alt=\"\"><img class=\"on\" alt=\"Tamamlanan tablo\"><span>Konfeti</span>"
+"<div class=\"sakin-son-dugmeler\"><button class=\"sakin-kaydet\" onclick=\"sakinKaydet()\">Kaydet</button><button class=\"sakin-kapat\" onclick=\"sakinKapat()\">Kapat</button></div>";

// Tablo bitince oyun ekranında 🎉 ve mesajın yerinde (aynı yükseklikte) "Yeni tablo" ve "Kaydet"
let bittiSatiri=document.createElement("div");
bittiSatiri.id="sakinBittiSatiri";
bittiSatiri.innerHTML="<button class=\"sakin-yeni\" onclick=\"sakinYeniTablo()\">Yeni tablo</button><button class=\"sakin-kaydet\" onclick=\"sakinKaydet()\">Kaydet</button>";
oyunEkrani.querySelector(".word-info-bottom").appendChild(bittiSatiri);
document.body.appendChild(son);

let stil=document.createElement("style");
stil.textContent=
"#sakinTablo{display:none;}"
+"body.sakin-mod #wordGameContent:not([style*=\"none\"]){height:calc((100dvh - var(--ust-alan)) / var(--k) - 35px - env(safe-area-inset-bottom, 0px) / var(--k));min-height:0;box-sizing:border-box;padding-bottom:calc(var(--oyun-g) * 0.04);}"
+"body.sakin-mod #wordGameContent > *{flex:none;}"
+"body.sakin-mod #sakinTablo{display:block;position:relative;flex:0 1 calc(var(--oyun-g) * 0.8);min-height:calc(var(--oyun-g) * 0.12);width:100%;border-radius:calc(var(--oyun-g) * 0.046);overflow:hidden;"
+"background:repeating-linear-gradient(0deg,#b9a98a1c 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,#b9a98a1c 0 1px,transparent 1px 3px),#faf6ec;box-shadow:0 calc(var(--oyun-g) * 0.01) calc(var(--oyun-g) * 0.04) #203a6630;}"
+"#sakinKopyala{display:none;}"
+"body.sakin-mod #sakinKopyala{display:block;margin:40dvh auto 2em;padding:0.4em 0.9em;border-radius:0.6em;background:#1e293b;color:#fff;font-size:0.75rem;font-weight:700;opacity:.85;}"
+"#sakinTablo canvas{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}"
+"body.sakin-mod #wordInfoPanel,body.sakin-mod #wordScoreEmoji + span,body.sakin-mod #wordGameContent .btn-row,body.sakin-mod #wordsBox,body.sakin-mod #harfLogBtn{display:none !important;}"
+"body.sakin-mod #wordGameContent > .word-info{margin:calc(var(--oyun-g) * 0.015) 0 calc(var(--oyun-g) * 0.02);gap:0;width:100%;}"
+"body.sakin-mod .word-info-bottom{display:flex !important;align-items:center;margin-top:0 !important;width:100%;}"
+"body.sakin-mod .word-info-bottom > div{flex:none;width:calc(var(--oyun-g) * 0.17);align-items:center;}"
+"body.sakin-mod #wordScoreEmoji{position:static !important;font-size:calc(var(--oyun-g) * 0.1) !important;line-height:1;}"
+"body.sakin-mod #wordMessage{flex:1;align-self:center !important;top:0 !important;margin:0 calc(var(--oyun-g) * 0.17) 0 0 !important;text-align:center;}"
+"#sakinSon{position:fixed;inset:0;z-index:10050;background:#10182e;overflow:hidden;}"
+"#sakinSon[hidden]{display:none;}"
+"#sakinSon .arka{position:absolute;inset:-8%;width:116%;height:116%;object-fit:cover;filter:blur(1.8em) brightness(.55);}"
+"#sakinSon .on{position:absolute;left:0;right:0;top:50%;width:100%;max-height:100%;object-fit:contain;transform:translateY(-50%);animation:sakinBelir 1.4s ease;}"
+"@keyframes sakinBelir{from{opacity:0;transform:translateY(-50%) scale(.94);}}"
+"#sakinSon span{position:absolute;right:4vw;bottom:calc(env(safe-area-inset-bottom) + 1.5vh);color:#ffffffd9;font-weight:800;font-size:0.9rem;letter-spacing:.06em;}"
+"#sakinSon .sakin-son-dugmeler{position:absolute;left:0;right:0;bottom:calc(env(safe-area-inset-bottom) + 11vh);display:flex;justify-content:center;gap:4vw;animation:sakinCik .5s 2s ease backwards;}"
+"#sakinSon button{padding:.85em 1.6em;border-radius:.8em;font-weight:800;font-size:1.05rem;color:#fff;}"
+"#sakinSon .sakin-kaydet{background:#44bd32;box-shadow:0 .2em 0 #2f8a22;}"
+"#sakinSon .sakin-kapat{background:#ffffff2e;box-shadow:0 .2em 0 #00000040;}"
+"#sakinBittiSatiri{display:none;}"
+"body.sakin-kaydet-yok .sakin-kaydet{display:none !important;}"
+".sakin-kaydet:disabled{opacity:.75;}"
+"body.sakin-mod .word-info-bottom{height:calc(var(--oyun-g) * 0.13);}"
+"body.sakin-bitti .word-info-bottom > div:not(#sakinBittiSatiri),body.sakin-bitti #wordMessage{display:none !important;}"
+"body.sakin-bitti .word-info-bottom > #sakinBittiSatiri{display:flex;flex:1;width:auto;height:100%;flex-direction:row;align-items:center;justify-content:center;gap:calc(var(--oyun-g) * 0.04);}"
+"#sakinBittiSatiri button{height:calc(var(--oyun-g) * 0.105);padding:0 calc(var(--oyun-g) * 0.06);border-radius:calc(var(--oyun-g) * 0.03);font-weight:800;font-size:calc(var(--oyun-g) * 0.045);color:#fff;}"
+"#sakinBittiSatiri .sakin-yeni{background:#44bd32;box-shadow:0 calc(var(--oyun-g) * 0.008) 0 #2f8a22;}"
+"#sakinBittiSatiri .sakin-kaydet{background:#0088ff;box-shadow:0 calc(var(--oyun-g) * 0.008) 0 #0066c2;}"
+"@keyframes sakinCik{from{opacity:0;visibility:hidden;}}"
+"@media (prefers-reduced-motion:reduce){#sakinSon .on,#sakinSon .sakin-son-dugmeler{animation:none;}}";
document.head.appendChild(stil);

/* ---------- Tablonun açılması: pürüzlü kenarlı suluboya yayılması ---------- */

const MW=280,MH=224,N=MW*MH;
let tuval=document.getElementById("sakinRenk"), cx=tuval.getContext("2d");
let resim=new Image(), mt=document.createElement("canvas"), mx;
mt.width=MW;
mt.height=MH;
mx=mt.getContext("2d");
let acik=new Uint8Array(N), veri=mx.createImageData(MW,MH), gercek=new Float32Array(N), dalga=[];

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

/* Açılmış yerler maskeden tuvale: kapalı yerlerde resim hiç görünmez */
function ciz(){
const a=veri.data;
for(let y=0,i=0;y<MH;y++)for(let x=0;x<MW;x++,i++){
const l=x?i-1:i,r=x<MW-1?i+1:i,u=y?i-MW:i,b=y<MH-1?i+MW:i;
a[i*4+3]=255*(gercek[i]*2+gercek[l]+gercek[r]+gercek[u]+gercek[b])/6;
}
mx.putImageData(veri,0,0);
cx.globalCompositeOperation="source-over";
cx.clearRect(0,0,1050,840);
cx.imageSmoothingQuality="high";
cx.drawImage(mt,0,0,1050,840);
if(!resim.naturalWidth)return;
cx.globalCompositeOperation="source-in";
cx.drawImage(resim,0,0,1050,840);
}

function kare(z){
dalga=dalga.filter(function(w){
if(w.t0===undefined)w.t0=z;
const p=Math.min(1,(z-w.t0)/w.sure),e=1-(1-p)**2.4,s=w.r*.22+3,R=e*(w.r+s);
for(let k=0;k<w.n;k++){ const v=(R-w.uz[k])/s; gercek[w.i[k]]=v<0?0:v>1?1:v; }
return p<1;
});
ciz();
if(dalga.length)requestAnimationFrame(kare);
}

/* Tablonun d.boya yüzdesine kadar açılır; başlangıç yarı yarıya rastgele kapalı bir nokta ya da açılmış bir yerin kenarı.
   Uzun kelimede yayılma daha uzun sürer; tablo tamamlanırken kalan yerler yarım saniyede dolar. */
function boya(harf){
let bos=[];
for(let i=0;i<N;i++)if(!acik[i])bos.push(i);
const hedefBos=Math.round(N*Math.max(0,1-d.boya/100)),n=bos.length-hedefBos;
if(n<=0)return;
let bas=bos[ras(bos.length)];
if(Math.random()<.5){
const kenar=bos.filter(function(i){ const x=i%MW; return x&&acik[i-1] || x<MW-1&&acik[i+1] || acik[i-MW] || acik[i+MW]; });
if(kenar.length)bas=kenar[ras(kenar.length)];
}
const bx=bas%MW,by=bas/MW|0,g=gurultu(),uz=new Float32Array(N);
for(const i of bos)uz[i]=Math.hypot(i%MW-bx,(i/MW|0)-by)*(.45+1.1*g[i]);
bos.sort(function(a,b){ return uz[a]-uz[b]; });
const sec=bos.slice(0,n);
sec.forEach(function(i){ acik[i]=1; });
const calisiyor=dalga.length;
dalga.push({i:sec,n:n,uz:Float32Array.from(sec,function(i){ return uz[i]; }),r:uz[sec[n-1]],sure:hareketAz?1:(d.boya>=100?500:600+harf*260)});
if(!calisiyor)requestAnimationFrame(kare);
}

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
localStorage.setItem(ANAHTAR,JSON.stringify({d:d,m:btoa(s)}));
}catch(e){}
}

function yukle(){
try{
let k=JSON.parse(localStorage.getItem(ANAHTAR));
if(!k || !k.d || !k.d.tohum)return false;
d=k.d;
let s=atob(k.m);
for(let i=0;i<N;i++)acik[i]=s.charCodeAt(i>>3)>>(i&7)&1;
gercek.set(acik);
return true;
}catch(e){ return false; }
}

/* İlk tablo herkes için koy; sonra daha açılmamış bir tablo seçilir, hepsi açıldıysa baştan döner (az önceki hariç) */
function tabloSec(){
if(!d)return {tablo:0,gorulen:[0]};
let g=d.gorulen;
let onceki=d.tablo;
if(g.length>=TABLOLAR.length)g=[onceki];
let kalan=TABLOLAR.map(function(_,i){ return i; }).filter(function(i){ return !g.includes(i); });
let t=kalan[ras(kalan.length)];
return {tablo:t,gorulen:g.concat([t])};
}

function yeniDurum(){
let t=tabloSec();
d={dil:oyunDili(),tohum:window.KonfetiOyun.yeniTohum(),zorluk:ras(31),hamleler:[],tablo:t.tablo,gorulen:t.gorulen,son:3+ras(7),boya:0,bitti:false};
acik.fill(0);
gercek.fill(0);
dalga=[];
}

function tabloAc(){
resim.src=TABLOLAR[d.tablo];
son.querySelectorAll("img").forEach(function(e){ e.src=resim.src; });
ciz();
return resim.decode().then(ciz,function(){});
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
let kayitli=yukle();
if(!kayitli)yeniDurum();
else if(!d.bitti && d.dil!==oyunDili()){
// Oyun dili değiştiyse yarım tablo yeni dilde, yeni harflerle sürer; tablo ve açılan yerler kalır
d.dil=oyunDili();
d.tohum=window.KonfetiOyun.yeniTohum();
d.zorluk=ras(31);
d.hamleler=[];
sakla();
}
tabloAc();
// Bitmiş tablo da oyun ekranında açılır: tablo tam, mesajın yerinde "Yeni tablo" ve "Kaydet"
kur(!kayitli || !d.hamleler.length);
};

window.sakinYeniTablo=function(){
son.hidden=true;
document.body.classList.remove("sakin-bitti");
kartKaydi();   // biten tablo kartta kalsın (yeni tabloda kelime bulunana kadar)
yeniDurum();
sakla();
tabloAc();
kur(true);
};

/* Düellodaki gibi kurulur (tur.js motorKur): çıkış hakkı yok, sunucuya bağlanmaz. Kayıttan dönüşte kelimeler yeniden oynanır. */
function kur(yeniTur){
motorKur("sakin",0,{dil:d.dil,tohum:d.tohum,acilisTohumu:d.tohum,zorluk:d.zorluk,turnuva:false,hamleler:d.hamleler,cikisHakki:false,kalanSaniye:0},false).then(function(){
aktifMotor.sakin=true;
sakinMotorHazir(aktifMotor);
newGame({motor:true,yeniTur:yeniTur});
});
}

/* Tıkanma kuralı eklenecek yer: yeni harfi seçen düellonun harf sırası (aktifMotor.sira). Şimdilik bir şey yapılmaz. */
function sakinMotorHazir(m){}

/* Ana sayfa kartı için küçük kayıtlar: yüzde/bitti ve tablonun küçük resmi birlikte yazılır.
   Hiç kelime bulunmamış yeni tablo: daha önce tablo bitirilmişse kartta son biten tablo kalır (kayıtlara dokunulmaz),
   hiç bitirilmemişse kart "hiç oynanmamış" görünür (iki kayıt da silinir). */
function kartKaydi(){
if(!d)return;
try{
if(!d.bitti && d.boya<=0){
if(d.gorulen.length>1)return;
localStorage.removeItem("konfetiSakinKart");
localStorage.removeItem("konfetiSakinResim");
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
// Biten tablo bütünüyle; yarımda açılan yerler
if(d.bitti && resim.naturalWidth)c.drawImage(resim,0,0,360,288);
else c.drawImage(tuval,0,0,360,288);
localStorage.setItem("konfetiSakinResim",k.toDataURL("image/webp",0.85));
localStorage.setItem("konfetiSakinKart",JSON.stringify({yuzde:Math.max(1,Math.floor(d.boya)),bitti:d.bitti}));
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
sakla();
kartKaydi();
modAcik=false;
aktif=false;
document.body.classList.remove("sakin-mod","sakin-bitti");
son.hidden=true;
if(aktifMotor && aktifMotor.sakin)aktifMotor=null;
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
document.body.classList.add("sakin-bitti");
}

/* Tam ekran kapanır, oyun ekranına dönülür */
window.sakinKapat=function(){
son.hidden=true;
bittiGoster();
};

/* Galeriye kaydetme APK'da Android 10 ve sonrasında çalışır; daha eskisinde Kaydet düğmesi hiç görünmez. Sitede indirme olarak. */
const eklenti=window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.KonfetiResim;
const androidSurum=(navigator.userAgent.match(/Android (\d+)/)||[])[1];
if(eklenti && androidSurum && Number(androidSurum)<10)document.body.classList.add("sakin-kaydet-yok");

/* İki ekrandaki Kaydet düğmesi aynı durumu gösterir: kaydedilen tabloda "Kaydedildi ✓" ve basılamaz */
function kaydetDugmeleri(){
let kayitli=!!(d && d.kaydedildi);
document.querySelectorAll(".sakin-kaydet").forEach(function(b){
b.textContent=kayitli ? "Kaydedildi ✓" : "Kaydet";
b.disabled=kayitli;
});
}

/* Tablo telefona indirilir: JPEG, tablonun asıl boyunda, sağ alt köşede tam ekrandaki gibi küçük yarı saydam "Konfeti" */
window.sakinKaydet=function(){
if(!resim.naturalWidth || d.kaydedildi)return;
let k=document.createElement("canvas");
k.width=resim.naturalWidth;
k.height=resim.naturalHeight;
let c=k.getContext("2d");
c.drawImage(resim,0,0);
let boy=Math.round(k.width*0.026);
c.font="800 "+boy+"px Nunito, sans-serif";
c.letterSpacing=(boy*0.06)+"px";
c.textAlign="right";
c.textBaseline="bottom";
c.fillStyle="rgba(255,255,255,0.85)";
c.shadowColor="rgba(0,0,0,0.35)";
c.shadowBlur=boy*0.3;
c.fillText("Konfeti",k.width-k.width*0.035,k.height-k.height*0.03);
let veri=k.toDataURL("image/jpeg",0.92);
let ad="Konfeti-"+TABLOLAR[d.tablo].split("/").pop().replace(".webp","")+"-"+Date.now()+".jpg";
let kaydedildi=function(){
d.kaydedildi=true;
sakla();
kaydetDugmeleri();
};
if(eklenti){
document.querySelectorAll(".sakin-kaydet").forEach(function(b){ b.disabled=true; });
eklenti.kaydet({veri:veri.split(",")[1],ad:ad}).then(function(){
kaydedildi();
showTopNotification("Tablo galeriye kaydedildi.");
},function(){
kaydetDugmeleri();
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
};

// Puan gösterimi, kalan kelime konfetisi ve harf kaydı bu modda yok
["bumpWordScore","showWordFloatingPoints","startWordTargetConfettiRain","harfLogAdd"].forEach(function(ad){
let eski=window[ad];
window[ad]=function(){
if(aktif)return;
return eski.apply(this,arguments);
};
});

let eskiCheckWord=checkWord;
window.checkWord=function(){
if(!aktif)return eskiCheckWord.apply(this,arguments);
if(!d || d.bitti || resultRecorded || !wordSequence.length)return eskiCheckWord.apply(this,arguments);
let kelime=wordSequence.map(function(s){ return s.value; }).join("");
let onceki=wordFound.size;
// "Bütün kelimeler bulundu" bitişi olmasın: kontrol sırasında listeye boş bir kayıt eklenir
wordAchievable.push("");
eskiCheckWord.apply(this,arguments);
wordAchievable=wordAchievable.filter(function(k){ return k!==""; });
if(wordFound.size<=onceki)return;
document.getElementById("wordMessage").innerHTML=kelime+" buldun!";
d.boya+=window.KonfetiOyun.kelimePuani(kelime)/TABLO_PUANI*100;
// Kalan kısım yüzde olarak tablonun sınır sayısına (3–9) inince tablo bu kelimeyle tamamlanır
if(100-d.boya<=d.son)d.boya=100;
boya(kelime.length);
if(d.boya>=100)bitir();
sakla();
};

/* Tablo tamamlandı: konfeti hemen patlar, kalan yerler yarım saniyede dolar, tablo tam ekran olur */
function bitir(){
d.bitti=true;
resultRecorded=true;
gameActive=false;
playWinSound();
triggerWordScoreEmojiBurst(8);
spawnWordConfetti(30);
setTimeout(function(){
if(!aktif || !d.bitti)return;
son.hidden=false;
bittiGoster();
},600);
}

})();
