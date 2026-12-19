/* Kullanıcı odası: her oyuncunun oyun listesi, sınır sayaçları ve bulduğu kelimeler.
   Turnuvalar "liste" ve "giden" kayıtlarında; düellolar tek satırda ("d", aşağıda).
   Oyunların asıl bilgisi oyun ve düello odalarındadır. */

import { DurableObject } from "cloudflare:workers";
import { GUN } from "./ortak.js";
import { FORMATLAR, DAVET_SURESI, duelloBildirimi } from "./duelloOdasi.js";

const EN_FAZLA_BITEN = 20;
const EN_FAZLA_DEVAM_EDEN = 20;
const EN_FAZLA_GIDEN_DAVET = 50;
const EN_FAZLA_GELEN_DAVET = 100;
const PARCA = 8000; // bir kayıtta en fazla kaç kelime
const DUELLO_ISTEK_GORUNUR = 7 * GUN;   // cevaplanan ya da düşen istek bitişten sonra 7 gün görünür
const DUELLO_SAKLAMA = 90 * GUN;
const BILDIRIM_ARASI = 10 * 60000;      // aynı düellodan 10 dakikada en fazla 1 bildirim

/* Liste kaydı: { kind, durum, surum, bitis, bitti, bittiZaman, davetEden }
   durum: 'katildi' | 'davetli' | 'bekliyor' (düello daveti gönderdim, cevap bekliyorum)
   Giden davet kaydı (İstekler sekmesi): { oyunId, kind, hedef, durum: 'bekliyor'|'kabul'|'red', zaman, bitis }
   Cevaplanan ya da süresi dolan davetler bitişten 7 gün sonra silinir. */

function bittiMi(k, simdi) {
  return k.bitti || (k.bitis && k.bitis < simdi);
}

export class KullaniciOdasi extends DurableObject {

  async yukle() {
    if (!this.liste) {
      this.liste = (await this.ctx.storage.get("liste")) || {};
      this.giden = (await this.ctx.storage.get("giden")) || {};
      // Eski düzendeki düellolar silinir (düellolar artık "d" satırında); bir kez yapılır
      const eski = Object.keys(this.liste).filter((id) => this.liste[id].kind === "duello");
      const eskiGiden = Object.keys(this.giden).filter((k) => this.giden[k].kind === "duello");
      eski.forEach((id) => delete this.liste[id]);
      eskiGiden.forEach((k) => delete this.giden[k]);
      if (eski.length) await this.kaydet();
      if (eskiGiden.length) await this.gidenKaydet();
    }
    return this.liste;
  }

  async kaydet() {
    await this.ctx.storage.put("liste", this.liste);
  }

  async gidenKaydet() {
    await this.ctx.storage.put("giden", this.giden);
  }

  gidenBekleyen(simdi) {
    return Object.values(this.giden).filter((d) => d.durum === "bekliyor" && d.bitis > simdi).length;
  }

  /* Giden davet (düello ya da turnuva): en fazla 50 cevapsız */
  async gidenEkle(kayit, simdi) {
    await this.ayikla(simdi);
    if (this.gidenBekleyen(simdi) >= EN_FAZLA_GIDEN_DAVET) return { hata: "giden-davet-siniri" };
    this.giden[kayit.oyunId + ":" + kayit.hedef] = Object.assign({ durum: "bekliyor", zaman: simdi }, kayit);
    await this.gidenKaydet();
    return { tamam: true };
  }

  async gidenSil(oyunId, hedef) {
    await this.yukle();
    if (!this.giden[oyunId + ":" + hedef]) return;
    delete this.giden[oyunId + ":" + hedef];
    await this.gidenKaydet();
  }

  /* Oyun odası davetin cevabını bildirir */
  async gidenSonuc(oyunId, hedef, durum) {
    await this.yukle();
    const d = this.giden[oyunId + ":" + hedef];
    if (!d || d.durum !== "bekliyor") return;
    d.durum = durum;
    await this.gidenKaydet();
  }

