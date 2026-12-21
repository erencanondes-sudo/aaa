/* Konfeti dil dengesi ölçümü (Klasik), sürüm 2. Node 22 ya da üstü; ek paket gerekmez. Önce siklik.py bir kez çalışmalı.

     node olc.mjs <oyun klasörü> [tahta sayısı=10000] [tohum=konfeti-1]

   Tahtalar sürüm 1 ile aynıdır (aynı tohum). Bot ayarları ayarlar.json'da. */
import fs from "node:fs";
import { O, EN_AZ, dilYukle, tahtaUret, uretec } from "./oyun.mjs";
import { hazirla, oyna } from "./bot.mjs";

const ADET = Number(process.argv[3] || 10000), TOHUM = process.argv[4] || "konfeti-1";
const AYAR = JSON.parse(fs.readFileSync("ayarlar.json", "utf8")), SEVIYELER = AYAR.seviyeler.adlar;

const ort = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function dilOlc(kod) {
  const d = dilYukle(kod), gecerli = [], tur = [], ozet = {};
  let az = 0;
  for (const s of SEVIYELER) ozet[s] = { puan: [], n: [], kapali: [] };
  for (let i = 0; i < ADET; i++) {
    const t = tahtaUret(d, i, TOHUM), w = hazirla(t.kelimeler, t.harfler, d.siklik, AYAR);
    gecerli.push(t.kelimeler.length); tur.push(t.tur);
    if (t.kelimeler.length < EN_AZ) az++;
    SEVIYELER.forEach((s, no) => {
      for (const zincir of [true, false]) {
        const r = uretec([TOHUM, "bot", kod, i, s].join("|")), y = oyna(w, AYAR, no, () => r() / 4294967296, zincir);
        const puan = y.reduce((a, x) => a + x.puan, 0);
        if (zincir) { ozet[s].puan.push(puan); ozet[s].n.push(y.length); } else ozet[s].kapali.push(puan);
      }
    });
  }
  return { sozluk: d.kelimeler.length, gecerli, tur: ort(tur), az, ozet };
}

/* A'nın B'yi yenme olasılığı: A'nın bütün tahtaları B'nin bütün tahtalarıyla karşılaştırılır; eşitlik yarım sayılır */
function kazanma(a, b) {
  a = Float64Array.from(a).sort(); b = Float64Array.from(b).sort();
  let k = 0, i = 0, j = 0;
  for (const x of a) { while (i < b.length && b[i] < x) i++; if (j < i) j = i; while (j < b.length && b[j] <= x) j++; k += (i + j) / 2; }
  return k / a.length / b.length;
}

/* ---------- Çalıştır ve yaz ---------- */
const DILLER = Object.keys(O.DILLER), HEPSI = [...DILLER, "en60", "en70"];
const S = {}, sat = [];
const yaz = (x = "") => sat.push(x);
for (const kod of HEPSI) { const t = Date.now(); S[kod] = dilOlc(kod); console.error(kod, ((Date.now() - t) / 1000).toFixed(1) + " sn"); }

