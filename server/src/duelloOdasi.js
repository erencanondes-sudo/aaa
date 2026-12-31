/* Düello odası: her düelloya 1 oda. Oda, düellonun ilk oyunu başlatılınca kurulur (davette ve kabulde kurulmaz).
   Kayıtlar:
   "o": düello bilgisi (oyuncular, biçim, oyunların tohumları, başlama zamanları, sonuçlar)
   "m:<sıra numarası>": her mesaj ayrı satır (düello başına en fazla 1.000 mesaj; oyuncuya son 100'ü gider).
   1 numaralı mesaj iki oyuncunun numarasını da taşır (oda kurulmadan önce kimin üye olduğu buradan bilinir).
   Telefona hiçbir kayıt olduğu gibi gitmez: rakibin puanı ve kelimeleri iki taraf o oyunu bitirene kadar,
   tohum da yalnız oyuncu o oyunu başlatınca gönderilir.
   Düello bitince 3 ay sonrasına tek alarm kurulur, oda kendini siler. Başka alarm yoktur. */

import { DurableObject } from "cloudflare:workers";
import { GUN, cift } from "./ortak.js";
import { bildirimGonder } from "./bildirim.js";
import { yeniTohum, TUR_SURESI, KALAN_SANIYE_PUANI } from "../../shared/oyun.js";
import { GORUNEN_MESAJ, baglantiKur, gorebilir, disMesaj, metinDuzelt, yazilabilir, yayinla, ceviriIstegi, sohbetIslemi, sohbetYonet } from "./sohbet.js";

export const BILGISAYAR = "bilgisayar";
const BILGISAYAR_PUANI = 1000;   // bilgisayarın her oyundaki puanı (şimdilik sabit)

/* Düello biçimleri: oyun sayısı, her oyunun modu, oyunlar her gece birer birer mi açılır, süre (eşleşme ya da kabulden itibaren).
   Arkadaş, bilgisayar ve rastgele düellolarda aynı. Kelime Serüveni düellosu (5 oyun, 72 saat) sonra eklenecek. */
export const FORMATLAR = {
  1: { n: 1, modlar: ["cetrefilli"], gunluk: false, sure: GUN },
  3: { n: 3, modlar: ["cetrefilli", "cetrefilli", "cetrefilli"], gunluk: false, sure: 2 * GUN },
};

export const DAVET_SURESI = 7 * GUN;
export const TURKIYE = 3 * 3600000;
const SAKLAMA = 90 * GUN;
const EN_FAZLA_MESAJ = 1000;     // düello başına mesaj sınırı (dolunca yeni mesaj kabul edilmez)
const MESAJ_PENCERESI = 10000;   // 10 saniyede en fazla 5 mesaj
const MESAJ_SINIRI = 5;
const PAY = 5000;                // ağ gecikmesi için süre payı
const EN_YUKSEK_PUAN = 10000;

/* Zorluk: şimdilik kolay ve orta daha sık (oyunların %80'i 0–60, %20'si 60–100) */
function zorlukCek() {
  const r = Math.random();
  return r < 0.8 ? Math.floor(Math.random() * 61) : 60 + Math.floor(Math.random() * 41);
}

function kelimeleriDuzelt(liste) {
  return (Array.isArray(liste) ? liste : []).slice(0, 300).map((k) => String(k).slice(0, 8)).filter((k) => k.length >= 2);
}

function harfleriDuzelt(liste) {
  return (Array.isArray(liste) ? liste : []).slice(0, 8).map((h) => String(h).slice(0, 1)).filter(Boolean);
}

function puanDuzelt(p) {
  return Math.max(0, Math.min(EN_YUKSEK_PUAN, Math.round(Number(p) || 0)));
}

function gecen(t, simdi) {
  return (t.durdu || simdi) - t.basladi - t.durmaMs;
}

function kalanSaniye(t, simdi) {
  return Math.max(0, TUR_SURESI - Math.floor(gecen(t, simdi) / 1000));
}

/* Açık oyun sayısı: "her gün bir oyun" biçiminde oyunlar her gece 00:00'da (Türkiye saati) açılır,
   son gün kalan bütün oyunlar açılır */
