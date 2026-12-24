/* Sunucuyla konuşma: istekler, açılış ve telefonda tutulan oyunlar, anlık bağlantı. */

const SUNUCU_ADRESI="https://konfeti.eren-can-ondes.workers.dev";

class SunucuHatasi extends Error{
constructor(kod,durum){
super(kod);
this.kod=kod;
this.durum=durum||0;
}
}

/* Her istekte gönderilen giriş belgesi: Firebase'in belgesi (Firebase kendisi yeniler).
   Firebase henüz yüklenmediyse sunucunun verdiği 30 günlük oturum belgesi kullanılır;
   o da yoksa ya da süresi dolduysa Firebase'in oturumu kontrol etmesi beklenir. */
async function girisBelgesi(){
if(!(auth && auth.currentUser) && !firebaseCevapVerdi){
let k=kayitliBelge();
if(k)return k;
await firebaseCevabiniBekle();
}
let u=auth && auth.currentUser;
if(!u)throw new SunucuHatasi("giris-gerekli",401);
return await u.getIdToken();
}

function kayitliBelge(){
try{
let b=JSON.parse(localStorage.getItem("konfetiBelge")||"null");
if(b && b.uid===localStorage.getItem("konfetiSonGiris") && b.bitis>Date.now()+60000)return b.belge;
}catch(e){}
return null;
}

/* Oturum belgesi: "o.<uid>.<bitiş saniyesi>.<imza>" */
function belgeKaydet(belge){
try{
let p=belge.split(".");
localStorage.setItem("konfetiBelge",JSON.stringify({uid:p[1],belge:belge,bitis:Number(p[2])*1000}));
}catch(e){}
}

/* arkada: uygulama arka plana geçerken gönderilen istek (sayfa kapansa da tamamlanır) */
/* sinir (ms, isteğe bağlı): cevap bu sürede başlamazsa istek bırakılır ("zaman-asimi") */
async function sunucu(islem,govde,arkada,sinir){
let yanit, durdur=sinir ? new AbortController() : null;
let sayac=durdur ? setTimeout(function(){ durdur.abort(); },sinir) : 0;
try{
yanit=await fetch(SUNUCU_ADRESI+"/api/"+islem,{
method:"POST",
headers:{"authorization":"Bearer "+(await girisBelgesi()),"content-type":"application/json"},
body:JSON.stringify(govde||{}),
keepalive:!!arkada,
signal:durdur ? durdur.signal : undefined
});
}
catch(e){
if(e instanceof SunucuHatasi)throw e;
throw new SunucuHatasi(durdur && durdur.signal.aborted ? "zaman-asimi" : "baglanti-yok");
}
finally{
clearTimeout(sayac);
}
let veri={};
try{ veri=await yanit.json(); }catch(e){}
if(!yanit.ok || veri.hata)throw new SunucuHatasi(veri.hata||"sunucu-hatasi",yanit.status);
return veri;
}

/* Sunucunun hata kodlarının oyuncuya gösterilecek hâli */
const HATA_METINLERI={
"baglanti-yok":"İnternet bağlantısı yok.",
"sunucu-hatasi":"Bir sorun oluştu, biraz sonra tekrar dene.",
"giris-gerekli":"Tekrar giriş yapman gerekiyor.",
"ad-gecersiz":"Kullanıcı adı 3–15 karakter olmalı; yalnızca İngilizce harfler (a-z), rakam ve alt çizgi (_) kullanılabilir.",
"ad-uygunsuz":"Bu kullanıcı adı kullanılamaz.",
"ad-alinmis":"Bu kullanıcı adı zaten alınmış.",
"ad-ayda-bir":"Kullanıcı adı ayda bir kez değiştirilebilir.",
"profil-var":"Bu hesabın zaten bir profili var.",
"avatar-gecersiz":"Bu simge kullanılamaz.",
"kullanici-yok":"Kullanıcı bulunamadı.",
"kendin":"Kendine istek gönderemezsin.",
"engelli":"Bu kullanıcıyla etkileşim kuramazsın.",
"arkadas-siniri":"En fazla 100 arkadaşın olabilir.",
"istek-siniri":"Cevap bekleyen çok fazla isteğin var.",
"devam-eden-siniri":"Aynı anda en fazla 20 oyunun olabilir.",
"giden-davet-siniri":"Cevap bekleyen çok fazla davetin var.",
"karsi-davet-siniri":"Bu oyuncunun çok fazla bekleyen daveti var.",
"zaten-davet-var":"Bu oyuncuya zaten bir davetin var.",
"arkadas-degil":"Yalnızca arkadaşlarını davet edebilirsin.",
"turnuva-dolu":"Turnuva dolu.",
"zaten-turnuvada":"Bu oyuncu zaten turnuvada.",
"oyun-yok":"Oyun bulunamadı.",
"oyun-bitti":"Oyunun süresi doldu.",
"davet-yok":"Davet artık geçerli değil.",
"tur-bitti":"Bu oyunu zaten oynadın.",
"tur-kapali":"Bu oyun henüz açılmadı.",
"cok-hizli":"Biraz yavaş.",
"mesaj-gecersiz":"Mesaj en fazla 100 karakter olabilir.",
"sohbet-doldu":"Bu düellonun sohbeti doldu.",
"istek-yok":"Bu istek artık geçerli değil.",
"format-gecersiz":"Geçersiz oyun biçimi.",
"zaten-bekliyor":"Zaten bekleyen bir rastgele eşleşme isteğin var.",
"sikayet-siniri":"Bugün daha fazla şikâyet gönderemezsin.",
"profil-yok":"Profil bulunamadı.",
"tur-durdu":"Bu oyun duraklatıldı, Oyunlarım'dan devam edebilirsin.",
"oyun-bitmedi":"Süren bir düello silinemez.",
"katilmadin":"Sohbete yazmak için önce turnuvada bir oyun oyna."
};

