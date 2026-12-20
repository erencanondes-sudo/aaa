#!/usr/bin/env python3
"""Konfeti İspanyolca kelime listeleri (ve istenirse dil paketi) hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_es.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_es.py --oyuna-yaz  # ayrıca diller/es-kelimeler.js ve diller/es.js dosyalarını yazar

Kaynak: RLA-ES (Recursos Lingüísticos Abiertos del Español) v2.9 yazım sözlükleri: genel "es" sözlüğü ve 23 bölge
sözlüğünün (Arjantin, Meksika, İspanya vb.; "vos" çekimleri bölge sözlüklerinde) birleşimi. Lisans: GPL 3, LGPL 3 ya
da MPL 1.1; MPL 1.1 seçildi. Serüven hedefleri için FrequencyWords (Hermit Dave, OpenSubtitles 2018) sıklık listesi,
CC BY-SA 4.0. Bütün kaynaklar sürüme ve SHA-256 sağlama toplamına sabitlenmiştir. Bölge sözlüklerindeki bir kural hatası
(-uir fiillerinde "fluamos" gibi yanlış biçimler) betikte düzeltilir.

Yaptıkları:
  1. Sözlükleri indirir (bilgisayarın geçici klasöründe saklanır) ve çekimlerini açar.
  2. Ortak kuralları uygular (araclar/liste_ortak.py): özel adlar ve markalar (büyük harf içerenler), kısaltmalar (büyük
     harf ya da hiç sesli harf içermeyenler) ve Roma rakamları çıkar,
     aynı yazılışın sıradan anlamı varsa kalır ama gösterilmez; harf dışı karakter içerenler, K ya da W içerenler ve
     araclar/es-cikar.txt listesindekiler çıkar; vurgular kaldırılır (Ñ kalır, Ü → U); 2–8 harf; büyük harf.
  3. araclar/cikti/ klasörüne ispanyolca-ham-liste.txt, ispanyolca-filtrelenmis-liste.txt ve
     ispanyolca-gosterilmez-liste.txt dosyalarını yazar.
  4. --oyuna-yaz ile: diller/es-kelimeler.js ve diller/es.js içindeki "BETİK ÜRETİR" bölümünü (harf tablosu, zor harfler,
     joker alfabesi, Serüven hedef kelimeleri) yeniden yazar.
"""

import os
import re
import sys
import tempfile
import unicodedata
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir, isle, oyun_dosyalari_yaz, seruven_sec, siklik_listesi, sozlugu_ac  # noqa: E402

RLA_SURUM = "v2.9"
RLA_ADRES = "https://github.com/sbosio/rla-es/releases/download/" + RLA_SURUM + "/"
# Sözlük dosyası adı → SHA-256 (genel sözlük ve 23 bölge sözlüğü)
RLA_DOSYALARI = {
    "es": "b08a1a0e3e044697f63a67184f591f7e2c37bbb53bbfbb4780bcbd84929d6e8c",
    "es_AR": "e1793f41a686e86b9c59ede1d53046dcbdc43e449ae7640ea340c88dd0e78f5c",
    "es_BO": "4593bd3d386402d356209966176f6151a2a69de302bd9ac1b3d3a68a18310ff7",
    "es_CL": "efe92c2939622c6a5793e5d3dde5c617b8cb86a6d0aae6058f6be6ab2fc23a2e",
    "es_CO": "d47ff4cf5cab98577d9a1913e226e31bc8ade9334c15fd389b97ddc0341a2901",
    "es_CR": "60d5ce5a47cf78284bf60ac7aef7024d62bec3d89360f2254ca40ec649c56863",
    "es_CU": "bb488f6601a5c131cd52afa5c8de2c02c6f442d7e742bace2d5c69a5baeb18be",
    "es_DO": "98836c4a19430d88dcb78ed8d74061e1f19c28e8d9378e357779bb4f0ee44d5e",
    "es_EC": "33c723d36f447a8c5893f8ffdc00784d156dd5fe75fbf8bba88879472de24ba2",
    "es_ES": "3eea87836b24b6004aa1ee6fd285b6c71774b0996aec70d096d75d5526efb4ac",
    "es_GQ": "b15ee5aada122079f0167a25152b41944a3a561a49c470f708128ca0c9937335",
    "es_GT": "273f152ce66c204c76478a9451f1062247c9043663fb73335eca17ee9b725464",
    "es_HN": "d08fb5aae91bde07ee7ae26c721bde76621d71ba1767c5c5f12094a88dd5edbe",
    "es_MX": "8cb7b24f5797eb4749648e7808ce3fcaa80bc668add7894242a4edf2be4a6726",
    "es_NI": "de46657a0ee6d696c16935a3b118fe99419845b2ab9181c14b493f3afe65f22c",
    "es_PA": "3a4d0ad8b746c4a088cb6ea0adc1b1ed8f653965486503c1c76bd44f427d1a22",
    "es_PE": "5ed93708bb2524ae10308665aa079641dbb69d6e1bfd647b62f3b9905d542fca",
    "es_PH": "840ac1b56a32bf6a280c9e299ca59e5cf8c29ae109623cececee507bbc6a333b",
    "es_PR": "aa0a90d1329854b45b4bf42ad83048628d5a34cee80168eaf417c1a4832d929f",
    "es_PY": "eee4316f9fa65f8085235fd0025cc329870bbd7911fb607712d7f6be0c46a291",
    "es_SV": "0534c4ccb69346d7e9ffa209a56114ccc74909ebfc3e2f12cb63d60aa701f9bb",
    "es_US": "ecc457aefdd6531a608f65924118cebe22cb59faee481ae122f46c38b566624f",
    "es_UY": "9aee79535df6eaca101222ed538f9ad04c20056270c814d73700c985b8bb73b6",
    "es_VE": "65515d99ea66308b89bb238f7975c7a3acee1c060e6eaeee45865b1be8d5d38e",
}
SIKLIK_SHA256 = "dcff3ad4316192f4dc4ff7d26e637c6ff314ef1ca0f3f720c5649018a71056c0"

