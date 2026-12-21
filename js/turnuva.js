/* Turnuvalar: günlük ve haftalık turnuva sayfası (oyunlar, ilk 100, sohbet, dünün ve geçen haftanın turnuvası),
   kişisel turnuvaya arkadaş daveti. Kişisel turnuvanın kendisi düello gibi Oyunlarım'da görünür. */

let acikTurnuva=null;   // sayfası açık olan günlük ya da haftalık turnuva

function showTournaments(){
joinWeeklyTournament();
}

function joinWeeklyTournament(){ turnuvayaKatil("haftalik"); }
function joinDailyTournament(){ turnuvayaKatil("gunluk"); }

/* Turnuvanın sayfası açılır; oyuncu ilk oyununu başlatınca katılmış sayılır */
function turnuvayaKatil(tur){

if(currentUser && currentUser.isGuest){
showMemberRequiredBanner();
return;
}

hideAllScreens();
document.getElementById("tournamentDetailScreen").style.display="block";
document.getElementById("tournamentDetailContent").innerHTML="<p class=\"oda-bos\">Yükleniyor...</p>";
document.getElementById("tournamentLeaderboardSection").innerHTML="";
document.getElementById("tournamentSidePanel").innerHTML="";

sunucu("turnuva/sayfa",{tur:tur,dil:oyunDili()}).then(function(v){
acikTurnuva=v.oyun.oyun.id;
turnuvaSayfasiniCiz(v.oyun);
sohbetAc(acikTurnuva,"tournamentSidePanel");
}).catch(function(e){
document.getElementById("tournamentDetailContent").innerHTML="<p>"+hataMetni(e)+"</p>";
});

}

/* Tur bittikten sonra puan ve sıralama yenilenir */
function turnuvaSayfasiniYenile(id){

return sunucu("oyun/detay",{id:id}).then(function(v){
if(acikTurnuva===id)turnuvaSayfasiniCiz(v.oyun);
});

}

const GUN_ADLARI=["Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi","Pazar"];

function turnuvaSayfasiniCiz(d){

let g=d.oyun;
let haftalik=g.kind==="haftalik";
let bitti=g.status!=="suruyor" || Date.now()>=g.endsAt;
let benimTurlar=d.ben ? d.ben.turlar : [];

// Ana eylem: açık olup oynanmamış ilk oyun
let sira=null,oynanan=0;
for(let i=0;i<g.format;i++){
let t=benimTurlar.find(function(x){ return x.idx===i; });
if(t && t.bitti)oynanan++;
else if(!sira && i<g.acikOyun && !bitti)sira={idx:i,basladi:!!t};
}
let eylem;
if(sira)eylem={yazi:sira.basladi ? "Devam et" : (haftalik ? GUN_ADLARI[sira.idx]+" oyununu oyna" : "Bugünün oyunu"),onclick:"turnuvaTuruOyna('"+g.id+"',"+sira.idx+")"};
else if(bitti)eylem={yazi:"Turnuva sona erdi",kapali:true};
else eylem={yazi:!haftalik ? "Bugünün oyununu oynadın" : (oynanan>=g.format ? "Bütün oyunları oynadın" : "Bugünkü oyunu oynadın"),kapali:true};

let oyunlar=[];
if(haftalik){
for(let i=0;i<g.format;i++){
let t=benimTurlar.find(function(x){ return x.idx===i; });
let durum=(t && t.bitti) ? t.puan+" puan" : (bitti ? "Oynanmadı" : (i<g.acikOyun ? "Oynanabilir" : "Kilitli"));
oyunlar.push({baslik:GUN_ADLARI[i],durum:durum});
}
}

let benListede=false;
let siralama=d.siralama.map(function(o){
if(o.ben)benListede=true;
return {ad:o.username,avatar:o.avatar,puan:o.total,ben:o.ben,onclick:"viewUserProfile('"+o.username+"','oyunlarim')"};
});

odaCiz("tournamentDetailScreen",{
tema:haftalik ? "turuncu" : "sari",
ikonHtml:"<img src=\"images/ana/"+(haftalik ? "haftalik" : "gunluk")+".webp\" alt=\"\">",
baslik:haftalik ? (bitti ? "Geçen Haftanın Turnuvası" : "Bu Haftanın Turnuvası") : (bitti ? "Dünün Turnuvası" : "Bugünün Turnuvası"),
alt:haftalik ? "Haftalık Turnuva" : "Günlük Turnuva",
eylem:eylem,
bilgi:[
bitti ? {etiket:"Durum",deger:"Sona erdi"} : {etiket:"Kalan süre",deger:kalanSureYazi(g.endsAt-Date.now())},
{etiket:"Oyun",deger:oynanan+"/"+g.format},
{etiket:"Puanın",deger:d.ben ? d.ben.total : 0}
],
ikincil:bitti ? [] : [{baslik:haftalik ? "Geçen Hafta" : "Dünün Turnuvası",onclick:"gecmisTurnuva('"+g.kind+"')"}],
siralamaBaslik:"İLK 100 · "+d.oyuncuSayisi+" oyuncu",
siralama:siralama,
siralamaNot:(d.ben && !benListede) ? "İlk 100'de değilsin · Puanın: "+d.ben.total : "",
oyunlar:oyunlar
});

}

