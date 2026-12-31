/* Düellolar: Oyunlarım listeleri, İstekler, düello açma ve cevap, düello oyuncu listesi,
   düello ayrıntısı ve anlık sohbet. Bilgiler açılışta sunucudan gelir (sunucuDurumu). */

let duelloSohbeti=null;   // açık sohbet bağlantısı
let sohbetOyunu=null;     // açık sohbetin oyunu (bağlantı koparsa yeniden kurulur)
let sohbetYenidenDene=null;

/* Açılış bilgisini yeniler ve görünen listeleri çizer. Sunucuya yalnızca açılışta ve bildirim gelince (zorla) sorulur;
   kendi düello işlemlerim listeye telefonda işlenir. */
function oyunlariYenile(zorla){

if(!currentUser || currentUser.isGuest)return Promise.resolve();

if(!zorla){
oyunListeleriniCiz();
return Promise.resolve();
}

return acilis().then(function(v){
sunucuDurumu=v;
currentUserFriends=v.arkadaslik.arkadaslar.map(function(a){ return a.username; });
oyunListeleriniCiz();
}).catch(function(e){
console.error("Oyunlar yenilenemedi:",e);
});

}

/* Eski adlarla çağrılan yerler için */
function renderOngoingList(){ oyunlariYenile(); }
function renderHistoryList(){ oyunListeleriniCiz(); }
function renderChallengesList(){ oyunListeleriniCiz(); }
function updateChallengeBadge(){ oyunListeleriniCiz(); }

/* ---------- Düello kayıtları ----------
   Açılışta kullanıcı odasından gelen liste (sunucuDurumu.duellolar) ve telefonda tutulan ayrıntı birleştirilip
   eski görünümdeki biçime (oyun + iki oyuncu + turlar) çevrilir; kartlar ve ayrıntı sayfası bu biçimi çizer. */

function duelloKayitlari(){
if(!sunucuDurumu)return [];
if(!sunucuDurumu.duellolar)sunucuDurumu.duellolar=[];
return sunucuDurumu.duellolar;
}

function duelloKaydi(id){
return duelloKayitlari().find(function(e){ return e.id===id; })||null;
}

function duelloD(e){

let g=duelloAyrintisi(e.id);
let n=g ? g.n : (e.f||3);
let benT=[],rakipT=[];

for(let i=0;i<n;i++){
let o=g && g.oyunlar[i];
if(o && o.ben)benT.push({idx:i,bitti:o.ben.bitti,puan:o.ben.puan,kelimeler:o.ben.kelimeler,harfler:o.ben.harfler});
// Rakip oyunları sırayla oynar: kullanıcı odasındaki sayı ayrıntıdan yeniyse o geçerli
let rb=(o && o.rakip && o.rakip.bitti) || i<(e.rd||0) || (e.rakip && e.rakip.bilgisayar);
if(rb){
let puan=(o && o.rakip && o.rakip.puan!==null && o.rakip.puan!==undefined) ? o.rakip.puan : (e.rp && e.rp[i]!==undefined ? e.rp[i] : null);
rakipT.push({idx:i,bitti:true,puan:puan,kelimeler:o && o.rakip ? o.rakip.kelimeler : null});
}
}

return {
oyun:{id:e.id,format:n,status:e.d,endsAt:e.b,createdAt:e.z,acikOyun:g ? g.acik : n,opponent:e.rakip.bilgisayar ? "bilgisayar" : "arkadas"},
oyuncular:[
{ben:true,status:"katildi",username:currentUser.username,avatar:currentUser.avatarEmoji,turlar:benT},
{ben:false,status:"katildi",username:e.rakip.username,avatar:e.rakip.avatar,kelimeSayisi:e.rakip.kelimeSayisi,dil:(g && g.rakipDil) || e.rakip.dil || null,turlar:rakipT}
],
sonuc:e.s || (g && g.sonuc) || null,
kayit:e
};

}

/* Okunmamış mesaj: kullanıcı odasındaki son mesaj zamanı, telefonda okunan son zamandan yeni */
function mesajOkunmadi(e){
return !!e.sm && e.sm>(duelloOku("Okunan")[e.id]||0);
}

function mesajOkundu(id,zaman){
let o=duelloOku("Okunan");
if((o[id]||0)>=zaman)return;
o[id]=zaman;
duelloYaz("Okunan",o);
}

/* ---------- Yardımcılar ---------- */

function benBul(d){ return d.oyuncular.find(function(o){ return o.ben; }); }
function rakipBul(d){ return d.oyuncular.find(function(o){ return !o.ben; }); }
function turBul(o,i){ return o ? o.turlar.find(function(x){ return x.idx===i; }) : null; }

function siradakiTurum(d){

let ben=benBul(d);
if(!ben || ben.status!=="katildi" || d.oyun.status!=="suruyor")return null;

for(let i=0;i<d.oyun.acikOyun;i++){
let t=turBul(ben,i);
if(!t || !t.bitti)return {idx:i,basladi:!!t};
}
return null;

}

function kalanSaat(bitis){
return Math.max(0,Math.floor((bitis-Date.now())/3600000));
}

/* Kartların sırası (eski düzen): bekleyenler alta, yeniler üste */
function oyOrder(waiting,tsSeconds){
let minutes=Math.floor(Math.max(0,(tsSeconds||0)-1577836800)/60);
return (waiting ? 20000000 : 0)+Math.max(0,10000000-minutes);
}

/* Rakibin adı ve görünümü */
function rakipGorunumu(d){
let r=rakipBul(d);
let bilgisayar=d.oyun.opponent==="bilgisayar";
return {
ad:bilgisayar ? "Bilgisayar" : (r ? r.username : "?"),
avatar:bilgisayar ? "🤖" : ((r && r.avatar)||"👤"),
kelimeSayisi:bilgisayar ? null : (r ? r.kelimeSayisi||0 : 0),
dil:bilgisayar ? null : (r ? r.dil : null),
bilgisayar:bilgisayar
};
}

function profilTiki(g,kaynak){
return g.bilgisayar ? "" : " onclick=\"viewUserProfile('"+g.ad+"','"+kaynak+"')\"";
}

/* Benim oynadığım oyunlardaki toplamlar (rakibin toplamı da yalnızca o oyunlardan) */
function duelloToplamlari(d){
let ben=benBul(d),r=rakipBul(d);
let benim=0,rakibin=0,oynadigim=0;
for(let i=0;i<d.oyun.format;i++){
let t=turBul(ben,i);
if(!t || !t.bitti)continue;
oynadigim++;
benim+=t.puan||0;
let rt=turBul(r,i);
if(rt && rt.bitti)rakibin+=rt.puan||0;
}
return {benim:benim,rakibin:rakibin,oynadigim:oynadigim};
}

/* ---------- Gizlenen kartlar (uzun basınca "Vazgeç") ---------- */

function gizliAnahtar(){ return "konfetiGizli_"+(currentUser ? currentUser.uid : ""); }

function gizliler(){
try{ return JSON.parse(localStorage.getItem(gizliAnahtar())||"{}"); }catch(e){ return {}; }
}

function gizliYaz(m){
try{ localStorage.setItem(gizliAnahtar(),JSON.stringify(m)); }catch(e){}
}

/* ---------- Listeler ---------- */

function devamKartiHtml(k,d){

let g=rakipGorunumu(d);
let ben=benBul(d),r=rakipBul(d);
let toplam=d.oyun.format;

let simdiki=0;
for(;simdiki<toplam;simdiki++){
let a=turBul(ben,simdiki),b=g.bilgisayar ? a : turBul(r,simdiki);
if(!(a && a.bitti && b && b.bitti))break;
}
if(simdiki>=toplam)simdiki=toplam-1;
let oynadim=!!(turBul(ben,simdiki) && turBul(ben,simdiki).bitti);
let sira=siradakiTurum(d);

let saat=kalanSaat(d.oyun.endsAt);
let durum=oynadim ? (simdiki+1)+". oyun ⏳ "+saat+" saat" : simdiki+"/"+toplam+" ⏳ "+saat+" saat";
let tik=profilTiki(g,"ongoing");

// Bildirim olan kart (sıra bende ya da okunmamış mesaj var) hafif yeşil
let bildirim=sira || (d.kayit && mesajOkunmadi(d.kayit));
let h="<div class=\"oy-card"+(bildirim ? " oy-bildirim" : "")+"\" style=\"order:"+oyOrder(!sira,Math.floor((d.oyun.createdAt||0)/1000))+"\" data-lp-id=\""+d.oyun.id+"\" data-lp-type=\"ongoing\">";
h+="<div class=\"oy-avatar-col\">";
h+="<div class=\"oy-avatar-ring\""+tik+"><div class=\"oy-avatar\">"+avatarHtml(g.avatar)+"</div></div>";
if(!g.bilgisayar)h+="<div class=\"oy-word-count\">"+g.kelimeSayisi+"</div>";
h+="</div>";
h+="<div class=\"oy-content\">";
h+="<div class=\"oy-card-header\">";
h+="<div class=\"oy-user-info\"><span class=\"clickable-name oy-username\""+tik+">"+g.ad+"</span>"+dilEtiketi(g.dil)+"</div>";
h+="<span class=\"oy-status\">"+durum+"</span>";
h+="</div>";

let oyna="";
if(sira)oyna="<button class=\"oy-btn "+(sira.basladi ? "oy-btn-continue" : "oy-btn-play")+"\" onclick=\"playChallenge('"+d.oyun.id+"')\"><i class=\"fa-solid fa-play\"></i> "+(sira.basladi ? "Devam Et" : "Oyna")+"</button>";

h+="<div class=\"oy-actions\">";
h+="<button class=\"oy-btn oy-btn-view\" onclick=\"openChallengeDetail('"+d.oyun.id+"',null,null,'ongoing')\"><i class=\"fa-solid fa-eye\"></i> Görüntüle</button>";
h+=oyna;
h+="<button class=\"oy-btn oy-btn-msg\" onclick=\"openChallengeDetail('"+d.oyun.id+"',null,null,'ongoing')\"><i class=\"fa-solid fa-comment-dots\"></i> Mesaj"+mesajRozeti(d)+"</button>";
h+="</div>";
h+="</div>";
h+="</div>";
return h;

}

function mesajRozeti(d){
return "<span class=\"badge\""+(d.kayit && mesajOkunmadi(d.kayit) ? "" : " style=\"display:none;\"")+">•</span>";
}