HARFLER = "ABCDEFGHIJLMNÑOPQRSTUVXYZ"  # taşlar (K ve W yok)
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_es")
HARF = re.compile(r"^[a-záéíóúüñ]+$")
SESLI = re.compile(r"[aeiouyáéíóúü]")
# Bölge sözlüklerindeki bir kaynak hatası: "-uir" fiillerinde yanlış "-uamos" biçimi (fluamos, huamos) üreten kural.
# Genel sözlükteki doğru koşulla değiştirilir (doğrusu fluyamos, huyamos).
AFF_DUZELTME = ("SFX I ir amos [^cs]ir", "SFX I ir amos [^csu]ir")


def duz(kelime):
    """Vurguları kaldırır (Ñ kalır, Ü → U), büyük harfe çevirir."""
    kelime = kelime.lower().replace("ñ", "\x00")
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")
    return kelime.replace("\x00", "ñ").upper()


def normal(yazilis):
    return duz(yazilis) if HARF.match(yazilis.lower()) else None


def kayitlar():
    for ad, ozet in RLA_DOSYALARI.items():
        oxt = indir(RLA_ADRES + ad + ".oxt", os.path.join(ONBELLEK, ad + "-" + RLA_SURUM + ".oxt"), ozet)
        with zipfile.ZipFile(oxt) as z:
            aff = z.read(ad + ".aff").decode("utf-8").replace(*AFF_DUZELTME)
            dic = z.read(ad + ".dic").decode("utf-8")
        for sozcuk, bicimler in sozlugu_ac(aff, dic):
            for b in bicimler:
                # büyük harf içeren (özel ad, marka, kısaltma, Roma rakamı) ya da hiç sesli harf içermeyen (kısaltma, simge)
                yield sozcuk, b, not b.islower() or not SESLI.search(b)


def main():
    sozluk, gizli = isle("ispanyolca", "es", normal, HARFLER, kayitlar())
    if "--oyuna-yaz" not in sys.argv:
        return
    seruven = seruven_sec(siklik_listesi("es", SIKLIK_SHA256, normal), sozluk, gizli)
    oyun_dosyalari_yaz("es", "sozluk_es.py", HARFLER, sozluk, seruven,
                       "FrequencyWords (OpenSubtitles 2018) sıklık listesinde en yaygın olanlar; araclar/es-gosterilmez.txt hariç",
                       KELIMELER_BASLIK.format(adet=len(sozluk), surum=RLA_SURUM))


KELIMELER_BASLIK = """/* İspanyolca oyun sözlüğü ({adet} kelime): RLA-ES (Recursos Lingüísticos Abiertos del Español) {surum},
   genel "es" ve 23 bölge yazım sözlüğünün birleşiminden araclar/sozluk_es.py ile üretildi. Yapılan değişiklikler: çekimler açıldı
   (çoğul, dişil, bütün fiil çekimleri); özel adlar, Roma rakamları, harf dışı karakter içerenler, K ya da W içerenler ve
   araclar/es-cikar.txt listesindekiler çıkarıldı; vurgular kaldırıldı (Ñ korundu); 2–8 harfliler alındı; büyük harfe çevrildi.

   Bu dosya Mozilla Public License 1.1 (MPL 1.1) kapsamındadır; RLA-ES üç lisanstan (GPL 3, LGPL 3, MPL 1.1) MPL 1.1 seçilerek kullanıldı.
   The contents of this file are subject to the Mozilla Public License Version 1.1 (the "License"); you may not use
   this file except in compliance with the License. You may obtain a copy of the License at https://www.mozilla.org/MPL/1.1/
   Software distributed under the License is distributed on an "AS IS" basis, WITHOUT WARRANTY OF ANY KIND, either
   express or implied. See the License for the specific language governing rights and limitations under the License.
   The Original Code is the RLA-ES Spanish spelling dictionary (https://github.com/sbosio/rla-es).
   The Initial Developer of the Original Code is Santiago Bosio. Contributor(s): the RLA-ES community.
   Lisans metninin tamamı: diller/MPL-1.1.txt. Bu dosyanın üretildiği betik ve listeler bu deponun araclar/ klasöründedir. */
"""

if __name__ == "__main__":
    main()
