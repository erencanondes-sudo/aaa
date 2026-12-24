/* ==========================================================================
   GİZLİ TABLO (dosya, kayıt ve işlev adlarında eski adıyla "sakin"): süre, puan ve rakip yok.
   Oyuncu kelime buldukça boş tuvalde gizli bir tablo parça parça açılır.
   Giriş ana sayfadaki Gizli Tablo kartı; bu dosya karta ilk dokunuşta yüklenir (app.js sakinKartAc).
   Açılma türü: net, puslu (açılan yer puslu resimden, images/sakin/<ad>-pus.webp) ya da karma (önce net yayılır,
   0,6 sn sonra 1,6 sn'de puslanır). Puslu resim seçili görünüm ve orandan (images/sakin/<ad>-pus3.webp gibi). Her kelime tablonun kelimePuani × kat / 1700 kadarını açar; tablo, seçilen
   aralıkta (varsayılan %65–70) tabloya özel rastgele bir yüzdeye ulaşınca o kelimeyle tamamlanır.
   Bu modda jokerin canı yok: hiç bitmez (5 harf kuralı aynı).

   Oyun ekranı, harfler ve kurallar oyunun kendisinden: harfler düellonun motoruyla (tur.js motorKur, shared/oyun.js),
   tohum telefonda, zorluk 0–30. Oyun dili değişince yarım tablo yeni dilde yeni harflerle sürer (açılan yerler kalır). Taşlar, kutu, düğmeler, joker klavyesi, animasyonlar, sesler ve mesajlar oyundaki gibi.
   Bu dosya oyunun işlevlerini dışarıdan sarar; bu modda süre, puan gösterimi ve oyun sonu kaydı çalışmaz.
   Sunucuya hiçbir şey gitmez; istatistiğe ve oyun listesine yazılmaz.
   Yarım kalan tablo telefonda saklanır (localStorage: konfetiSakinMod): dil, tohum, zorluk, kelimelerin taş yerleri,
   açılan yerler, tablo. Dönüşte motor kelimeleri aynı sırayla yeniden oynar, tahta aynen kurulur.
   Ana sayfa kartı için moddan çıkarken ve uygulama arka plana geçerken iki küçük kayıt birlikte yazılır:
   konfetiSakinKart (yüzde, bitti) ve konfetiSakinResim (tablonun o anki görünen hâli, 360×288 WebP, keten zeminle).
   Son biten tablonun küçük resmi ayrıca saklanır (konfetiSakinBiten): yarım tablo bırakılıp yenisi boşken kart onu gösterir.
   Yeni gelen harf düellonun harf sırasından (HarfSirasi) seçilir; tıkanma kuralı eklenecekse yeri sakinMotorHazir().
   ========================================================================== */
