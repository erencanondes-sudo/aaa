/* Bütün sohbetlerin (düello: duelloOdasi.js, turnuvalar: oyunOdasi.js, Gizli Tablo yorumları: resimOdasi.js) ortak kuralları:
   bağlantı, görünen mesajlar, küfür süzgeci, uzaklaştırma, mesaj silme, şikâyet, engelleme, çeviri ve yönetici işlemleri.
   Mesaj kaydı iki biçimde durur: turnuva ve yorumlarda {id, uid, ad, metin, zaman} ("m:<zaman>"; yalnız son 100'ü bellekte),
   düelloda {n, u, a, t, z} ("m:<sıra>"). Ortak ek alanlar: d (yazanın oyun dili), c (çeviriler {dil: metin}), s (silindi),
   g (3 kişi şikâyet etti, yönetici bakana kadar gizli). Bütün mesajlar şikâyetler için oda silinene kadar saklanır.
   Oda (Durable Object) şunları verir: ctx, env, gizlenir (şikâyetle gizlenir mi), cevrilir (yazılan mesaj 9 dile çevrilir mi);
   düello ayrıca mesajGetir, mesajKaydet, sonKayitlar (yoksa turnuva biçimi: bellekteki mesajlar ve "m:<zaman>");
   isteğe bağlı bellek (bellekte tutulan mesaj sayısı, yoksa 100) ve silindi (mesaj silinince: yorum sayısı).
   Turnuva ve yorumda bağlanırken sohbetDili verilirse yalnız o dilde yazılmış mesajlar (ve kendi mesajları) görünür. */

import { DILLER } from "../../shared/oyun.js";
import { sohbetCevirisi, topluCeviri } from "./ceviri.js";
import { engelKoy, GUN } from "./ortak.js";

export const GORUNEN_MESAJ = 100;
export const EN_UZUN_MESAJ = 100;   // sohbet çevirisi de bu sınırı kullanır
export const NEDENLER = ["kufur", "cinsel", "tehdit", "reklam", "ad"];   // şikâyet nedenleri (telefonda yazıları)
const SIKAYET_SINIRI = 20;     // kişi başı günlük şikâyet (profil şikâyetiyle ortak)
const GIZLEME_SAYISI = 3;      // bu kadar farklı kişi şikâyet edince mesaj gizlenir

export const no = (m) => m.n ?? m.id;
const yazan = (m) => m.u ?? m.uid;
const asil = (m) => m.t ?? m.metin;
const anahtar = (id) => "m:" + String(id).padStart(15, "0");
const gonder = (ws, v) => { try { ws.send(JSON.stringify(v)); } catch (e) {} };
function hata(ws, v) {
  gonder(ws, Object.assign({ t: "hata" }, v));
  return false;
}

/* Okuyana giden mesaj: çevirisi varsa kendi oyun dilindeki metin ve aslı (çeviri aslıyla aynıysa yalnız aslı);
   başkasının başka dilde yazılmış, okuyanın diline henüz çevrilmemiş mesajında cevrilmedi (düelloda telefon ister) */
export function disMesaj(m, bakan, dil) {
  const ben = yazan(m) === bakan;
  const c = !ben && m.c && dil !== m.d && m.c[dil] && m.c[dil] !== asil(m) ? m.c[dil] : null;
  const x = { n: no(m), ben, ad: m.a ?? m.ad, metin: c || asil(m), zaman: m.z ?? m.zaman };
  if (c) x.asil = asil(m);
  else if (!ben && m.d && m.d !== dil && !(m.c && m.c[dil])) x.cevrilmedi = 1;
  return x;
}

/* Bağlantıdaki kişi görebilir mi: silinmemiş, gizlenmemiş, yazanı engellenmemiş, kendisi şikâyet etmemiş; sohbet dili
   seçtiyse o dilde yazılmış ya da kendi mesajı */
export function gorebilir(kim, m) {
  return !m.s && !m.g && !kim.engelli.includes(yazan(m)) && !kim.sikayet.includes(no(m)) && (!kim.filtre || m.d === kim.filtre || yazan(m) === kim.uid);
}

