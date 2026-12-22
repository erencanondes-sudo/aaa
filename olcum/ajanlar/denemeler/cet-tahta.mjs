/* Düello açılış tahtaları: zorluk gerçek dağılımla çekilir (sunucudaki zorlukCek: %80 0–60, %20 60–100). Bot yok, yalnız sayım.
   node cet-tahta.mjs ../.. <tahta sayısı> */
import { dilYukle } from "../../olcum-v2/oyun.mjs";
import { olasi, uretec, hizliOzet, O } from "./cet-bot.mjs";
hizliOzet(true); const N = +process.argv[3];
console.log("| Dil | ortanca olası | 60'tan az % | 30'dan az % | 5+ harfli 20'den az % | zorluk 0 ortanca | zorluk 100 ortanca | kayıp % |\n|---|---|---|---|---|---|---|---|");
const H = {};
for (const kod of Object.keys(O.DILLER)) {
  const d = dilYukle(kod), r0 = uretec("zorluk"), r = () => r0() / 4294967296, a = [], z0 = [], z1 = []; let u = 0;
  for (let i = 0; i < N; i++) { const z = r() < 0.8 ? Math.floor(r() * 61) : 60 + Math.floor(r() * 41);
    const say = async (z) => { const m = olasi(d, await O.acilisTahtasi("t" + i, z, false, kod)); return m; };
    const m = await say(z); a.push(m.size); if ([...m.keys()].filter((k) => k.length >= 5).length < 20) u++; z0.push((await say(0)).size); z1.push((await say(100)).size); }
  H[kod] = a.slice(); const o = (x) => x.slice().sort((p, q) => p - q)[N >> 1];
  console.log(`| ${kod} | ${o(a)} | ${(100 * a.filter((x) => x < 60).length / N).toFixed(1)} | ${(100 * a.filter((x) => x < 30).length / N).toFixed(1)} | ${(100 * u / N).toFixed(1)} | ${o(z0)} | ${o(z1)} | ${(100 - 100 * o(z1) / o(z0)).toFixed(0)} |`);
}
/* Aynı tohum iki dilde benzer zenginlik veriyor mu (sıra ilişkisi) */
const sira = (x) => { const s = x.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]), o = []; s.forEach(([, i], j) => (o[i] = j)); return o; };
const kor = (a, b) => { const x = sira(a), y = sira(b), m = (N - 1) / 2; let s = 0, t = 0; for (let i = 0; i < N; i++) { s += (x[i] - m) * (y[i] - m); t += (x[i] - m) ** 2; } return (s / t).toFixed(2); };
console.log("\nAynı tohumun Türkçe ve öteki dildeki zenginliğinin ilişkisi (0 = ilgisiz, 1 = aynı): " + Object.keys(H).slice(1).map((k) => k + " " + kor(H.tr, H[k])).join(", "));
