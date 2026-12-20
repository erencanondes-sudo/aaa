#!/usr/bin/env python3
"""Konfeti Türkçe aday kelime listesi: açık lisanslı kaynakların birleşimi.

Yalnız Python 3'ün kendi kütüphaneleriyle çalışır (ek kurulum gerekmez). Deponun ana klasöründe:

    python3 araclar/sozluk_tr_acik.py

Betik oyundaki sözlük ve dil paketi dosyalarını DEĞİŞTİRMEZ; yalnız araclar/cikti/ klasörüne yazar.
Bütün kaynaklar commit'e ve SHA-256 sağlama toplamına sabitlenmiştir (bilgisayarın geçici klasöründe saklanır).

Kaynaklar (lisansları ticari kullanıma uygun):
  zemberek  Zemberek-NLP sözlük dosyalarının hepsi (Apache 2.0)
  kenet     KeNet, Starlang Türkçe WordNet (kenet.xml; veri CC BY-SA 4.0)
  starlang  Starlang Türkçe sözlük dosyası (turkish_dictionary.txt; GPL 3)
  trmorph   TRmorph sözlüğü (lexicon/ dosyaları; MIT)
  tdd       TDD Hunspell Türkçe sözlüğü (MPL 2.0)
  hrzafer   hrzafer Hunspell Türkçe sözlüğü (MIT; wooorm/dictionaries paketindeki kopyası)
  wiktionary  Türkçe Wiktionary (kaikki.org dökümü; CC BY-SA 4.0 ve GFDL): araclar/wiktionary_tr.py'nin ürettiği
            turkce-wiktionary-duz.txt araclar/cikti/ klasöründe varsa eklenir (döküm elle indirilir).

Kurallar:
  - Tek kelimelik, 2–8 harfli, yalnız Türkçe alfabedeki harflerle yazılan kelimeler; Türkçe büyük harf (i → İ,
    ı → I); â, î, û işaretleri kaldırılır; çekimli biçimler alınmaz.
  - Özel adlar, kısaltmalar ve Roma rakamları alınmaz: büyük harfle yazılanlar, kaynağın özel ad ya da kısaltma
    olarak işaretlediği kayıtlar, hiç sesli harf içermeyenler. KeNet ve Starlang özel adları küçük harfle de içerdiği
    için (istanbul, artemis), herhangi bir kaynakta özel ad olarak geçen ya da Roma rakamı gibi yazılan bir kelime,
    özel adları büyük harfle yazan Zemberek, TRmorph ya da hrzafer'de küçük harfle geçmiyorsa bu iki kaynaktan
    alınmaz. (TDD bu denetimde kullanılmaz: istanbul, adana gibi yer adlarını küçük harfle de içeriyor.)
  - Yalnız KeNet'te bulunan kayıtlar alınmaz (çoğu çekimli biçim ya da söz öbeği parçası: görürsün, aslanım).
  - Fiiller mastar biçimiyle alınır (TRmorph ve Starlang'daki fiil kökleri -mak/-mek eklenerek: bildir → BİLDİRMEK).
  - Hunspell sözlükleri kökler, çekimli biçimler ve sıkıştırma parçaları içerdiği için tek başına aday eklemez:
    yalnız mastarları (-mak/-mek ile bitenler) aday olarak eklenir; olumsuz mastarlar (çizmemek, ölememek: olumlusu
    da bulunan) çekimli biçim sayılıp alınmaz. Diğer kayıtları, başka bir kaynakta da bulunan kelimelere kaynak
    etiketi olarak eklenir.
  - Wiktionary bazı çekimli biçimleri işaretsiz madde olarak tutuyor. Yalnız Wiktionary'de bulunan bir kelime,
    eksiz hâli (ünsüz yumuşaması geri alınarak) listede varsa ve iyelik, hâl ya da çoğul ekiyle bitiyorsa
    (evimiz, kağıdını, gemisine) ya da mastarı listedeyse emir kipidir (bırak, dokun) diye alınmaz;
    WIKI_KELIMELER listesindekiler (ek gibi görünen madde başları: perine, ileum) bunun dışındadır.
  - araclar/tr-cikar.txt listesindekiler (hakaret ve ayrımcı sözcükler) çıkar.

Çıktılar (araclar/cikti/):
  turkce-aday-liste.txt               kelime;kaynaklar (ör. ELMA;hrzafer,kenet,starlang,tdd,trmorph,zemberek)
  turkce-aday-duz.txt                 yalnız kelimeler
  turkce-kaynaklar-ve-lisanslar.txt   kaynaklar, sürümler, lisanslar ve lisans notları
Ekrana kaynak başına kelime sayısını, birleşik toplamı ve oyundaki listeyle karşılaştırmayı yazar.
"""