/* ---------- Bağlantı ---------- */

/* Worker'da: odaya bağlantı başlıkları (profili yoksa null). sohbet: "<tür>:<kimlik>" (şikâyet kayıtlarında da bu) */
export async function sohbetBasliklari(env, uid, sohbet) {
  const u = await env.DB.prepare("SELECT username, game_lang FROM users WHERE uid = ?").bind(uid).first();
  if (!u) return null;
  const [engel, sikayet] = await env.DB.batch([
    env.DB.prepare("SELECT blocked_uid FROM blocks WHERE uid = ?").bind(uid),
    env.DB.prepare("SELECT reason FROM reports WHERE reporter = ? AND game_id = ?").bind(uid, sohbet),
  ]);
  return {
    upgrade: "websocket", "x-uid": uid, "x-ad": encodeURIComponent(u.username), "x-dil": u.game_lang || "tr", "x-sohbet": sohbet,
    "x-engelli": JSON.stringify(engel.results.map((r) => r.blocked_uid)),
    "x-sikayetler": JSON.stringify(sikayet.results.map((r) => sebep(r.reason).n).filter((n) => n != null)),
  };
}

/* Odada: bağlantı kabul edilir, bağlanan kişinin bilgisi bağlantıya yazılır (ek: odaya özel alanlar) */
export function baglantiKur(ctx, istek, ek) {
  const h = (k) => istek.headers.get(k);
  const [telefon, oda] = Object.values(new WebSocketPair());
  const kim = Object.assign({
    uid: h("x-uid"), ad: decodeURIComponent(h("x-ad") || ""), dil: h("x-dil") || "tr", sohbet: h("x-sohbet"), arkadas: false,
    engelli: JSON.parse(h("x-engelli") || "[]"), sikayet: JSON.parse(h("x-sikayetler") || "[]"),
  }, ek);
  ctx.acceptWebSocket(oda, [kim.uid]);
  oda.serializeAttachment(kim);
  return { telefon, oda, kim };
}

/* Turnuva ve yorum odası: bağlanınca görebildiği son 100 mesaj gider (sohbet dili seçtiyse bellekteki mesajlardan o dildekiler) */
export function sohbeteBagla(oda, istek) {
  const filtre = new URL(istek.url).searchParams.get("sohbetDili");
  const b = baglantiKur(oda.ctx, istek, { filtre: DILLER[filtre] ? filtre : null });
  gonder(b.oda, { t: "gecmis", mesajlar: oda.mesajlar.filter((m) => gorebilir(b.kim, m)).slice(-GORUNEN_MESAJ).map((m) => disMesaj(m, b.kim.uid, b.kim.dil)) });
  return new Response(null, { status: 101, webSocket: b.telefon });
}

export async function mesajlariYukle(ctx, adet) {
  return [...(await ctx.storage.list({ prefix: "m:", reverse: true, limit: adet || GORUNEN_MESAJ })).values()].reverse();
}

/* ---------- Mesaj yazma ---------- */

/* Küfür süzgeci: yazanın oyun dili ve İngilizce (diller/*.js kufurler). Metin küçük harfe çevrilip aksanlar sadeleşir, kelimelere
   bölünür; kelime listedeki sözle başlıyorsa ("=" işaretlilerde tam eşitse) küfürlü. Kelime ortasında aranmaz.
   MASUM: listedeki bir sözle başlayan masum kelimeler (yalnız sohbette; kullanıcı adı denetimi ortak.js'te, değişmedi).
   Lehçe "pedał" küfür olarak kalır; pedal ve bisiklet anlamındaki yazımlar aksan sadeleşmeden önceki hâline bakılarak geçer. */