function acikOyunSayisi(o, simdi) {
  if (!o.f.gunluk) return o.f.n;
  const gun = Math.floor((simdi + TURKIYE) / GUN) - Math.floor((o.bas + TURKIYE) / GUN) + 1;
  const gunSayisi = Math.round(o.f.sure / GUN);
  return gun >= gunSayisi - 1 ? o.f.n : Math.max(1, Math.min(o.f.n, gun));
}

/* Farklı oyun dillerindeki oyuncuların puanını karşılaştırmak için tek yer. Şimdilik ham puan kullanılır;
   ileride dile göre dengeleme buraya eklenecek (ham puanlar odada ayrıca saklı kalır). */
function karsilastirmaPuani(puan, dil) {
  return puan;
}

/* Mesaj satırının anahtarı: numara sıfırla doldurulur, anahtarlar numara sırasında dizilir */
function mesajAnahtari(n) {
  return "m:" + String(n).padStart(10, "0");
}

/* ---------- Oda ---------- */

export class DuelloOdasi extends DurableObject {

  constructor(ctx, env) {
    super(ctx, env);
    this.mesajZamanlari = {};
  }

  async yukle() {
    if (this.o === undefined) this.o = (await this.ctx.storage.get("o")) || null;
    return this.o;
  }

  async kaydet() {
    await this.ctx.storage.put("o", this.o);
  }

  /* Son mesajlar, eskiden yeniye (en fazla adet kadar) */
  async sonMesajlar(adet) {
    return [...(await this.ctx.storage.list({ prefix: "m:", reverse: true, limit: adet })).values()].reverse();
  }

  /* Son mesajın numarası: oda uyanınca bir kez son satırdan bulunur, sonra bellekte tutulur */
  async sonNumara() {
    if (this.son === undefined) {
      const l = await this.sonMesajlar(1);
      this.son = l.length ? l[0].n : 0;
    }
    return this.son;
  }

  oyuncu(uid) {
    return this.o.oyuncular.find((p) => p.uid === uid);
  }

  rakibi(uid) {
    return this.o.oyuncular.find((p) => p.uid !== uid);
  }

  insanlar() {
    return this.o.oyuncular.filter((p) => p.uid !== BILGISAYAR);
  }

  /* Oda ilk oyun başlatılınca kurulur (kurulum bilgisini kullanıcı odasından Worker getirir) */
  kur(k) {
    const f = FORMATLAR[k.f];
    this.o = {
      id: k.id, f: Object.assign({ anahtar: k.f }, f), bas: k.bas, bitis: k.bitis, zorluk: zorlukCek(),
      durum: "suruyor", surum: 0, oyunlar: [],
      // dil: oyuncunun oyun dili; ilk oyununu başlatınca kaydedilir, düello boyunca değişmez
      oyuncular: k.oyuncular.map((p) => ({ uid: p.uid, ad: p.ad, dil: null, bekleyen: false })),
    };
    // Bilgisayar bütün oyunlarını baştan oynar
    if (k.oyuncular.some((p) => p.uid === BILGISAYAR)) {
      for (let i = 0; i < f.n; i++) this.o.oyunlar[i] = { tohum: yeniTohum(), [BILGISAYAR]: { bitti: true, puan: BILGISAYAR_PUANI, kelimeler: [] } };
    }
  }

  /* ---------- Telefona giden görünüm (süzülmüş) ---------- */

  gorunum(uid, simdi) {
    const o = this.o;
    const r = this.rakibi(uid);
    const g = {
      id: o.id, surum: o.surum, durum: o.durum, bitis: o.bitis, n: o.f.n, acik: acikOyunSayisi(o, simdi),
      dil: this.oyuncu(uid).dil, rakipDil: r ? r.dil : null,
      oyunlar: [],
    };
    for (let i = 0; i < o.f.n; i++) {
      const oyun = o.oyunlar[i] || {};
      const b = oyun[uid], k = r && oyun[r.uid];
      const ikisi = !!(b && b.bitti && k && k.bitti);
      g.oyunlar.push({
        ben: b ? { bitti: !!b.bitti, puan: b.bitti ? b.puan : null, kelimeler: b.bitti ? b.kelimeler : null, harfler: b.harfler || null } : null,
        rakip: k ? { bitti: !!k.bitti, puan: ikisi ? k.puan : null, kelimeler: ikisi ? k.kelimeler : null } : null,
      });
    }
    if (o.sonuc) g.sonuc = this.sonucGorunumu(uid);
    return g;
  }

