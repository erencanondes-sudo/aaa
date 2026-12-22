/* ==========================================================================
   GEÇİCİ: Ayarlar'da "🧪 Çeviri testi" (Cloudflare, ML Kit ve Azure çevirilerini karşılaştırmak için).
   Silmek için bu dosyayı ve index.html'deki <script src="js/ceviritesti.js"> satırını kaldırmak yeter
   (sunucudaki cevir/azure ucu da yalnız bu panel içindir).
   ML Kit işlevleri (mlkit, mlkitModelleriHazirla) düello kodundadır (duello.js); sayfa açılırken o kod yüklenir.
   Denemeler telefonda saklanır (localStorage: konfetiCeviriTesti), en yeni başta.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiCeviriTesti";
const DILLER=["tr","en","es","de","fr","it","pt","nl","pl"];
const ADLAR={tr:"Türkçe",en:"İngilizce",es:"İspanyolca",de:"Almanca",fr:"Fransızca",it:"İtalyanca",pt:"Portekizce",nl:"Felemenkçe",pl:"Lehçe"};
// Sonuç kutuları, sırasıyla
const YOLLAR=[["cf","Cloudflare"],["dogrudan","ML Kit doğrudan"],["iki","ML Kit iki adım"],["azure","Azure"]];

function denemeler(){
try{ return JSON.parse(localStorage.getItem(ANAHTAR)) || []; }catch(e){ return []; }
}
function kaydet(l){
try{ localStorage.setItem(ANAHTAR,JSON.stringify(l)); }catch(e){}
}

function yazi(x){ return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

/* ---------- Ayarlar'daki düğme ve sayfa ---------- */

let bolum=document.createElement("div");
bolum.className="settings-section";
bolum.innerHTML="<p class=\"settings-label\">Deneme</p><div class=\"theme-toggle-row\">"
+"<button class=\"theme-toggle-btn\" onclick=\"ceviriTestiAc()\"><span class=\"theme-toggle-icon\">🧪</span>Çeviri testi</button></div>";
document.getElementById("settingsScreen").appendChild(bolum);

function secim(id,secili){
return "<select id=\""+id+"\">"+DILLER.map(function(d){ return "<option value=\""+d+"\""+(d===secili ? " selected" : "")+">"+ADLAR[d]+"</option>"; }).join("")+"</select>";
}

let sayfa=document.createElement("div");
sayfa.id="ceviriTesti";
sayfa.innerHTML="<div class=\"ct-ust\"><b>🧪 Çeviri testi</b><button class=\"ct-kapat\" onclick=\"ceviriTestiKapat()\" aria-label=\"Kapat\">✕</button></div>"
+"<textarea id=\"ctMetin\" maxlength=\"100\" rows=\"2\" placeholder=\"Çevrilecek cümle (en fazla 100 karakter)\"></textarea>"
+"<div class=\"ct-diller\">"+secim("ctKaynak","tr")+"<button class=\"ct-degistir\" onclick=\"ceviriTestiDegistir()\" aria-label=\"Dilleri değiştir\">⇄</button>"+secim("ctHedef","en")+"</div>"
+"<button class=\"ct-cevir\" onclick=\"ceviriTestiCevir()\">Çevir</button>"
+"<div class=\"ct-araclar\"><button onclick=\"ceviriTestiKopyala(this)\">Tümünü kopyala</button><button onclick=\"ceviriTestiSil()\">Tümünü sil</button></div>"
+"<div id=\"ctListe\"></div>";
document.body.appendChild(sayfa);

window.ceviriTestiAc=function(){
ekKodla(function(){
listeCiz();
sayfa.classList.add("acik");
});
};

window.ceviriTestiKapat=function(){
sayfa.classList.remove("acik");
};

window.ceviriTestiDegistir=function(){
let k=document.getElementById("ctKaynak"), h=document.getElementById("ctHedef"), x=k.value;
k.value=h.value;
h.value=x;
};

/* ---------- Denemeler (kartlar) ---------- */

function kartMetni(d){
let s=d.sonuclar;
let satirlar=[ADLAR[d.kaynak]+" → "+ADLAR[d.hedef]+" | "+d.saat,"Cümle: "+d.metin];
YOLLAR.forEach(function(y){
let x=s[y[0]]||"-";
if(y[0]==="iki" && s.ara)x+=" (ara İngilizce: "+s.ara+")";
satirlar.push(y[1]+": "+x);
});
return satirlar.join("\n");
}

