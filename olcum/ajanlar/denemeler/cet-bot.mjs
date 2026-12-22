/* Çetrefilli deneme botu (TASLAK). v2 botunun bilgi, arama, zincir ve yazma ayarlarını kullanır; tahta oyunun kendi Tahta/HarfSirasi
   koduyla değişir. Farklar: 2 harfliler ayrı aşama değil, aramanın parçası (harf2 kolaylığı); hız çarpanı 7 Çetrefilli kayda ayarlanır. */
import { O, uretec } from "../../olcum-v2/oyun.mjs";
const J = O.JOKER, HEP = { has: () => true };
const gercek = crypto.subtle.digest.bind(crypto.subtle);
/* Toplu ölçümde SHA-256 yerine hızlı bir karıştırıcı (yalnız rastgele sayı kaynağı değişir) */
export function hizliOzet(ac) {
  crypto.subtle.digest = ac ? async (_, b) => { let h = 2166136261; for (const x of b) h = Math.imul(h ^ x, 16777619);
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    const o = new ArrayBuffer(4); new DataView(o).setUint32(0, h >>> 0); return o; } : gercek;
}
export function dizin(d) {   // harf kümesi → kelimeler
  if (d.dizin) return d.dizin;
  const m = new Map();
  for (const k of d.kelimeler) { const a = [...k].sort().join(""); const l = m.get(a); if (l) l.push(k); else m.set(a, [k]); }
  return (d.dizin = m);
}
/* tahtadaki bütün kelimeler: Map kelime → {k, joker} */
export function olasi(d, taslar) {   // aynı harfler gelirse saklanan sonuç kullanılır
  const a = taslar.map((t) => t.harf).sort().join(""); d.sakla ??= new Map();
  let s = d.sakla.get(a);
  if (!s) { if (d.sakla.size > 3000) d.sakla.clear(); d.sakla.set(a, (s = olasiHesapla(d, taslar))); }
  return s;
}
function olasiHesapla(d, taslar) {
  const m = dizin(d), h = taslar.map((t) => t.harf).filter((x) => x !== J).sort(), jok = taslar.some((t) => t.harf === J), son = new Map(), gor = new Set();
  const alf = Object.keys(d.p.harfTablosu);
  for (let b = 1; b < 1 << h.length; b++) {
    const s = []; for (let i = 0; i < h.length; i++) if (b >> i & 1) s.push(h[i]);
    const a = s.join(""); if (gor.has(a)) continue; gor.add(a);
    if (s.length > 1) for (const k of m.get(a) || []) son.set(k, 0);
  }
  if (jok) for (const a of gor) if (a.length >= 4) for (const x of alf) {
    let i = 0; while (i < a.length && a[i] < x) i++;
    for (const k of m.get(a.slice(0, i) + x + a.slice(i)) || []) if (!son.has(k)) son.set(k, 1);
  }
  return son;
}
export function yerBul(taslar, k, r) {
  const bos = taslar.map((_, i) => i), yer = []; let jh = null;
  for (const c of k) {
    const u = bos.filter((i) => taslar[i].harf === c);
    let i = u.length ? u[Math.floor(r() * u.length)] : undefined;
    if (i === undefined) { i = bos.find((q) => taslar[q].harf === J); jh = c; }
    bos.splice(bos.indexOf(i), 1); yer.push(i);
  }
  return [yer, jh];
}
function adim(a, b) {
  const f = b.length - a.length; if (f > 1 || f < -1) return null;
  if (f === 0) { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && ++n > 1) return null; return "degistir"; }
  const u = f > 0 ? b : a, k = f > 0 ? a : b; let i = 0; while (i < k.length && u[i] === k[i]) i++;
  if (i === k.length) return f > 0 ? "sonaEkle" : "cikar";
  return u.slice(i + 1) === k.slice(i) ? (f > 0 ? "ekle" : "cikar") : null;
}
const ara = (z, s) => { const i = Math.max(0, Math.min(z.length - 2, Math.floor(s))); return z[i] + (z[i + 1] - z[i]) * (s - i); };
export async function kur(kod, tohum, zorluk) {
  const sira = new O.HarfSirasi(tohum, zorluk, kod); await sira.hazirla(200);
  return new O.Tahta(await O.acilisTahtasi(tohum, zorluk, false, kod), sira, kod);
}
/* secim: null ya da (w) => çarpan (oyuncu taktiği denemesi) */
export function oynaCet(d, tahta, ayar, seviye, r, ek) {
  const ustel = () => -Math.log(1 - r()), normal = () => Math.sqrt(2 * ustel()) * Math.cos(2 * Math.PI * r());
  const { bilgi, arama: A, ikili, yazma: Y, zincir: Z } = ayar;
  const pay = r(), kendi = ayar.seviyeler.kendiSeviyesi[seviye], s = pay < kendi ? seviye : seviye + (pay < (1 + kendi) / 2 ? -0.5 : 0.5);
  const yavaslik = Math.exp(ara(ayar.seviyeler.dusunmeCarpani.map(Math.log), s)) * ek.hiz;
  const yari = Math.log10(bilgi.yariBilinen) + ara(ayar.seviyeler.bilgiKaymasi, s);
  const bilme = (f) => bilgi.enAz + (1 - bilgi.enAz) / (1 + Math.exp(-bilgi.egim * (f - yari)));
  const bilinen = new Map(), yazilan = [], olas = [];
  const biliyor = (k) => { let b = bilinen.get(k); if (b === undefined) {
    const f = Math.log10(Math.max(1e-9, d.siklik.get(k) || 0)); b = r() < (k.length === 2 ? ikili.bulma * bilme(f + ikili.bilgiKolayligi) : bilme(f)); bilinen.set(k, b); } return b; };
  let t = 0, once = null, acik, degisti = true;
  while (true) {
    if (degisti) {
      const o = olasi(d, tahta.taslar); olas.push(o.size); acik = [];
      for (const [k, j] of o) if (!tahta.bulunanlar.has(k) && biliyor(k)) { const n = k.length;
        acik.push({ k, j, e: (n === 2 ? ek.harf2 : n === 3 ? A.harf3 * (ek.kisa ?? 1) : n === 4 ? A.harf4 * (ek.kisa ?? 1) : A.fazlaHarf ** (n - 5)) * (j ? A.joker : 1) * (ek.secim ? ek.secim(k, j) : 1) }); }
    } else acik = acik.filter((w) => w.k !== once);
    let sec = null, dus = 0;
    if (!acik.length) break;   // bilinen kelime kalmadı (oyunda da takılma)
    if (once && once.length > 2) {
      let yok = 1, top = 0; const ad = [];
      for (const w of acik) if (w.k.length > 2) { const a = adim(once, w.k); if (a) { const h = Z[a] * (ek.zincir ?? 1); ad.push([w, h]); yok *= 1 - h; top += h; } }
      if (top && r() < 1 - yok) { let u = r() * top; for (const [w, h] of ad) { sec = w; if ((u -= h) <= 0) break; } dus = Z.dusunme * Math.exp(Z.dusunmeOynama * normal()); }
    }
    if (!sec) { let S = 0; for (const w of acik) S += w.e; dus = ustel() * (A.enAz + A.zorluk / S) * (1 + A.yavaslama * (ek.yavas ?? 1) * t / 120);
      let u = r() * S; for (const w of acik) { sec = w; if ((u -= w.e) <= 0) break; } }
    const dusunme = dus * yavaslik;
    t += dusunme + Math.max(0.2, Y.sabit + Y.harf * sec.k.length + Y.joker * sec.j) * Math.exp(Y.oynama * normal() - Y.oynama ** 2 / 2);
    if (t > 120) break;
    const [yer, jh] = yerBul(tahta.taslar, sec.k, r), c = tahta.kelimeYaz(yer, jh, HEP);
    if (!c.tamam) throw new Error(JSON.stringify([c, sec]));
    yazilan.push({ k: sec.k, t, j: sec.j, dusunme, olasi: olas[olas.length - 1] }); degisti = c.degisen.length > 0; once = sec.k;
  }
  return { puan: tahta.puan, yazilan, olas, takildi: !acik.length ? 120 - t : 0 };
}
export { uretec, O };
