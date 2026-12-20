#!/usr/bin/env python3
"""Konfeti Fransızca kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_fr.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_fr.py --oyuna-yaz  # ayrıca diller/fr-kelimeler.js ve diller/fr.js dosyalarını yazar

--oyuna-yaz verilmezse oyundaki dosyalara dokunmaz.

Kaynak: Grammalecte / Dicollecte Fransızca yazım sözlükleri (Olivier R. ve katkıda bulunanlar), MPL 2.0.
"Hepsi" yazım çeşidi için iki dosya birleştirilir (ikisi de GitHub'dan, commit'e ve SHA-256'ya sabitlenmiş):
  - "Toutes variantes" (bütün yazım çeşitleri), sürüm 7.0: superbob/SublimeTextLanguageFrench deposundan
  - "Classique", sürüm 7.7 (en yeni): LibreOffice/dictionaries deposundan (yeni eklenen kelimeler için)
Grammalecte'nin kendi sitesindeki 7.7 "toutes variantes" dosyası bu betiğin çalıştığı yerden indirilemediği
için bu birleşim kullanıldı.

Yaptıkları:
  1. İki sözlüğü indirir (bilgisayarın geçici klasöründe saklanır) ve çekimlerini açar.
  2. Ham liste: iki sözlükteki bütün biçimler, hiç süzülmeden (dosyadaki yazımıyla).
  3. Ortak kuralları uygular (araclar/liste_ortak.py): özel adlar, kısaltmalar ve Roma rakamları (büyük harf
     içerenler ya da hiç sesli harf içermeyenler; ünlemler hariç) çıkar, aynı yazılışın sıradan anlamı varsa kalır
     ama gösterilmez; kesme işaretli, tireli ve harf dışı karakter içerenler çıkar; vurgular kaldırılır, œ → OE,
     æ → AE; büyük harfe çevrilir; 2–8 harf (26 harf, K ve W dahil); araclar/fr-cikar.txt listesindekiler çıkar.
  4. araclar/cikti/ klasörüne fransizca-ham-liste.txt, fransizca-filtrelenmis-liste.txt ve
     fransizca-gosterilmez-liste.txt dosyalarını yazar; harf sıklıklarını ve önerilen harf tablosunu ekrana yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, seruven_sec, siklik_listesi, sozlugu_ac  # noqa: E402

SUPERBOB = ("https://raw.githubusercontent.com/superbob/SublimeTextLanguageFrench/25a400ad03c7a85cdbfe201c32aff3acc515344c/"
            "fr_FR%20(all%20variants)")
LO = "https://raw.githubusercontent.com/LibreOffice/dictionaries/79195b017e6d70151337856c59e7d13d311d6630/fr_FR/dictionaries/fr"
# (önbellek adı, adres, .aff SHA-256, .dic SHA-256)
KAYNAKLAR = [
    ("toutesvariantes-7.0", SUPERBOB, "0c756a9cae09bf4c4fd8ad1fc894a800cfc65940b7914ef9bf681fea66a4f19c",
     "f98d56be522f05426ae254ecfac1d089b196ea19a35f231d8306715c19e47d9a"),
    ("classique-7.7", LO, "c176610cd5dc4846806a65ddd029f422d87978bf58f224aa44222662a16a2de5",
     "b78a868e31dd6e373b6c3217969afb898a9acde828a5e7ef97308da42218c88c"),
]
HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"  # taşlar, alfabe sırasıyla
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_fr")
SIKLIK_SHA256 = "f81f7c570b6433764da99aa30f4dfb08d81c5926301377b709af23a13b1f9596"  # FrequencyWords fr_50k (Serüven hedefleri)
HARF = re.compile(r"^[a-zàâäçéèêëîïôöùûüÿœæ]+$")
SESLI = re.compile(r"[aeiouyàâäéèêëîïôöùûüÿœæ]")
UNLEMLER = {"hm", "hmm", "chut", "pst", "psst", "brr", "brrr", "chh", "tss", "pff", "pfft", "grr", "grrr", "mmm", "zzz", "zzzz",
            "sh", "chht", "crwth", "crwths"}  # sesli harfsiz ama kısaltma olmayanlar


def duz(kelime):
    """Vurguları kaldırır, œ → OE, æ → AE, büyük harfe çevirir."""
    kelime = kelime.lower().replace("œ", "oe").replace("æ", "ae")
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")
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
                # büyük harf içeren (özel ad, kısaltma, Roma rakamı) ya da hiç sesli harf içermeyen (kısaltma, simge)
                yield sozcuk, b, not b.islower() or (not SESLI.search(b) and b not in UNLEMLER)


def main():
    sozluk, gizli = isle("fransizca", "fr", normal, HARFLER, kayitlar())
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("fr", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("fr", "sozluk_fr.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (Hermit Dave, OpenSubtitles 2018; CC BY-SA 4.0) sıklık listesinde en yaygın olanlar; "
                       "araclar/fr-gosterilmez.txt hariç", KELIMELER_BASLIK.format(adet=len(sozluk)))


KELIMELER_BASLIK = """/* Fransızca oyun sözlüğü ({adet} kelime): Grammalecte / Dicollecte Fransızca yazım sözlükleri ("toutes variantes" 7.0 ve
   "classique" 7.7 birleşimi), Olivier R. ve katkıda bulunanlar; araclar/sozluk_fr.py ile üretildi. Yapılan değişiklikler:
   çekimler açıldı; özel adlar, kısaltmalar, Roma rakamları, kesme işaretli/tireli kelimeler ve araclar/fr-cikar.txt
   listesindekiler çıkarıldı; vurgular kaldırıldı, Œ → OE, Æ → AE; 2–8 harfliler alındı; büyük harfe çevrildi.

   This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
   distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
   Dictionnaires orthographiques français, Olivier R. et contributeurs, https://grammalecte.net/
   Lisans metninin tamamı: diller/MPL-2.0.txt. Betik ve listeler bu deponun araclar/ klasöründedir. */
"""

if __name__ == "__main__":
    main()