function kartHtml(d,i){
return "<div class=\"ct-kart\"><div class=\"ct-kart-ust\"><span>"+ADLAR[d.kaynak]+" → "+ADLAR[d.hedef]+" · "+d.saat+"</span>"
+"<button onclick=\"ceviriTestiKartKopyala("+i+",this)\" aria-label=\"Kartı kopyala\"><i class=\"fa-solid fa-copy\"></i></button></div>"
+"<p class=\"ct-cumle\">"+yazi(d.metin)+"</p>"
+YOLLAR.map(function(y){
let x=d.sonuclar[y[0]]||"…";
let ara=(y[0]==="iki" && d.sonuclar.ara) ? "<span class=\"ct-ara\">Ara İngilizce: "+yazi(d.sonuclar.ara)+"</span>" : "";
return "<div class=\"ct-sonuc\"><span class=\"ct-yol\">"+y[1]+"</span>"+yazi(x)+ara+"</div>";
}).join("")
+"</div>";
}

function listeCiz(){
let l=denemeler();
document.getElementById("ctListe").innerHTML=l.length ? l.map(kartHtml).join("") : "<p class=\"ct-bos\">Henüz deneme yok.</p>";
}

/* Bir sonucu kaydedip listeyi yeniler (sonuçlar geldikçe görünür) */
function sonucYaz(id,alan,deger){
let l=denemeler();
let d=l.find(function(x){ return x.id===id; });
if(!d)return;   // bu arada liste silindiyse
d.sonuclar[alan]=deger;
kaydet(l);
if(sayfa.classList.contains("acik"))listeCiz();
}

function hata(e){ return "Hata: "+((e && (e.kod || e.message)) || e); }

/* ML Kit: gereken modeller yoksa önce indirilir (o kutuda "Model indiriliyor…") */
function mlkitCevir(id,alan,metin,kaynak,hedef){
let p=mlkit();
return mlkitModelleriHazirla([kaynak,hedef,"en"].filter(function(x,i,a){ return a.indexOf(x)===i; }),function(){ sonucYaz(id,alan,"Model indiriliyor…"); })
.then(function(){ return p.translate({text:metin,sourceLanguage:kaynak,targetLanguage:hedef}); })
.then(function(r){ return r.text; });
}

window.ceviriTestiCevir=function(){
let metin=document.getElementById("ctMetin").value.trim();
let kaynak=document.getElementById("ctKaynak").value, hedef=document.getElementById("ctHedef").value;
if(!metin)return;
let simdi=new Date(), iki=function(n){ return (n<10 ? "0" : "")+n; };
let d={id:Date.now(),metin:metin,kaynak:kaynak,hedef:hedef,
saat:iki(simdi.getDate())+"."+iki(simdi.getMonth()+1)+"."+simdi.getFullYear()+" "+iki(simdi.getHours())+":"+iki(simdi.getMinutes()),
sonuclar:{cf:"Çevriliyor…",dogrudan:"Çevriliyor…",iki:"Çevriliyor…",azure:"Çevriliyor…"}};
let l=denemeler();
l.unshift(d);
kaydet(l);
listeCiz();

function sonra(alan,p){ p.then(function(x){ sonucYaz(d.id,alan,x); },function(e){ sonucYaz(d.id,alan,hata(e)); }); }

sonra("cf",sunucu("cevir",{metin:metin,kaynak:kaynak,hedef:hedef}).then(function(v){ return v.ceviri; }));
sonra("azure",sunucu("cevir/azure",{metin:metin,kaynak:kaynak,hedef:hedef}).then(function(v){ return v.ceviri; }));

if(!mlkit()){
sonucYaz(d.id,"dogrudan","Yalnız APK'da");
sonucYaz(d.id,"iki","Yalnız APK'da");
return;
}
let dogrudan=mlkitCevir(d.id,"dogrudan",metin,kaynak,hedef);
sonra("dogrudan",dogrudan);
if(kaynak==="en" || hedef==="en"){
sonucYaz(d.id,"iki","—");
return;
}
// İki adım: önce kaynak → İngilizce, sonra o İngilizce → hedef (modeller doğrudan çeviride indirilir)
let ingilizce=dogrudan.catch(function(){}).then(function(){ return mlkitCevir(d.id,"iki",metin,kaynak,"en"); });
ingilizce.then(function(en){ sonucYaz(d.id,"ara",en); },function(){});
sonra("iki",ingilizce.then(function(en){ return mlkitCevir(d.id,"iki",en,"en",hedef); }));
};

