"""Klasik'te denge yöntemlerini aynı puanlar üzerinde karşılaştırır. Çalıştır: python3 yontem.py k1.json k2.json
Yöntem yarı tahtalarda kurulur (çift numaralılar), öteki yarıda sınanır."""
import json,sys,itertools
import numpy as np
D={}
for f in sys.argv[1:]: D.update(json.load(open(f)))
L=["tr","en","es","de","fr","it","pt","nl","pl"]; SV=["kötü","orta","iyi","çok iyi"]
X={d:np.array(D[d]["p1"],float) for d in L}; X2={d:np.array(D[d]["p2"],float) for d in L}; PAR={d:np.array(D[d]["par"]) for d in L}; KE={d:np.array(D[d]["kelime"]) for d in L}
n=X["tr"].shape[1]; A=np.arange(n)%2==0; B=~A
def kaz(a,b):
    b=np.sort(b); return (np.searchsorted(b,a,"left")+np.searchsorted(b,a,"right")).mean()/2/len(b)
def rapor(ad,f):
    sat=[]
    for s in range(4):
        o=[kaz(f(a,X[a][s][B],B,s),f(b,X[b][s][B],B,s)) for a,b in itertools.combinations(L,2)]
        pay=.03 if s==1 else .05; sat.append(f"{sum(abs(x-.5)>pay for x in o)}/36 (en uç {50+100*max(abs(x-.5) for x in o):.1f})")
    # orta, iyi oyuncuyu ne sıklıkta yener (farklı diller, ortalama)
    m=np.mean([kaz(f(a,X[a][1][B],B,1),f(b,X[b][2][B],B,2)) for a in L for b in L if a!=b])
    print(f"| {ad} | "+" | ".join(sat)+f" | {100*m:.1f} |")
print("| Yöntem | "+" | ".join(SV)+" | ortanın iyiyi yenmesi % |\n|---|---|---|---|---|---|")
rapor("ham",lambda d,p,m,s:p)
def kats(s): return {d:X["tr"][s][A].mean()/X[d][s][A].mean() for d in L}
k=[kats(s) for s in range(4)]
rapor("tek katsayı (orta)",lambda d,p,m,s:p*k[1][d])
kk={d:np.exp(np.mean([np.log(k[s][d]) for s in (1,2)])) for d in L}
rapor("tek katsayı (orta-iyi ortası)",lambda d,p,m,s:p*kk[d])
kh={d:np.exp(np.mean([np.log(k[s][d]) for s in range(4)])) for d in L}
rapor("tek katsayı (dört seviyenin ortası)",lambda d,p,m,s:p*kh[d])
rapor("seviyeye göre katsayı",lambda d,p,m,s:p*k[s][d])
# parçalı doğrusal: dört seviyenin ortalamalarını Türkçe ortalamalara bağlar
def par(d,p,m,s):
    x=np.r_[0,[X[d][i][A].mean() for i in range(4)]]; y=np.r_[0,[X["tr"][i][A].mean() for i in range(4)]]
    return np.where(p<=x[-1],np.interp(p,x,y),p*y[-1]/x[-1])
rapor("eğri (4 noktalı çevirme çizgisi)",par)
def yuz(ag):
    Q=np.linspace(.0025,.9975,400); T={}
    for d in L:
        v=np.concatenate([X[d][s][A] for s in range(4)]); w=np.concatenate([np.full(A.sum(),ag[s]/A.sum()) for s in range(4)]); i=np.argsort(v,kind="stable"); T[d]=(v[i],np.cumsum(w[i])/w.sum())
    return lambda d,p,m,s:(np.searchsorted(T[d][0],p,"left")/1.0*0+np.interp(p,*[np.unique(T[d][0]),np.array([T[d][1][T[d][0]==u][-1] for u in np.unique(T[d][0])])]))
rapor("yüzdelik (karışım 20/50/25/5)",yuz([.2,.5,.25,.05]))
rapor("yüzdelik (karışım 5/25/50/20)",yuz([.05,.25,.5,.2]))
rapor("tahtaya göre (puan ÷ o tahtanın orta-bot ortalaması)",lambda d,p,m,s:p/PAR[d][m])
print("\nKatsayılar (3000 tahta):",{d:[round(X['tr'][s].mean()/X[d][s].mean(),3) for s in range(4)] for d in L})
print("Eğri noktaları (dört seviye ortalaması):",{d:[round(X[d][s].mean()) for s in range(4)] for d in L})
print("\nKatsayı hatasının bedeli (orta, TR-DE; aynı seviye): ")
for h in (0,.02,.05,.1,.15,.2): print(f"  %{h*100:.0f} hata → kazanma %"," / ".join(f"{SV[s]} {100*np.mean([kaz(X[a][s]*k[s][a]*(1+h),X[b][s]*k[s][b]) for a,b in itertools.permutations(L,2)]):.1f}" for s in range(4)))
v1=dict(tr=1,en=.978,es=.746,de=.801,fr=.842,it=.777,pt=.805,nl=.968,pl=1.206)
o={(a,b):kaz(X[a][1]*v1[a],X[b][1]*v1[b]) for a,b in itertools.combinations(L,2)}
u=max(o,key=lambda z:abs(o[z]-.5)); print("v1 katsayısı v2 botunda, orta: hedef dışı",sum(abs(x-.5)>.03 for x in o.values()),"/36; en uç",u,round(100*o[u],1))
print("\nŞans payı (aynı seviye, orta): puan değişkenliğinin ne kadarı tahtadan:",{d:round(float(np.corrcoef(X[d][1],X2[d][1])[0,1]),2) for d in L})
print("Kelime sayısı ortalama puanı ne kadar açıklıyor (log-kelime ile orta-bot ortalaması ilişkisi r):",{d:round(float(np.corrcoef(np.log(KE[d]),PAR[d])[0,1]),2) for d in L})
# seviye karışık eşleşme: bir yarım basamak fark dil hatasına denk mi
for a,b in ((0,1),(1,2),(2,3)): print(f"seviye farkı {SV[a]}→{SV[b]} (aynı dil):",{d:round(100*kaz(X[d][a],X[d][b]),1) for d in L})