  sonucGorunumu(uid) {
    const s = this.o.sonuc;
    const r = this.rakibi(uid);
    return {
      kazandi: s.kazanan === null ? 0 : (s.kazanan === uid ? 1 : -1),
      benim: s.toplam[uid] || 0, rakibin: s.toplam[r.uid] || 0,
      galibiyet: [s.galibiyet[uid] || 0, s.galibiyet[r.uid] || 0],
    };
  }

  /* Rakibin listesine yazılan bilgi: kaç oyun bitirdim, rakibin de bitirdiği oyunlardaki puanlarım.
     Başlangıç ve bitiş de gider: kabul rakibin listesine yazılamadıysa kayıt bununla düzelir. */
  rakibeBilgi(uid, rakipUid) {
    const o = this.o;
    let rd = 0;
    const rp = {};
    o.oyunlar.forEach((oyun, i) => {
      const b = oyun[uid];
      if (!b || !b.bitti) return;
      rd++;
      if (oyun[rakipUid] && oyun[rakipUid].bitti) rp[i] = b.puan;
    });
    return { gs: o.surum, rd, rp, z: o.bas, b: o.bitis };
  }

  bittiMi(uid) {
    for (let i = 0; i < this.o.f.n; i++) {
      const t = this.o.oyunlar[i] && this.o.oyunlar[i][uid];
      if (!t || !t.bitti) return false;
    }
    return true;
  }

  herkesBitirdi() {
    return this.o.oyuncular.every((p) => this.bittiMi(p.uid));
  }

  turKapat(uid, idx, puan, kelimeler, harfler, simdi) {
    const eski = this.o.oyunlar[idx][uid] || {};
    this.o.oyunlar[idx][uid] = { bitti: true, puan, kelimeler, harfler: harfler || eski.harfler || [], bz: simdi };
  }

  /* Sıradaki oyunu başlatır (ya da yarım kalanı sürdürür); kayıt çağıranda yapılır.
     Dönen: { idx } ya da { hata } */
  turAc(uid, simdi) {
    const o = this.o;
    // Yarım kalan oyun: çıkış hakkından dönüş ya da kapanmış uygulama
    for (let i = 0; i < o.f.n; i++) {
      const t = o.oyunlar[i] && o.oyunlar[i][uid];
      if (!t || t.bitti) continue;
      if (t.durdu) {
        t.durmaMs += simdi - t.durdu;
        t.durdu = null;
        return { idx: i };
      }
      if (gecen(t, simdi) <= TUR_SURESI * 1000 + PAY) return { idx: i };
      // Süresi geçmiş, sonucu hiç gelmemiş oyun: o ana kadar bilinenle kapanır
      this.turKapat(uid, i, t.puan || 0, t.kelimeler || [], t.harfler, simdi);
    }
    if (simdi > o.bitis) return { hata: "oyun-bitti" };
    const acik = acikOyunSayisi(o, simdi);
    for (let i = 0; i < acik; i++) {
      if (o.oyunlar[i] && o.oyunlar[i][uid]) continue;
      if (!o.oyunlar[i]) o.oyunlar[i] = { tohum: yeniTohum() };
      o.oyunlar[i][uid] = { basladi: simdi, durdu: null, durmaMs: 0, cikis: false };
      return { idx: i };
    }
    return { hata: this.bittiMi(uid) ? "tur-bitti" : "tur-kapali" };
  }

  turBilgisi(uid, idx, simdi) {
    const oyun = this.o.oyunlar[idx];
    const t = oyun[uid];
    return {
      idx, kalanSaniye: kalanSaniye(t, simdi), cikisHakki: !t.cikis,
      tohum: oyun.tohum, acilisTohumu: oyun.tohum, turnuva: false, zorluk: this.o.zorluk,
      mod: this.o.f.modlar[idx], hamleler: t.hamleler || [], dil: this.oyuncu(uid).dil || "tr",
      n: this.o.f.n, acik: acikOyunSayisi(this.o, simdi), bitis: this.o.bitis,
    };
  }

