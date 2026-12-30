/* Gizli Tablo günlük resimleri (tablo gunluk_resimler, dosyalar R2'de). Yönetici işlemleri panel.html'den gelir ve yalnız
   uid'si YONETICI gizli değişkenine eşit kullanıcıya açıktır (tanımlı değilse kimseye). Oyuncu bir resmi yalnız "yayinda"
   ve günü gelmişse görür (galeri, galeriYazi: girişsiz). Dosyalar girişsiz okunur (resimOku); taslakların ve günü gelmemiş
   resimlerin dosya kimliği yalnız yöneticiye döner. */
import { Hata, kimlikUret } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";
import { sohbetBasliklari } from "./sohbet.js";

const PARCALAR = ["b", "k", "p"];   // büyük (1050×840), küçük, puslu
const DOSYA_ADI = /^[a-z0-9]{16}-[bkp]\.webp$/;
const CEVIRI_DILLERI = Object.keys(DILLER).filter((d) => d !== "tr");

/* Türkiye günü (günlük turnuvanın Türkçesi gibi): YYYY-MM-DD */
function bugun(simdi) {
  return new Date(simdi + DILLER.tr.gunFarki).toISOString().slice(0, 10);
}

function gunDuzelt(gun) {
  const g = String(gun || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(g) || isNaN(Date.parse(g)) || new Date(g).toISOString().slice(0, 10) !== g) throw new Hata("gun-gecersiz");
  return g;
}

async function getir(env, id) {
  const r = await env.DB.prepare("SELECT * FROM gunluk_resimler WHERE id = ?").bind(String(id || "")).first();
  if (!r) throw new Hata("bulunamadi", 404);
  return r;
}

const dosyalar = (dosya) => PARCALAR.map((p) => dosya + "-" + p + ".webp");

/* Panelin hazırladığı üç webp dosyası (form alanları b, k, p) R2'ye yazılır; yeni dosya kimliği döner */
async function dosyalariYaz(env, govde) {
  if (!PARCALAR.every((p) => govde[p] instanceof Blob && govde[p].size)) throw new Hata("resim-gecersiz");
  const dosya = kimlikUret();
  await Promise.all(PARCALAR.map((p, i) => env.RESIMLER.put(dosyalar(dosya)[i], govde[p], { httpMetadata: { contentType: "image/webp" } })));
  return dosya;
}

/* Bir dilin yazısı: yalnız metin, olduğu gibi (harfi harfine) */
const yazi = (y) => ({ ad: typeof (y && y.ad) === "string" ? y.ad : "", hikaye: typeof (y && y.hikaye) === "string" ? y.hikaye : "" });

/* Panelden kayıt: Türkçe ve 8 dilin tamamı gelir. Çevirilerin uyduğu Türkçe (kaynak) korunur; ilk çeviri girilince o anki Türkçe olur. */
async function yaziKaydet(env, r, govde, durum) {
  const tr = yazi(govde), diller = {}, eski = r.ceviriler && JSON.parse(r.ceviriler);
  for (const d of CEVIRI_DILLERI) diller[d] = yazi(govde.diller && govde.diller[d]);
  const dolu = CEVIRI_DILLERI.some((d) => diller[d].ad || diller[d].hikaye);
  const ceviriler = eski || dolu ? JSON.stringify({ kaynak: (eski && eski.kaynak) || tr, diller }) : null;
  await env.DB.prepare("UPDATE gunluk_resimler SET ad = ?, hikaye = ?, durum = ?, ceviriler = ? WHERE id = ?")
    .bind(tr.ad, tr.hikaye, durum, ceviriler, r.id).run();
}

