import fs from "node:fs";
const B0="/home/claude/work/oyun/olcum/";
const { dilYukle } = await import(B0+"olcum-v2/oyun.mjs");
const { kur, oynaCet, olasi, uretec, O } = await import(B0+"ajanlar/denemeler/cet-bot.mjs");
const d=dilYukle("tr"),A0=fs.readFileSync(B0+"olcum-v2/ayarlar.json","utf8"),e0=JSON.parse(fs.readFileSync(B0+"ajanlar/denemeler/cet-ayar.json","utf8"));
const K=[];for(const b of fs.readFileSync(B0+"testler/ben-test2.txt","utf8").trim().split(/\n\s*\n/)){const T=b.match(/Tohum: (\w+)/)[1],z=+b.match(/Zorluk: (\d+)/)[1];const t=await kur("tr",T,z);K.push({T,z,t,a:JSON.stringify(t.taslar)});}
const TEK=60;
function kos(a,e){const R=[];let p=0;for(const g of K)for(let j=0;j<TEK;j++){const x=uretec(["el",g.T,j].join("|"));g.t.sira.konum={serbest:0,sesli:0,sessiz:0};
 const t=new O.Tahta(JSON.parse(g.a),g.t.sira,"tr");const y=oynaCet(d,t,a,2,()=>x()/4294967296,e);p+=y.puan/K.length/TEK;let o=0,once=0,oi=0;
 // olas yalnız tahta değişince eklenir; kelime başına yeniden kurulamadığı için tahtayı yeniden oynat
 R.push({g,y});}
 return [p,R];}
function tablo(R0){return null}
// kelime başı "olası" için oynaCet'in sırasını izlemek yerine tahta.kelimeYaz'ı sarmala
const W=[];const eski=O.Tahta.prototype.kelimeYaz;let cur=null;
O.Tahta.prototype.kelimeYaz=function(...q){const o=olasi(d,this.taslar).size;const c=eski.apply(this,q);if(cur)cur.push([o,c.kelime.length,c.puan]);return c;};
function olc(a,e){const S=[];let p=0;for(const g of K)for(let j=0;j<TEK;j++){const x=uretec(["el",g.T,j].join("|"));g.t.sira.konum={serbest:0,sesli:0,sessiz:0};
 const t=new O.Tahta(JSON.parse(g.a),g.t.sira,"tr");cur=[];const y=oynaCet(d,t,a,2,()=>x()/4294967296,e);p+=y.puan/K.length/TEK;let pr=0;y.yazilan.forEach((w,i)=>{const n=w.k.length;S.push([cur[i][0],w.t-pr,n,cur[i][2]]);pr=w.t;});}
 return [p,S];}
const med=v=>{v=[...v].sort((a,b)=>a-b);return v[v.length>>1]};
for(const [ad,f] of [["taslak",a=>a],["yari bagli",a=>{a.arama.enAz+=a.arama.zorluk/12;a.arama.zorluk/=2;return a}],["hic bagli degil",a=>{a.arama.enAz+=a.arama.zorluk/6;a.arama.zorluk=0;return a}]]){
 const a=f(JSON.parse(A0)),e={...e0};let l=.1,u=2;for(let i=0;i<9;i++){e.hiz=Math.sqrt(l*u);olc(a,e)[0]>950?l=e.hiz:u=e.hiz;}
 const [p,S]=olc(a,e);console.log(ad,"hiz",e.hiz.toFixed(2),"puan",p.toFixed(0));
 for(const [x,y] of [[0,69],[69,160],[160,9999]]){const q=S.filter(r=>r[0]>=x&&r[0]<y);const T=q.reduce((s,r)=>s+r[1],0);console.log("  ",x,y,"pay",(q.length/S.length).toFixed(2),"tüm süre ort",(T/q.length).toFixed(2),"ortanca",med(q.map(r=>r[1])).toFixed(2),"harf",(q.reduce((s,r)=>s+r[2],0)/q.length).toFixed(2),"puan/sn",(q.reduce((s,r)=>s+r[3],0)/T).toFixed(2));}
}
cur=null;let n440=0,N=600;for(let i=0;i<N;i++){const t=await kur("tr","z"+i,30);if(olasi(d,t.taslar).size>440)n440++;}console.log("tr açılış>440:",n440,"/",N);