  /* Biten oyunlardan yalnızca son 20'si kalır; cevaplanmadan süresi dolan davetler düşer */
  async ayikla(simdi) {
    const l = await this.yukle();
    let degisti = false;
    for (const [id, k] of Object.entries(l)) {
      // Cevaplanmadan süresi dolan gelen davetler listeden düşer
      if (k.durum === "davetli" && bittiMi(k, simdi)) { delete l[id]; degisti = true; }
    }
    const bitenler = Object.entries(l)
      .filter(([, k]) => k.kind !== "gunluk" && k.kind !== "haftalik" && bittiMi(k, simdi))
      .sort((x, y) => (y[1].bittiZaman || y[1].bitis) - (x[1].bittiZaman || x[1].bitis));
    for (const [id] of bitenler.slice(EN_FAZLA_BITEN)) { delete l[id]; degisti = true; this.dustu(id); }
    // Biten günlük turnuva 1 gün (dünün turnuvası), haftalık 1 hafta (geçen haftanın turnuvası) listede kalır
    for (const [id, k] of Object.entries(l)) {
      const sure = k.kind === "gunluk" ? 1 : k.kind === "haftalik" ? 7 : 0;
      if (sure && k.bitis + sure * 86400000 < simdi) { delete l[id]; degisti = true; }
    }
    if (degisti) await this.kaydet();
    let gidenDegisti = false;
    for (const [k, d] of Object.entries(this.giden)) {
      if (d.bitis + 7 * 86400000 < simdi) { delete this.giden[k]; gidenDegisti = true; }
    }
    if (gidenDegisti) await this.gidenKaydet();
    return l;
  }

  /* Biten oyun listemden düştü: oyun odasına haber (iki oyuncunun da listesinden düşen oyun silinir).
     Haber ulaşmazsa oyun odası 3 ay dolunca kendini yine siler. */
  dustu(id) {
    const uid = this.ctx.id.name || this.sahip;
    if (!uid) return;
    this.ctx.waitUntil(this.env.OYUN_ODASI.get(this.env.OYUN_ODASI.idFromName(id)).listedenDustu({ uid }).catch(() => {}));
  }

  async getir(simdi, uid) {
    // Oda kimin olduğunu bilsin (oyun odasına haber verirken gerekir)
    if (uid && !this.sahip) {
      this.sahip = (await this.ctx.storage.get("sahip")) || uid;
      await this.ctx.storage.put("sahip", uid);
    }
    return { liste: await this.ayikla(simdi), giden: Object.values(this.giden) };
  }

  /* sinirlar: { devam, gelen, ayniKisi } — hangileri kontrol edilecek */
  async kontrol(kayit, sinirlar, simdi) {
    const l = await this.ayikla(simdi);
    const aktif = Object.values(l).filter((k) => !bittiMi(k, simdi) && k.kind === "turnuva");
    if (sinirlar) {
      if (sinirlar.devam && aktif.filter((k) => k.durum === "katildi" || k.durum === "bekliyor").length >= EN_FAZLA_DEVAM_EDEN) return { hata: "devam-eden-siniri" };
      if (sinirlar.gelen && aktif.filter((k) => k.durum === "davetli").length >= EN_FAZLA_GELEN_DAVET) return { hata: "karsi-davet-siniri" };
      if (sinirlar.ayniKisi && aktif.some((k) => k.durum === "davetli" && k.kind === kayit.kind && k.davetEden === kayit.davetEden)) return { hata: "zaten-davet-var" };
    }
    return { tamam: true };
  }

  async ekle(id, kayit, sinirlar, simdi) {
    const k = await this.kontrol(kayit, sinirlar, simdi);
    if (k.hata) return k;
    const l = this.liste;
    if (l[id]) return { hata: "zaten-var" };
    l[id] = kayit;
    await this.kaydet();
    return { tamam: true };
  }

  /* Oyun odası haber verir; sırasız gelen eski haber yok sayılır */
  async guncelle(id, bilgi) {
    const l = await this.yukle();
    const k = l[id];
    if (!k) return;
    if (bilgi.surum !== undefined && bilgi.surum < (k.surum || 0)) return;
    Object.assign(k, bilgi);
    await this.kaydet();
  }

  async cikar(id) {
    const l = await this.yukle();
    if (!l[id]) return;
    delete l[id];
    await this.kaydet();
  }

  /* Oyuncu kendi listesinden biten oyunu siler */
  async gizle(id, simdi) {
    const l = await this.yukle();
    if (!l[id] || !bittiMi(l[id], simdi)) return { hata: "oyun-bitmedi" };
    delete l[id];
    await this.kaydet();
    this.dustu(id);
    return { tamam: true };
  }

