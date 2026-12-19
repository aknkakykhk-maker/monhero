// Compare the distinct assets first requested before pressing 決定.
const fs=require('node:fs');
function first(file){
 const rows=JSON.parse(fs.readFileSync(file,'utf8')).files.filter(([p])=>['boot','mode','pick'].includes(p));
 const unique=new Map(rows.map(([,f,b])=>[f,b]));
 return {unique,img:new Map([...unique].filter(([k])=>/\.(?:png|jpg|jpeg|webp|svg|avif|gif)$/i.test(k)))};
}
function diff(a,b){
 const g={};
 for(const [path,bytes] of a)if(!b.has(path)){
  const group=path.split('/').slice(1,3).join('/');
  const x=g[group]??={files:0,bytes:0};x.files++;x.bytes+=bytes;
 }
 return g;
}
function sum(m){return [...m.values()].reduce((n,b)=>n+b,0)}
const [a,b]=process.argv.slice(2).map(first);
for(const k of ['unique','img'])console.log(k,sum(a[k]),sum(b[k]),((1-sum(b[k])/sum(a[k]))*100).toFixed(2)+'%');
console.log('baseline only',diff(a.img,b.img),'trial only',diff(b.img,a.img));
