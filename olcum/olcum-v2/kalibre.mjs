/* ayarla.py çağırır:  node kalibre.mjs <oyun klasörü> <ayar dosyası> <kayıt dosyası> <ilk test> <son test>
   1. Arama hızını, botun kayıttaki tahtalarda ortalama puanı kayıttakine eşit olacak biçimde ölçekler;
      arama oyun ilerledikçe yavaşlar (yavaslama), miktarı ilk 30 saniyede alınan puanın payından bulunur.
   2. Öteki seviyelerin düşünme çarpanını, Türkçe puanları hedef orana gelecek biçimde bulur (2000 yeni tahta). */
import fs from "node:fs";
import { O, dilYukle, tahtaUret, tahtaKelimeleri, uretec } from "./oyun.mjs";
import { kayitOku } from "./kayit.mjs";
import { hazirla, oyna } from "./bot.mjs";

const DOSYA = process.argv[3], ayar = JSON.parse(fs.readFileSync(DOSYA, "utf8"));
const d = dilYukle("tr"), kayit = kayitOku(process.argv[4], Number(process.argv[5]), Number(process.argv[6]));
const kayitTahta = kayit.map((t) => [tahtaKelimeleri(d, t.harfler), t.harfler]);
const yeniTahta = Array.from({ length: 2000 }, (_, i) => { const t = tahtaUret(d, i, "ayar"); return [t.kelimeler, t.harfler]; });

function ortalama(tahtalar, seviye, tekrar, sure = Infinity) {   // sure: yalnız bu saniyeye kadar alınan puan
  let top = 0;
  tahtalar.forEach(([k, h], i) => {
    const t = hazirla(k, h, d.siklik, ayar);
    for (let j = 0; j < tekrar; j++) {
      const r = uretec(["ayar", i, j, seviye].join("|"));
      for (const x of oyna(t, ayar, seviye, () => r() / 4294967296)) if (x.t <= sure) top += x.puan;
    }
  });
  return top / tahtalar.length / tekrar;
}
/* f azalan; f(x) = hedef olan x (ikiye bölme, logaritmik) */
function coz(f, hedef, alt, ust) {
  for (let i = 0; i < 14; i++) { const o = Math.sqrt(alt * ust); if (f(o) > hedef) alt = o; else ust = o; }
  return Math.sqrt(alt * ust);
}

const hedef = kayit.reduce((a, t) => a + t.puan, 0) / kayit.length;
const ilk30 = kayit.reduce((a, t) => a + t.kelimeler.reduce((b, x) => b + (x.t <= 30 ? O.kelimePuani(x.k) : 0), 0), 0) / kayit.length;
const { enAz, zorluk } = ayar.arama, sv = ayar.seviyeler;
const tempo = (x) => { ayar.arama.enAz = enAz * x; ayar.arama.zorluk = zorluk * x; };
let x;
for (let tur = 0; tur < 3; tur++) {   // seviyeler yarım kademelerle birbirine bağlı olduğu için birkaç tur
  let alt = 0, ust = 8;
  for (let i = 0; i < 8; i++) {
    ayar.arama.yavaslama = (alt + ust) / 2;
    x = coz((v) => { tempo(v); return ortalama(kayitTahta, 2, 100); }, hedef, 0.02, 4); tempo(x);
    if (ortalama(kayitTahta, 2, 100, 30) < ilk30) alt = ayar.arama.yavaslama; else ust = ayar.arama.yavaslama;
  }
  x = coz((v) => { tempo(v); return ortalama(kayitTahta, 2, 300); }, hedef, 0.02, 4); tempo(x);
  const iyi = ortalama(yeniTahta, 2, 1);
  for (const s of [1, 0, 3]) {
    sv.dusunmeCarpani[s] = coz((v) => { sv.dusunmeCarpani[s] = v; return ortalama(yeniTahta, s, 1); }, iyi * sv.hedefPuanOrani[s], 0.05, 20);
  }
}
const yu = (v) => Math.round(v * 1e4) / 1e4;
sv.dusunmeCarpani = sv.dusunmeCarpani.map(yu); ayar.arama.enAz = yu(ayar.arama.enAz); ayar.arama.zorluk = yu(ayar.arama.zorluk);
fs.writeFileSync(DOSYA, JSON.stringify(ayar, null, 2) + "\n");
console.log("arama hızı çarpanı", yu(x), "| kayıt ortalaması", hedef, "bot", yu(ortalama(kayitTahta, 2, 300)), "| Türkçe ortalama puan",
  sv.adlar.map((a, s) => a + " " + Math.round(ortalama(yeniTahta, s, 1))).join(", "));
