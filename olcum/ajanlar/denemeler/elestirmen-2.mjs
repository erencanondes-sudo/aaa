import fs from "node:fs";
const B0="/home/claude/work/oyun/olcum/";
const { dilYukle } = await import(B0+"olcum-v2/oyun.mjs");
const { kur, oynaCet, olasi, uretec, O } = await import(B0+"ajanlar/denemeler/cet-bot.mjs");
const d=dilYukle("tr"),A0=fs.readFileSync(B0+"olcum-v2/ayarlar.json","utf8"),e0=JSON.parse(fs.readFileSync(B0+"ajanlar/denemeler/cet-ayar.json","utf8"));
const K=[];for(const b of fs.readFileSync(B0+"testler/ben-test2.txt","utf8").trim().split(/\n\s*\n/)){const T=b.match(/Tohum: (\w+)/)[1],z=+b.match(/Zorluk: (\d+)/)[1];const t=await kur("tr",T,z);K.push({T,z,t,a:JSON.stringify(t.taslar)});}
const TEK=200;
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

const V={taslak:[a=>a,.76],yari:[a=>{a.arama.enAz+=a.arama.zorluk/12;a.arama.zorluk/=2;return a},.74],hic:[a=>{a.arama.enAz+=a.arama.zorluk/6;a.arama.zorluk=0;return a},.77]};
for(const [ad,[f,hiz]] of Object.entries(V)){const a=f(JSON.parse(A0)),e={...e0,hiz};let s1=0,s2=0,n=0;const q1=[],q2=[];
 for(let j=0;j<TEK;j++){const S=[];for(const g of K){const x=uretec(["el2",g.T,j].join("|"));g.t.sira.konum={serbest:0,sesli:0,sessiz:0};const t=new O.Tahta(JSON.parse(g.a),g.t.sira,"tr");cur=[];const y=oynaCet(d,t,a,2,()=>x()/4294967296,e);let pr=0;y.yazilan.forEach((w,i)=>{S.push([cur[i][0],w.t-pr,cur[i][2]]);pr=w.t;});}
  const F=S.filter(r=>r[0]<69),Z=S.filter(r=>r[0]>=160);if(F.length<5||Z.length<5)continue;const T=v=>v.reduce((s,r)=>s+r[1],0),P=v=>v.reduce((s,r)=>s+r[2],0);
  q1.push((T(Z)/Z.length)/(T(F)/F.length));q2.push((P(Z)/T(Z))/(P(F)/T(F)));}
 const m=v=>{v.sort((x,y)=>x-y);return [v[Math.floor(v.length*.05)],v[v.length>>1],v[Math.floor(v.length*.95)]].map(x=>x.toFixed(2)).join("/")};
 console.log(ad,"n",q1.length,"süre oranı 5/50/95",m(q1),"kayıt 1.62; bot>=1.62:",q1.filter(x=>x>=1.62).length,"| p/s oranı",m(q2),"kayıt 1.67; bot<=1.67:",q2.filter(x=>x<=1.67).length);}
cur=null;const {hizliOzet}=await import(B0+"ajanlar/denemeler/cet-bot.mjs");hizliOzet(true);
const N=200,P={};for(const kod of ["tr","pt","es","de","pl"]){const D=dilYukle(kod);for(const [ad,[f,hiz]] of Object.entries(V)){const a=f(JSON.parse(A0)),e={...e0,hiz};let p=0;for(let i=0;i<N;i++){const x=uretec(["el3",kod,i].join("|"));p+=oynaCet(D,await kur(kod,"t"+i,30),a,2,()=>x()/4294967296,e).puan/N;}P[kod+ad]=p;console.log(kod,ad,p.toFixed(0),(P["tr"+ad]/p).toFixed(2));}delete D.sakla;}
