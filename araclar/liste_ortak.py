"""Konfeti kelime listesi betiklerinin ortak bölümü (Türkçe betikleri dışında hepsi kullanır).

Her dil betiği kaynağını indirip açar ve buraya (madde başı, biçim, özel mi) kayıtları verir; bu dosya ortak kuralları
uygular ve araclar/cikti/ klasörüne üç liste yazar:
  <dil>-ham-liste.txt           kaynaktaki bütün biçimler, hiç süzülmeden (dosyadaki yazımıyla)
  <dil>-filtrelenmis-liste.txt  oyun sözlüğü: 2–8 harf, yalnız o dilin taşlarındaki harfler, büyük harf
  <dil>-gosterilmez-liste.txt   sözlükte geçerli ama oyunun kendiliğinden göstermeyeceği kelimeler

Ortak kurallar:
  - Yalnız özel ad, kısaltma ya da Roma rakamı olarak geçen yazılışlar çıkar; aynı yazılışın sıradan bir anlamı da
    varsa kelime kalır ama gösterilmeyecekler listesine girer.
  - araclar/<kod>-cikar.txt: 'kelime' yalnız o yazılışı, 'kelime+' madde başı o kelime olan bütün biçimleri çıkarır.
    Madde başı olarak bulunmayan 'kelime+' girişi yalnız kendi yazılışını kapsar. Bir biçim listede olmayan başka bir madde başının da biçimiyse (masum bir kelimenin de biçimiyse) çıkmaz, kalır;
    böyle korunan biçimler gösterilmeyenlere girer ve ekrana yazılır.
  - araclar/<kod>-gosterilmez.txt: aynı biçimde; buradakiler sözlükte kalır, gösterilmeyecekler listesine girer.
"""

import hashlib
import os
import re
import urllib.request

ANA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(ANA, "araclar", "cikti")
EN_KISA, EN_UZUN = 2, 8
ROMA = re.compile(r"^M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$")


# ---------- Hunspell sözlüğünü açma (İspanyolca, Fransızca, Portekizce, Lehçe) ----------

class Kural:
    __slots__ = ("sil", "ekle", "devam", "kosul", "capraz")


def kosul_derle(kosul, sonek):
    if kosul == ".":
        return None
    return re.compile((kosul + "$") if sonek else ("^" + kosul))


def afiks_oku(metin):
    """SFX/PFX kurallarını okur: {bayrak: (sonek_mi, [Kural])}"""
    kurallar = {}
    satirlar = [s.split("#")[0].split() for s in metin.splitlines()]
    i = 0
    while i < len(satirlar):
        p = satirlar[i]
        if len(p) >= 4 and p[0] in ("SFX", "PFX") and p[2] in ("Y", "N") and p[3].isdigit():
            sonek = p[0] == "SFX"
            bayrak, capraz, adet = p[1], p[2] == "Y", int(p[3])
            liste = kurallar.setdefault(bayrak, (sonek, []))[1]
            for j in range(1, adet + 1):
                q = satirlar[i + j]
                k = Kural()
                k.sil = "" if q[2] == "0" else q[2]
                ek = q[3]
                k.devam = ""
                if "/" in ek:
                    ek, k.devam = ek.split("/", 1)
                k.ekle = "" if ek == "0" else ek
                k.kosul = kosul_derle(q[4] if len(q) > 4 else ".", sonek)
                k.capraz = capraz
                liste.append(k)
            i += adet + 1
        else:
            i += 1
    return kurallar


def bayraklari_ayir(metin, bilinen):
    """UTF-8 bayraklar: her bayrak bir karakter; birkaç karakterli bilinen bayraklar (ör. değişke seçicili) önce eşlenir."""
    uzunlar = sorted((b for b in bilinen if len(b) > 1), key=len, reverse=True)
    sonuc, i = [], 0
    while i < len(metin):
        for b in uzunlar:
            if metin.startswith(b, i):
                sonuc.append(b)
                i += len(b)
                break
        else:
            sonuc.append(metin[i])
            i += 1
    return sonuc


def sonek_uygula(kelime, k):
    if k.sil and not kelime.endswith(k.sil):
        return None
    if k.kosul and not k.kosul.search(kelime):
        return None
    return (kelime[: len(kelime) - len(k.sil)] if k.sil else kelime) + k.ekle


def onek_uygula(kelime, k):
    if k.sil and not kelime.startswith(k.sil):
        return None
    if k.kosul and not k.kosul.search(kelime):
        return None
    return k.ekle + kelime[len(k.sil):]


