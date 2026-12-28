/* Konfeti oyun kuralları: telefon ve sunucu bu dosyayı birlikte kullanır
   (düelloda ve kişisel turnuvada harfleri telefon, günlük ve haftalık turnuvada sunucu üretir).
   Harfler gizli bir tohumdan hesaplanır; aynı tohum, aynı zorluk ve aynı dil her zaman aynı harfleri verir. */

import tr from "../diller/tr.js";
import en from "../diller/en.js";
import es from "../diller/es.js";
import de from "../diller/de.js";
import fr from "../diller/fr.js";
import it from "../diller/it.js";
import pt from "../diller/pt.js";
import nl from "../diller/nl.js";
import pl from "../diller/pl.js";

export const TUR_SURESI = 120;
export const JOKER = "★";
export const JOKER_CAN = 9;
export const JOKER_IHTIMAL = 0.15;
export const KALAN_SANIYE_PUANI = 2;

/* Oyun dilleri: taşlar, sıklıklar, sesliler vb. diller/ klasöründeki paketlerde */
export const DILLER = { tr: tr, en: en, es: es, de: de, fr: fr, it: it, pt: pt, nl: nl, pl: pl };

/* Sözlük: sıralı kelime metni ("\nKELİME\nKELİME\n...\n") kelimelere bölünmeden, olduğu gibi tutulur.
   Arama ikili aramadır (metindeki sıra JavaScript'in metin karşılaştırmasıyla aynı); telefon ve sunucu birlikte kullanır. */
export function sozlukHazirla(metin){
const son=metin.length-1;
return {
has:function(kelime){
if(typeof kelime!=="string" || !kelime || kelime.includes("\n"))return false;
let alt=0, ust=son;            // metin[alt] ve metin[ust] her zaman satır sonu
while(alt<ust){
let bas=metin.lastIndexOf("\n",(alt+ust)>>>1);
let bit=metin.indexOf("\n",bas+1);
let w=metin.slice(bas+1,bit);
if(w===kelime)return true;
if(w<kelime)alt=bit; else ust=bas;
}
return false;
},
forEach:function(fn){
for(let bas=0, bit; (bit=metin.indexOf("\n",bas+1))>0; bas=bit)fn(metin.slice(bas+1,bit));
}
};
}

/* Telefonun eklediği deneme paketleri (Test 3 ve Test 4'ün ekli Türkçesi): DILLER'de değildir, dil seçeneklerinde ve
   sunucuda görünmez; sunucu hiç eklemez */
const EK_PAKETLER = {};
export function paketEkle(p){
EK_PAKETLER[p.kod]=p;
}

export function paket(dil){
return DILLER[dil] || EK_PAKETLER[dil] || tr;
}

/* Paket başına bir kez hesaplanan harf havuzları */
const HAVUZLAR = {};
function havuzlar(p){
if(!HAVUZLAR[p.kod]){
let tum=Object.keys(p.harfTablosu);
HAVUZLAR[p.kod]={ serbest:tum, sesli:p.sesliler, sessiz:tum.filter(function(h){ return !p.sesliler.includes(h); }) };
}
return HAVUZLAR[p.kod];
}

const PUAN_TABLOSU = {2:10,3:15,4:25,5:55,6:70,7:85,8:100};

export function kelimePuani(kelime){
return PUAN_TABLOSU[kelime.length] || 0;
}

function harfAgirligi(harf,zorluk,p){
let agirlik=p.harfTablosu[harf].freq;
if(p.zorHarfler.includes(harf))agirlik*=1+zorluk/100;
return agirlik;
}

/* ---------- Tohumdan sayı ---------- */

const kodlayici=new TextEncoder();

/* tohum + akış adı + sıra numarası -> 0 ile 1 arası sayı (SHA-256) */
async function sayi(tohum,akis,sira){
let ozet=await crypto.subtle.digest("SHA-256",kodlayici.encode(tohum+"|"+akis+"|"+sira));
let v=new DataView(ozet).getUint32(0);
return v/4294967296;
}