  /* Bulunan kelimeler: yeni olanlar eklenir, toplam sayı döner */
  async kelimeEkle(kelimeler) {
    if (!this.kelimeler) {
      this.kelimeler = new Set();
      const parcalar = [...(await this.ctx.storage.list({ prefix: "k:" })).entries()]
        .sort((x, y) => Number(x[0].slice(2)) - Number(y[0].slice(2)));
      for (const [, p] of parcalar) for (const w of p.split(",")) if (w) this.kelimeler.add(w);
    }
    const yeni = kelimeler.filter((w) => !this.kelimeler.has(w));
    if (yeni.length) {
      yeni.forEach((w) => this.kelimeler.add(w));
      // Yalnızca son parça yeniden yazılır
      const hepsi = [...this.kelimeler];
      const son = Math.floor((hepsi.length - 1) / PARCA);
      const ilkDegisen = Math.floor((hepsi.length - yeni.length) / PARCA);
      for (let i = ilkDegisen; i <= son; i++) await this.ctx.storage.put("k:" + i, hepsi.slice(i * PARCA, (i + 1) * PARCA).join(","));
    }
    return this.kelimeler.size;
  }

  /* Hesap silme: turnuva numaraları verilir, oda temizlenir.
     Düellolar kendiliğinden kapanır: davetler düşer, süren düello süresi dolunca sonuçlanır. */
  async sil() {
    const l = await this.yukle();
    const idler = Object.keys(l);
    await this.ctx.storage.deleteAll();
    this.liste = {};
    this.giden = {};
    this.d = null;
    this.kelimeler = null;
    return idler;
  }

  /* ---------- Düellolar: tek satır ("d") ----------
     Kayıt: { r: rakip uid, f: biçim, d: durum, z: zaman, b: bitiş (davet ya da düello), gs: düello odasının sürümü,
              rd: rakibin bitirdiği oyun sayısı, rp: {oyun: rakibin puanı} (yalnız benim de bitirdiğim oyunlar),
              sm: son mesaj zamanı, nz: son bildirim zamanı, s: sonuç, bz: bitiş zamanı }
     durum: gelen | giden | red | dustu | suruyor | bitti | doldu (kimse oynamadan süresi doldu)
     Bekleyen rastgele eşleşme isteği "rastgele" anahtarında durur (durum: rastgele, f: 1 | 3 | 0 = herhangi);
     20 düello sınırına sayılır, aynı anda en fazla 1 tane olur.
     Sınırlar kayıtlar sayılarak kontrol edilir. Eskiyen kayıtlar ayrı silme işiyle değil, bir sonraki yazmada atılır. */

  async dYukle() {
    if (!this.d) this.d = (await this.ctx.storage.get("d")) || { k: {} };
    return this.d.k;
  }

  async dKaydet(simdi) {
    const k = this.d.k;
    for (const [id, e] of Object.entries(k)) {
      if (e.d === "gelen" && e.b < simdi) delete k[id];
      else if ((e.d === "giden" || e.d === "red" || e.d === "dustu") && e.b + DUELLO_ISTEK_GORUNUR < simdi) delete k[id];
      else if ((e.d === "bitti" || e.d === "doldu") && e.bz + DUELLO_SAKLAMA < simdi) delete k[id];
      else if (e.d === "rastgele" && e.b < simdi) delete k[id];
    }
    const biten = Object.entries(k).filter(([, e]) => e.d === "bitti" || e.d === "doldu").sort((x, y) => y[1].bz - x[1].bz);
    for (const [id] of biten.slice(EN_FAZLA_BITEN)) delete k[id];
    await this.ctx.storage.put("d", this.d);
  }

  dSay(k, simdi, f) {
    return Object.values(k).filter((e) => f(e) && e.b > simdi).length;
  }

  dDevamDolu(k, simdi) {
    return Object.values(k).filter((e) => e.d === "suruyor" || (e.d === "rastgele" && e.b > simdi)).length >= EN_FAZLA_DEVAM_EDEN;
  }

  /* Telefona giden liste (okuma; yazma yok) */
  async duelloListesi(simdi) {
    const k = await this.dYukle();
    return Object.entries(k)
      .filter(([, e]) => !(e.d === "gelen" && e.b < simdi))
      .map(([id, e]) => Object.assign({ id }, e, { d: e.d === "giden" && e.b < simdi ? "dustu" : e.d }));
  }

