#!/usr/bin/env python3
"""Konfeti İngilizce kelime listeleri (ve istenirse dil paketi) hazırlama betiği.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_en.py              # yalnız araclar/cikti/ klasörüne listeleri yazar
    python3 araclar/sozluk_en.py --oyuna-yaz  # ayrıca diller/en-kelimeler.js ve diller/en.js dosyalarını yazar

Kaynak: SCOWL (Spell Checker Oriented Word Lists; yeni adı English Speller Database, ESDB), Kevin Atkinson ve
katkıda bulunanlar; BSD uyumlu lisans (notu Copyright dosyasından alınır). Sürüm commit'e ve SHA-256'ya sabitlenmiştir.

Yaptıkları:
  1. SCOWL'u GitHub'dan indirir ve veritabanını kurar (bilgisayarın geçici klasöründe saklanır; ilk kurulum yaklaşık
     1 dakika sürer).
  2. Ham liste: en büyük boyut (95), ABD + İngiltere (-ise ve -ize) + Kanada + Avustralya yazımları, değişke düzeyi 1,
     hiçbir süzme olmadan.
  3. Ortak kuralları uygular (araclar/liste_ortak.py): kısaltmalar (SCOWL'un kısaltma işaretliler, büyük harf ya da hiç
     sesli harf içermeyenler; brr, nth, cwm gibi kelimeler hariç), özel adlar (büyük harf içerenler) ve Roma rakamları
     çıkar, aynı yazılışın sıradan anlamı varsa kalır ama gösterilmez; kesme işaretli, tireli, boşluklu, rakamlı
     kelimeler çıkar; bilgisayar argosu (hacker) dahil; vurgular kaldırılır; 2–8 harf; araclar/en-cikar.txt
     listesindekiler çıkar.
  4. araclar/cikti/ klasörüne ingilizce-ham-liste.txt, ingilizce-filtrelenmis-liste.txt ve
     ingilizce-gosterilmez-liste.txt dosyalarını yazar.
  5. --oyuna-yaz ile: diller/en-kelimeler.js (lisans notuyla) ve diller/en.js içindeki "BETİK ÜRETİR" bölümünü
     (harf tablosu, zor harfler, joker alfabesi, SCOWL 35 boyutundan Serüven hedef kelimeleri) yeniden yazar.

DEC kaynağı: SCOWL'un bu sürümünde DEC kaynaklı kelime yoktur (kaynak işaretleri: coca, moby, ukacd vb.).
"""

import hashlib
import os
import re
import sqlite3
import subprocess
import sys
import tempfile
import unicodedata
import zipfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from liste_ortak import indir as indir_denetle, isle, oyun_dosyalari_yaz, seruven_sec  # noqa: E402

# SCOWLv2 / ESDB (v2 dalı, 3 Aralık 2026 tarihli sürüm; değişmesin diye sabitlendi)
SCOWL_SURUM = "92f7c7b7943e0f51d29a267cb5f402d5ed78f28b"
SCOWL_ADRES = "https://github.com/en-wl/wordlist/archive/" + SCOWL_SURUM + ".zip"
SCOWL_SHA256 = "a4984b738648ed3d8f565fb04f15c7d837f3281b88726758025b30ab859d4fd1"

BOYUT = "95"            # sözlük boyutu (en büyük)
SERUVEN_BOYUTU = "35"   # Serüven hedefleri bu boyuttaki (en yaygın) kelimelerden
YAZIMLAR = "A,B,Z,C,D"  # ABD, İngiltere (-ise ve -ize), Kanada, Avustralya
KATEGORILER = "--categories=hacker"  # bilgisayar argosu dahil; Roma rakamları kategorisi dahil değil
DEGISKE = "1"

ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_en")


def scowl_kur():
    """SCOWL'u açar ve veritabanını kurar; (SCOWL klasörü, veritabanı yolu) döndürür."""
    klasor = os.path.join(ONBELLEK, SCOWL_SURUM)
    vt = os.path.join(ONBELLEK, "scowl-" + SCOWL_SURUM + ".db")
    if not os.path.isdir(klasor):
        z = indir_denetle(SCOWL_ADRES, os.path.join(ONBELLEK, "wordlist-" + SCOWL_SURUM + ".zip"), SCOWL_SHA256)
        with zipfile.ZipFile(z) as zz:
            zz.extractall(klasor + ".gecici")
        os.replace(klasor + ".gecici", klasor)
    kok = next(os.path.dirname(os.path.join(d, "combine.py")) for d, _, dosyalar in os.walk(klasor) if "combine.py" in dosyalar)
    if not os.path.exists(vt):
        print("SCOWL veritabanı kuruluyor (yaklaşık 1 dakika)...")
        subprocess.run([sys.executable, "combine.py", "create-db", vt + ".gecici"], cwd=kok, check=True)
        os.replace(vt + ".gecici", vt)
    return kok, vt


