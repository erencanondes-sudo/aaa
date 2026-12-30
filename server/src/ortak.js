/* Sunucunun ortak yardımcıları */

import { DILLER } from "../../shared/oyun.js";

export class Hata extends Error {
  constructor(mesaj, durum) {
    super(mesaj);
    this.durum = durum || 400;
  }
}

export const GUN = 86400000;

export function kimlikUret() {
  const b = new Uint8Array(10);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(36).padStart(2, "0")).join("").slice(0, 16);
}

/* Kullanıcı adı: 3–15 karakter; İngilizce küçük harf (a-z), rakam ve alt çizgi (her dilde aynı kural).
   Türkçe harfler kendiliğinden çevrilir (ç→c, ğ→g, ı/İ→i, ö→o, ş→s, ü→u); küçük harfe çevirme dilden bağımsızdır.
   Telefondaki kullaniciAdiCevir (app.js) ile aynı olmalı. */
const KUFURLER = Object.values(DILLER).flatMap((p) => p.kufurler);
const TURKCE_HARF = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u" };

export function kullaniciAdiCevir(ad) {
  return String(ad || "").trim().replace(/İ/g, "i").toLowerCase().replace(/[çğıöşü]/g, (h) => TURKCE_HARF[h]);
}

export function kullaniciAdiDuzelt(ad) {
  const k = kullaniciAdiCevir(ad);
  if (!/^[a-z0-9_]{3,15}$/.test(k)) throw new Hata("ad-gecersiz");
  if (KUFURLER.some((x) => (x[0] === "=" ? k === x.slice(1) : k.includes(x)))) throw new Hata("ad-uygunsuz"); // "=kelime": yalnız tam eşleşme
  return k;
}

export async function kullaniciBul(env, kullaniciAdi) {
  return env.DB.prepare("SELECT uid, username, avatar FROM users WHERE username = ?")
    .bind(kullaniciAdiCevir(kullaniciAdi))
    .first();
}

/* Arkadaşlık satırı her zaman (küçük uid, büyük uid) sırasıyla tutulur */
export function cift(x, y) {
  return x < y ? [x, y] : [y, x];
}

/* Oyun dili: bilinmeyen değer gelirse Türkçe */
export function dilDuzelt(dil) {
  return DILLER[dil] ? dil : "tr";
}

/* Engelleme (profilden ve sohbetten): arkadaşlık da kalkar */
export async function engelKoy(env, uid, hedef, simdi) {
  const [a, b] = cift(uid, hedef);
  await env.DB.batch([
    env.DB.prepare("INSERT OR IGNORE INTO blocks (uid, blocked_uid, created_at) VALUES (?, ?, ?)").bind(uid, hedef, simdi),
    env.DB.prepare("DELETE FROM friends WHERE a = ? AND b = ? AND status = 'arkadas'").bind(a, b),
  ]);
}

/* Yönetici işlemleri ("<önek><işlem>"): yalnız uid'si YONETICI gizli değişkenine eşit kullanıcıya (tanımlı değilse kimseye) */
export function yoneticiIslemleri(onek, islemler) {
  return Object.fromEntries(Object.entries(islemler).map(([ad, f]) => [onek + ad, (b) => {
    if (!b.env.YONETICI || b.uid !== b.env.YONETICI) throw new Hata("yonetici-degil", 403);
    return f(b);
  }]));
}

export async function engelliMi(env, uid, karsi) {
  const satir = await env.DB.prepare("SELECT 1 FROM blocks WHERE uid = ? AND blocked_uid = ?").bind(uid, karsi).first();
  return !!satir;
}

/* Odalar oyuncuları uid ile tutar; telefona kullanıcı adı ve avatar gider, uid gitmez */
export async function adlar(env, uidler) {
  const harita = {};
  const liste = [...new Set(uidler)].filter((u) => u && u !== "bilgisayar");
  for (let i = 0; i < liste.length; i += 90) {
    const parca = liste.slice(i, i + 90);
    const { results } = await env.DB.prepare(
      `SELECT uid, username, avatar, found_words_count, game_lang FROM users WHERE uid IN (${parca.map(() => "?").join(",")})`
    ).bind(...parca).all();
    for (const r of results) harita[r.uid] = r;
  }
  return harita;
}
