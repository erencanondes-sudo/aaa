#!/usr/bin/env python3
"""Konfeti Felemenkçe kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_nl.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_nl.py --oyuna-yaz  # ayrıca diller/nl-kelimeler.js ve diller/nl.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynak: OpenTaal Woordenlijst (Stichting OpenTaal), sürüm 2.20.23 (commit'e ve SHA-256'ya sabitlenmiş). Lisans:
Revised BSD License (BSD-3) ya da CC BY 3.0; BSD-3 seçildi. Liste düz metin; çekimli biçimler listede zaten var.
Listede madde başı bilgisi olmadığı için araclar/nl-cikar.txt ve nl-gosterilmez.txt dosyalarında 'kelime+'
"bu kelimeyle başlayan bütün kelimeler" demektir.

Yaptıkları:
  1. wordlist.txt (bütün liste: onaylı ve onaysız temel kelimeler, çekimler) ve romeinse-cijfers.txt (Roma rakamları)
     dosyalarını GitHub'dan, belirli bir sürüme sabitlenmiş adresten indirir (bilgisayarın geçici klasöründe saklanır).
  2. Ham liste: wordlist.txt, hiç süzülmeden.
  3. Ortak kuralları uygular (araclar/liste_ortak.py): yalnız özel ad (büyük harfle başlayan), kısaltma (noktalı, tamamı büyük harf ya da hiç sesli harf
     içermeyen; brr, hm, pst gibi ünlemler hariç) ya da Roma rakamı olarak geçen yazılışlar çıkar; aynı yazılışın
     sıradan bir kelime anlamı da varsa kelime kalır ama gösterilmeyecekler grubuna girer. Tireli, kesme işaretli,
     boşluklu ve rakamlı kelimeler çıkar; vurgu ve işaretler kaldırılır; büyük harfe çevrilir; 2–8 harfliler alınır
     (26 harf; IJ, I ve J olarak iki harf sayılır); araclar/nl-cikar.txt listesindekiler çıkar.
  4. araclar/cikti/ klasörüne felemenkce-ham-liste.txt, felemenkce-filtrelenmis-liste.txt ve
     felemenkce-gosterilmez-liste.txt dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import ANA, indir, isle, oyun_dosyalari_yaz, seruven_sec, siklik_listesi  # noqa: E402

KAYNAK_SURUM = "b250510dda431785f962019167d1415198ff3905"  # değişmesin diye sabitlendi
KAYNAK_ADRES = "https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/" + KAYNAK_SURUM + "/"
KAYNAK_SHA256 = {"wordlist.txt": "12e5fb5e3c73840b583b30016926d1f63a75e9bf1652a3a6634b2ba7c49ad7be",
                 "elements/romeinse-cijfers.txt": "e0a4cc89c85f68fc188f6158b44a013ee9d3d4cc796ce2130354274a993bfeff"}
UNLEMLER = {"brr", "hm", "hmm", "mmm", "pst", "sst", "ssst", "st", "zzz", "pff", "grr", "sh", "sjt"}

HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"  # taşlar, alfabe sırasıyla
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_nl")
SIKLIK_SHA256 = "099bd0c27b514d54284360ad9ce2b4ef7b6903b22e848b67ab10f6aa2adb4baa"  # FrequencyWords nl_50k (Serüven hedefleri)
HARF = re.compile(r"^[A-Z]+$")
SESLI = re.compile(r"[aeiouy]")


def oku(ad):
    yol = indir(KAYNAK_ADRES + ad, os.path.join(ONBELLEK, KAYNAK_SURUM[:7] + "-" + os.path.basename(ad)), KAYNAK_SHA256[ad])
    with open(yol, encoding="utf-8") as f:
        return [s.rstrip("\n") for s in f if s.strip()]


def duz(kelime):
    """Vurgu ve işaretleri kaldırır (ë → e, ï → i ...), büyük harfe çevirir."""
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")
    return kelime.upper()


def normal(yazilis):
    k = duz(yazilis)
    return k if HARF.match(k) else None


def onekler():
    """Listelerdeki 'kelime+' girişleri (bu kelimeyle başlayan bütün kelimeler)"""
    sonuc = set()
    for ad in ("nl-cikar.txt", "nl-gosterilmez.txt"):
        with open(os.path.join(ANA, "araclar", ad), encoding="utf-8") as f:
            for satir in f:
                satir = satir.split("#")[0].strip()
                if satir.endswith("+"):
                    sonuc.add(satir[:-1])
    return sorted(sonuc, key=len, reverse=True)


def ozel_mi(kelime):
    """Özel ad ya da kısaltma: büyük harfle başlayan, noktalı ya da hiç sesli harf içermeyen (ünlemler hariç)"""
    if not kelime[0].islower() or "." in kelime:
        return True
    duz_kucuk = duz(kelime).lower()
    return not SESLI.search(duz_kucuk) and duz_kucuk not in UNLEMLER


def kayitlar(liste, roma):
    on = [(duz(o), o) for o in onekler()]
    for b in liste:
        k = duz(b)
        # madde başı yerine: kelimenin başladığı (en uzun) 'kelime+' girişi, yoksa kelimenin kendisi
        madde = next((o for ko, o in on if k.startswith(ko)), b)
        yield madde, b, ozel_mi(b)
    for r in roma:
        yield None, r, True


def main():
    sozluk, gizli = isle("felemenkce", "nl", normal, HARFLER,
         kayitlar(oku("wordlist.txt"), oku("elements/romeinse-cijfers.txt")))
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("nl", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("nl", "sozluk_nl.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/nl-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk), surum=KAYNAK_SURUM[:7]))


KELIMELER_BASLIK = """/* Felemenkçe oyun sözlüğü ({adet} kelime): OpenTaal Woordenlijst 2.20.23 (Stichting OpenTaal), commit {surum};
   araclar/sozluk_nl.py ile üretildi. Yapılan değişiklikler: özel adlar, kısaltmalar, Roma rakamları, boşluk/tire/kesme
   işareti içerenler ve araclar/nl-cikar.txt listesindekiler çıkarıldı; vurgular kaldırıldı; IJ iki harf (I, J) olarak
   yazıldı; 2–8 harfliler alındı; büyük harfe çevrildi.

   Kaynak: https://github.com/OpenTaal/opentaal-wordlist , © Stichting OpenTaal, Revised BSD License (BSD-3).
   Lisans metninin tamamı ve koşulları: diller/OpenTaal-LICENSE.txt. Betik ve listeler bu deponun araclar/
   klasöründedir. */
"""

if __name__ == "__main__":
    main()