function gecmisKartiHtml(k,d){

let g=rakipGorunumu(d);
let toplam=d.oyun.format;
let s=d.sonuc||{kazandi:0,benim:0,rakibin:0};

// Kazanan: kazanılan oyun sayısı, eşitlikte toplam puan (sunucu hesaplar)
let sonuc;
if(d.oyun.status==="doldu")sonuc="⌛ Süresi doldu";
else if(s.kazandi>0)sonuc=toplam===1 ? "🎉 Kazandın" : "🎉 Seri kazanıldı";
else if(s.kazandi<0)sonuc=toplam===1 ? "😔 Kaybettin" : "😔 Seri kaybedildi";
else sonuc=toplam===1 ? "🤝 Berabere" : "🤝 Seri berabere";
let t={benim:s.benim,rakibin:s.rakibin};

let meydanOku=g.bilgisayar ? "challengeComputerFromHistory()" : "challengeFromProfile('"+g.ad+"')";
let tik=profilTiki(g,"oyunlarim");

let h="<div class=\"oy-card\" style=\"order:"+oyOrder(false,Math.floor((d.oyun.endsAt||0)/1000))+"\" data-lp-id=\""+d.oyun.id+"\" data-lp-type=\"history\">";
h+="<div class=\"oy-avatar-col\">";
h+="<div class=\"oy-avatar-ring\""+tik+"><div class=\"oy-avatar\">"+avatarHtml(g.avatar)+"</div></div>";
if(!g.bilgisayar)h+="<div class=\"oy-word-count\">"+g.kelimeSayisi+"</div>";
h+="</div>";
h+="<div class=\"oy-content\">";
h+="<div class=\"oy-card-header\">";
h+="<div class=\"oy-user-info\"><span class=\"clickable-name oy-username\""+tik+">"+g.ad+"</span>"+dilEtiketi(g.dil)+"</div>";
h+="<span class=\"oy-status\">"+sonuc+(d.oyun.status==="doldu" ? "" : " · "+t.benim+"-"+t.rakibin)+"</span>";
h+="</div>";
h+="<div class=\"oy-actions\">";
h+="<button class=\"oy-btn oy-btn-view\" onclick=\"openChallengeDetail('"+d.oyun.id+"',null,null,'oyunlarim')\"><i class=\"fa-solid fa-eye\"></i> Görüntüle</button>";
h+="<button class=\"oy-btn oy-btn-brown\" onclick=\""+meydanOku+"\">⚔️ Meydan Oku</button>";
h+="<button class=\"oy-btn oy-btn-msg\" onclick=\"openChallengeDetail('"+d.oyun.id+"',null,null,'oyunlarim')\"><i class=\"fa-solid fa-comment-dots\"></i> Mesaj"+mesajRozeti(d)+"</button>";
h+="</div>";
h+="</div>";
h+="</div>";
return h;

}

/* İstekler: gelen düello daveti (Kabul Et / Reddet) ya da gönderdiğim davet */
function istekKartiHtml(o){

let tik=" onclick=\"viewUserProfile('"+o.ad+"','istekler')\"";

let h="<div class=\"oy-card\" data-challenge-id=\""+o.id+"\" data-lp-id=\""+o.id+"\" data-lp-type=\""+(o.gelen ? "request" : "giden")+"\">";
h+="<div class=\"oy-avatar-ring\""+tik+"><div class=\"oy-avatar\">"+avatarHtml(o.avatar||"👤")+"</div></div>";
h+="<div class=\"oy-content\">";
h+="<div class=\"oy-card-header\">";
h+="<div class=\"oy-user-info\"><span class=\"clickable-name oy-username\""+tik+">"+o.ad+"</span></div>";

if(o.durum==="kabul")h+="<span class=\"oy-status\">✅ Kabul edildi</span>";
else if(o.durum==="bekliyor")h+="<span class=\"oy-status\">"+(o.gelen ? "📩 " : "⏳ ")+o.saat+" saat</span>";
else if(o.durum==="dustu")h+="<span class=\"oy-status\">⌛ Süresi doldu</span>";
else if(o.durum==="red")h+="<span class=\"oy-status\">🚫 Reddedildi</span>";

h+="</div>";

if(o.durum==="kabul"){
h+="<div class=\"oy-status\" style=\"text-align:left;white-space:normal;margin-top:2px;color:#2ecc71;font-weight:700;\">Oyunlarım menüsünden oynayabilirsin.</div>";
}
else if(o.durum==="bekliyor" && o.gelen){
h+="<div class=\"oy-actions\">";
h+="<button class=\"oy-btn oy-btn-accept\" onclick=\"respondChallenge('"+o.id+"',true)\">✅ Kabul Et</button>";
h+="<button class=\"oy-btn oy-btn-decline\" onclick=\"respondChallenge('"+o.id+"',false)\">❌ Reddet</button>";
h+="</div>";
}
else if(o.durum==="bekliyor"){
h+="<div class=\"oy-status\" style=\"text-align:left;white-space:normal;margin-top:2px;\">Kabul bekleniyor, "+o.saat+" saat içinde cevap verilmezse iptal olur.</div>";
}

h+="</div>";
h+="</div>";
return h;

}

/* Kişisel turnuva kartı (devam eden, geçmiş ya da davet) */
function turnuvaKartiHtml(k,d,gecmis,davet){

let katilanlar=d.oyuncular.filter(function(o){ return o.status==="katildi"; });
let kurucu=katilanlar[0];
let baslik=d.oyun.name ? yaziOlarak(d.oyun.name) : ((kurucu ? kurucu.username : "?")+"'in Turnuvası");
let sira=siradakiTurum(d);
let tur=gecmis ? "tournament-past" : (davet ? "tournament-invite" : "tournament-ongoing");
let sira2=davet ? "" : " style=\"order:"+oyOrder(gecmis ? false : !sira,Math.floor(((gecmis ? d.oyun.endsAt : d.oyun.createdAt)||0)/1000))+"\"";

// Devam eden turnuvada sıra bendeyse kart hafif yeşil
let h="<div class=\"oy-card"+(!gecmis && !davet && sira ? " oy-bildirim" : "")+"\""+sira2+" data-lp-id=\""+d.oyun.id+"\" data-lp-type=\""+tur+"\">";
h+="<div class=\"oy-shield\"><div class=\"oy-shield-inner\"><span class=\"oy-swords\">🏆</span></div></div>";
h+="<div class=\"oy-content\">";
h+="<div class=\"oy-card-header\">";
h+="<div class=\"oy-user-info\"><span class=\"oy-username\">"+baslik+"</span></div>";
h+="<span class=\"oy-status\">"+katilanlar.length+" oyuncu · "+d.oyun.format+" oyun"+(gecmis||davet ? "" : " ⏳ "+kalanSaat(d.oyun.endsAt)+" saat")+"</span>";
h+="</div>";

if(davet){

if(kurucu)h+="<div class=\"oy-status\" style=\"text-align:left;white-space:normal;margin-top:2px;margin-bottom:8px;\">"+kurucu.username+" seni turnuvaya davet etti.</div>";
h+="<div class=\"oy-actions\">";
h+="<button class=\"oy-btn oy-btn-accept\" onclick=\"respondChallenge('"+d.oyun.id+"',true)\"><i class=\"fa-solid fa-trophy\"></i> Katıl</button>";
h+="<button class=\"oy-btn oy-btn-decline\" onclick=\"respondChallenge('"+d.oyun.id+"',false)\"><i class=\"fa-solid fa-xmark\"></i> Reddet</button>";
h+="</div>";

}
else{

let ben=benBul(d);
let kilitli=false;
for(let i=d.oyun.acikOyun;i<d.oyun.format;i++){ if(!(turBul(ben,i) && turBul(ben,i).bitti))kilitli=true; }

h+="<div class=\"oy-actions\">";
h+="<button class=\"oy-btn oy-btn-view\" onclick=\"kisiselTurnuvaAc('"+d.oyun.id+"')\"><i class=\"fa-solid fa-eye\"></i> Görüntüle</button>";
if(!gecmis){
if(sira)h+="<button class=\"oy-btn oy-btn-play\" onclick=\"playChallenge('"+d.oyun.id+"')\"><i class=\"fa-solid fa-play\"></i> Oyna</button>";
else h+="<button class=\"oy-btn oy-btn-play\" disabled><i class=\"fa-solid fa-check\"></i> "+(kilitli ? "Bugün tamam" : "Oynadın")+"</button>";
}
h+="<button class=\"oy-btn oy-btn-msg\" onclick=\"kisiselTurnuvaAc('"+d.oyun.id+"')\"><i class=\"fa-solid fa-comment-dots\"></i> Mesaj<span class=\"badge\" style=\"display:none;\">0</span></button>";
h+="</div>";

}

h+="</div>";
h+="</div>";
return h;

}

/* Oyunlarım listeleri yalnız içerikleri değişince yeniden yazılır (bilgi değişince ya da kalan saat değişince).
   Oyunlarım kapalıyken yalnız Oyunlar sekmesi hazır tutulur: değişince arka planda yazılıp yerleştirilir (dakikada bir
   kalan saate de bakılır). Geçmiş Oyunlar ve İstekler Oyunlarım açılınca telefon boşta kalınca yazılır
   (yeni çizim gelirse eskisi atlanır). */
let digerSekmeCizimNo=0;
let yazilanListeler={};      // ekrandaki son HTML (değişmediyse yeniden yazılmaz)

function oyunListeleriniCiz(sadeceOyunlar){

if(!sunucuDurumu)return;

let acik=document.getElementById("historyScreen").style.display==="block";
let l=oyunListeleriHtml();
let bosta=window.requestIdleCallback ? function(f){ requestIdleCallback(f,{timeout:300}); } : function(f){ setTimeout(f,30); };

let yaz=function(id){
if(yazilanListeler[id]===l.html[id])return false;
let el=document.getElementById(id);
if(!el)return false;
el.innerHTML=l.html[id];
yazilanListeler[id]=l.html[id];
return true;
};

let oyunlarYazildi=yaz("oyTourOngoing");
oyunlarYazildi=yaz("ongoingList") || oyunlarYazildi;
// Kapalıyken yazıldıysa sayfa arka planda bir kez yerleştirilir (açılışta beklenmesin)
if(oyunlarYazildi && !acik)bosta(function(){ sayfayiOncedenCiz("historyScreen",null); });

let no=++digerSekmeCizimNo;
if(!sadeceOyunlar && acik)bosta(function(){
if(no!==digerSekmeCizimNo)return;
["oyTourPast","oyTourInvites","historyList","challengesList"].forEach(yaz);
});

rozetYaz("ongoingBadge",l.siraBende);
rozetYaz("tabBadge",l.gelenSayi);
rozetYaz("gamesBadge",0);
rozetYaz("historyBadge",l.siraBende+l.gelenSayi);
// Ana sayfadaki Oyunlarım kartının durum hapı: devam eden oyun (düello + turnuva) sayısı
let hap=document.getElementById("anaOyunlarDurum");
if(hap)hap.textContent=l.devamSayi+" oyun";

}

// Kalan saatler değişince Oyunlar sekmesi de güncellensin (değişmediyse hiçbir şey yazılmaz)
setInterval(function(){
if(currentUser && !currentUser.isGuest && sunucuDurumu)oyunListeleriniCiz(true);
},60000);