const sade = (s) => String(s).replace(/İ/g, "i").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/ı/g, "i").replace(/ł/g, "l").replace(/ß/g, "ss");
const SOZLER = Object.fromEntries(Object.entries(DILLER).map(([d, p]) => [d, p.kufurler.map((x) => (x[0] === "=" ? "=" + sade(x.slice(1)) : sade(x)))]));
const MASUM = ["cunta", "=faggio", "=faggi", "shitake", "shiitake", "viador", "cunto"];
const uyar = (k, s) => (s[0] === "=" ? k === s.slice(1) : k.startsWith(s));
const masum = (h, k) => MASUM.some((s) => uyar(k, s)) || ["pedal", "pedału", "pedałow", "pedałuj"].some((s) => h.startsWith(s));
export function kufurlu(metin, dil) {
  const sozler = (SOZLER[dil] || []).concat(SOZLER.en);
  return String(metin).normalize("NFC").replace(/İ/g, "i").toLowerCase().split(/[^\p{L}\p{N}]+/u).some((h) => {
    const k = sade(h);
    return k && sozler.some((s) => uyar(k, s)) && !masum(h, k);
  });
}

/* Uzaklaştırma: settings "uzak:<uid>" = {b: bitiş zamanı, 0: süresiz}. Uzaklaştırılmışsa bitiş (0 süresiz), değilse null */
export async function uzakBitisi(env, uid, simdi) {
  const r = await env.DB.prepare("SELECT v FROM settings WHERE k = ?").bind("uzak:" + uid).first();
  if (!r) return null;
  const b = JSON.parse(r.v).b;
  return b && b < simdi ? null : b;
}

/* Küfür ve uzaklaştırma denetimi (her mesajda); düelloda arkadaşlar arasında uygulanmaz. Olmazsa telefona hata gider
   (metin yazma kutusunda kalır). */
export async function yazilabilir(env, ws, kim, metin, simdi) {
  if (kim.arkadas) return true;
  if (kufurlu(metin, kim.dil)) return hata(ws, { hata: "kufur", tanimadik: kim.sohbet.startsWith("duello:") });
  const b = await uzakBitisi(env, kim.uid, simdi);
  return b === null || hata(ws, { hata: "uzaklastirildi", bitis: b });
}

export function metinDuzelt(v) {
  const metin = String(v.metin || "").replace(/\s+/g, " ").trim();
  return metin && [...metin].length <= EN_UZUN_MESAJ ? metin : null;
}

/* Yeni mesaj bağlı herkese (görebilenlere) gider; bağlı kişilerin uid'leri döner */
export function yayinla(oda, m) {
  const baglilar = new Set();
  for (const ws of oda.ctx.getWebSockets()) {
    const a = ws.deserializeAttachment();
    baglilar.add(a.uid);
    if (gorebilir(a, m)) gonder(ws, { t: "mesaj", mesaj: disMesaj(m, a.uid, a.dil) });
  }
  return baglilar;
}

/* Turnuva ve yorum mesajı: 100 harf, 1 saniye aralık, küfür ve uzaklaştırma; yazıldıysa true */
export async function mesajYaz(oda, ws, kim, v, simdi) {
  const metin = metinDuzelt(v);
  if (!metin) return hata(ws, { hata: "mesaj-gecersiz" });
  const once = oda.sonMesaj[kim.uid] || 0;
  if (simdi - once < 1000) return hata(ws, { hata: "cok-hizli" });
  // Zaman beklemeden önce yazılır (aynı anda gelen mesajlar sınırı aşmasın); küfür ya da uzaklaştırma yüzünden gitmezse geri alınır
  oda.sonMesaj[kim.uid] = simdi;
  if (!(await yazilabilir(oda.env, ws, kim, metin, simdi))) {
    if (oda.sonMesaj[kim.uid] === simdi) oda.sonMesaj[kim.uid] = once;
    return false;
  }
  // Her mesaj ayrı kayıt; anahtar zamana göre sıralanır
  const son = oda.mesajlar[oda.mesajlar.length - 1];
  const m = { id: son && son.id >= simdi ? son.id + 1 : simdi, uid: kim.uid, ad: kim.ad, metin, zaman: simdi, d: kim.dil };
  oda.mesajlar.push(m);
  const bellek = oda.bellek || GORUNEN_MESAJ;
  if (oda.mesajlar.length > bellek) oda.mesajlar.splice(0, oda.mesajlar.length - bellek);
  await oda.ctx.storage.put(anahtar(m.id), m);
  yayinla(oda, m);
  if (oda.cevrilir) ceviriBaslat(oda, m, Object.keys(DILLER));
  return true;
}