export function yeniTohum(){
let b=new Uint8Array(16);
crypto.getRandomValues(b);
return Array.from(b,function(x){ return x.toString(16).padStart(2,"0"); }).join("");
}

/* Turnuvada açılıştan sonraki harfler oyuncuya özel tohumdan gelir */
export async function oyuncuTohumu(tohum,uid){
let ozet=await crypto.subtle.digest("SHA-256",kodlayici.encode(tohum+"|oyuncu|"+uid));
return Array.from(new Uint8Array(ozet).slice(0,16),function(x){ return x.toString(16).padStart(2,"0"); }).join("");
}

/* Zorluk 0 = paketteki tablo; 100'e doğru zor harflerin sıklığı kademeli artar, 100'de iki katı olur */
function agirlikliSec(r,havuz,zorluk,p){
let toplam=0;
havuz.forEach(function(h){ toplam+=harfAgirligi(h,zorluk,p); });
let x=r*toplam;
for(let i=0;i<havuz.length;i++){
let w=harfAgirligi(havuz[i],zorluk,p);
if(x<w)return havuz[i];
x-=w;
}
return havuz[havuz.length-1];
}

function canSec(r,harf,p){
let e=p.harfTablosu[harf];
return Math.floor(r*(e.max-e.min+1))+e.min;
}

/* ---------- Harf sırası ----------
   Üç ayrı sıra vardır: serbest (bütün harfler), sesli ve sessiz.
   Joker zarı serbest sıranın her adımı için ayrıca atılır. */

export class HarfSirasi {

constructor(tohum,zorluk,dil){
this.tohum=tohum;
this.zorluk=zorluk;
this.p=paket(dil);
this.liste={serbest:[],sesli:[],sessiz:[]};
this.zar=[];
this.konum={serbest:0,sesli:0,sessiz:0};
}

/* Her sıradan en az "adet" kadar taş hazır olsun (önceden hesaplanır, oyun sırasında bekleme olmaz).
   Aynı anda iki kez çağrılırsa ikincisi birincinin bitmesini bekler (yoksa taşların sırası karışır). */
hazirla(adet){
this.hazirlik=(this.hazirlik||Promise.resolve()).then(()=>this.hesapla(adet));
return this.hazirlik;
}

async hesapla(adet){
for(let ad of ["serbest","sesli","sessiz"]){
let l=this.liste[ad];
while(l.length<this.konum[ad]+adet){
let i=l.length;
let harf=agirlikliSec(await sayi(this.tohum,ad,i),havuzlar(this.p)[ad],this.zorluk,this.p);
let can=canSec(await sayi(this.tohum,ad+"-can",i),harf,this.p);
l.push({harf:harf,can:can});
}
}
while(this.zar.length<this.konum.serbest+adet){
this.zar.push(await sayi(this.tohum,"joker",this.zar.length));
}
}

yeterli(){
return ["serbest","sesli","sessiz"].every((ad)=>this.liste[ad].length-this.konum[ad]>=8) && this.zar.length-this.konum.serbest>=8;
}

/* Serbest sıradan bir adım: joker gelebilir */
serbestAl(jokerVar){
let i=this.konum.serbest++;
if(!jokerVar && this.zar[i]<JOKER_IHTIMAL)return {harf:JOKER,can:JOKER_CAN};
return this.liste.serbest[i];
}

al(ad){
return this.liste[ad][this.konum[ad]++];
}

durum(){
return {konum:Object.assign({},this.konum)};
}

}

/* Turnuvada telefonun elindeki sıra: sunucunun önceden gönderdiği birkaç taştan oluşur.
   HarfSirasi ile aynı şekilde çalışır; taş biterse null döner ve telefon sunucunun cevabını bekler. */
