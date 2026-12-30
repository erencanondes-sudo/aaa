/* Gizli Tablo günlük resimleri (tablo gunluk_resimler, dosyalar R2'de). Yönetici işlemleri panel.html'den gelir ve yalnız
   uid'si YONETICI gizli değişkenine eşit kullanıcıya açıktır (tanımlı değilse kimseye). Oyuncu bir resmi yalnız "yayinda"
   ve günü gelmişse görür; bu dosyada oyuncuya resim bilgisi döndüren işlem yok (oyundaki galeri sonraki iş).
   Dosyalar girişsiz okunur (resimOku); adlarındaki rastgele kimlik yalnız yöneticiye döner. */
import { Hata, kimlikUret } from "./ortak.js";
import { DILLER } from "../../shared/oyun.js";

const PARCALAR = ["b", "k", "p"];   // büyük (1050×840), küçük, puslu
const DOSYA_ADI = /^[a-z0-9]{16}-[bkp]\.webp$/;
const CEVIRI_DILLERI = Object.keys(DILLER).filter((d) => d !== "tr");

/* Türkiye günü (UTC+3): YYYY-MM-DD */
function bugun(simdi) {
  return new Date(simdi + 3 * 3600000).toISOString().slice(0, 10);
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

/* Panelin hazırladığı üç webp dosyası (form alanları b, k, p) ve 3 renk R2'ye yazılır; yeni dosya kimliği döner */
async function dosyalariYaz(env, govde) {
  let renkler;
  try { renkler = JSON.parse(govde.renkler); } catch (e) {}
  if (!Array.isArray(renkler) || renkler.length !== 3 || !renkler.every((r) => /^#[0-9a-f]{6}$/.test(r))) throw new Hata("renk-gecersiz");
  if (!PARCALAR.every((p) => govde[p] instanceof Blob && govde[p].size)) throw new Hata("resim-gecersiz");
  const dosya = kimlikUret();
  await Promise.all(PARCALAR.map((p, i) => env.RESIMLER.put(dosyalar(dosya)[i], govde[p], { httpMetadata: { contentType: "image/webp" } })));
  return { dosya, renkler: JSON.stringify(renkler) };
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
      resimler: results.map((r) => Object.assign(r, { dosya_adi: r.dosya_adi || r.gomulu, renkler: JSON.parse(r.renkler), ceviriler: r.ceviriler && JSON.parse(r.ceviriler) })),
    };
  },

  /* Boş güne taslak olarak; aynı adlı resim varsa eklenmez */
  async ekle({ env, govde, simdi }) {
    const gun = gunDuzelt(govde.gun), ad = String(govde.dosya_adi || "");
    if (await env.DB.prepare("SELECT 1 FROM gunluk_resimler WHERE gun = ?").bind(gun).first()) throw new Hata("gun-dolu");
    if (await env.DB.prepare("SELECT 1 FROM gunluk_resimler WHERE dosya_adi = ?1 OR gomulu = ?1").bind(ad).first()) throw new Hata("zaten-var");
    const { dosya, renkler } = await dosyalariYaz(env, govde);
    await env.DB.prepare("INSERT INTO gunluk_resimler (id, gun, durum, dosya, dosya_adi, renkler, eklenme) VALUES (?, ?, 'taslak', ?, ?, ?, ?)")
      .bind(kimlikUret(), gun, dosya, ad, renkler, simdi).run();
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
    const { dosya, renkler } = await dosyalariYaz(env, govde);
    await env.DB.prepare("UPDATE gunluk_resimler SET dosya = ?, renkler = ? WHERE id = ?").bind(dosya, renkler, r.id).run();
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