  /* ---------- Oyun ---------- */

  /* k: kurulum bilgisi (oda henüz yoksa Worker kullanıcı odasından getirir); dil: oyuncunun şu anki oyun dili */
  async basla({ uid, simdi, kurulum, dil }) {
    if (!(await this.yukle())) {
      if (!kurulum) return { hata: "kurulum-gerekli" };
      this.kur(kurulum);
    }
    if (!this.oyuncu(uid)) return { hata: "oyun-yok", durum: 404 };
    if (this.o.durum !== "suruyor") return { hata: "oyun-bitti" };
    const a = this.turAc(uid, simdi);
    if (a.hata) {
      if (this.o.surum === 0) this.o = null;   // kurulmadıysa oda boş kalır
      return a;
    }
    const ben = this.oyuncu(uid);
    if (!ben.dil) ben.dil = dil;
    this.o.surum++;
    await this.kaydet();
    // Önceki oyundan rakibe yazılamamış bilgi varsa şimdi yazılır
    if (this.oyuncu(uid).bekleyen) await this.rakibeHaber(uid, simdi);
    return this.turBilgisi(uid, a.idx, simdi);
  }

  /* Oyun bitti; rakibin listesine hemen yazılır. sonraki: oyuncu "Sonraki oyun"a bastı; bitiş ve yeni oyunun
     başlangıcı aynı istekte ve tek kayıtla yapılır. */
  async bitir({ uid, idx, simdi, puan, kelimeler, harfler, kalanSaniye: istenen, sonraki }) {
    if (!(await this.yukle())) return { hata: "oyun-yok", durum: 404 };
    const ben = this.oyuncu(uid);
    const t = ben && this.o.oyunlar[idx] && this.o.oyunlar[idx][uid];
    if (!t) return { hata: "tur-yok", durum: 404 };
    const r = this.rakibi(uid);

    if (!t.bitti) {
      if (t.durdu) return { hata: "tur-durdu" };
      this.turKapat(uid, idx, puanDuzelt(puan), kelimeleriDuzelt(kelimeler), harfleriDuzelt(harfler), simdi);
    }

    let yeni = null;
    const bitti = this.herkesBitirdi();
    if (!bitti && sonraki && this.o.durum === "suruyor") {
      const a = this.turAc(uid, simdi);
      if (!a.hata) yeni = a.idx;
    }
    this.o.surum++;
    if (bitti) this.sonucHesapla(simdi);
    await this.kaydet();

    if (bitti) await this.kapanisYaz(simdi, uid);
    else await this.rakibeHaber(uid, simdi);

    const rt = r && this.o.oyunlar[idx][r.uid];
    return {
      surum: this.o.surum,
      rakip: rt && rt.bitti ? { puan: rt.puan, kelimeler: rt.kelimeler } : null,
      sonraki: yeni === null ? null : this.turBilgisi(uid, yeni, simdi),
      gorunum: this.gorunum(uid, simdi),
    };
  }

  /* Turda bir kez çıkış hakkı: süre durur, o ana kadarki puan ve kelimeler saklanır.
     Önceki oyundan rakibe yazılamamış bilgi varsa bu anda yazılır. */
  async cik({ uid, idx, simdi, hamleler, puan, kelimeler, harfler }) {
    if (!(await this.yukle())) return { duraklatildi: false };
    const ben = this.oyuncu(uid);
    const t = ben && this.o.oyunlar[idx] && this.o.oyunlar[idx][uid];
    if (!t || t.bitti || t.durdu || t.cikis) return { duraklatildi: false };
    t.puan = puanDuzelt(puan);
    t.kelimeler = kelimeleriDuzelt(kelimeler);
    t.hamleler = Array.isArray(hamleler) ? hamleler.slice(0, 300) : [];
    t.harfler = harfleriDuzelt(harfler);
    t.durdu = simdi;
    t.cikis = true;
    this.o.surum++;
    await this.kaydet();
    if (ben.bekleyen) await this.rakibeHaber(uid, simdi);
    return { duraklatildi: true };
  }

