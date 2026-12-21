/* Konfeti dil dengesi ölçümü (Klasik). Node 22 ya da üstü; ek paket gerekmez.

     node olc.mjs <oyun klasörü> [tahta sayısı=10000] [tohum=konfeti-1] [--duello] [--tam]

   Harf üretimi, "kurulabilir" ve puan oyunun kendi dosyalarından çalışır; app.js'teki işlevler metin olarak alınıp olduğu
   gibi çalıştırılır, yalnız rastgele sayı kaynağı tohumlu olanla değiştirilir.
   --duello: Serüven'deki Klasik tahtası yerine düellonun açılış tahtası (en az 60 kelime koşulu yok, zorluk var).
   --tam: hız için yapılan ön elemeyi kapatır (denetim için; sonuç aynı çıkmalı). */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const arg = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const DUELLO = process.argv.includes("--duello"), TAM = process.argv.includes("--tam");
const OYUN = path.resolve(arg[0]), ADET = Number(arg[1] || 10000), TOHUM = arg[2] || "konfeti-1";
const AYAR = JSON.parse(fs.readFileSync("ayarlar.json", "utf8"));
const SEVIYELER = Object.keys(AYAR.botlar);
const O = await import(pathToFileURL(path.join(OYUN, "shared/oyun.js")));
const oku = (d) => fs.readFileSync(path.join(OYUN, d), "utf8");

