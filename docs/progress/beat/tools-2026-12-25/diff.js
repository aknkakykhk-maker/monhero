// 同じ場面の部品を、WebKit と Chromium で突き合わせる。親と一緒にずれただけの物は数えず、いちばん外の違いだけを出す
const fs=require('fs'),path=require('path'),[A,B]=process.argv.slice(2),T=+(process.argv[4]||9);let total=0;
for(const f of fs.readdirSync(A).filter(x=>x.endsWith('.json')).sort()){if(!fs.existsSync(path.join(B,f))){console.log('■',f,'Chromium 側に無い');continue;}
 const a=JSON.parse(fs.readFileSync(path.join(A,f))),b=JSON.parse(fs.readFileSync(path.join(B,f))),bk=new Map(b.list.map(e=>[e.k,e])),d=new Map(),out=[];
 for(const e of a.list){const g=bk.get(e.k);if(!g||g.n.split(/[[.]/)[0]!==e.n.split(/[[.]/)[0])continue;const v={dl:e.b[0]-g.b[0],dt:e.b[1]-g.b[1],dw:e.b[2]-g.b[2],dh:e.b[3]-g.b[3]};d.set(e.i,v);let p=d.get(e.p)||{dl:0,dt:0,dw:0,dh:0};
  const inView=e.b[1]<a.H+40&&e.b[1]+e.b[3]>-40&&e.b[0]<a.W+40&&e.b[0]+e.b[2]>-40;if(!inView||e.o)continue;
  const w=[];if(Math.abs(v.dw)>T&&Math.abs(v.dw-p.dw)>4)w.push(`幅 ${g.b[2]}→${e.b[2]}`);if(Math.abs(v.dh)>T&&Math.abs(v.dh-p.dh)>4)w.push(`高さ ${g.b[3]}→${e.b[3]}`);if(Math.abs(v.dl-p.dl)>T&&Math.abs(v.dl-p.dl+(v.dw-p.dw)/2)>4)w.push(`左 ${g.b[0]}→${e.b[0]}`);if(Math.abs(v.dt-p.dt)>T)w.push(`上 ${g.b[1]}→${e.b[1]}`);
  if(e.cut>1&&!(g.cut>1)&&!e.o)w.push(`字が ${e.cut}px 切れる(Safari だけ)`);if(e.t&&e.t===g.t&&e.lines>g.lines&&g.lines>0)w.push(`行 ${g.lines}→${e.lines}`);
  if(w.length)out.push(`   ${e.n}${e.t?'「'+e.t+'」':''} ${w.join('・')}`);}
 const miss=a.list.length-b.list.length;if(out.length||Math.abs(miss)>3||a.shrunk.length){total+=out.length;console.log(`■ ${f.replace('.json','')} 違い${out.length}${Math.abs(miss)>3?` (部品の数 ${b.list.length}→${a.list.length})`:''}${a.shrunk.length?' ★縮むボタン '+a.shrunk.join(' '):''}`);out.slice(0,+(process.argv[5]||8)).forEach(x=>console.log(x.slice(0,200)));}}
console.log('合計',total);
