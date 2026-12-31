/* Turnuva istekleri ve açılış: telefondan gelen isteği ilgili oyun odasına ve kullanıcı odasına yönlendirir.
   Düellolar duello.js'de. */

import { oturumVer } from "./auth.js";
import { sohbetBasliklari } from "./sohbet.js";
import { Hata, GUN, kimlikUret, kullaniciBul, cift, engelliMi, adlar, dilDuzelt } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";
import { SATIR, DIL_SATIRI } from "./temizlik.js";
import { getir as profilGetir } from "./profil.js";
import { liste as arkadasListesi } from "./arkadas.js";
import { liste as duelloListesi } from "./duello.js";
import { SURELER } from "./oyunOdasi.js";

const GUNLUK_HAK = 1;          // günlük turnuvada oynama hakkı
const EN_FAZLA_OKUNAN = 40;    // açılışta en fazla kaç oyunun ayrıntısı gelir

const oyunOdasi = (env, id) => env.OYUN_ODASI.get(env.OYUN_ODASI.idFromName(id));
const kullaniciOdasi = (env, uid) => env.KULLANICI_ODASI.get(env.KULLANICI_ODASI.idFromName(uid));

function sonuc(r) {
  if (r && r.hata) throw new Hata(r.hata, r.durum);
  return r;
}

function kisi(harita, uid, ben) {
  const u = harita[uid];
  return { ben: uid === ben, username: u ? u.username : "Silinmiş kullanıcı", avatar: u ? u.avatar : null, kelimeSayisi: u ? u.found_words_count || 0 : 0 };
}

async function telefonaHazirla(env, detaylar, uid) {
  const uidler = [];
  for (const d of detaylar) (d.oyuncular || d.siralama || []).forEach((o) => uidler.push(o.uid));
  const harita = await adlar(env, uidler);
  return detaylar.map((d) => {
    const cikti = Object.assign({}, d);
    if (d.oyuncular) cikti.oyuncular = d.oyuncular.map(({ uid: u, ...o }) => Object.assign(kisi(harita, u, uid), o));
    if (d.siralama) cikti.siralama = d.siralama.map(({ uid: u, ...o }) => Object.assign(kisi(harita, u, uid), o));
    return cikti;
  });
}

/* ---------- Açılış ---------- */

/* Telefon elindeki oyunların sürüm numaralarını gönderir (bilinen: {oyunId: surum}, düellolar için duelloBilinen);
   yalnızca numarası değişen oyunların ayrıntısı gelir. Bilinen boşsa hepsi gelir. */
