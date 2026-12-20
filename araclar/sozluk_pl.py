#!/usr/bin/env python3
"""Konfeti Lehçe kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_pl.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_pl.py --oyuna-yaz  # ayrıca diller/pl-kelimeler.js ve diller/pl.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynak: SJP.PL Lehçe yazım sözlüğü (11 Mayıs 2026 sürümü), LibreOffice/dictionaries deposundan, commit'e ve
SHA-256'ya sabitlenmiş adresten. Lisans: GPL 2, LGPL 2.1, MPL 1.1, Apache 2.0 ya da CC BY 4.0; Apache 2.0 seçildi.

Yaptıkları:
  1. Sözlüğü indirir (bilgisayarın geçici klasöründe saklanır; dosyalar ISO-8859-2 kodlamalı) ve bütün çekimlerini açar.
  2. Ham liste: bütün biçimler, hiç süzülmeden (dosyadaki yazımıyla).
  3. Ortak kuralları uygular (araclar/liste_ortak.py): yalnız özel ad (büyük harfle başlayan), kısaltma (tamamı büyük harf ya da hiç sesli harf içermeyen;
     brr, hm, pst gibi ünlemler hariç) ya da Roma rakamı olarak geçen yazılışlar çıkar; aynı yazılışın sıradan bir
     kelime anlamı da varsa kelime kalır ama gösterilmeyecekler grubuna girer. Tireli, kesme işaretli ve harf dışı
     karakter içerenler, Q, V ya da X içerenler çıkar; büyük harfe çevrilir (Ą Ć Ę Ł Ń Ó Ś Ź Ż ayrı harf olarak kalır);
     2–8 harfliler alınır (32 harf); araclar/pl-cikar.txt listesindekiler çıkar.
  4. araclar/cikti/ klasörüne lehce-ham-liste.txt, lehce-filtrelenmis-liste.txt ve lehce-gosterilmez-liste.txt
     dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, roma_mi, seruven_sec, siklik_listesi, sozlugu_ac  # noqa: E402

KAYNAK = "https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/pl_PL/pl_PL"
AFF_SHA256 = "82973651651aa930335c865b339b98db376ca3dbf3a661b70b9eeb71fdf41dca"
DIC_SHA256 = "c0848440599eb88e5aca500418d5f389e562ec2c157b63dbe39d354658ffba49"
KODLAMA = "iso8859-2"
HARFLER = "AĄBCĆDEĘFGHIJKLŁMNŃOÓPRSŚTUWYZŹŻ"  # taşlar (Q, V ve X yok)
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_pl")
SIKLIK_SHA256 = "50bf8d30d1ed4f5cedceb3e40e74d793ec6bec0f16d9f3dd0a2c9e313402e10f"  # FrequencyWords pl_50k (Serüven hedefleri)
HARF = re.compile(r"^[a-ząćęłńóśźż]+$")
SESLI = re.compile(r"[aąeęioóuy]")
# Hiç sesli harf içermeyen ama kısaltma olmayan kelimeler (ünlemler)
UNLEMLER = {"brr", "brrr", "bzz", "bzzz", "chrr", "drr", "drrr", "drrń", "ff", "fff", "frr", "frrr", "grr", "hm", "hmm",
            "hmmm", "mhm", "mmm", "mrr", "ćśś", "ćśśś", "pst", "psst", "sss", "tss", "ćś"}
# Roma rakamı gibi yazılan ama sıradan kelime olanlar (kalır, gösterilmez)
ROMA_GIBI_KELIMELER = {"mi", "ci", "li", "mdli", "mmm"}


# ---------- Yazım ----------

def normal(yazilis):
    # Python Lehçe harflerin büyüğünü doğru verir (ą → Ą, ł → Ł, ż → Ż ...)
    return yazilis.upper() if HARF.match(yazilis.lower()) else None


def ozel_mi(b):
    """Özel ad, kısaltma ya da Roma rakamı mı (dosyadaki yazımına göre)"""
    if not b.islower():
        return True  # büyük harf içeren: özel ad, halk adı, kısaltma (AGD), Roma rakamı (XIV)
    if not SESLI.search(b) and b not in UNLEMLER:
        return True  # sesli harfsiz: kısaltma (np. km, kg, btw)
    if roma_mi(b) and b not in ROMA_GIBI_KELIMELER:
        return True  # küçük harfle yazılmış Roma rakamı (ii, iii, cii)
    return False


def kayitlar():
    with open(indir(KAYNAK + ".aff", os.path.join(ONBELLEK, "pl_PL.aff"), AFF_SHA256), encoding=KODLAMA) as f:
        aff = f.read()
    with open(indir(KAYNAK + ".dic", os.path.join(ONBELLEK, "pl_PL.dic"), DIC_SHA256), encoding=KODLAMA) as f:
        dic = f.read()
    for sozcuk, bicimler in sozlugu_ac(aff, dic):
        for b in bicimler:
            yield sozcuk, b, ozel_mi(b)


def main():
    sozluk, gizli = isle("lehce", "pl", normal, HARFLER, kayitlar())
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("pl", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("pl", "sozluk_pl.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/pl-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk)))


KELIMELER_BASLIK = """/* Lehçe oyun sözlüğü ({adet} kelime): SJP.PL Lehçe yazım sözlüğü (11 Mayıs 2026 sürümü; bakımı Marek Futrega),
   LibreOffice/dictionaries deposundan; araclar/sozluk_pl.py ile üretildi. Yapılan değişiklikler: bütün çekimler açıldı;
   özel adlar, kısaltmalar, Roma rakamları, Q/V/X içerenler ve araclar/pl-cikar.txt listesindekiler çıkarıldı;
   2–8 harfliler alındı; büyük harfe çevrildi (Ą Ć Ę Ł Ń Ó Ś Ź Ż korundu).

   Polish word list derived from the SJP.PL spelling dictionary (https://sjp.pl/slownik/en/), maintained by
   Marek Futrega, licensed under the Apache License, Version 2.0 (https://www.apache.org/licenses/LICENSE-2.0).
   Modified: filtered, converted to upper case. Lisans metninin tamamı: diller/Apache-2.0.txt. Betik ve listeler bu
   deponun araclar/ klasöründedir. */
"""

if __name__ == "__main__":
    main()