import hashlib
import os
import re
import tempfile
import urllib.request
import xml.etree.ElementTree as ET

R = "https://raw.githubusercontent.com/"
ZEMBEREK = R + "ahmetaa/zemberek-nlp/b20a3cffafd0a2c9ebf0fe624b01f2759fd99be4/morphology/src/main/resources/tr/"
KENET = R + "StarlangSoftware/TurkishWordNet/89fee78195cac782010655cf1d04bae800c83fa5/"
STARLANG = R + "StarlangSoftware/Dictionary/f1ce3fc726f0903408680700b68ce940a1946d2a/src/main/resources/"
TRMORPH = R + "coltekin/TRmorph/fbceb1133fbdc51bd63693d448b7cb75672e2256/lexicon/"
TDD = R + "tdd-ai/hunspell-tr/7302eca5f3652fe7ae3d3ec06c44697c97342b4e/"
HRZAFER = R + "wooorm/dictionaries/8cfea406b505e4d7df52d5a19bce525df98c54ab/dictionaries/tr/"

ZEMBEREK_DOSYALARI = ["master-dictionary", "non-tdk", "informal", "tdk-obsolete", "abbreviations", "proper",
                      "proper-from-corpus", "person-names", "locations-tr"]
ZEMBEREK_OZEL = {"abbreviations", "proper", "proper-from-corpus", "person-names", "locations-tr"}  # yalnız özel ad/kısaltma
TRMORPH_DOSYALARI = ["noun", "verb", "verb_la", "adjective", "adverb", "conjunction", "determiner", "interjection",
                     "onomatopoeia", "postposition", "pronoun", "qwords", "new-items", "circumflex", "reduplication"]