export async function acilis({ env, uid, govde, simdi, firebaseIle }) {
  const [p, { liste, giden }, arkadaslik, duello] = await Promise.all([
    profilGetir({ env, uid }), kullaniciOdasi(env, uid).getir(simdi, uid), arkadasListesi({ env, uid, simdi }),
    duelloListesi(env, uid, govde.duelloBilinen || {}, simdi),
  ]);
  const bilinen = govde.bilinen || {};
  // Telefon haftada bir (perşembe ya da sonra girilen ilk gün) "görüldü" der: düello listesi için son görülme yazılır
  if (govde.gorundu && p.profil) await env.DB.prepare("UPDATE users SET last_seen = ? WHERE uid = ?").bind(simdi, uid).run();
  // Kelime Serüveni madalyası (oyun dili başına) değiştiyse (telefon yalnız değişince gönderir)
  const madalya = Number(govde.madalya);
  if (p.profil && govde.madalya !== undefined && Number.isInteger(madalya) && madalya >= 0 && madalya <= 3) {
    await env.DB.prepare("INSERT OR REPLACE INTO madalyalar (uid, dil, madalya) VALUES (?, ?, ?)").bind(uid, dilDuzelt(govde.madalyaDil), madalya).run();
  }

  const istenecek = Object.entries(liste)
    .filter(([id, k]) => k.kind === "turnuva" && bilinen[id] !== k.surum)
    .map(([id]) => id)
    .slice(0, EN_FAZLA_OKUNAN);

  const silinen = [];
  const detaylar = [];
  await Promise.all(istenecek.map(async (id) => {
    let d;
    try {
      d = await oyunOdasi(env, id).detay({ uid, simdi });
    } catch (e) {
      return;
    }
    if (d.hata) silinen.push(id);
    else detaylar.push(d);
  }));
  // Oyun odası artık yoksa oyun listeden çıkar
  for (const id of silinen) await kullaniciOdasi(env, uid).cikar(id);

  // İstekler sekmesi: gönderdiğim düello ve turnuva davetleri
  const harita = await adlar(env, giden.map((d) => d.hedef));
  // Düelloya açık oyuncular: gece hazırlanan 1000 satırdan rastgele biri (tek satır okunur).
  // Telefon önce 15'ini, "devamını gör" deyince 50'sini gösterir.
  const satir = await env.DB.prepare("SELECT data FROM duel_pool WHERE id = ?").bind(Math.floor(Math.random() * SATIR)).first();
  const benimAdim = p.profil ? p.profil.username : null;

  return {
    // Firebase belgesiyle gelen açılışta 30 günlük oturum belgesi yenilenir
    oturum: firebaseIle && p.profil ? await oturumVer(env, uid) : undefined,
    profil: p.profil,
    arkadaslik,
    rastgele: duello.rastgele,
    acikOyuncular: satir ? JSON.parse(satir.data).filter((o) => o.username !== benimAdim) : [],
    giden: giden.map((d) => Object.assign(kisi(harita, d.hedef, uid), {
      oyunId: d.oyunId, kind: d.kind, zaman: d.zaman,
      durum: d.durum === "bekliyor" && d.bitis < simdi ? "dustu" : d.durum,
    })),
    liste: Object.entries(liste).filter(([id]) => !silinen.includes(id)).map(([id, k]) => ({
      id, kind: k.kind, durum: k.durum, surum: k.surum, bitis: k.bitis, bitti: !!k.bitti || (k.bitis && k.bitis < simdi),
    })),
    oyunlar: await telefonaHazirla(env, detaylar, uid),
    duellolar: duello.duellolar,
    duelloAyrinti: duello.duelloAyrinti,
  };
}

/* siraDili: günlük ve haftalık turnuvada sıralama yalnız o dilde oynayanlar */
export async function detay({ env, uid, govde, simdi }) {
  const d = await oyunOdasi(env, String(govde.id)).detay({ uid, simdi, siraDili: govde.siraDili });
  if (d.hata === "oyun-yok") await kullaniciOdasi(env, uid).cikar(String(govde.id));
  sonuc(d);
  const [oyun] = await telefonaHazirla(env, [d], uid);
  return { oyun };
}

export async function gizle({ env, uid, govde, simdi }) {
  sonuc(await kullaniciOdasi(env, uid).gizle(String(govde.id), simdi));
}

/* Kişisel turnuva davetine cevap */
export async function daveteCevap({ env, uid, govde, simdi }) {
  const id = String(govde.id);
  const benim = kullaniciOdasi(env, uid);
  if (govde.kabul) sonuc(await benim.kontrol({}, { devam: true }, simdi));
  const r = sonuc(await oyunOdasi(env, id).cevap({ uid, kabul: !!govde.kabul, simdi }));
  if (govde.kabul) await benim.guncelle(id, { durum: "katildi", bitis: r.endsAt });
  else await benim.cikar(id);
}

/* ---------- Turlar (turnuva) ---------- */

export async function turBasla({ env, uid, govde, simdi }) {
  const id = String(govde.id);
  const r = sonuc(await oyunOdasi(env, id).turBasla({ uid, idx: govde.idx | 0, simdi, dil: dilDuzelt(govde.dil) }));
  // Günlük ve haftalık turnuvaya ilk oyunla katılınca oyuncunun listesine eklenir (bir kez)
  if (r.katildi) {
    await kullaniciOdasi(env, uid).ekle(id, { kind: r.katildi.kind, durum: "katildi", surum: 1, bitis: r.katildi.bitis }, null, simdi);
    delete r.katildi;
  }
  return r;
}

