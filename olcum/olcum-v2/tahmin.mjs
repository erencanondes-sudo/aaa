/* "İyi" botun bir tahtada beklenen puanı. Oyundan önce çalıştırılır.
     node tahmin.mjs <oyun klasörü> "A Ç S R Y E H"        (7 harf; joker yazılmaz, kendiliğinden eklenir) */
import fs from "node:fs";
import { dilYukle, tahtaKelimeleri, uretec } from "./oyun.mjs";
import { hazirla, oyna } from "./bot.mjs";

const d = dilYukle("tr"), ayar = JSON.parse(fs.readFileSync("ayarlar.json", "utf8")), TEKRAR = 5000;
const harfler = (process.argv[3] || "").toLocaleUpperCase("tr").replace(/[^A-ZÇĞİÖŞÜ]/g, "").split("");
if (harfler.length !== 7 || harfler.some((h) => !(h in d.bit))) { console.error('7 Türkçe harf yaz, örnek: "A Ç S R Y E H"'); process.exit(1); }

const kelimeler = tahtaKelimeleri(d, harfler), w = hazirla(kelimeler, harfler, d.siklik, ayar), puan = [], sayi = [];
for (let j = 0; j < TEKRAR; j++) {
  const r = uretec(["tahmin", harfler.join(""), j].join("|")), y = oyna(w, ayar, 2, () => r() / 4294967296);
  puan.push(y.reduce((a, x) => a + x.puan, 0)); sayi.push(y.length);
}
const ozet = (a) => { a.sort((x, y) => x - y); return [a.reduce((x, y) => x + y, 0) / TEKRAR, a[TEKRAR * 0.1], a[TEKRAR * 0.9]]; };
const [p, pa, pu] = ozet(puan), [n, na, nu] = ozet(sayi);
console.log(`Harfler: ${harfler.join(" ")} + joker | tahtadaki geçerli kelime: ${kelimeler.length}`);
console.log(`Beklenen puan: ${p.toFixed(0)} (%10–%90: ${pa}–${pu})`);
console.log(`Beklenen kelime: ${n.toFixed(0)} (%10–%90: ${na}–${nu})`);
