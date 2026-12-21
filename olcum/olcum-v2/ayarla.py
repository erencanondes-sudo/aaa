#!/usr/bin/env python3
""""İyi" botun ayarlarını oyun kayıtlarından çıkarır. Gerekenler: numpy, scipy, Node 22. Kayıt dosyasını yalnız okur.

    python3 ayarla.py <oyun klasörü> <kayıt dosyası> <ilk test> <son test> <yazılacak ayar dosyası>

Her kelime için olabilirlik hesaplanır: zincirle mi geldi, aramayla mı; hangi kelime seçildi; ne kadar düşünüldü.
Bilgi, kolaylık, zincir ve arama süresi bu olabilirliği en yüksek yapan değerlerdir. Sonra kalibre.mjs aramanın hızını
kayıtlardaki ortalama puana ve ilk 30 saniyenin payına eşitler, öteki seviyeleri türetir."""
import json, re, subprocess, sys
from collections import Counter
import numpy as np
from scipy.optimize import minimize
from scipy.special import gammaln

oyun, kayit, ilk, son, cikti = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
m = open(oyun + "/diller/tr-kelimeler.js", encoding="utf-8").read()
SOZLUK = m[m.index("`") + 1: m.rindex("`")].split()
SIKLIK = {k: float(v) for k, v in (s.split("\t") for s in open("veri/tr.tsv", encoding="utf-8"))}


def kur(w, harfler):
    """0 jokersiz, 1 jokerli kurulur; None kurulamaz"""
    c = Counter(w)
    c.subtract(Counter(harfler))
    eksik = sum(x for x in c.values() if x > 0)
    return 0 if eksik == 0 else 1 if eksik == 1 and len(w) >= 5 else None


def adim(a, b):
    """0 sona ekleme, 1 başka ekleme, 2 değiştirme, 3 çıkarma"""
    if len(b) == len(a) + 1:
        return 0 if b[:-1] == a else 1 if any(b[:i] + b[i + 1:] == a for i in range(len(b))) else None
    if len(a) == len(b) + 1:
        return 3 if any(a[:i] + a[i + 1:] == b for i in range(len(a))) else None
    if len(a) == len(b):
        return 2 if sum(x != y for x, y in zip(a, b)) == 1 else None


TESTLER = []
for blok in re.split(r"\n\s*\n", open(kayit, encoding="utf-8").read().strip()):
    no = int(re.search(r"Test (\d+)", blok)[1])
    if not ilk <= no <= son:
        continue
    harfler, ks = re.search(r"Harfler: (.*)", blok)[1].split(), []
    for x in re.search(r"Kelimeler: (.*)", blok)[1].split(", "):
        w, z = x.rsplit(" ", 1)
        z = [float(v) for v in z.split("-")]
        ks.append((w, z[0] if len(z) > 1 else None, z[-1]))
    TESTLER.append({"no": no, "puan": int(re.search(r"puan (\d+)", blok)[1]), "harfler": harfler, "ks": ks,
                    "tum": [w for w in SOZLUK if kur(w, harfler) is not None]})

# Yazma süresi: ilk harf ile kabul arası (yalnız harf anı olan testler)
Y = [(len(w), kur(w, t["harfler"]), b - a) for t in TESTLER for w, a, b in t["ks"] if a is not None]
yazma = np.linalg.lstsq(np.array([[1, n, j] for n, j, _ in Y], float), np.array([s for *_, s in Y]), rcond=None)[0]
yazma_sure = lambda n, j: max(0.2, yazma[0] + yazma[1] * n + yazma[2] * j)
yazma_oynama = float(np.std([np.log(s / yazma_sure(n, j)) for n, j, s in Y]))

# 2 harfliler: aşamanın başı = en az 2'lik ilk uzun dizinin başı; tek tek araya girenler sayılmaz
gecis, ikili_dusunme, var, yazildi = [], [], 0, 0
for t in TESTLER:
    diziler = []
    for i, (w, a, b) in enumerate(t["ks"]):
        if len(w) == 2:
            if diziler and diziler[-1][-1] == i - 1:
                diziler[-1].append(i)
                onceki = t["ks"][i - 1][2]
                ikili_dusunme.append(max(0.1, (a if a is not None else b - yazma_sure(2, 0)) - onceki))
            else:
                diziler.append([i])
    if diziler:
        d = max(reversed(diziler), key=len)
        bas = t["ks"][d[0]][2]
        gecis.append((np.log(len(t["tum"]) - d[0]), bas))
        if t["ks"][d[-1]][2] < 112:   # süre bittiği için yarım kalmayanlar
            var += sum(len(w) == 2 for w in t["tum"])
            yazildi += sum(len(w) == 2 for w, *_ in t["ks"])
