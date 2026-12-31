/* Konfeti sunucusu (Cloudflare Worker) */

import { kimlikDogrula } from "./auth.js";
import { Hata } from "./ortak.js";
import * as profil from "./profil.js";
import * as arkadas from "./arkadas.js";
import * as oyun from "./oyun.js";
import * as duello from "./duello.js";
import { temizle } from "./temizlik.js";
import { cevir } from "./ceviri.js";
import { avatarDene } from "./avatar.js";
import * as gunluk from "./gunluk.js";
import * as yonetim from "./yonetim.js";

export { OyunOdasi } from "./oyunOdasi.js";
export { KullaniciOdasi } from "./kullaniciOdasi.js";
export { DuelloOdasi } from "./duelloOdasi.js";
export { ResimOdasi } from "./resimOdasi.js";

const ISLEMLER = {
  "profil/getir": profil.getir,
  "profil/olustur": profil.olustur,
  "profil/avatar": profil.avatarDegistir,
  "profil/ad": profil.adDegistir,
  "profil/duello-acik": profil.duelloAcikDegistir,
  "profil/oyun-dili": profil.oyunDiliDegistir,
  "profil/bildirim": profil.bildirimAyari,
  "profil/sil": profil.sil,
  "profil/sikayet": profil.sikayet,
  "kullanici/getir": profil.kullaniciGetir,
  "arkadas/liste": arkadas.liste,
  "arkadas/istek": arkadas.istekGonder,
  "arkadas/cevap": arkadas.cevapla,
  "arkadas/sil": arkadas.sil,
  "arkadas/engelle": arkadas.engelle,
  "arkadas/engelliler": arkadas.engelliler,
  "acilis": oyun.acilis,
  "oyun/detay": oyun.detay,
  "oyun/gizle": oyun.gizle,
  "oyun/cevap": oyun.daveteCevap,
  "duello/istek": duello.istek,
  "duello/cevap": duello.cevap,
  "duello/rastgele": duello.rastgele,
  "duello/basla": duello.basla,
  "duello/bitir": duello.bitir,
  "duello/cik": duello.cik,
  "duello/gizle": duello.gizle,
  "tur/basla": oyun.turBasla,
  "tur/duraklat": oyun.turDuraklat,
  "tur/bitir": oyun.turBitir,
  "turnuva/ac": oyun.kisiselAc,
  "turnuva/davet": oyun.davetEt,
  "turnuva/sayfa": oyun.sayfa,
  "turnuva/gecmis": oyun.gecmis,
  "duello/acik-oyuncular": oyun.acikOyuncular,
  "cevir": cevir,
  "avatar/deneme": avatarDene,
  ...gunluk.ISLEMLER,
  ...yonetim.ISLEMLER,
  "galeri/begen": gunluk.begen,
};

// Girişsiz GET işlemleri (misafir de kullanır): sorgudaki değerler govde olarak gelir
const ACIK_ISLEMLER = {
  "galeri": gunluk.galeri,
  "galeri/yazi": gunluk.galeriYazi,
};

function cors(env) {
  return {
    "Access-Control-Allow-Origin": env.IZINLI_ADRES || "*",
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
}

function yanit(env, veri, durum) {
  return new Response(JSON.stringify(veri), {
    status: durum || 200,
    headers: Object.assign({ "content-type": "application/json; charset=utf-8" }, cors(env)),
  });
}

/* Cloudflare hız sınırı (kullanıcı kimliğine göre); sınır tanımlı değilse geçer */
async function sinirIcinde(sinir, anahtar) {
  if (!sinir) return true;
  const { success } = await sinir.limit({ key: anahtar });
  return success;
}

export default {
  async fetch(istek, env, ctx) {
    if (istek.method === "OPTIONS") return new Response(null, { headers: cors(env) });

    const yol = new URL(istek.url).pathname.replace(/^\/api\//, "");

    // Sürüm kontrolü: girişsiz; telefon bundan eski sürümse güncelleme ister
    if (yol === "surum") return yanit(env, { enDusuk: Number(env.EN_DUSUK_SURUM || 1) });

    // Anlık bağlantı: tarayıcı bu bağlantıda başlık gönderemediği için giriş belgesi adreste gelir
    if (yol === "baglan" && istek.headers.get("upgrade") === "websocket") {
      const belge = new URL(istek.url).searchParams.get("belge") || "";
      const kim = await kimlikDogrula(new Request(istek.url, { headers: { authorization: "Bearer " + belge } }), env);
      if (!kim) return new Response("giris-gerekli", { status: 401 });
      if (new URL(istek.url).searchParams.get("resim")) return gunluk.yorumBaglan(istek, env, kim.uid);
      if (new URL(istek.url).searchParams.get("duello")) {
        if (!(await sinirIcinde(env.GENEL_SINIR, kim.uid))) return new Response("cok-hizli", { status: 429 });
        return duello.baglan(istek, env, kim.uid);
      }
      return oyun.baglan(istek, env, kim.uid);
    }

    // Gizli Tablo günlük resimlerinin dosyaları: girişsiz; hem /resim/... hem /api/resim/...
    if (istek.method === "GET" && /^\/?resim\//.test(yol)) return gunluk.resimOku(env, yol.replace(/^\/?resim\//, ""));

    const acik = istek.method === "GET" && ACIK_ISLEMLER[yol];
    const islem = acik || ISLEMLER[yol];
    if (!islem || (!acik && istek.method !== "POST")) return yanit(env, { hata: "bulunamadi" }, 404);

    const kim = acik ? null : await kimlikDogrula(istek, env);
    if (!acik && !kim) return yanit(env, { hata: "giris-gerekli" }, 401);
    const uid = kim && kim.uid;

    // Kötüye kullanıma karşı (yalnız düello işlemleri): 60 sn'de 60 istek, 60 sn'de 10 düello isteği
    if (yol.startsWith("duello/")) {
      if (!(await sinirIcinde(env.GENEL_SINIR, uid)) || (yol === "duello/istek" && !(await sinirIcinde(env.DAVET_SINIRI, uid)))) {
        return yanit(env, { hata: "cok-hizli" }, 429);
      }
    }

    // Resim yükleme (panel) form olarak gelir: dosyalar ve alanlar; öteki istekler JSON
    let govde = acik ? Object.fromEntries(new URL(istek.url).searchParams) : {};
    if (!acik) try {
      govde = (istek.headers.get("content-type") || "").startsWith("multipart/form-data") ? Object.fromEntries(await istek.formData()) : await istek.json();
    } catch (e) {}

    try {
      const sonuc = await islem({ env, uid, govde, simdi: Date.now(), arka: (is) => ctx.waitUntil(is), firebaseIle: !!(kim && kim.firebase) });
      return yanit(env, Object.assign({ tamam: true }, sonuc || {}));
    } catch (e) {
      if (e instanceof Hata) return yanit(env, { hata: e.message }, e.durum);
      console.error(yol, e);
      return yanit(env, { hata: "sunucu-hatasi" }, 500);
    }
  },

  /* Gece 03:07 temizlik ve düello listesi; saatte bir süresi dolan rastgele eşleşme istekleri */
  async scheduled(olay, env, ctx) {
    ctx.waitUntil(olay.cron === "0 * * * *" ? duello.rastgeleSuresiDolanlar(env) : temizle(env));
  },
};