/* Oyunlarım'daki listelerin HTML'i ve rozet sayıları */
function oyunListeleriHtml(){

let gizli=gizliler();
let gizliYeni={};

let devam="",gecmis="",istekler="";
let tDevam="",tGecmis="",tDavet="";
let siraBende=0,gelenSayi=0;
let gecmisSayi=0,tGecmisSayi=0;
let devamSayi=0;

// Kişisel turnuvalar
let liste=sunucuDurumu.liste.filter(function(k){ return k.kind==="turnuva"; });
liste.sort(function(a,b){ return (b.bitis||0)-(a.bitis||0); });

liste.forEach(function(k){

let d=sunucuDurumu.oyunlar[k.id];
if(!d)return;
if(gizli[k.id]){ gizliYeni[k.id]=true; return; }

if(k.durum==="davetli"){
if(k.bitti)return;
gelenSayi++;
tDavet+=turnuvaKartiHtml(k,d,false,true);
return;
}

if(k.bitti){
if(d.oyun.status!=="bitti")return;
if(tGecmisSayi++<20)tGecmis+=turnuvaKartiHtml(k,d,true,false);
return;
}

if(siradakiTurum(d))siraBende++;
devamSayi++;
tDevam+=turnuvaKartiHtml(k,d,false,false);

});

// Düellolar (gelen ve giden istekler İstekler'de)
let istekDurumu={giden:"bekliyor",red:"red",dustu:"dustu"};
duelloKayitlari().slice().sort(function(a,b){ return (b.bz||b.z||0)-(a.bz||a.z||0); }).forEach(function(e){

if(gizli[e.id]){ gizliYeni[e.id]=true; return; }

// Kabul ettiğim istek 10 saniye İstekler'de kalır; sunucu kabulü onaylayınca oyun aynı anda Oyunlarım'a da düşer
if(yeniKabul[e.id]){
istekler+=istekKartiHtml({id:e.id,ad:e.rakip.username,avatar:e.rakip.avatar,gelen:true,durum:"kabul",saat:0});
if(e.d!=="suruyor")return;
}
if(e.d==="gelen"){
gelenSayi++;
istekler+=istekKartiHtml({id:e.id,ad:e.rakip.username,avatar:e.rakip.avatar,gelen:true,durum:"bekliyor",saat:kalanSaat(e.b)});
return;
}
if(istekDurumu[e.d]){
istekler+=istekKartiHtml({id:e.id,ad:e.rakip.username,avatar:e.rakip.avatar,gelen:false,durum:istekDurumu[e.d],saat:kalanSaat(e.b)});
return;
}

let d=duelloD(e);
if(e.d==="bitti" || e.d==="doldu"){
if(gecmisSayi++<20)gecmis+=gecmisKartiHtml(e,d);
return;
}
if(siradakiTurum(d))siraBende++;
devamSayi++;
devam+=devamKartiHtml(e,d);

});

// Gönderdiğim turnuva davetleri (kabul edilenler Oyunlarım'a geçer)
sunucuDurumu.giden.slice().sort(function(a,b){ return b.zaman-a.zaman; }).forEach(function(g){
if(g.durum==="kabul" || gizli[g.oyunId+":"+g.username]){ if(gizli[g.oyunId+":"+g.username])gizliYeni[g.oyunId+":"+g.username]=true; return; }
istekler+=istekKartiHtml({id:g.oyunId+":"+g.username,ad:g.username,avatar:g.avatar,gelen:false,durum:g.durum,saat:kalanSaat(g.zaman+7*86400000)});
});

gizliYaz(gizliYeni);

return {
html:{
oyTourOngoing:tDevam,
ongoingList:devam || "<p>Şu an oynamayı bekleyen bir oyunun yok.</p>",
oyTourPast:tGecmis,
oyTourInvites:tDavet,
historyList:gecmis || "<p>Henüz oynanmış bir oyun yok.</p>",
challengesList:istekler || "<p>Bekleyen bir meydan okuma isteğin yok.</p>"
},
siraBende:siraBende,
gelenSayi:gelenSayi,
devamSayi:devamSayi
};

}

function rozetYaz(id,sayi){

let el=document.getElementById(id);
if(!el)return;
el.innerHTML=sayi;
el.style.display=sayi>0 ? "flex" : "none";

}

/* ---------- Kartı uzun basınca: biten oyunda Sil, diğerlerinde Vazgeç ---------- */

let longPressTimer=null;

function initLongPressHandlers(){

document.addEventListener("touchstart",handleLongPressStart,{passive:true});
document.addEventListener("mousedown",handleLongPressStart);
document.addEventListener("touchend",cancelLongPress);
document.addEventListener("touchmove",cancelLongPress);
document.addEventListener("mouseup",cancelLongPress);
document.addEventListener("mouseleave",cancelLongPress);

}

function handleLongPressStart(e){

let cardEl=e.target.closest(".oy-card[data-lp-id]");
if(!cardEl)return;

longPressTimer=setTimeout(function(){
showCardActionOverlay(cardEl);
longPressTimer=null;
},550);

}

function cancelLongPress(){

if(longPressTimer){
clearTimeout(longPressTimer);
longPressTimer=null;
}

}

function showCardActionOverlay(cardEl){

if(cardEl.querySelector(".oy-lp-overlay"))return;

let type=cardEl.getAttribute("data-lp-type");
let id=cardEl.getAttribute("data-lp-id");

let isDirect=(type==="history" || type==="tournament-past");
let actionLabel=isDirect ? "🗑️ Sil" : "🚫 Vazgeç";
let actionColor=isDirect ? "#e74c3c" : "#e67e22";

let overlay=document.createElement("div");
overlay.className="oy-lp-overlay";
overlay.style.cssText="position:absolute;inset:0;background:rgba(15,23,42,0.55);backdrop-filter:blur(2px);-webkit-backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;gap:8px;z-index:5;border-radius:inherit;";

let actionBtn=document.createElement("button");
actionBtn.textContent=actionLabel;
actionBtn.style.cssText="background:"+actionColor+";color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12px;";
actionBtn.onclick=function(ev){
ev.stopPropagation();
handleCardAction(type,id,cardEl);
};

let cancelBtn=document.createElement("button");
cancelBtn.textContent="İptal";
cancelBtn.style.cssText="background:#334155;color:#fff;border:none;border-radius:8px;padding:8px 14px;font-weight:700;font-size:12px;";
cancelBtn.onclick=function(ev){
ev.stopPropagation();
overlay.remove();
};

overlay.appendChild(actionBtn);
overlay.appendChild(cancelBtn);

if(getComputedStyle(cardEl).position==="static")cardEl.style.position="relative";

cardEl.appendChild(overlay);

setTimeout(function(){

function outsideHandler(ev){
if(!overlay.contains(ev.target)){
overlay.remove();
document.removeEventListener("click",outsideHandler);
document.removeEventListener("touchstart",outsideHandler);
}
}

document.addEventListener("click",outsideHandler);
document.addEventListener("touchstart",outsideHandler);

},50);

}

function handleCardAction(type,id,cardEl){

if(type==="history" || type==="tournament-past")deleteChallengeItem(id);
else{
// Süren oyun ve istekler yalnızca bu telefonda gizlenir
let m=gizliler();
m[id]=true;
gizliYaz(m);
}

animateCardRemoval(cardEl,function(){ oyunListeleriniCiz(); });

}

function animateCardRemoval(cardEl,onDone){

if(!cardEl){
if(onDone)onDone();
return;
}

let startHeight=cardEl.offsetHeight;

cardEl.style.overflow="hidden";
cardEl.style.maxHeight=startHeight+"px";
cardEl.style.transition="max-height 0.7s ease, opacity 0.6s ease, transform 0.6s ease, margin 0.7s ease, padding 0.7s ease";

requestAnimationFrame(function(){
requestAnimationFrame(function(){
cardEl.style.opacity="0";
cardEl.style.transform="translateY(-8px) scale(0.98)";
cardEl.style.maxHeight="0px";
cardEl.style.marginTop="0px";
cardEl.style.marginBottom="0px";
cardEl.style.paddingTop="0px";
cardEl.style.paddingBottom="0px";
});
});

setTimeout(function(){
cardEl.remove();
if(onDone)onDone();
},720);

}

initLongPressHandlers();

/* Biten oyunu kendi listemden siler (sunucuda) */
function deleteChallengeItem(id){

let duello=!!duelloKaydi(id);

sunucu(duello ? "duello/gizle" : "oyun/gizle",{id:id}).then(function(){
if(duello)sunucuDurumu.duellolar=sunucuDurumu.duellolar.filter(function(e){ return e.id!==id; });
else{
sunucuDurumu.liste=sunucuDurumu.liste.filter(function(k){ return k.id!==id; });
delete sunucuDurumu.oyunlar[id];
}
durumKaydet(sunucuDurumu);
oyunListeleriniCiz();
}).catch(function(e){
showTopNotification(hataMetni(e));
});

}

function challengeComputerFromHistory(){

pendingOpponentChoice={type:"computer",opponent:"Bilgisayar"};
showModalChallengeStart();

}

/* ---------- Düello açma ve cevap ---------- */

/* Düello biçimleri ve süreleri (arkadaş, bilgisayar ve rastgele düellolarda aynı; süre kabul ya da eşleşme anında başlar) */
const DUELLO_SURELERI={1:24*3600000,3:48*3600000};

/* Bekleyen rastgele eşleşme isteği (süresi geçmişse yok sayılır) */
function rastgeleBekleyen(){
let r=sunucuDurumu && sunucuDurumu.rastgele;
return r && r.bitis>Date.now() ? r : null;
}

/* 20 düello sınırı: süren düellolar ve bekleyen rastgele istek */
function devamEdenSayisi(){
return duelloKayitlari().filter(function(e){ return e.d==="suruyor"; }).length+(rastgeleBekleyen() ? 1 : 0);
}

/* ---------- Rastgele Oyna ---------- */

const RASTGELE_DUGMELERI={1:"rastgeleCetrefilli1Btn",3:"rastgeleCetrefilli3Btn",0:"rastgeleHerhangiBtn"};
const RASTGELE_ALT_YAZI={1:"1 oyun · 24 saat",3:"3 oyun · 48 saat",0:"1 ya da 3 oyun · hemen eşleş"};

/* Bekleyen istek varsa o seçenek "Rakip aranıyor" olur ve soluklaşır; dokununca uyarı çıkar
   (istek eşleşince ya da 12 saat dolunca biter) */
function rastgeleEkraniCiz(){
let r=rastgeleBekleyen();
Object.keys(RASTGELE_DUGMELERI).forEach(function(b){
let dugme=document.getElementById(RASTGELE_DUGMELERI[b]);
let bekleyen=r && String(r.bicim)===b;
dugme.style.opacity=bekleyen ? "0.55" : "";
dugme.querySelector(".menu-copy span").textContent=bekleyen
? "Rakip aranıyor… "+Math.max(1,Math.ceil((r.bitis-Date.now())/3600000))+" saat kaldı"
: RASTGELE_ALT_YAZI[b];
});
}

let rastgeleIsteniyor=false;