# önbellek adı → adres
DOSYALAR = {"zemberek-%s.dict" % a: ZEMBEREK + a + ".dict" for a in ZEMBEREK_DOSYALARI}
DOSYALAR.update({"trmorph-" + a: TRMORPH + a for a in TRMORPH_DOSYALARI})
DOSYALAR.update({
    "kenet.xml": KENET + "kenet.xml",
    "starlang-turkish_dictionary.txt": STARLANG + "turkish_dictionary.txt",
    "tdd-tr_TR.dic": TDD + "tr_TR.dic",
    "hrzafer-tr.dic": HRZAFER + "index.dic",
})
SHA256 = {
    "hrzafer-tr.dic": "dc1d8f7724f4aefd117274678de431e4ea1765f2e02e6983b6ca48cbf5a7fc7c",
    "kenet.xml": "4023b4f815dcae78171c69d26e6f31aae3ba70c98fb2e44919a09e87d673d66c",
    "starlang-turkish_dictionary.txt": "0b10fe3056d4be5909d83b1b54abc488a7af72931d4ad9598133f422d3accb38",
    "tdd-tr_TR.dic": "48e5352c5770956b24f355265aef7649b25bcb4d933c0b254ea8b419c241f4bd",
    "trmorph-adjective": "18096e56b413553313858a189cc3862dc85bda8cc27a79e5d2fbfe245a397468",
    "trmorph-adverb": "c16a4aef58d2b8908e09b49c18faae83006c7b53704953460e50612cb606c84d",
    "trmorph-circumflex": "2c160989a77f3364e002d1a4f716faa7443173027f295800402497ef4c7f274c",
    "trmorph-conjunction": "d97a54198f3294daa67820e2dee9d799130e40ad79f1f51c0a786a39a5406d5e",
    "trmorph-determiner": "4f1058b5f7d4936ac08fd7eebb76aa7ff8e42a858c93517ba3bd8ec2e8dbc4d3",
    "trmorph-interjection": "2f0cd6ddb9aaca25ac631d7669c615ec3ac95a84042b8c6238e59aba9fa647d5",
    "trmorph-new-items": "6aa29ce28cca8f0bd399a2a2aae59ea43aa6a2ff60d5056d7927118df6e31616",
    "trmorph-noun": "25a4c192442696caf636d6444d9dd3ab3e640be128a02506a327ce33fce5fb4b",
    "trmorph-onomatopoeia": "bf6b0de592a334dc79bb2d76cd37b86b1e2729f9db45167512c7cc33555d3287",
    "trmorph-postposition": "7dc7644771539d0c61a1781c4a4138b569a151ac417e7c314bdedbea93b6b419",
    "trmorph-pronoun": "fa680e3a9d430dbb1e67b71a4b83fa3a02c3b62aafe4ff59adcf983d2720369e",
    "trmorph-qwords": "bd78dd497332614393220db9ef8806b9aa77e148bd0050c2f31a569c9024a4de",
    "trmorph-reduplication": "3ea17b5d02ac4f2482b814cdb05144b26077f924fd05d8328a6543dce3ba5960",
    "trmorph-verb": "139e7033f66c760cd15d175e4d8b65639d1a84acdd2647ffa1f14097ed92200e",
    "trmorph-verb_la": "ed6f2b744a7089d878e5a468bb72a2fb7879442d6148c20472229687232265df",
    "zemberek-abbreviations.dict": "cb1b46b08f7ea5bf4ca9efb682929a3c599feac16a17c4a169513a026c04c610",
    "zemberek-informal.dict": "5ffa9fe7e6fbcc18e16cd6dccb1d1b393f8e250144ed9e7cb42e10f6d25d3744",
    "zemberek-locations-tr.dict": "01022ab1b08225ffb708f31f00bb0d261469ced6ca7d072c712c418b6589ef83",
    "zemberek-master-dictionary.dict": "7d4d4eaf9e9d1a337f8b75fdac4c7d8fc82ee24aa138af5221f7514ae527a01f",
    "zemberek-non-tdk.dict": "2e77ddb38e15b25fb1f704000803f1c08f21b66b6ff1a5a86e42c182f0c8aee7",
    "zemberek-person-names.dict": "d0089516ce21ccd20b223f302bc61c978693af22eb232675d6a649cb9cff3eb8",
    "zemberek-proper-from-corpus.dict": "b6eca6727c89dbc07f17ea81604f7746d8320a8427caa7a2e440ee7fd00ed9e3",
    "zemberek-proper.dict": "94b0974ce96ecf39fabd2ece92de1882c2da8e91c79891bcdc08fc1a63d262cf",
    "zemberek-tdk-obsolete.dict": "7dbc9047d1218ef3e70d6cb030a47068ac46533ff13f8191a4fdee4fed7f8bb5",
}

EN_KISA, EN_UZUN = 2, 8
ANA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ONBELLEK = os.path.join(tempfile.gettempdir(), "konfeti_sozluk_tr_acik")
CIKTI = os.path.join(ANA, "araclar", "cikti")
HARF = re.compile(r"^[ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ]+$")  # 29 Türkçe harf (Q, W, X yok)
SESLI = re.compile(r"[AEIİOÖUÜ]")
ROMA = re.compile(r"^M{0,4}(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$")
KALIN = set("aıouâû")
INCE = set("eiöüî")
# Starlang'da sıradan kelime türü bildiren işaretler (yalnız IS_OA olanlar özel addır)
STARLANG_GENEL = {"CL_ISIM", "CL_FIIL", "IS_ADJ", "IS_ADVERB", "IS_INTERJ", "IS_CONJ", "IS_POSTP", "IS_PUREADJ",
                  "IS_DET", "IS_QUES", "IS_SAYI", "IS_ORD"}


def yol(ad):
    """Dosyayı indirir (yoksa) ve SHA-256 sağlama toplamını denetler; tutmazsa bir kez yeniden indirir."""
    adres = DOSYALAR[ad]
    os.makedirs(ONBELLEK, exist_ok=True)
    p = os.path.join(ONBELLEK, ad)
    for _ in range(2):
        if not os.path.exists(p):
            print("İndiriliyor:", adres)
            with urllib.request.urlopen(adres, timeout=600) as y, open(p + ".gecici", "wb") as f:
                f.write(y.read())
            os.replace(p + ".gecici", p)
        with open(p, "rb") as f:
            if hashlib.sha256(f.read()).hexdigest() == SHA256[ad]:
                return p
        print("Sağlama toplamı tutmadı, yeniden indiriliyor:", ad)
        os.remove(p)
    raise SystemExit("İndirilen dosya bozuk ya da kaynak değişmiş: " + adres)


