#!/usr/bin/env python3
"""Sıklık listelerini oyundaki yazılışa çevirir; İngilizce 60 ve 70 boyutlarını hazırlar. Oyunun dosyalarına yazmaz.

    python3 siklik.py <oyun klasörü>     → veri/<dil>.tsv (kelime, milyonda kaç kez), veri/en60.json, veri/en70.json

Sıklık: FrequencyWords (Hermit Dave, OpenSubtitles 2018), içerik CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords, commit 525f9b560de45753a5ea01069454e72e9aa541c6.
Yazılış kuralı her dilin kendi betiğindeki normal() işlevidir (araclar/sozluk_<dil>.py).
Aynı yazılışa düşenler toplanır (está + esta → ESTA). Türkçeyi ../olcum-v1/tr_kok.py hazırladı."""
import importlib, json, os, sys, urllib.request

sys.dont_write_bytecode = True
oyun = os.path.abspath(sys.argv[1])
sys.path.insert(0, os.path.join(oyun, "araclar"))
import liste_ortak  # noqa: E402

ADRES = "https://raw.githubusercontent.com/hermitdave/FrequencyWords/525f9b560de45753a5ea01069454e72e9aa541c6/content/2018/%s/%s_full.txt"
KAYNAK = {"tr": "tr", "en": "en", "es": "es", "de": "de", "fr": "fr", "it": "it", "pt": "pt_br", "nl": "nl", "pl": "pl"}
os.makedirs("veri", exist_ok=True)
os.makedirs("indirilen", exist_ok=True)


def sozluk_oku(kod):
    with open(os.path.join(oyun, "diller", kod + "-kelimeler.js"), encoding="utf-8") as f:
        m = f.read()
    m = m[m.index("KONFETI_SOZLUK." + kod + "=`"):]
    return set(m[m.index("`") + 1: m.rindex("`")].split())


for kod, ad in KAYNAK.items():
    yol = "indirilen/%s_full.txt" % ad
    if not os.path.exists(yol):
        print("İndiriliyor:", ad)
        urllib.request.urlretrieve(ADRES % (ad, ad), yol + ".gecici")
        os.replace(yol + ".gecici", yol)
    if kod == "tr":
        continue
    normal, sozluk = importlib.import_module("sozluk_" + kod).normal, sozluk_oku(kod)
    say, toplam = {}, 0
    with open(yol, encoding="utf-8") as f:
        for s in f:
            p = s.split()
            if len(p) != 2:
                continue
            n = int(p[1])
            toplam += n
            k = normal(p[0])
            if k in sozluk:
                say[k] = say.get(k, 0) + n
    with open("veri/%s.tsv" % kod, "w", encoding="utf-8") as f:
        for k in sorted(say):
            f.write("%s\t%.5g\n" % (k, say[k] / toplam * 1e6))
    print("%s: toplam simge %d milyon, sözlük %d, sıklığı olan %d, simgelerin sözlükte olanı %%%.1f"
          % (kod, toplam / 1e6, len(sozluk), len(say), 100 * sum(say.values()) / toplam))

# İngilizce boyutları: oyunun kendi betiğiyle, yalnız boyut değiştirilerek
en = importlib.import_module("sozluk_en")
liste_ortak.CIKTI = os.path.abspath("indirilen")
kok, vt = en.scowl_kur()
sec = ["--deaccent", "--wo-poses", "abbr", en.KATEGORILER]
harita = en.madde_haritasi(vt)
for boyut in ("60", "70", "95"):
    temiz = en.kelime_listesi(kok, vt, boyut, en.YAZIMLAR, en.DEGISKE, *sec)
    eski, sys.stdout = sys.stdout, open(os.devnull, "w")
    sozluk, _ = liste_ortak.isle("ingilizce" + boyut, "en", en.normal, en.HARFLER, en.kayitlar(temiz, harita), ham=set())
    sys.stdout = eski
    if boyut == "95":
        print("Denetim: 95 boyutu oyundaki sözlükle aynı mı:", sozluk == sozluk_oku("en"), len(sozluk))
        continue
    tablo, _ = liste_ortak.harf_tablosu(sozluk, en.HARFLER)
    with open("veri/en%s.json" % boyut, "w") as f:
        json.dump({"harfTablosu": {h: {"freq": x} for h, x in tablo.items()}, "kelimeler": sorted(sozluk)}, f)
    print("en%s: %d kelime" % (boyut, len(sozluk)))