  async duelloBilgisi(id) {
    const k = await this.dYukle();
    return k[id] || null;
  }

  /* Gönderen: 50 cevapsız istek, aynı kişiye aynı anda 1 istek */
  async duelloIstekGonder(id, r, f, simdi) {
    const k = await this.dYukle();
    if (this.dSay(k, simdi, (e) => e.d === "giden") >= EN_FAZLA_GIDEN_DAVET) return { hata: "giden-davet-siniri" };
    if (Object.values(k).some((e) => e.r === r && (e.d === "giden" || e.d === "gelen") && e.b > simdi)) return { hata: "zaten-davet-var" };
    k[id] = { r, f, d: "giden", z: simdi, b: simdi + DAVET_SURESI };
    await this.dKaydet(simdi);
    return { tamam: true };
  }

  /* Alıcı: 100 cevapsız gelen istek, aynı kişiden aynı anda 1 istek */
  async duelloIstekAl(id, r, f, simdi) {
    const k = await this.dYukle();
    if (this.dSay(k, simdi, (e) => e.d === "gelen") >= EN_FAZLA_GELEN_DAVET) return { hata: "karsi-davet-siniri" };
    if (Object.values(k).some((e) => e.r === r && (e.d === "giden" || e.d === "gelen") && e.b > simdi)) return { hata: "zaten-davet-var" };
    k[id] = { r, f, d: "gelen", z: simdi, b: simdi + DAVET_SURESI };
    await this.dKaydet(simdi);
    return { tamam: true };
  }

  async duelloIstekDustu(id, simdi) {
    const k = await this.dYukle();
    if (!k[id] || k[id].d !== "giden") return;
    k[id].d = "dustu";
    await this.dKaydet(simdi);
  }

