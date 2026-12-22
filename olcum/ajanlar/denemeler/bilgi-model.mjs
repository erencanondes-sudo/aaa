/* Bilgi modellerinin Klasik katsayılara etkisi (olcum-v2 klasöründen).
     node ../ajanlar/denemeler/bilgi-model.mjs ../.. <model> <tahta sayısı> <çıktı.json> [diller] [tohum]
   Her model önce Türkçede ayarlanır: iyi bot 20 kayıttaki ortalamaya (812), öteki seviyeler v2'nin Türkçe oranlarına (0,375/0,675/1,325).
   seyrek = milyonda 1'den az geçen. pay = seyrekleri bilme payı. */
import fs from "node:fs";
import { O, dilYukle, tahtaUret, tahtaKelimeleri, uretec } from "../../olcum-v2/oyun.mjs";
import { kayitOku } from "../../olcum-v2/kayit.mjs";
import { hazirla, oyna } from "./bot-bilgi.mjs";
const AD = process.argv[3], N = +process.argv[4], KAY = [1, 0.5, 0, -0.7];
const V2 = { yari: 0.7227, egim: 0.9767 }, YOK = { yari: 18.9, egim: 0.29 }, KISA = { yari: 16.3, egim: 0.31 };
/* pay: harf sayısı → [kötü, orta, iyi, çok iyi]; iyi 2 harf ve 3+ harf kayıttan, öteki seviyeler TAHMİN */
const P2 = [0.1, 0.5, 1, 1], P3 = [0, 0.05, 0.11, 0.22], SIFIR = [0, 0, 0, 0], AZ = [0, 0.02, 0.05, 0.1];
const M = {
  v2: { c: V2, v2: true },
  sikliktan: { c: YOK, pay: () => SIFIR, iki: P2 },
  oran: { c: V2, pay: () => P3, iki: P2 },                       // seyreklerin aynı ORANI bilinir
  adet: { c: V2, pay: () => P3, iki: P2, adet: true },           // seyreklerin Türkçedeki kadar ADEDİ bilinir
  adetSik: { c: V2, pay: () => P3, iki: P2, adet: true, sirali: true }, // aynı adet, ama en sık geçenden başlanarak
  kisaAdet: { c: KISA, pay: (n) => (n === 3 ? AZ : SIFIR), iki: P2, adet: true }, // ezber yalnız 2-3 harflide
  adetKalan: { c: V2, pay: () => P3, iki: P2, adet: true, kalan: true },  // ayrıca 2 harfliye geçiş, bilinen kelime sayısına bakar
  kok: { c: V2, pay: () => P3, iki: P2, adet: true, kok: true },   // adet; ama sıklık madde başının toplamı (çekimi bilen köküyle bilir)
  yariKok: { c: V2, pay: () => P3, iki: P2, adet: true, kok: 0.5 }, // biçim ile kök sıklığının (logaritmik) ortası
  bicim: { c: { yari: 0.21, egim: 0.97 }, pay: () => [0, 0.06, 0.13, 0.26], iki: P2, adet: true, bicim: true }, // Türkçe de çekimsiz, yalnız yazılan biçimiyle sayılır
  ikiAdet: { c: V2, pay: () => P3, iki: P2, adet2: true },      // yalnız 2 harflilerde adet sınırı
  oluDolu: { c: V2, pay: () => P3, iki: P2, kalan: true, olu: 1 },  // milyonda 0,01'den seyrekleri kimse bilmiyor, sözlükte duruyorlar
  oluCikar: { c: V2, pay: () => P3, iki: P2, kalan: true, olu: 2 }, // aynı kelimeler sözlükten çıkıyor, harf tablosu yeniden hesaplanıyor
  liste: { c: V2, pay: () => P3, iki: P2, liste: true },         // ezber yalnız açık oyun listesindeki kelimelerde
  kokpay0: { c: V2, pay: () => P3, iki: P2, adet: true, kokpay: 0 }, kokpay25: { c: V2, pay: () => P3, iki: P2, adet: true, kokpay: 0.25 },
  kokpay50: { c: V2, pay: () => P3, iki: P2, adet: true, kokpay: 0.5 }, kokpay100: { c: V2, pay: () => P3, iki: P2, adet: true, kokpay: 1 },
}[AD];   // kokpay: ajanların uzlaştığı model; kök bilinir (sıklık + kök adediyle sınırlı ezber), çekim ya kendi sıklığıyla ya da kökü biliniyorsa bu payla bilinir
const ayar = JSON.parse(fs.readFileSync("ayarlar.json", "utf8")), sv = ayar.seviyeler, TR_SEYREK = {};
const oluMu = (d, k) => (d.siklik.get(k) || 0) < 0.01;
const seyrekMi = (d, k) => (d.siklik.get(k) || 0) < 1;
function bilgi(d) {   // kelime → [4 olasılık]
  const say = {}; for (const k of d.kelimeler) if (seyrekMi(d, k)) say[k.length] = (say[k.length] || 0) + 1;
  if (d.kod === "tr") Object.assign(TR_SEYREK, say);
  const L = M.liste && fs.existsSync(`/tmp/o/liste-${d.kod}.txt`) ? new Set(fs.readFileSync(`/tmp/o/liste-${d.kod}.txt`, "utf8").split("\n")) : null;
  const sira = {}; if (M.sirali) { const g = {}; for (const k of d.kelimeler) if (seyrekMi(d, k)) (g[k.length] ||= []).push(k);
    for (const l of Object.values(g)) l.sort((a, b) => (d.siklik.get(b) || 0) - (d.siklik.get(a) || 0)).forEach((k, i) => (sira[k] = i)); }
  let KP = null, kokSey = 0;
  if (M.kokpay !== undefined && d.kod !== "tr") { KP = new Map(); for (const s of fs.readFileSync(`/tmp/o/kokpay-${d.kod}.tsv`, "utf8").trim().split("\n")) { const [k, v, t] = s.split("\t"); if (k === "#") kokSey = +v; else KP.set(k, [Math.log10(Math.max(1e-9, +v)), t === "1"]); }
    const trSey = Object.entries(TR_SEYREK).reduce((a, [n, v]) => a + (n > 2 ? v : 0), 0); d.kokOran = Math.min(1, trSey / kokSey); console.error(d.kod, "seyrek kök", kokSey, "Türkçe", trSey); }
  return (k) => { const n = k.length, f = Math.log10(Math.max(1e-9, d.siklik.get(k) || 0)), sey = seyrekMi(d, k);
    return KAY.map((kay, s) => {
      const c = (x) => 1 / (1 + Math.exp(-M.c.egim * (x - Math.log10(M.c.yari) - kay)));
      if (KP && n > 2) { const [fk, temel] = KP.get(k), q = M.pay(n)[s] * (fk < 0 ? d.kokOran : 1), x = c(Math.max(fk, temel ? f : fk)), kok = x + (1 - x) * q; return temel ? kok : Math.max(c(f), M.kokpay * kok); }
      if (M.v2) { const x = c(n === 2 ? f + 2 : f); return 0.1083 + 0.8917 * x; }
      let pay = n === 2 ? M.iki[s] : M.pay(n)[s];
      if (sey && (M.adet || (M.adet2 && n === 2))) { const A = pay * TR_SEYREK[n]; pay = M.sirali ? (sira[k] < 2 * A ? Math.min(1, pay * TR_SEYREK[n] / Math.min(say[n], 2 * A)) : 0) : Math.min(pay, A / say[n]); }
      if (sey && L && n > 2 && !L.has(k)) pay = 0;
      if (M.olu && oluMu(d, k)) return 0;
      const x = c(f); return x + (1 - x) * pay; }); };
}
function tahtaHaz(d, kelimeler, harfler) { d.bil ||= bilgi(d); return hazirla(kelimeler, harfler, d.siklik, ayar).map((w) => ({ ...w, b: d.bil(w.k) })); }
const kos = (w, s, t) => { const r = uretec(t); return oyna(w, ayar, s, () => r() / 4294967296).reduce((a, x) => a + x.puan, 0); };
const ort = (T, s, j) => { let p = 0; T.forEach((w, i) => { for (let q = 0; q < j; q++) p += kos(w, s, ["a", i, q, s].join("|")); }); return p / T.length / j; };
const coz = (f, h, a, u) => { for (let i = 0; i < 11; i++) { const o = Math.sqrt(a * u); f(o) > h ? (a = o) : (u = o); } return Math.sqrt(a * u); };
const tr = dilYukle("tr"); if (M.bicim) tr.siklik = new Map(fs.readFileSync("/tmp/o/bicim-tr.tsv", "utf8").trim().split("\n").map((s) => { const [k, v] = s.split("\t"); return [k, +v]; })); tr.bil = bilgi(tr);
const KT = kayitOku("../testler/ben.txt", 1, 20).map((t) => tahtaHaz(tr, tahtaKelimeleri(tr, t.harfler), t.harfler));
const YT = Array.from({ length: 700 }, (_, i) => { const t = tahtaUret(tr, i, "ayar"); return tahtaHaz(tr, t.kelimeler, t.harfler); });
if (M.kalan) { let a = 0, b = 0; for (const w of KT) { a += w.length; b += w.reduce((p, x) => p + x.b[2] * (x.n === 2 ? ayar.ikili.bulma : 1), 0); } ayar.kalanBilinen = a / b; }
const { enAz, zorluk } = ayar.arama; let hiz;
for (let tur = 0; tur < 2; tur++) {
  hiz = coz((v) => { ayar.arama.enAz = enAz * v; ayar.arama.zorluk = zorluk * v; return ort(KT, 2, 60); }, 812.5, 0.2, 5); ayar.arama.enAz = enAz * hiz; ayar.arama.zorluk = zorluk * hiz;
  const iyi = ort(YT, 2, 1); for (const s of [1, 0, 3]) sv.dusunmeCarpani[s] = coz((v) => { sv.dusunmeCarpani[s] = v; return ort(YT, s, 1); }, iyi * [0.375, 0.675, 1, 1.325][s], 0.1, 15);
}
function cikar(d) {   // liste_ortak.py harf_tablosu ile aynı hesap (binde)
  const k = d.kelimeler.filter((w) => !oluMu(d, w)), say = {}; let top = 0; for (const w of k) for (const h of w) { say[h] = (say[h] || 0) + 1; top++; }
  const harfTablosu = {}; for (const h of Object.keys(d.p.harfTablosu)) harfTablosu[h] = { ...d.p.harfTablosu[h], freq: Math.max(1, Math.round((say[h] || 0) * 1000 / top)) };
  const y = { ...d, kelimeler: k, p: { ...d.p, harfTablosu }, bil: null }; y.maske = Int32Array.from(k, (w) => { let m = 0; for (const c of w) m |= d.bit[c]; return m; }); console.error(d.kod, "kalan sözlük", k.length, "/", d.kelimeler.length); return y; }
