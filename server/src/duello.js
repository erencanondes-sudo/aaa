/* Düello istekleri (Worker): telefondan gelen isteği kullanıcı odalarına ve düello odasına yönlendirir.
   Her işlem tek çağrıda biter. Düello odası ilk oyun başlatılınca kurulur. */

import { Hata, kimlikUret, kullaniciBul, engelliMi, adlar, dilDuzelt } from "./ortak.js";
import { BILGISAYAR, FORMATLAR } from "./duelloOdasi.js";
import { bildirimGonder } from "./bildirim.js";

const BEKLEME = 12 * 3600000;  // rastgele eşleşme isteği en fazla 12 saat bekler
const EN_FAZLA_AYRINTI = 40;   // açılışta en fazla kaç düellonun ayrıntısı gelir (yeni telefonda)
const EN_FAZLA_SONUCLANAN = 10;  // açılışta en fazla kaç süresi dolmuş düello sonuçlanır

const duelloOdasi = (env, id) => env.DUELLO_ODASI.get(env.DUELLO_ODASI.idFromName(id));
const kullaniciOdasi = (env, uid) => env.KULLANICI_ODASI.get(env.KULLANICI_ODASI.idFromName(uid));

function sonuc(r) {
  if (r && r.hata) throw new Hata(r.hata, r.durum);
  return r;
}

/* İki odaya yazma arasında hata olursa: bir kez hemen yeniden denenir (geçici bağlantı sorunları için) */
async function ikiKezDene(is) {
  try {
    return await is();
  } catch (e) {
    return await is();
  }
}

function bicim(govde) {
  const f = govde.format === undefined ? 3 : Number(govde.format);
  if (!FORMATLAR[f]) throw new Hata("format-gecersiz");
  return f;
}

/* ---------- Açılış ---------- */

/* Kullanıcı odası bir kez okunur. Süresi dolan düellolar sonuçlandırılır.
   bilinen: telefonun elindeki düello ayrıntılarının sürümleri; yalnız eskimiş olanların ayrıntısı gelir. */
export async function liste(env, uid, bilinen, simdi) {
  const benim = kullaniciOdasi(env, uid);
  const tumu = await benim.duelloListesi(simdi);
  // Bekleyen rastgele istek düello değil, ayrı gider
  const bekleyen = tumu.find((e) => e.d === "rastgele" && e.b > simdi);
  const kayitlar = tumu.filter((e) => e.d !== "rastgele");
  const ayrinti = {};

  for (const e of kayitlar.filter((x) => x.d === "suruyor" && x.b < simdi).slice(0, EN_FAZLA_SONUCLANAN)) {
    try {
      const r = await duelloOdasi(env, e.id).sonuclandir({ uid, simdi });
      if (r.yok) {
        // Kimse oynamadan süresi doldu
        await benim.duelloDoldu(e.id, simdi);
        if (e.r !== BILGISAYAR) await kullaniciOdasi(env, e.r).duelloDoldu(e.id, simdi);
        Object.assign(e, { d: "doldu", bz: simdi });
      } else if (r.gorunum) {
        ayrinti[e.id] = r.gorunum;
        Object.assign(e, { d: "bitti", gs: r.gorunum.surum, s: r.gorunum.sonuc, bz: simdi });
      }
    } catch (x) {}
  }

  const istenecek = kayitlar
    .filter((e) => (e.d === "suruyor" || e.d === "bitti") && !ayrinti[e.id] && (e.gs || 0) > (Number(bilinen[e.id]) || 0))
    .slice(0, EN_FAZLA_AYRINTI);
  await Promise.all(istenecek.map(async (e) => {
    try {
      const g = await duelloOdasi(env, e.id).gorunumGetir({ uid, simdi });
      if (g) ayrinti[e.id] = g;
    } catch (x) {}
  }));

  const harita = await adlar(env, kayitlar.map((e) => e.r));
  return {
    duellolar: kayitlar.map((e) => {
      const u = harita[e.r];
      return {
        id: e.id, f: e.f, d: e.d, z: e.z, b: e.b, gs: e.gs || 0, rd: e.rd || 0, rp: e.rp || {}, sm: e.sm || 0, s: e.s || null, bz: e.bz || null,
        rakip: e.r === BILGISAYAR
          ? { bilgisayar: true, username: "Bilgisayar", avatar: null }
          : { username: u ? u.username : "Silinmiş kullanıcı", avatar: u ? u.avatar : null, kelimeSayisi: u ? u.found_words_count || 0 : 0, dil: u ? u.game_lang || "tr" : null },
      };
    }),
    duelloAyrinti: ayrinti,
    rastgele: bekleyen ? { bicim: bekleyen.f, bitis: bekleyen.b } : null,
  };
}