def sozlugu_ac(aff_metin, dic_metin):
    """Her madde başı için (madde başı, {biçimler}) döndürür."""
    kurallar = afiks_oku(aff_metin)
    bilinen = set(kurallar)
    satirlar = dic_metin.splitlines()[1:]
    for satir in satirlar:
        satir = satir.strip()
        if not satir:
            continue
        sozcuk = satir.split()[0]
        bayraklar = []
        if "/" in sozcuk:
            sozcuk, b = sozcuk.split("/", 1)
            bayraklar = bayraklari_ayir(b, bilinen)
        bicimler = {sozcuk}
        sonekli = []
        for b in bayraklar:
            if b not in kurallar or not kurallar[b][0]:
                continue
            for k in kurallar[b][1]:
                f = sonek_uygula(sozcuk, k)
                if f is None:
                    continue
                bicimler.add(f)
                sonekli.append((f, k))
                # ikinci düzey sonek (sonekin kendi devam bayrakları)
                for b2 in bayraklari_ayir(k.devam, bilinen):
                    if b2 in kurallar and kurallar[b2][0]:
                        for k2 in kurallar[b2][1]:
                            f2 = sonek_uygula(f, k2)
                            if f2 is not None:
                                bicimler.add(f2)
        for b in bayraklar:
            if b not in kurallar or kurallar[b][0]:
                continue
            for k in kurallar[b][1]:
                g = onek_uygula(sozcuk, k)
                if g is None:
                    continue
                bicimler.add(g)
                if k.capraz:
                    for f, ks in sonekli:
                        if ks.capraz:
                            g2 = onek_uygula(f, k)
                            if g2 is not None:
                                bicimler.add(g2)
        yield sozcuk, bicimler


# ---------- Ortak kurallar ----------

def roma_mi(kelime):
    return bool(kelime) and bool(ROMA.match(kelime.upper()))


def indir(adres, yol, sha256):
    """Dosyayı indirir (yoksa) ve SHA-256 sağlama toplamını denetler; tutmazsa bir kez yeniden indirir."""
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    for deneme in range(2):
        if not os.path.exists(yol):
            print("İndiriliyor:", adres)
            with urllib.request.urlopen(adres, timeout=600) as y, open(yol + ".gecici", "wb") as f:
                f.write(y.read())
            os.replace(yol + ".gecici", yol)
        with open(yol, "rb") as f:
            ozet = hashlib.sha256(f.read()).hexdigest()
        if ozet == sha256:
            return yol
        print("Sağlama toplamı tutmadı, yeniden indiriliyor:", os.path.basename(yol), ozet)
        os.remove(yol)
    raise SystemExit("İndirilen dosya bozuk ya da kaynak değişmiş: " + adres)


def liste_oku(ad, normal):
    """araclar/<ad>: 'kelime' (yalnız bu yazılış) ve 'kelime+' (madde başı ve bütün biçimleri)"""
    tek, hepsi = set(), set()
    with open(os.path.join(ANA, "araclar", ad), encoding="utf-8") as f:
        for satir in f:
            satir = satir.split("#")[0].strip()
            if not satir:
                continue
            if satir.endswith("+"):
                hepsi.add(normal(satir[:-1]))
            else:
                tek.add(normal(satir))
    return tek - {None}, hepsi - {None}


def can(f):
    """Harf sıklığına (binde) göre bir tahtadaki en çok taş sayısı"""
    return 5 if f >= 39 else 4 if f >= 20 else 3 if f >= 11 else 2


def harf_tablosu(sozluk, harf_sirasi):
    """(harf → binde sıklık, alfabe sırasıyla; en seyrek 9 harf)"""
    sayim = {}
    for k in sozluk:
        for h in k:
            sayim[h] = sayim.get(h, 0) + 1
    toplam = sum(sayim.values())
    sira = [h for h in harf_sirasi if h in sayim]
    return ({h: max(1, round(sayim[h] * 1000 / toplam)) for h in sira},
            sorted(sira, key=lambda h: sayim[h])[:9])


