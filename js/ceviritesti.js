/* ==========================================================================
   GEÇİCİ: Ayarlar'da "🧪 Çeviri testi" (düello sohbetinin Gemma 4 çevirisini denemek için; süre ve token sayılarıyla).
   Silmek için bu dosyayı ve index.html'deki <script src="js/ceviritesti.js"> satırını kaldırmak yeter.
   Denemeler telefonda saklanır (localStorage: konfetiCeviriTesti), en yeni başta.
   ========================================================================== */
(function(){

const ANAHTAR="konfetiCeviriTesti";
const DILLER=["tr","en","es","de","fr","it","pt","nl","pl"];
const ADLAR={tr:"Türkçe",en:"İngilizce",es:"İspanyolca",de:"Almanca",fr:"Fransızca",it:"İtalyanca",pt:"Portekizce",nl:"Felemenkçe",pl:"Lehçe"};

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
bolum.id="denemeAyari";
bolum.innerHTML="<p class=\"settings-label\">Deneme</p><div class=\"theme-toggle-row\">"
+"<button class=\"theme-toggle-btn\" onclick=\"ceviriTestiAc()\"><span class=\"theme-toggle-icon\">🧪</span>Çeviri testi</button></div>";
document.getElementById("settingsScreen").insertBefore(bolum,document.getElementById("kaynaklarAyari"));

function secim(id,secili){
return "<select id=\""+id+"\">"+DILLER.map(function(d){ return "<option value=\""+d+"\""+(d===secili ? " selected" : "")+">"+ADLAR[d]+"</option>"; }).join("")+"</select>";
}

let sayfa=document.createElement("div");
sayfa.id="ceviriTesti";
sayfa.innerHTML="<div class=\"ct-ust\"><b>🧪 Çeviri testi</b><button class=\"ct-kapat\" onclick=\"ceviriTestiKapat()\" aria-label=\"Kapat\">✕</button></div>"
+"<div class=\"ct-diller\">"+secim("ctKaynak","tr")+"<button class=\"ct-degistir\" onclick=\"ceviriTestiDegistir()\" aria-label=\"Dilleri değiştir\">⇄</button>"+secim("ctHedef","en")+"</div>"
+"<div class=\"ct-yazi\"><textarea id=\"ctMetin\" maxlength=\"100\" rows=\"2\" placeholder=\"Çevrilecek cümle (en fazla 100 karakter)\"></textarea>"
+"<button class=\"ct-temizle\" onclick=\"ceviriTestiTemizle()\" aria-label=\"Yazıyı sil\">✕</button></div>"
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

window.ceviriTestiTemizle=function(){
let k=document.getElementById("ctMetin");
k.value="";
k.focus();
};

window.ceviriTestiDegistir=function(){
let k=document.getElementById("ctKaynak"), h=document.getElementById("ctHedef"), x=k.value;
k.value=h.value;
h.value=x;
};

/* ---------- Denemeler (kartlar) ---------- */

/* Sonuç: {metin, sn (süre), giris/cikis (token)} ya da bekleme/hata yazısı.
   Önceki sürümün kayıtlarında sonuç sonuclar.gemma'dadır; o kayıtların öteki çevirileri gösterilmez. */
function sonuc(d){ return d.sonuc || (d.sonuclar && d.sonuclar.gemma) || "-"; }

function sonucMetni(x){ return typeof x==="object" ? x.metin : x; }

/* "1,2 sn · 98 giriş / 24 çıkış" */
function ayrinti(x){
if(typeof x!=="object")return "";
return String(x.sn.toFixed(1)).replace(".",",")+" sn · "+(x.giris ?? "?")+" giriş / "+(x.cikis ?? "?")+" çıkış";
}

function kartMetni(d){
let x=sonuc(d), a=ayrinti(x);
return [ADLAR[d.kaynak]+" → "+ADLAR[d.hedef]+" | "+d.saat,"Cümle: "+d.metin,"Gemma 4: "+sonucMetni(x)+(a ? " ["+a+"]" : "")].join("\n");
}

function kartHtml(d,i){
return "<div class=\"ct-kart\"><div class=\"ct-kart-ust\"><span>"+ADLAR[d.kaynak]+" → "+ADLAR[d.hedef]+" · "+d.saat+"</span>"
+"<button onclick=\"ceviriTestiKartKopyala("+i+",this)\" aria-label=\"Kartı kopyala\"><i class=\"fa-solid fa-copy\"></i></button></div>"
+"<p class=\"ct-cumle\">"+yazi(d.metin)+"</p>"
+(function(){
let x=sonuc(d), a=ayrinti(x);
return "<div class=\"ct-sonuc\"><span class=\"ct-yol\">Gemma 4</span>"+yazi(sonucMetni(x))+(a ? "<span class=\"ct-ayrinti\">"+yazi(a)+"</span>" : "")+"</div>";
})()
+"</div>";
}

function listeCiz(){
let l=denemeler();
document.getElementById("ctListe").innerHTML=l.length ? l.map(kartHtml).join("") : "<p class=\"ct-bos\">Henüz deneme yok.</p>";
}

/* Sonucu kaydedip listeyi yeniler */
function sonucYaz(id,deger){
let l=denemeler();
let d=l.find(function(x){ return x.id===id; });
if(!d)return;   // bu arada liste silindiyse
d.sonuc=deger;
kaydet(l);
if(sayfa.classList.contains("acik"))listeCiz();
}

function hata(e){ return "Hata: "+((e && (e.kod || e.message)) || e); }

window.ceviriTestiCevir=function(){
let metin=document.getElementById("ctMetin").value.trim();
let kaynak=document.getElementById("ctKaynak").value, hedef=document.getElementById("ctHedef").value;
if(!metin)return;
let simdi=new Date(), iki=function(n){ return (n<10 ? "0" : "")+n; };
let d={id:Date.now(),metin:metin,kaynak:kaynak,hedef:hedef,
saat:iki(simdi.getDate())+"."+iki(simdi.getMonth()+1)+"."+simdi.getFullYear()+" "+iki(simdi.getHours())+":"+iki(simdi.getMinutes()),
sonuc:"Çevriliyor…"};
let bas=performance.now();
let l=denemeler();
l.unshift(d);
kaydet(l);
listeCiz();
// Süre: Çevir'e basıldığından sonuç gelene kadar
sunucu("cevir",{metin:metin,kaynak:kaynak,hedef:hedef}).then(function(v){
sonucYaz(d.id,{metin:v.ceviri,sn:(performance.now()-bas)/1000,giris:v.giris,cikis:v.cikis});
},function(e){
sonucYaz(d.id,hata(e));
});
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
+"#ceviriTesti .ct-yazi{position:relative;margin:1.2em 0 0.6em;}"
+"#ceviriTesti textarea{width:100%;box-sizing:border-box;padding:0.6em 2.4em 0.6em 0.6em;border:0.08em solid #cbd5e1;border-radius:0.6em;font-size:1.05em;font-family:inherit;resize:none;}"
+"#ceviriTesti .ct-temizle{position:absolute;top:0.45em;right:0.45em;width:1.8em;height:1.8em;border:0;border-radius:50%;background:#e2e8f0;color:#1e293b;font-size:0.85em;}"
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
+"#ceviriTesti .ct-ayrinti{display:block;color:#94a3b8;font-size:0.75em;margin-top:0.2em;}"
+"#ceviriTesti .ct-bos{color:#64748b;text-align:center;}";
document.head.appendChild(stil);

})();