/* ---------- İstek ve cevap ---------- */

/* Arkadaşa ya da kullanıcı adıyla düello isteği (1 hafta geçerli); bilgisayara karşı düello hemen başlar.
   Gönderen yazıldıktan sonra rakibe yazılamazsa gönderende istek "düştü" olur (o da yazılamazsa 7 gün sonra düşer). */
export async function istek({ env, uid, govde, simdi, arka }) {
  const f = bicim(govde);
  const id = kimlikUret();
  const benim = kullaniciOdasi(env, uid);

  if (govde.rakip === "bilgisayar") {
    sonuc(await benim.duelloEkle(id, BILGISAYAR, f, simdi));
    return { id };
  }

  const hedef = await kullaniciBul(env, govde.username);
  if (!hedef) throw new Hata("kullanici-yok", 404);
  if (hedef.uid === uid) throw new Hata("kendin");
  if (await engelliMi(env, uid, hedef.uid)) throw new Hata("engelli");
  // Karşı taraf engellediyse istek ona hiç ulaşmaz (gönderene belli edilmez, süresi dolunca düşer)
  const sessiz = await engelliMi(env, hedef.uid, uid);

  sonuc(await benim.duelloIstekGonder(id, hedef.uid, f, simdi));
  if (!sessiz) {
    let r;
    try {
      r = await ikiKezDene(() => kullaniciOdasi(env, hedef.uid).duelloIstekAl(id, uid, f, simdi));
    } catch (e) {
      r = { hata: "sunucu-hatasi" };
    }
    if (r.hata) {
      try { await benim.duelloIstekDustu(id, simdi); } catch (e) {}
      throw new Hata(r.hata, r.hata === "sunucu-hatasi" ? 503 : 400);
    }
    if (arka) {
      const ben = await env.DB.prepare("SELECT username FROM users WHERE uid = ?").bind(uid).first();
      arka(bildirimGonder(env, hedef.uid, "oyun", "Düello daveti", (ben ? ben.username : "Biri") + " seni düelloya davet etti."));
    }
  }
  return { id };
}

export async function cevap({ env, uid, govde, simdi }) {
  const id = String(govde.id);
  const benim = kullaniciOdasi(env, uid);

  if (!govde.kabul) {
    const r = sonuc(await benim.duelloReddet(id, simdi));
    try { await kullaniciOdasi(env, r.r).duelloReddedildi(id, simdi); } catch (e) {}
    return;
  }

  // Kabul eden yazıldıktan sonra gönderene yazılamazsa kabul geri alınır. Geri alma da yazılamazsa kayıt,
  // rakibin ilk oyun bilgisi gönderenin odasına ulaşınca kendiliğinden düzelir ("giden" → "suruyor").
  const k = sonuc(await benim.duelloKabul(id, simdi));
  let g;
  try {
    g = await ikiKezDene(() => kullaniciOdasi(env, k.r).duelloKabulEdildi(id, k.z, k.b, simdi));
  } catch (e) {
    g = { hata: "sunucu-hatasi" };
  }
  if (g.hata) {
    try { await benim.duelloKabulGeriAl(id, simdi); } catch (e) {}
    throw new Hata(g.hata, g.hata === "sunucu-hatasi" ? 503 : 400);
  }
  return { bitis: k.b };
}