def buyuk(kelime):
    """Türkçe büyük harf: i → İ, ı → I; düzeltme işaretleri (â, î, û) kaldırılır. Geçersizse None."""
    k = kelime.strip().replace("i", "İ").replace("ı", "I").upper()
    k = k.replace("Â", "A").replace("Î", "İ").replace("Û", "U")
    return k if HARF.match(k) else None


def mastar(kok):
    sesli = [c for c in kok if c in KALIN or c in INCE]
    if not sesli:
        return None
    return kok + ("mak" if sesli[-1] in KALIN else "mek")


def ekle(kume, yazilis):
    k = buyuk(yazilis) if yazilis else None
    if k:
        kume.add(k)


def zemberek():
    genel, ozel = set(), set()
    for ad in ZEMBEREK_DOSYALARI:
        with open(yol("zemberek-%s.dict" % ad), encoding="utf-8") as f:
            for satir in f:
                if not satir.strip() or satir.lstrip().startswith("##"):
                    continue
                kelime, _, nitelik = satir.partition("[")
                kelime = kelime.strip()
                if not kelime:
                    continue
                if ad in ZEMBEREK_OZEL or not kelime.islower() or "P:Abbrv" in nitelik or "P:Punc" in nitelik:
                    ekle(ozel, kelime)
                else:
                    ekle(genel, kelime)
    return genel, ozel


def kenet():
    kayitlar = set()
    for _, el in ET.iterparse(yol("kenet.xml")):
        if el.tag == "Lemma":
            w = el.get("writtenForm") or ""
            if w.islower():
                ekle(kayitlar, w)
        elif el.tag == "LexicalEntry":
            el.clear()
    return kayitlar


def starlang():
    genel, ozel = set(), set()
    with open(yol("starlang-turkish_dictionary.txt"), encoding="utf-8") as f:
        for satir in f:
            p = satir.split()
            if not p:
                continue
            kelime, isaret = p[0], set(p[1:])
            if "IS_HEADER" in isaret or "IS_KIS" in isaret or not kelime.islower():
                ekle(ozel, kelime)
                continue
            if "IS_OA" in isaret and not (isaret & STARLANG_GENEL):
                ekle(ozel, kelime)
                continue
            if "CL_FIIL" in isaret:
                ekle(genel, mastar(kelime))
                if not (isaret & (STARLANG_GENEL - {"CL_FIIL"})):
                    continue  # yalnız fiil: kök tek başına kelime değil
            ekle(genel, kelime)
    return genel, ozel


def trmorph():
    genel, ozel = set(), set()
    for ad in TRMORPH_DOSYALARI:
        with open(yol("trmorph-" + ad), encoding="utf-8") as f:
            for satir in f:
                satir = satir.split("!")[0]
                p = satir.split()
                if len(p) < 2 or p[0].endswith("%"):  # boş satır ya da boşluklu söz (manik% depresif)
                    continue
                etiket = next((t for t in p[1:] if t.endswith(";")), "")
                kelime = p[0].split(":")[0].replace("^", "").replace("ˈ", "")
                if not kelime:
                    continue
                if etiket.startswith("NP") or "abbr" in etiket or not kelime.islower():
                    ekle(ozel, kelime)
                elif etiket.startswith("V"):
                    ekle(genel, mastar(kelime))
                else:
                    ekle(genel, kelime)
    return genel, ozel


def hunspell(ad):
    """(mastarlar, bütün küçük harfli kayıtlar, büyük harfli kayıtlar)"""
    mastarlar, hepsi, ozel = set(), set(), set()
    with open(yol(ad), encoding="utf-8") as f:
        next(f)  # kayıt sayısı
        for satir in f:
            kelime = satir.split("/")[0].strip()
            if not kelime:
                continue
            if not kelime.islower():
                ekle(ozel, kelime)
                continue
            k = buyuk(kelime)
            if k:
                hepsi.add(k)
                if k.endswith(("MAK", "MEK")):
                    mastarlar.add(k)
    return mastarlar, hepsi, ozel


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
    return tek - {None}, onek - {None}


