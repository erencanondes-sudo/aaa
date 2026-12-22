/* olcum-v2/bot.mjs'in kopyası; yalnız BİLGİ bölümü değişti (olasılık dışarıdan gelir).
   Bot: 120 saniyelik bir Klasik oyunu oynar. Bütün ayarlar ayarlar.json'da, her dilde aynı.

   Bilgi      kelime oyunun başında k olasılıkla biliniyor; k sıklıkla yumuşak artar, listede olmayanlarda en az değerdir.
   Arama      sıradaki kelime, bilinen kelimeler arasından kolaylığıyla orantılı seçilir (uzunluk, joker). Düşünme süresi üstel;
              ortalaması (enAz + zorluk / kalan kolaylık toplamı) × (1 + yavaslama × geçen sürenin oranı).
   Zincir     3+ harfli bir kelimeden sonra, bir harf ekleyerek/çıkararak/değiştirerek kurulan bilinen kelimeler denenir.
   2 harfli   ayrı aşama; başlama anı ekrandaki kalan kelime sayısından hesaplanır, o ana gelince arama yarıda bırakılır.
   Yazma      harf sayısına ve jokere bağlı.
   Seviye     0 kötü, 1 orta, 2 iyi, 3 çok iyi. Oyunların bir bölümü yarım kademe altta ya da üstte oynanır. */
import { O } from "../../olcum-v2/oyun.mjs";

const SEKLI = ["sonaEkle", "ekle", "degistir", "cikar"];

/* a'dan b'ye tek harflik adımın türü (SEKLI sırası), yoksa -1 */
function adim(a, b) {
  const f = b.length - a.length;
  if (f > 1 || f < -1) return -1;
  if (f === 0) { let n = 0; for (let i = 0; i < a.length; i++) if (a.charCodeAt(i) !== b.charCodeAt(i) && ++n > 1) return -1; return 2; }
  const u = f > 0 ? b : a, k = f > 0 ? a : b;
  let i = 0;
  while (i < k.length && u.charCodeAt(i) === k.charCodeAt(i)) i++;
  if (i === k.length) return f > 0 ? 0 : 3;
  for (let j = i; j < k.length; j++) if (u.charCodeAt(j + 1) !== k.charCodeAt(j)) return -1;
  return f > 0 ? 1 : 3;
}

/* Tahtanın botlardan bağımsız bilgisi */
export function hazirla(kelimeler, harfler, siklik, ayar) {
  const y = ayar.yazma, b = ayar.arama;
  return kelimeler.map((k) => {
    const joker = O.kurulabilir(k, harfler, 0) ? 0 : 1, n = k.length;
    return {
      k, n, f: Math.log10(Math.max(1e-9, siklik.get(k) || 0)), puan: O.kelimePuani(k),
      kolaylik: (n === 3 ? b.harf3 : n === 4 ? b.harf4 : b.fazlaHarf ** (n - 5)) * (joker ? b.joker : 1),
      yazma: Math.max(0.2, y.sabit + y.harf * n + y.joker * joker),
    };
  });
}

function ara(dizi, seviye) {   // seviyeler arası ve yarım kademe dışı doğrusal
  const i = Math.max(0, Math.min(dizi.length - 2, Math.floor(seviye)));
  return dizi[i] + (dizi[i + 1] - dizi[i]) * (seviye - i);
}

/* r: 0–1 arası rastgele sayı; zincir: false ise zincir kapalı. Yazılan kelimeleri zamanıyla döndürür. */
export function oyna(tahta, ayar, seviye, r, zincir = true) {
  const ustel = () => -Math.log(1 - r());
  const normal = () => Math.sqrt(2 * ustel()) * Math.cos(2 * Math.PI * r());
  const { arama, ikili, yazma } = ayar, z = ayar.zincir;

  const pay = r(), kendi = ayar.seviyeler.kendiSeviyesi[seviye];
  const s = pay < kendi ? seviye : seviye + (pay < (1 + kendi) / 2 ? -0.5 : 0.5);
  const yavaslik = Math.exp(ara(ayar.seviyeler.dusunmeCarpani.map(Math.log), s));
  const bil = (w) => Math.min(1, Math.max(0, ara(w.b, s)));   // w.b: dört seviyede bilme olasılığı (bilgi-model.mjs)

  const acik = [], kisa = [];
  for (const w of tahta) {
    if (w.n > 2) { if (r() < bil(w)) acik.push(w); }
    else if (r() < ikili.bulma * bil(w)) kisa.push({ w, s: r() });
  }
  kisa.sort((a, b) => a.s - b.s);

  const bas = acik.length + kisa.length;   // bilinen kelime sayısı
  const yazilan = [], sapma = normal() * ikili.sapma;
  let t = 0, S = 0, once = null, ikiliBitti = kisa.length === 0;
  for (const w of acik) S += w.kolaylik;
  const yaz = (w, dusunme) => {
    t += dusunme * yavaslik + w.yazma * Math.exp(yazma.oynama * normal() - yazma.oynama ** 2 / 2);
    if (t <= O.TUR_SURESI) yazilan.push({ k: w.k, puan: w.puan, t });
  };

  while (t < O.TUR_SURESI) {
    const kalan = Math.min(ikili.enCokKalan, (ayar.kalanBilinen ? bas * ayar.kalanBilinen : tahta.length) - yazilan.length);
    const gecis = ikiliBitti ? Infinity : ikili.sabit + ikili.carpan * Math.log(kalan) + sapma;
    if (t >= gecis) {
      for (const x of kisa) { yaz(x.w, ikili.dusunme * Math.exp(ikili.dusunmeOynama * normal())); if (t > O.TUR_SURESI) break; }
      ikiliBitti = true; once = null;
      continue;
    }
    let sec = -1, dusunme;
    if (zincir && once) {
      let yok = 1, top = 0;
      const aday = [];
      for (let i = 0; i < acik.length; i++) {
        const a = adim(once.k, acik[i].k);
        if (a >= 0) { const h = z[SEKLI[a]]; aday.push(i, h); yok *= 1 - h; top += h; }
      }
      if (top && r() < 1 - yok) {
        let u = r() * top, j = 0;
        while (j < aday.length - 2 && (u -= aday[j + 1]) > 0) j += 2;
        sec = aday[j];
        dusunme = z.dusunme * Math.exp(z.dusunmeOynama * normal());
      }
    }
    if (sec < 0) {
      dusunme = acik.length ? ustel() * (arama.enAz + arama.zorluk / S) * (1 + arama.yavaslama * t / O.TUR_SURESI) : Infinity;
      if (t + dusunme * yavaslik > gecis) { t = Math.max(t, gecis); continue; }
      if (!acik.length) break;
      let u = r() * S;
      sec = 0;
      while (sec < acik.length - 1 && (u -= acik[sec].kolaylik) > 0) sec++;
    }
    once = acik[sec];
    acik[sec] = acik[acik.length - 1]; acik.pop();
    S = 0; for (const w of acik) S += w.kolaylik;
    yaz(once, dusunme);
  }
  return yazilan;
}