const islemler = {
  async liste({ env, simdi }) {
    const { results } = await env.DB.prepare("SELECT * FROM gunluk_resimler ORDER BY gun").all();
    return {
      bugun: bugun(simdi),
      resimler: results.map((r) => Object.assign(r, { dosya_adi: r.dosya_adi || r.gomulu, ceviriler: r.ceviriler && JSON.parse(r.ceviriler) })),
    };
  },

  /* Boş güne taslak olarak; aynı adlı resim varsa eklenmez */
  async ekle({ env, govde, simdi }) {
    const gun = gunDuzelt(govde.gun), ad = String(govde.dosya_adi || "");
    if (await env.DB.prepare("SELECT 1 FROM gunluk_resimler WHERE gun = ?").bind(gun).first()) throw new Hata("gun-dolu");
    if (await env.DB.prepare("SELECT 1 FROM gunluk_resimler WHERE dosya_adi = ?1 OR gomulu = ?1").bind(ad).first()) throw new Hata("zaten-var");
    const dosya = await dosyalariYaz(env, govde);
    // renkler sütunu artık kullanılmıyor (kart renkleri oyunda günden), zorunlu olduğu için boş dizi
    await env.DB.prepare("INSERT INTO gunluk_resimler (id, gun, durum, dosya, dosya_adi, renkler, eklenme) VALUES (?, ?, 'taslak', ?, ?, '[]', ?)")
      .bind(kimlikUret(), gun, dosya, ad, simdi).run();
  },

  /* Durum aynı kalır */
  async kaydet({ env, govde }) {
    const r = await getir(env, govde.id);
    await yaziKaydet(env, r, govde, r.durum);
  },

  /* Son yazılar da kaydedilir; erken yayın resmi erken açmaz (oyuncu günü gelince görür) */
  async yayinla({ env, govde }) {
    await yaziKaydet(env, await getir(env, govde.id), govde, "yayinda");
  },

  /* Yayındaki resim (günü gelmiş olsa da) taslağa döner */
  async kaldir({ env, govde }) {
    const r = await getir(env, govde.id);
    await env.DB.prepare("UPDATE gunluk_resimler SET durum = 'taslak' WHERE id = ?").bind(r.id).run();
  },

  /* "Çeviriler uygun": çeviriler şimdiki Türkçeye uyar sayılır */
  async uygun({ env, govde }) {
    const r = await getir(env, govde.id);
    if (!r.ceviriler) return;
    const c = JSON.parse(r.ceviriler);
    c.kaynak = { ad: r.ad, hikaye: r.hikaye };
    await env.DB.prepare("UPDATE gunluk_resimler SET ceviriler = ? WHERE id = ?").bind(JSON.stringify(c), r.id).run();
  },

  /* Yazılar dosyası (tek istek): {"<dosya adı>": {"tr": {ad, hikaye}, "en": {...}, ...}}. Eşleşen resmin dosyadaki dilleri
     harfi harfine yazılır, öteki dilleri ve durumu değişmez; çeviriler yüklenen Türkçeye uyar sayılır. */
  async yazilar({ env, govde }) {
    const gelen = govde.yazilar && typeof govde.yazilar === "object" ? govde.yazilar : {};
    const { results } = await env.DB.prepare("SELECT id, gomulu, dosya_adi, ad, hikaye, ceviriler FROM gunluk_resimler").all();
    const guncellenen = [], bulunmayan = [];
    for (const [ad, y] of Object.entries(gelen)) {
      const r = results.find((x) => (x.dosya_adi || x.gomulu) === ad);
      if (!r || !y || typeof y !== "object") { bulunmayan.push(ad); continue; }
      const tr = "tr" in y ? yazi(y.tr) : { ad: r.ad, hikaye: r.hikaye };
      const c = (r.ceviriler && JSON.parse(r.ceviriler)) || { diller: {} };
      for (const d of CEVIRI_DILLERI) if (d in y) c.diller[d] = yazi(y[d]);
      c.kaynak = tr;
      guncellenen.push(env.DB.prepare("UPDATE gunluk_resimler SET ad = ?, hikaye = ?, ceviriler = ? WHERE id = ?").bind(tr.ad, tr.hikaye, JSON.stringify(c), r.id));
    }
    if (guncellenen.length) await env.DB.batch(guncellenen);
    return { yuklenen: guncellenen.length, bulunmayan };
  },

  /* Dolu gün seçilirse iki resim yer değiştirir (her güne tek resim: önce geçici gün) */
  async gun({ env, govde }) {
    const r = await getir(env, govde.id), gun = gunDuzelt(govde.gun);
    const diger = await env.DB.prepare("SELECT id FROM gunluk_resimler WHERE gun = ?").bind(gun).first();
    const yaz = (g, id) => env.DB.prepare("UPDATE gunluk_resimler SET gun = ? WHERE id = ?").bind(g, id);
    await env.DB.batch(diger ? [yaz("#" + r.id, r.id), yaz(r.gun, diger.id), yaz(gun, r.id)] : [yaz(gun, r.id)]);
  },

  /* Gömülü resimde yok; yeni dosya kimliği, eski dosyalar silinir */
  async resim({ env, govde }) {
    const r = await getir(env, govde.id);
    if (r.gomulu) throw new Hata("gomulu");
    const dosya = await dosyalariYaz(env, govde);
    await env.DB.prepare("UPDATE gunluk_resimler SET dosya = ? WHERE id = ?").bind(dosya, r.id).run();
    await env.RESIMLER.delete(dosyalar(r.dosya));
  },

  async sil({ env, govde }) {
    const r = await getir(env, govde.id);
    if (r.gomulu) throw new Hata("gomulu");
    await env.DB.prepare("DELETE FROM gunluk_resimler WHERE id = ?").bind(r.id).run();
    await env.RESIMLER.delete(dosyalar(r.dosya));
  },
};