(function(){

const ANAHTAR="konfetiSakinMod";
const TABLO_PUANI=1700;   // 1 katta tablonun tamamı bu kadar kelime puanı (oyunun kelimePuani tablosu)
const SURUM=2;           // kayıt sürümü: 2'den eski yarım tablolar sınırlı joker kuralıyla oynanmıştır, harfleri yenilenir
// Ayarlar (deneme menüsünden değiştirilebilir): açılma türü, bitiş aralığının başı (+0–5), açılan alanın katı,
// pus görünümü (pus: kare kare, sade: çizgisiz) ve pus oranı (1 en az, 5 en çok puslu): images/sakin/<ad>-<görünüm><oran>.webp
const ayar={tur:"karma",bit:65,kat:1.75,gorunum:"pus",oran:3};
const TABLOLAR=["koy","mercan","balkon","sonbahar","kar","lavanta","gol"].map(function(a){ return "images/sakin/"+a+".webp"; });
const ras=function(n){ return Math.floor(Math.random()*n); };
const hareketAz=matchMedia("(prefers-reduced-motion: reduce)").matches;

let aktif=false;   // şu anki oyun sakin mod mu
let modAcik=false; // mod açıldı (kurulurken de); ikinci açılış yapılmaz
let d=null;        // tablo durumu: {surum,dil,tohum,zorluk,hamleler,tablo,gorulen,sinir,boya,bitti,kaydedildi}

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
+"body.sakin-mod #wordCards .card.joker .tile-life{display:none !important;}"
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

/* ---------- Tablonun açılması: pürüzlü kenarlı suluboya yayılması ----------
   acik: açılmış yerler (kayıtlı). gercek: o an görünen açıklık (yayılırken artar). net: o an net görünen yerler (karma/bitiş). */

const MW=280,MH=224,N=MW*MH;
let tuval=document.getElementById("sakinRenk"), cx=tuval.getContext("2d");
let resim=new Image(), pus=new Image(), mt=document.createElement("canvas"), mx, ust=document.createElement("canvas"), ux=ust.getContext("2d");
mt.width=MW;
mt.height=MH;
ust.width=1050;
ust.height=840;
mx=mt.getContext("2d");
let acik=new Uint8Array(N), veri=mx.createImageData(MW,MH), gercek=new Float32Array(N), net=new Float32Array(N), dalga=[];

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

/* Alttaki kat: açılan yerler (türe göre puslu ya da net). Üstteki kat: o an net görünen yerler. Biten tablo hep net. */
function ciz(){
if(ayar.tur==="net" || (d && d.bitti && !dalga.length))return katman(cx,gercek,resim);
katman(cx,gercek,pus);
if(net.some(function(v){ return v>0; })){
katman(ux,net,resim);
cx.globalCompositeOperation="source-over";
cx.drawImage(ust,0,0);
}
}

function kare(z){
dalga=dalga.filter(function(w){
if(w.t0===undefined)w.t0=z;
const g=z-w.t0,p=Math.min(1,g/w.sure),e=1-(1-p)**(w.son?1.6:2.4),s=w.r*.22+3,R=e*(w.r+s);
if(!w.tam)for(let k=0;k<w.n;k++){ const v=(R-w.uz[k])/s; gercek[w.i[k]]=v<0?0:v>1?1:v; }
if(w.son){
// Bitiş: kalan yerler açılırken bütün resmin pusu da aynı dalgayla kalkar
const S=w.R*.22+3,Q=e*(w.R+S);
for(let i=0;i<N;i++){ const v=(Q-w.hep[i])/S; net[i]=Math.max(net[i],v<0?0:v>1?1:v); }
return p<1;
}
if(ayar.tur!=="karma"){
for(const i of w.i)net[i]=0;
return p<1;
}
// Karma: yayılırken net, 0,6 sn öyle kalır, 1,6 sn'de puslanır
w.tam=p===1;
const q=Math.min(1,Math.max(0,(g-w.sure-600)/1600)),f=1-q*q*(3-2*q);
for(const i of w.i)net[i]=gercek[i]*f;
return q<1;
});
ciz();
if(dalga.length)requestAnimationFrame(kare);
}

/* Tablonun d.boya yüzdesine kadar açılır. Başlangıç yarı yarıya ya tamamen rastgele bir kapalı nokta ya da farklı bir yer
   (açılmış yerlerden uzak kapalı bir nokta: 36 rastgele kapalı noktadan açık yerlere en uzak olanı).
   Uzun kelimede yayılma daha uzun sürer; tablo tamamlanırken kalan yerler 1,3 saniyede açılır. */
function boya(harf){
let bos=[];
for(let i=0;i<N;i++)if(!acik[i])bos.push(i);
const hedefBos=Math.round(N*Math.max(0,1-d.boya/100)),n=bos.length-hedefBos;
if(n<=0)return;
let bas=bos[ras(bos.length)];
if(bos.length<N && Math.random()<.5){
const dolu=[];
let en=-1;
for(let i=0;i<N;i+=37)if(acik[i])dolu.push(i);
for(let k=0;k<36;k++){
const i=bos[ras(bos.length)],x=i%MW,y=i/MW|0;
let m=1e9;
for(const q of dolu){ const u=q%MW-x,v=(q/MW|0)-y; m=Math.min(m,u*u+v*v); }
if(m>en){ en=m; bas=i; }
}
}
const bx=bas%MW,by=bas/MW|0,g=gurultu(),uz=new Float32Array(N);
for(const i of bos)uz[i]=Math.hypot(i%MW-bx,(i/MW|0)-by)*(.45+1.1*g[i]);
bos.sort(function(a,b){ return uz[a]-uz[b]; });
const sec=bos.slice(0,n);
sec.forEach(function(i){ acik[i]=1; });
const calisiyor=dalga.length,sonDalga=d.boya>=100;
const w={i:sec,n:n,uz:Float32Array.from(sec,function(i){ return uz[i]; }),r:uz[sec[n-1]],sure:hareketAz?1:(sonDalga?1300:600+harf*260),son:sonDalga};
if(sonDalga){
w.hep=Float32Array.from(uz,function(_,i){ return Math.hypot(i%MW-bx,(i/MW|0)-by)*(.45+1.1*g[i]); });
w.R=w.hep.reduce(function(a,b){ return Math.max(a,b); },0);
}
dalga.push(w);
if(!calisiyor)requestAnimationFrame(kare);
}

/* Tablo şu ayarlarla yüzde kaçta tamamlanır (aralığın başı + tabloya özel 0–5) */
function bitisYuzdesi(){ return ayar.bit+d.sinir; }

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
net.fill(d.bitti ? 1 : 0);
dalga=[];
if(d.sinir===undefined)d.sinir=ras(6);   // eski kayıtlarda bitiş için %3–9 sınırı vardı
delete d.son;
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
d={surum:SURUM,dil:oyunDili(),tohum:window.KonfetiOyun.yeniTohum(),zorluk:ras(31),hamleler:[],tablo:t.tablo,gorulen:t.gorulen,sinir:ras(6),boya:0,bitti:false};
acik.fill(0);
gercek.fill(0);
net.fill(0);
dalga=[];
}

/* Puslu resim: yalnız o anki tablonun seçili görünüm ve oranı yüklenir. Yüklenene kadar eski resim kalır (tablo boşalmaz). */
let pusAdresi="";
function pusYukle(){
let adres=TABLOLAR[d.tablo].replace(".webp","-"+ayar.gorunum+ayar.oran+".webp");
if(adres===pusAdresi)return Promise.resolve();
pusAdresi=adres;
let y=new Image();
y.src=adres;
return y.decode().then(function(){
if(pusAdresi!==adres)return;
pus=y;
ciz();
},function(){});
}

/* Tablonun net ve puslu resmi yüklenir (yalnız mod açılınca) */
function tabloAc(){
resim.src=TABLOLAR[d.tablo];
pus=new Image();
pusAdresi="";
son.querySelectorAll("img").forEach(function(e){ e.src=resim.src; });
ciz();
return Promise.all([resim.decode(),pusYukle()]).then(ciz,ciz);
}

/* Harfler yenilenir (yeni tohum, kelimeler sıfırlanır); tablo ve açılan yerler kalır */
function harfleriYenile(){
d.surum=SURUM;
d.dil=oyunDili();
d.tohum=window.KonfetiOyun.yeniTohum();
d.zorluk=ras(31);
d.hamleler=[];
sakla();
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
// Oyun dili değiştiyse ya da yarım tablo eski joker kuralıyla başladıysa harfler yenilenir; tablo ve açılan yerler kalır
else if(!d.bitti && (d.dil!==oyunDili() || (d.surum||1)<SURUM))harfleriYenile();
tabloAc();
// Bitmiş tablo da oyun ekranında açılır: tablo tam, mesajın yerinde "Yeni tablo" ve "Kaydet"
kur(!kayitli || !d.hamleler.length);
};

window.sakinYeniTablo=function(){
son.hidden=true;
document.body.classList.remove("sakin-bitti");
if(d && d.bitti)kartKaydi();   // biten tablo kartta kalsın (yeni tabloda kelime bulunana kadar)
yeniDurum();
sakla();
tabloAc();
kur(true);
};

/* Düellodaki gibi kurulur (tur.js motorKur): çıkış hakkı yok, sunucuya bağlanmaz. Kayıttan dönüşte kelimeler yeniden oynanır. */
function kur(yeniTur){
jokerSinirsiz=true;
motorKur("sakin",0,{dil:d.dil,tohum:d.tohum,acilisTohumu:d.tohum,zorluk:d.zorluk,turnuva:false,hamleler:d.hamleler,cikisHakki:false,kalanSaniye:0},false).then(function(){
aktifMotor.sakin=true;
sakinMotorHazir(aktifMotor);
newGame({motor:true,yeniTur:yeniTur});
});
}

/* Bu modda jokerin canı yok: Gizli Tablo açıkken her kelimeden önce (kayıttan yeniden oynarken de) jokerin canı
   tükenmeyecek kadar yüksek tutulur; joker hiç bitmez, hep tahtada kalır. Öteki oyunlar etkilenmez (yalnız bu mod açıkken). */
let jokerSinirsiz=false;
const T=window.KonfetiOyun.Tahta.prototype, eskiKelimeYaz=T.kelimeYaz;
T.kelimeYaz=function(){
if(jokerSinirsiz)this.taslar.forEach(function(t){ if(t.harf===window.KonfetiOyun.JOKER)t.can=1e9; });
return eskiKelimeYaz.apply(this,arguments);
};

/* Tıkanma kuralı eklenecek yer: yeni harfi seçen düellonun harf sırası (aktifMotor.sira). Şimdilik bir şey yapılmaz. */
function sakinMotorHazir(m){}

/* Ana sayfa kartı için küçük kayıtlar: yüzde/bitti ve tablonun görünen hâlinin küçük resmi birlikte yazılır.
   Biten tablonun resmi ayrıca saklanır (konfetiSakinBiten). Kelimesi olmayan tablo (yeni ya da bırakılıp yenisi açılmış):
   daha önce tablo bitirildiyse kartta son biten tablo görünür ("Yeni tablo"), hiç bitirilmediyse ilk hâl (iki kayıt silinir). */
function kartKaydi(){
if(!d)return;
try{
let resimYaz=function(r,kart){
localStorage.setItem("konfetiSakinResim",r);
localStorage.setItem("konfetiSakinKart",JSON.stringify(kart));
};
if(!d.bitti && d.boya<=0){
let biten=localStorage.getItem("konfetiSakinBiten");
// Bu değişiklikten önce bitirilmiş tablo: kartta duran biten tablo resmi saklanır
if(!biten){
let k=JSON.parse(localStorage.getItem("konfetiSakinKart")||"null");
if(k && k.bitti)biten=localStorage.getItem("konfetiSakinResim");
if(biten)localStorage.setItem("konfetiSakinBiten",biten);
}
if(biten)resimYaz(biten,{yuzde:100,bitti:true});
else{
localStorage.removeItem("konfetiSakinKart");
localStorage.removeItem("konfetiSakinResim");
}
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
// Biten tablo bütünüyle net; yarımda tablonun görünen hâli (pusluysa puslu)
if(d.bitti && resim.naturalWidth)c.drawImage(resim,0,0,360,288);
else c.drawImage(tuval,0,0,360,288);
let r=k.toDataURL("image/webp",0.85);
resimYaz(r,{yuzde:Math.max(1,Math.floor(d.boya)),bitti:d.bitti});
if(d.bitti)localStorage.setItem("konfetiSakinBiten",r);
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
jokerSinirsiz=false;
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
d.boya+=window.KonfetiOyun.kelimePuani(kelime)*ayar.kat/TABLO_PUANI*100;
// Seçilen aralıkta tabloya özel yüzdeye ulaşınca tablo bu kelimeyle tamamlanır
if(d.boya>=bitisYuzdesi())d.boya=100;
boya(kelime.length);
if(d.boya>=100)bitir();
sakla();
};

/* Tablo tamamlandı: konfeti ve ses hemen; kalan yerler 1,3 saniyede açılıp pus kalkar, tablo 1,7 saniyede tam ekran olur */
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
},1700);
}

