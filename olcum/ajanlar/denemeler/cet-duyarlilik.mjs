/* Taslak Çetrefilli sonucunun bot ayarına duyarlılığı ve bir oyuncu taktiği. Zorluk 30, "iyi". node cet-duyarlilik.mjs ../.. <diller> <oyun> [yalnız adında bu geçen] [seviye 1 orta, 2 iyi] */
import fs from "node:fs";
import { dilYukle } from "../../olcum-v2/oyun.mjs";
import { kur, oynaCet, uretec, hizliOzet } from "./cet-bot.mjs";
hizliOzet(true); const N = +process.argv[4], A0 = fs.readFileSync("ayarlar.json", "utf8"), e = JSON.parse(fs.readFileSync("../ajanlar/denemeler/cet-ayar.json", "utf8"));
const V = { "taslak ayar": [e], "Klasik ayarı aynen": [{ hiz: 1, harf2: 0.3 }], "taslak, zincir kapalı": [{ ...e, zincir: 0 }],
  "taslak, joker 2 kat kolay": [e, (a) => (a.arama.joker *= 2)], "taslak, joker 2 kat zor": [e, (a) => (a.arama.joker /= 2)],
  "taslak, listede olmayan kelime bilgisi 0,20": [e, (a) => (a.bilgi.enAz = 0.2)], "taslak, listede olmayan 0,05": [e, (a) => (a.bilgi.enAz = 0.05)],
  "taslak, arama kelime sayısına yarı bağlı": [e, (a) => { a.arama.enAz += a.arama.zorluk / 2 / 6; a.arama.zorluk /= 2; }],
  "taslak, arama kelime sayısına hiç bağlı değil": [e, (a) => { a.arama.enAz += a.arama.zorluk / 6; a.arama.zorluk = 0; }],
  "TAKTİK: yalnız 5+ harfli": [{ ...e, secim: (k) => (k.length >= 5 ? 1 : 0.02) }] };
for (const kod of process.argv[3].split(",")) { const d = dilYukle(kod);
  for (const [ad, [ek, f]] of Object.entries(V)) { if (process.argv[5] && !ad.includes(process.argv[5])) continue; const SV = +(process.argv[6] ?? 2); const a = JSON.parse(A0); f?.(a); let p = 0;
    for (let i = 0; i < N; i++) { const x = uretec(["duy", kod, i].join("|")); p += oynaCet(d, await kur(kod, "t" + i, 30), a, SV, () => x() / 4294967296, ek).puan / N; }
    console.log(kod + "|" + ad + "|" + p.toFixed(0)); } }