const yuzde = (x) => (100 * x).toFixed(1);
const dilim = (s, q) => s[Math.floor(q * (s.length - 1))];
yaz(`Tahta: dil başına ${ADET}, tohum "${TOHUM}", Klasik (Serüven) tahtası, süre ${O.TUR_SURESI} sn\n`);
yaz("| Dil | Sözlük | Tahtadaki geçerli kelime: ortalama | ortanca | %10–%90 | Tahta başına deneme | 60'ın altında kalan |\n|---|---|---|---|---|---|---|");
for (const k of HEPSI) {
  const g = Int32Array.from(S[k].gecerli).sort();
  yaz(`| ${k} | ${S[k].sozluk} | ${ort(S[k].gecerli).toFixed(0)} | ${dilim(g, 0.5)} | ${dilim(g, 0.1)}–${dilim(g, 0.9)} | ${S[k].tur.toFixed(2)} | ${S[k].az} |`);
}
yaz();
for (const s of SEVIYELER) {
  yaz(`**${s}**\n\n| Dil | Bulduğu | Ortalama puan | Std. sapma | %10 | %25 | %50 | %75 | %90 |\n|---|---|---|---|---|---|---|---|---|`);
  for (const k of HEPSI) {
    const z = S[k].ozet[s], p = Int32Array.from(z.puan).sort(), m = ort(z.puan);
    const sd = Math.sqrt(ort(z.puan.map((x) => (x - m) ** 2)));
    yaz(`| ${k} | ${ort(z.n).toFixed(1)} | ${m.toFixed(0)} | ${sd.toFixed(0)} | ${[0.1, 0.25, 0.5, 0.75, 0.9].map((q) => dilim(p, q)).join(" | ")} |`);
  }
  yaz();
}
const K = Object.fromEntries(HEPSI.map((k) => [k, ort(S.tr.ozet.orta.puan) / ort(S[k].ozet.orta.puan)]));
yaz("| Dil | " + HEPSI.join(" | ") + " |\n|---|" + HEPSI.map(() => "---|").join(""));
yaz("| Katsayı (orta) | " + HEPSI.map((k) => K[k].toFixed(3)).join(" | ") + " |");
for (const s of SEVIYELER) if (s !== "orta") yaz(`| ${s} seviyenin kendi katsayısı | ` + HEPSI.map((k) => (ort(S.tr.ozet[s].puan) / ort(S[k].ozet[s].puan)).toFixed(3)).join(" | ") + " |");
yaz();
const ESKI = JSON.parse(fs.readFileSync("eski-katsayilar.json", "utf8"));
yaz("Eski (sürüm 1) → yeni katsayı\n\n| Seviye | " + HEPSI.join(" | ") + " |\n|---|" + HEPSI.map(() => "---|").join(""));
for (const s of SEVIYELER) yaz(`| ${s} | ` + HEPSI.map((k) => `${ESKI[s][k].toFixed(3)} → ${(ort(S.tr.ozet[s].puan) / ort(S[k].ozet[s].puan)).toFixed(3)}`).join(" | ") + " |");
yaz();
yaz("Zincirin kattığı: zincir kapalı → açık ortalama puan (artış)\n\n| Seviye | " + HEPSI.join(" | ") + " |\n|---|" + HEPSI.map(() => "---|").join(""));
for (const s of SEVIYELER) yaz(`| ${s} | ` + HEPSI.map((k) => {
  const z = S[k].ozet[s], a = ort(z.kapali), b = ort(z.puan);
  return `${a.toFixed(0)} → ${b.toFixed(0)} (%${(100 * (b / a - 1)).toFixed(1)})`;
}).join(" | ") + " |");
yaz("| Orta katsayısı, zincir kapalıyken | " + HEPSI.map((k) => (ort(S.tr.ozet.orta.kapali) / ort(S[k].ozet.orta.kapali)).toFixed(3)).join(" | ") + " |\n");
const oran = (s, a, b, kat) => kazanma(S[a].ozet[s].puan.map((x) => x * (kat ? K[a] : 1)), S[b].ozet[s].puan.map((x) => x * (kat ? K[b] : 1)));
const disi = [];
for (const s of SEVIYELER) for (const kat of [false, true]) {
  yaz(`**${s}, ${kat ? "katsayılı" : "ham"}** (satırdaki dilin kazanma yüzdesi)\n\n| | ${DILLER.join(" | ")} |\n|---|${DILLER.map(() => "---|").join("")}`);
  for (const a of DILLER) yaz(`| **${a}** | ` + DILLER.map((b) => (a === b ? "–" : yuzde(oran(s, a, b, kat)))).join(" | ") + " |");
  yaz();
  const pay = s === "orta" ? 0.03 : 0.05;
  let n = 0, enk = 0.5;
  for (let i = 0; i < DILLER.length; i++) for (let j = i + 1; j < DILLER.length; j++) {
    const o = oran(s, DILLER[i], DILLER[j], kat);
    if (Math.abs(o - 0.5) > Math.abs(enk - 0.5)) enk = o;
    if (Math.abs(o - 0.5) > pay) { n++; if (kat) disi.push(`${s}: ${DILLER[i]}–${DILLER[j]} %${yuzde(o)}`); }
  }
  yaz(`Hedef dışı çift: ${n} / 36; en uç oran %${yuzde(enk)}\n`);
}
yaz("Katsayılıyken hedef dışında kalanlar: " + (disi.join("; ") || "yok") + "\n");
yaz("| İngilizce boyutu | Katsayı | " + DILLER.filter((x) => x !== "en").map((x) => "ham, " + x + " karşısında").join(" | ") + " |\n|---|---|" + DILLER.slice(1).map(() => "---|").join(""));
for (const e of ["en60", "en70", "en"]) yaz(`| ${e === "en" ? "95 (oyundaki)" : e.slice(2)} | ${K[e].toFixed(3)} | ` + DILLER.filter((x) => x !== "en").map((x) => yuzde(oran("orta", e, x, false))).join(" | ") + " |");
fs.mkdirSync("sonuc", { recursive: true });
const ad = `sonuc/klasik-${ADET}`;
fs.writeFileSync(ad + ".md", sat.join("\n") + "\n");
fs.writeFileSync(ad + "-puanlar.json", JSON.stringify(Object.fromEntries(HEPSI.map((k) => [k, Object.fromEntries(SEVIYELER.map((s) => [s, S[k].ozet[s].puan]))]))));
console.log("Yazıldı: " + ad + ".md");
