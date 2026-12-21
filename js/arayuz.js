/* Ortak arayüz parçaları: buton bileşeni (btnHtml) ve oyun odası şablonu (odaCiz).
   Görünüm css/style.css'teki ".btn" ve ".oda" bölümlerinde. */

/* İkon resimleri images/ikon/<ad>.webp; resim yoksa (henüz üretilmediyse) silinir, yerinde sade yer tutucu görünür.
   Yüklenemeyen profil resminin yerine varsayılan profil resmi gelir. */
function resimYuklenemedi(t){
let src=t.getAttribute("src")||"";
if(src.indexOf("avatars/")===0)t.src="images/ikon/varsayilan-profil.svg";
else if(src.indexOf("images/ikon/")===0 && src.endsWith(".webp"))t.remove();
}
document.addEventListener("error",function(e){
if(e.target && e.target.tagName==="IMG")resimYuklenemedi(e.target);
},true);
// Bu dosya yüklenmeden önce hata vermiş sayfa resimleri
document.querySelectorAll("img").forEach(function(t){
if(t.complete && !t.naturalWidth)resimYuklenemedi(t);
});

function ikonHtml(ad,sinif){
return "<span class=\""+(sinif||"btn-ikon")+"\">"+(ad ? "<img src=\"images/ikon/"+ad+".webp\" alt=\"\">" : "")+"</span>";
}

/* Ortak buton.
   o.bicim: "satir" (varsayılan) | "kart" | "buyuk"
   o.tema: "mor", "sari", ... (css'teki tema-* sınıfları)
   o.ikon: ikon dosyasının adı; o.ikonHtml: hazır içerik (ör. profil resmi)
   o.baslik, o.alt, o.hap: yazılar; o.ok:false ise ok yok
   o.onclick, o.id, o.kapali (disabled), o.sinif (ek sınıf), o.rozet (ek html, ör. okunmamış işareti) */
function btnHtml(o){

let h="<button class=\"btn btn-"+(o.bicim||"satir")+" tema-"+(o.tema||"gri")+(o.sinif ? " "+o.sinif : "")+"\"";
if(o.id)h+=" id=\""+o.id+"\"";
if(o.onclick)h+=" onclick=\""+o.onclick+"\"";
if(o.kapali)h+=" disabled";
h+=">";
if(o.rozet)h+=o.rozet;
if(o.ikonHtml)h+="<span class=\"btn-ikon\">"+o.ikonHtml+"</span>";
else if(o.ikon)h+=ikonHtml(o.ikon);
h+="<span class=\"btn-yazi\"><b class=\"btn-baslik\">"+o.baslik+"</b>"+(o.alt ? "<span class=\"btn-alt\">"+o.alt+"</span>" : "")+"</span>";
if(o.hap || o.ok!==false){
h+="<span class=\"btn-durum\">"+(o.hap ? "<span class=\"btn-hap\">"+o.hap+"</span>" : "")+(o.ok!==false ? "<span class=\"btn-ok\">›</span>" : "")+"</span>";
}
h+="</button>";
return h;

}

/* Kalan süre: "2 gün 23 sa" / "8 sa 59 dk" */
function kalanSureYazi(ms){
ms=Math.max(0,ms);
let gun=Math.floor(ms/86400000),sa=Math.floor((ms%86400000)/3600000),dk=Math.floor((ms%3600000)/60000);
return gun>0 ? gun+" gün "+sa+" sa" : sa+" sa "+dk+" dk";
}

/* ===== Oyun odası şablonu =====
   Turnuvalar (günlük, haftalık, bireysel) ve düellolar aynı sayfa düzenini kullanır:
   başlık (ikon + başlık + alt yazı), ana eylem butonu, bilgi satırı (kalan süre, ilerleme, ikincil butonlar),
   sıralama, oyun bilgisi, en altta sohbet (sohbetAc yazar).
   v: {tema, ikon | ikonHtml, baslik, alt,
       eylem: {yazi, onclick, kapali},
       bilgi: [{etiket, deger}], ikincil: [btnHtml seçenekleri],
       siralamaBaslik, siralama: [{ad, avatar | avatarHtml, puan, alt, ben, onclick}], siralamaNot,
       oyunlar: [{baslik, durum, satirlar:[html]}] } */