/* secili: bekleyen isteğin kendi düğmesine dokunuldu */
function rastgeleUyariGoster(r,secili){
let ad=r.bicim===1 ? "Çetrefilli 1 oyun" : r.bicim===3 ? "Çetrefilli 3 oyun" : "Herhangi biri";
let html="<div style=\"text-align:center;padding:6px 4px 2px 4px;\">";
html+="<div style=\"font-size:34px;margin-bottom:8px;\">⚠️</div>";
if(secili)html+="<p style=\"font-size:16px;font-weight:800;color:#192a56;margin:0;\">Rastgele eşleşme isteği iptal edilemez</p>";
else{
html+="<p style=\"font-size:16px;font-weight:800;color:#192a56;margin:0 0 10px 0;\">Zaten rakip aranıyor</p>";
html+="<p style=\"font-size:12.5px;color:#57606f;line-height:1.5;margin:0;\">"+ad+" için bekleyen isteğin var. Eşleşince ya da "+Math.max(1,Math.ceil((r.bitis-Date.now())/3600000))+" saat içinde rakip bulunamazsa sona erer; o zamana kadar yeni istek gönderemezsin.</p>";
}
html+="</div>";
openDetailModal(html);
}

function rastgeleSec(bicim){
if(rastgeleIsteniyor)return;
let r=rastgeleBekleyen();
if(r){ rastgeleUyariGoster(r,String(r.bicim)===String(bicim)); return; }
if(devamEdenSayisi()>=20){ duelloGonderildiGoster(HATA_METINLERI["devam-eden-siniri"]); return; }
bildirimIzniIste();
rastgeleIsteniyor=true;
sunucu("duello/rastgele",{bicim:bicim}).then(function(v){
rastgeleIsteniyor=false;
if(v.bekliyor){
sunucuDurumu.rastgele={bicim:v.bicim,bitis:v.bitis};
durumKaydet(sunucuDurumu);
rastgeleEkraniCiz();
duelloGonderildiGoster("Rakip aranıyor… Eşleşince bildirim gelecek.<br>12 saat içinde rakip bulunamazsa istek iptal edilir.");
return;
}
// Hemen eşleşti: liste sunucuya sorulmadan güncellenir
let simdi=Date.now();
duelloKayitlari().push({id:v.id,f:v.f,d:"suruyor",z:simdi,b:simdi+DUELLO_SURELERI[v.f],gs:0,rd:0,rp:{},sm:0,s:null,bz:null,rakip:v.rakip});
durumKaydet(sunucuDurumu);
oyunListeleriniCiz();
duelloGonderildiGoster("Rakip bulundu: "+v.rakip.username+" ("+v.f+" oyunluk)<br>Oyunlarım menüsünden oynayabilirsin.");
}).catch(function(e){
rastgeleIsteniyor=false;
duelloGonderildiGoster(hataMetni(e));
});
}


function createChallenge(gamesCount,inModal){

let rakip=pendingChallenge.type==="computer" ? "bilgisayar" : "arkadas";
let username=pendingChallenge.opponent;

// Sınırlar telefonda yalnız görünüm için; asıl kontrol sunucuda
let simdi=Date.now();
if(devamEdenSayisi()>=20){
duelloGonderildiGoster(HATA_METINLERI["devam-eden-siniri"],inModal);
return;
}
if(rakip!=="bilgisayar"){
if(duelloKayitlari().filter(function(e){ return e.d==="giden" && e.b>simdi; }).length>=50){
duelloGonderildiGoster(HATA_METINLERI["giden-davet-siniri"],inModal);
return;
}
// Bildirim izni ilk düello isteği gönderilirken istenir
bildirimIzniIste();
}

sunucu("duello/istek",{rakip:rakip,username:username,format:gamesCount}).then(function(v){

let mesaj=rakip==="bilgisayar"
? "🤖 Bilgisayara karşı "+gamesCount+" oyunluk düello başladı!<br>Oyunlarım menüsünden oynayabilirsin."
: "Düello daveti "+username+" kullanıcısına gönderildi! ("+gamesCount+" oyunluk)<br>Kabul ettiğinde Oyunlarım'da görünecek.";

// Liste sunucuya sorulmadan telefonda güncellenir
let arkadas=((sunucuDurumu.arkadaslik && sunucuDurumu.arkadaslik.arkadaslar)||[]).find(function(a){ return a.username===username; });
duelloKayitlari().push(rakip==="bilgisayar"
? {id:v.id,f:gamesCount,d:"suruyor",z:simdi,b:simdi+DUELLO_SURELERI[gamesCount],gs:0,rd:0,rp:{},sm:0,s:null,bz:null,rakip:{bilgisayar:true,username:"Bilgisayar",avatar:null}}
: {id:v.id,f:gamesCount,d:"giden",z:simdi,b:simdi+7*86400000,gs:0,rd:0,rp:{},sm:0,s:null,bz:null,rakip:{username:username,avatar:arkadas ? arkadas.avatar : null,kelimeSayisi:0}});
durumKaydet(sunucuDurumu);
oyunListeleriniCiz();
duelloGonderildiGoster(mesaj,inModal);

}).catch(function(e){

duelloGonderildiGoster(hataMetni(e),inModal);

});

}

function duelloGonderildiGoster(mesaj,inModal){

if(inModal){

let html="<div id=\"modalChallengeEnvelope\" class=\"envelope-anim\" style=\"font-size:60px;margin:10px 0;text-align:center;\">✉️</div>";
html+="<p class=\"screen-title\">"+mesaj+"</p>";
html+="<button class=\"menu-card full-card purple\" style=\"margin-top:16px;\" onclick=\"pencereyiKapatGec();goToHistoryFromChallengeDone();\"><div class=\"icon-circle\">🎮</div><div class=\"menu-copy\"><b>Oyunlarım</b><span>Devam eden oyunların</span></div><div class=\"arrow\">›</div></button>";
document.getElementById("detailModalContent").innerHTML=html;
zarfUcur(document.getElementById("modalChallengeEnvelope"));

}
else{

hideAllScreens();
document.getElementById("challengeDoneScreen").style.display="block";
document.getElementById("challengeDoneText").innerHTML=mesaj;
zarfUcur(document.getElementById("challengeEnvelope"));

}

playChallengeSentSound();

}

function zarfUcur(zarf){

zarf.classList.remove("flying-fast","flying-loop");
void zarf.offsetWidth;
zarf.classList.add("flying-fast");
zarf.addEventListener("animationend",function ilkUcus(){
zarf.removeEventListener("animationend",ilkUcus);
zarf.classList.remove("flying-fast");
zarf.classList.add("flying-loop");
});

}

let yeniKabul={};   // kabul ettiğim davetler 10 saniye İstekler'de "kabul edildi" olarak kalır

function respondChallenge(id,accept){

if(accept){
bildirimIzniIste();
yeniKabul[id]=true;
oyunListeleriniCiz();
setTimeout(function(){
delete yeniKabul[id];
oyunListeleriniCiz();
},10000);
}

let e=duelloKaydi(id);

// Kişisel turnuva daveti
if(!e){
sunucu("oyun/cevap",{id:id,kabul:accept}).catch(function(err){
delete yeniKabul[id];
showTopNotification(hataMetni(err));
}).then(function(){
oyunlariYenile(true);
});
return;
}

// Düello isteği: liste sunucuya sorulmadan telefonda güncellenir
sunucu("duello/cevap",{id:id,kabul:accept}).then(function(v){
if(accept)Object.assign(e,{d:"suruyor",z:Date.now(),b:v.bitis});
else sunucuDurumu.duellolar=sunucuDurumu.duellolar.filter(function(x){ return x.id!==id; });
}).catch(function(err){
delete yeniKabul[id];
showTopNotification(hataMetni(err));
// İstek artık geçerli değilse listeden çıkar
if(err && err.kod==="davet-yok")sunucuDurumu.duellolar=sunucuDurumu.duellolar.filter(function(x){ return x.id!==id; });
}).then(function(){
durumKaydet(sunucuDurumu);
oyunListeleriniCiz();
});

}

/* ---------- Rastgele rakip ---------- */

function openChallengeRandom(){

hideAllScreens();
document.getElementById("randomWaitScreen").style.display="block";
listeYuksekligi();
renderChallengeListUsers();

}

/* ---------- Düello oyuncu listesi (gece hazırlanan listeden 50 kişi) ---------- */

function acikOyuncular(){
return (sunucuDurumu ? sunucuDurumu.acikOyuncular : []).map(acikOyuncu);
}

// Şimdilik: gelen listedeki profil resmi rastgele resimle değiştirilir; listenin göründüğü her yerde bu resim kullanılır
function acikOyuncu(u){
return {username:u.username,avatarEmoji:panel2Avatari(u.username),country:panel2Ulkesi(u.username),successPct:u.basari,avgScore:u.ortalama,foundWords:u.kelime,madalya:panel2Madalyasi(u.username),dil:u.dil||"tr"};
}

function toggleChallengeList(){

if(!sunucuDurumu || !sunucuDurumu.profil)return;
let acik=!sunucuDurumu.profil.duelOpen;

sunucu("profil/duello-acik",{acik:acik}).then(function(){
sunucuDurumu.profil.duelOpen=acik;
duelloListesiAyariniCiz();
showTopNotification(acik ? "Listeye katıldın. Liste her gece yenilenir." : "Listeden çıktın.");
}).catch(function(e){
showTopNotification(hataMetni(e));
});

}

/* Rastgele düello ekranındaki liste: 50 kişinin hepsi. Üstteki menüden dil seçilince o dilden 50 kişiye kadar (sunucu gece o dil
   için hazırlanan satırlardan birini verir); seçim telefonda, turnuvadakinden ayrı */
function renderChallengeListUsers(){

let listEl=document.getElementById("challengeListUsersList");
let loadMoreEl=document.getElementById("challengeListLoadMore");
if(!listEl)return;
if(loadMoreEl)loadMoreEl.style.display="none";

let dil=dilSecimi("konfetiDuelloListesiDili");
let menu="<div class=\"dil-menu-satiri\">"+dilMenusuHtml("konfetiDuelloListesiDili","renderChallengeListUsers")+"</div>";
let ciz=function(kisiler,bos){
listEl.innerHTML=menu+(kisiler.length ? kisiler.map(buildChallengeListUserHtml).join("") : "<p style=\"color:#7b8fae;font-size:0.85em;\">"+bos+"</p>");
};
if(!dil)return ciz(acikOyuncular(),"Listede henüz kimse yok.");
listEl.innerHTML=menu+"<p style=\"color:#7b8fae;font-size:0.85em;\">Yükleniyor...</p>";
sunucu("duello/acik-oyuncular",{dil:dil}).then(function(v){
if(dilSecimi("konfetiDuelloListesiDili")===dil)ciz(v.oyuncular.map(acikOyuncu),"Bu dilde henüz kimse yok.");
}).catch(function(e){
if(dilSecimi("konfetiDuelloListesiDili")===dil)ciz([],hataMetni(e));
});

}

/* Ana sayfadaki kaydırmalı liste: ilk 15 kişi, sonunda "Devamını gör".
   Liste açılış boyunca sabit: önceki açılıştan kalan listeyle çizilir; sunucudan gelen yeni liste bir sonraki açılışta kullanılır
   (telefonda hiç liste yoksa sunucudan gelen ilk liste çizilir). */