/* Rastgele rakip. bicim: 1 (1 oyun), 3 (3 oyun), 0 (herhangi biri).
   Belirli biçim seçen, aynı biçimi ya da "herhangi biri"ni seçenle eşleşir; iki "herhangi biri" eşleşirse biçim rastgele.
   Eşleşme yoksa istek 12 saat bekler (oyuncunun listesinde de "bekliyor" olarak durur, 20 düello sınırına sayılır).
   Süresi dolan istekleri saatte bir çalışan iş siler ve oyuncuya bildirir. */
export async function rastgele({ env, uid, govde, simdi, arka }) {
  const bicim = Number(govde.bicim);
  if (!(bicim === 0 || FORMATLAR[bicim])) throw new Hata("format-gecersiz");
  const bekliyor = await env.DB.prepare("SELECT 1 FROM eslesme WHERE uid = ?").bind(uid).first();
  if (bekliyor) throw new Hata("zaten-bekliyor");

  const { results } = await env.DB.prepare(
    `SELECT uid, bicim, created_at FROM eslesme WHERE uid != ?1 AND created_at > ?2
       AND (?3 = 0 OR bicim = ?3 OR bicim = 0)
       AND uid NOT IN (SELECT blocked_uid FROM blocks WHERE uid = ?1)
       AND uid NOT IN (SELECT uid FROM blocks WHERE blocked_uid = ?1)
     ORDER BY created_at LIMIT 5`
  ).bind(uid, simdi - BEKLEME, bicim).all();

  const benim = kullaniciOdasi(env, uid);
  for (const r of results) {
    // Aynı kişiyi iki istek birden almasın
    const alindi = await env.DB.prepare("DELETE FROM eslesme WHERE uid = ?").bind(r.uid).run();
    if (alindi.meta.changes !== 1) continue;
    const f = bicim || r.bicim || (Math.random() < 0.5 ? 1 : 3);
    const id = kimlikUret();
    const ben = await benim.duelloEkle(id, r.uid, f, simdi);
    if (ben.hata) {
      await env.DB.prepare("INSERT OR IGNORE INTO eslesme (uid, bicim, created_at) VALUES (?, ?, ?)").bind(r.uid, r.bicim, r.created_at).run();
      throw new Hata(ben.hata);
    }
    try {
      await ikiKezDene(() => kullaniciOdasi(env, r.uid).rastgeleEslesti(id, uid, f, simdi));
    } catch (e) {
      try { await benim.duelloKabulGeriAl(id, simdi); } catch (x) {}
      // Rakibin isteği geri konur, bu istek beklemeye geçer
      await env.DB.prepare("INSERT OR IGNORE INTO eslesme (uid, bicim, created_at) VALUES (?, ?, ?)").bind(r.uid, r.bicim, r.created_at).run();
      continue;
    }
    const u = (await adlar(env, [r.uid]))[r.uid];
    if (arka) arka(bildirimGonder(env, r.uid, "oyun", "Rakip bulundu", "Rastgele düellon başladı."));
    return { id, f, rakip: { username: u ? u.username : "Silinmiş kullanıcı", avatar: u ? u.avatar : null, kelimeSayisi: u ? u.found_words_count || 0 : 0, dil: u ? u.game_lang || "tr" : null } };
  }

  sonuc(await benim.rastgeleBekle(bicim, BEKLEME, simdi));
  await env.DB.prepare("INSERT OR REPLACE INTO eslesme (uid, bicim, created_at) VALUES (?, ?, ?)").bind(uid, bicim, simdi).run();
  return { bekliyor: true, bicim, bitis: simdi + BEKLEME };
}

