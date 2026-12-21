/* Oyunun kendi dosyalarından harf üretimi, "kurulabilir", puan ve sözlük. app.js'teki işlevler metin olarak alınıp olduğu gibi
   çalıştırılır, yalnız rastgele sayı kaynağı tohumlu olanla değiştirilir. Oyuna yazmaz. */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

if (!process.argv[2]) { console.error("Oyunun klasörünü yaz (örnek: ../..)"); process.exit(1); }
const OYUN = path.resolve(process.argv[2]);
export const O = await import(pathToFileURL(path.join(OYUN, "shared/oyun.js")));
const oku = (d) => fs.readFileSync(path.join(OYUN, d), "utf8");

/* ---------- Tohumlu rastgele sayı (sfc32) ---------- */
export function uretec(metin) {
  let h = 1779033703 ^ metin.length;
  for (let i = 0; i < metin.length; i++) { h = Math.imul(h ^ metin.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  const t = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  let a = t(), b = t(), c = t(), d = t();
  const s = () => {
    const x = (a + b + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); c = (c + x) | 0; return x >>> 0;
  };
  for (let i = 0; i < 15; i++) s();
  return s;
}

/* ---------- Oyunun işlevleri ---------- */
function islev(metin, ad) {
  const b = metin.indexOf("\nfunction " + ad + "(");
  if (b < 0) throw new Error("Oyun kodunda bulunamadı: " + ad);
  let i = metin.indexOf("{", b), derin = 0;
  do { if (metin[i] === "{") derin++; else if (metin[i] === "}") derin--; i++; } while (derin);
  return metin.slice(b, i);
}
const APP = oku("js/app.js"), SERUVEN = oku("js/seruven.js");
export const EN_AZ = Number(SERUVEN.match(/const SERUVEN_KLASIK_EN_AZ=(\d+);/)[1]);
const klasikKur = new Function("crypto", "Math", "window", "aktifPaket", "DICTIONARY",
  "let harfLastPick=null;" + ["letterRandom", "pickWeightedLetter", "shuffleArray", "computeAchievableWords", "drawWordLetters",
    "generateWordGameData"].map((a) => islev(APP, a)).join("") + "\nreturn {generateWordGameData,computeAchievableWords};");

const bitSay = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return Math.imul((v + (v >>> 4)) & 0xf0f0f0f, 0x1010101) >>> 24; };

export function dilYukle(kod) {
  const ek = kod.match(/^en(\d+)$/);
  let p = O.paket(ek ? "en" : kod), kelimeler = [];
  if (ek) {
    const v = JSON.parse(fs.readFileSync("veri/" + kod + ".json", "utf8"));
    p = { ...p, harfTablosu: v.harfTablosu }; kelimeler = v.kelimeler;
  } else {
    const self = {};
    new Function("self", oku("diller/" + kod + "-kelimeler.js"))(self);
    O.sozlukHazirla(self.KONFETI_SOZLUK[kod]).forEach((w) => kelimeler.push(w));
  }
  const siklik = new Map(fs.readFileSync("veri/" + (ek ? "en" : kod) + ".tsv", "utf8").trim().split("\n")
    .map((s) => { const [k, v] = s.split("\t"); return [k, Number(v)]; }));
  const harf = Object.keys(p.harfTablosu), bit = {};
  harf.forEach((h, i) => { bit[h] = 1 << i; });
  const maske = Int32Array.from(kelimeler, (w) => { let m = 0; for (const c of w) m |= bit[c]; return m; });
  return { kod, p, kelimeler, siklik, bit, maske };
}

export function tahtaUret(d, i, tohum) {
  const s = uretec([tohum, "tahta", d.kod, i].join("|"));
  const M = { floor: Math.floor, random: () => s() / 4294967296 };
  const crypto = { getRandomValues(a) { a[0] = s(); return a; } };
  let harfler, tur = 0;
  const window = { KonfetiOyun: { kurulabilir(w, h, j) { harfler = h; return O.kurulabilir(w, h, j); } } };
  // Hız için: ilk kelimede tahtanın harfleri görülür, sonra yalnız en çok bir harfi eksik kelimeler sorulur (sonuç aynıdır)
  const sozluk = { forEach(fn) {
    tur++; fn(d.kelimeler[0]);
    let eksik = 0; for (const h of harfler) eksik |= d.bit[h]; eksik = ~eksik;
    for (let k = 1; k < d.maske.length; k++) if (bitSay(d.maske[k] & eksik) <= 1) fn(d.kelimeler[k]);
  } };
  const oyun = klasikKur(crypto, M, window, () => d.p, sozluk);
  const v = oyun.generateWordGameData(EN_AZ);
  return { harfler: v.baseLetters, kelimeler: v.achievable, tur };
}

/* Harfleri verilen tahtada kurulabilen bütün kelimeler */
export const tahtaKelimeleri = (d, harfler) => d.kelimeler.filter((w) => O.kurulabilir(w, harfler, 1));
