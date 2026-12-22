"""python3 cet-ozet.py c1.json c2.json k1.json k2.json — Çetrefilli taslak ölçümünün özeti; Klasik katsayılarıyla karşılaştırma"""
import json,sys,itertools,numpy as np
C={};K={}
for f in sys.argv[1:3]: C.update(json.load(open(f)))
for f in sys.argv[3:5]: K.update(json.load(open(f)))
L=["tr","en","es","de","fr","it","pt","nl","pl"]; Z=["0","30","60","100"]; W={"0":.25,"30":.40,"60":.2,"100":.15}
def kaz(a,b):
    b=np.sort(b); return (np.searchsorted(b,a,"left")+np.searchsorted(b,a,"right")).mean()/2/len(b)
print("Ortalama puan (iyi bot), zorluk 0 / 30 / 60 / 100; jokerli kelime; bilinen kelimesi 5 sn'den erken biten oyun")
for d in L: print("|",d,"|"," | ".join(str(round(np.mean(C[d][z]["iyi"]))) for z in Z),"|",f"%{100*(1-np.mean(C[d]['100']['iyi'])/np.mean(C[d]['0']['iyi'])):.0f} kayıp |",round(np.mean([C[d][z]["joker"] for z in Z]),1),"|",round(100*np.mean([C[d][z]["takil"] for z in Z]),1),"% |")
print("aynı, orta bot"); 
for d in L: print("|",d,"|"," | ".join(str(round(np.mean(C[d][z]["orta"]))) for z in Z),"|",f"%{100*(1-np.mean(C[d]['100']['orta'])/np.mean(C[d]['0']['orta'])):.0f} kayıp |")
hep=lambda d,s:np.concatenate([C[d][z][s] for z in Z])
sv={"orta":1,"iyi":2,"cokiyi":3}
kat={}
for s,i in sv.items():
    c={d:np.mean(hep("tr",s))/np.mean(hep(d,s)) for d in L}; k={d:np.mean(K["tr"]["p1"][i])/np.mean(K[d]["p1"][i]) for d in L}; kat[s]=(c,k)
    # hata payı: aynı tohum numaralı oyunları birlikte yeniden örnekleme
    r=np.random.default_rng(1); n=len(C["tr"]["0"][s]); h={}
    for d in L:
        T=np.array([C["tr"][z][s] for z in Z]);X=np.array([C[d][z][s] for z in Z]); h[d]=np.std([T[:,r.integers(0,n,n)].mean()/X[:,r.integers(0,n,n)].mean() for _ in range(300)])
    print(s,"Çetrefilli taslak:"," ".join(f"{d} {c[d]:.2f}±{2*h[d]:.2f}" for d in L)); print(s,"Klasik        :"," ".join(f"{d} {k[d]:.2f}" for d in L))
def cift(f,s,z=None):
    v={d:(np.array(C[d][z][s]) if z else hep(d,s))*f[d] for d in L}; o={(a,b):kaz(v[a],v[b]) for a,b in itertools.combinations(L,2)}
    u=max(o,key=lambda q:abs(o[q]-.5)); pay=.03 if s=="orta" else .05
    return f"{sum(abs(x-.5)>pay for x in o.values())}/36, en uç {u[0]}-{u[1]} {100*o[u]:.1f}"
bir={d:1 for d in L}
for s in sv: print(s,"| ham:",cift(bir,s),"| Klasik orta katsayısıyla:",cift(kat["orta"][1],s),"| kendi (orta) katsayısıyla:",cift(kat["orta"][0],s))
for z in Z: print("zorluk",z,"iyi, Çetrefilli iyi katsayısıyla:",cift(kat["iyi"][0],"iyi",z))
print("Zorluğa göre katsayı (iyi):"); 
for z in Z: print("  ",z," ".join(f"{d} {np.mean(C['tr'][z]['iyi'])/np.mean(C[d][z]['iyi']):.2f}" for d in L))
print("Açılış zenginliği puanı ne kadar belirliyor (iyi, r, log): Çetrefilli açılış",{d:round(float(np.corrcoef(np.log(np.array(C[d]['30']['acilis'])+1),C[d]['30']['iyi'])[0,1]),2) for d in L}); print(" Klasik",{d:round(float(np.corrcoef(np.log(K[d]['kelime']),K[d]['p1'][2])[0,1]),2) for d in L})
print("sapma/ortalama iyi: Çet",{d:round(np.std(C[d]['30']['iyi'])/np.mean(C[d]['30']['iyi']),2) for d in L},"Klasik",{d:round(np.std(K[d]['p1'][2])/np.mean(K[d]['p1'][2]),2) for d in L})
a=np.array(C["tr"]["30"]["acilis"]);p=np.array(C["tr"]["30"]["iyi"]); print("Türkçe açılışı 60'tan az:",round(p[a<60].mean()),"(",(a<60).sum(),"oyun) ; 60+:",round(p[a>=60].mean()))
kk=np.array(K["tr"]["kelime"]);
print("uzunluk dağılımı (iyi, zorluk 30) 2..8:",{d:[round(x,1) for x in C[d]['30']['u'][2:]] for d in L})
