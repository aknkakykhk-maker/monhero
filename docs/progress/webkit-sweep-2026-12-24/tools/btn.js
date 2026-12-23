// button が block なのに align-items などが残っている物(WebKit だけ中身に効く)
const fs=require('fs'),p=require('path');const seen=new Map();for(const d of process.argv.slice(2))for(const f of fs.readdirSync(d).filter(f=>f.endsWith('.json'))){let g;try{g=JSON.parse(fs.readFileSync(p.join(d,f)))}catch{continue}
g.out&&g.out.forEach((x,i)=>{if(!x[11])return;const dis=x[10].split('/')[1];if(/flex|grid/.test(dis))return;const [fd,ai,jc]=x[11].split(' ');if(fd==='row'&&/normal|stretch/.test(ai)&&/normal/.test(jc))return;const kids=g.out.filter(y=>y[6]===i);if(!kids.length)return;const k=x[8];if(!seen.has(k))seen.set(k,[f,dis,x[11],x.slice(2,6),kids.map(y=>y[1]+':'+y[2]+','+y[4]+'/'+y[10].split('/')[1]).slice(0,3).join(' ')])})}
for(const[k,v]of seen)console.log(k.slice(0,90),'|',v.join(' | '))
