/* Yönetim paneli (panel.html): şikâyetler ve uzaklaştırılanlar. Hepsi yalnız yöneticiye (YONETICI).
   Şikâyetler reports tablosunda: game_id = sohbet ("duello:<id>", "turnuva:<id>", "resim:<id>") ya da "profil";
   reason = JSON {neden, n: mesaj numarası, metin, k: kapandı}. Aynı mesajın şikâyetleri tek satırda toplanır.
   Uzaklaştırma settings tablosunda: "uzak:<uid>" = {b: bitiş, 0: süresiz} (sohbet.js uzakBitisi). */
import { Hata, GUN, yoneticiIslemleri } from "./ortak.js";
import { sebep } from "./sohbet.js";

const NEREDE = { duello: "Düello", turnuva: "Turnuva", resim: "Gizli Tablo", profil: "Profil" };
const GIZLENEN = ["turnuva", "resim"];   // 3 kişi şikâyet edince gizlenen sohbetler (sohbet.js)

/* Sohbetin odası (yönetici işlemleri için) */
function sohbetOdasi(env, sohbet) {
  const i = sohbet.indexOf(":");
  const b = { duello: env.DUELLO_ODASI, turnuva: env.OYUN_ODASI, resim: env.RESIM_ODASI }[sohbet.slice(0, i)];
  return b && b.get(b.idFromName(sohbet.slice(i + 1)));
}

/* Açık şikâyetler, mesaj başına tek satır (en çok şikâyet edilen üstte) */
async function acikSikayetler(env) {
  const { results } = await env.DB.prepare(
    "SELECT r.id, r.reporter, r.target, r.game_id, r.reason, r.created_at, u.username FROM reports r LEFT JOIN users u ON u.uid = r.target"
  ).all();
  const gruplar = new Map();
  for (const r of results) {
    const s = sebep(r.reason);
    if (s.k) continue;
    const sohbet = r.game_id && r.game_id.includes(":") ? r.game_id : null;
    const anahtar = sohbet && s.n != null ? sohbet + "|" + s.n : "profil|" + r.target;
    let g = gruplar.get(anahtar);
    if (!g) {
      const tur = sohbet ? sohbet.slice(0, sohbet.indexOf(":")) : "profil";
      g = { anahtar, sohbet, tur, n: sohbet ? s.n : null, metin: s.metin || "", uid: r.target, ad: r.username || "Silinmiş kullanıcı",
        nerede: NEREDE[tur] || tur, nedenler: {}, kisiler: new Set(), tarih: 0, kayitlar: [] };
      gruplar.set(anahtar, g);
    }
    g.nedenler[s.neden] = (g.nedenler[s.neden] || 0) + 1;
    g.kisiler.add(r.reporter);
    g.tarih = Math.max(g.tarih, r.created_at);
    g.kayitlar.push({ id: r.id, s });
  }
  const liste = [...gruplar.values()].map((g) => Object.assign(g, { kisi: g.kisiler.size, gizli: GIZLENEN.includes(g.tur) && g.kisiler.size >= 3 }));
  // Gizli Tablo yorumunda resmin adı (yoksa günü)
  const resimler = [...new Set(liste.filter((g) => g.tur === "resim").map((g) => g.sohbet.slice(6)))];
  for (const id of resimler) {
    const r = await env.DB.prepare("SELECT ad, gun FROM gunluk_resimler WHERE id = ?").bind(id).first();
    if (r) liste.filter((g) => g.sohbet === "resim:" + id).forEach((g) => { g.nerede = "Gizli Tablo: " + (r.ad || r.gun); });
  }
  return liste.sort((a, b) => b.kisi - a.kisi || b.tarih - a.tarih);
}

const islemler = {
  async sikayetler({ env }) {
    return { sikayetler: (await acikSikayetler(env)).map(({ kisiler, kayitlar, ...g }) => g) };
  },

  /* islem: "sil" (mesaj her yerden silinir) ya da "tamam" (sorun yok: gizlenmişse geri görünür); ikisinde de şikâyetler kapanır */
  async sikayet({ env, govde }) {
    const g = (await acikSikayetler(env)).find((x) => x.anahtar === govde.anahtar);
    if (!g) throw new Hata("bulunamadi", 404);
    if (g.n != null && (govde.islem === "sil" || g.gizli)) await sohbetOdasi(env, g.sohbet).sohbetYonet(g.n, govde.islem === "sil" ? "sil" : "goster");
    await env.DB.batch(g.kayitlar.map((k) => env.DB.prepare("UPDATE reports SET reason = ? WHERE id = ?").bind(JSON.stringify(Object.assign({}, k.s, { k: 1 })), k.id)));
  },

  /* gun: 1, 7, 30 ya da 0 (süresiz) */
  async uzaklastir({ env, govde, simdi }) {
    const gun = Number(govde.gun);
    if (![1, 7, 30, 0].includes(gun) || !govde.uid) throw new Hata("gecersiz");
    await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)").bind("uzak:" + govde.uid, JSON.stringify({ b: gun ? simdi + gun * GUN : 0 })).run();
  },

  async uzaklar({ env, simdi }) {
    const { results } = await env.DB.prepare("SELECT s.k, s.v, u.username FROM settings s LEFT JOIN users u ON u.uid = substr(s.k, 6) WHERE s.k LIKE 'uzak:%'").all();
    return {
      uzaklar: results.map((r) => ({ uid: r.k.slice(5), ad: r.username || "Silinmiş kullanıcı", bitis: JSON.parse(r.v).b }))
        .filter((u) => !u.bitis || u.bitis > simdi),
    };
  },

  async uzakKaldir({ env, govde }) {
    await env.DB.prepare("DELETE FROM settings WHERE k = ?").bind("uzak:" + String(govde.uid || "")).run();
  },
};

export const ISLEMLER = yoneticiIslemleri("yonetim/", islemler);
