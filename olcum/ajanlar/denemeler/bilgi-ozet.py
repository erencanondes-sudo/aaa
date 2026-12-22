"""python3 bilgi-ozet.py <model.json>... : modellerin katsayıları, taşan çiftler"""
import json,sys,itertools,numpy as np
L=["tr","en","es","de","fr","it","pt","nl","pl"]; SV=["kötü","orta","iyi","çok iyi"]
def kaz(a,b):
    b=np.sort(b); return (np.searchsorted(b,a,"left")+np.searchsorted(b,a,"right")).mean()/2/len(b)
for f in sys.argv[1:]:
    D=json.load(open(f)); l=[d for d in L if d in D]; X={d:np.array(D[d]["p"],float) for d in l}; ad=f.split("m_")[-1][:-5]
    print(f"\n### {ad}  hız {D['_']['hiz']:.2f}  Türkçe puan {[round(X['tr'][s].mean()) for s in range(4)]}")
    K=[{d:X["tr"][s].mean()/X[d][s].mean() for d in l} for s in range(4)]
    for s in range(4): print(f"| {SV[s]} | "+" | ".join(f"{K[s][d]:.2f}" for d in l[1:])+" |")
    print("| bilinen kelime (iyi, tahta başına) | "+" | ".join(f"{d} {D[d]['bilinen'][2]:.0f}" for d in l)+" |"); print("| seyrek kelimelerin puandaki payı % (iyi) | "+" | ".join(f"{d} {100*D[d]['seyrekPuan']:.0f}" for d in l)+" |")
    k={d:np.sqrt(K[1][d]*K[2][d]) for d in l}
    for s in range(4):
        o={(a,b):kaz(X[a][s]*k[a],X[b][s]*k[b]) for a,b in itertools.combinations(l,2)}; pay=.03 if s==1 else .05
        t=[f"{a}-{b} {100*v:.0f}" for (a,b),v in o.items() if abs(v-.5)>pay]; print(f"  tek katsayı (orta-iyi ortası), {SV[s]}: {len(t)}/{len(o)} taşan; en uç {50+100*max(abs(v-.5) for v in o.values()):.1f}",", ".join(t) if len(t)<14 else "")
