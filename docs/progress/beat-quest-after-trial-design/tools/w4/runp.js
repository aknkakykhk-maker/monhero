// node runp.js 名前 成績 倍 幅 人数 第1章の周 修行 [seed始まり]
const G=require('./grow.js');const {mk}=require('./fit.js');const {person,lapsOf}=G;const fs=require('fs');
const T=[1,1.3,1.6,1.95,2.15,2.2,2.25,2.45,2.9,3.2,3.3,3.3,3.3];const C=mk(T);
const [,,nm,rate,m,k,N,l1='0',train='0',s0='0',auto='0']=process.argv;const at=[5,10,11,12,13,14,15,16,18,20,21,25,30,31,35,40,41,45,50,51,55,60,61,65,70,71,75,80,81,85,90,91,95,100,101,105,110,111,115,120];at.keep=true;
const out=[];for(let i=0;i<Number(N);i++){const p=person({rate:Number(rate),laps:lapsOf(k,Number(m),Number(l1)),train:Number(train),sd:Number(s0)+i+1,C,at,events:true,auto:auto==='1'});out.push(p);}
fs.writeFileSync(`/tmp/w4/P_${nm}_${s0}.json`,JSON.stringify(out));