function hataMetni(e){
let kod=e && (e.kod||e.message);
return HATA_METINLERI[kod] || HATA_METINLERI["sunucu-hatasi"];
}

/* ---------- Telefonda tutulan oyunlar ----------
   Her oyunun son alınan ayrıntısı ve sürüm numarası saklanır; açılışta yalnızca değişenler istenir. */

const HAFIZA_SURUMU=1;

/* Firebase henüz yüklenmediyse son giriş yapan kullanıcının hafızası */
function hafizaUid(){
let k=auth && auth.currentUser;
if(k)return k.uid;
try{ return localStorage.getItem("konfetiSonGiris")||""; }catch(e){ return ""; }
}

function hafizaAnahtari(){
return "konfetiOyunlar_"+hafizaUid();
}

/* Son açılış bilgisi (oyunlar hariç; onlar ayrı tutulur): telefon açılınca sunucuyu beklemeden gösterilir */
function kayitliDurum(){
try{
let d=JSON.parse(localStorage.getItem("konfetiDurum_"+hafizaUid())||"null");
if(!d)return null;
d.oyunlar=hafizaOku().oyunlar;
return d;
}catch(e){ return null; }
}

function hafizaOku(){
try{
let h=JSON.parse(localStorage.getItem(hafizaAnahtari())||"null");
if(h && h.surum===HAFIZA_SURUMU)return h;
}catch(e){}
return {surum:HAFIZA_SURUMU,oyunlar:{}};
}

function hafizaYaz(h){
try{ localStorage.setItem(hafizaAnahtari(),JSON.stringify(h)); }catch(e){}
}

/* Son perşembenin tarihi (bugün perşembeyse bugün): haftalık "görüldü" bilgisinin anahtarı */
function gorulmeHaftasi(){
let d=new Date();
d.setDate(d.getDate()-((d.getDay()+3)%7));
return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
}

/* ---------- Telefonda tutulan düellolar ----------
   Her düellonun son bilinen ayrıntısı (sunucunun süzülmüş görünümü, sürüm numarasıyla), okunan son mesaj zamanı,
   sohbetin son mesajları ve gönderilmeyi bekleyen oyun sonucu. Eski bilgi yenisinin üstüne yazılmaz. */

function duelloAnahtari(ad){ return "konfetiDuello"+ad+"_"+hafizaUid(); }

function duelloOku(ad){
try{ return JSON.parse(localStorage.getItem(duelloAnahtari(ad))||"{}")||{}; }catch(e){ return {}; }
}

function duelloYaz(ad,v){
try{ localStorage.setItem(duelloAnahtari(ad),JSON.stringify(v)); }catch(e){}
}

/* Sürümü büyük olan kazanır */
function duelloAyrintisiKoy(g){
if(!g)return;
let a=duelloOku("Ayrinti");
if(a[g.id] && a[g.id].surum>g.surum)return;
a[g.id]=g;
duelloYaz("Ayrinti",a);
}

function duelloAyrintisi(id){
return duelloOku("Ayrinti")[id]||null;
}