  /* Rakibin listesine "rakibin oynadı" (bildirim süzgecini rakibin odası uygular).
     Yazılamazsa işaret kalır; oyuncunun bir sonraki oyununda, çıkışında, mesajında ya da düello sonunda yeniden yazılır. */
  async rakibeHaber(uid, simdi) {
    const ben = this.oyuncu(uid);
    const r = this.rakibi(uid);
    if (!r || r.uid === BILGISAYAR) return;
    try {
      await this.kullaniciOdasi(r.uid).duelloHaber(this.o.id, this.rakibeBilgi(uid, r.uid), r.uid, ben.ad, simdi);
      if (ben.bekleyen) {
        ben.bekleyen = false;
        await this.kaydet();
      }
    } catch (e) {
      if (!ben.bekleyen) {
        ben.bekleyen = true;
        await this.kaydet();
      }
    }
  }

  kullaniciOdasi(uid) {
    return this.env.KULLANICI_ODASI.get(this.env.KULLANICI_ODASI.idFromName(uid));
  }

  /* ---------- Düello sonu ---------- */

  /* Kazanan: kazanılan oyun sayısı; eşitlikte toplam puan. Oynanmayan oyun oynamayanın kaybı (0 puan). */
  sonucHesapla(simdi) {
    const o = this.o;
    const [a, b] = o.oyuncular.map((p) => p.uid);
    const toplam = { [a]: 0, [b]: 0 };
    const galibiyet = { [a]: 0, [b]: 0 };
    for (let i = 0; i < o.f.n; i++) {
      const oyun = o.oyunlar[i] || {};
      const pa = oyun[a] && oyun[a].bitti ? karsilastirmaPuani(oyun[a].puan, this.oyuncu(a).dil) : 0;
      const pb = oyun[b] && oyun[b].bitti ? karsilastirmaPuani(oyun[b].puan, this.oyuncu(b).dil) : 0;
      toplam[a] += pa;
      toplam[b] += pb;
      if (pa > pb) galibiyet[a]++;
      else if (pb > pa) galibiyet[b]++;
    }
    let kazanan = null;
    if (galibiyet[a] !== galibiyet[b]) kazanan = galibiyet[a] > galibiyet[b] ? a : b;
    else if (toplam[a] !== toplam[b]) kazanan = toplam[a] > toplam[b] ? a : b;
    o.durum = "bitti";
    o.bz = simdi;
    o.sonuc = { kazanan, toplam, galibiyet };
  }

  /* İki oyuncunun listesine sonuç, ortak tabloya istatistik ve son aktiflik; oda 3 ay sonra silinmek üzere alarm kurar.
     bitiren: son oyunu bitiren (ona bildirim gitmez) */
  async kapanisYaz(simdi, bitiren) {
    await this.ctx.storage.setAlarm(this.o.bz + SAKLAMA);
    const komutlar = [];
    for (const p of this.insanlar()) {
      const r = this.rakibi(p.uid);
      const oynanan = [];
      const kelimeler = [];
      this.o.oyunlar.forEach((oyun) => {
        const t = oyun[p.uid];
        if (t && t.bitti) { oynanan.push(t.puan); kelimeler.push(...(t.kelimeler || [])); }
      });
      const bilgi = Object.assign(this.rakibeBilgi(r.uid, p.uid), { s: this.sonucGorunumu(p.uid), bz: this.o.bz });
      let sayi = null;
      try {
        sayi = await this.kullaniciOdasi(p.uid).duelloBitti(this.o.id, bilgi, p.uid, r.uid === BILGISAYAR ? null : r.ad, p.uid !== bitiren, kelimeler, simdi);
      } catch (e) {
        continue;
      }
      if (sayi === null) continue;   // daha önce yazılmış
      komutlar.push(this.env.DB.prepare(
        "UPDATE users SET challenge_count = challenge_count + 1, challenge_wins = challenge_wins + ?, word_score_sum = word_score_sum + ?, " +
        "word_score_count = word_score_count + ?, found_words_count = ?, last_seen = ? WHERE uid = ?"
      ).bind(this.o.sonuc.kazanan === p.uid ? 1 : 0, oynanan.reduce((x, y) => x + y, 0), oynanan.length, sayi, simdi, p.uid));
    }
    if (komutlar.length) await this.env.DB.batch(komutlar);
  }