/* ---------- Tohumlu rastgele sayı (sfc32) ---------- */
function uretec(metin) {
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
const EN_AZ = Number(SERUVEN.match(/const SERUVEN_KLASIK_EN_AZ=(\d+);/)[1]);
const klasikKur = new Function("crypto", "Math", "window", "aktifPaket", "DICTIONARY",
  "let harfLastPick=null;" + ["letterRandom", "pickWeightedLetter", "shuffleArray", "computeAchievableWords", "drawWordLetters",
    "generateWordGameData"].map((a) => islev(APP, a)).join("") + "\nreturn {generateWordGameData,computeAchievableWords};");
const zorlukKur = new Function("Math", islev(oku("server/src/duelloOdasi.js"), "zorlukCek") + "\nreturn zorlukCek;");

const bitSay = (v) => { v -= (v >>> 1) & 0x55555555; v = (v & 0x33333333) + ((v >>> 2) & 0x33333333); return Math.imul((v + (v >>> 4)) & 0xf0f0f0f, 0x1010101) >>> 24; };

function dilYukle(kod) {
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

async function tahtaUret(d, i) {
  const s = uretec([TOHUM, "tahta", d.kod, i].join("|"));
  const M = { floor: Math.floor, random: () => s() / 4294967296 };
  const crypto = { getRandomValues(a) { a[0] = s(); return a; } };
  let harfler, tur = 0;
  const window = { KonfetiOyun: { kurulabilir(w, h, j) { harfler = h; return O.kurulabilir(w, h, j); } } };
  // Hız için: ilk kelimede tahtanın harfleri görülür, sonra yalnız en çok bir harfi eksik kelimeler sorulur (sonuç aynıdır)
  const sozluk = { forEach(fn) {
    tur++; fn(d.kelimeler[0]);
    let eksik = 0; for (const h of harfler) eksik |= d.bit[h]; eksik = ~eksik;
    for (let k = 1; k < d.maske.length; k++) if (TAM || bitSay(d.maske[k] & eksik) <= 1) fn(d.kelimeler[k]);
  } };
  const oyun = klasikKur(crypto, M, window, () => d.p, sozluk);
  if (DUELLO) {
    const t = await O.acilisTahtasi(TOHUM + "|" + i, zorlukKur(M)(), false, d.kod);
    return { kelimeler: oyun.computeAchievableWords(t.map((x) => x.harf).filter((h) => h !== O.JOKER), 1), tur };
  }
  return { kelimeler: oyun.generateWordGameData(EN_AZ).achievable, tur };
}

/* ---------- Bot ----------
   Bilgi: sıklığı eşiğin altındaki kelimeyi bilmez.
   Bulma: her bildiği kelimeyi p olasılıkla fark eder; p = bulma × uzunlukCarpani^(4'ten fazla harf) × seyreklikCarpani^(milyonda 100'ün
   altındaki her 10 kat için 1). Fark ettiklerini, kolay olan (p'si yüksek) öne gelme eğilimiyle rastgele sırada yazar.
   Hız: iki kelime arası süre üstel dağılımlıdır; ortalaması hiz × (baştaki kolaylık toplamı / kalan kolaylık toplamı), en çok
   enCokYavaslama katı. */
function botOyna(ks, frekans, b, r) {
  const w = [];
  let bilinen = 0;
  for (let i = 0; i < ks.length; i++) {
    const f = frekans[i];
    if (!(f >= b.bilgi)) continue;
    bilinen++;
    const p = b.bulma * AYAR.uzunlukCarpani ** Math.max(0, ks[i].length - 4) * AYAR.seyreklikCarpani ** Math.max(0, Math.log10(100 / f));
    if (r() < p) w.push({ k: ks[i], p, s: -Math.log(1 - r()) / p });
  }
  w.sort((x, y) => x.s - y.s);
  let top = 0;
  for (const x of w) top += x.p;
  let kalan = top, t = 0, puan = 0, n = 0;
  for (const x of w) {
    t += -Math.log(1 - r()) * b.hiz * Math.min(AYAR.enCokYavaslama, top / kalan);
    if (t > O.TUR_SURESI) break;
    puan += O.kelimePuani(x.k); n++; kalan = Math.max(1e-9, kalan - x.p);
  }
  return { puan, n, bilinen };
}

const ort = (a) => a.reduce((x, y) => x + y, 0) / a.length;
async function dilOlc(kod) {
  const d = dilYukle(kod);
  const gecerli = [], tur = [], ozet = {};
  let az = 0;
  for (const s of SEVIYELER) ozet[s] = { puan: [], n: [], bilinen: [] };
  for (let i = 0; i < ADET; i++) {
    const t = await tahtaUret(d, i);
    gecerli.push(t.kelimeler.length); tur.push(t.tur);
    if (t.kelimeler.length < EN_AZ) az++;
    const f = t.kelimeler.map((k) => d.siklik.get(k) || 0);
    for (const s of SEVIYELER) {
      const r = uretec([TOHUM, "bot", kod, i, s].join("|"));
      const o = botOyna(t.kelimeler, f, AYAR.botlar[s], () => r() / 4294967296);
      ozet[s].puan.push(o.puan); ozet[s].n.push(o.n); ozet[s].bilinen.push(o.bilinen);
    }
  }
  return { sozluk: d.kelimeler.length, gecerli, tur: ort(tur), az, ozet };
}

/* A'nın B'yi yenme olasılığı: A'nın bütün tahtaları B'nin bütün tahtalarıyla karşılaştırılır; eşitlik yarım sayılır */
function kazanma(a, b) {
  a = Float64Array.from(a).sort(); b = Float64Array.from(b).sort();
  let k = 0, i = 0, j = 0;
  for (const x of a) { while (i < b.length && b[i] < x) i++; if (j < i) j = i; while (j < b.length && b[j] <= x) j++; k += (i + j) / 2; }
  return k / a.length / b.length;
}

/* ---------- Çalıştır ve yaz ---------- */
const DILLER = Object.keys(O.DILLER), HEPSI = DUELLO ? DILLER : [...DILLER, "en60", "en70"];
const S = {}, sat = [];
const yaz = (x = "") => sat.push(x);
for (const kod of HEPSI) { const t = Date.now(); S[kod] = await dilOlc(kod); console.error(kod, ((Date.now() - t) / 1000).toFixed(1) + " sn"); }

const yuzde = (x) => (100 * x).toFixed(1);
const dilim = (s, q) => s[Math.floor(q * (s.length - 1))];
yaz(`Tahta: dil başına ${ADET}, tohum "${TOHUM}", ${DUELLO ? "düello açılış tahtası" : "Klasik (Serüven) tahtası"}, süre ${O.TUR_SURESI} sn\n`);
yaz("| Dil | Sözlük | Tahtadaki geçerli kelime: ortalama | ortanca | %10–%90 | Tahta başına deneme | 60'ın altında kalan |\n|---|---|---|---|---|---|---|");
for (const k of HEPSI) {
  const g = Int32Array.from(S[k].gecerli).sort();
  yaz(`| ${k} | ${S[k].sozluk} | ${ort(S[k].gecerli).toFixed(0)} | ${dilim(g, 0.5)} | ${dilim(g, 0.1)}–${dilim(g, 0.9)} | ${S[k].tur.toFixed(2)} | ${S[k].az} |`);
}
yaz();
for (const s of SEVIYELER) {
  yaz(`**${s}**\n\n| Dil | Bildiği | Bulduğu | Ortalama puan | Std. sapma | %10 | %25 | %50 | %75 | %90 |\n|---|---|---|---|---|---|---|---|---|---|`);
  for (const k of HEPSI) {
    const z = S[k].ozet[s], p = Int32Array.from(z.puan).sort(), m = ort(z.puan);
    const sd = Math.sqrt(ort(z.puan.map((x) => (x - m) ** 2)));
    yaz(`| ${k} | ${ort(z.bilinen).toFixed(0)} | ${ort(z.n).toFixed(1)} | ${m.toFixed(0)} | ${sd.toFixed(0)} | ${[0.1, 0.25, 0.5, 0.75, 0.9].map((q) => dilim(p, q)).join(" | ")} |`);
  }
  yaz();
}
const K = Object.fromEntries(HEPSI.map((k) => [k, ort(S.tr.ozet.orta.puan) / ort(S[k].ozet.orta.puan)]));
yaz("| Dil | " + HEPSI.join(" | ") + " |\n|---|" + HEPSI.map(() => "---|").join(""));
yaz("| Katsayı (orta) | " + HEPSI.map((k) => K[k].toFixed(3)).join(" | ") + " |");
for (const s of SEVIYELER) if (s !== "orta") yaz(`| ${s} seviyenin kendi katsayısı | ` + HEPSI.map((k) => (ort(S.tr.ozet[s].puan) / ort(S[k].ozet[s].puan)).toFixed(3)).join(" | ") + " |");
yaz();
const oran = (s, a, b, kat) => kazanma(S[a].ozet[s].puan.map((x) => x * (kat ? K[a] : 1)), S[b].ozet[s].puan.map((x) => x * (kat ? K[b] : 1)));
const disi = [];
for (const s of SEVIYELER) for (const kat of [false, true]) {
  yaz(`**${s}, ${kat ? "katsayılı" : "ham"}** (satırdaki dilin kazanma yüzdesi)\n\n| | ${DILLER.join(" | ")} |\n|---|${DILLER.map(() => "---|").join("")}`);
  for (const a of DILLER) yaz(`| **${a}** | ` + DILLER.map((b) => (a === b ? "–" : yuzde(oran(s, a, b, kat)))).join(" | ") + " |");
  yaz();
  const pay = s === "orta" ? 0.03 : 0.05;
  let n = 0, enk = 0.5;
  for (let i = 0; i < DILLER.length; i++) for (let j = i + 1; j < DILLER.length; j++) {
    const o = oran(s, DILLER[i], DILLER[j], kat);
    if (Math.abs(o - 0.5) > Math.abs(enk - 0.5)) enk = o;
    if (Math.abs(o - 0.5) > pay) { n++; if (kat) disi.push(`${s}: ${DILLER[i]}–${DILLER[j]} %${yuzde(o)}`); }
  }
  yaz(`Hedef dışı çift: ${n} / 36; en uç oran %${yuzde(enk)}\n`);
}
yaz("Katsayılıyken hedef dışında kalanlar: " + (disi.join("; ") || "yok") + "\n");
if (!DUELLO) {
  yaz("| İngilizce boyutu | Katsayı | " + DILLER.filter((x) => x !== "en").map((x) => "ham, " + x + " karşısında").join(" | ") + " |\n|---|---|" + DILLER.slice(1).map(() => "---|").join(""));
  for (const e of ["en60", "en70", "en"]) yaz(`| ${e === "en" ? "95 (oyundaki)" : e.slice(2)} | ${K[e].toFixed(3)} | ` + DILLER.filter((x) => x !== "en").map((x) => yuzde(oran("orta", e, x, false))).join(" | ") + " |");
}
fs.mkdirSync("sonuc", { recursive: true });
const ad = `sonuc/${DUELLO ? "duello" : "klasik"}-${ADET}`;
fs.writeFileSync(ad + ".md", sat.join("\n") + "\n");
fs.writeFileSync(ad + "-puanlar.json", JSON.stringify(Object.fromEntries(HEPSI.map((k) => [k, Object.fromEntries(SEVIYELER.map((s) => [s, S[k].ozet[s].puan]))]))));
console.log("Yazıldı: " + ad + ".md");