export async function turDuraklat({ env, uid, govde, simdi }) {
  const hamleler = Array.isArray(govde.hamleler) ? govde.hamleler.slice(0, 300) : [];
  return sonuc(await oyunOdasi(env, String(govde.id)).turDuraklat({ uid, idx: govde.idx | 0, simdi, hamleler, puan: govde.puan, kelimeler: govde.kelimeler, harfler: govde.harfler }));
}

export async function turBitir({ env, uid, govde, simdi }) {
  return sonuc(await oyunOdasi(env, String(govde.id)).turBitir({ uid, idx: govde.idx | 0, simdi, kalanSaniye: govde.kalanSaniye | 0, puan: govde.puan, kelimeler: govde.kelimeler, harfler: govde.harfler }));
}

/* ---------- Turnuvalar ---------- */

/* Düellodaki "Arkadaş ekle": düellonun oyuncularıyla yeni bir turnuva açılır.
   Biçim düellodaki gibi seçilir: 1 oyun 24 saat, 3 oyun 48 saat, 7 oyun 1 hafta. */
export async function kisiselAc({ env, uid, govde, simdi }) {
  const format = [1, 3, 7].includes(govde.format) ? govde.format : null;
  if (!format) throw new Hata("format-gecersiz");
  const kaynak = await kullaniciOdasi(env, uid).duelloBilgisi(String(govde.kaynak));
  if (!kaynak || kaynak.d !== "suruyor" || kaynak.r === "bilgisayar") throw new Hata("oyun-yok", 404);

  const id = kimlikUret();
  const bitis = simdi + SURELER[format];
  sonuc(await kullaniciOdasi(env, uid).ekle(id, { kind: "turnuva", durum: "katildi", surum: 1, bitis }, { devam: true }, simdi));

  const oyuncular = [{ uid, status: "katildi" }];
  for (const d of [kaynak.r]) {
    if ((await kullaniciOdasi(env, uid).gidenEkle({ oyunId: id, kind: "turnuva", hedef: d, bitis }, simdi)).hata) continue;
    const r = await kullaniciOdasi(env, d).ekle(id, { kind: "turnuva", durum: "davetli", davetEden: uid, surum: 1, bitis }, { gelen: true, ayniKisi: true }, simdi);
    if (!r.hata) oyuncular.push({ uid: d, status: "davetli", davetEden: uid });
    else await kullaniciOdasi(env, uid).gidenSil(id, d);
  }
  await oyunOdasi(env, id).kur({
    id, kind: "turnuva", creator: uid, name: String(govde.ad || "").trim().slice(0, 30) || null, format, status: "suruyor",
    createdAt: simdi, startsAt: simdi, endsAt: bitis, sourceGame: String(govde.kaynak), oyuncular,
  });
  return { id };
}

/* Turnuva sürerken arkadaş davet edilir; davet turnuva bitene kadar geçerlidir */
export async function davetEt({ env, uid, govde, simdi }) {
  const id = String(govde.id);
  const hedef = await kullaniciBul(env, govde.username);
  if (!hedef) throw new Hata("kullanici-yok", 404);
  const [a, b] = cift(uid, hedef.uid);
  const arkadas = await env.DB.prepare("SELECT 1 FROM friends WHERE a = ? AND b = ? AND status = 'arkadas'").bind(a, b).first();
  if (!arkadas) throw new Hata("arkadas-degil");
  if (await engelliMi(env, uid, hedef.uid) || await engelliMi(env, hedef.uid, uid)) throw new Hata("engelli");

  const oda = oyunOdasi(env, id);
  const benim = kullaniciOdasi(env, uid);
  const r = sonuc(await oda.davetEkle({ uid: hedef.uid, davetEden: uid, simdi }));
  const g = await benim.gidenEkle({ oyunId: id, kind: "turnuva", hedef: hedef.uid, bitis: r.endsAt }, simdi);
  const l = g.hata ? g : await kullaniciOdasi(env, hedef.uid).ekle(id, { kind: "turnuva", durum: "davetli", davetEden: uid, surum: 1, bitis: r.endsAt }, { gelen: true, ayniKisi: true }, simdi);
  if (l.hata) {
    await oda.davetGeriAl({ uid: hedef.uid });
    if (!g.hata) await benim.gidenSil(id, hedef.uid);
    throw new Hata(l.hata);
  }
}