def oyun_listesi():
    with open(os.path.join(ANA, "diller", "tr-kelimeler.js"), encoding="utf-8") as f:
        metin = f.read()
    return set(metin[metin.index("`") + 1: metin.rindex("`")].split())


# Ek alma kuralı: (ek, ek ünlüyle başlıyorsa kök ünsüzle biter / S, N, M ile başlıyorsa kök ünlüyle biter)
EKLER = sorted("""IMIZ İMİZ UMUZ ÜMÜZ INIZ İNİZ UNUZ ÜNÜZ MIZ MİZ MUZ MÜZ NIZ NİZ NUZ NÜZ LARI LERİ LAR LER
SINDAN SİNDEN SUNDAN SÜNDEN SINDA SİNDE SUNDA SÜNDE SINA SİNE SUNA SÜNE SINI SİNİ SUNU SÜNÜ SININ SİNİN
INDAN İNDEN UNDAN ÜNDEN INDA İNDE UNDA ÜNDE ININ İNİN UNUN ÜNÜN INA İNE UNA ÜNE INI İNİ UNU ÜNÜ
NDAN NDEN NDA NDE NIN NİN NUN NÜN NA NE NI Nİ NU NÜ IMDAN İMDEN UMDAN ÜMDEN IMDA İMDE UMDA ÜMDE
IMIN İMİN IMA İME UMA ÜME IMI İMİ UMU ÜMÜ MDAN MDEN MDA MDE MI Mİ MU MÜ SI Sİ SU SÜ IM İM UM ÜM
IN İN UN ÜN DAN DEN TAN TEN DA DE TA TE SIN SİN SUN SÜN""".split(), key=len, reverse=True)
YUMUSAMA = {"B": "P", "C": "Ç", "D": "T", "Ğ": "K", "G": "K"}
# Wiktionary'de madde başı olup ek almış gibi görünen kelimeler (alınır)
WIKI_KELIMELER = {"HATİME", "KALEMDAN", "PERİNE", "İLEUM", "ŞIRDAN", "SOTA", "LUBUN", "LÖKÜN", "KARAT", "HAYDE",
                  "BİDA", "ALTUN", "SUDE", "GELİM", "İNCEL", "SAYMA", "ERİME"}


def cekimli_gorunur(k, liste):
    """Yalnız Wiktionary'de bulunan k, listedeki bir kelimenin çekimli biçimi ya da bir fiilin emir kipi mi"""
    if k in WIKI_KELIMELER:
        return False

    def var(kok):
        return len(kok) >= 2 and (kok in liste or kok + "MAK" in liste or kok + "MEK" in liste)

    if not k.endswith(("IŞ", "İŞ", "UŞ", "ÜŞ")) and (k + "MAK" in liste or k + "MEK" in liste):
        return True  # emir kipi (bırak, dokun); -ış/-iş adları hariç (akış, dönüş)
    for ek in EKLER:
        kok = k[: -len(ek)]
        if not k.endswith(ek) or len(kok) < 2:
            continue
        if ek[0] in "AEIİOÖUÜ" and kok[-1] in "AEIİOÖUÜ":
            continue
        if ek[0] in "SNM" and kok[-1] not in "AEIİOÖUÜ":
            continue
        if var(kok) or (kok[-1] in YUMUSAMA and var(kok[:-1] + YUMUSAMA[kok[-1]])):
            return True
    return False


def gecerli(k):
    return EN_KISA <= len(k) <= EN_UZUN and bool(SESLI.search(k))


def olumsuz_mu(k, olumlular):
    """çizmemek (çizmek), ölememek (ölmek) gibi olumsuz mastar mı"""
    if not k.endswith(("MAMAK", "MEMEK")):
        return False
    if k[:-5] + k[-3:] in olumlular:
        return True
    return k[-6] in "AE" and k[:-6] + k[-3:] in olumlular


