#!/usr/bin/env python3
"""Konfeti Almanca kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_de.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_de.py --oyuna-yaz  # ayrıca diller/de-kelimeler.js ve diller/de.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynak: LanguageTool german-pos-dict (Morphy ve korrekturen.de/flexion kaynaklı), CC BY-SA 4.0; commit'e ve
SHA-256'ya sabitlenmiştir. Sözlük Morfologik CFSA2 biçiminde ikili bir dosyadır; betik bu biçimi kendisi okur.

Yaptıkları:
  1. german.dict dosyasını GitHub'dan indirir (bilgisayarın geçici klasöründe saklanır).
  2. Bütün kayıtları (çekimli biçim, madde başı, kelime türü etiketi) açar.
  3. Ham liste: sözlükteki bütün çekimli biçimler, hiç süzülmeden (dosyadaki yazımıyla).
  4. Ortak kuralları uygular (araclar/liste_ortak.py): yalnız özel ad (EIG) ya da kısaltma (ABK) olarak geçen
     biçimler ve ilk harften sonra büyük harf içeren kısaltmalar ve Roma rakamları (USA, WDR, XIV, CDs) ve hiç sesli harf
     içermeyen kısaltmalar (Kfz, Lkw; hmm gibi ünlemler hariç) çıkar; aynı yazılışın
     sıradan anlamı varsa kalır ama gösterilmez. Boşluk, tire ve rakam içerenler çıkar; Almanca dışı harfler
     vurgusu kaldırılarak alınır (CAFÉ → CAFE); ß → SS; büyük harfe çevrilir; 2–8 harf; araclar/de-cikar.txt
     listesindekiler çıkar. Ä, Ö, Ü ayrı harf olarak kalır. Bileşik kelimelerden yalnız sözlükte kayıtlı olanlar vardır.
  5. araclar/cikti/ klasörüne almanca-ham-liste.txt, almanca-filtrelenmis-liste.txt ve almanca-gosterilmez-liste.txt
     dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, seruven_sec, siklik_listesi  # noqa: E402

KAYNAK_SURUM = "a0d7adc94c13c0532e087b839159452663f7ea93"  # değişmesin diye sabitlendi
KAYNAK_ADRES = ("https://raw.githubusercontent.com/languagetool-org/german-pos-dict/" + KAYNAK_SURUM +
                "/src/main/resources/org/languagetool/resource/de/german.dict")
KAYNAK_SHA256 = "c9e1365054bc0c507e4d4de219c6a6794ae9e5616c2f6e985eb122684a8ad58b"
OZEL_ETIKETLER = {"EIG", "IG", "ABK"}  # özel ad (IG: kaynaktaki yazım hatası) ve kısaltma

HARFLER = "AÄBCDEFGHIJKLMNOÖPQRSTUÜVWXYZ"  # taşlar, alfabe sırasıyla
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_de")
SIKLIK_SHA256 = "d9e50546fd7e8b6fe6542a2b33c51d1331092b2a3916ec09f80d97856068705b"  # FrequencyWords de_50k (Serüven hedefleri)
HARF = re.compile(r"^[A-ZÄÖÜ]+$")
SESLI = re.compile(r"[aeiouyäöü]", re.I)
UNLEMLER = {"hmm", "mhm", "psst", "pst", "brr", "pfft", "sch", "tss"}  # sesli harfsiz ama kısaltma olmayanlar


def cfsa2_oku(yol):
    """Morfologik CFSA2 sözlüğündeki bütün kayıtları (bayt dizisi) sırayla verir."""
    with open(yol, "rb") as f:
        d = f.read()
    if d[:4] != b"\\fsa" or d[4] != 0xC6:
        raise SystemExit("Beklenmeyen sözlük biçimi (CFSA2 değil)")
    bayraklar = (d[5] << 8) | d[6]
    sayili = bool(bayraklar & (1 << 8))
    n = d[7]
    harita, a = d[8:8 + n], d[8 + n:]

    def vint(o):
        b = a[o]
        v, kay = b & 0x7F, 7
        while b & 0x80:
            o += 1
            b = a[o]
            v |= (b & 0x7F) << kay
            kay += 7
        return v

    def vint_atla(o):
        while a[o] & 0x80:
            o += 1
        return o + 1

    def ok_atla(o):
        b = a[o]
        o += 1
        if (b & 0x1F) == 0:
            o += 1
        if (b & 0x80) == 0:
            o = vint_atla(o)
        return o

    def ilk_ok(dugum):
        return vint_atla(dugum) if sayili else dugum

    def hedef(ok):
        if a[ok] & 0x80:  # hedef, bu düğümün son okundan hemen sonra
            while not a[ok] & 0x40:
                ok = ok_atla(ok)
            return ok_atla(ok)
        return vint(ok + (2 if (a[ok] & 0x1F) == 0 else 1))

    def etiket(ok):
        i = a[ok] & 0x1F
        return harita[i] if i > 0 else a[ok + 1]

    yigin = [(ilk_ok(hedef(ilk_ok(0))), b"")]
    while yigin:
        ok, on = yigin.pop()
        while True:
            e = on + bytes([etiket(ok)])
            if a[ok] & 0x20:
                yield e
            h = hedef(ok)
            if h:
                yigin.append((ilk_ok(h), e))
            if a[ok] & 0x40:
                break
            ok = ok_atla(ok)


def madde_basi(bicim, kod):
    """SUFFIX kodlaması: ilk bayt sondan silinecek bayt sayısı ('A' = 0), kalanı eklenecek son ek."""
    if not kod:
        return bicim
    if kod[0] == 255:
        return kod[1:]
    sil = kod[0] - 65
    return (bicim[: len(bicim) - sil] if sil else bicim) + kod[1:]


def normal(yazilis):
    """ß → SS; Ä, Ö, Ü kalır; diğer harflerin vurgusu kaldırılır (é → E); büyük harf. Taşlarda olmayan karakter varsa None."""
    yazilis = yazilis.replace("ß", "ss").replace("ẞ", "SS")
    k = "".join(c if c in "äöüÄÖÜ" else "".join(d for d in unicodedata.normalize("NFD", c) if unicodedata.category(d) != "Mn")
                for c in yazilis).upper()
    return k if HARF.match(k) else None


def kayitlar(yol):
    for kayit in cfsa2_oku(yol):
        bicim, kod, etiketler = kayit.split(b"_", 2)
        b = bicim.decode("utf-8")
        tur = etiketler.split(b":")[0].decode("utf-8")
        # özel ad, kısaltma ya da ilk harften sonra büyük harf içeren (kısaltma, Roma rakamı: USA, WDR, XIV, CDs)
        # ya da hiç sesli harf içermeyen (Kfz, Lkw; hmm gibi ünlemler hariç)
        ozel = (tur in OZEL_ETIKETLER or not b[1:].islower()
                or (not SESLI.search(b) and b.lower() not in UNLEMLER))
        yield madde_basi(bicim, kod).decode("utf-8", "replace"), b, ozel


def main():
    yol = indir(KAYNAK_ADRES, os.path.join(ONBELLEK, KAYNAK_SURUM[:7] + "-german.dict"), KAYNAK_SHA256)
    sozluk, gizli = isle("almanca", "de", normal, HARFLER, kayitlar(yol))
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("de", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("de", "sozluk_de.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/de-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk), surum=KAYNAK_SURUM[:7]))


KELIMELER_BASLIK = """/* Almanca oyun sözlüğü ({adet} kelime): LanguageTool german-pos-dict (Morphy ve korrekturen.de/flexion kaynaklı),
   commit {surum}, araclar/sozluk_de.py ile üretildi. Yapılan değişiklikler: bütün çekimli biçimler alındı; özel adlar,
   kısaltmalar ve Roma rakamları, boşluk/tire/rakam içerenler ve araclar/de-cikar.txt listesindekiler çıkarıldı; ß → SS;
   Almanca dışı harflerin vurgusu kaldırıldı (Ä, Ö, Ü korundu); 2–8 harfliler alındı; büyük harfe çevrildi.

   Kaynak: https://github.com/languagetool-org/german-pos-dict , lisans Creative Commons Attribution-ShareAlike 4.0
   International (CC BY-SA 4.0, https://creativecommons.org/licenses/by-sa/4.0/). Bu dosya da CC BY-SA 4.0 lisanslıdır.
   Lisans metninin tamamı: diller/CC-BY-SA-4.0.txt. Betik ve listeler bu deponun araclar/ klasöründedir. */
"""

if __name__ == "__main__":
    main()
