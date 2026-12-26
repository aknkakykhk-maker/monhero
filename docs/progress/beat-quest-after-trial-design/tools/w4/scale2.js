// 目盛りを、話の番号でなめらかにした物。推奨の総合力は、目安どおり(成績60%)の人のまん中
const S={};for(const a of [10,21,41,90,110]){try{Object.assign(S,JSON.parse(require('fs').readFileSync('/tmp/w4/sc_'+a+'.json')));}catch(_){}}
const ks=[10,20,30,40,50,60,80,100,120].filter(k=>S[k]);const fit=(q)=>{const x=ks.map(k=>Math.log(k)),y=ks.map(k=>Math.log(S[k][q]));// 2次の当てはめ
 const m=[[0,0,0],[0,0,0],[0,0,0]],v=[0,0,0];x.forEach((a,i)=>{const p=[1,a,a*a];for(let r=0;r<3;r++){v[r]+=p[r]*y[i];for(let c=0;c<3;c++)m[r][c]+=p[r]*p[c];}});for(let i=0;i<3;i++){const d=m[i][i];for(let j=i;j<3;j++)m[i][j]/=d;v[i]/=d;for(let r=0;r<3;r++)if(r!==i){const f=m[r][i];for(let j=i;j<3;j++)m[r][j]-=f*m[i][j];v[r]-=f*v[i];}}return n=>{const a=Math.log(n);return Math.exp(v[0]+v[1]*a+v[2]*a*a);};};
const H=fit('hp'),A=fit('atk');const at=[...Object.keys(S)].map(Number).sort((a,b)=>a-b);const rec=n=>{if(S[n])return S[n].f;const lo=at.filter(k=>k<=n).pop(),hi=at.find(k=>k>=n);return S[lo].f+(S[hi].f-S[lo].f)*(n-lo)/(hi-lo);};
module.exports={sc:n=>({hp:H(n),atk:A(n)}),rec,S};
if(require.main===module)for(const n of [10,15,20,30,40,60,80,100,120])console.log(n,'hp',H(n).toFixed(2),S[n]&&S[n].hp,'atk',A(n).toFixed(2),S[n]&&S[n].atk,'推奨',rec(n));
