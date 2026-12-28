/* ==========================================================================
   GEÇİCİ: Kelime Serüveni "Tohum girerek oyna" (Test 2 / Test 4'ü kayıttaki tohum ve zorlukla açar).
   Silmek için bu dosyayı ve index.html'deki <script src="js/testtohum.js"> satırını kaldırmak yeter.
   Kutuya "Tohum: … | Zorluk: …" satırı ya da kaydın tamamı yapıştırılabilir; ilk tohum (32 karakter) ve ilk zorluk (0–100)
   alınır. Oyun seçilen testin kayıtlarına eklenir; kopyalanan metinde ilk satırın sonunda "elle tohum".
   ========================================================================== */
(function(){

// Kart test kartlarının altında durur (Test 4 kartından sonra)
function kartEkle(){
let kutu=document.getElementById("seruvenKisimlar");
if(!kutu)return;
let kart=document.getElementById("testTohumKart"), t4=document.getElementById("test4Kart");
if(kart){
if(t4 && t4.nextSibling!==kart)t4.after(kart);
return;
}
kart=document.createElement("div");
kart.id="testTohumKart";
kart.className="seruven-kart";
kart.onclick=testTohumMenu;
kart.innerHTML="<div class=\"seruven-kart-ikon\" style=\"background:linear-gradient(135deg,#64748b,#334155);\">🌱</div>"
+"<div class=\"seruven-kart-govde\"><div class=\"seruven-kart-ad\">Tohum girerek oyna</div></div>"
+"<button class=\"seruven-oynat\" onclick=\"event.stopPropagation();testTohumMenu()\"><i class=\"fa-solid fa-play\"></i></button>";
if(t4)t4.after(kart);
else kutu.appendChild(kart);
}

window.testTohumMenu=function(){
openDetailModal("<p class=\"screen-title\">Tohum girerek oyna</p>"
+"<div class=\"tt-secim\"><label><input type=\"radio\" name=\"ttTest\" value=\"2\" checked>Test 2</label><label><input type=\"radio\" name=\"ttTest\" value=\"4\">Test 4</label></div>"
+"<textarea id=\"ttMetin\" rows=\"3\" placeholder=\"Tohum: … | Zorluk: …\"></textarea>"
+"<p id=\"ttUyari\"></p>"
+"<button class=\"menu-card full-card new\" onclick=\"testTohumBasla()\"><div class=\"menu-copy\"><b>Başla</b></div></button>"
+"<button class=\"menu-card full-card white\" style=\"margin-top:0.8em;\" onclick=\"closeDetailModal()\"><div class=\"menu-copy\"><b>Kapat</b></div></button>");
};

window.testTohumBasla=function(){
let metin=document.getElementById("ttMetin").value;
let t=metin.match(/Tohum:\s*([0-9a-fA-F]{32})(?![0-9a-fA-F])/), z=metin.match(/Zorluk:\s*(\d{1,3})(?!\d)/);
let zorluk=z ? Number(z[1]) : -1;
if(!t || zorluk<0 || zorluk>100){
document.getElementById("ttUyari").textContent="Tohum ve zorluk okunamadı";
return;
}
let test=document.querySelector("input[name=ttTest]:checked").value;
pencereyiKapatGec();
if(test==="4")test4Baslat(t[1].toLowerCase(),zorluk);
else test2Baslat(t[1].toLowerCase(),zorluk);
};

let kutuGozle=document.getElementById("seruvenKisimlar");
if(kutuGozle)new MutationObserver(kartEkle).observe(kutuGozle,{childList:true});
kartEkle();

let stil=document.createElement("style");
stil.textContent=".tt-secim{display:flex;justify-content:center;gap:1.4em;margin:0.6em 0;font-weight:800;}"
+".tt-secim label{display:flex;align-items:center;gap:0.4em;}"
+"#ttMetin{width:100%;box-sizing:border-box;padding:0.5em;border:0.1em solid #cbd5e1;border-radius:0.5em;font-size:0.8em;resize:none;}"
+"#ttUyari{min-height:1.2em;margin:0.4em 0;color:#e74c3c;font-size:0.8em;font-weight:700;}";
document.head.appendChild(stil);

})();
