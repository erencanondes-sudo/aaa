import fs from "node:fs";
const B0="/home/claude/work/oyun/olcum/";
const {dilYukle}=await import(B0+"olcum-v2/oyun.mjs");const {kur,oynaCet,olasi,uretec,O,hizliOzet}=await import(B0+"ajanlar/denemeler/cet-bot.mjs");
const d=dilYukle("tr"),A0=fs.readFileSync(B0+"olcum-v2/ayarlar.json","utf8"),e=JSON.parse(fs.readFileSync(B0+"ajanlar/denemeler/cet-ayar.json","utf8"));
const H=[],T=[];
fs.readFileSync(B0+"testler/ben-test2.txt","utf8").trim().split(/\n\s*\n/).forEach((b,g)=>{T.push([b.match(/Tohum: (\w+)/)[1],+b.match(/Zorluk: (\d+)/)[1]]);let o=+b.match(/Açılış: .*olası (\d+)/)[1],s=0;
for(const m of b.matchAll(/^(\S+) ([\d.]+)-([\d.]+) \| yerler .*olası (\d+)/gm)){H.push({g,o,n:m[1].length,s:+m[3]-s,d:+m[2]-s});s=+m[3];o=+m[4];}});
const V={bagli:a=>a,yari:a=>{a.arama.enAz+=a.arama.zorluk/12;a.arama.zorluk/=2;return a},hic:a=>{a.arama.enAz+=a.arama.zorluk/6;a.arama.zorluk=0;return a}};
const ort=(L,k)=>L.reduce((p,q)=>p+q[k],0)/L.length;
const oz=(L,f)=>{const x=L.filter(f),F=x.filter(q=>q.o<69),Z=x.filter(q=>q.o>=161);return [F.length,Z.length,ort(F,"s"),ort(Z,"s"),ort(F,"d"),ort(Z,"d")]};
const F3=[["3+",q=>q.n>2],["3-4",q=>q.n==3||q.n==4],["5+",q=>q.n>4]];
for(const [n,f] of F3)console.log("kayit",n,oz(H,f).map(x=>x.toFixed(1)).join(" "));
for(const [ad,v] of Object.entries(V)){const a=v(JSON.parse(A0)),R=[];for(let j=0;j<100;j++){const L=[];for(const [t,z] of T){const x=uretec(["z3",t,j].join("|")),y=oynaCet(d,await kur("tr",t,z),a,2,()=>x()/4294967296,e);let s=0;for(const w of y.yazilan){L.push({o:w.olasi,n:w.k.length,s:w.t-s,d:w.dusunme});s=w.t;}}R.push(L);}
 for(const [n,f] of F3){const h=oz(R.flat(),f),hr=oz(H,f),q=R.map(L=>{const o=oz(L,f);return o[3]/o[2]}).filter(isFinite);console.log(ad,n,h.map(x=>x.toFixed(1)).join(" "),"kayit orani",(hr[3]/hr[2]).toFixed(2),"botta >=:",q.filter(x=>x>=hr[3]/hr[2]).length+"/"+q.length);}}
hizliOzet(true);let N=400,c={o300:0,o440:0,k440:0,z300:0};const a=JSON.parse(A0);for(let i=0;i<N;i++){const x=uretec("s"+i),y=oynaCet(d,await kur("tr","s"+i,30),V.hic(JSON.parse(A0)),2,()=>x()/4294967296,e);const m=y.yazilan.reduce((p,w)=>p+w.olasi,0)/y.yazilan.length;if(m>300)c.o300++;if(m>440)c.o440++;}
console.log(N,"tohumda kelime başına ortalama zenginlik",c);