def main():
    z_genel, z_ozel = zemberek()
    s_genel, s_ozel = starlang()
    t_genel, t_ozel = trmorph()
    tdd_mastar, tdd_hepsi, tdd_ozel = hunspell("tdd-tr_TR.dic")
    hr_mastar, hr_hepsi, hr_ozel = hunspell("hrzafer-tr.dic")
    ozel = z_ozel | s_ozel | t_ozel | tdd_ozel | hr_ozel
    guvenilir = z_genel | t_genel | hr_hepsi  # özel adları büyük harfle yazan kaynaklarda sıradan kelime
    k_hepsi = kenet()

    def suz(kume):
        return {k for k in kume if not ((k in ozel or ROMA.match(k)) and k not in guvenilir)}

    k_genel, s_genel_suzulmus = suz(k_hepsi), suz(s_genel)
    sozluk_kaynaklari = {"zemberek": z_genel, "kenet": k_genel, "starlang": s_genel_suzulmus, "trmorph": t_genel}
    adaylar = {}
    for ad, kume in sozluk_kaynaklari.items():
        for k in kume:
            if gecerli(k):
                adaylar.setdefault(k, set()).add(ad)
    yalniz_kenet = {k for k, v in adaylar.items() if v == {"kenet"}}
    for k in yalniz_kenet:
        del adaylar[k]
    sozluk_kelimeleri = set(adaylar)
    olumsuz = set()
    for ad, mastarlar in (("tdd", tdd_mastar), ("hrzafer", hr_mastar)):
        for k in mastarlar:
            if not gecerli(k) or not SESLI.search(k[:-3]):
                continue
            if k not in sozluk_kelimeleri and olumsuz_mu(k, tdd_mastar | hr_mastar | sozluk_kelimeleri):
                olumsuz.add(k)
                continue
            adaylar.setdefault(k, set()).add(ad)
    wiki_yolu = os.path.join(CIKTI, "turkce-wiktionary-duz.txt")
    wiki_cekimli = set()
    if os.path.exists(wiki_yolu):
        with open(wiki_yolu, encoding="utf-8") as f:
            wiki = {k for k in f.read().split() if HARF.match(k) and gecerli(k)}  # dosya zaten büyük harfli
        liste = set(adaylar) | wiki
        for k in wiki:
            if k not in adaylar and cekimli_gorunur(k, liste):
                wiki_cekimli.add(k)
        for k in wiki - wiki_cekimli:
            adaylar.setdefault(k, set()).add("wiktionary")
    else:
        print("Wiktionary listesi bulunamadı (araclar/cikti/turkce-wiktionary-duz.txt); Wiktionary eklenmedi.")
    for ad, hepsi in (("tdd", tdd_hepsi), ("hrzafer", hr_hepsi)):
        for k in adaylar:
            if k in hepsi:
                adaylar[k].add(ad)

    cikar_tek, cikar_onek = liste_oku("tr-cikar.txt")
    cikan = {k for k in adaylar if k in cikar_tek or any(k.startswith(o) for o in cikar_onek)}
    for k in cikan:
        del adaylar[k]

    os.makedirs(CIKTI, exist_ok=True)
    sira = sorted(adaylar)
    with open(os.path.join(CIKTI, "turkce-aday-liste.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join("%s;%s" % (k, ",".join(sorted(adaylar[k]))) for k in sira) + "\n")
    with open(os.path.join(CIKTI, "turkce-aday-duz.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write("\n".join(sira) + "\n")
    with open(os.path.join(CIKTI, "turkce-kaynaklar-ve-lisanslar.txt"), "w", encoding="utf-8", newline="\n") as f:
        f.write(LISANSLAR)

    print("Kaynak başına aday listesine giren kelime (2–8 harf):")
    for ad in ("zemberek", "kenet", "starlang", "trmorph", "tdd", "hrzafer", "wiktionary"):
        print("  %-9s %6d   yalnız bu kaynakta: %d" % (
            ad, sum(1 for v in adaylar.values() if ad in v), sum(1 for v in adaylar.values() if v == {ad})))
    print("  (tdd ve hrzafer yalnız mastar ekler; diğer kayıtları etiket olarak sayılır.)")
    print("Özel ad ya da Roma rakamı olduğu için alınmayan: KeNet", len({k for k in k_hepsi - k_genel if gecerli(k)}),
          " Starlang", len({k for k in s_genel - s_genel_suzulmus if gecerli(k)}))
    print("Yalnız KeNet'te olduğu için alınmayan:", len(yalniz_kenet), " ", " ".join(sorted(yalniz_kenet)))
    print("Olumsuz mastar olduğu için alınmayan (Hunspell):", len(olumsuz))
    print("Çekimli biçim ya da emir kipi göründüğü için alınmayan (Wiktionary):", len(wiki_cekimli), " ",
          " ".join(sorted(wiki_cekimli)))
    print("tr-cikar.txt ile çıkan:", len(cikan), " ", " ".join(sorted(cikan)))
    print("Birleşik aday listesi:", len(adaylar))
    mevcut = oyun_listesi()
    print("Oyundaki liste:", len(mevcut), " Ortak:", len(mevcut & set(adaylar)),
          " Yalnız mevcutta:", len(mevcut - set(adaylar)), " Yalnız adayda:", len(set(adaylar) - mevcut))
    print("Yazıldı: araclar/cikti/turkce-aday-liste.txt, turkce-aday-duz.txt, turkce-kaynaklar-ve-lisanslar.txt")


LISANSLAR = """TÜRKÇE AÇIK LİSANSLI KAYNAKLAR: SÜRÜMLER, LİSANSLAR VE LİSANS NOTLARI
(araclar/sozluk_tr_acik.py ile üretilir. Bütün kaynaklar commit'e ve SHA-256'ya sabitlenmiştir.)

Aday listesi bu kaynaklardan türetilmiş (değiştirilmiş) bir çalışmadır: tek kelimelik, 2–8 harfli kelimeler alındı;
özel adlar, kısaltmalar ve çekimli biçimler çıkarıldı; fiil kökleri mastara çevrildi; â/î/û işaretleri kaldırıldı;
Türkçe büyük harfe çevrildi; hakaret ve ayrımcı sözcükler (araclar/tr-cikar.txt) çıkarıldı.
Lisansların hepsi ticari kullanıma izin veriyor. Paylaşım koşulu olanlar: KeNet (CC BY-SA 4.0: türetilen liste de
aynı lisansla paylaşılmalı), Starlang sözlüğü (GPL 3: türetilen liste dağıtılırsa GPL 3 koşulları), TDD (MPL 2.0:
değiştirilen dosyanın kaynağı erişilebilir olmalı). Lisans metinlerinin tamamı yayından önce oyuna eklenmeli.


1) ZEMBEREK-NLP  (etiket: zemberek)
   Depo:    https://github.com/ahmetaa/zemberek-nlp  commit b20a3cffafd0a2c9ebf0fe624b01f2759fd99be4
   Dosyalar: morphology/src/main/resources/tr/ altındaki bütün .dict dosyaları: master-dictionary, non-tdk,
            informal, tdk-obsolete, abbreviations, proper, proper-from-corpus, person-names, locations-tr
            (son beşi yalnız özel ad ve kısaltma içerir; özel ad süzgeci için kullanıldı)
   Lisans:  Apache License 2.0
   Not:     Copyright 2018 Ahmet A. Akın, Mehmet D. Akın. Licensed under the Apache License, Version 2.0
            (https://www.apache.org/licenses/LICENSE-2.0). Değiştirildi: kelimeler süzüldü (yukarıya bakın).

2) KENET, STARLANG TÜRKÇE WORDNET  (etiket: kenet)
   Depo:    https://github.com/StarlangSoftware/TurkishWordNet  commit 89fee78195cac782010655cf1d04bae800c83fa5
   Dosya:   kenet.xml
   Lisans:  README: veri dosyaları (kenet.xml dahil) Creative Commons Attribution-ShareAlike 4.0 International
            (CC BY-SA 4.0); kaynak kod GPL 3. Not: kenet.xml'in kendi başlığında license="GPL-3" yazıyor; iki lisans
            da ticari kullanıma izin veriyor, README'deki CC BY-SA 4.0 esas alındı.
   Not:     KeNet - Turkish WordNet, Starlang Yazılım Danışmanlık / Olcay Taner Yıldız ve katkıda bulunanlar,
            https://github.com/StarlangSoftware/TurkishWordNet ; CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
            Değiştirildi: süzüldü. Türetilen liste de CC BY-SA 4.0 ile paylaşılmalı.

3) STARLANG TÜRKÇE SÖZLÜK DOSYASI  (etiket: starlang)
   Depo:    https://github.com/StarlangSoftware/Dictionary  commit f1ce3fc726f0903408680700b68ce940a1946d2a
   Dosya:   src/main/resources/turkish_dictionary.txt
   Lisans:  Deponun lisansı GNU General Public License 3.0 (veri için ayrı bir lisans belirtilmemiş). Ticari kullanıma
            izin verir; türetilen liste dağıtılırsa GPL 3 koşulları (kaynağın erişilebilir olması, aynı lisans) geçerli.
   Not:     Starlang Dictionary, Starlang Yazılım Danışmanlık, https://github.com/StarlangSoftware/Dictionary ;
            GNU GPL 3.0 (https://www.gnu.org/licenses/gpl-3.0.html). Değiştirildi: süzüldü, fiiller mastara çevrildi.

4) TRMORPH  (etiket: trmorph)
   Depo:    https://github.com/coltekin/TRmorph  commit fbceb1133fbdc51bd63693d448b7cb75672e2256
   Dosyalar: lexicon/ altındaki noun, verb, verb_la, adjective, adverb, conjunction, determiner, interjection,
            onomatopoeia, postposition, pronoun, qwords, new-items, circumflex, reduplication
            (proper_noun, person_names, location_names, abbreviation, symbol, punctuation, emoticon, common_typos,
            tinglish, childes-forms gibi dosyalar alınmadı)
   Lisans:  MIT
   Not:     Copyright (c) 2011-2015 Çağrı Çöltekin <cagri@coltekin.net>
            Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
            associated documentation files (the "Software"), to deal in the Software without restriction, including
            without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
            copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
            following conditions: The above copyright notice and this permission notice shall be included in all
            copies or substantial portions of the Software.
            THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
            LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
            EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
            IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
            USE OR OTHER DEALINGS IN THE SOFTWARE.

5) TDD HUNSPELL TÜRKÇE SÖZLÜĞÜ  (etiket: tdd)
   Depo:    https://github.com/tdd-ai/hunspell-tr  commit 7302eca5f3652fe7ae3d3ec06c44697c97342b4e
   Dosya:   tr_TR.dic
   Lisans:  Mozilla Public License 2.0
   Not:     Hunspell dictionary for Turkish, Turkish Data Depository (TDD) group: Ali Safaya, Arda Göktoğan, Deniz Yuret,
            Emirhan Kurtuluş, Taner Sezer. This Source Code Form is subject to the terms of the Mozilla Public License,
            v. 2.0. If a copy of the MPL was not distributed with this file, You can obtain one at https://mozilla.org/MPL/2.0/.

6) HRZAFER HUNSPELL TÜRKÇE SÖZLÜĞÜ  (etiket: hrzafer)
   Depo:    https://github.com/hrzafer/hunspell-tr deposunda yalnız sözlük üreten program var, sözlük dosyası yok.
            Sözlüğün kendisi wooorm/dictionaries paketinden (dictionary-tr) alındı:
            https://github.com/wooorm/dictionaries  commit 8cfea406b505e4d7df52d5a19bce525df98c54ab, dictionaries/tr/index.dic
   Lisans:  MIT
   Not:     Copyright (c) 2014 Harun Reşit Zafer
            Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
            associated documentation files (the "Software"), to deal in the Software without restriction, including
            without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
            copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the
            following conditions: The above copyright notice and this permission notice shall be included in all
            copies or substantial portions of the Software.
            THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT
            LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO
            EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
            IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE
            USE OR OTHER DEALINGS IN THE SOFTWARE.

7) TÜRKÇE WIKTIONARY  (etiket: wiktionary)
   Kaynak:  kaikki.org Türkçe dökümü (kaikki.org-dictionary-Turkish.jsonl; wiktextract ile İngilizce Vikisözlük'ten
            çıkarılmış), elle indirildi; araclar/wiktionary_tr.py ile kelime listesine çevrildi.
   Lisans:  Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0) ve GNU Free Documentation License (GFDL)
   Not:     İçerik Vikisözlük (Wiktionary) katkıcılarına aittir, https://en.wiktionary.org ; kaikki.org (Tatu Ylonen,
            wiktextract) aracılığıyla alındı. CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
            Değiştirildi: süzüldü. Türetilen liste de CC BY-SA 4.0 ile paylaşılmalı.
"""

if __name__ == "__main__":
    main()
