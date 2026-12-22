/* 1) 7 Çetrefilli kaydı oyunun koduyla yeniden oynatır (tahta ve "olası" sayıları tutuyor mu)
   2) deneme botunu aynı 7 tohumda oynatır, hız çarpanını ve 2 harfli kolaylığını kayda ayarlar. */
import fs from "node:fs";
import { dilYukle } from "../../olcum-v2/oyun.mjs";
import { olasi, kur, oynaCet, uretec, O } from "./cet-bot.mjs";
const d = dilYukle("tr"), ayar = JSON.parse(fs.readFileSync("ayarlar.json", "utf8"));
const B = fs.readFileSync("../testler/ben-test2.txt", "utf8").trim().split(/\n\s*\n/), sozluk = new Set(d.kelimeler), K = [];
let ok = 0, top = 0, olOk = 0, olTop = 0; const acOl = [];
for (const b of B) {
  const tohum = b.match(/Tohum: (\w+)/)[1], z = +b.match(/Zorluk: (\d+)/)[1], puan = +b.match(/puan (\d+)/)[1], t = await kur("tr", tohum, z);
  const yaz = () => t.taslar.map((x) => x.harf + x.can).join(" ");
  if (yaz() !== b.match(/Açılış: (.*?) \|/)[1]) console.log("açılış farklı", tohum);
  acOl.push([olasi(d, t.taslar).size, +b.match(/Açılış: .*olası (\d+)/)[1]]);
  for (const m of b.matchAll(/^(\S+) [\d.]+-[\d.]+ \| yerler ([\d ]+) → .*tahta: (.*?) \| olası (\d+)/gm)) {
    const yer = m[2].trim().split(" ").map(Number); let jh = null; yer.forEach((y, i) => { if (t.taslar[y].harf === O.JOKER) jh = [...m[1]][i]; });
    const c = t.kelimeYaz(yer, jh, sozluk); top++; if (c.tamam && yaz() === m[3]) ok++; else console.log("fark", m[1], c.sebep, yaz(), "|", m[3]);
    olTop++; if (olasi(d, t.taslar).size === +m[4]) olOk++;
  }
  if (t.puan !== puan) console.log("puan farklı", t.puan, puan);
  K.push({ tohum, z, puan });
}
console.log("tahta tuttu", ok, "/", top, "olası tuttu", olOk, "/", olTop, "açılış olası (hesap, kayıt)", JSON.stringify(acOl));
const TEK = 100;
async function dene(ek, seviye = 2) {
  const oz = { puan: [], n: 0, u: Array(9).fill(0), jok: 0, dil: [0, 0, 0, 0], oyun: [], takil: 0 };
  for (const g of K) { const p = []; const t0 = await kur("tr", g.tohum, g.z), a0 = JSON.stringify(t0.taslar);
    for (let j = 0; j < TEK; j++) { const x = uretec(["cet", g.tohum, j].join("|")), r = () => x() / 4294967296;
      t0.sira.konum = { serbest: 0, sesli: 0, sessiz: 0 }; const t = new O.Tahta(JSON.parse(a0), t0.sira, "tr"), y = oynaCet(d, t, ayar, seviye, r, ek);
      p.push(y.puan); oz.n += y.yazilan.length; if (y.takildi > 5) oz.takil++; for (const w of y.yazilan) { oz.u[w.k.length]++; oz.jok += w.j; oz.dil[Math.min(3, Math.floor(w.t / 30))] += O.kelimePuani(w.k); } }
    p.sort((a, b) => a - b); oz.oyun.push({ z: g.z, gercek: g.puan, bot: Math.round(p.reduce((a, b) => a + b) / TEK), "10-90": [p[TEK / 10], p[TEK * 0.9]] }); oz.puan.push(p.reduce((a, b) => a + b) / TEK); }
  const N = TEK * K.length; return { puan: Math.round(oz.puan.reduce((a, b) => a + b) / K.length), kelime: (oz.n / N).toFixed(1), uzun: oz.u.slice(2).map((x) => (x / N).toFixed(1)).join("/"), jokerli: (oz.jok / N).toFixed(1), dilim: oz.dil.map((x) => Math.round(x / N)).join("/"), takilan: oz.takil / N, oyun: oz.oyun };
}
console.log("Klasik ayarıyla, hiç dokunmadan:", JSON.stringify(await dene({ hiz: 1, harf2: 0.3 })));
let e = { hiz: 0.65, harf2: 0.17, kisa: 0.6, yavas: 0 };
for (let tur = 0; tur < 6; tur++) {   // hız → 950 puan; harf2 → 3,1 iki harfli; kisa → 10,7 üç-dört harfli (kayıt ortalamaları)
  let a = 0.15, u = 2; for (let i = 0; i < 8; i++) { e.hiz = Math.sqrt(a * u); (await dene(e)).puan > 950 ? (a = e.hiz) : (u = e.hiz); }
  const s = (await dene(e)).uzun.split("/").map(Number); if (tur < 5) { e.harf2 *= 3.1 / s[0]; e.kisa *= 10.7 / (s[1] + s[2]); }
}
const s = await dene(e);
console.log("ayarlı", JSON.stringify(e)); for (const [k, v] of Object.entries(s)) if (k !== "oyun") console.log("  ", k, v);
for (const o of s.oyun) console.log("  ", JSON.stringify(o));
fs.writeFileSync("../ajanlar/denemeler/cet-ayar.json", JSON.stringify(e));
