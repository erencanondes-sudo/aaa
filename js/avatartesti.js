/* ==========================================================================
   GEÇİCİ: Ayarlar → Deneme'de "🎨 Avatar testi" (Cloudflare Workers AI, FLUX.2 [klein] 4B).
   Resim seçilir, kare kırpılır, 512×512'ye küçültülüp metinle sunucuya gider (modelin giriş resmi en fazla 512×512).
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
+"<div class=\"at-kirp\" id=\"atKirp\"><img id=\"atKaynak\" alt=\"\"></div>"
+"<input type=\"range\" id=\"atYakin\" min=\"1\" max=\"4\" step=\"0.01\" value=\"1\" oninput=\"avatarTestiYakinlastir()\">"
+"<p class=\"at-not\">Sürükleyerek yerleştir, çubukla yakınlaştır. Kare alan 512×512'ye küçültülüp gönderilir.</p>"
+"</div>"
+"<textarea id=\"atMetin\" rows=\"4\" oninput=\"avatarTestiMetinKaydet()\"></textarea>"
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
+"#avatarTesti textarea{width:100%;box-sizing:border-box;padding:0.6em;border:0.08em solid #cbd5e1;border-radius:0.6em;font-size:1em;font-family:inherit;resize:vertical;}"
+"#avatarTesti .at-ayarlar{display:flex;gap:0.8em;margin:0.6em 0;}"
+"#avatarTesti .at-ayarlar label{flex:1;display:flex;flex-direction:column;font-size:0.85em;color:#64748b;gap:0.2em;}"
+"#avatarTesti .at-ayarlar select,#avatarTesti .at-ayarlar input{padding:0.5em;border:0.08em solid #cbd5e1;border-radius:0.5em;font-size:1.1em;color:#1e293b;background:#fff;}"
+"#avatarTesti .at-olustur{width:100%;padding:0.75em;border:0;border-radius:0.6em;background:#0088ff;color:#fff;font-weight:700;font-size:1em;}"
+"#avatarTesti .at-olustur:disabled{opacity:0.6;}"
+"#avatarTesti .at-yanyana{display:flex;gap:2vw;margin-top:1em;}"
+"#avatarTesti .at-yanyana figure{flex:1;margin:0;}"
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

/* ---------- Kare kırpma: resim kutuyu hep doldurur; sürükleme ve yakınlaştırma ---------- */

let kirp={g:0,y:0,olcek:1,taban:1,x:0,yy:0};
let kaynak=document.getElementById("atKaynak");
let kutu=document.getElementById("atKirp");

function kutuBoyu(){ return kutu.getBoundingClientRect().width; }

function sinirla(){
let b=kutuBoyu();
kirp.x=Math.min(0,Math.max(b-kirp.g*kirp.olcek,kirp.x));
kirp.yy=Math.min(0,Math.max(b-kirp.y*kirp.olcek,kirp.yy));
kaynak.style.transform="translate("+kirp.x+"px,"+kirp.yy+"px) scale("+kirp.olcek+")";
}

window.avatarTestiResim=function(girdi){
let dosya=girdi.files && girdi.files[0];
if(!dosya)return;
let okuyucu=new FileReader();
okuyucu.onload=function(){
kaynak.onload=function(){
document.getElementById("atKirpAlani").style.display="block";
let b=kutuBoyu();
kirp.g=kaynak.naturalWidth;
kirp.y=kaynak.naturalHeight;
kirp.taban=b/Math.min(kirp.g,kirp.y);
kirp.olcek=kirp.taban;
document.getElementById("atYakin").value=1;
// Ortalanır
kirp.x=(b-kirp.g*kirp.olcek)/2;
kirp.yy=(b-kirp.y*kirp.olcek)/2;
sinirla();
};
kaynak.src=okuyucu.result;
};
okuyucu.readAsDataURL(dosya);
};

window.avatarTestiYakinlastir=function(){
let b=kutuBoyu(), eski=kirp.olcek;
kirp.olcek=kirp.taban*Number(document.getElementById("atYakin").value);
// Kutunun ortası yerinde kalır
kirp.x=b/2-(b/2-kirp.x)*kirp.olcek/eski;
kirp.yy=b/2-(b/2-kirp.yy)*kirp.olcek/eski;
sinirla();
};

let surukle=null;
kutu.addEventListener("pointerdown",function(e){
if(!kirp.g)return;
surukle={px:e.clientX,py:e.clientY,x:kirp.x,y:kirp.yy};
kutu.setPointerCapture(e.pointerId);
});
kutu.addEventListener("pointermove",function(e){
if(!surukle)return;
kirp.x=surukle.x+e.clientX-surukle.px;
kirp.yy=surukle.y+e.clientY-surukle.py;
sinirla();
});
kutu.addEventListener("pointerup",function(){ surukle=null; });
kutu.addEventListener("pointercancel",function(){ surukle=null; });

/* Kırpılan kare 512×512 JPEG olarak (base64) */
function kirpilmis(){
let b=kutuBoyu();
let tuval=document.createElement("canvas");
tuval.width=tuval.height=GIRIS;
let c=tuval.getContext("2d");
c.imageSmoothingQuality="high";
c.drawImage(kaynak,-kirp.x/kirp.olcek,-kirp.yy/kirp.olcek,b/kirp.olcek,b/kirp.olcek,0,0,GIRIS,GIRIS);
return tuval.toDataURL("image/jpeg",0.92);
}

/* ---------- Oluştur ---------- */

function yazi(x){ return String(x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }

window.avatarTestiOlustur=function(){
let sonuc=document.getElementById("atSonuc");
let metin=document.getElementById("atMetin").value;
if(!kirp.g){ sonuc.innerHTML="<p class=\"at-hata\">Önce resim seç.</p>"; return; }
if(!metin){ sonuc.innerHTML="<p class=\"at-hata\">Metni yaz.</p>"; return; }
let giris=kirpilmis();
let boyut=Number(document.getElementById("atBoyut").value);
let seedYazi=document.getElementById("atSeed").value.trim();
let govde={resim:giris.split(",")[1],metin:metin,boyut:boyut};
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
sonuc.innerHTML="<div class=\"at-yanyana\"><figure><img src=\""+giris+"\" alt=\"\"><figcaption>Yüklediğin (512×512)</figcaption></figure>"
+"<figure><img src=\""+adres+"\" alt=\"\"><figcaption>Sonuç ("+boyut+"×"+boyut+")</figcaption></figure></div>"
+"<p class=\"at-bilgi\">"+sn+" sn · seed "+v.seed+"</p>"
+"<a class=\"at-indir\" href=\""+adres+"\" download=\"avatar-"+v.seed+"."+(tur==="jpeg" ? "jpg" : tur)+"\">İndir</a>";
},function(e){
sonuc.innerHTML="<p class=\"at-hata\">Hata: "+yazi((e && (e.kod || e.message)) || e)+"</p>";
}).then(function(){
dugme.disabled=false;
dugme.textContent="Oluştur";
});
};

})();
