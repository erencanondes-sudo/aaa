/* Tahtadaki olası kelime çoğaldıkça insan (7 kayıt) ve bot ne yapıyor: arama süresi, kelime boyu, saniyede puan.
   node cet-davranis.mjs ../..   (olcum-v2 klasöründen) */
import fs from "node:fs";
import { dilYukle } from "../../olcum-v2/oyun.mjs";
import { kur, oynaCet, uretec, O } from "./cet-bot.mjs";
const d = dilYukle("tr"), A0 = fs.readFileSync("ayarlar.json", "utf8"), e = JSON.parse(fs.readFileSync("../ajanlar/denemeler/cet-ayar.json", "utf8"));
const H = [], T = [];
for (const b of fs.readFileSync("../testler/ben-test2.txt", "utf8").trim().split(/\n\s*\n/)) {
  T.push([b.match(/Tohum: (\w+)/)[1], +b.match(/Zorluk: (\d+)/)[1]]);
  let o = +b.match(/Açılış: .*olası (\d+)/)[1], son = 0;
  for (const m of b.matchAll(/^(\S+) ([\d.]+)-([\d.]+) \| yerler .*olası (\d+)/gm)) { H.push({ o, d: +m[2] - son, n: m[1].length, s: +m[3] - son }); son = +m[3]; o = +m[4]; }
}
const ORT = (a) => a.reduce((x, y) => x + y, 0) / a.length, med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
const yaz = (ad, L) => { for (const [a, u] of [[0, 68], [69, 160], [161, 9999]]) { const x = L.filter((q) => q.o >= a && q.o <= u);
  console.log(`| ${ad} | ${a}–${u === 9999 ? "" : u} | ${x.length} | ${med(x.map((q) => q.d)).toFixed(1)} | ${ORT(x.map((q) => q.d)).toFixed(1)} | ${ORT(x.map((q) => q.n)).toFixed(1)} | ${(x.reduce((p, q) => p + O.kelimePuani("x".repeat(q.n)), 0) / x.reduce((p, q) => p + q.s, 0)).toFixed(1)} |`); } };
console.log("| | olası | kelime | arama ortanca | arama ortalama | harf | saniyede puan |\n|---|---|---|---|---|---|---|"); yaz("gerçek", H);
for (const [ad, f] of [["taslak bot", () => {}], ["arama yarı bağlı", (a) => { a.arama.enAz += a.arama.zorluk / 12; a.arama.zorluk /= 2; }], ["arama hiç bağlı değil", (a) => { a.arama.enAz += a.arama.zorluk / 6; a.arama.zorluk = 0; }]]) {
  const a = JSON.parse(A0); f(a); const L = []; let P = 0;
  for (const [t, z] of T) for (let j = 0; j < 60; j++) { const x = uretec(["dav", t, j].join("|")), y = oynaCet(d, await kur("tr", t, z), a, 2, () => x() / 4294967296, e); let son = 0; P += y.puan / 420;
    for (const w of y.yazilan) { L.push({ o: w.olasi, d: w.dusunme, n: w.k.length, s: w.t - son }); son = w.t; } }
  yaz(ad + " (" + P.toFixed(0) + " puan)", L);
}