  /* Süresi dolan düello (oyunculardan biri uygulamayı açınca Worker çağırır).
     Çıkış hakkıyla bırakılan oyun: saklanan puan + kalan saniyeler. Süresi içinde oynanan oyun bitmeden kapanmaz. */
  async sonuclandir({ uid, simdi }) {
    if (!(await this.yukle())) return { yok: true };
    const o = this.o;
    if (!this.oyuncu(uid)) return { bekle: true };
    if (o.durum === "bitti") {
      // Listeye yazılamamış olabilir: yeniden yazılır (yazılmışsa kullanıcı odası yok sayar)
      await this.kapanisYaz(simdi, null);
      return { gorunum: this.gorunum(uid, simdi) };
    }
    if (simdi <= o.bitis) return { bekle: true };
    for (const p of this.insanlar()) {
      for (let i = 0; i < o.f.n; i++) {
        const t = o.oyunlar[i] && o.oyunlar[i][p.uid];
        if (!t || t.bitti) continue;
        if (!t.durdu && gecen(t, simdi) <= TUR_SURESI * 1000 + PAY) return { bekle: true };
        this.turKapat(p.uid, i, (t.puan || 0) + (t.durdu ? KALAN_SANIYE_PUANI * kalanSaniye(t, simdi) : 0), t.kelimeler || [], t.harfler, simdi);
      }
    }
    o.surum++;
    this.sonucHesapla(simdi);
    await this.kaydet();
    await this.kapanisYaz(simdi, null);
    return { gorunum: this.gorunum(uid, simdi) };
  }

  /* Açılışta telefonda olmayan ya da eskimiş düellonun ayrıntısı (süzülmüş) */
  async gorunumGetir({ uid, simdi }) {
    if (!(await this.yukle()) || !this.oyuncu(uid)) return null;
    return this.gorunum(uid, simdi);
  }

  /* 3 ay doldu: oda kendini siler */
  async alarm() {
    await this.ctx.storage.deleteAll();
    this.o = null;
    this.son = undefined;
  }

  /* ---------- Sohbet (yalnız sohbet ekranı açıkken bağlantı kurulur; ortak kurallar sohbet.js) ----------
     Başlıklar: sohbet.js sohbetBasliklari ve x-id; oda henüz oyuncuları bilmiyorsa x-rakip (Worker kullanıcı odasından getirir).
     İki oyuncu arkadaşsa (bağlanırken bakılır) küfür süzgeci ve uzaklaştırma bu sohbette uygulanmaz. Bağlanınca görebildiği son 100 mesajın tamamı gider (telefon kendi kaydını bununla değiştirir: arada silinen,
     çevrilen ya da engellenen mesajlar da düzelir). Şikâyetle gizlenmez. Mesaj yazılınca çevrilmez; okuyan ister ("cevir",
     sohbet.js ceviriIstegi). ceviri: rakibin oyun dili farklı mı (telefon "Otomatik çevir" satırını yalnız o zaman gösterir). */
  async fetch(istek) {
    await this.yukle();
    const uid = istek.headers.get("x-uid");
    let uyeler = this.o ? this.o.oyuncular.map((p) => p.uid) : null;
    if (!uyeler) {
      const ilk = await this.ctx.storage.get(mesajAnahtari(1));
      uyeler = ilk ? ilk.uy : null;
    }
    if (!uyeler) {
      const rakip = istek.headers.get("x-rakip");
      if (!rakip) return new Response("uyeler-gerekli", { status: 428 });
      uyeler = [uid, rakip];
    }
    if (!uyeler.includes(uid)) return new Response("oyun-yok", { status: 404 });

    const rakip = uyeler.find((u) => u !== uid);
    const [a, b] = cift(uid, rakip);
    const [arkadas, r] = rakip === BILGISAYAR ? [null, null] : (await this.env.DB.batch([
      this.env.DB.prepare("SELECT 1 FROM friends WHERE a = ? AND b = ? AND status = 'arkadas'").bind(a, b),
      this.env.DB.prepare("SELECT game_lang FROM users WHERE uid = ?").bind(rakip),
    ])).map((x) => x.results[0] || null);
    const { telefon, oda, kim } = baglantiKur(this.ctx, istek, { id: istek.headers.get("x-id"), uyeler, arkadas: !!arkadas });
    oda.send(JSON.stringify({
      t: "durum",
      oyun: this.o ? this.gorunum(uid, Date.now()) : null,
      ceviri: !!r && (r.game_lang || "tr") !== kim.dil,
      mesajlar: (await this.sonKayitlar()).filter((x) => gorebilir(kim, x)).map((x) => disMesaj(x, uid, kim.dil)),
    }));
    return new Response(null, { status: 101, webSocket: telefon });
  }