def kelime_listesi(kok, vt, *secenekler):
    sonuc = subprocess.run([sys.executable, "-m", "libscowl", "--db", vt, "word-list"] + list(secenekler),
                           cwd=kok, check=True, capture_output=True, text=True, encoding="utf-8")
    return [s for s in sonuc.stdout.split("\n") if s]


HARF = re.compile(r"^[a-z]+$")
HARFLER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
SESLI = re.compile(r"[aeiouy]")
# Hiç sesli harf içermeyen ama kısaltma olmayan kelimeler (ünlemler, Galce kökenli kelimeler); diğerleri kısaltma sayılır
SESLISIZ_KELIMELER = {"brr", "brrr", "crwth", "crwths", "cwm", "cwms", "cwtch", "hmm", "mhm", "mm", "mmm", "nth",
                      "pfft", "phpht", "pht", "psst", "pssts", "pst", "psts", "pwn", "pwns", "sh", "shh", "shhh",
                      "tsk", "tsks", "zzz"}


def duz(kelime):
    kelime = "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")
    return kelime.upper()


def normal(yazilis):
    return duz(yazilis) if HARF.match(yazilis.lower()) else None


def madde_haritasi(vt):
    """Biçim (vurgusuz, harf büyüklüğü korunarak) → SCOWL'daki madde başları"""
    db = sqlite3.connect(vt)
    harita = {}
    for bicim, madde in db.execute("select w.word, l.word from words w join words l on l.word_id = w.lemma_id"):
        harita.setdefault(deaccent(bicim), set()).add(deaccent(madde))
    db.close()
    return harita


def deaccent(kelime):
    return "".join(c for c in unicodedata.normalize("NFD", kelime) if unicodedata.category(c) != "Mn")


def kayitlar(liste, harita):
    for w in liste:
        # büyük harf içeren (özel ad, kısaltma, Roma rakamı) ya da sesli harf içermeyen (kısaltma, simge: kg, ftp)
        ozel = not w.islower() or (not SESLI.search(w) and w not in SESLISIZ_KELIMELER)
        for m in harita.get(w, {w}):
            yield m, w, ozel


def telif_notu(kok):
    """SCOWL'un Copyright dosyasındaki lisans notu, olduğu gibi: genel not, Avustralya İngilizcesi (=== AU) ve 80'den
    büyük boyutlar (=== UKACD) bölümleri. Afiks dosyası ve WordNet bölümleri bu listeler için geçerli değildir."""
    with open(os.path.join(kok, "Copyright"), encoding="utf-8") as f:
        metin = f.read()
    return metin[: metin.index("=== Affix file")].rstrip()


def main():
    kok, vt = scowl_kur()

    ham = kelime_listesi(kok, vt, BOYUT, YAZIMLAR, DEGISKE, "--no-word-filter")
    sec = ["--deaccent", "--wo-poses", "abbr", KATEGORILER]
    temiz = kelime_listesi(kok, vt, BOYUT, YAZIMLAR, DEGISKE, *sec)
    sozluk, gizli = isle("ingilizce", "en", normal, HARFLER,
                         kayitlar(temiz, madde_haritasi(vt)), ham=set(ham))
    if "--oyuna-yaz" not in sys.argv:
        return
    yaygin = {k.upper() for k in kelime_listesi(kok, vt, SERUVEN_BOYUTU, YAZIMLAR, DEGISKE, *sec) if HARF.match(k)}
    # Serüven: 35 boyutundaki yaygın kelimelerden, sabit bir sırayla (her çalıştırmada aynı sonuç)
    seruven = seruven_sec(sorted(yaygin, key=lambda k: hashlib.sha1(k.encode()).hexdigest()), sozluk, gizli)
    oyun_dosyalari_yaz("en", "sozluk_en.py", HARFLER, sozluk, seruven,
                       "SCOWL 35 boyutundaki (en yaygın) kelimelerden seçildi; araclar/en-gosterilmez.txt hariç",
                       KELIMELER_BASLIK.format(adet=len(sozluk), surum=SCOWL_SURUM[:7], telif=telif_notu(kok)))


KELIMELER_BASLIK = """/* İngilizce oyun sözlüğü ({adet} kelime): SCOWL / English Speller Database (ESDB) {surum}, 95 boyutu,
   ABD, İngiltere, Kanada ve Avustralya yazımları, bilgisayar argosu dahil; araclar/sozluk_en.py ile üretildi. 2–8 harf; özel ad, kısaltma, Roma rakamı, kesme işaretli kelime yok;
   vurgular kaldırıldı; hakaret ve ayrımcı sözcükler (araclar/en-cikar.txt) çıkarıldı.
   Aşağıdaki telif notu lisans gereği aynen kalmalı (SCOWL'un Copyright dosyasından alınır).

{telif} */
"""

if __name__ == "__main__":
    main()