def isle(dosya_adi, kod, normal, harf_sirasi, kayitlar, ham=None):
    """kayitlar: (madde başı, biçim, özel mi) üçlüleri. normal(yazılış): oyundaki büyük harfli yazılış ya da
    taşlarda olmayan bir karakter varsa None. harf_sirasi: o dilin taşları, alfabe sırasıyla.
    ham: ham listeye yazılacak biçimler (verilmezse kayıtlardaki bütün biçimler)."""
    cikar_tek, cikar_hepsi = liste_oku(kod + "-cikar.txt", normal)
    gizle_tek, gizle_hepsi = liste_oku(kod + "-gosterilmez.txt", normal)
    harfler = set(harf_sirasi)

    ham_topla = ham is None
    ham = set() if ham_topla else ham
    genel, ozel = set(), set()
    listeli = {}           # cikar 'kelime+' madde başlarından gelen biçim → madde başları
    disarida = set()       # listede olmayan madde başlarından gelen biçimler
    gizle_listeli = set()
    madde_gorulen = set()
    for madde, bicim, ozel_mi in kayitlar:
        if ham_topla:
            ham.add(bicim)
        k = normal(bicim)
        if k is None:
            continue
        if not ozel_mi:
            m = normal(madde) if madde is not None else k
            madde_gorulen.add(m)
        if not (EN_KISA <= len(k) <= EN_UZUN) or not set(k) <= harfler:
            continue
        if ozel_mi:
            ozel.add(k)
            continue
        genel.add(k)
        if m in cikar_hepsi:
            listeli.setdefault(k, set()).add(m)
        else:
            disarida.add(k)
        if m in gizle_hepsi:
            gizle_listeli.add(k)

    # Madde başı olarak bulunmayan 'kelime+' girişleri yalnız o yazılışı kapsar
    eksik_cikar, eksik_gizle = cikar_hepsi - madde_gorulen, gizle_hepsi - madde_gorulen
    cikar_tek, gizle_tek = cikar_tek | eksik_cikar, gizle_tek | eksik_gizle
    korunan = {k for k in listeli if k in disarida and k not in cikar_tek}
    cikan = ({k for k in listeli if k not in disarida} | (genel & cikar_tek))
    suzulmus = genel - cikan
    ozel_ile_ayni = ozel & suzulmus
    # korunan biçimler sözlükte kalır ama gösterilmez
    gizli = (gizle_listeli | (suzulmus & gizle_tek) | ozel_ile_ayni | korunan) & suzulmus

    os.makedirs(CIKTI, exist_ok=True)
    for ek, kume in (("ham", ham), ("filtrelenmis", suzulmus), ("gosterilmez", gizli)):
        with open(os.path.join(CIKTI, "%s-%s-liste.txt" % (dosya_adi, ek)), "w", encoding="utf-8", newline="\n") as f:
            f.write("\n".join(sorted(kume)) + "\n")

    tablo, zor = harf_tablosu(suzulmus, harf_sirasi)

    def ornek(kume, n=25):
        return " ".join(sorted(kume)[:: max(1, len(kume) // n)][:n]) or "yok"

    print("Ham liste:", len(ham))
    print("Yalnız özel ad, kısaltma ya da Roma rakamı olduğu için çıkan:", len(ozel - genel), "  örnek:", ornek(ozel - genel))
    print("Özel adla aynı yazılan, kalan ama gösterilmeyen:", len(ozel_ile_ayni), "  örnek:", ornek(ozel_ile_ayni))
    print("%s-cikar.txt ile çıkan: %d  Süzülmüş liste: %d  Gösterilmeyen (toplam): %d" % (kod, len(cikan), len(suzulmus), len(gizli)))
    print("Çıkanlar:", " ".join(sorted(cikan)) or "yok")
    print("Masum bir kelimenin de biçimi olduğu için çıkmayan (gösterilmez):", " ".join(sorted(korunan)) or "yok")
    print("Madde başı olarak bulunmadığı için yalnız kendi yazılışı uygulanan 'kelime+' girişleri:",
          " ".join(sorted(eksik_cikar | eksik_gizle)) or "yok")
    print("Listede kalan, Roma rakamı gibi yazılanlar:", " ".join(sorted(k for k in suzulmus if roma_mi(k))) or "yok")
    print("Harf sıklıkları (binde):", " ".join("%s:%d" % (h, f) for h, f in sorted(tablo.items(), key=lambda x: -x[1])))
    print("Önerilen harf tablosu:")
    print(", ".join("%s:{freq:%d,min:1,max:%d}" % (h, f, can(f)) for h, f in tablo.items()))
    print("Zor harfler (en seyrek 9):", " ".join(zor))
    print("Yazıldı: araclar/cikti/%s-ham-liste.txt, -filtrelenmis-liste.txt, -gosterilmez-liste.txt" % dosya_adi)
    return suzulmus, gizli


# ---------- Oyun dosyaları (--oyuna-yaz) ----------

SERUVEN_SAYILARI = {3: 113, 4: 266, 5: 281, 6: 238, 7: 212, 8: 221}  # bütün dillerde aynı
FREQUENCYWORDS = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/"


def siklik_listesi(dil, sha256, normal):
    """FrequencyWords (Hermit Dave, OpenSubtitles 2018; içerik CC BY-SA 4.0) <dil>_50k listesi:
    yaygınlık sırasıyla oyundaki yazılışlar"""
    import tempfile
    yol = indir(FREQUENCYWORDS + "%s/%s_50k.txt" % (dil, dil),
                os.path.join(tempfile.gettempdir(), "konfeti_frequencywords", "%s_50k-525f9b5.txt" % dil), sha256)
    with open(yol, encoding="utf-8") as f:
        for satir in f:
            p = satir.split()
            k = normal(p[0]) if p else None
            if k:
                yield k


def seruven_sec(adaylar, sozluk, gizli):
    """Serüven hedefleri: adaylar sırasıyla (en yaygından), sözlükte olan ve gösterilmeyen olmayan kelimeler"""
    seruven = {n: [] for n in SERUVEN_SAYILARI}
    gorulen = set()
    for k in adaylar:
        n = len(k)
        if n in seruven and k not in gorulen and k in sozluk and k not in gizli and len(seruven[n]) < SERUVEN_SAYILARI[n]:
            gorulen.add(k)
            seruven[n].append(k)
    for n, liste in seruven.items():
        if len(liste) < SERUVEN_SAYILARI[n]:
            print("Uyarı:", n, "harfli Serüven kelimesi az:", len(liste))
    return {n: sorted(liste) for n, liste in seruven.items()}


def oyun_dosyalari_yaz(kod, betik, harf_sirasi, sozluk, seruven, seruven_notu, baslik):
    """diller/<kod>-kelimeler.js (sıralı sözlük, başlıkta lisans notu) ve diller/<kod>.js içindeki
    "BETİK ÜRETİR" bölümü (harf tablosu, zor harfler, joker alfabesi, Serüven kelimeleri)"""
    with open(os.path.join(ANA, "diller", kod + "-kelimeler.js"), "w", encoding="utf-8", newline="\n") as f:
        f.write(baslik)
        f.write("self.KONFETI_SOZLUK=self.KONFETI_SOZLUK||{};\nself.KONFETI_SOZLUK.%s=`\n" % kod)
        f.write("\n".join(sorted(sozluk)))  # telefon ve sunucu bu sırada ikili arama yapar
        f.write("\n`;\n")

    tablo, zor = harf_tablosu(sozluk, harf_sirasi)
    hl = ["%s:{freq:%d,min:1,max:%d}" % (h, f, can(f)) for h, f in tablo.items()]
    satirlar = ["harfTablosu:{"]
    for i in range(0, len(hl), 4):
        satirlar.append(", ".join(hl[i:i + 4]) + ("," if i + 4 < len(hl) else ""))
    satirlar += ["},", "", "/* Sözlükte en seyrek 9 harf */", "zorHarfler:[" + ",".join('"%s"' % h for h in zor) + "],", "",
                 "jokerAlfabesi:[" + ",".join('"%s"' % h for h in tablo) + "],", "",
                 "/* " + seruven_notu + " */", "seruvenKelimeleri:{"]
    for n in sorted(seruven):
        satirlar.append("%d:[%s]%s" % (n, ",".join('"%s"' % k for k in seruven[n]), "," if n != max(seruven) else ""))
    satirlar.append("},")

    yol = os.path.join(ANA, "diller", kod + ".js")
    with open(yol, encoding="utf-8") as f:
        paket = f.read()
    bas, son = "// ---- BETİK ÜRETİR (araclar/%s): başla ----\n" % betik, "// ---- BETİK ÜRETİR: bitti ----"
    i, j = paket.find(bas), paket.find(son)
    if i < 0 or j < 0:
        raise SystemExit("diller/%s.js içinde betik bölümünün işaretleri bulunamadı" % kod)
    with open(yol, "w", encoding="utf-8", newline="\n") as f:
        f.write(paket[: i + len(bas)] + "\n".join(satirlar) + "\n" + paket[j:])
    print("Yazıldı: diller/%s-kelimeler.js, diller/%s.js" % (kod, kod))