const kokle = (d) => { const y = `/tmp/o/kok-${d.kod}.tsv`; if (M.kok && fs.existsSync(y)) { const a = d.siklik; d.siklik = new Map(fs.readFileSync(y, "utf8").trim().split("\n").map((s) => { const [k, v] = s.split("\t"); return [k, M.kok === 0.5 ? Math.sqrt(Math.max(+v, 1e-4) * Math.max(a.get(k) || 0, 1e-4)) : +v]; })); } return d; };
const S = { _: { hiz, carpan: sv.dusunmeCarpani, kalanBilinen: ayar.kalanBilinen } };
for (const kod of (process.argv[6] || Object.keys(O.DILLER).join()).split(",")) { let d = kod === "tr" ? tr : kokle(dilYukle(kod)); if (M.olu === 2) d = cikar(d); const z = { p: [[], [], [], []], bilinen: [0, 0, 0, 0], seyrekPuan: 0, puan: 0 };
  for (let i = 0; i < N; i++) { const t = tahtaUret(d, i, process.argv[7] || "konfeti-1"), w = tahtaHaz(d, t.kelimeler, t.harfler);
    for (let s = 0; s < 4; s++) { const r = uretec(["konfeti-1", "bot", kod, i, s].join("|")), y = oyna(w, ayar, s, () => r() / 4294967296); z.p[s].push(y.reduce((a, x) => a + x.puan, 0));
      z.bilinen[s] += w.reduce((a, x) => a + x.b[s], 0) / N; if (s === 2) for (const x of y) { z.puan += x.puan; if (seyrekMi(d, x.k)) z.seyrekPuan += x.puan; } } }
  z.seyrekPuan /= z.puan; delete z.puan; S[kod] = z; }
fs.writeFileSync(process.argv[5], JSON.stringify(S)); console.error(AD, "bitti", JSON.stringify(S._));