/* ==========================================================================
   GEÇİCİ DENEME MENÜSÜ (karar verilince bu bölümün tamamı silinir; oyun varsayılan ayarlarla çalışır)
   Oyun sırasında tabloya dokununca açılır. Üstte bilgiler, altında ayarlar (hemen geçerli, telefonda saklanır:
   konfetiSakinAyar), en altta Kapat ve Yeni tablo. Süre yalnız burada görünür; uygulama arka plandayken ve menü
   açıkken saymaz. Bilgiler tablo kaydında (d.ist) durur.
   ========================================================================== */
try{ Object.assign(ayar,JSON.parse(localStorage.getItem("konfetiSakinAyar")||"{}")); }catch(e){}

function ist(){
if(!d.ist)d.ist={sure:0,ara:0,enAra:0,kelime:0,harf:0,yanlis:0,jokerKisa:0,kar:0};
return d.ist;
}

let menu=document.createElement("div");
menu.id="sakinDeneme";
menu.hidden=true;
menu.innerHTML="<div class=\"sd-pencere\"><b>Deneme</b><dl id=\"sdBilgi\"></dl>"
+"<p>Açılma türü</p><div class=\"sd-ayar\" data-a=\"tur\"><button data-v=\"puslu\">Puslu</button><button data-v=\"karma\">Karma</button><button data-v=\"net\">Net</button></div>"
+"<p>Pus görünümü</p><div class=\"sd-ayar\" data-a=\"gorunum\"><button data-v=\"pus\">Kare kare</button><button data-v=\"sade\">Sade</button></div>"
+"<p>Pus oranı <b data-g=\"oran\"></b></p><input type=\"range\" class=\"sd-cubuk\" data-a=\"oran\" min=\"1\" max=\"5\" step=\"1\">"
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
+"#sakinDeneme .sd-ayar{display:flex;gap:0.3em;}"
+"#sakinDeneme .sd-ayar button{flex:1;padding:0.45em 0;border-radius:0.5em;background:#e2e8f0;color:#1e293b;font-weight:700;font-size:0.95em;}"
+"#sakinDeneme .sd-ayar button[aria-pressed=true]{background:#0088ff;color:#fff;}"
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
["Kısa kelimede joker denemesi",x.jokerKisa],
["Karıştıra basma",x.kar]
];
document.getElementById("sdBilgi").innerHTML=satirlar.map(function(a){ return "<dt>"+a[0]+"</dt><dd>"+a[1]+"</dd>"; }).join("");
menu.querySelectorAll(".sd-ayar").forEach(function(g){
g.querySelectorAll("button").forEach(function(b){ b.setAttribute("aria-pressed",b.dataset.v===String(ayar[g.dataset.a])); });
});
menu.querySelectorAll(".sd-cubuk").forEach(function(c){ c.value=ayar[c.dataset.a]; });
menu.querySelector("[data-g=oran]").textContent=ayar.oran;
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
menu.querySelectorAll(".sd-ayar").forEach(function(g){
g.onclick=function(e){
let b=e.target.closest("button");
if(!b)return;
let v=b.dataset.v;
ayar[g.dataset.a]=isNaN(v) ? v : Number(v);
try{ localStorage.setItem("konfetiSakinAyar",JSON.stringify(ayar)); }catch(e2){}
if(g.dataset.a==="tur" && !d.bitti){ net.fill(0); ciz(); }
if(g.dataset.a==="gorunum")pusYukle();
menuCiz();
};
});
menu.querySelectorAll(".sd-cubuk").forEach(function(c){
c.oninput=function(){
ayar[c.dataset.a]=Number(c.value);
try{ localStorage.setItem("konfetiSakinAyar",JSON.stringify(ayar)); }catch(e2){}
if(c.dataset.a==="oran")pusYukle();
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
let jokerli=wordSequence.some(function(q){ return q.isJoker; });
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
else if(jokerli && kelime.length<5)x.jokerKisa++;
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

})();
