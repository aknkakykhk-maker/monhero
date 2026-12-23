// 縦1列の色を版ごとに並べる: node px-col.js <song> <diff> <from> <view> <ev> <コマ> <set|-> <x> <y0> <y1> 名=root[@msaa]...
const {shots}=require('./px-hist.js');const [song,diff,from,view,ev,k,set,x,y0,y1,...V]=process.argv.slice(2);
(async()=>{const R=[];for(const v of V){const [name,spec]=v.split('='),[root,mode]=spec.split('@');R.push([name,await shots(root,{song,diff,from,view,ev,k:+k+1,set:set==='-'?{}:JSON.parse(set),store:mode==='msaa'?{mh_rhythm_edge_aa_v1:'msaa'}:undefined})]);}
 const [W,H]=R[0][1].meta;for(let y=+y0;y<=+y1;y++)console.log('y'+y,R.map(([n,r])=>{const i=((H-1-y)*W+(+x))*4,b=r.out[+k];return n+' '+[b[i],b[i+1],b[i+2],b[i+3]].map(v=>String(v).padStart(3)).join(',');}).join('  |  '));})().catch(e=>{console.error(e);process.exit(1);});
