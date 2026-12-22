"""20 Klasik kayda, kelime bilgisinin biçimini uydurur (ayarla.py'nin olabilirlik hesabı; yalnız bilgi formülü değişir).
   python3 ../ajanlar/denemeler/bilgi-uydur.py ../.. ../testler/ben.txt      (olcum-v2 klasöründen)
   k = çekirdek + (1 - çekirdek) × ezber;  çekirdek = sıklığa bağlı S eğrisi;  ezber = seyrekleri bilme payı"""
import sys
import numpy as np
from scipy.optimize import minimize
SIK = sys.argv[3] if len(sys.argv) > 3 else "veri/tr.tsv"   # başka bir Türkçe sıklık dosyası denenebilir
sys.argv = ["x", sys.argv[1], sys.argv[2], "1", "20", "/dev/null"]
kod = open("ayarla.py", encoding="utf-8").read(); kod = kod.replace("veri/tr.tsv", SIK)
exec(kod[:kod.index("def eksi_olabilirlik")])
def yap(ezber):   # ezber(p, n, f) → 0-1; p ek parametreler
    def f(x):
        top, egim, c, bicim = 0, np.exp(x[5]), s01(x[7:11]), np.exp(x[13])
        for n, j, fr, kalan, i, komsu, d in OLAY:
            m = ezber(x[16:], n, fr); k = m + (1 - m) * s01(np.clip(egim * (fr - x[4]), -50, 50))
            e = k * np.exp(np.where(n == 3, x[0], np.where(n == 4, x[1], (n - 5) * x[2])) + j * x[3]) * kalan
            S, zincir, hw, Hs = e.sum(), 0, 0, 0
            if komsu:
                h = np.array([c[a] for _, a in komsu]) * k[[q for q, _ in komsu]]; zincir, Hs = 1 - np.prod(1 - h), h.sum()
                hw = sum(v for (q, _), v in zip(komsu, h) if q == i)
            mu = np.exp(x[11]) + np.exp(x[12]) / S
            g = np.exp((bicim - 1) * np.log(d) - bicim * d / mu + bicim * np.log(bicim / mu) - gammaln(bicim))
            l = np.exp(-0.5 * ((np.log(d) - x[14]) / np.exp(x[15])) ** 2) / (d * np.exp(x[15]) * np.sqrt(2 * np.pi))
            top -= np.log((zincir * hw / Hs * l if hw else 0) + (1 - zincir) * e[i] / S * g + 1e-300)
        return top, top + 0.5 * ((x[2] + 0.3) ** 2 + x[5] ** 2) + 0.5 * np.sum((x[16:] + 2) ** 2) / 4
    return f
ONLY = ["ezber yok (yalnız sıklık)", "tek pay (v2)"] if SIK != "veri/tr.tsv" else []
M = {"ezber yok (yalnız sıklık)": (0, lambda p, n, f: 0 * n),
     "tek pay (v2)": (1, lambda p, n, f: s01(p[0]) + 0 * n),
     "3 harf ayrı, 4+ ayrı": (2, lambda p, n, f: np.where(n == 3, s01(p[0]), s01(p[1]))),
     "3, 4, 5+ ayrı": (3, lambda p, n, f: np.where(n == 3, s01(p[0]), np.where(n == 4, s01(p[1]), s01(p[2])))),
     "3, 4 ayrı; 5+ ezber yok": (2, lambda p, n, f: np.where(n == 3, s01(p[0]), np.where(n == 4, s01(p[1]), 0)))}
for ad, (kac, ez) in M.items():
    if len(ONLY) and ad not in ONLY: continue
    f = yap(ez); r = minimize(lambda x: f(x)[1], [.5, .3, -.3, -1, 0, 0, -3, -.7, -2.5, -2.3, -3, .3, 1, .3, .2, -.3] + [-2] * kac, method="L-BFGS-B")
    x = r.x; print(f"{ad}: uyum {-f(x)[0]:.1f} | yarı bilinen milyonda {10**x[4]:.2f}, eğim {np.exp(x[5]):.2f}, ezber {[round(float(s01(v)),2) for v in x[16:]]} | harf3 {np.exp(x[0]):.2f} harf4 {np.exp(x[1]):.2f} fazla {np.exp(x[2]):.2f} joker {np.exp(x[3]):.2f} enAz {np.exp(x[11]):.2f} zorluk {np.exp(x[12]):.1f}", flush=True)