let clcBosKartlar=null;
let clcSabitListe=null; // {uid, kisiler}

function renderHomeChallengeListCarousel(){

let scrollEl=document.getElementById("homeClcScroll");
if(!scrollEl)return;

// index.html'deki boş kartlar ilk çizimde saklanır
if(clcBosKartlar===null)clcBosKartlar=scrollEl.innerHTML;

let uid=currentUser ? currentUser.uid : null;
if(!clcSabitListe || clcSabitListe.uid!==uid){
let liste=acikOyuncular().slice(0,15);
if(liste.length)clcSabitListe={uid:uid,kisiler:liste};
}
let kisiler=(clcSabitListe && clcSabitListe.uid===uid) ? clcSabitListe.kisiler : [];

// Liste gelene kadar ya da liste boşsa boş kartlar görünür
if(!kisiler.length){
scrollEl.innerHTML=clcBosKartlar;
updateHomeClcArrow();
return;
}

scrollEl.innerHTML=kisiler.map(function(u){ return buildHomeClcCardHtml(u); }).join("")
+"<div class=\"clc-more-card\" onclick=\"openChallengeRandom()\"><span>Devamını gör<br>&gt;&gt;</span></div>";
clcAdlariKisalt();

scrollEl.onscroll=updateHomeClcArrow;
updateHomeClcArrow();

}

/* ---------- Düello ayrıntısı ---------- */

let acikAyrinti=null;

function openChallengeDetail(id,mySide,otherName,source){

returnToScreen=source||"ongoing";
acikAyrinti=id;
anlamDurumu={};   // ekran her açılışta anlamlar gizli

hideAllScreens();
document.getElementById("challengeDetailScreen").style.display="block";
document.getElementById("challengeDetailBottomSection").innerHTML="";

// Telefondaki bilgiyle çizilir; sohbet bağlantısı açılınca güncel ayrıntı da gelir (ayrı istek yok)
let e=duelloKaydi(id);
if(e)ayrintiCiz(duelloD(e));
else document.getElementById("challengeDetailContent").innerHTML="<p style=\"color:#7b8fae;font-size:0.85em;\">"+HATA_METINLERI["oyun-yok"]+"</p>";

sohbetAc(id);

}

function ayrintiCiz(d){

let g=rakipGorunumu(d);
let ben=benBul(d),r=rakipBul(d);
let myAvatar=(currentUser && currentUser.avatarEmoji)||"👤";

document.getElementById("challengeDetailTitle").innerHTML="<span class=\"cd-title-avatar\">"+avatarHtml(g.avatar)+"</span><span class=\"cd-title-text\">"+g.ad+dilEtiketi(g.dil)+" ile Düello</span>";

let top="";
let kalanMs=d.oyun.endsAt-Date.now();
let bitti=d.oyun.status!=="suruyor" || kalanMs<=0;

top+="<div class=\"td-card td-timer-card\">";
top+="<span class=\"td-trophy-icon\">🏆</span>";
top+="<span class=\"td-timer-subtitle\">Düello</span>";
if(bitti){
top+="<span class=\"td-timer-title\">Süre doldu</span>";
}
else{
top+="<span class=\"td-timer-title\">Kalan süre</span>";
top+="<div class=\"td-timer-clock\">"+Math.floor(kalanMs/3600000)+"<span class=\"td-timer-unit\">saat</span> "+Math.floor((kalanMs%3600000)/60000)+"<span class=\"td-timer-unit\">dk</span></div>";
}
top+="</div>";

let hepsiBitti=true;
for(let i=0;i<d.oyun.format;i++){
let a=turBul(ben,i),b=g.bilgisayar ? a : turBul(r,i);
if(!(a && a.bitti && b && b.bitti))hepsiBitti=false;
}
let sira=siradakiTurum(d);

if(hepsiBitti || d.oyun.status==="bitti"){
top+="<button class=\"td-day-card played\" disabled><div class=\"td-day-icon-circle\">✓</div><div class=\"td-day-label\">Tamamlandı</div></button>";
}
else if(!sira){
top+="<button class=\"td-day-card played\" disabled><div class=\"td-day-icon-circle\">✓</div><div class=\"td-day-label\">Oynadın</div></button>";
}
else{
top+="<button class=\"td-day-card playable\" onclick=\"playChallenge('"+d.oyun.id+"')\"><div class=\"td-day-icon-circle\"><div class=\"td-day-triangle\"></div></div><div class=\"td-day-label\">"+(sira.basladi ? "Devam Et" : "Oyna")+"</div><div class=\"td-day-arrow\">›</div></button>";
}

// Arkadaş düellosu turnuvaya çevrilebilir (bitmemiş ve süresi dolmamış)
if(d.oyun.opponent==="arkadas" && !hepsiBitti && !bitti){
top+="<button class=\"td-btn-purple td-btn-row\" onclick=\"openChallengeAddFriend('"+d.oyun.id+"')\"><span>Arkadaş<br>Ekle</span><span class=\"td-play-icon\">👤+</span></button>";
}

document.getElementById("challengeDetailContent").innerHTML=top;

let t=duelloToplamlari(d);
let ortBen=t.oynadigim ? Math.round(t.benim/t.oynadigim) : 0;
let ortRakip=t.oynadigim ? Math.round(t.rakibin/t.oynadigim) : 0;

let satirlar=[
{ad:currentUser.username,avatar:myAvatar,puan:t.benim,ort:ortBen},
{ad:g.ad,avatar:g.avatar,puan:t.rakibin,ort:ortRakip}
];
satirlar.sort(function(a,b){ return b.puan-a.puan; });

let alt="<div class=\"td-section-title\">SIRALAMA</div>";
alt+="<div class=\"td-leaderboard-list\">";
satirlar.forEach(function(s,idx){
alt+="<div class=\"td-leaderboard-item\">";
alt+="<div class=\"td-user-info-group\">";
alt+="<div class=\"td-rank-badge "+(idx===0 ? "td-rank-1" : "td-rank-2")+"\">"+(idx+1)+"</div>";
alt+="<div class=\"td-avatar\">"+avatarHtml(s.avatar)+"</div>";
alt+="<div class=\"td-user-details\"><span class=\"td-user-name\">"+s.ad+"</span><span style=\"display:block;font-size:max(9.5px, calc(7px / var(--k)));color:#7b8fae;font-weight:600;\">"+t.oynadigim+"/"+d.oyun.format+" ort. "+s.ort+"</span></div>";
alt+="</div>";
alt+="<div class=\"td-score-info\">Puan <span class=\"td-score-number\">"+s.puan+"</span></div>";
alt+="</div>";
});
alt+="</div>";

alt+="<div class=\"td-section-title\">OYUN BİLGİSİ</div>";

for(let i=0;i<d.oyun.format;i++){

let bt=turBul(ben,i),rt=turBul(r,i);
let benOynadi=!!(bt && bt.bitti),rakipOynadi=!!(rt && rt.bitti);

alt+="<div class=\"td-card\" style=\"text-align:left;\">";
alt+="<div class=\"cd-oyun-baslik\">"+(i+1)+". Oyun</div>";

if(!benOynadi){
alt+="<div class=\"cd-oyun-satir cd-oyun-soluk\">Henüz oynamadın.</div>";
}
else{

alt+="<div class=\"cd-oyun-satir\">Harfler: "+(bt.harfler && bt.harfler.length ? bt.harfler.join(", ") : "-")+"</div>";
alt+="<div class=\"cd-oyun-satir cd-oyun-ara\">Senin Puanın: <b>"+bt.puan+"</b></div>";

if(rakipOynadi)alt+="<div class=\"cd-oyun-satir\">Rakip Puanı: <b>"+rt.puan+"</b></div>";
else alt+="<div class=\"cd-oyun-satir cd-oyun-soluk\">Rakip henüz oynamadı.</div>";

let benimKelimeler=bt.kelimeler||[];
if(benimKelimeler.length)alt+="<div class=\"cd-oyun-satir cd-oyun-ara\">Senin Bulduğun Kelimeler: "+benimKelimeler.join(", ")+"</div>";

// Oyunu bitirince rakibin bütün kelimeleri görünür; rakibin dili farklıysa üstünde "Anlamlarını göster"
if(rakipOynadi && rt.kelimeler && rt.kelimeler.length){
alt+=rakipKelimeleriHtml(i,rt.kelimeler,r.dil);
}

}

alt+="</div>";

}

document.getElementById("challengeDetailBottomSection").innerHTML=alt;

}

/* ---------- Rakibin kelimelerinin anlamları (telefonda, sabit çeviri dosyalarıyla: diller/ceviri/<dil>-ceviri.js) ----------
   Yol: rakibin kelimesi → rakibin dosyası → İngilizce anlamlar (en fazla 3) → okuyanın dosyası → okuyanın dilinde karşılıklar.
   Dosyalar yalnız "Anlamlarını göster"e basılınca ve yalnız gereken iki dil için yüklenir; oturum boyunca bellekte
   ham metin olarak kalır (ayrıca tablo kurulmaz), kelimeler metin içinde aranır, bulunan sonuç da saklanır. */
let anlamDurumu={};          // oyun sırası → "acik" | "yukleniyor" (yoksa gizli)
let ANLAM_DOSYALARI={};      // dil → {kelime, ingilizce}
let ANLAM_YUKLENIYOR={};     // dil → yükleme sözü
let ANLAM_SONUCLARI={};      // "rakipDil|okuyanDil|KELİME" → karşılıklar

/* Oyuncunun yazdığı metin sayfaya yazı olarak eklenir (HTML olarak değil): mesajlar, kelimeler, turnuva adı */
function yaziOlarak(x){
return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
}

function rakipKelimeleriHtml(i,kelimeler,rakipDil){
let yazi=yaziOlarak;
let okuyan=oyunDili();
let farkli=!!rakipDil && rakipDil!==okuyan;
let durum=farkli ? anlamDurumu[i] : null;
let h="<div class=\"cd-oyun-satir\">";
if(farkli){
h+="<button style=\"display:block;background:none;border:0;padding:0.3em 0;color:#0088ff;font-weight:700;font-size:1em;\" onclick=\"anlamlariDegistir("+i+")\""+(durum==="yukleniyor" ? " disabled" : "")+">"
+(durum==="yukleniyor" ? "Yükleniyor…" : durum==="acik" ? "Anlamlarını gizle" : "Anlamlarını göster")+"</button>";
}
if(durum==="acik"){
h+="Rakibin Bulduğu Kelimeler:";
kelimeler.forEach(function(k){
let a=kelimeAnlamlari(k,rakipDil,okuyan);
h+="<div style=\"margin-top:0.2em;\">"+yazi(k)+(a.length ? " <span class=\"cd-oyun-soluk\" style=\"font-size:0.85em;\">"+yazi(a.join(", "))+"</span>" : "")+"</div>";
});
}
else h+="Rakibin Bulduğu Kelimeler: "+kelimeler.map(yazi).join(", ");
return h+"</div>";
}

