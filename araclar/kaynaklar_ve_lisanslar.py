#!/usr/bin/env python3
"""Kelime listelerinin kaynaklarını, sürümlerini, lisanslarını ve lisansların gerektirdiği notları tek dosyada toplar:
araclar/cikti/kaynaklar-ve-lisanslar.txt (Türkçe hariç bütün diller).

    python3 araclar/kaynaklar_ve_lisanslar.py

SCOWL'un telif notu ve OpenTaal'ın lisans dosyası, sabitlenmiş kaynaklardan olduğu gibi alınır.
"""

import os
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import CIKTI, FREQUENCYWORDS, indir  # noqa: E402
import sozluk_de  # noqa: E402
import sozluk_en  # noqa: E402
import sozluk_es  # noqa: E402
import sozluk_fr  # noqa: E402
import sozluk_it  # noqa: E402
import sozluk_nl  # noqa: E402
import sozluk_pl  # noqa: E402
import sozluk_pt  # noqa: E402

OPENTAAL_LISANS = sozluk_nl.KAYNAK_ADRES + "LICENSE.txt"
OPENTAAL_LISANS_SHA256 = "4633afec7da0033afad9271d3d4e2d5e531c255339517d65ffe15fbf6e4292d8"


def main():
    kok, _ = sozluk_en.scowl_kur()
    opentaal = open(indir(OPENTAAL_LISANS, os.path.join(tempfile.gettempdir(), "konfeti_sozluk_nl",
                                                        sozluk_nl.KAYNAK_SURUM[:7] + "-LICENSE.txt"),
                          OPENTAAL_LISANS_SHA256), encoding="utf-8").read()
    opentaal = opentaal[opentaal.index("# English license stipulations"):].rstrip()

    es_dosyalar = "\n".join("     %s.oxt  SHA-256 %s" % (ad, oz) for ad, oz in sozluk_es.RLA_DOSYALARI.items())
    fr_dosyalar = "\n".join("     %s: %s.aff / .dic\n       SHA-256 %s / %s" % k for k in sozluk_fr.KAYNAKLAR)
    pt_dosyalar = "\n".join("     %s: %s.aff / .dic\n       SHA-256 %s / %s" % k for k in sozluk_pt.KAYNAKLAR)

    siklik_dosyalar = "\n".join("     %s_50k.txt  SHA-256 %s" % (d, m.SIKLIK_SHA256) for d, m in (
        ("es", sozluk_es), ("de", sozluk_de), ("fr", sozluk_fr), ("it", sozluk_it), ("pt_br", sozluk_pt), ("nl", sozluk_nl),
        ("pl", sozluk_pl)))
    metin = METIN.format(
        scowl_surum=sozluk_en.SCOWL_SURUM, scowl_adres=sozluk_en.SCOWL_ADRES, scowl_sha=sozluk_en.SCOWL_SHA256,
        scowl_telif=sozluk_en.telif_notu(kok),
        rla_surum=sozluk_es.RLA_SURUM, rla_adres=sozluk_es.RLA_ADRES, es_dosyalar=es_dosyalar,
        siklik_adres=FREQUENCYWORDS, siklik_dosyalar=siklik_dosyalar,
        de_adres=sozluk_de.KAYNAK_ADRES, de_sha=sozluk_de.KAYNAK_SHA256,
        fr_dosyalar=fr_dosyalar,
        it_adres=sozluk_it.KAYNAK_ADRES, it_sha=sozluk_it.KAYNAK_SHA256,
        pt_dosyalar=pt_dosyalar,
        nl_adres=sozluk_nl.KAYNAK_ADRES, nl_sha=sozluk_nl.KAYNAK_SHA256["wordlist.txt"],
        nl_roma_sha=sozluk_nl.KAYNAK_SHA256["elements/romeinse-cijfers.txt"], opentaal=opentaal,
        pl_adres=sozluk_pl.KAYNAK, pl_aff=sozluk_pl.AFF_SHA256, pl_dic=sozluk_pl.DIC_SHA256,
    )
    os.makedirs(CIKTI, exist_ok=True)
    with open(os.path.join(CIKTI, "kaynaklar-ve-lisanslar.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write(metin)
    print("Yazıldı: araclar/cikti/kaynaklar-ve-lisanslar.txt")


METIN = """KONFETİ KELİME LİSTELERİ: KAYNAKLAR, SÜRÜMLER, LİSANSLAR VE LİSANS NOTLARI
(Türkçe hariç. Bu dosya araclar/kaynaklar_ve_lisanslar.py ile üretilir.)

Bütün listeler araclar/sozluk_<dil>.py betikleriyle üretilir. Kaynak dosyalar commit'e ya da sürüme ve SHA-256
sağlama toplamına sabitlenmiştir; sağlama toplamı tutmazsa betik dosyayı bir kez yeniden indirir, yine tutmazsa durur.
Listelerde yapılan değişiklikler (bütün dillerde): çekimler açıldı; özel adlar, kısaltmalar, Roma rakamları, harf dışı
karakter içerenler ve o dilin taşlarında olmayan harfleri içerenler çıkarıldı; vurgular dilin kurallarına göre
kaldırıldı; 2–8 harfliler alındı; büyük harfe çevrildi; hakaret ve ayrımcı sözcükler (araclar/<dil>-cikar.txt)
çıkarıldı. Bu listeler kaynak sözlüklerden türetilmiş (değiştirilmiş) çalışmalardır.

Lisans metinlerinin tamamı oyunla birlikte diller/ klasöründe dağıtılır: MPL-1.1.txt, MPL-2.0.txt, CC-BY-SA-4.0.txt,
CC-BY-SA-2.0.txt, LGPL-2.1.txt, OpenTaal-LICENSE.txt (BSD-3), Apache-2.0.txt, SCOWL-Copyright.txt, FrequencyWords.txt.


==========================================================================================
İNGİLİZCE
==========================================================================================
Kaynak:   SCOWL / English Speller Database (ESDB, eski adı SCOWLv2), Kevin Atkinson ve katkıda bulunanlar
Sürüm:    commit {scowl_surum} (3 Aralık 2026)
Adres:    {scowl_adres}
SHA-256:  {scowl_sha}
Seçim:    95 boyutu (en büyük), ABD + İngiltere (-ise, -ize) + Kanada + Avustralya yazımları, değişke düzeyi 1,
          bilgisayar argosu (hacker) dahil. Bu sürümde DEC kaynaklı kelime yoktur.
Lisans:   BSD uyumlu izin notu. Not aynen korunmalıdır. Avustralya İngilizcesi ('D' yazım kodu) ve 80'den büyük
          boyut kullanıldığı için "=== AU" ve "=== UKACD" bölümleri de geçerlidir. Lisans notu (Copyright
          dosyasından, olduğu gibi):

{scowl_telif}


==========================================================================================
İSPANYOLCA
==========================================================================================
Kaynak:   RLA-ES (Recursos Lingüísticos Abiertos del Español), Santiago Bosio ve RLA-ES topluluğu
Sürüm:    {rla_surum}: genel "es" sözlüğü ve 23 bölge sözlüğünün birleşimi
Adres:    {rla_adres}<dosya>
{es_dosyalar}
Lisans:   GPL 3, LGPL 3 ya da MPL 1.1 (üçlü lisans); MPL 1.1 seçildi.
Gereken not:
   The contents of this file are subject to the Mozilla Public License Version 1.1 (the "License"); you may not use
   this file except in compliance with the License. You may obtain a copy of the License at https://www.mozilla.org/MPL/1.1/
   Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either
   express or implied. See the License for the specific language governing rights and limitations under the License.
   The Original Code is the RLA-ES Spanish spelling dictionary (https://github.com/sbosio/rla-es).
   The Initial Developer of the Original Code is Santiago Bosio. Contributor(s): the RLA-ES community.
   MPL gereği: değiştirilmiş dosyanın kaynağı (betik ve listeler) erişilebilir olmalı; değişiklikler belirtilmeli.



==========================================================================================
ALMANCA
==========================================================================================
Kaynak:   LanguageTool german-pos-dict (Morphy dışa aktarımı, korrekturen.de/flexion ile genişletilmiş)
Sürüm:    commit a0d7adc94c13c0532e087b839159452663f7ea93
Adres:    {de_adres}
SHA-256:  {de_sha}
Lisans:   Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)
Gereken not (atıf, lisans bağlantısı, değişiklik bildirimi; türetilmiş liste de CC BY-SA 4.0 ile paylaşılmalı):
   Almanca kelime listesi: LanguageTool german-pos-dict (https://github.com/languagetool-org/german-pos-dict),
   kaynağı Morphy (http://morphy.wolfganglezius.de/) ve korrekturen.de/flexion; lisans CC BY-SA 4.0
   (https://creativecommons.org/licenses/by-sa/4.0/). Değiştirildi: süzüldü ve büyük harfe çevrildi (yukarıya bakın).
   Bu liste de CC BY-SA 4.0 lisanslıdır.


==========================================================================================
FRANSIZCA
==========================================================================================
Kaynak:   Grammalecte / Dicollecte Fransızca yazım sözlükleri, Olivier R. ve katkıda bulunanlar
Sürüm:    "Toutes variantes" (bütün yazım çeşitleri) 7.0 + "Classique" 7.7 birleşimi
          (Grammalecte'nin sitesi bu ortamdan erişilemediği için 7.7 "toutes variantes" yerine bu birleşim kullanıldı)
{fr_dosyalar}
Lisans:   Mozilla Public License 2.0
Gereken not:
   This Source Code Form is subject to the terms of the Mozilla Public License, v. 2.0. If a copy of the MPL was not
   distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.
   Dictionnaires orthographiques français, Olivier R. et contributeurs, https://grammalecte.net/
   MPL gereği: değiştirilmiş dosyanın kaynağı erişilebilir olmalı.


==========================================================================================
İTALYANCA
==========================================================================================
Kaynak:   Morph-it! (Marco Baroni ve Eros Zanchetta), LanguageTool'un derlediği hâli (italian.dict)
Sürüm:    LanguageTool commit 9ed4d9aec7383c8963c7f9fb48ded79204ab9caf
Adres:    {it_adres}
SHA-256:  {it_sha}
Lisans:   Creative Commons Attribution-ShareAlike 2.0 ve GNU LGPL (kaynakta ikisi birlikte belirtiliyor)
Gereken not:
   İtalyanca kelime listesi Morph-it! (Marco Baroni, Eros Zanchetta; https://docs.sslmit.unibo.it/doku.php?id=resources:morph-it)
   verilerinden türetildi; lisans Creative Commons Attribution-ShareAlike 2.0
   (https://creativecommons.org/licenses/by-sa/2.0/) ve GNU LGPL. Değiştirildi: süzüldü ve büyük harfe çevrildi.
Not:      Wiktionary (kaikki.org) ile tamamlama yapılmadı: kaikki.org bu ortamdan erişilemiyor.


==========================================================================================
PORTEKİZCE
==========================================================================================
Kaynaklar (LibreOffice/dictionaries, commit 79195b017e6d70151337856c59e7d13d311d6630):
{pt_dosyalar}
1) VERO, Brezilya Portekizcesi, sürüm 3.2, Raimundo Santos Moura ve ekibi
   Lisans: LGPL 3 ya da Mozilla Public License (ikili lisans); MPL 2.0 seçildi.
   Gereken not: "VERO - Verificador Ortográfico Livre, Copyright (C) 2006 - 2013 Raimundo Santos Moura,
   https://pt-br.libreoffice.org/projetos/projeto-vero-verificador-ortografico/ ; Mozilla Public License 2.0
   (https://mozilla.org/MPL/2.0/)."
2) Natura, Portekiz Portekizcesi, José João de Almeida, Rui Vilela, Alberto Simões (Universidade do Minho)
   Lisans: GPL 2 / LGPL 2.1 / MPL 1.1 (üçlü); MPL 1.1 seçildi.
   Gereken not: "Dicionário Natura pt_PT, Copyright (C) 2006-2012 José João de Almeida, Rui Vilela, Alberto Simões,
   Universidade do Minho, http://natura.di.uminho.pt/ ; Mozilla Public License 1.1 (https://www.mozilla.org/MPL/1.1/)."
   MPL gereği: değiştirilmiş dosyaların kaynağı erişilebilir olmalı.


==========================================================================================
FELEMENKÇE
==========================================================================================
Kaynak:   OpenTaal Woordenlijst (Stichting OpenTaal), sürüm 2.20.23
Sürüm:    commit b250510dda431785f962019167d1415198ff3905
Adres:    {nl_adres}wordlist.txt  (SHA-256 {nl_sha})
          {nl_adres}elements/romeinse-cijfers.txt  (SHA-256 {nl_roma_sha})
Lisans:   Revised BSD License (BSD-3) ya da CC BY 3.0; BSD-3 seçildi.
Gereken not: OpenTaal, LICENSE.txt dosyasının her kopyayla birlikte tutulmasını istiyor. İngilizce bölümü ve
BSD-3 metni (olduğu gibi):

{opentaal}


==========================================================================================
LEHÇE
==========================================================================================
Kaynak:   SJP.PL Lehçe yazım sözlüğü (bakımı yapan: Marek Futrega), 11 Mayıs 2026 sürümü
Sürüm:    LibreOffice/dictionaries commit 79195b017e6d70151337856c59e7d13d311d6630
Adres:    {pl_adres}.aff / .dic
SHA-256:  {pl_aff} / {pl_dic}
Lisans:   GPL, LGPL, MPL, Apache 2.0 ya da Creative Commons ShareAlike; Apache 2.0 seçildi.
Gereken not (Apache 2.0: lisans metninin bir kopyası verilmeli, değiştirilen dosyalarda değişiklik belirtilmeli):
   Polish word list derived from the SJP.PL spelling dictionary (https://sjp.pl/slownik/en/), maintained by
   Marek Futrega, licensed under the Apache License, Version 2.0 (https://www.apache.org/licenses/LICENSE-2.0).
   Modified: filtered, converted to upper case (see above).


==========================================================================================
KELİME SERÜVENİ HEDEF KELİMELERİ (İspanyolca, Almanca, Fransızca, İtalyanca, Portekizce, Felemenkçe, Lehçe)
==========================================================================================
Kaynak:   FrequencyWords (Hermit Dave), OpenSubtitles 2018 sıklık listeleri (Portekizcede Brezilya listesi)
Adres:    {siklik_adres}<dil>/<dil>_50k.txt
{siklik_dosyalar}
Lisans:   İçerik CC BY-SA 4.0 (kod MIT). Gereken not: "FrequencyWords by Hermit Dave
          (https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)".
          Seçilen hedef kelime listeleri de CC BY-SA 4.0 ile paylaşılır. İngilizce hedefler SCOWL 35 boyutundan seçilir.
"""

if __name__ == "__main__":
    main()