  /* Kabul eden: kendi 20 düello sınırına bakar, düello başlar */
  async duelloKabul(id, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || e.d !== "gelen" || e.b < simdi) return { hata: "davet-yok", durum: 404 };
    if (this.dDevamDolu(k, simdi)) return { hata: "devam-eden-siniri" };
    Object.assign(e, { d: "suruyor", z: simdi, b: simdi + FORMATLAR[e.f].sure });
    await this.dKaydet(simdi);
    return { r: e.r, f: e.f, z: e.z, b: e.b };
  }

  /* Gönderen: daveti kabul edildi; kendi sınırı dolmuşsa davet düşer */
  async duelloKabulEdildi(id, z, b, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || e.d !== "giden") return { hata: "davet-yok" };
    if (this.dDevamDolu(k, simdi)) {
      e.d = "dustu";
      await this.dKaydet(simdi);
      return { hata: "davet-yok" };
    }
    Object.assign(e, { d: "suruyor", z, b });
    await this.dKaydet(simdi);
    return { tamam: true };
  }

  /* Gönderen tarafı tutmadıysa kabul geri alınır (davet listeden çıkar) */
  async duelloKabulGeriAl(id, simdi) {
    const k = await this.dYukle();
    if (!k[id]) return;
    delete k[id];
    await this.dKaydet(simdi);
  }

  async duelloReddet(id, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || e.d !== "gelen") return { hata: "davet-yok", durum: 404 };
    delete k[id];
    await this.dKaydet(simdi);
    return { r: e.r };
  }

  async duelloReddedildi(id, simdi) {
    const k = await this.dYukle();
    if (!k[id] || k[id].d !== "giden") return;
    k[id].d = "red";
    await this.dKaydet(simdi);
  }

  /* Davetsiz başlayan düello (bilgisayar ya da rastgele rakip) */
  async duelloEkle(id, r, f, simdi) {
    const k = await this.dYukle();
    if (this.dDevamDolu(k, simdi)) return { hata: "devam-eden-siniri" };
    k[id] = { r, f, d: "suruyor", z: simdi, b: simdi + FORMATLAR[f].sure };
    await this.dKaydet(simdi);
    return { tamam: true, z: simdi, b: k[id].b };
  }

  /* Kabulü bu listeye yazılamamış düello ("giden" kaldı): rakibin oyun bilgisi gelince düzelir */
  kabulDuzelt(e, bilgi) {
    if (e.d === "giden" || e.d === "dustu") Object.assign(e, { d: "suruyor", z: bilgi.z, b: bilgi.b });
  }

  /* Rastgele eşleşme isteği bekler (24 saat) */
  async rastgeleBekle(bicim, sure, simdi) {
    const k = await this.dYukle();
    if (k.rastgele && k.rastgele.b > simdi) return { hata: "zaten-bekliyor" };
    if (this.dDevamDolu(k, simdi)) return { hata: "devam-eden-siniri" };
    k.rastgele = { d: "rastgele", f: bicim, z: simdi, b: simdi + sure };
    await this.dKaydet(simdi);
    return { tamam: true };
  }

  /* Bekleyen rastgele istek iptal edildi ya da süresi doldu */
  async rastgeleBitti(simdi) {
    const k = await this.dYukle();
    if (!k.rastgele) return;
    delete k.rastgele;
    await this.dKaydet(simdi);
  }

  /* Bekleyen rastgele istek eşleşti: istek düelloya dönüşür (bekleyen istek sınıra zaten sayılıyordu) */
  async rastgeleEslesti(id, r, f, simdi) {
    const k = await this.dYukle();
    delete k.rastgele;
    k[id] = { r, f, d: "suruyor", z: simdi, b: simdi + FORMATLAR[f].sure };
    await this.dKaydet(simdi);
    return { tamam: true };
  }

  /* Düello odasından: rakip oynadı. Aynı düellodan 10 dakikada en fazla 1 bildirim (bilgi aynı kayıtta) */
  async duelloHaber(id, bilgi, uid, rakipAd, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e) return;
    this.kabulDuzelt(e, bilgi);
    if (e.d !== "suruyor" || bilgi.gs <= (e.gs || 0)) return;
    Object.assign(e, { gs: bilgi.gs, rd: bilgi.rd, rp: bilgi.rp });
    const bildir = this.bildirimZamaniGeldi(e, simdi);
    await this.dKaydet(simdi);
    if (bildir) this.ctx.waitUntil(duelloBildirimi(this.env, uid, "oyun", rakipAd));
  }

  /* Düello bitti: sonuç yazılır, bulunan kelimeler eklenir. Daha önce yazıldıysa null döner. */
  async duelloBitti(id, bilgi, uid, rakipAd, bildir, kelimeler, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || e.d === "bitti") return null;
    this.kabulDuzelt(e, bilgi);
    Object.assign(e, { d: "bitti", gs: bilgi.gs, rd: bilgi.rd, rp: bilgi.rp, s: bilgi.s, bz: bilgi.bz });
    const gonder = bildir && rakipAd && this.bildirimZamaniGeldi(e, simdi);
    await this.dKaydet(simdi);
    if (gonder) this.ctx.waitUntil(duelloBildirimi(this.env, uid, "oyun", rakipAd));
    return this.kelimeEkle(kelimeler);
  }

  /* Kimse oynamadan süresi doldu: istatistiğe sayılmaz */
  async duelloDoldu(id, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || e.d !== "suruyor") return;
    Object.assign(e, { d: "doldu", bz: simdi });
    await this.dKaydet(simdi);
  }

  /* Düello odasından: rakip mesaj gönderdi (ben sohbette değilim) */
  async duelloMesaj(id, uid, ad, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e) return;
    e.sm = simdi;
    const bildir = this.bildirimZamaniGeldi(e, simdi);
    await this.dKaydet(simdi);
    if (bildir) this.ctx.waitUntil(duelloBildirimi(this.env, uid, "mesaj", ad));
  }

  bildirimZamaniGeldi(e, simdi) {
    if (e.nz && simdi - e.nz < BILDIRIM_ARASI) return false;
    e.nz = simdi;
    return true;
  }

  /* Oyuncu biten düelloyu ya da sonuçlanmış isteği kendi listesinden siler */
  async duelloGizle(id, simdi) {
    const k = await this.dYukle();
    const e = k[id];
    if (!e || ["gelen", "giden", "suruyor"].includes(e.d) && !(e.d === "giden" && e.b < simdi)) return { hata: "oyun-bitmedi" };
    delete k[id];
    await this.dKaydet(simdi);
    return { tamam: true };
  }

}