function anlamlariDegistir(i){
if(anlamDurumu[i]==="yukleniyor")return;
let id=acikAyrinti;
function ciz(){ let e=duelloKaydi(id); if(e && acikAyrinti===id)ayrintiCiz(duelloD(e)); }
if(anlamDurumu[i]==="acik"){ delete anlamDurumu[i]; ciz(); return; }
let e=duelloKaydi(id), rakip=e && duelloD(e).oyuncular[1].dil;
anlamDurumu[i]="yukleniyor";
ciz();
Promise.all([anlamDosyasi(rakip),anlamDosyasi(oyunDili())]).then(function(){
if(anlamDurumu[i]==="yukleniyor")anlamDurumu[i]="acik";
},function(){
delete anlamDurumu[i];
showTopNotification(HATA_METINLERI["baglanti-yok"]);
}).then(ciz);
}

/* Dosya bir kez yüklenir; betiğin kendisi sayfadan kaldırılır, metin bellekte kalır */
function anlamDosyasi(dil){
if(ANLAM_DOSYALARI[dil])return Promise.resolve(ANLAM_DOSYALARI[dil]);
if(!ANLAM_YUKLENIYOR[dil]){
ANLAM_YUKLENIYOR[dil]=new Promise(function(tamam,hata){
let s=document.createElement("script");
s.src="diller/ceviri/"+dil+"-ceviri.js";
s.onload=function(){
let v=self.KONFETI_CEVIRI[dil];
delete self.KONFETI_CEVIRI[dil];
s.remove();
// Aramada satır başı "\n" ile bulunur: iki metnin başına da satır sonu eklenir
ANLAM_DOSYALARI[dil]={kelime:"\n"+v.kelime,ingilizce:"\n"+v.ingilizce};
tamam(ANLAM_DOSYALARI[dil]);
};
s.onerror=function(){
s.remove();
delete ANLAM_YUKLENIYOR[dil];
hata(new Error(dil));
};
document.body.appendChild(s);
});
}
return ANLAM_YUKLENIYOR[dil];
}

