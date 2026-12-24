// node shots.js W H OUT n-i,n-i [src]
const [W,H,O,L,src]=process.argv.slice(2);const fs=require('fs');
(async()=>{const a=await require('./lib').open({W:+W,H:+H,...(src?{src}:{})});fs.mkdirSync(O,{recursive:true});
for(const s of L.split(',')){const [n,i]=s.split('-').map(Number);await a.jump(n,i);await a.page.screenshot({path:`${O}/${n}-${String(i).padStart(3,'0')}.jpg`,type:'jpeg',quality:80});}
console.log(W,H,L.split(',').length+'枚','エラー',a.errors.slice(0,3));await a.close();})().catch(e=>{console.log(String(e).slice(0,500));process.exit(1)});
