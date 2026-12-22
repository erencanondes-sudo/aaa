import importlib,inspect,os,sys
sys.dont_write_bytecode=True;oyun="/home/claude/work/oyun";sys.path.insert(0,oyun+"/araclar")
for kod in ("es","pt","it","de","fr","pl"):
    try:
        m=importlib.import_module("sozluk_"+kod)
        if kod in("de","it"):
            yol="/tmp/onb_%s.dict"%kod;K=m.kayitlar(yol)
        else:K=m.kayitlar()
        t=open(oyun+"/diller/%s-kelimeler.js"%kod,encoding="utf-8").read();S=set(t[t.index("`")+1:t.rindex("`")].split())
        F={a:float(b) for a,b in(s.split("\t") for s in open(oyun+"/olcum/olcum-v2/veri/%s.tsv"%kod,encoding="utf-8"))}
        bag={}
        for madde,bicim,ozel in K:
            if ozel:continue
            k=m.normal(bicim)
            if k in S:bag.setdefault(madde.lower(),set()).add(k)
        kac={}
        for a,b in bag.items():
            for k in b:kac[k]=kac.get(k,0)+1
        en={};e2={};src={}
        for a,b in bag.items():
            v=sum(F.get(k,0) for k in b)
            u=sum(F.get(k,0)/kac[k] for k in b if kac[k]==1)   # yalniz tek maddeye ait bicimler
            for k in b:
                if v>en.get(k,-1):en[k]=v;src[k]=(a,max(b,key=lambda q:F.get(q,0)),v)
                e2[k]=max(e2.get(k,0),u)
        sey=[k for k in S if F.get(k,0)<1]
        r=[k for k in sey if en.get(k,0)>=1];r2=[k for k in r if e2.get(k,0)>=1]
        r10=[k for k in r if en[k]>=10];r102=[k for k in r10 if e2[k]>=10]
        print(kod,"seyrek",len(sey),"kokle seyrek olmaktan cikan",len(r),"es yazilislilar sayilmayinca",len(r2),"| 10+ :",len(r10),len(r102))
        top=sorted(r,key=lambda k:-en[k]);print("   ornek:",[(k,)+src[k][:2]+(round(src[k][2]),) for k in top[::max(1,len(top)//400)][:10]],flush=True)
        os.makedirs("/tmp/elk/o",exist_ok=True)
        with open("/tmp/elk/o/kok-%s.tsv"%kod,"w",encoding="utf-8") as f:
            for k in sorted(S):f.write("%s\t%.5g\n"%(k,max(e2.get(k,0),F.get(k,0))))
    except Exception as e:print(kod,"OLMADI",repr(e)[:200])