function odaCiz(ekranId,v){

let ekran=document.getElementById(ekranId);
ekran.className=ekran.className.replace(/\btema-\S+/g,"").trim()+" tema-"+v.tema;

ekran.querySelector(".sayfa-baslik").innerHTML=(v.ikonHtml ? "<span class=\"sayfa-baslik-ikon\">"+v.ikonHtml+"</span>" : ikonHtml(v.ikon,"sayfa-baslik-ikon"))
+"<span class=\"sayfa-baslik-yazi\"><b>"+v.baslik+"</b><small>"+v.alt+"</small></span>";

let ust="";
if(v.eylem)ust+=btnHtml({bicim:"buyuk",tema:v.tema,sinif:"oda-eylem",baslik:v.eylem.yazi,onclick:v.eylem.onclick,kapali:v.eylem.kapali,ok:!v.eylem.kapali});
ust+="<div class=\"oda-bilgi\">";
(v.bilgi||[]).forEach(function(b){
ust+="<span class=\"oda-cip\"><small>"+b.etiket+"</small><b>"+b.deger+"</b></span>";
});
(v.ikincil||[]).forEach(function(b){
ust+=btnHtml(Object.assign({tema:v.tema,sinif:"oda-ikincil",ok:false},b));
});
ust+="</div>";
ekran.querySelector(".oda-ust").innerHTML=ust;

let alt="<div class=\"oda-bolum-baslik\">"+v.siralamaBaslik+"</div><div class=\"oda-liste\">";
if(!v.siralama.length)alt+="<p class=\"oda-bos\">Henüz kimse oynamadı.</p>";
v.siralama.forEach(function(s,i){
alt+="<div class=\"oda-satir"+(s.ben ? " oda-ben" : "")+"\">";
alt+="<span class=\"oda-sira"+(i<3 ? " oda-sira-"+(i+1) : "")+"\">"+(i+1)+"</span>";
alt+="<span class=\"oda-avatar\">"+(s.avatarHtml!=null ? s.avatarHtml : avatarHtml(s.avatar))+"</span>";
alt+="<span class=\"oda-ad\"><b"+(s.onclick ? " onclick=\""+s.onclick+"\"" : "")+">"+s.ad+"</b>"+(s.alt ? "<small>"+s.alt+"</small>" : "")+"</span>";
alt+="<span class=\"oda-puan\"><small>Puan</small><b>"+s.puan+"</b></span>";
alt+="</div>";
});
alt+="</div>";
if(v.siralamaNot)alt+="<p class=\"oda-not\">"+v.siralamaNot+"</p>";

if(v.oyunlar && v.oyunlar.length){
alt+="<div class=\"oda-bolum-baslik\">OYUN BİLGİSİ</div><div class=\"oda-liste\">";
v.oyunlar.forEach(function(o){
alt+="<div class=\"oda-oyun\"><div class=\"oda-oyun-ust\"><b>"+o.baslik+"</b><span>"+(o.durum||"")+"</span></div>";
(o.satirlar||[]).forEach(function(s){ alt+="<div class=\"oda-oyun-satir\">"+s+"</div>"; });
alt+="</div>";
});
alt+="</div>";
}

ekran.querySelector(".oda-alt").innerHTML=alt;

}

/* Turnuva sohbetinde her oyuncunun adı ayrı renkte (açık zeminde okunur koyu tonlar; ada göre hep aynı renk) */
const SOHBET_RENKLERI=["#0b72d9","#c2410c","#7c3aed","#0f766e","#be123c","#4d7c0f","#a16207","#1d4ed8","#9d174d","#0e7490"];
function sohbetAdRengi(ad){
let h=0;
for(let i=0;i<ad.length;i++)h=(h*31+ad.charCodeAt(i))>>>0;
return SOHBET_RENKLERI[h%SOHBET_RENKLERI.length];
}