/* Kelimenin okuyanın dilindeki karşılıkları (en fazla 3, tekrarsız; bulunamazsa boş) */
function kelimeAnlamlari(kelime,rakipDil,okuyanDil){
let anahtar=rakipDil+"|"+okuyanDil+"|"+kelime;
if(ANLAM_SONUCLARI[anahtar])return ANLAM_SONUCLARI[anahtar];
let r=ANLAM_DOSYALARI[rakipDil], o=ANLAM_DOSYALARI[okuyanDil], sonuc=[];
// Rakibin dosyası: satır "İngilizce|İngilizce|İngilizce,KELİME,KELİME,"; kelime yalnız virgülden sonra geçer
let yer=r.kelime.indexOf(","+kelime+",");
if(yer>=0){
let bas=r.kelime.lastIndexOf("\n",yer)+1;
r.kelime.slice(bas,r.kelime.indexOf(",",bas)).split("|").forEach(function(ing){
let k;
if(okuyanDil==="en")k=ing;   // İngilizce oyuncuya İngilizce anlamın kendisi
else{
k=karsilikBul(o.ingilizce,ing);
if(k===null && /#\d+$/.test(ing))k=karsilikBul(o.ingilizce,ing.replace(/#\d+$/,""));
}
if(!k)return;   // satırı yok ya da boş: bu anlamın karşılığı yok
k=k.replace(/~/g,"").replace(/#\d+/g,"").trim();
if(k && sonuc.indexOf(k)<0 && sonuc.length<3)sonuc.push(k);
});
}
ANLAM_SONUCLARI[anahtar]=sonuc;
return sonuc;
}

/* Okuyanın dosyasında "İngilizce=karşılık" satırı: yoksa null, boşsa "" */
function karsilikBul(metin,ing){
let ara="\n"+ing+"=";
let yer=metin.indexOf(ara);
if(yer<0)return null;
let bas=yer+ara.length, son=metin.indexOf("\n",bas);
return metin.slice(bas,son<0 ? metin.length : son);
}

/* ---------- Kişisel turnuva sayfası ---------- */

let acikKisiselTurnuva=null;

function kisiselTurnuvaAc(id){

returnToScreen="ongoing";
acikKisiselTurnuva=id;
acikTurnuva=null;

hideAllScreens();
document.getElementById("tournamentDetailScreen").style.display="block";
document.getElementById("tournamentDetailContent").innerHTML="<p>Yükleniyor...</p>";
document.getElementById("tournamentTopRow").innerHTML="";
document.getElementById("tournamentLeaderboardSection").innerHTML="";
document.getElementById("tournamentDetailScreen").classList.remove("td-custom");

let kayitli=sunucuDurumu && sunucuDurumu.oyunlar[id];
if(kayitli)kisiselTurnuvaCiz(kayitli);

oyunAyrintisi(id).then(function(d){
if(acikKisiselTurnuva===id)kisiselTurnuvaCiz(d);
}).catch(function(e){
document.getElementById("tournamentDetailContent").innerHTML="<p>"+hataMetni(e)+"</p>";
});

sohbetAc(id,"tournamentSidePanel");

}

function kisiselTurnuvaCiz(d){

let katilanlar=d.oyuncular.filter(function(o){ return o.status==="katildi"; });
let kurucu=katilanlar[0];
let ben=benBul(d);
let katildim=ben && ben.status==="katildi";
let kalanMs=d.oyun.endsAt-Date.now();
let bitti=d.oyun.status!=="suruyor" || kalanMs<=0;

let title=document.getElementById("tournamentDetailTitle");
title.innerHTML=d.oyun.name ? "🏆 "+yaziOlarak(d.oyun.name) : (kurucu ? kurucu.username : "?")+"'in Turnuvası";

document.getElementById("tournamentDetailScreen").classList.add("td-custom");

let top="<div class=\"td-card td-timer-card\">";
top+="<span class=\"td-trophy-icon\">🏆</span>";
top+="<span class=\"td-timer-subtitle\">"+d.oyun.format+" oyunluk</span>";
if(bitti){
top+="<span class=\"td-timer-title\">Sona erdi</span>";
}
else{
top+="<span class=\"td-timer-title\">Kalan süre</span>";
top+="<div class=\"td-timer-clock\">"+Math.floor(kalanMs/86400000)+"<span class=\"td-timer-unit\">gün</span> "+Math.floor((kalanMs%86400000)/3600000)+"<span class=\"td-timer-unit\">saat</span> "+Math.floor((kalanMs%3600000)/60000)+"<span class=\"td-timer-unit\">dk</span></div>";
}
top+="</div>";
top+="<div class=\"td-top-right\">";
if(katildim && !bitti)top+="<button class=\"td-top-card td-top-invite\" onclick=\"openTournamentInvite('"+d.oyun.id+"')\"><span class=\"td-top-card-icon\">👤+</span><span>Arkadaş Ekle</span></button>";
top+="<div class=\"td-top-card td-top-orange\"></div>";
top+="</div>";
document.getElementById("tournamentTopRow").innerHTML=top;

let sol="";
if(katildim && !bitti){
for(let i=0;i<d.oyun.format;i++){
let oynadi=!!(turBul(ben,i) && turBul(ben,i).bitti);
let acik=i<d.oyun.acikOyun;
let etiket=(d.oyun.format===1 ? "Oyna" : (i+1)+". Oyun")+(oynadi ? " ✓" : (acik ? "" : " 🔒"));
sol+="<button class=\"td-btn-green\" "+(oynadi||!acik ? "disabled" : "")+" onclick=\"playChallenge('"+d.oyun.id+"')\"><span>"+etiket+"</span>"+(oynadi||!acik ? "" : "<span class=\"td-play-icon\">▶</span>")+"</button>";
}
}
document.getElementById("tournamentDetailContent").innerHTML=sol;

let sirali=katilanlar.slice().sort(function(a,b){ return b.total-a.total; });
let tablo="<div class=\"td-section-title\">SIRALAMA</div>";
tablo+="<div class=\"td-leaderboard-list\">";
sirali.forEach(function(p,idx){
let oynanan=p.turlar.filter(function(t){ return t.bitti; }).length;
let ort=oynanan>0 ? Math.round(p.total/oynanan) : 0;
let rankClass=idx===0?"td-rank-1":(idx===1?"td-rank-2":(idx===2?"td-rank-3":""));
tablo+="<div class=\"td-leaderboard-item\">";
tablo+="<div class=\"td-user-info-group\">";
tablo+="<div class=\"td-rank-badge "+rankClass+"\">"+(idx+1)+"</div>";
tablo+="<div class=\"td-avatar\">"+avatarHtml(p.avatar||"👤")+"</div>";
tablo+="<div class=\"td-user-details\">";
tablo+="<span class=\"td-user-name\" onclick=\"viewUserProfile('"+p.username+"','oyunlarim')\">"+p.username+"</span>";
tablo+="<span class=\"td-user-subtext\">"+oynanan+"/"+d.oyun.format+" ort.puan:"+ort+"</span>";
tablo+="</div>";
tablo+="</div>";
tablo+="<div class=\"td-score-info\">Puan <span class=\"td-score-number\">"+p.total+"</span></div>";
tablo+="</div>";
});
tablo+="</div>";
document.getElementById("tournamentLeaderboardSection").innerHTML=tablo;

}

/* Düellodan kişisel turnuva: biçim seçilir, düellodaki rakip davet edilir */
function openChallengeAddFriend(id){

let html="<p class=\"screen-title\" style=\"margin-top:0;\">Turnuva aç</p><p>Bu düellodan bir turnuva açılır; sonra arkadaşlarını davet edebilirsin.</p>";
[[1,"1 Oyun","24 saat"],[3,"3 Oyun","48 saat"],[7,"7 Oyun","1 hafta, her gece bir oyun açılır"]].forEach(function(b){
html+="<button class=\"menu-card new\" style=\"margin-top:8px;\" onclick=\"createTournamentFromDuel('"+id+"',"+b[0]+")\"><div class=\"menu-copy\"><b>"+b[1]+"</b><span>"+b[2]+"</span></div><div class=\"arrow\">›</div></button>";
});
openDetailModal(html);

}

function createTournamentFromDuel(id,format){

document.getElementById("detailModalContent").innerHTML="<p>Turnuva açılıyor...</p>";
bildirimIzniIste();

sunucu("turnuva/ac",{kaynak:id,format:format}).then(function(){
document.getElementById("detailModalContent").innerHTML="<p class=\"screen-title\">Turnuva açıldı 🎉</p><p>Oyunlarım'dan oynayabilir, arkadaşlarını davet edebilirsin.</p>";
oyunlariYenile(true);
}).catch(function(e){
document.getElementById("detailModalContent").innerHTML="<p>"+hataMetni(e)+"</p>";
});

}

/* ---------- Anlık sohbet ----------
   Düello, kişisel/günlük/haftalık turnuva ve Gizli Tablo yorumları aynı sohbettir (kurallar sunucuda, server/src/sohbet.js).
   secenek: Gizli Tablo yorumları (sakinmod.js), görünüşü ayrı (balonlar, başlıksız, adın yanında ":" yok, kendi mesajında "ben"
   sınıfı): {adres: bağlantı adresi eki, bos: boşken yazı, yazi: yazma kutusundaki yazı, yeni: yeni mesaj gelince,
   renkler: açık modda ad renkleri (turnuva renkleriyle aynı sırada)}.
   Mesaja basılı tutunca küçük menü: kendi mesajında Kopyala, Sil; başkasınınkinde Kopyala, Şikâyet et, Engelle (numarasıyla gider).
   "Otomatik çevir" (tek ayar, telefonda, bütün sohbetlerde): işaretliyken çevrilmiş mesaj okuyanın dilinde, altında "Orijinali göster";
   işaretsizken aslıyla, altında "Çeviriyi göster". Turnuva ve yorumda çeviriyi sunucu yazılınca yapar; düelloda telefon ister
   (işaretliyse kendiliğinden, değilse mesajın altındaki "Çevir" ile). Satır, iki oyuncunun dili aynı olan düelloda görünmez. */

let sohbetSecenek=null;
let sohbetMesajlari={};   // ekrandaki mesajlar, numarasıyla (menü için)
let sohbetListesi=[];     // ekrandaki mesaj listesi ("Otomatik çevir" değişince yeniden çizilir)
let ceviriTersi={};       // "sohbet|numara": mesaj ayarın tersiyle gösteriliyor (aslı ya da çevirisi; yalnız bu oturumda)
let ceviriDurumu={};      // düelloda "sohbet|numara": "bekliyor" (Çevriliyor...) ya da "yok" (Çevrilemedi)

function otoCeviri(){
try{ return localStorage.getItem("konfetiOtoCeviri")!=="0"; }catch(e){ return true; }
}
function otoCeviriDegisti(acik){
try{ localStorage.setItem("konfetiOtoCeviri",acik ? "1" : "0"); }catch(e){}
sohbetCiz(sohbetListesi);
if(acik)duelloCevirileriniIste(sohbetListesi);
}

function sohbetAc(id,panelId,secenek){

sohbetKapat();
sohbetSecenek=secenek||null;
sohbetMesajlari={};

let panel=document.getElementById(panelId||"challengeDetailSidePanel");
// Öbür ekranda kalan sohbet kutusu temizlenir: sayfada hep tek sohbet kutusu olur (mesajlar başka ekrandaki kutuya yazılmaz)
document.querySelectorAll(".td-chat-card").forEach(function(p){ if(p!==panel)p.innerHTML=""; });
sohbetRenkli=(panelId==="tournamentSidePanel" || !!secenek);
let duello=!panelId && !!duelloKaydi(id);
// Düelloda "Otomatik çevir" rakibin dili farklıysa görünür (bağlanınca sunucu söyler)
let satir="<label class=\"oto-ceviri\" id=\"otoCeviriSatiri\""+(duello ? " hidden" : "")+"><input type=\"checkbox\" onchange=\"otoCeviriDegisti(this.checked)\""+(otoCeviri() ? " checked" : "")+">Otomatik çevir</label>";
panel.innerHTML=(secenek ? satir : "<div class=\"td-chat-header\" style=\"display:flex;justify-content:space-between;align-items:center;\">SOHBET"+satir+"</div>")
+"<div id=\"sohbetMesajlar\" class=\"td-chat-messages\"><p style=\"color:#7b8fae;font-size:0.85em;\">Yükleniyor...</p></div>"
+"<div class=\"td-chat-input-container\"><input type=\"text\" id=\"sohbetYazi\" maxlength=\"100\" placeholder=\""+(secenek ? secenek.yazi : "Mesajını yaz...")+"\" class=\"td-chat-input\" onkeydown=\"if(event.key==='Enter')sohbetGonder()\"><button class=\"td-chat-send\" onclick=\"sohbetGonder()\">&#10148;</button></div>";

// Sayfa gizliyken yazılan mesajlarda kaydırma işlemez: kutu ilk kez göründüğünde (çizilmeden önce) en alta, son mesajlara gider
let kutu=document.getElementById("sohbetMesajlar");
if(window.ResizeObserver){
let gozcu=new ResizeObserver(function(){
if(!kutu.clientHeight)return;
kutu.scrollTop=kutu.scrollHeight;
gozcu.disconnect();
});
gozcu.observe(kutu);
}
basiliTut(kutu);

sohbetOyunu=id;
if(duello)duelloSohbetBaglan(id);
else sohbetBaglan(id);

}

/* ---------- Düello sohbeti ----------
   Bağlantı yalnız sohbet ekranı açıkken kurulur. Telefon son 100 mesajı saklar (açılınca hemen görünür); bağlanınca sunucu
   görebildiği son 100 mesajın tamamını gönderir, telefondaki kayıt bununla değişir (arada silinen, çevrilen ya da engellenen
   mesajlar da düzelir). "Otomatik çevir" işaretliyse rakibin çevrilmemiş mesajları tek istekle istenir (yeni gelen de). */
function duelloSohbetBaglan(id){

let b=null;
sohbetCiz(duelloOku("Mesaj")[id]||[]);

oyunaBaglan(id,function(v){

if(sohbetOyunu!==id)return;
if(v.t==="durum"){
if(v.oyun){
duelloAyrintisiKoy(v.oyun);
let e=duelloKaydi(id);
if(e && acikAyrinti===id)ayrintiCiz(duelloD(e));
}
document.getElementById("otoCeviriSatiri").hidden=!v.ceviri;
// Önceki bağlantıda kalan "Çevriliyor..." kayıtları silinir (çeviri başarısız olduysa yeniden istenir)
Object.keys(ceviriDurumu).forEach(function(k){ if(k.indexOf(id+"|")===0 && ceviriDurumu[k]==="bekliyor")delete ceviriDurumu[k]; });
duelloMesajlari(id,function(){ return v.mesajlar; });
if(otoCeviri())duelloCevirileriniIste(v.mesajlar);
}
else if(v.t==="mesaj"){
duelloMesajlari(id,function(l){ return l.length && v.mesaj.n<=l[l.length-1].n ? l : l.concat([v.mesaj]); });
if(otoCeviri())duelloCevirileriniIste([v.mesaj]);
}
else if(v.t==="ceviri-yok"){
v.nler.forEach(function(n){ ceviriDurumu[id+"|"+n]="yok"; });
sohbetCiz(sohbetListesi);
}
else sohbetOlayi(v,function(degistir){ duelloMesajlari(id,degistir); });

},function(){
if(!b || duelloSohbeti!==b)return;
duelloSohbeti=null;
if(document.visibilityState==="visible")sohbetYenidenDene=setTimeout(sohbetiYenile,3000);
},"duello="+encodeURIComponent(id)).then(function(x){
if(sohbetOyunu!==id){ x.kapat(); return; }
b=x;
duelloSohbeti=x;
}).catch(function(err){
let kutu=document.getElementById("sohbetMesajlar");
if(kutu)kutu.innerHTML="<p style=\"color:#7b8fae;font-size:0.85em;\">"+hataMetni(err)+"</p>";
});

}

/* Telefondaki düello mesajları değişir (son 100), ekran yeniden çizilir */
function duelloMesajlari(id,degistir){

let m=duelloOku("Mesaj");
let l=degistir(m[id]||[]).slice(-100);
m[id]=l;
duelloYaz("Mesaj",m);
sohbetCiz(l);

// Okundu bilgisi yalnız telefonda (sunucuya yazma yok)
let e=duelloKaydi(id);
mesajOkundu(id,Math.max(l.length ? l[l.length-1].zaman : 0,e && e.sm ? e.sm : 0));
oyunListeleriniCiz();

}

function sohbetBos(){
return "<p class=\"sohbet-bos\" style=\"color:#7b8fae;font-size:0.85em;\">"+(sohbetSecenek ? sohbetSecenek.bos : sohbetRenkli ? "Henüz mesaj yok." : "Henüz mesaj yok, ilk mesajı sen yaz.")+"</p>";
}

function sohbetCiz(l){
let kutu=document.getElementById("sohbetMesajlar");
if(!kutu)return;
// En alttaysa en alta gider; yukarıdaki mesajları okurken (silme, çeviri) yeri değişmez
let altta=kutu.scrollHeight-kutu.scrollTop-kutu.clientHeight<5;
let yer=kutu.scrollTop;
sohbetMesajlari={};
sohbetListesi=l;
kutu.innerHTML=l.length ? l.map(mesajHtml).join("") : sohbetBos();
kutu.scrollTop=altta ? kutu.scrollHeight : yer;
}

/* Düello: rakibin bu listedeki çevrilmemiş mesajları tek istekle istenir (beklerken "Çevriliyor...") */
function duelloCevirileriniIste(l){
let id=sohbetOyunu;
if(!duelloSohbeti || !duelloKaydi(id))return;
let nler=l.filter(function(m){ return m.cevrilmedi && ceviriDurumu[id+"|"+m.n]!=="bekliyor"; }).map(function(m){ return m.n; });
if(!nler.length)return;
nler.forEach(function(n){ ceviriDurumu[id+"|"+n]="bekliyor"; });
duelloSohbeti.gonder({t:"cevir",nler:nler});
sohbetCiz(sohbetListesi);
}

/* "Çevir" ya da "Çevrilemedi, tekrar dene": yalnız o mesaj; gelince çevirisi görünür */
function mesajiCevir(n){
let m=sohbetMesajlari[n];
if(!m)return;
if(!otoCeviri())ceviriTersi[sohbetOyunu+"|"+n]=true;
duelloCevirileriniIste([m]);
}

/* Turnuva ve yorum sohbeti: sunucu her bağlantıda görebildiği son mesajları gönderir; yeniden bağlanınca arada gelenler de görünür.
   Günlük ve haftalık turnuvada dil seçildiyse (turnuva.js) yalnız o dilde yazılmış mesajlar ve kendi mesajlarım. */
function sohbetBaglan(id){

let b=null;
let liste=[];
let ciz=function(l){ liste=l; sohbetCiz(l); };

oyunaBaglan(id,function(v){

let kutu=document.getElementById("sohbetMesajlar");
if(!kutu)return;

if(v.t==="gecmis")ciz(v.mesajlar);
else if(v.t==="mesaj"){
liste.push(v.mesaj);
let bos=kutu.querySelector(".sohbet-bos");
if(bos)bos.remove();
kutu.insertAdjacentHTML("beforeend",mesajHtml(v.mesaj));
kutu.scrollTop=kutu.scrollHeight;
if(sohbetSecenek)sohbetSecenek.yeni();
}
else if(v.t==="degisti" && acikKisiselTurnuva===id){
oyunAyrintisi(id).then(function(d){ if(acikKisiselTurnuva===id)kisiselTurnuvaCiz(d); });
}
else sohbetOlayi(v,function(degistir){ ciz(degistir(liste)); });

},function(){
// Bağlantı koptu: ekran açıksa 3 saniye sonra, arka plandaysa öne gelince yeniden kurulur
if(!b || duelloSohbeti!==b)return;
duelloSohbeti=null;
if(document.visibilityState==="visible")sohbetYenidenDene=setTimeout(sohbetiYenile,3000);
// Günlük ve haftalık turnuvada dil seçildiyse yalnız o dilde yazılmış mesajlar (sunucu süzer)
},sohbetSecenek ? sohbetSecenek.adres : typeof acikTurnuva!=="undefined" && acikTurnuva===id && turnuvaDili() ? "oyun="+encodeURIComponent(id)+"&sohbetDili="+turnuvaDili() : undefined).then(function(x){
if(sohbetOyunu!==id){ x.kapat(); return; }
b=x;
duelloSohbeti=x;
}).catch(function(e){
let kutu=document.getElementById("sohbetMesajlar");
if(kutu)kutu.innerHTML="<p style=\"color:#7b8fae;font-size:0.85em;\">"+hataMetni(e)+"</p>";
});

}

/* Bütün sohbetlerde: silinen, gizlenen (engel, şikâyet) ve çevrilen mesajlar; mesaj hataları.
   degistir(f): sohbetin mesaj listesi f ile değişir ve yeniden çizilir */
function sohbetOlayi(v,degistir){
let cikar=function(nler){ degistir(function(l){ return l.filter(function(m){ return nler.indexOf(m.n)<0; }); }); };
if(v.t==="sil")cikar([v.n]);
else if(v.t==="gizle")cikar(v.nler);
else if(v.t==="sikayet-tamam"){
cikar([v.n]);
showTopNotification("Şikâyetin iletildi");
}
else if(v.t==="ceviri"){
delete ceviriDurumu[sohbetOyunu+"|"+v.mesaj.n];
degistir(function(l){ return l.map(function(m){ return m.n===v.mesaj.n ? Object.assign({},v.mesaj,{ben:m.ben}) : m; }); });
}
else if(v.t==="hata"){
// Gönderilemeyen mesaj yazma kutusuna geri konur (düzeltip yeniden gönderilebilir)
if(v.hata==="kufur" || v.hata==="uzaklastirildi"){
let kutu=document.getElementById("sohbetYazi");
if(kutu && !kutu.value)kutu.value=sonGonderilen;
}
if(v.hata==="kufur")showTopNotification(v.tanimadik ? "Bu mesaj uygunsuz bir söz içeriyor. Tanımadığın oyunculara gönderilemez." : "Bu mesaj uygunsuz bir söz içeriyor, gönderilemez.");
else if(v.hata==="uzaklastirildi")showTopNotification(v.bitis ? "Sohbetten uzaklaştırıldın ("+tarihKadar(v.bitis)+")" : "Sohbetten uzaklaştırıldın");
else showTopNotification(hataMetni({kod:v.hata}));
}
}

/* "5 Ocak'a kadar" */
function tarihKadar(t){
let g=new Date(t);
return g.getDate()+" "+["Ocak'a","Şubat'a","Mart'a","Nisan'a","Mayıs'a","Haziran'a","Temmuz'a","Ağustos'a","Eylül'e","Ekim'e","Kasım'a","Aralık'a"][g.getMonth()]+" kadar";
}

/* Bağlantı yenilenir; arada rakip oynadıysa ayrıntı da yenilenir */
function sohbetiYenile(){

clearTimeout(sohbetYenidenDene);
let id=sohbetOyunu;
let kutu=document.getElementById("sohbetMesajlar");
if(!id || !kutu || kutu.offsetParent===null)return;

if(duelloSohbeti){
let eski=duelloSohbeti;
duelloSohbeti=null;
eski.kapat();
}

// Düelloda bağlantının ilk mesajı güncel ayrıntıyı da getirir
if(acikAyrinti===id && duelloKaydi(id)){
duelloSohbetBaglan(id);
return;
}
sohbetBaglan(id);
if(acikKisiselTurnuva===id)oyunAyrintisi(id).then(function(d){ if(acikKisiselTurnuva===id)kisiselTurnuvaCiz(d); });

}

/* Uygulama arka plana geçince düello sohbet bağlantısı hemen kapanır (mesajı kaçırmamak için: alıcı bağlı
   görünmezse mesaj listesine yazılır ve bildirim gider); öne gelince yeniden kurulur */
document.addEventListener("visibilitychange",function(){
if(document.visibilityState==="visible"){
if(sohbetOyunu)sohbetiYenile();
}
else if(sohbetOyunu && duelloKaydi(sohbetOyunu) && duelloSohbeti){
clearTimeout(sohbetYenidenDene);
let eski=duelloSohbeti;
duelloSohbeti=null;
eski.kapat();
}
});

function sohbetKapat(){

clearTimeout(sohbetYenidenDene);
sohbetOyunu=null;
sohbetSecenek=null;
if(duelloSohbeti){
duelloSohbeti.kapat();
duelloSohbeti=null;
}

}

function getTournamentChatUserColor(username){

if(!tournamentChatUserColors[username]){
tournamentChatUserColors[username]=TOURNAMENT_CHAT_COLORS[tournamentChatColorIndex % TOURNAMENT_CHAT_COLORS.length];
tournamentChatColorIndex++;
}

return tournamentChatUserColors[username];

}

let sohbetRenkli=false;   // turnuvada her oyuncunun adı ayrı renkte

function mesajHtml(m){

sohbetMesajlari[m.n]=m;
let saat=new Date(m.zaman);
let zaman=("0"+saat.getHours()).slice(-2)+":"+("0"+saat.getMinutes()).slice(-2);
let ad=m.ben ? currentUser.username : m.ad;
let renk=sohbetRenkli ? getTournamentChatUserColor(ad) : (m.ben ? "#0088ff" : "#7b8fae");
// Yorumlarda açık modda adlar koyu tonlarla (aynı sıradaki renk; açık zeminde okunsun)
if(sohbetSecenek && sohbetSecenek.renkler && !document.body.classList.contains("dark-mode"))renk=sohbetSecenek.renkler[TOURNAMENT_CHAT_COLORS.indexOf(renk)];
// Mesaj metni sayfaya yazı olarak eklenir (HTML olarak değil). Çevrilmişse "Otomatik çevir"e göre (mesajda tersine çevrilebilir)
// okuyanın dilindeki metin ya da aslı; düelloda çevrilmemiş mesajın altında "Çevir" / "Çevriliyor..." / "Çevrilemedi, tekrar dene"
let asli=asliMi(m);
let metin=yaziOlarak(asli ? m.asil : m.metin);
let durum=ceviriDurumu[sohbetOyunu+"|"+m.n];
let alt=m.asil ? "<button onclick=\"sohbetAsli("+m.n+")\">"+(asli ? "Çeviriyi göster" : "Orijinali göster")+"</button>"
: m.cevrilmedi && duelloKaydi(sohbetOyunu) ? (durum==="bekliyor" ? "<span>Çevriliyor...</span>" : "<button onclick=\"mesajiCevir("+m.n+")\">"+(durum==="yok" ? "Çevrilemedi, tekrar dene" : "Çevir")+"</button>") : "";
if(alt)alt="<div class=\"sohbet-ceviri\">"+alt+"</div>";

return "<div class=\"td-chat-msg"+(sohbetSecenek && m.ben ? " ben" : "")+"\" data-n=\""+m.n+"\"><div><span class=\"td-chat-user\" style=\"color:"+renk+";\">"+ad+(sohbetSecenek ? "" : ":")+"</span><span class=\"td-chat-text\">"+metin+"</span>"+alt+"</div><span class=\"td-chat-time\">"+zaman+"</span></div>";

}

/* Çevrilmiş mesaj aslıyla mı görünüyor: "Otomatik çevir" işaretsizse aslı; mesajda tersine çevrildiyse tersi */
function asliMi(m){
return !!m.asil && otoCeviri()===!!ceviriTersi[sohbetOyunu+"|"+m.n];
}

/* Çevrilmiş mesajda aslı / çevirisi: yalnız o mesaj yeniden çizilir (kaydırma değişmez) */
function sohbetAsli(n){
let anahtar=sohbetOyunu+"|"+n;
ceviriTersi[anahtar]=!ceviriTersi[anahtar];
let el=document.querySelector("#sohbetMesajlar [data-n=\""+n+"\"]");
if(el && sohbetMesajlari[n])el.outerHTML=mesajHtml(sohbetMesajlari[n]);
}

/* ---------- Mesaj menüsü (basılı tutunca; bilgisayarda sağ tık) ---------- */
function basiliTut(kutu){
let zaman=null;
let birak=function(){ clearTimeout(zaman); };
kutu.addEventListener("pointerdown",function(e){
let el=e.target.closest(".td-chat-msg");
if(!el || e.target.closest("button"))return;
zaman=setTimeout(function(){ mesajMenusu(Number(el.dataset.n)); },500);
});
["pointerup","pointercancel","pointerleave","scroll"].forEach(function(o){ kutu.addEventListener(o,birak); });
kutu.addEventListener("contextmenu",function(e){
let el=e.target.closest(".td-chat-msg");
if(!el)return;
e.preventDefault();
birak();
mesajMenusu(Number(el.dataset.n));
});
}

function mesajMenusu(n){
let m=sohbetMesajlari[n];
if(!m || !duelloSohbeti)return;
let b=duelloSohbeti;
let gonder=function(v){ if(duelloSohbeti===b)b.gonder(v); };
let kopyala=["Kopyala",function(){ panoyaKopyala(asliMi(m) ? m.asil : m.metin); }];
if(m.ben)kucukMenu(null,[kopyala,["Sil",function(){ if(confirm("Mesajın silinsin mi?"))gonder({t:"sil",n:n}); }]]);
else kucukMenu(null,[kopyala,
["Şikâyet et",function(){ sikayetNedeni(function(neden){ gonder({t:"sikayet",n:n,neden:neden}); }); }],
["Engelle",function(){ if(confirm(m.ad+" engellensin mi? Mesajlarını artık görmezsin."))gonder({t:"engelle",n:n}); }]]);
}

/* Mesaj gönderilmeden önce sohbet kuralları bir kez onaylanır */
let sonGonderilen="";
function sohbetGonder(){

let kutu=document.getElementById("sohbetYazi");
let metin=kutu.value.trim();
if(!metin || !duelloSohbeti)return;
let gonder=function(){
if(!duelloSohbeti)return;
sonGonderilen=metin;
duelloSohbeti.gonder({t:"mesaj",metin:metin});
if(kutu.value.trim()===metin)kutu.value="";
};
if(localStorage.getItem("konfetiSohbetKurallari"))return gonder();
kucukMenu("Sohbet kuralları: Küfür, hakaret, tehdit, cinsel içerik ve reklam yasaktır. Kurallara uymayan mesajlar silinir, yazan sohbetten uzaklaştırılır.",
[["Vazgeç",function(){}],["Kabul ediyorum",function(){
try{ localStorage.setItem("konfetiSohbetKurallari","1"); }catch(e){}
gonder();
}]]);

}
