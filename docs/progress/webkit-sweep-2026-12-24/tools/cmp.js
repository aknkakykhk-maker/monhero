// cmp.js <wkDir> <crDir> [名前の対応json] : 親は同じなのに自分の幅/横位置/高さが違う部品だけを出す
const fs=require('fs'),path=require('path');
function cmp(a,b){const res=[];const mb=new Map(b.out.map((x,i)=>[x[0],i]));let only=0;
 for(const x of a.out){const i=mb.get(x[0]);if(i==null){only++;continue}const y=b.out[i];
  if(x[6]<0)continue;const pa=a.out[x[6]],pb=b.out[y[6]];
  const vis=/hidden|\/0\//.test(x[10]);if(vis)continue;if((x[7]||'')!==(y[7]||''))continue;
  if(/^(path|g|circle|rect|br|option|filter|defs|lineargradient|stop|use|ellipse|line|polygon|text|tspan)$/.test(x[1]))continue;
  const big=Math.max(x[4]*x[5],y[4]*y[5]);if(big<60)continue;
  const pw=Math.abs(pa[4]-pb[4]),ph=Math.abs(pa[5]-pb[5]);
  const dw=x[4]-y[4],dh=x[5]-y[5],dx=(x[2]-pa[2])-(y[2]-pb[2]),dy=(x[3]-pa[3])-(y[3]-pb[3]);
  const d=[];const tw=Math.max(8,y[4]*.05),th=Math.max(8,y[5]*.08);
  if(Math.abs(dw)>tw&&pw<Math.abs(dw)*.6)d.push('w');if(Math.abs(dx)>8&&pw<Math.abs(dx)*.6&&Math.abs(dx+dw/2)>4)d.push('x');
  if(Math.abs(dh)>th&&ph<Math.abs(dh)*.6)d.push('h');if(Math.abs(dy)>10&&ph<Math.abs(dy)*.6)d.push('y');
  if(x[9]>4&&y[9]<=1)d.push('over');
  if(d.length)res.push({s:Math.abs(dw)+Math.abs(dx)+Math.abs(dh)+Math.abs(dy),d:d.join(''),k:x[1],cls:x[8],t:(x[7]||'')||(a.out.filter(z=>z[0].startsWith(x[0]+'>')&&z[7]).slice(0,2).map(z=>z[7]).join('/')),wk:x.slice(2,6),cr:y.slice(2,6),st:x[10],key:x[0]})}
 // 祖先に同じずれがあれば省く
 const out=[];for(const r of res.sort((p,q)=>p.key.length-q.key.length)){if(!out.some(o=>r.key.startsWith(o.key+'>')&&o.d===r.d&&Math.abs(o.s-r.s)<o.s*.3))out.push(r)}
 return{res:out.sort((p,q)=>q.s-p.s),only,na:a.out.length,nb:b.out.length}}
module.exports=cmp;
if(require.main===module){const [,,A,B,lim='6']=process.argv;const seen=new Map();for(const f of fs.readdirSync(A).filter(f=>f.endsWith('.json')&&f[0]!=='_').sort()){if(!fs.existsSync(path.join(B,f))){console.log('- '+f+' chromium に無い');continue}
 let r;try{r=cmp(JSON.parse(fs.readFileSync(path.join(A,f))),JSON.parse(fs.readFileSync(path.join(B,f))))}catch(e){console.log(f,e.message);continue}
 const nw=r.res.filter(x=>{const k=x.cls+x.d;const n=seen.get(k)||0;seen.set(k,n+1);return n<1});
 console.log(`## ${f.replace('.json','')} n=${r.na}/${r.nb} 対なし${r.only} 差${r.res.length} 新${nw.length}`);for(const x of nw.slice(0,+lim))console.log(`  ${x.d} ${x.k}[${x.cls.slice(0,70)}] 「${x.t.slice(0,24)}」 wk ${x.wk} / cr ${x.cr} ${x.st}`)}}