/* Günlük ya da haftalık turnuvanın sayfası: oyuncu sayfaya bakınca katılmış sayılmaz, ilk oyununu başlatınca katılır.
   Turnuva bütün dünyada tektir (dunya-gunluk-2026-12-19); gün UTC 00:00'da, hafta pazartesi UTC 00:00'da başlar. */
export async function sayfa({ env, uid, govde, simdi }) {
  const tur = govde.tur;
  if (tur !== "gunluk" && tur !== "haftalik") throw new Hata("tur-gecersiz");
  const gun = Math.floor(simdi / GUN) * GUN;
  const bas = tur === "gunluk" ? gun : gun - ((new Date(gun).getUTCDay() + 6) % 7) * GUN;
  const bitis = bas + (tur === "gunluk" ? GUN : 7 * GUN);
  const period = new Date(bas).toISOString().slice(0, 10);
  const id = "dunya-" + tur + "-" + period;

  sonuc(await oyunOdasi(env, id).genelAc({ id, kind: tur, format: tur === "gunluk" ? GUNLUK_HAK : 7, startsAt: bas, endsAt: bitis, period, simdi }));
  return detay({ env, uid, govde: { id, siraDili: govde.siraDili }, simdi });
}

/* Düelloya açık oyuncular, bir dilden (Devamını gör sayfasındaki menü): gece o dil için hazırlanan 100 satırdan rastgele biri */
export async function acikOyuncular({ env, uid, govde }) {
  const i = Object.keys(DILLER).indexOf(govde.dil);
  if (i < 0) throw new Hata("dil-gecersiz");
  const [satir, ben] = await env.DB.batch([
    env.DB.prepare("SELECT data FROM duel_pool WHERE id = ?").bind(SATIR + i * DIL_SATIRI + Math.floor(Math.random() * DIL_SATIRI)),
    env.DB.prepare("SELECT username FROM users WHERE uid = ?").bind(uid),
  ]);
  const ad = ben.results[0] ? ben.results[0].username : null;
  return { oyuncular: satir.results[0] ? JSON.parse(satir.results[0].data).filter((o) => o.username !== ad) : [] };
}

/* Dünün günlük ve geçen haftanın haftalık turnuvası */
export async function gecmis({ env, uid, govde, simdi }) {
  if (govde.tur !== "gunluk" && govde.tur !== "haftalik") throw new Hata("tur-gecersiz");
  const { liste } = await kullaniciOdasi(env, uid).getir(simdi);
  // Yalnızca biten turnuvalar (dünün ve geçen haftanın turnuvası); daha eskileri silinir
  const idler = Object.entries(liste).filter(([, k]) => k.kind === govde.tur && k.bitis < simdi).sort((x, y) => y[1].bitis - x[1].bitis).map(([id]) => id);
  const turnuvalar = [];
  for (const id of idler) {
    const d = await oyunOdasi(env, id).detay({ uid, simdi });
    if (d.hata) continue;
    const yer = d.siralama.findIndex((s) => s.uid === uid);
    turnuvalar.push({ id, period: d.oyun.period, status: d.oyun.status, total: d.ben ? d.ben.total : 0, yer: yer === -1 ? null : yer + 1, oyuncuSayisi: d.oyuncuSayisi });
  }
  return { turnuvalar };
}

/* ---------- Anlık bağlantı (sohbet ve turnuvada kelimeler) ---------- */

/* Turnuva sohbetinde sohbetDili adresle odaya gider (sohbet.js sohbeteBagla) */
export async function baglan(istek, env, uid) {
  const id = new URL(istek.url).searchParams.get("oyun") || "";
  const basliklar = await sohbetBasliklari(env, uid, "turnuva:" + id);
  if (!basliklar) return new Response("profil-yok", { status: 404 });
  return oyunOdasi(env, id).fetch(new Request(istek.url, { headers: basliklar }));
}
