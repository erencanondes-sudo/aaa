/* Çetrefilli taslak ölçümü: diller × zorluk × seviye. node cet-olc.mjs ../.. <diller> <oyun sayısı> <çıktı> */
import fs from "node:fs";
import { dilYukle } from "../../olcum-v2/oyun.mjs";
import { olasi, kur, oynaCet, uretec, hizliOzet, O } from "./cet-bot.mjs";
hizliOzet(true);
const N = +process.argv[4], ayar = JSON.parse(fs.readFileSync("ayarlar.json", "utf8")), ek = JSON.parse(fs.readFileSync("../ajanlar/denemeler/cet-ayar.json", "utf8")), S = {};
for (const kod of process.argv[3].split(",")) {
  const d = dilYukle(kod); S[kod] = {};
  for (const z of [0, 30, 60, 100]) { const g = S[kod][z] = { orta: [], iyi: [], cokiyi: [], acilis: [], ort: [], joker: 0, takil: 0, yeni: 0, u: Array(9).fill(0) };
    for (let i = 0; i < N; i++) for (const [sv, ad] of [[1, "orta"], [2, "iyi"], [3, "cokiyi"]]) {
      const x = uretec(["cetolc", kod, i, sv].join("|")), t = await kur(kod, "t" + i, z);   // zorluk değişse de tohum aynı
      const y = oynaCet(d, t, ayar, sv, () => x() / 4294967296, ek); g[ad].push(y.puan);
      if (sv === 2) { g.acilis.push(y.olas[0]); g.ort.push(y.olas.reduce((a, b) => a + b, 0) / y.olas.length); g.joker += y.yazilan.filter((w) => w.j).length / N; g.takil += (y.takildi > 5) / N; for (const w of y.yazilan) g.u[w.k.length] += 1 / N; }
    } }
  delete d.sakla; console.error(kod);
}
fs.writeFileSync(process.argv[5], JSON.stringify(S));