G = np.array(gecis)
A = np.vstack([np.ones(len(G)), G[:, 0]]).T
gk = np.linalg.lstsq(A, G[:, 1], rcond=None)[0]
gecis_sapma = float(np.std(G[:, 1] - A @ gk, ddof=2))

# Arama, bilgi, zincir
OLAY = []
for t in TESTLER:
    W = [w for w in t["tum"] if len(w) > 2]
    yer = {w: i for i, w in enumerate(W)}
    n, j = np.array([len(w) for w in W]), np.array([kur(w, t["harfler"]) for w in W])
    f = np.log10(np.array([max(1e-9, SIKLIK.get(w, 0)) for w in W]))
    kalan, once, son_an = np.ones(len(W), bool), "", 0
    for w, a, b in t["ks"]:
        if len(w) > 2:
            i = yer[w]
            komsu = [(q, adim(once, x)) for q, x in enumerate(W) if kalan[q] and adim(once, x) is not None] if len(once) > 2 else []
            dusunme = max(0.1, (a if a is not None else b - yazma_sure(len(w), j[i])) - son_an)
            OLAY.append((n, j, f, kalan.copy(), i, komsu, dusunme))
            kalan[i] = False
        once, son_an = w, b

s01 = lambda v: 1 / (1 + np.exp(-v))


def eksi_olabilirlik(x):
    top, egim, en_az, c, bicim = 0, np.exp(x[5]), s01(x[6]), s01(x[7:11]), np.exp(x[13])
    for n, j, f, kalan, i, komsu, d in OLAY:
        k = en_az + (1 - en_az) * s01(np.clip(egim * (f - x[4]), -50, 50))
        e = k * np.exp(np.where(n == 3, x[0], np.where(n == 4, x[1], (n - 5) * x[2])) + j * x[3]) * kalan
        S, zincir, hw, Hs = e.sum(), 0, 0, 0
        if komsu:
            h = np.array([c[a] for _, a in komsu]) * k[[q for q, _ in komsu]]
            zincir, Hs = 1 - np.prod(1 - h), h.sum()
            hw = sum(v for (q, _), v in zip(komsu, h) if q == i)
        mu = np.exp(x[11]) + np.exp(x[12]) / S
        g = np.exp((bicim - 1) * np.log(d) - bicim * d / mu + bicim * np.log(bicim / mu) - gammaln(bicim))
        l = np.exp(-0.5 * ((np.log(d) - x[14]) / np.exp(x[15])) ** 2) / (d * np.exp(x[15]) * np.sqrt(2 * np.pi))
        top -= np.log((zincir * hw / Hs * l if hw else 0) + (1 - zincir) * e[i] / S * g + 1e-300)
    return top + 0.5 * ((x[2] + 0.3) ** 2 + (x[6] + 3) ** 2 / 4 + x[5] ** 2)   # az veri: aşırı uçlara karşı hafif frenleme


x = minimize(eksi_olabilirlik, [.5, .3, -.3, -1, 0, 0, -3, -.7, -2.5, -2.3, -3, .3, 1, .3, .2, -.3], method="L-BFGS-B").x
c = s01(x[7:11])
yu = lambda v: round(float(v), 4)
ayar = json.load(open("ayarlar.json", encoding="utf-8"))
ayar.update({
    "bilgi": {"yariBilinen": yu(10 ** x[4]), "egim": yu(np.exp(x[5])), "enAz": yu(s01(x[6]))},
    "arama": {"harf3": yu(np.exp(x[0])), "harf4": yu(np.exp(x[1])), "fazlaHarf": yu(np.exp(x[2])), "joker": yu(np.exp(x[3])),
              "enAz": yu(np.exp(x[11])), "zorluk": yu(np.exp(x[12])), "yavaslama": 0},
    "zincir": {"sonaEkle": yu(c[0]), "ekle": yu(c[1]), "degistir": yu(c[2]), "cikar": yu(c[3]),
               "dusunme": yu(np.exp(x[14])), "dusunmeOynama": yu(np.exp(x[15]))},
    "ikili": {"sabit": yu(gk[0]), "carpan": yu(gk[1]), "sapma": yu(gecis_sapma), "enCokKalan": int(round(np.exp(G[:, 0].max()))),
              "bulma": yu(yazildi / var), "bilgiKolayligi": 2,
              "dusunme": yu(np.exp(np.mean(np.log(ikili_dusunme)))), "dusunmeOynama": yu(np.std(np.log(ikili_dusunme)))},
    "yazma": {"sabit": yu(yazma[0]), "harf": yu(yazma[1]), "joker": yu(yazma[2]), "oynama": yu(yazma_oynama)},
})
json.dump(ayar, open(cikti, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
subprocess.run(["node", "kalibre.mjs", oyun, cikti, kayit, str(ilk), str(son)], check=True)