/* "gunluk/<işlem>": önce yönetici kontrolü */
export const ISLEMLER = Object.fromEntries(Object.entries(islemler).map(([ad, f]) => ["gunluk/" + ad, (b) => {
  if (!b.env.YONETICI || b.uid !== b.env.YONETICI) throw new Hata("yonetici-degil", 403);
  return f(b);
}]));

/* GET /resim/<dosya>-<b|k|p>.webp: girişsiz; ad değişmediği sürece dosya değişmez (uzun süreli ara bellek), canvas için CORS */
export async function resimOku(env, ad) {
  const nesne = DOSYA_ADI.test(ad) ? await env.RESIMLER.get(ad) : null;
  if (!nesne) return new Response("bulunamadi", { status: 404, headers: { "access-control-allow-origin": "*" } });
  return new Response(nesne.body, {
    headers: {
      "content-type": "image/webp",
      "cache-control": "public, max-age=31536000, immutable",
      "access-control-allow-origin": "*",
      etag: nesne.httpEtag,
    },
  });
}

/* ---------- Oyuncu (girişsiz) ---------- */

/* Basit karma: bugüne resim yoksa seçilecek geçmiş resim günün tarihine göre (gün boyunca herkese aynı) */
function karma(metin) {
  let h = 2166136261;
  for (let i = 0; i < metin.length; i++) h = Math.imul(h ^ metin.charCodeAt(i), 16777619);
  return h >>> 0;
}

let galeriBellek = null;   // {gun, bitis, veri}: liste 1 dakika bellekte

/* GET galeri: yayındaki ve günü gelmiş resimler, yeniden eskiye (yazılar yok; kart renkleri oyunda günden); bugünün tarihi ve bugünün resminin id'si */
export async function galeri({ env, simdi }) {
  const gun = bugun(simdi);
  if (galeriBellek && galeriBellek.gun === gun && simdi < galeriBellek.bitis) return galeriBellek.veri;
  const { results } = await env.DB.prepare("SELECT id, gun, gomulu, dosya FROM gunluk_resimler WHERE durum = 'yayinda' AND gun <= ? ORDER BY gun DESC")
    .bind(gun).all();
  const resimler = results.map((r) => Object.assign({ id: r.id, gun: r.gun }, r.gomulu ? { gomulu: r.gomulu } : { dosya: r.dosya }));
  let b = resimler.find((r) => r.gun === gun);
  if (!b && resimler.length) b = resimler.reduce((a, r) => (karma(gun + r.id) < karma(gun + a.id) ? r : a));
  const veri = { bugun: gun, bugunId: b ? b.id : null, resimler };
  galeriBellek = { gun, bitis: simdi + 60000, veri };
  return veri;
}

/* Yalnız yayında ve günü gelmiş resim (yoksa "bulunamadi") */
async function acikResim(env, id, simdi, sutunlar) {
  const r = await env.DB.prepare("SELECT " + sutunlar + " FROM gunluk_resimler WHERE id = ? AND durum = 'yayinda' AND gun <= ?")
    .bind(String(id || ""), bugun(simdi)).first();
  if (!r) throw new Hata("bulunamadi", 404);
  return r;
}
const resimOdasi = (env, id) => env.RESIM_ODASI.get(env.RESIM_ODASI.idFromName(id));

/* GET galeri/yazi?id=&dil=: resmin o dildeki adı ve hikâyesi (o dilde yoksa boş, Türkçesi dönmez), beğeni ve yorum sayısı
   (alınamazsa yalnız yazı) */
export async function galeriYazi({ env, govde, simdi }) {
  const r = await acikResim(env, govde.id, simdi, "id, ad, hikaye, ceviriler");
  const c = govde.dil === "tr" ? r : (r.ceviriler && JSON.parse(r.ceviriler).diller[govde.dil]) || {};
  let sayilar = {};
  try { sayilar = await resimOdasi(env, r.id).sayilar(); } catch (e) {}
  return Object.assign({ ad: c.ad || "", hikaye: c.hikaye || "" }, sayilar);
}

/* POST galeri/begen {id, begendi}: beğeni durumu açıkça gelir; cevapta durum ve güncel sayılar */
export async function begen({ env, uid, govde, simdi }) {
  const r = await acikResim(env, govde.id, simdi, "id");
  return resimOdasi(env, r.id).begen(uid, govde.begendi === true);
}

/* Yorumlar: anlık bağlantı (resim=<id>); üye olan herkes okur ve yazar */
export async function yorumBaglan(istek, env, uid) {
  try { await acikResim(env, new URL(istek.url).searchParams.get("resim"), Date.now(), "id"); } catch (e) { return new Response("bulunamadi", { status: 404 }); }
  const basliklar = await sohbetBasliklari(env, uid);
  if (!basliklar) return new Response("profil-yok", { status: 404 });
  return resimOdasi(env, new URL(istek.url).searchParams.get("resim")).fetch(new Request(istek.url, { headers: basliklar }));
}