/* Bitmiş oyunların sunucuya henüz gitmemiş sonuçları (düello ve kişisel turnuva), oyun ve tur numarasına göre ayrı ayrı:
   anahtar "<işlem>|<oyun>|<tur>", değer {islem, govde}. Gönderilen silinir; bağlantı yoksa saklı kalır (tur.js). */
function bekleyenler(){
let b=duelloOku("Bekleyenler");
// Eski biçim: tek yuvada duran düello sonucu da listeye geçer
let eski=duelloOku("Bekleyen");
if(eski.id){
b["duello/bitir|"+eski.id+"|"+eski.idx]={islem:"duello/bitir",govde:eski};
duelloYaz("Bekleyenler",b);
try{ localStorage.removeItem(duelloAnahtari("Bekleyen")); }catch(e){}
}
return b;
}

function bekleyenEkle(islem,govde){
let b=bekleyenler();
let a=islem+"|"+govde.id+"|"+govde.idx;
b[a]={islem:islem,govde:govde};
duelloYaz("Bekleyenler",b);
return a;
}

function bekleyenSil(a){
let b=bekleyenler();
delete b[a];
duelloYaz("Bekleyenler",b);
}

function bekleyenVar(){
return Object.keys(bekleyenler()).length>0;
}

/* Bu oyunun gönderilemeyen sonucu var mı (varken oyunun yeni turu başlamaz: sunucu yarım turu 0 puanla kapatabilir) */
function bekleyenOyunda(id){
return Object.keys(bekleyenler()).some(function(a){ return a.split("|")[1]===id; });
}

/* Gönderilmemiş sonuçlar gider; bu oyununki gidemediyse tur başlamaz */
function bekleyenleriGonderSonraBasla(id){
return bekleyenleriGonder().then(function(){
if(bekleyenOyunda(id))throw new SunucuHatasi("baglanti-yok");
});
}

/* Kelime Serüveni madalyası (oyuncunun oyun dilindeki ilerlemeden): 1 bronz (0-49 seviye; yeni üye bronzla başlar), 2 gümüş (50-79), 3 altın (80-100).
   Serüven kodu henüz yüklenmediyse ve ilerleme eski biçimdeyse null (bir sonraki açılışta gönderilir). */
function seruvenMadalyasi(){
let n;
if(typeof seruvenToplamGecilen==="function")n=seruvenToplamGecilen();
else{
let v;
try{ v=JSON.parse(localStorage.getItem(seruvenAnahtari())||"{}")||{}; }catch(e){ v={}; }
if(Object.keys(v).length && v.surum!==3)return null;
n=0;
Object.keys(v).forEach(function(k){
if(k==="surum" || !Array.isArray(v[k]))return;
n+=v[k].filter(function(y){ return y>0; }).length;
});
}
return n>=80 ? 3 : (n>=50 ? 2 : 1);
}

/* Açılış: profil, oyun listesi (değişen oyunların ayrıntısıyla), giden davetler, düellolar, düello oyuncu listesi.
   Bir oyun açılamazsa ya da liste hafızayla uyuşmazsa bütün oyunlar baştan istenir. */
