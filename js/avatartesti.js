/* ==========================================================================
   GEÇİCİ: Ayarlar → Deneme'de "🎨 Avatar testi" (Cloudflare Workers AI, FLUX.2 [klein] 4B ya da 9B).
   Resim seçilir, kare kırpılır (isteğe bağlı ikinci kare: yüz yakın planı), her kare 512×512'ye küçültülüp metinle
   sunucuya gider (modelin giriş resmi en fazla 512×512). Sıra: 1. geniş kadraj, 2. yüz.
   Metin modele aynen gider. Resimler saklanmaz; yalnız son yazılan metin telefonda kalır (localStorage: konfetiAvatarMetni).
   Silmek için bu dosyayı, index.html'deki <script src="js/avatartesti.js"> satırını ve server/src/avatar.js'yi
   (index.js'deki "avatar/deneme" satırıyla) kaldırmak yeter.
   ========================================================================== */
(function(){

const METIN="konfetiAvatarMetni";
const GIRIS=512;   // modelin giriş resmi sınırı

/* ---------- Ayarlar'daki düğme (Deneme bölümü varsa onun satırına) ---------- */

let satir=document.querySelector("#denemeAyari .theme-toggle-row");
if(!satir){
let bolum=document.createElement("div");
bolum.className="settings-section";
bolum.id="denemeAyari";
bolum.innerHTML="<p class=\"settings-label\">Deneme</p><div class=\"theme-toggle-row\"></div>";
document.getElementById("settingsScreen").insertBefore(bolum,document.getElementById("kaynaklarAyari"));
satir=bolum.querySelector(".theme-toggle-row");
}
satir.insertAdjacentHTML("beforeend","<button class=\"theme-toggle-btn\" onclick=\"avatarTestiAc()\"><span class=\"theme-toggle-icon\">🎨</span>Avatar testi</button>");

/* ---------- Sayfa ---------- */

let sayfa=document.createElement("div");
sayfa.id="avatarTesti";
sayfa.innerHTML="<div class=\"at-ust\"><b>🎨 Avatar testi</b><button class=\"at-kapat\" onclick=\"avatarTestiKapat()\" aria-label=\"Kapat\">✕</button></div>"
+"<label class=\"at-sec\">Resim seç<input type=\"file\" accept=\"image/*\" id=\"atDosya\" onchange=\"avatarTestiResim(this)\"></label>"
+"<div id=\"atKirpAlani\" style=\"display:none;\">"
+"<p class=\"at-baslik\">1. resim: geniş kadraj</p>"
+"<div class=\"at-kirp\" id=\"atKirp0\"><img alt=\"\"></div>"
+"<input type=\"range\" min=\"1\" max=\"4\" step=\"0.01\" value=\"1\" oninput=\"avatarTestiYakinlastir(0,this.value)\">"
+"<button class=\"at-ikinci\" id=\"atIkinciDugme\" onclick=\"avatarTestiIkinci()\">+ 2. resim ekle (yüz)</button>"
+"<div id=\"atIkinci\" style=\"display:none;\">"
+"<p class=\"at-baslik\">2. resim: yüz</p>"
+"<div class=\"at-kirp\" id=\"atKirp1\"><img alt=\"\"></div>"
+"<input type=\"range\" min=\"1\" max=\"4\" step=\"0.01\" value=\"1\" oninput=\"avatarTestiYakinlastir(1,this.value)\">"
+"</div>"
+"<p class=\"at-not\">Sürükleyerek yerleştir, çubukla yakınlaştır. Her kare 512×512'ye küçültülüp gönderilir.</p>"
+"</div>"
+"<div class=\"at-yazi\"><textarea id=\"atMetin\" rows=\"4\" oninput=\"avatarTestiMetinKaydet()\"></textarea>"
+"<button class=\"at-temizle\" onclick=\"avatarTestiTemizle()\" aria-label=\"Metni sil\">✕</button></div>"
+"<div class=\"at-ayarlar\"><label>Model<select id=\"atModel\"><option value=\"4b\">flux-2-klein-4b</option><option value=\"9b\">flux-2-klein-9b</option></select></label></div>"
+"<div class=\"at-ayarlar\"><label>Çıkış<select id=\"atBoyut\"><option value=\"512\">512</option><option value=\"1024\">1024</option></select></label>"
+"<label>Seed<input type=\"number\" id=\"atSeed\" min=\"0\" step=\"1\" inputmode=\"numeric\" placeholder=\"rastgele\"></label></div>"
+"<button class=\"at-olustur\" id=\"atOlustur\" onclick=\"avatarTestiOlustur()\">Oluştur</button>"
+"<div id=\"atSonuc\"></div>";
document.body.appendChild(sayfa);

let stil=document.createElement("style");
stil.textContent=
"#avatarTesti{position:fixed;inset:0;z-index:100001;background:#fff;color:#1e293b;overflow-y:auto;box-sizing:border-box;padding:calc(env(safe-area-inset-top) + 0.8em) 4vw calc(env(safe-area-inset-bottom) + 1.5em);font-size:1rem;transform:translateY(100%);transition:transform 0.25s;}"
+"#avatarTesti.acik{transform:none;}"
+"#avatarTesti .at-ust{display:flex;align-items:center;justify-content:space-between;margin-bottom:0.8em;}"
+"#avatarTesti .at-kapat{border:0;background:#e2e8f0;color:#1e293b;width:2em;height:2em;border-radius:50%;font-size:1em;}"
+"#avatarTesti .at-sec{display:block;text-align:center;padding:0.6em;border:0.08em dashed #94a3b8;border-radius:0.6em;margin-bottom:0.8em;}"
+"#avatarTesti .at-sec input{display:none;}"
+"#avatarTesti .at-kirp{position:relative;width:min(80vw,22em);aspect-ratio:1;margin:0 auto;overflow:hidden;border-radius:0.6em;background:#0f172a;touch-action:none;}"
+"#avatarTesti .at-kirp img{position:absolute;left:0;top:0;transform-origin:0 0;user-select:none;-webkit-user-drag:none;max-width:none;}"
+"#avatarTesti input[type=range]{display:block;width:min(80vw,22em);margin:0.6em auto 0;}"
+"#avatarTesti .at-not{color:#64748b;font-size:0.8em;text-align:center;margin:0.3em 0 0.8em;}"
+"#avatarTesti .at-baslik{font-size:0.85em;color:#475569;font-weight:600;margin:0.4em 0;text-align:center;}"
+"#avatarTesti .at-ikinci{display:block;margin:0.6em auto 0;border:0;background:#e2e8f0;color:#1e293b;border-radius:0.5em;padding:0.5em 0.9em;font-size:0.9em;}"
+"#avatarTesti .at-yazi{position:relative;}"
+"#avatarTesti .at-temizle{position:absolute;top:0.45em;right:0.45em;width:1.8em;height:1.8em;border:0;border-radius:50%;background:#e2e8f0;color:#1e293b;font-size:0.85em;}"
+"#avatarTesti textarea{width:100%;box-sizing:border-box;padding:0.6em 2.4em 0.6em 0.6em;border:0.08em solid #cbd5e1;border-radius:0.6em;font-size:1em;font-family:inherit;resize:vertical;}"
+"#avatarTesti .at-ayarlar{display:flex;gap:0.8em;margin:0.6em 0;}"
+"#avatarTesti .at-ayarlar label{flex:1;display:flex;flex-direction:column;font-size:0.85em;color:#64748b;gap:0.2em;}"
+"#avatarTesti .at-ayarlar select,#avatarTesti .at-ayarlar input{padding:0.5em;border:0.08em solid #cbd5e1;border-radius:0.5em;font-size:1.1em;color:#1e293b;background:#fff;}"
+"#avatarTesti .at-olustur{width:100%;padding:0.75em;border:0;border-radius:0.6em;background:#0088ff;color:#fff;font-weight:700;font-size:1em;}"
+"#avatarTesti .at-olustur:disabled{opacity:0.6;}"
+"#avatarTesti .at-yanyana{display:flex;gap:2vw;margin-top:1em;}"
+"#avatarTesti .at-yanyana figure{flex:1;margin:0;}"
+"#avatarTesti .at-girisler{flex:1;display:flex;flex-direction:column;gap:2vw;}"
+"#avatarTesti .at-yanyana img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:0.5em;background:#e2e8f0;display:block;}"
+"#avatarTesti figcaption{font-size:0.75em;color:#64748b;text-align:center;margin-top:0.2em;}"
+"#avatarTesti .at-bilgi{font-size:0.85em;color:#475569;margin:0.6em 0;text-align:center;}"
+"#avatarTesti .at-indir{display:block;text-align:center;padding:0.6em;border-radius:0.6em;background:#e2e8f0;color:#1e293b;text-decoration:none;font-weight:600;}"
+"#avatarTesti .at-hata{color:#dc2626;margin-top:0.8em;font-size:0.9em;word-break:break-word;}";
document.head.appendChild(stil);

window.avatarTestiAc=function(){
try{ document.getElementById("atMetin").value=localStorage.getItem(METIN)||""; }catch(e){}
sayfa.classList.add("acik");
};

window.avatarTestiKapat=function(){
sayfa.classList.remove("acik");
};

window.avatarTestiMetinKaydet=function(){
try{ localStorage.setItem(METIN,document.getElementById("atMetin").value); }catch(e){}
};

window.avatarTestiTemizle=function(){
let k=document.getElementById("atMetin");
k.value="";
avatarTestiMetinKaydet();
k.focus();
};

/* ---------- Kare kırpma: iki kare aynı fotoğraftan; resim kutuyu hep doldurur; sürükleme ve yakınlaştırma ---------- */

let resim=new Image();          // seçilen fotoğraf (iki kare de bundan kırpılır)
let ikinciAcik=false;
let kareler=[0,1].map(function(n){
let kutu=document.getElementById("atKirp"+n);
return {kutu:kutu,img:kutu.querySelector("img"),olcek:1,taban:1,x:0,y:0};
});

function kutuBoyu(k){ return k.kutu.getBoundingClientRect().width; }

function sinirla(k){
let b=kutuBoyu(k);
k.x=Math.min(0,Math.max(b-resim.naturalWidth*k.olcek,k.x));
k.y=Math.min(0,Math.max(b-resim.naturalHeight*k.olcek,k.y));
k.img.style.transform="translate("+k.x+"px,"+k.y+"px) scale("+k.olcek+")";
}

/* Kare ortalanır, yakınlaştırma sıfırlanır (kutu görünürken ölçülür) */
function kareyiKur(k){
let b=kutuBoyu(k);
k.img.src=resim.src;
k.taban=b/Math.min(resim.naturalWidth,resim.naturalHeight);
k.olcek=k.taban;
k.kutu.nextElementSibling.value=1;
k.x=(b-resim.naturalWidth*k.olcek)/2;
k.y=(b-resim.naturalHeight*k.olcek)/2;
sinirla(k);
}

window.avatarTestiResim=function(girdi){
let dosya=girdi.files && girdi.files[0];
if(!dosya)return;
let okuyucu=new FileReader();
okuyucu.onload=function(){
resim.onload=function(){
document.getElementById("atKirpAlani").style.display="block";
kareyiKur(kareler[0]);
if(ikinciAcik)kareyiKur(kareler[1]);
};
resim.src=okuyucu.result;
};
okuyucu.readAsDataURL(dosya);
};

/* İkinci kare (yüz) açılır ya da kaldırılır */
window.avatarTestiIkinci=function(){
ikinciAcik=!ikinciAcik;
document.getElementById("atIkinci").style.display=ikinciAcik ? "block" : "none";
document.getElementById("atIkinciDugme").textContent=ikinciAcik ? "− 2. resmi kaldır" : "+ 2. resim ekle (yüz)";
if(ikinciAcik)kareyiKur(kareler[1]);
};

window.avatarTestiYakinlastir=function(n,deger){
let k=kareler[n], b=kutuBoyu(k), eski=k.olcek;
k.olcek=k.taban*Number(deger);
// Kutunun ortası yerinde kalır
k.x=b/2-(b/2-k.x)*k.olcek/eski;
k.y=b/2-(b/2-k.y)*k.olcek/eski;
sinirla(k);
};

kareler.forEach(function(k){
let surukle=null;
k.kutu.addEventListener("pointerdown",function(e){
if(!resim.naturalWidth)return;
surukle={px:e.clientX,py:e.clientY,x:k.x,y:k.y};
k.kutu.setPointerCapture(e.pointerId);
});
k.kutu.addEventListener("pointermove",function(e){
if(!surukle)return;
k.x=surukle.x+e.clientX-surukle.px;
k.y=surukle.y+e.clientY-surukle.py;
sinirla(k);
});
k.kutu.addEventListener("pointerup",function(){ surukle=null; });
k.kutu.addEventListener("pointercancel",function(){ surukle=null; });
});

/* Kırpılan kare 512×512 JPEG olarak (data adresi) */
function kirpilmis(k){
let b=kutuBoyu(k);
let tuval=document.createElement("canvas");
tuval.width=tuval.height=GIRIS;
let c=tuval.getContext("2d");
c.imageSmoothingQuality="high";
c.drawImage(resim,-k.x/k.olcek,-k.y/k.olcek,b/k.olcek,b/k.olcek,0,0,GIRIS,GIRIS);
return tuval.toDataURL("image/jpeg",0.92);
}

/* ---------- Oluştur ---------- */

function yazi(x){ return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

window.avatarTestiOlustur=function(){
let sonuc=document.getElementById("atSonuc");
let metin=document.getElementById("atMetin").value;
if(!resim.naturalWidth){ sonuc.innerHTML="<p class=\"at-hata\">Önce resim seç.</p>"; return; }
if(!metin){ sonuc.innerHTML="<p class=\"at-hata\">Metni yaz.</p>"; return; }
let giris=[kirpilmis(kareler[0])];
if(ikinciAcik)giris.push(kirpilmis(kareler[1]));
let boyut=Number(document.getElementById("atBoyut").value);
let model=document.getElementById("atModel").value;
let seedYazi=document.getElementById("atSeed").value.trim();
let govde={resimler:giris.map(function(x){ return x.split(",")[1]; }),metin:metin,boyut:boyut,model:model};
if(seedYazi!=="")govde.seed=Number(seedYazi);
let dugme=document.getElementById("atOlustur");
dugme.disabled=true;
dugme.textContent="Oluşturuluyor…";
sonuc.innerHTML="";
let bas=performance.now();
sunucu("avatar/deneme",govde).then(function(v){
let sn=String(((performance.now()-bas)/1000).toFixed(1)).replace(".",",");
// Çıkışın biçimi base64'ün başından anlaşılır
let tur=v.resim.indexOf("/9j/")===0 ? "jpeg" : v.resim.indexOf("UklGR")===0 ? "webp" : "png";
let adres="data:image/"+tur+";base64,"+v.resim;
let adlar=["1. geniş kadraj","2. yüz"];
sonuc.innerHTML="<div class=\"at-yanyana\"><div class=\"at-girisler\">"
+giris.map(function(x,n){ return "<figure><img src=\""+x+"\" alt=\"\"><figcaption>"+adlar[n]+" (512×512)</figcaption></figure>"; }).join("")
+"</div><figure><img src=\""+adres+"\" alt=\"\"><figcaption>Sonuç ("+boyut+"×"+boyut+")</figcaption></figure></div>"
+"<p class=\"at-bilgi\">flux-2-klein-"+v.model+" · "+sn+" sn · seed "+v.seed+"</p>"
+"<a class=\"at-indir\" href=\""+adres+"\" download=\"avatar-"+v.model+"-"+v.seed+"."+(tur==="jpeg" ? "jpg" : tur)+"\">İndir</a>";
},function(e){
sonuc.innerHTML="<p class=\"at-hata\">Hata: "+yazi((e && (e.kod || e.message)) || e)+"</p>";
}).then(function(){
dugme.disabled=false;
dugme.textContent="Oluştur";
});
};

})();
