#!/usr/bin/env python3
"""Konfeti Portekizce kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_pt.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_pt.py --oyuna-yaz  # ayrıca diller/pt-kelimeler.js ve diller/pt.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynaklar (ikisi de LibreOffice/dictionaries deposundan, commit'e ve SHA-256'ya sabitlenmiş):
  - VERO, Brezilya Portekizcesi (Raimundo Moura ve ekibi): LGPL 3 ya da MPL 2.0; MPL 2.0 seçildi.
  - Natura, Portekiz Portekizcesi (Minho Üniversitesi): GPL 2 / LGPL 2.1 / MPL 1.1; MPL 1.1 seçildi.

Yaptıkları:
  1. İki sözlüğü indirir (bilgisayarın geçici klasöründe saklanır) ve bütün çekimlerini açar ("vós" biçimleri dahil).
  2. Ham liste: iki sözlükteki bütün biçimler, hiç süzülmeden (dosyadaki yazımıyla).
  3. Ortak kuralları uygular (araclar/liste_ortak.py): özel adlar, kısaltmalar ve Roma rakamları (büyük harf
     içerenler, hiç sesli harf içermeyenler ya da küçük harfle yazılmış Roma rakamları; ünlemler ve li, mi,
     vi, xi hariç) çıkar, aynı yazılışın sıradan anlamı varsa kalır
     ama gösterilmez. Tireli, kesme işaretli ve harf dışı karakter içerenler, K, W ya da Y içerenler çıkar;
     vurgular kaldırılır (ç → C); büyük harfe çevrilir; 2–8 harf (23 harf); araclar/pt-cikar.txt listesindekiler çıkar.
  4. araclar/cikti/ klasörüne portekizce-ham-liste.txt, portekizce-filtrelenmis-liste.txt ve
     portekizce-gosterilmez-liste.txt dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, roma_mi, seruven_sec, siklik_listesi, sozlugu_ac  # noqa: E402

LO = "https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/"
# (önbellek adı, adres, .aff SHA-256, .dic SHA-256)
KAYNAKLAR = [
    ("vero-pt_BR", LO + "pt_BR/pt_BR", "21d8ad2a769a60e17e2b5ea4ef11d4d593a58b9e2a82d642ef82d6a4c5523865",
     "a38bfb26b68ece2834e79fe83e48d5792652970ace12db89d1b9674bf9933183"),
    ("natura-pt_PT", LO + "pt_PT/pt_PT", "975a209fcc892cb382fa5f34a28c391a39668661ce373ae071287809c5fcae24",
     "e29ba2d7aa8a2ad43e9cb46ac6473064b661545c87002aea90e18899d98d3cc9"),
]
HARFLER = "ABCDEFGHIJLMNOPQRSTUVXZ"  # taşlar (K, W ve Y yok)
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_pt")
SIKLIK_SHA256 = "a61d6f2ede97c5daad5fb3907b72a228f0aff12668be6d24da590d20804fa611"  # FrequencyWords pt_br_50k (Serüven hedefleri)
HARF = re.compile(r"^[a-záàâãéêíóôõúüç]+$")
SESLI = re.compile(r"[aeiouyáàâãéêíóôõúü]")
UNLEMLER = {"hm", "hmm", "psiu", "pst", "psst", "brr", "brrr", "tss", "pff", "zzz", "sh", "shh", "hum"}
# Sözlükte küçük harfle de Roma rakamları var (ii, xiv); Roma rakamı gibi yazılan bu sıradan kelimeler hariç
ROMA_GIBI_KELIMELER = {"li", "mi", "vi", "xi"}


def duz(kelime):
    """Vurguları kaldırır (ç → c dahil), büyük harfe çevirir."""
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime.lower()) if unicodedata.category(c) != "Mn")
    return kelime.upper()


def normal(yazilis):
    return duz(yazilis) if HARF.match(yazilis.lower()) else None


def kayitlar():
    for ad, adres, aff_ozet, dic_ozet in KAYNAKLAR:
        with open(indir(adres + ".aff", os.path.join(ONBELLEK, ad + ".aff"), aff_ozet), encoding="utf-8") as f:
            aff = f.read()
        with open(indir(adres + ".dic", os.path.join(ONBELLEK, ad + ".dic"), dic_ozet), encoding="utf-8") as f:
            dic = f.read()
        for sozcuk, bicimler in sozlugu_ac(aff, dic):
            for b in bicimler:
                # büyük harf içeren (özel ad, kısaltma, Roma rakamı), hiç sesli harf içermeyen (kısaltma, simge)
                # ya da küçük harfle yazılmış Roma rakamı
                yield sozcuk, b, (not b.islower() or (not SESLI.search(b) and b not in UNLEMLER)
                                  or (roma_mi(b) and b not in ROMA_GIBI_KELIMELER))


def main():
    sozluk, gizli = isle("portekizce", "pt", normal, HARFLER, kayitlar())
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("pt_br", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("pt", "sozluk_pt.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/pt-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk)))


KELIMELER_BASLIK = """/* Portekizce oyun sözlüğü ({adet} kelime): VERO (Brezilya Portekizcesi) ve Natura (Portekiz Portekizcesi) yazım
   sözlüklerinin birleşimi (LibreOffice/dictionaries); araclar/sozluk_pt.py ile üretildi. Yapılan değişiklikler: bütün
   çekimler açıldı; özel adlar, kısaltmalar, Roma rakamları, tireli kelimeler, K/W/Y içerenler ve araclar/pt-cikar.txt
   listesindekiler çıkarıldı; vurgular kaldırıldı (Ç → C); 2–8 harfliler alındı; büyük harfe çevrildi.

   VERO - Verificador Ortográfico Livre, Copyright (C) 2006 - 2013 Raimundo Santos Moura; Mozilla Public License 2.0
   (https://mozilla.org/MPL/2.0/). Dicionário Natura pt_PT, Copyright (C) 2006-2012 José João de Almeida, Rui Vilela,
   Alberto Simões, Universidade do Minho; Mozilla Public License 1.1 (https://www.mozilla.org/MPL/1.1/).
   Lisans metinlerinin tamamı: diller/MPL-2.0.txt ve diller/MPL-1.1.txt. Betik ve listeler bu deponun araclar/
   klasöründedir. */
"""

if __name__ == "__main__":
    main()
