/* 20 Klasik kayıtta ve v2 botunda: tahtanın zenginliğine göre kelime başına süre, harf, saniyede puan (3+ harfliler ve ilk 60 sn ayrı).
   node klasik-davranis.mjs ../..   (olcum-v2 klasöründen) */
import fs from "node:fs";
import { dilYukle, tahtaKelimeleri, uretec, O } from "../../olcum-v2/oyun.mjs";
import { kayitOku } from "../../olcum-v2/kayit.mjs";
import { hazirla, oyna } from "../../olcum-v2/bot.mjs";
const d = dilYukle("tr"), A0 = fs.readFileSync("ayarlar.json", "utf8"), K = kayitOku("../testler/ben.txt", 1, 20).map((t) => ({ ...t, ks: tahtaKelimeleri(d, t.harfler) }));
const ek = (L, ks, y) => { let son = 0; for (const w of y) { if (w.t <= 60 && w.k.length > 2) L.push({ o: ks.length, s: w.t - son, n: w.k.length }); son = w.t; } };
const yaz = (ad, L) => { for (const [a, u] of [[0, 100], [101, 240], [241, 999]]) { const x = L.filter((q) => q.o >= a && q.o <= u), T = x.reduce((p, q) => p + q.s, 0);
  console.log(`| ${ad} | ${a}–${u} | ${x.length} | ${(T / x.length).toFixed(1)} | ${(x.reduce((p, q) => p + q.n, 0) / x.length).toFixed(1)} | ${(x.reduce((p, q) => p + O.kelimePuani("x".repeat(q.n)), 0) / T).toFixed(1)} |`); } };
console.log("oyun sayısı", [100, 240, 999].map((u, i) => K.filter((t) => t.ks.length <= u && t.ks.length > [0, 100, 240][i]).length).join("/"));
const G = []; for (const t of K) ek(G, t.ks, t.kelimeler); yaz("gerçek", G);
for (const [ad, z, h] of [["v2 botu (bağlı)", 1, 1], ["yarı bağlı", 0.5, 1], ["hiç bağlı değil", 0, 1]]) {
  const a = JSON.parse(A0); const Z = a.arama.zorluk; a.arama.zorluk = Z * z; const e0 = a.arama.enAz; let alt = 0.3, ust = 12, L, P;   // enAz: ortalama puan kayda (812) eşit olana kadar
  for (let i = 0; i < 12; i++) { if (z < 1) a.arama.enAz = Math.sqrt(alt * ust); L = []; P = 0;
    for (const t of K) { const w = hazirla(t.ks, t.harfler, d.siklik, a); for (let j = 0; j < 150; j++) { const r = uretec(["kd", t.no, j].join("|")), y = oyna(w, a, 2, () => r() / 4294967296); P += y.reduce((p, q) => p + q.puan, 0) / 3000; ek(L, t.ks, y); } }
    if (z === 1) break; P > 812 ? (alt = a.arama.enAz) : (ust = a.arama.enAz); }
  yaz(ad + " (" + P.toFixed(0) + ")", L); console.log("   enAz", a.arama.enAz.toFixed(2), "zorluk", a.arama.zorluk.toFixed(1));
}
