#!/usr/bin/env python3
"""Türkçe sıklık listesindeki çekimli biçimleri oyun sözlüğündeki kelimeye toplar (geldi, geliyor → GELMEK).

    pip install zeyrek==1.1.0
    python3 tr_kok.py <oyun klasörü> <tr_full.txt>     → veri/tr.tsv ve veri/tr-kontrol.tsv

1. Her biçim zeyrek (Zemberek'in Python sürümü) ile çözümlenir. Her çözümden, sözlükte bulunan en uzun türetilmiş gövde
   alınır: kitapçılar → KİTAPÇI (KİTAP değil), yapıldı → YAPILMAK, gelmesi → GELME. Türemiş fiil 8 harften uzun olduğu
   için sözlükte yoksa sayısı köke yazılmaz (kullanıyor → KULLANMAK, KUL değil); edilgenler köke yazılır.
2. Biçimin kendisi sözlükteyse (adam, gelir) sayısı yalnız o kelimeye yazılır; öteki dillerde de böyledir.
   Değilse ve birden çok kelimeye çıkıyorsa (bunu: BU / BUN) sayısı, kelimelerin toplam sıklığıyla orantılı bölüştürülür;
   bu 10 kez yinelenir (EM).
3. Kaynaktaki büyük I hatası (Işık → işık) için çözülemeyen biçimlerde i yerine ı denenir."""
import logging, os, sys
from multiprocessing import Pool

sys.dont_write_bytecode = True
EN_AZ = 3          # bundan az geçen biçimler çözümlenmez
oyun, liste = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.path.join(oyun, "araclar"))
from sozluk_tr import HARF, buyuk, oyun_listesi  # noqa: E402

SOZLUK = set(oyun_listesi())
YUMUSAK = {"Ğ": "K", "B": "P", "C": "Ç", "D": "T", "G": "K"}
YETERLIK = {"Able", "Hastily", "EverSince", "Repeat", "Almost", "Stay", "Start"}   # yapabilmek, yapıvermek: çekim sayılır
KALIN, SESLI = set("AIOU"), set("AEIİOÖUÜ")


def baslat():
    global A
    logging.disable(50)
    import zeyrek
    A = zeyrek.MorphAnalyzer()


def mastar(k):
    s = [c for c in k if c in SESLI]
    return k + ("MAK" if s and s[-1] in KALIN else "MEK")


def baslik(p):
    """Çözümdeki, sözlükte bulunan en uzun gövde"""
    adaylar = [buyuk(p.dict_item.lemma)]
    on, m = "", p.morphemes
    for i, (mo, yuzey) in enumerate(m):
        on += buyuk(yuzey)
        if mo.derivational and yuzey:
            fiil = i + 1 < len(m) and m[i + 1][0].id_ == "Verb"
            if fiil:
                if mo.id_ in YETERLIK:
                    continue
                adaylar.append(mastar(on))
                if len(adaylar[-1]) > 8 and mo.id_ != "Pass":
                    adaylar = []
            else:
                adaylar.append(on)
                if on[-1] in YUMUSAK:
                    adaylar.append(on[:-1] + YUMUSAK[on[-1]])
    for a in reversed(adaylar):
        if a in SOZLUK:
            return a
    return None


def coz(w):
    denenen = [w]
    if "i" in w:
        denenen += ["ı" + w[1:]] if w[0] == "i" else []
        denenen += [w.replace("i", "ı")]
    for d in denenen:
        if buyuk(d) in SOZLUK:
            return [buyuk(d)]
        try:
            ps = A._parse(d)
        except Exception:
            ps = ()
        ks = {baslik(p) for p in ps or ()}
        ks.discard(None)
        if ks:
            return sorted(ks)
        if ps:
            return []
    return []


def main():
    bicim, toplam, atilan = [], 0, 0
    with open(liste, encoding="utf-8") as f:
        for s in f:
            p = s.split()
            if len(p) != 2:
                continue
            n = int(p[1])
            toplam += n
            w = p[0].replace("İ", "i").lower()
            if n >= EN_AZ and HARF.match(buyuk(w)):
                bicim.append((w, n))
            else:
                atilan += n
    with Pool(None, baslat) as h:
        sonuc = h.map(coz, [w for w, _ in bicim], chunksize=2000)
    kutle = {}
    for _ in range(11):
        yeni = {}
        for (w, n), ks in zip(bicim, sonuc):
            t = sum(kutle.get(k, 1e-9) for k in ks) if kutle else 0
            for k in ks:
                yeni[k] = yeni.get(k, 0) + n * (kutle.get(k, 1e-9) / t if kutle else 1 / len(ks))
        kutle = yeni
    os.makedirs("veri", exist_ok=True)
    with open("veri/tr.tsv", "w", encoding="utf-8") as f:
        for k in sorted(kutle):
            f.write("%s\t%.5g\n" % (k, kutle[k] / toplam * 1e6))
    with open("veri/tr-kontrol.tsv", "w", encoding="utf-8") as f:
        for (w, n), ks in zip(bicim, sonuc):
            f.write("%s\t%d\t%s\n" % (w, n, " ".join(ks)))
    bag = sum(n for (w, n), ks in zip(bicim, sonuc) if ks)
    cok = sum(n for (w, n), ks in zip(bicim, sonuc) if len(ks) > 1)
    print("Toplam simge %d; çözümlenen biçim %d; hiç bakılmayan simge %%%.2f" % (toplam, len(bicim), 100 * atilan / toplam))
    print("Sözlükte bir kelimeye bağlanan simge %%%.1f; bunların birden çok adayı olan %%%.1f" % (100 * bag / toplam, 100 * cok / bag))
    print("Sıklığı olan sözlük kelimesi: %d / %d" % (len(kutle), len(SOZLUK)))


if __name__ == "__main__":
    main()
