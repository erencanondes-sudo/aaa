/* v2 botuyla Klasik tahtalarda puanları ve tahta bilgisini kaydeder. olcum-v2 klasöründen çalıştırılır:
     node ../ajanlar/denemeler/klasik-ham.mjs ../.. <diller virgülle> <tahta sayısı> <çıktı.json> [ayar değişikliği json]
   Her tahtada her seviye 2 kez oynar (p1, p2: iki ayrı oyuncu, aynı tahta). */
import fs from "node:fs";
import { O, dilYukle, tahtaUret, uretec } from "../../olcum-v2/oyun.mjs";
import { hazirla, oyna } from "../../olcum-v2/bot.mjs";
const diller = process.argv[3].split(","), ADET = Number(process.argv[4]), cikti = process.argv[5];
const AYAR = JSON.parse(fs.readFileSync("ayarlar.json", "utf8"));
for (const [b, o] of Object.entries(JSON.parse(process.argv[6] || "{}"))) Object.assign(AYAR[b], o);
const S = {};
for (const kod of diller) {
  const d = dilYukle(kod), z = { kelime: [], uzun: [], par: [], p1: [[], [], [], []], p2: [[], [], [], []] };
  for (let i = 0; i < ADET; i++) {
    const t = tahtaUret(d, i, "konfeti-1"), w = hazirla(t.kelimeler, t.harfler, d.siklik, AYAR);
    z.kelime.push(w.length); z.uzun.push(w.filter((x) => x.n >= 5).length);
    const kos = (s, ek) => { const r = uretec(["konfeti-1", "bot", kod, i, AYAR.seviyeler.adlar[s]].join("|") + ek); return oyna(w, AYAR, s, () => r() / 4294967296).reduce((a, x) => a + x.puan, 0); };
    for (let s = 0; s < 4; s++) { z.p1[s].push(kos(s, "")); z.p2[s].push(kos(s, "|2")); }
    let p = 0; for (let j = 0; j < (process.argv[7] ? 0 : 20); j++) p += kos(1, "|par" + j); z.par.push(p / 20);   // tahtanın "orta" bot ortalaması
  }
  S[kod] = z; console.error(kod);
}
fs.writeFileSync(cikti, JSON.stringify(S));
