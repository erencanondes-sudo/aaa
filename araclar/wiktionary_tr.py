#!/usr/bin/env python3
"""Konfeti Türkçe Wiktionary kelime listesi (kaikki.org JSONL dökümünden).

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Döküm dosyası bu betik tarafından
indirilmez; elle indirilip araclar/indirilen/ klasörüne konur. Deponun ana klasöründe:

    python3 araclar/wiktionary_tr.py                      # araclar/indirilen/ içindeki .jsonl dosyasını okur
    python3 araclar/wiktionary_tr.py yol/dosya.jsonl      # başka bir dosya için

Tek klasörde de çalışır: betik, .jsonl dosyası, tr-cikar.txt ve (varsa) turkce-aday-duz.txt aynı klasördeyse
ve yanında depo yapısı (diller/ klasörü) yoksa, hepsini o klasörde arar ve çıktıları da oraya yazar:

    python3 wiktionary_tr.py

Betik oyundaki dosyaları DEĞİŞTİRMEZ; yalnız araclar/cikti/ klasörüne yazar. Dosyayı satır satır okur
(tamamını belleğe yüklemez); her satırdan yalnız kelime ("word"), kelime türü ("pos") ve çekimli biçim
işaretine bakar, açıklamaları atlar.

Kaynak: Wiktionary (kaikki.org / wiktextract dökümü), CC BY-SA 4.0 ve GFDL.

Alınmayanlar:
  - özel adlar (pos: name) ve büyük harf içeren kelimeler
  - deyim ve öbekler (phrase, proverb), ekler (suffix, prefix, interfix, infix, circumfix, affix),
    harf ve semboller (character, symbol, punct), kısaltmalar (abbrev)
  - boşluklu, tireli, rakamlı ya da Türkçe alfabe dışında harf (Q, W, X dahil) içeren kelimeler
  - hiç sesli harf içermeyenler (kısaltmalar: tmm, knk)
  - çekimli biçimler: bütün anlamları başka bir maddenin biçimi olarak işaretlenmiş kayıtlar (form-of)
  - araclar/tr-cikar.txt listesindekiler
Kalanlar: 2–8 harf; Türkçe büyük harf (i → İ, ı → I); â, î, û işaretleri kaldırılır.

Çıktılar (araclar/cikti/):
  turkce-wiktionary-liste.txt   kelime;kelime türleri (ör. ELMA;noun, YÜZ;noun,num,verb)
  turkce-wiktionary-duz.txt     yalnız kelimeler
Ekrana kelime sayısını ve aday listesinde (araclar/cikti/turkce-aday-duz.txt) olmayan kelime sayısını yazar.
"""

import glob
import json
import os
import re
import sys

EN_KISA, EN_UZUN = 2, 8
KLASOR = os.path.dirname(os.path.abspath(__file__))
ANA = os.path.dirname(KLASOR)
TEK_KLASOR = not os.path.isdir(os.path.join(ANA, "diller"))  # depo yapısı yoksa her şey betiğin klasöründe
INDIRILEN = KLASOR if TEK_KLASOR else os.path.join(ANA, "araclar", "indirilen")
CIKTI = KLASOR if TEK_KLASOR else os.path.join(ANA, "araclar", "cikti")
CIKAR = os.path.join(KLASOR, "tr-cikar.txt")
HARF = re.compile(r"^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]+$")  # 29 Türkçe harf (Q, W, X yok)
SESLI = re.compile(r"[AEIİOÖUÜ]")
ALINMAYAN_TURLER = {"name", "phrase", "proverb", "suffix", "prefix", "interfix", "infix", "circumfix", "affix",
                    "character", "symbol", "punct", "abbrev"}


def buyuk(kelime):
    """Türkçe büyük harf: i → İ, ı → I; düzeltme işaretleri (â, î, û) kaldırılır. Geçersizse None."""
    k = kelime.strip().replace("i", "İ").replace("ı", "I").upper()
    k = k.replace("Â", "A").replace("Î", "İ").replace("Û", "U")
    return k if HARF.match(k) else None


def liste_oku(yol):
    """tr-cikar.txt: 'kelime' (yalnız bu kelime) ve 'kelime+' (bu kelimeyle başlayan bütün kelimeler)"""
    tek, onek = set(), set()
    with open(yol, encoding="utf-8") as f:
        for satir in f:
            satir = satir.split("#")[0].strip()
            if not satir:
                continue
            if satir.endswith("+"):
                onek.add(buyuk(satir[:-1]))
            else:
                tek.add(buyuk(satir))
    return tek - {None}, onek - {None}


def cekimli_mi(kayit):
    """Bütün anlamları başka bir maddenin biçimi olarak işaretlenmişse çekimli biçimdir."""
    anlamlar = kayit.get("senses") or []
    return bool(anlamlar) and all(a.get("form_of") or "form-of" in (a.get("tags") or []) for a in anlamlar)


def dosya_bul():
    if len(sys.argv) > 1:
        return sys.argv[1]
    dosyalar = sorted(glob.glob(os.path.join(INDIRILEN, "*.jsonl")))
    if len(dosyalar) != 1:
        sys.exit("%s klasöründe tek bir .jsonl dosyası olmalı (bulunan: %d). Dosyanın yolunu betiğe verin: "
                 "python3 wiktionary_tr.py yol/dosya.jsonl" % (INDIRILEN, len(dosyalar)))
    return dosyalar[0]


def main():
    yol = dosya_bul()
    print("Okunuyor:", yol)
    cikar_tek, cikar_onek = liste_oku(CIKAR)
    kelimeler = {}
    satir_sayisi = bozuk = 0
    with open(yol, encoding="utf-8") as f:
        for satir in f:
            satir_sayisi += 1
            try:
                kayit = json.loads(satir)
            except ValueError:
                bozuk += 1
                continue
            if kayit.get("lang_code", "tr") != "tr":
                continue
            kelime, tur = kayit.get("word") or "", kayit.get("pos") or ""
            if not kelime or tur in ALINMAYAN_TURLER or not kelime.islower() or cekimli_mi(kayit):
                continue
            k = buyuk(kelime)
            if k and EN_KISA <= len(k) <= EN_UZUN and SESLI.search(k):  # sesli harfsiz: kısaltma (tmm, knk)
                kelimeler.setdefault(k, set()).add(tur)

    cikan = {k for k in kelimeler if k in cikar_tek or any(k.startswith(o) for o in cikar_onek)}
    for k in cikan:
        del kelimeler[k]

    os.makedirs(CIKTI, exist_ok=True)
    sira = sorted(kelimeler)
    with open(os.path.join(CIKTI, "turkce-wiktionary-liste.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join("%s;%s" % (k, ",".join(sorted(kelimeler[k]))) for k in sira) + "\n")
    with open(os.path.join(CIKTI, "turkce-wiktionary-duz.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(sira) + "\n")

    print("Okunan satır:", satir_sayisi, (" (okunamayan: %d)" % bozuk) if bozuk else "")
    print("tr-cikar.txt ile çıkan:", len(cikan))
    print("Wiktionary kelime listesi:", len(kelimeler))
    aday_yolu = os.path.join(CIKTI, "turkce-aday-duz.txt")
    if os.path.exists(aday_yolu):
        with open(aday_yolu, encoding="utf-8") as f:
            aday = set(f.read().split())
        print("Aday listesinde olmayan:", len(set(kelimeler) - aday))
    else:
        print("Aday listesi bulunamadı:", aday_yolu)
    print("Yazıldı:", os.path.join(CIKTI, "turkce-wiktionary-liste.txt"), "ve turkce-wiktionary-duz.txt")


if __name__ == "__main__":
    main()
