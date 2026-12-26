// 決めた数字を1か所に
const SC=require('./scale2.js');const D={10:3167,20:5780,30:7660,40:10000,50:12060,60:14180,70:16560,80:19070,90:22630,100:26260,110:30000,120:33530};
const rec=n=>{if(n>=120)return D[120];const a=Math.floor(n/10)*10,t=(n-a)/10;return D[a]*Math.pow(D[a+10]/D[a],t);};
const K=n=>n>=20?1:.8+.2*(n-11)/9;const LINE=Number(process.env.LINE||.85),PW=Number(process.env.PW||5);
const g=ra=>Math.min(1,ra/LINE)**PW;
module.exports={rec,K,g,sc:SC.sc,LINE,PW,D};