async function acilis(hepsi){
let h=hepsi ? {surum:HAFIZA_SURUMU,oyunlar:{}} : hafizaOku();
let bilinen={};
Object.keys(h.oyunlar).forEach(function(id){ bilinen[id]=h.oyunlar[id].oyun.surum; });

// Gönderilememiş oyun sonuçları önce gider
if(bekleyenVar() && typeof bekleyenleriGonder==="function"){
try{ await bekleyenleriGonder(); }catch(e){}
}

let ayrinti=duelloOku("Ayrinti");
let duelloBilinen={};
Object.keys(ayrinti).forEach(function(id){ duelloBilinen[id]=ayrinti[id].surum; });

// Haftada bir (perşembe ya da sonra girilen ilk gün) sunucuya "görüldü" bilgisi gider
let hafta=gorulmeHaftasi();
let gorulmeAnahtari="konfetiGorulme_"+hafizaUid();
let gorundu=false;
try{ gorundu=localStorage.getItem(gorulmeAnahtari)!==hafta; }catch(e){}

// Kelime Serüveni madalyası (oyun dili başına) yalnız değişince gönderilir
let madalya=seruvenMadalyasi();
let madalyaDili=oyunDili();
let madalyaAnahtari="konfetiMadalya2_"+madalyaDili+"_"+hafizaUid();
let madalyaGonder=false;
try{ madalyaGonder=madalya!==null && localStorage.getItem(madalyaAnahtari)!==String(madalya); }catch(e){}

let govde={bilinen:bilinen,duelloBilinen:duelloBilinen,gorundu:gorundu};
if(madalyaGonder){ govde.madalya=madalya; govde.madalyaDil=madalyaDili; }
let v=await sunucu("acilis",govde);
if(madalyaGonder && v.profil){ try{ localStorage.setItem(madalyaAnahtari,String(madalya)); }catch(e){} }
if(v.oturum)belgeKaydet(v.oturum);
if(gorundu && v.profil){ try{ localStorage.setItem(gorulmeAnahtari,hafta); }catch(e){} }

v.oyunlar.forEach(function(d){ h.oyunlar[d.oyun.id]=d; });

// Listede olmayan oyunlar hafızadan çıkar
let listede={};
v.liste.forEach(function(k){ listede[k.id]=true; });
Object.keys(h.oyunlar).forEach(function(id){ if(!listede[id])delete h.oyunlar[id]; });

// Listede olup ayrıntısı olmayan turnuva varsa hafıza bozulmuş demektir: bir kez baştan iste
let eksik=v.liste.some(function(k){ return k.kind==="turnuva" && !h.oyunlar[k.id]; });
if(eksik && !hepsi)return acilis(true);

hafizaYaz(h);

// Düello ayrıntıları: yenisi gelenler konur, listede olmayanlar atılır
let listedeD={};
v.duellolar.forEach(function(e){ listedeD[e.id]=true; });
Object.keys(v.duelloAyrinti).forEach(function(id){
let g=v.duelloAyrinti[id];
if(!ayrinti[id] || ayrinti[id].surum<=g.surum)ayrinti[id]=g;
});
Object.keys(ayrinti).forEach(function(id){ if(!listedeD[id])delete ayrinti[id]; });
duelloYaz("Ayrinti",ayrinti);
// Listede olmayan düelloların sohbet çevirileri de telefondan silinir
let ceviri=duelloOku("Ceviri");
Object.keys(ceviri).forEach(function(id){ if(!listedeD[id])delete ceviri[id]; });
duelloYaz("Ceviri",ceviri);
delete v.duelloAyrinti;

v.oyunlar=h.oyunlar;
durumKaydet(v);
return v;
}

/* Açılış bilgisi telefonda saklanır (oyunlar hariç); düellodaki kendi işlemlerimden sonra da güncellenir */
function durumKaydet(v){
try{ localStorage.setItem("konfetiDurum_"+hafizaUid(),JSON.stringify(Object.assign({},v,{oyunlar:undefined}))); }catch(e){}
}

/* Tek oyunun güncel ayrıntısı (oyuna girildiğinde) */
async function oyunAyrintisi(id){
let v=await sunucu("oyun/detay",{id:id});
let h=hafizaOku();
h.oyunlar[id]=v.oyun;
hafizaYaz(h);
if(typeof sunucuDurumu!=="undefined" && sunucuDurumu)sunucuDurumu.oyunlar[id]=v.oyun;
return v.oyun;
}

/* ---------- Anlık bağlantı (sohbet ve turnuvada kelimeler) ----------
   gelen: sunucudan her mesajda çağrılır ({t:"gecmis"|"durum"|"mesaj"|"kelime"|"degisti"|"hata", ...})
   koptu: bağlantı kapanınca çağrılır (isteğe bağlı)
   adresEki: düello sohbetinde "duello=<id>&son=<telefondaki son mesaj numarası>" */
async function oyunaBaglan(oyunId,gelen,koptu,adresEki){
let adres=SUNUCU_ADRESI.replace(/^http/,"ws")+"/api/baglan?"+(adresEki||("oyun="+encodeURIComponent(oyunId)))+"&belge="+encodeURIComponent(await girisBelgesi());
let ws=new WebSocket(adres);
let bekleyen=[];
ws.onopen=function(){
bekleyen.forEach(function(m){ ws.send(m); });
bekleyen=[];
};
ws.onmessage=function(e){
try{ gelen(JSON.parse(e.data)); }catch(err){ console.error(err); }
};
if(koptu)ws.onclose=koptu;
return {
// Bağlantı henüz açılmadıysa mesaj açılınca gönderilir
gonder:function(veri){ if(ws.readyState===1)ws.send(JSON.stringify(veri)); else if(ws.readyState===0)bekleyen.push(JSON.stringify(veri)); },
kapat:function(){ try{ ws.close(); }catch(e){} },
baglanti:ws
};
}