/* ---------- Kopyalama ve silme ---------- */

function panoya(metin,dugme){
let eskiYazi=dugme.innerHTML;
function tamam(){ dugme.innerHTML=metin ? "<i class=\"fa-solid fa-check\"></i> Kopyalandı" : "Deneme yok"; setTimeout(function(){ dugme.innerHTML=eskiYazi; },1500); }
if(!metin){ tamam(); return; }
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

window.ceviriTestiKopyala=function(dugme){
panoya(denemeler().map(kartMetni).join("\n\n"),dugme);
};

window.ceviriTestiKartKopyala=function(i,dugme){
let d=denemeler()[i];
if(d)panoya(kartMetni(d),dugme);
};

window.ceviriTestiSil=function(){
if(!denemeler().length || !confirm("Bütün çeviri denemeleri silinsin mi?"))return;
kaydet([]);
listeCiz();
};

/* ---------- Görünüm (oransal ölçüler) ---------- */

let stil=document.createElement("style");
stil.textContent=
"#ceviriTesti{position:fixed;inset:0;z-index:100001;background:#f1f5f9;color:#1e293b;overflow-y:auto;box-sizing:border-box;"
+"padding:calc(env(safe-area-inset-top) + 0.8em) 4vw calc(env(safe-area-inset-bottom) + 2em);font-size:1rem;"
+"transform:translateY(100%);transition:transform .3s ease;visibility:hidden;}"
+"#ceviriTesti.acik{transform:translateY(0);visibility:visible;}"
+"#ceviriTesti .ct-ust{display:flex;align-items:center;justify-content:space-between;font-size:1.15em;margin-bottom:0.6em;}"
+"#ceviriTesti .ct-kapat{width:2.2em;height:2.2em;border:0;border-radius:50%;background:#e2e8f0;color:#1e293b;font-size:1em;}"
+"#ceviriTesti textarea{width:100%;box-sizing:border-box;padding:0.6em;border:0.08em solid #cbd5e1;border-radius:0.6em;font-size:1.05em;font-family:inherit;resize:none;}"
+"#ceviriTesti .ct-diller{display:flex;align-items:center;gap:0.5em;margin:0.6em 0;}"
+"#ceviriTesti select{flex:1;min-width:0;padding:0.5em;border:0.08em solid #cbd5e1;border-radius:0.6em;font-size:1em;background:#fff;}"
+"#ceviriTesti .ct-degistir{flex:none;width:2.4em;height:2.4em;border:0;border-radius:0.6em;background:#e2e8f0;color:#1e293b;font-size:1.1em;}"
+"#ceviriTesti .ct-cevir{width:100%;padding:0.7em;border:0;border-radius:0.7em;background:#0984e3;color:#fff;font-size:1.05em;font-weight:800;}"
+"#ceviriTesti .ct-araclar{display:flex;gap:0.6em;margin:0.8em 0;}"
+"#ceviriTesti .ct-araclar button{flex:1;padding:0.55em;border:0;border-radius:0.6em;background:#e2e8f0;color:#1e293b;font-size:0.9em;font-weight:700;}"
+"#ceviriTesti .ct-kart{background:#fff;border-radius:0.8em;padding:0.8em;margin-bottom:0.8em;box-shadow:0 0.1em 0.3em rgba(15,23,42,.12);}"
+"#ceviriTesti .ct-kart-ust{display:flex;justify-content:space-between;align-items:center;color:#64748b;font-size:0.8em;}"
+"#ceviriTesti .ct-kart-ust button{border:0;background:none;color:#64748b;font-size:1.1em;padding:0.2em 0.4em;}"
+"#ceviriTesti .ct-cumle{margin:0.4em 0 0.6em;font-weight:800;word-break:break-word;}"
+"#ceviriTesti .ct-sonuc{padding:0.5em 0;border-top:0.06em solid #e2e8f0;word-break:break-word;line-height:1.4;}"
+"#ceviriTesti .ct-yol{display:block;color:#0984e3;font-size:0.75em;font-weight:800;margin-bottom:0.15em;}"
+"#ceviriTesti .ct-ara{display:block;color:#64748b;font-size:0.85em;margin-top:0.2em;}"
+"#ceviriTesti .ct-bos{color:#64748b;text-align:center;}";
document.head.appendChild(stil);

})();