/* Saatte bir: 12 saatte eşleşmeyen istekler iptal edilir, oyuncuya bildirilir */
export async function rastgeleSuresiDolanlar(env) {
  const simdi = Date.now();
  const { results } = await env.DB.prepare("SELECT uid FROM eslesme WHERE created_at < ? LIMIT 500").bind(simdi - BEKLEME).all();
  for (const r of results) {
    const silindi = await env.DB.prepare("DELETE FROM eslesme WHERE uid = ? AND created_at < ?").bind(r.uid, simdi - BEKLEME).run();
    if (silindi.meta.changes !== 1) continue;
    try { await kullaniciOdasi(env, r.uid).rastgeleBitti(simdi); } catch (e) {}
    await bildirimGonder(env, r.uid, "oyun", "Rakip bulunamadı", "12 saat içinde rakip bulunamadı, rastgele eşleşme isteğin iptal edildi.");
  }
}

/* ---------- Oyunlar ---------- */

/* Sıradaki oyun (ya da yarım kalan) başlar; oda yoksa kurulum bilgisi kullanıcı odasından gelir (düello başına bir kez) */
export async function basla({ env, uid, govde, simdi }) {
  const id = String(govde.id);
  const oda = duelloOdasi(env, id);
  const dil = dilDuzelt(govde.dil);
  let r = await oda.basla({ uid, simdi, dil });
  if (r.hata === "kurulum-gerekli") {
    const e = await kullaniciOdasi(env, uid).duelloBilgisi(id);
    if (!e || e.d !== "suruyor") throw new Hata("oyun-yok", 404);
    const ad = await adlar(env, [uid, e.r]);
    const isim = (u) => u === BILGISAYAR ? "Bilgisayar" : (ad[u] ? ad[u].username : "");
    r = await oda.basla({
      uid, simdi, dil,
      kurulum: { id, f: e.f, bas: e.z, bitis: e.b, oyuncular: [{ uid, ad: isim(uid) }, { uid: e.r, ad: isim(e.r) }] },
    });
  }
  return sonuc(r);
}

export async function bitir({ env, uid, govde, simdi }) {
  return sonuc(await duelloOdasi(env, String(govde.id)).bitir({
    uid, idx: govde.idx | 0, simdi, puan: govde.puan, kelimeler: govde.kelimeler, harfler: govde.harfler,
    kalanSaniye: govde.kalanSaniye | 0, sonraki: !!govde.sonraki,
  }));
}

export async function cik({ env, uid, govde, simdi }) {
  return sonuc(await duelloOdasi(env, String(govde.id)).cik({
    uid, idx: govde.idx | 0, simdi, hamleler: govde.hamleler, puan: govde.puan, kelimeler: govde.kelimeler, harfler: govde.harfler,
  }));
}

export async function gizle({ env, uid, govde, simdi }) {
  sonuc(await kullaniciOdasi(env, uid).duelloGizle(String(govde.id), simdi));
}

/* ---------- Sohbet bağlantısı (yalnız sohbet ekranı açıkken) ---------- */

export async function baglan(istek, env, uid) {
  const id = new URL(istek.url).searchParams.get("duello") || "";
  const u = await env.DB.prepare("SELECT username, game_lang FROM users WHERE uid = ?").bind(uid).first();
  if (!u) return new Response("profil-yok", { status: 404 });
  const { results } = await env.DB.prepare("SELECT blocked_uid FROM blocks WHERE uid = ?").bind(uid).all();
  const basliklar = {
    upgrade: "websocket", "x-uid": uid, "x-id": id, "x-ad": encodeURIComponent(u.username), "x-dil": u.game_lang || "tr",
    "x-engelli": JSON.stringify(results.map((r) => r.blocked_uid)),
  };
  const oda = duelloOdasi(env, id);
  let c = await oda.fetch(new Request(istek.url, { headers: basliklar }));
  // Oda henüz kimin oynadığını bilmiyor (ilk oyundan ve ilk mesajdan önce): kullanıcı odasından öğrenilir
  if (c.status === 428) {
    const e = await kullaniciOdasi(env, uid).duelloBilgisi(id);
    if (!e || (e.d !== "suruyor" && e.d !== "bitti")) return new Response("oyun-yok", { status: 404 });
    c = await oda.fetch(new Request(istek.url, { headers: Object.assign({ "x-rakip": e.r }, basliklar) }));
  }
  return c;
}
