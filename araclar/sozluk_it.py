#!/usr/bin/env python3
"""Konfeti İtalyanca kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_it.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_it.py --oyuna-yaz  # ayrıca diller/it-kelimeler.js ve diller/it.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynak: Morph-it! (Eros Zanchetta ve Marco Baroni, Bologna Üniversitesi), Creative Commons Attribution-ShareAlike 2.0
ve GNU LGPL. LanguageTool'un derlediği hâli (italian.dict, Morfologik FSA5 biçimi) commit'e ve SHA-256'ya
sabitlenmiş adresten indirilir; betik bu biçimi kendisi okur.

Yaptıkları:
  1. italian.dict dosyasını indirir (bilgisayarın geçici klasöründe saklanır) ve bütün kayıtları
     (çekimli biçim, madde başı, kelime türü) açar.
  2. Ham liste: sözlükteki bütün çekimli biçimler, hiç süzülmeden (dosyadaki yazımıyla).
  3. Ortak kuralları uygular (araclar/liste_ortak.py): yalnız özel ad (NPR), kısaltma (ABL) ya da işaret olarak
     geçen, büyük harf içeren, hiç sesli harf içermeyen ya da küçük harfle yazılmış Roma rakamı olan yazılışlar çıkar; aynı yazılışın sıradan
     bir kelime anlamı da varsa kelime kalır ama gösterilmeyecekler grubuna girer. Kesme işaretli ve harf dışı
     karakter içerenler, J, K, W, X ya da Y içerenler çıkar; vurgular kaldırılır; büyük harfe çevrilir;
     2–8 harfliler alınır (21 harf); araclar/it-cikar.txt listesindekiler çıkar.
     Bütün çekimler (şiirsel kısaltılmış biçimler dahil) kalır.
  4. araclar/cikti/ klasörüne italyanca-ham-liste.txt, italyanca-filtrelenmis-liste.txt ve
     italyanca-gosterilmez-liste.txt dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, roma_mi, seruven_sec, siklik_listesi  # noqa: E402

KAYNAK_SURUM = "9ed4d9aec7383c8963c7f9fb48ded79204ab9caf"  # değişmesin diye sabitlendi
KAYNAK_ADRES = ("https://raw.githubusercontent.com/languagetool-org/languagetool/" + KAYNAK_SURUM +
                "/languagetool-language-modules/it/src/main/resources/org/languagetool/resource/it/italian.dict")
KODLAMA = "iso-8859-15"
OZEL_TURLER = {"NPR", "ABL", "SYM", "PON", "SENT"}  # özel ad, kısaltma, işaret

KAYNAK_SHA256 = "3a0a11fb570051074e8e1fd0e15d1c34483fe0c3e557c95d0767ec567521b9f6"
HARFLER = "ABCDEFGHILMNOPQRSTUVZ"  # taşlar (J, K, W, X ve Y yok)
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_it")
SIKLIK_SHA256 = "bb96cdcb56d28342c1e909db6b2525448b7767136b7e86a2ccc649a1be66fc19"  # FrequencyWords it_50k (Serüven hedefleri)
HARF = re.compile(r"^[A-Z]+$")
SESLI = re.compile(r"[aeiouyàèéìíòóùú]")
UNLEMLER = {"hm", "hmm", "mh", "mhhh", "mmh", "mmm", "mmmh", "mmmhh", "pst", "psst", "brr", "brrr", "zzz", "sst", "ssst",
            "tsk", "pff"}  # sesli harfsiz ama kısaltma olmayanlar
# Roma rakamı gibi yazılan sıradan kelimeler
ROMA_GIBI_KELIMELER = {"di", "mi", "ci", "vi", "li"}


def fsa5_oku(yol):
    """Morfologik FSA5 sözlüğündeki bütün kayıtları (bayt dizisi) sırayla verir."""
    with open(yol, "rb") as f:
        d = f.read()
    if d[:4] != b"\\fsa" or d[4] != 5:
        raise SystemExit("Beklenmeyen sözlük biçimi (FSA5 değil)")
    gtl = d[7] & 0x0F           # hedef adresi bayt sayısı
    dugum_veri = (d[7] >> 4) & 0x0F
    a = d[8:]

    def sonraki_mi(ok):
        return a[ok + 1] & 4

    def ok_boyu(ok):
        return 2 if sonraki_mi(ok) else 1 + gtl

    def hedef(ok):
        if sonraki_mi(ok):
            return ok + ok_boyu(ok)
        v = 0
        for i in range(gtl):
            v |= a[ok + 1 + i] << (8 * i)
        return v >> 3

    def ilk_ok(dugum):
        return dugum + dugum_veri

    yigin = [(ilk_ok(hedef(ilk_ok(0))), b"")]
    while yigin:
        ok, on = yigin.pop()
        while True:
            e = on + bytes([a[ok]])
            if a[ok + 1] & 1:   # son harf (kelime burada bitiyor)
                yield e
            h = hedef(ok)
            if h:
                yigin.append((ilk_ok(h), e))
            if a[ok + 1] & 2:   # düğümün son oku
                break
            ok += ok_boyu(ok)


def madde_basi(bicim, kod):
    """SUFFIX kodlaması: ilk bayt sondan silinecek bayt sayısı ('A' = 0), kalanı eklenecek son ek."""
    if not kod:
        return bicim
    if kod[0] == 255:
        return kod[1:]
    sil = kod[0] - 65
    return (bicim[: len(bicim) - sil] if sil else bicim) + kod[1:]


def duz(kelime):
    """Vurguları kaldırır, büyük harfe çevirir."""
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")
    return kelime.upper()


def normal(yazilis):
    k = duz(yazilis)
    return k if HARF.match(k) else None


def kayitlar(yol):
    for kayit in fsa5_oku(yol):
        kayit = kayit[1:] if kayit[:1] == b"^" else kayit  # kaynaktaki baş işareti
        bicim, kod, etiket = kayit.split(b"_", 2)
        b = bicim.decode(KODLAMA)
        tur = etiket.split(b":")[0].decode(KODLAMA)
        ozel = (tur in OZEL_TURLER or not b.islower() or (not SESLI.search(b) and b not in UNLEMLER)
                or (roma_mi(b) and b not in ROMA_GIBI_KELIMELER))
        yield madde_basi(bicim, kod).decode(KODLAMA, "replace"), b, ozel


def main():
    yol = indir(KAYNAK_ADRES, os.path.join(ONBELLEK, KAYNAK_SURUM[:7] + "-italian.dict"), KAYNAK_SHA256)
    sozluk, gizli = isle("italyanca", "it", normal, HARFLER, kayitlar(yol))
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("it", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("it", "sozluk_it.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/it-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk), surum=KAYNAK_SURUM[:7]))


KELIMELER_BASLIK = """/* İtalyanca oyun sözlüğü ({adet} kelime): Morph-it! (Marco Baroni, Eros Zanchetta), LanguageTool'un derlediği hâli
   (commit {surum}); araclar/sozluk_it.py ile üretildi. Yapılan değişiklikler: özel adlar, kısaltmalar, Roma rakamları
   ve araclar/it-cikar.txt listesindekiler çıkarıldı; vurgular kaldırıldı; J, K, W, X, Y içerenler çıkarıldı;
   2–8 harfliler alındı; büyük harfe çevrildi.

   Kaynak: http://sslmitdev-online.sslmit.unibo.it/linguistics/morph-it.php , lisans Creative Commons
   Attribution-ShareAlike 2.0 (https://creativecommons.org/licenses/by-sa/2.0/) ve GNU Lesser General Public License.
   Lisans metinlerinin tamamı: diller/CC-BY-SA-2.0.txt ve diller/LGPL-2.1.txt. Betik ve listeler bu deponun araclar/
   klasöründedir. */
"""

if __name__ == "__main__":
    main()
