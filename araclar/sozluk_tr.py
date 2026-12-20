#!/usr/bin/env python3
"""Konfeti Türkçe kelime listeleri hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_tr.py

Kaynak: Türkçe sözlüğün indirilebilir, lisansı belli bir kaynağı bulunamadı; bu yüzden oyundaki mevcut liste
(diller/tr-kelimeler.js, eski adı words.js) ham liste olarak esas alınır. Betik oyundaki sözlük ve dil paketi
dosyalarını DEĞİŞTİRMEZ; yalnız araclar/cikti/ klasörüne yazar.

Yaptıkları:
  1. diller/tr-kelimeler.js dosyasındaki listeyi okur (ham liste).
  2. Süzer: araclar/tr-cikar.txt listesindekiler (hakaret ve ayrımcı sözcükler) çıkar.
     Çekimli biçim eklenmez. Türkçenin büyük harf kuralı korunur (i → İ, ı → I).
  3. araclar/cikti/ klasörüne turkce-ham-liste.txt ve turkce-filtrelenmis-liste.txt dosyalarını yazar.
  4. Oyundaki Serüven hedef kelimelerinden araclar/tr-gosterilmez.txt listesine girenleri ekrana yazar
     (dil paketine dokunmaz).
"""

import os
import re

ANA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(ANA, "araclar", "cikti")
HARF = re.compile(r"^[A-ZÇĞIİÖŞÜ]+$")


def buyuk(kelime):
    """Türkçe büyük harf: i → İ, ı → I; düzeltme işaretleri (â, î, û) kaldırılır."""
    kelime = kelime.strip().replace("i", "İ").replace("ı", "I").upper()
    return kelime.replace("Â", "A").replace("Î", "İ").replace("Û", "U")


def oyun_listesi():
    with open(os.path.join(ANA, "diller", "tr-kelimeler.js"), encoding="utf-8") as f:
        metin = f.read()
    return metin[metin.index("`") + 1: metin.rindex("`")].split()


def liste_oku(ad):
    """araclar/<ad>: 'kelime' (yalnız bu kelime) ve 'kelime+' (bu kelimeyle başlayan bütün kelimeler)"""
    tek, onek = set(), set()
    with open(os.path.join(ANA, "araclar", ad), encoding="utf-8") as f:
        for satir in f:
            satir = satir.split("#")[0].strip()
            if not satir:
                continue
            if satir.endswith("+"):
                onek.add(buyuk(satir[:-1]))
            else:
                tek.add(buyuk(satir))
    return tek, onek


def eslesir(kelime, tek, onek):
    return kelime in tek or any(kelime.startswith(o) for o in onek)


def main():
    ham = oyun_listesi()
    hatali = [k for k in ham if not HARF.match(k)]
    if hatali:
        print("Uyarı: harf dışı karakter içeren kelimeler:", " ".join(hatali[:20]))

    cikar_tek, cikar_onek = liste_oku("tr-cikar.txt")
    gizle_tek, gizle_onek = liste_oku("tr-gosterilmez.txt")

    cikan = sorted(k for k in set(ham) if eslesir(k, cikar_tek, cikar_onek))
    suzulmus = sorted(set(ham) - set(cikan))
    gizli = sorted(k for k in suzulmus if eslesir(k, gizle_tek, gizle_onek))

    os.makedirs(CIKTI, exist_ok=True)
    with open(os.path.join(CIKTI, "turkce-ham-liste.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(ham) + "\n")
    with open(os.path.join(CIKTI, "turkce-filtrelenmis-liste.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(suzulmus) + "\n")

    print("Ham liste:", len(ham), " Süzülmüş liste:", len(suzulmus), " Çıkarılan:", len(cikan))
    print("Çıkarılanlar:", " ".join(cikan))
    print("Sözlükte kalan ama gösterilmeyecek:", len(gizli), "—", " ".join(gizli))

    # Oyundaki Serüven hedeflerinden gösterilmemesi gerekenler (dil paketine dokunulmaz)
    with open(os.path.join(ANA, "diller", "tr.js"), encoding="utf-8") as f:
        paket = f.read()
    i = paket.find("seruvenKelimeleri")
    hedefler = set(re.findall(r'"([A-ZÇĞIİÖŞÜ]+)"', paket[i: paket.find("}", i)])) if i >= 0 else set()
    sorunlu = sorted(k for k in hedefler if eslesir(k, gizle_tek, gizle_onek) or eslesir(k, cikar_tek, cikar_onek))
    print("Oyundaki Serüven hedeflerinden listelere takılanlar:", " ".join(sorunlu) if sorunlu else "yok")
    print("Yazıldı: araclar/cikti/turkce-ham-liste.txt ve turkce-filtrelenmis-liste.txt")


if __name__ == "__main__":
    main()