export class OndenSira {

constructor(){
this.liste={serbest:[],sesli:[],sessiz:[]};
this.zar=[];
}

/* veri: {serbest:[...], sesli:[...], sessiz:[...], zar:[...]} (sıradaki taşlar, baştan) */
yenile(veri){
this.liste={serbest:veri.serbest.slice(),sesli:veri.sesli.slice(),sessiz:veri.sessiz.slice()};
this.zar=veri.zar.slice();
}

serbestAl(jokerVar){
if(!this.liste.serbest.length)return null;
let tas=this.liste.serbest.shift();
let zar=this.zar.shift();
if(!jokerVar && zar<JOKER_IHTIMAL)return {harf:JOKER,can:JOKER_CAN};
return tas;
}

al(ad){
return this.liste[ad].length ? this.liste[ad].shift() : null;
}

}

/* Sunucu tarafı: sıradaki birkaç taşı telefona göndermek için */
export function ondenVeri(sira,adet){
let veri={zar:sira.zar.slice(sira.konum.serbest,sira.konum.serbest+adet)};
for(let ad of ["serbest","sesli","sessiz"])veri[ad]=sira.liste[ad].slice(sira.konum[ad],sira.konum[ad]+adet);
return veri;
}

/* ---------- Açılış tahtası ----------
   2 sesli + 3 sessiz + 2 serbest + joker (joker her zaman sağ altta, 8. yerde) */
export async function acilisTahtasi(tohum,zorluk,turnuva,dil){
let p=paket(dil);
let h=havuzlar(p);
let harfler=[];
let sira=0;
for(let i=0;i<2;i++)harfler.push(agirlikliSec(await sayi(tohum,"acilis",sira++),h.sesli,zorluk,p));
for(let i=0;i<3;i++)harfler.push(agirlikliSec(await sayi(tohum,"acilis",sira++),h.sessiz,zorluk,p));
for(let i=0;i<2;i++)harfler.push(agirlikliSec(await sayi(tohum,"acilis",sira++),h.serbest,zorluk,p));

// karıştır
for(let i=harfler.length-1;i>0;i--){
let j=Math.floor((await sayi(tohum,"karistir",i))*(i+1));
[harfler[i],harfler[j]]=[harfler[j],harfler[i]];
}

let taslar=[];
for(let i=0;i<harfler.length;i++){
taslar.push({harf:harfler[i],can:canSec(await sayi(tohum,"acilis-can",i),harfler[i],p)});
}

// Turnuvada en az 4 harfin canı 1 olur (hangi 4 harf olduğu da tohumdan gelir)
if(turnuva){
let yerler=[0,1,2,3,4,5,6];
for(let i=yerler.length-1;i>0;i--){
let j=Math.floor((await sayi(tohum,"acilis-can1",i))*(i+1));
[yerler[i],yerler[j]]=[yerler[j],yerler[i]];
}
yerler.slice(0,4).forEach(function(y){ taslar[y].can=1; });
}

taslar.push({harf:JOKER,can:JOKER_CAN});
return taslar;
}

/* ---------- Tahta ----------
   Bir kelime yazılınca kullanılan taşların canı 1 azalır; canı biten taşın yerine sıradan yeni taş gelir. */