/* ---------- Çeviri ----------
   Turnuva ve yorum: mesaj aslıyla gider; çeviri arkada bir kez istenir (hedef dillerin hepsi tek istekte), mesajın kaydına
   yazılır, bağlı okuyanlara kendi dilindeki metin gider. Olmazsa aslı kalır. Çeviri beklerken silinen mesaj geri gelmez. */
export function ceviriBaslat(oda, m, hedefler) {
  hedefler = hedefler.filter((d) => d !== m.d);
  if (!hedefler.length) return;
  oda.ctx.waitUntil((async () => {
    const c = await sohbetCevirisi(oda.env, asil(m), m.d, hedefler);
    if (!c) return;
    const g = await getir(oda, no(m));
    if (!g || g.s) return;
    g.c = c;
    await kaydet(oda, g);
    for (const ws of oda.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      const x = disMesaj(g, a.uid, a.dil);
      if (x.asil && gorebilir(a, g)) gonder(ws, { t: "ceviri", mesaj: x });
    }
  })());
}

/* Düello: çeviriyi okuyan ister (yalnız mesaj numaraları gelir; metinler odanın kaydından). Son 100 içinden başkasının, okuyanın
   görebildiği ve onun diline çevrilmemiş mesajları 20'şer tek istekte çevrilir, kaydına yazılır. Aynı mesaj aynı dile ikinci kez
   çevrilmez; beklerken gelen istek yeni çeviri başlatmaz (sonuç o dildeki bütün bağlantılara gider). Çevrilemeyenler bildirilir. */
export async function ceviriIstegi(oda, kim, v) {
  const dil = kim.dil;
  const istenen = new Set((Array.isArray(v.nler) ? v.nler : []).slice(0, GORUNEN_MESAJ).map(Number));
  oda.cevriliyor = oda.cevriliyor || new Set();
  const l = (await sonKayitlar(oda)).filter((m) => istenen.has(no(m)) && yazan(m) !== kim.uid && gorebilir(kim, m) && m.d && m.d !== dil &&
    !(m.c && m.c[dil]) && !oda.cevriliyor.has(no(m) + "|" + dil));
  l.forEach((m) => oda.cevriliyor.add(no(m) + "|" + dil));
  const ayni = (f) => { for (const ws of oda.ctx.getWebSockets()) { const a = ws.deserializeAttachment(); if (a.dil === dil) f(ws, a); } };
  const olmayan = [];
  try {
    for (let i = 0; i < l.length; i += 20) {
      const parca = l.slice(i, i + 20);
      const c = await topluCeviri(oda.env, parca.map((m) => ({ n: no(m), metin: asil(m), d: m.d })), dil);
      for (const m of parca) {
        if (!(no(m) in c)) { olmayan.push(no(m)); continue; }
        const g = await getir(oda, no(m));
        if (!g || g.s) continue;
        g.c = Object.assign({}, g.c, { [dil]: c[no(m)] });
        await kaydet(oda, g);
        ayni((ws, a) => { if (gorebilir(a, g)) gonder(ws, { t: "ceviri", mesaj: disMesaj(g, a.uid, dil) }); });
      }
    }
  } finally {
    l.forEach((m) => oda.cevriliyor.delete(no(m) + "|" + dil));
  }
  if (olmayan.length) ayni((ws) => gonder(ws, { t: "ceviri-yok", nler: olmayan }));
}

/* ---------- Mesaj işlemleri: sil (yalnız kendi mesajı), şikâyet, engelle ----------
   Mesaj numarasıyla gelir; yazanı ve metni oda kendi kaydından bulur. Kişi yalnız bağlı olduğu (üyesi olduğu) sohbette ve
   görebildiği mesajda işlem yapabilir. İşlem buysa true döner. */