/* Günlük ve haftalık turnuvada bir oyun: harfler sunucudan gelir */
function turnuvaTuruOyna(id,idx){
if(waitForDictionary(turnuvaTuruOyna,this,arguments))return;

hideAllScreens();
document.getElementById("playArea").style.display="block";
document.getElementById("wordGameContent").style.display="none";
document.getElementById("loading").style.display="flex";

sunucuTuruHazirla(id,idx).then(function(r){

activeChallengeId=id;
activeChallengeSide=null;
activeChallengeGameIndex=idx;
newGame({motor:true,yeniTur:r.yeni,resumeTime:r.kalan});

}).catch(function(e){

showTopNotification(hataMetni(e));
goHome();

});

}

/* Dünün günlük ya da geçen haftanın haftalık turnuvası (daha eskileri silinir) */
function gecmisTurnuva(tur){

sunucu("turnuva/gecmis",{tur:tur}).then(function(v){
if(!v.turnuvalar.length){
showTopNotification(tur==="haftalik" ? "Geçen hafta turnuvaya katılmadın." : "Dün turnuvaya katılmadın.");
return;
}
gecmisTurnuvaAc(v.turnuvalar[0].id);
}).catch(function(e){
showTopNotification(hataMetni(e));
});

}

function gecmisTurnuvaAc(id){

hideAllScreens();
document.getElementById("tournamentDetailScreen").style.display="block";
document.getElementById("tournamentSidePanel").innerHTML="";
acikTurnuva=id;

sunucu("oyun/detay",{id:id}).then(function(v){
turnuvaSayfasiniCiz(v.oyun);
// Silinmeyen turnuvalarda sohbet açık
sohbetAc(id,"tournamentSidePanel");
}).catch(function(e){
document.getElementById("tournamentDetailContent").innerHTML="<p>"+hataMetni(e)+"</p>";
});

}

/* ---------- Kişisel turnuvaya arkadaş daveti ---------- */

function openTournamentInvite(id){

let d=sunucuDurumu && sunucuDurumu.oyunlar[id];
let icerde=d ? d.oyuncular.map(function(o){ return o.username; }) : [];
let arkadaslar=(sunucuDurumu ? sunucuDurumu.arkadaslik.arkadaslar : []).filter(function(a){ return icerde.indexOf(a.username)===-1; });

let h="<p class=\"screen-title\" style=\"margin-top:0;\">Arkadaş Davet Et</p>";
if(!arkadaslar.length)h+="<p>Davet edilecek arkadaşın yok.</p>";
arkadaslar.forEach(function(a){
h+=btnHtml({tema:"turkuaz",ikonHtml:avatarHtml(a.avatar),baslik:a.username,onclick:"sendTournamentInviteTo('"+id+"','"+a.username+"',this)"});
});
openDetailModal(h);

}

function sendTournamentInviteTo(id,username,btn){

btn.disabled=true;
bildirimIzniIste();
sunucu("turnuva/davet",{id:id,username:username}).then(function(){
btn.outerHTML="<div class=\"already-friend\">✓ "+username+" davet edildi</div>";
oyunlariYenile(true);
}).catch(function(e){
btn.disabled=false;
showTopNotification(hataMetni(e));
});

}
