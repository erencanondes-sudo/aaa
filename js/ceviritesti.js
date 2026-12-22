/* ==========================================================================
   GEÇİCİ: Ayarlar'da "🧪 Çeviri testi" (ML Kit ile Cloudflare çevirisini karşılaştırmak için).
   Silmek için bu dosyayı ve index.html'deki <script src="js/ceviritesti.js"> satırını kaldırmak yeter.
   ML Kit işlevleri (mlkit, mlkitModelleriHazirla) düello kodundadır (duello.js), panel açılırken o kod yüklenir.
   ========================================================================== */
(function(){

const DILLER=["tr","en","es","de"];
const ADLAR={tr:"Türkçe",en:"İngilizce",es:"İspanyolca",de:"Almanca"};
let sonMetin="";   // "Kopyala" ile panoya giden son sonuç

/* Ayarlar'ın en altına düğme */
let bolum=document.createElement("div");
bolum.className="settings-section";
bolum.innerHTML="<p class=\"settings-label\">Deneme</p><div class=\"theme-toggle-row\">"
+"<button class=\"theme-toggle-btn\" onclick=\"ceviriTestiAc()\"><span class=\"theme-toggle-icon\">🧪</span>Çeviri testi</button></div>";
document.getElementById("settingsScreen").appendChild(bolum);

function secim(id,secili){
return "<select id=\""+id+"\">"+DILLER.map(function(d){ return "<option value=\""+d+"\""+(d===secili ? " selected" : "")+">"+d+"</option>"; }).join("")+"</select>";
}

function yazi(x){ return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

window.ceviriTestiAc=function(){
ekKodla(function(){
openDetailModal("<div id=\"ceviriTesti\"><p class=\"screen-title\">Çeviri testi</p>"
+"<p class=\"ct-baslik\">ML Kit modelleri</p><div id=\"ctModeller\"></div>"
+"<button class=\"ct-dugme\" id=\"ctIndir\" onclick=\"ceviriTestiIndir()\">Modelleri indir</button>"
+"<p class=\"ct-baslik\">Cümle</p><input id=\"ctMetin\" maxlength=\"100\" placeholder=\"Çevrilecek cümle\">"
+"<div class=\"ct-diller\">"+secim("ctKaynak","tr")+"<span>→</span>"+secim("ctHedef","en")+"</div>"
+"<button class=\"ct-dugme\" id=\"ctCevir\" onclick=\"ceviriTestiCevir()\">Çevir</button>"
+"<div id=\"ctSonuc\"></div>"
+"<button class=\"ct-dugme\" onclick=\"ceviriTestiKopyala(this)\">Kopyala</button></div>");
modelleriGoster();
});
};

function modelleriGoster(){
let kutu=document.getElementById("ctModeller");
if(!kutu)return;
if(!mlkit()){
kutu.innerHTML="<p>Yalnız APK'da</p>";
document.getElementById("ctIndir").disabled=true;
return;
}
mlkit().getDownloadedModels().then(function(r){
kutu.innerHTML=DILLER.map(function(d){
return "<p>"+ADLAR[d]+" ("+d+"): "+(r.languages.indexOf(d)>=0 ? "indirilmiş" : "indirilmemiş")+"</p>";
}).join("");
},function(e){
kutu.innerHTML="<p>Hata: "+yazi(e.message||e)+"</p>";
});
}

window.ceviriTestiIndir=function(){
let dugme=document.getElementById("ctIndir");
dugme.disabled=true;
dugme.textContent="İndiriliyor…";
mlkitModelleriHazirla(DILLER).then(function(){
dugme.textContent="Modelleri indir";
},function(e){
dugme.textContent="İndirilemedi: "+(e.message||e);
}).then(function(){
dugme.disabled=false;
modelleriGoster();
});
};

/* Bir sonucun satırı: başarılıysa metin, değilse hata */
function sonuc(p){
return p.then(function(x){ return {tamam:true,metin:x}; },function(e){ return {tamam:false,metin:"Hata: "+((e && (e.kod || e.message)) || e)}; });
}

window.ceviriTestiCevir=function(){
let metin=document.getElementById("ctMetin").value.trim();
let kaynak=document.getElementById("ctKaynak").value, hedef=document.getElementById("ctHedef").value;
if(!metin)return;
let dugme=document.getElementById("ctCevir");
dugme.disabled=true;
dugme.textContent="Çevriliyor…";
document.getElementById("ctSonuc").innerHTML="";

let p=mlkit();
let dogrudan, uzerinden, ara=Promise.resolve(null);
if(!p){
dogrudan=Promise.resolve({tamam:false,metin:"Yalnız APK'da"});
uzerinden=Promise.resolve({tamam:false,metin:"Yalnız APK'da"});
}
else{
dogrudan=sonuc(mlkitModelleriHazirla([kaynak,hedef,"en"].filter(function(d,i,a){ return a.indexOf(d)===i; })).then(function(){
return p.translate({text:metin,sourceLanguage:kaynak,targetLanguage:hedef});
}).then(function(r){ return r.text; }));
if(kaynak==="en" || hedef==="en"){
uzerinden=Promise.resolve({tamam:true,metin:"—"});
}
else{
// Önce kaynak → İngilizce, sonra o İngilizce → hedef
let ingilizce=dogrudan.then(function(){ return p.translate({text:metin,sourceLanguage:kaynak,targetLanguage:"en"}); }).then(function(r){ return r.text; });
ara=sonuc(ingilizce);
uzerinden=sonuc(ingilizce.then(function(en){ return p.translate({text:en,sourceLanguage:"en",targetLanguage:hedef}); }).then(function(r){ return r.text; }));
}
}
let bulut=sonuc(sunucu("cevir",{metin:metin,kaynak:kaynak,hedef:hedef}).then(function(v){ return v.ceviri; }));

Promise.all([dogrudan,uzerinden,ara,bulut]).then(function(s){
let araYazi=(s[2] && s[2].tamam) ? " (ara İngilizce: "+s[2].metin+")" : "";
let satirlar=[
["ML Kit doğrudan",s[0].metin],
["ML Kit İngilizce üzerinden",s[1].metin+araYazi],
["Cloudflare",s[3].metin]
];
document.getElementById("ctSonuc").innerHTML=satirlar.map(function(x){ return "<p><b>"+x[0]+":</b> "+yazi(x[1])+"</p>"; }).join("");
sonMetin="Çeviri testi | "+kaynak+" → "+hedef+"\nCümle: "+metin+"\n"+satirlar.map(function(x){ return x[0]+": "+x[1]; }).join("\n");
dugme.disabled=false;
dugme.textContent="Çevir";
modelleriGoster();
});
};

window.ceviriTestiKopyala=function(dugme){
if(!sonMetin)return;
function tamam(){ dugme.textContent="Kopyalandı"; setTimeout(function(){ dugme.textContent="Kopyala"; },1500); }
function eskiYol(){
let alan=document.createElement("textarea");
alan.value=sonMetin;
document.body.appendChild(alan);
alan.select();
document.execCommand("copy");
alan.remove();
tamam();
}
if(navigator.clipboard && navigator.clipboard.writeText)navigator.clipboard.writeText(sonMetin).then(tamam,eskiYol);
else eskiYol();
};

let stil=document.createElement("style");
stil.textContent=
"#ceviriTesti{text-align:left;font-size:0.85em;}"
+"#ceviriTesti p{margin:0.3em 0;word-break:break-word;}"
+"#ceviriTesti .ct-baslik{margin-top:0.9em;font-weight:800;}"
+"#ceviriTesti input{width:100%;box-sizing:border-box;padding:0.5em;border:0.08em solid #cbd5e1;border-radius:0.5em;font-size:1em;}"
+"#ceviriTesti .ct-diller{display:flex;align-items:center;gap:0.5em;margin:0.5em 0;}"
+"#ceviriTesti select{flex:1;padding:0.4em;border-radius:0.5em;font-size:1em;}"
+"#ceviriTesti .ct-dugme{display:block;width:100%;margin:0.5em 0;padding:0.6em;border:0;border-radius:0.6em;background:#0984e3;color:#fff;font-size:1em;font-weight:800;}"
+"#ceviriTesti .ct-dugme:disabled{background:#94a3b8;}"
+"#ctSonuc{margin-top:0.5em;}";
document.head.appendChild(stil);

})();
