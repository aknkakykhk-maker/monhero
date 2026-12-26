// 開いたままの画面へ、手順(本文)を送って動かす: node daemon.js <口> <幅> <高> [state.json] [dpr]
const http=require('http'),fs=require('fs');const[,,port,W,H,st,dpr]=process.argv;
(async()=>{const k=await require('./kit').open({W:+W,H:+H,state:st&&st!=='-'?JSON.parse(fs.readFileSync(st,'utf8')):null,dpr:+(dpr||1)});const mem={};
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d);q.on('end',async()=>{try{const f=new Function('k','mem','require',`return (async()=>{const{page,ev,click,clickText,wait}=k;${b}\n})()`);const v=await f(k,mem,require);r.end(typeof v==='string'?v:JSON.stringify(v,null,1)??'undefined');}catch(e){r.end('ERR '+String(e.stack||e).slice(0,900));}});}).listen(+port);console.log('ready');})();