  sonKayitlar() {
    return this.sonMesajlar(GORUNEN_MESAJ);
  }
  async mesajGetir(n) {
    return (await this.ctx.storage.get(mesajAnahtari(n))) || null;
  }
  async mesajKaydet(x) {
    await this.ctx.storage.put(mesajAnahtari(x.n), x);
  }
  async sohbetYonet(n, islem) {
    await this.yukle();
    await sohbetYonet(this, n, islem);
  }

  async webSocketMessage(ws, ham) {
    await this.yukle();
    const kim = ws.deserializeAttachment();
    const simdi = Date.now();
    let v;
    try { v = JSON.parse(ham); } catch (e) { return; }
    if (v.t === "cevir") return ceviriIstegi(this, kim, v);
    if (v.t !== "mesaj") return sohbetIslemi(this, ws, kim, v, simdi);

    const metin = metinDuzelt(v);
    if (!metin) return ws.send(JSON.stringify({ t: "hata", hata: "mesaj-gecersiz" }));
    const zamanlar = (this.mesajZamanlari[kim.uid] || []).filter((z) => simdi - z < MESAJ_PENCERESI);
    if (zamanlar.length >= MESAJ_SINIRI) return ws.send(JSON.stringify({ t: "hata", hata: "cok-hizli" }));
    // Zaman beklemeden önce yazılır (aynı anda gelen mesajlar sınırı aşmasın); küfür ya da uzaklaştırma yüzünden gitmezse geri alınır
    zamanlar.push(simdi);
    this.mesajZamanlari[kim.uid] = zamanlar;
    if (!(await yazilabilir(this.env, ws, kim, metin, simdi))) {
      const l = this.mesajZamanlari[kim.uid] || [];
      const i = l.indexOf(simdi);
      if (i >= 0) l.splice(i, 1);
      return;
    }

    // Her mesaj ayrı satır (tek yazma); oyun satırına dokunulmaz
    const n = (await this.sonNumara()) + 1;
    if (n > EN_FAZLA_MESAJ) return ws.send(JSON.stringify({ t: "hata", hata: "sohbet-doldu" }));
    const x = { n, u: kim.uid, a: kim.ad, t: metin, z: simdi, d: kim.dil };
    if (x.n === 1) x.uy = kim.uyeler;
    await this.ctx.storage.put(mesajAnahtari(x.n), x);
    this.son = x.n;
    const baglilar = yayinla(this, x);

    const alici = kim.uyeler.find((u) => u !== kim.uid);
    if (!alici || alici === BILGISAYAR) return;
    // Alıcı sohbetteyse mesajı zaten gördü: listesine yazılmaz, bildirim gitmez
    if (baglilar.has(alici)) return;
    const engelledi = await this.env.DB.prepare("SELECT 1 FROM blocks WHERE uid = ? AND blocked_uid = ?").bind(alici, kim.uid).first();
    if (engelledi) return;
    try {
      await this.kullaniciOdasi(alici).duelloMesaj(kim.id, alici, kim.ad, simdi);
    } catch (e) {}
    // Gönderenin rakibe yazılamamış oyun bilgisi varsa şimdi yazılır
    if (this.o && this.oyuncu(kim.uid) && this.oyuncu(kim.uid).bekleyen) await this.rakibeHaber(kim.uid, simdi);
  }

}

/* Kullanıcı odasının bildirim gönderirken kullandığı yardımcı (oda içinden çağrılır) */
export function duelloBildirimi(env, uid, tur, ad) {
  return tur === "mesaj"
    ? bildirimGonder(env, uid, "mesaj", "Yeni mesaj", ad + " sana mesaj gönderdi.")
    : bildirimGonder(env, uid, "oyun", "Rakibin oynadı", ad + " sırasını oynadı.");
}