const getir = async (oda, n) => (oda.mesajGetir ? oda.mesajGetir(n) : oda.mesajlar.find((m) => m.id === n) || (await oda.ctx.storage.get(anahtar(n))) || null);
async function kaydet(oda, m) {
  if (oda.mesajKaydet) return oda.mesajKaydet(m);
  await oda.ctx.storage.put(anahtar(m.id), m);
  const i = oda.mesajlar.findIndex((x) => x.id === m.id);
  if (i >= 0) oda.mesajlar[i] = m;
}
const sonKayitlar = (oda) => (oda.sonKayitlar ? oda.sonKayitlar() : oda.mesajlar);
function herkese(oda, v) {
  for (const ws of oda.ctx.getWebSockets()) gonder(ws, v);
}

/* Şikâyetin nedeni (reports.reason): JSON {neden, n, metin, k: kapandı}; eski kayıtlarda düz yazı */
export function sebep(reason) {
  try {
    const r = JSON.parse(reason);
    if (r && typeof r === "object") return r;
  } catch (e) {}
  return { neden: reason || "" };
}

/* Kişi başı günlük şikâyet sınırı (profil şikâyetiyle ortak) */
export async function sikayetSiniri(env, uid, simdi) {
  const s = await env.DB.prepare("SELECT COUNT(*) AS n FROM reports WHERE reporter = ? AND created_at > ?").bind(uid, simdi - GUN).first();
  return s.n >= SIKAYET_SINIRI;
}

export async function sohbetIslemi(oda, ws, kim, v, simdi) {
  if (v.t !== "sil" && v.t !== "sikayet" && v.t !== "engelle") return false;
  const n = Number(v.n);
  const m = Number.isFinite(n) ? await getir(oda, n) : null;
  if (!m || !gorebilir(kim, m) || (v.t === "sil") !== (yazan(m) === kim.uid)) return !hata(ws, { hata: "mesaj-yok" });

  if (v.t === "sil") {
    m.s = 1;
    await kaydet(oda, m);
    herkese(oda, { t: "sil", n });
    if (oda.silindi) await oda.silindi();
  }
  else if (v.t === "sikayet") {
    if (!NEDENLER.includes(v.neden)) return !hata(ws, { hata: "mesaj-yok" });
    const { results } = await oda.env.DB.prepare("SELECT reporter, reason FROM reports WHERE game_id = ?").bind(kim.sohbet).all();
    const onceki = results.map((r) => Object.assign({ reporter: r.reporter }, sebep(r.reason))).filter((r) => r.n === n);
    // Aynı kişinin aynı mesaja ikinci şikâyeti sayılmaz
    if (!onceki.some((r) => r.reporter === kim.uid)) {
      if (await sikayetSiniri(oda.env, kim.uid, simdi)) return !hata(ws, { hata: "sikayet-siniri" });
      await oda.env.DB.prepare("INSERT INTO reports (reporter, target, game_id, reason, created_at) VALUES (?, ?, ?, ?, ?)")
        .bind(kim.uid, yazan(m), kim.sohbet, JSON.stringify({ neden: v.neden, n, metin: asil(m) }), simdi).run();
      onceki.push({ reporter: kim.uid });
      if (oda.gizlenir && new Set(onceki.filter((r) => !r.k).map((r) => r.reporter)).size >= GIZLEME_SAYISI) {
        m.g = 1;
        await kaydet(oda, m);
        herkese(oda, { t: "sil", n });
      }
    }
    kim.sikayet.push(n);
    ws.serializeAttachment(kim);
    gonder(ws, { t: "sikayet-tamam", n });
  }
  else {
    const hedef = yazan(m);
    await engelKoy(oda.env, kim.uid, hedef, simdi);
    kim.engelli.push(hedef);
    ws.serializeAttachment(kim);
    gonder(ws, { t: "gizle", nler: (await sonKayitlar(oda)).filter((x) => yazan(x) === hedef).map(no) });
  }
  return true;
}

/* Yönetici: mesajı her yerden sil ya da gizlenmiş mesajı geri göster ("Sorun yok") */
export async function sohbetYonet(oda, n, islem) {
  const m = await getir(oda, n);
  if (!m) return;
  if (islem === "sil" && !m.s) {
    m.s = 1;
    herkese(oda, { t: "sil", n });
    if (oda.silindi) await oda.silindi();
  }
  else delete m.g;
  await kaydet(oda, m);
}
