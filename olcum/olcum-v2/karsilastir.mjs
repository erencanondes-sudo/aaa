/* "İyi" botu kayıttaki tahtalarda oynatıp gerçek sonuçlarla yan yana koyar.
     node karsilastir.mjs <oyun klasörü> <kayıt dosyası> <ayar dosyası> <ilk test> <son test> */
import fs from "node:fs";
import { dilYukle, tahtaKelimeleri, uretec, O } from "./oyun.mjs";
import { kayitOku } from "./kayit.mjs";
import { hazirla, oyna } from "./bot.mjs";

const [, , , kayit, dosya, ilk, son] = process.argv;
const ayar = JSON.parse(fs.readFileSync(dosya, "utf8")), d = dilYukle("tr"), TEKRAR = 2000;
const testler = kayitOku(kayit, Number(ilk), Number(son));
const uzun = [2, 3, 4, 5, 6, 7, 8], dilimler = [0, 1, 2, 3];
const bosluk = () => ({ n: 0, puan: 0, uzun: uzun.map(() => 0), dilimN: [0, 0, 0, 0], dilimP: [0, 0, 0, 0], ikiliT: 0 });
const ekle = (o, k, t, c) => {
  const p = O.kelimePuani(k), q = Math.min(3, Math.floor(t / 30));
  o.n += c; o.puan += p * c; o.uzun[k.length - 2] += c; o.dilimN[q] += c; o.dilimP[q] += p * c; if (k.length === 2) o.ikiliT += t * c;
};
const G = bosluk(), B = bosluk();
let icinde = 0, hata = 0, yan = 0;
console.log("| Test | Olası | Gerçek puan | Bot ortalama | %10–%90 | Gerçek kelime | Bot kelime |\n|---|---|---|---|---|---|---|");
for (const t of testler) {
  const ks = tahtaKelimeleri(d, t.harfler), w = hazirla(ks, t.harfler, d.siklik, ayar), p = [];
  let n = 0;
  for (const x of t.kelimeler) ekle(G, x.k, x.t, 1);
  for (let j = 0; j < TEKRAR; j++) {
    const r = uretec(["karsilastir", t.no, j].join("|")), y = oyna(w, ayar, 2, () => r() / 4294967296);
    p.push(y.reduce((a, x) => a + x.puan, 0)); n += y.length;
    for (const x of y) ekle(B, x.k, x.t, 1 / TEKRAR);
  }
  p.sort((a, b) => a - b);
  const m = p.reduce((a, b) => a + b, 0) / TEKRAR, alt = p[TEKRAR * 0.1], ust = p[TEKRAR * 0.9];
  if (t.puan >= alt && t.puan <= ust) icinde++;
  hata += Math.abs(t.puan - m); yan += t.puan - m;
  console.log(`| ${t.no} | ${ks.length} | ${t.puan} | ${m.toFixed(0)} | ${alt}–${ust} | ${t.kelimeler.length} | ${(n / TEKRAR).toFixed(0)} |`);
}
const N = testler.length, o = (x) => (x / N).toFixed(1);
console.log(`\n%10–%90 aralığında: ${icinde} / ${N}; ortalama mutlak hata ${(hata / N).toFixed(0)}; gerçek − bot ${(yan / N).toFixed(0)}`);
const sat = (ad, x) => `| ${ad} | ${o(x.puan)} | ${o(x.n)} | ${x.uzun.map(o).join(" | ")} | ${x.dilimN.map(o).join(" / ")} | ${x.dilimP.map(o).join(" / ")} | ${(x.ikiliT / x.uzun[0]).toFixed(0)} |`;
console.log(`\n| Oyun başına | Puan | Kelime | ${uzun.map((u) => u + " harfli").join(" | ")} | Kelime: her 30 sn | Puan: her 30 sn | 2 harflilerin ortalama anı |\n|${"---|".repeat(uzun.length + 6)}`);
console.log(sat("Gerçek", G) + "\n" + sat("Bot", B));
