"""Çekimli biçimlerin sıklığını madde başında toplar (Türkçe veri zaten böyle). Her kelimeye, bağlı olduğu madde başlarından en sık olanınki yazılır.
   python3 kok-siklik.py <oyun klasörü> <çıktı klasörü>.  İngilizce (SCOWL indirilemedi) ve Felemenkçe (kaynakta madde başı yok) yapılamadı."""
import importlib, inspect, os, sys
sys.dont_write_bytecode = True; oyun, cikti = os.path.abspath(sys.argv[1]), sys.argv[2]; sys.path.insert(0, oyun + "/araclar")
for kod in ("de", "it", "fr", "es", "pt", "pl"):
    try:
        m = importlib.import_module("sozluk_" + kod); os.makedirs(getattr(m, "ONBELLEK", "/tmp/onb"), exist_ok=True)
        if kod in ("de", "it"):
            ad = [a for a in inspect.getsource(m.main).split("\n") if "indir(" in a][0]; yol = m.indir(m.KAYNAK_ADRES, "/tmp/onb_%s.dict" % kod, m.KAYNAK_SHA256); K = m.kayitlar(yol)
        else: K = m.kayitlar()
        t = open(oyun + "/diller/%s-kelimeler.js" % kod, encoding="utf-8").read(); S = set(t[t.index("`") + 1:t.rindex("`")].split())
        F = {a: float(b) for a, b in (s.split("\t") for s in open(oyun + "/olcum/olcum-v2/veri/%s.tsv" % kod, encoding="utf-8"))}
        bag = {}
        for madde, bicim, ozel in K:
            if ozel: continue
            k = m.normal(bicim)
            if k in S: bag.setdefault(madde.lower(), set()).add(k)
        top = {a: sum(F.get(k, 0) for k in b) for a, b in bag.items()}; en = {}
        for a, b in bag.items():
            for k in b: en[k] = max(en.get(k, 0), top[a])
        with open(cikti + "/kok-%s.tsv" % kod, "w", encoding="utf-8") as f:
            for k in sorted(S): f.write("%s\t%.5g\n" % (k, max(en.get(k, 0), F.get(k, 0))))
        # bilgi-model.mjs "kokpay" için: kelime, kök sıklığı (birden çok köke bağlı biçimler toplama katılmaz), kökün kendisi mi (1/0)
        sayi = {}
        for b in bag.values():
            for k in b: sayi[k] = sayi.get(k, 0) + 1
        tek = {a: max(sum(F.get(k, 0) for k in b if sayi[k] == 1), F.get(m.normal(a) or "", 0)) for a, b in bag.items()}; en2, temel = {}, {}
        for a, b in bag.items():
            for k in b:
                if tek[a] >= en2.get(k, -1): en2[k] = tek[a]
            if m.normal(a) in b: temel[m.normal(a)] = max(temel.get(m.normal(a), 0), tek[a])
        with open(cikti + "/kokpay-%s.tsv" % kod, "w", encoding="utf-8") as f:
            f.write("#\t%d\n" % sum(1 for a, b in bag.items() if tek[a] < 1 and max(map(len, b)) > 2))
            for k in sorted(S): f.write("%s\t%.5g\t%d\n" % (k, temel[k] if k in temel else en2.get(k, 0), k in temel))
        print(kod, "madde başı", len(bag), "| milyonda 1'den az:", "biçimle", sum(F.get(k, 0) < 1 for k in S), "→ kökle", sum(max(en.get(k, 0), F.get(k, 0)) < 1 for k in S), "/", len(S), flush=True)
    except Exception as e: print(kod, "OLMADI", repr(e)[:200], flush=True)
