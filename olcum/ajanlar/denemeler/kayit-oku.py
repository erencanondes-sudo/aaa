"""27 oyun kaydından özet sayılar. Çalıştır: python3 kayit-oku.py <olcum klasörü>"""
import re,sys,math,statistics as st
K=sys.argv[1]
P={2:10,3:15,4:25,5:55,6:70,7:85,8:100}
kl=[]
for b in re.split(r"\n\s*\n",open(K+"/testler/ben.txt",encoding="utf-8").read().strip()):
    ks=[x.rsplit(" ",1) for x in re.search(r"Kelimeler: (.*)",b)[1].split(", ")]
    kl.append(dict(no=int(re.search(r"Test (\d+)",b)[1]),puan=int(re.search(r"puan (\d+)",b)[1]),ks=[(w,float(z.split("-")[-1])) for w,z in ks]))
ce=[]
for b in re.split(r"\n\s*\n",open(K+"/testler/ben-test2.txt",encoding="utf-8").read().strip()):
    ks=[]; once=8; olas=[int(re.search(r"olası (\d+)",b)[1])]; yeni=[]
    for m in re.finditer(r"^(\S+) ([\d.]+)-([\d.]+) \| yerler ([\d ]+) → yeni: (.*?) \| tahta: (.*?) \| olası (\d+)",b,re.M):
        ks.append((m[1],float(m[3]),float(m[2]),"7" in m[4].split() )); olas.append(int(m[7])); yeni.append(0 if m[5]=="-" else len(m[5].split()))
        ks[-1]+=(m[6],)
    # joker mi: 7. yer, o andaki tahtada ★ varsa
    ac=re.search(r"Açılış: (.*?) \|",b)[1]; t=[ac]+[k[4] for k in ks]
    ks=[(k[0],k[1],k[2],k[3] and "★" in t[i]) for i,k in enumerate(ks)]
    ce.append(dict(no=int(re.search(r"Test2 (\d+)",b)[1]),puan=int(re.search(r"puan (\d+)",b)[1]),z=int(re.search(r"Zorluk: (\d+)",b)[1]),ks=ks,olas=olas,yeni=yeni))
def adim(a,b):
    if len(a)<3 or len(b)<3: return 0
    if abs(len(a)-len(b))>1: return 0
    if len(a)==len(b): return sum(x!=y for x,y in zip(a,b))==1
    u,k=(a,b) if len(a)>len(b) else (b,a)
    return any(u[:i]+u[i+1:]==k for i in range(len(u)))
def oz(ad,L):
    p=[x["puan"] for x in L]; n=len(L)
    print(f"\n{ad}: {n} oyun, ortalama {st.mean(p):.0f}, sapma {st.stdev(p):.0f}, ortalamanın hatası ±{st.stdev(p)/n**.5:.0f}")
    print(" kelime/oyun",round(sum(len(x['ks']) for x in L)/n,1)," uzunluk başına:",{u:round(sum(len(k[0])==u for x in L for k in x['ks'])/n,1) for u in range(2,9)})
    print(" puan payı:",{u:round(100*sum(P[u] for x in L for k in x['ks'] if len(k[0])==u)/sum(p)) for u in range(2,9)})
    print(" 30 sn dilim puan:",[round(sum(P[len(k[0])] for x in L for k in x['ks'] if q*30<k[1]<=(q+1)*30)/n) for q in range(4)])
    u3=[(x['ks'][i-1][0],x['ks'][i][0]) for x in L for i in range(1,len(x['ks'])) if len(x['ks'][i][0])>2]
    print(" zincir payı (3+ harfli, bir öncekinin komşusu):",sum(bool(adim(a,b)) for a,b in u3),"/",sum(len(k[0])>2 for x in L for k in x['ks']))
    print(" hesap denetimi:",all(sum(P[len(k[0])] for k in x['ks'])==x['puan'] for x in L))
oz("Klasik",kl); oz("Klasik 13-20",[x for x in kl if x["no"]>12]); oz("Klasik 16-20",[x for x in kl if x["no"]>15]); oz("Çetrefilli",ce)
oz("Çet. zorluk>=90",[x for x in ce if x["z"]>=90]); oz("Çet. zorluk<90",[x for x in ce if x["z"]<90])
print("\nÇetrefilli oyun oyun: no zorluk puan açılış-olası ortalama-olası en-düşük ilk60sn-geçince kelime joker yeni-harf")
for x in ce:
    i60=next((i for i,o in enumerate(x["olas"]) if o>=60),None)
    print(x["no"],x["z"],x["puan"],x["olas"][0],round(st.mean(x["olas"])),min(x["olas"]),("baştan" if i60==0 else f"{x['ks'][i60-1][1]:.0f}. sn"),len(x["ks"]),sum(k[3] for k in x["ks"]),sum(x["yeni"]))
j=sum(k[3] for x in ce for k in x["ks"]); b5=sum(len(k[0])>=5 for x in ce for k in x["ks"])
print("jokerli",j,"5+ harfli",b5)
iki=[k[1] for x in ce for k in x["ks"] if len(k[0])==2]; print("2 harfli ortalama anı",round(st.mean(iki)),"sayısı",len(iki), "son 30 sn:",sum(t>90 for t in iki))
a=[x["puan"] for x in ce if x["z"]>=90]; b=[x["puan"] for x in ce if x["z"]<90]
import itertools
s=[x["puan"] for x in ce]; g=st.mean(b)-st.mean(a); c=list(itertools.combinations(range(7),3)); say=sum(abs(st.mean([s[i] for i in range(7) if i not in q])-st.mean([s[i] for i in q]))>=g-1e-9 for q in c)
print("fark",round(g),"rastgele bölünmede bu kadar ya da daha büyük fark:",say,"/",len(c))