export class Tahta {

constructor(taslar,sira,dil){
this.taslar=taslar.map(function(t){ return {harf:t.harf,can:t.can}; });
this.sira=sira;
this.p=paket(dil);
this.bulunanlar=new Set();
this.puan=0;
}

harfler(){
return this.taslar.filter(function(t){ return t.harf!==JOKER; }).map(function(t){ return t.harf; });
}

/* yerler: kullanılan taşların sırası (seçilme sırasıyla); jokerHarfi: joker hangi harfin yerine geçtiyse
   sozluk: has(kelime) yöntemi olan sözlük (sozlukHazirla). Geçerliyse puanı ekler ve tahtayı günceller. */
kelimeYaz(yerler,jokerHarfi,sozluk){

if(!Array.isArray(yerler) || yerler.length<2)return {tamam:false,sebep:"kisa"};
if(new Set(yerler).size!==yerler.length)return {tamam:false,sebep:"tekrar-tas"};
if(yerler.some((y)=>!(y>=0 && y<this.taslar.length)))return {tamam:false,sebep:"yer"};

let jokerKullanildi=false;
let kelime="";
for(let y of yerler){
let t=this.taslar[y];
if(t.harf===JOKER){
if(!jokerHarfi || !this.p.harfTablosu[jokerHarfi])return {tamam:false,sebep:"joker"};
kelime+=jokerHarfi;
jokerKullanildi=true;
}
else kelime+=t.harf;
}

if(jokerKullanildi && kelime.length<(this.jokerEnAz||5))return {tamam:false,sebep:"joker-kisa"};   // jokerEnAz: yalnız Gizli Tablo ve test oyunları verir (telefonda)
if(this.bulunanlar.has(kelime))return {tamam:false,sebep:"bulundu",kelime:kelime};
if(!sozluk.has(kelime))return {tamam:false,sebep:"sozlukte-yok",kelime:kelime};

this.bulunanlar.add(kelime);
let puan=this.puanTablosu ? (this.puanTablosu[kelime.length] || 0) : kelimePuani(kelime);   // puanTablosu: yalnız test oyunları verir (telefonda)
this.puan+=puan;

let degisen=[];

for(let y of yerler){

let t=this.taslar[y];
t.can--;
if(t.can>0)continue;

// jokerSabit (yalnız test oyunları verir, telefonda): canı biten jokerin yerine aynı yere yeniden 9 canlı joker gelir;
// harf sırasından taş harcanmaz
if(this.jokerSabit && t.harf===JOKER){
this.taslar[y]={harf:JOKER,can:JOKER_CAN};
degisen.push(y);
continue;
}

let digerleri=this.taslar.filter(function(d,i){ return i!==y && d.harf!==JOKER; }).map(function(d){ return d.harf; });
let sesliler=this.p.sesliler;
let sesliSayisi=digerleri.filter(function(h){ return sesliler.includes(h); }).length;
let sessizSayisi=digerleri.length-sesliSayisi;
let jokerVar=this.taslar.some(function(d,i){ return d.harf===JOKER && i!==y; });

let yeni;
if(sesliSayisi<2)yeni=this.sira.al("sesli");
else if(sessizSayisi<3)yeni=this.sira.al("sessiz");
else yeni=this.sira.serbestAl(jokerVar);

// Telefondaki önden sıra bittiyse yeni taşı sunucu gönderecek
if(!yeni){
this.taslar[y]={harf:null,can:0};
degisen.push(y);
continue;
}

this.taslar[y]={harf:yeni.harf,can:yeni.can};
degisen.push(y);

}

// Joker her zaman sağ alttaki (8.) yerde durur
let jokerYeri=this.taslar.findIndex(function(t){ return t.harf===JOKER; });
if(jokerYeri!==-1 && jokerYeri!==7){
[this.taslar[7],this.taslar[jokerYeri]]=[this.taslar[jokerYeri],this.taslar[7]];
degisen.push(7,jokerYeri);
}

return {tamam:true,kelime:kelime,puan:puan,degisen:degisen};

}

}

/* Harflerle kelime kurulabilir mi (en fazla bir joker; jokerli kelime en az jokerEnAz harf: verilmezse 5,
   test oyunları 4 verir) */

export function kurulabilir(kelime, harfler, joker, jokerEnAz = 5) {
  const sayac = {};
  for (const h of harfler) sayac[h] = (sayac[h] || 0) + 1;
  let kalanJoker = joker, jokerKullanildi = false;
  for (const ch of kelime) {
    if (sayac[ch] > 0) sayac[ch]--;
    else if (kalanJoker > 0) { kalanJoker--; jokerKullanildi = true; }
    else return false;
  }
  return !(jokerKullanildi && kelime.length < jokerEnAz);
}
